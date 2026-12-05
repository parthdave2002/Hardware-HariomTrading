import { NextResponse } from "next/server";
import { z } from "zod";
import { guardAdmin } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { MAX_PDF_BYTES, PDF_IMPORT_CHUNK_BYTES } from "@/lib/pdf-import-constants";
import { PdfImportChunk } from "@/models/PdfImportChunk";

const UploadIdSchema = z.string().uuid();

export async function POST(req: Request) {
  const g = await guardAdmin();
  if ("error" in g) return g.error;

  const headers = z.object({
    uploadId: UploadIdSchema,
    chunkIndex: z.coerce.number().int().min(0),
    chunkCount: z.coerce.number().int().min(1).max(Math.ceil(MAX_PDF_BYTES / PDF_IMPORT_CHUNK_BYTES)),
  }).safeParse({
    uploadId: req.headers.get("x-import-upload-id"),
    chunkIndex: req.headers.get("x-import-chunk-index"),
    chunkCount: req.headers.get("x-import-chunk-count"),
  });
  if (!headers.success || headers.data.chunkIndex >= headers.data.chunkCount) {
    return NextResponse.json({ error: "Invalid PDF upload chunk." }, { status: 400 });
  }

  const bytes = new Uint8Array(await req.arrayBuffer());
  if (bytes.length === 0 || bytes.length > PDF_IMPORT_CHUNK_BYTES) {
    return NextResponse.json({ error: "PDF upload chunks must be between 1 byte and 4 MB." }, { status: 413 });
  }

  await connectDB();
  await PdfImportChunk.findOneAndUpdate(
    { uploadId: headers.data.uploadId, chunkIndex: headers.data.chunkIndex },
    {
      $set: { data: Buffer.from(bytes), expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000) },
      $setOnInsert: { uploadId: headers.data.uploadId, chunkIndex: headers.data.chunkIndex },
    },
    { upsert: true }
  );
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request) {
  const g = await guardAdmin();
  if ("error" in g) return g.error;

  const input = z.object({ uploadId: UploadIdSchema }).safeParse(await req.json());
  if (!input.success) return NextResponse.json({ error: "Invalid PDF upload ID." }, { status: 400 });

  await connectDB();
  await PdfImportChunk.deleteMany({ uploadId: input.data.uploadId });
  return NextResponse.json({ ok: true });
}
