import { NextResponse } from "next/server";
import { z } from "zod";
import { guardAdmin } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import {
  deleteGeminiFile,
  extractProductsFromGeminiFile,
  GeminiResponseFormatError,
  mergeExtractedProducts,
  splitPdfForGeminiInHalf,
  splitPdfForGemini,
  uploadPdfToGemini,
  type ExtractedProduct,
  type GeminiPdfPart,
} from "@/lib/pdf-import";
import { MAX_PDF_BYTES, PDF_IMPORT_CHUNK_BYTES } from "@/lib/pdf-import-constants";
import { PdfImportChunk } from "@/models/PdfImportChunk";

export const maxDuration = 300;

const ExtractRequestSchema = z.object({
  uploadId: z.string().uuid(),
  fileName: z.string().trim().min(1).max(255),
  size: z.number().int().positive().max(MAX_PDF_BYTES),
  chunkCount: z.number().int().positive(),
});

async function findIndexPages(pdf: Uint8Array): Promise<Set<number>> {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const document = await pdfjs.getDocument({ data: new Uint8Array(pdf) }).promise;
  const indexPages = new Set<number>();
  try {
    for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber++) {
      const page = await document.getPage(pageNumber);
      const text = (await page.getTextContent()).items
        .map((item) => "str" in item ? item.str : "")
        .join(" ");
      if (/\bindex\b/i.test(text)) indexPages.add(pageNumber);
      page.cleanup();
    }
  } finally {
    await document.destroy();
  }
  return indexPages;
}

export async function POST(req: Request) {
  const g = await guardAdmin();
  if ("error" in g) return g.error;

  const input = ExtractRequestSchema.safeParse(await req.json());
  if (!input.success) {
    return NextResponse.json({ error: "Missing or invalid PDF upload details." }, { status: 400 });
  }
  if (input.data.chunkCount !== Math.ceil(input.data.size / PDF_IMPORT_CHUNK_BYTES)) {
    return NextResponse.json({ error: "The PDF upload chunk count does not match its size." }, { status: 400 });
  }

  await connectDB();
  let products: ExtractedProduct[] = [];
  const geminiFileNames: string[] = [];
  let processingError: string | undefined;

  async function extractPart(part: GeminiPdfPart, fileName: string, depth: number): Promise<ExtractedProduct[]> {
    const geminiFile = await uploadPdfToGemini(fileName, part.pdf);
    geminiFileNames.push(geminiFile.name);

    try {
      const extracted = await extractProductsFromGeminiFile(geminiFile.uri);
      return extracted.map((product) => ({
        ...product,
        page: product.page + part.startPage,
        variants: product.variants.map((variant) => ({
          ...variant,
          imagePage: variant.imagePage ? variant.imagePage + part.startPage : variant.imagePage,
        })),
      }));
    } catch (error) {
      if (!(error instanceof GeminiResponseFormatError)) throw error;
      const smallerParts = await splitPdfForGeminiInHalf(part.pdf);
      if (smallerParts.length === 0) {
        throw new Error(`Gemini could not return valid product data for a single-page PDF. ${error.message}`);
      }

      const sectionProducts: ExtractedProduct[] = [];
      for (let index = 0; index < smallerParts.length; index++) {
        const smallerPart = smallerParts[index];
        sectionProducts.push(...await extractPart(
          { ...smallerPart, startPage: part.startPage + smallerPart.startPage },
          `${fileName.slice(0, 190)}-section-${depth + 1}-${index + 1}.pdf`,
          depth + 1
        ));
      }
      return sectionProducts;
    }
  }

  try {
    const chunks = await PdfImportChunk.find({ uploadId: input.data.uploadId })
      .sort({ chunkIndex: 1 });
    if (chunks.length !== input.data.chunkCount) {
      throw new Error(`PDF upload is incomplete: received ${chunks.length} of ${input.data.chunkCount} chunks.`);
    }

    for (let index = 0; index < chunks.length; index++) {
      const expectedSize = Math.min(PDF_IMPORT_CHUNK_BYTES, input.data.size - index * PDF_IMPORT_CHUNK_BYTES);
      const data = chunks[index].data;
      if (chunks[index].chunkIndex !== index || !Buffer.isBuffer(data) || data.length !== expectedSize) {
        const receivedSize = Buffer.isBuffer(data) ? data.length : 0;
        throw new Error(
          `PDF upload chunk ${index + 1} is incomplete: expected ${expectedSize} bytes, received ${receivedSize}. Please retry the import.`
        );
      }
    }

    const pdf = Buffer.concat(chunks.map((chunk) => chunk.data));
    if (pdf.length !== input.data.size || pdf.subarray(0, 5).toString("ascii") !== "%PDF-") {
      throw new Error("The uploaded file is not a valid PDF.");
    }

    const pdfParts = await splitPdfForGemini(pdf);
    const indexPages = await findIndexPages(pdf);
    for (let index = 0; index < pdfParts.length; index++) {
      const part = pdfParts[index];
      const containsIndexPage = Array.from({ length: part.pageCount }, (_, pageIndex) =>
        indexPages.has(part.startPage + pageIndex + 1)
      ).some(Boolean);
      const sections = containsIndexPage
        ? (await splitPdfForGeminiInHalf(part.pdf)).map((section) => ({
            ...section,
            startPage: part.startPage + section.startPage,
          }))
        : [part];

      for (let sectionIndex = 0; sectionIndex < sections.length; sectionIndex++) {
        const section = sections[sectionIndex];
        if (indexPages.has(section.startPage + 1)) continue;
        const partName = `${input.data.fileName.slice(0, 200)}-part-${index + 1}-${sectionIndex + 1}.pdf`;
        products.push(...await extractPart(section, partName, 0));
      }
    }
    for (const product of products) {
      if (product.variants.some((variant) => variant.imagePage && indexPages.has(variant.imagePage))) {
        product.variants = product.variants.map((variant) =>
          variant.imagePage && indexPages.has(variant.imagePage)
            ? { ...variant, imagePage: null, imageCrop: null }
            : variant
        );
      }
    }
    const productPages = products.filter((product) => !indexPages.has(product.page));
    products = mergeExtractedProducts(productPages);
  } catch (e) {
    processingError = e instanceof Error ? e.message : "PDF extraction failed.";
  }

  const cleanupErrors: string[] = [];
  for (const geminiFileName of geminiFileNames) {
    try {
      await deleteGeminiFile(geminiFileName);
    } catch (e) {
      cleanupErrors.push(e instanceof Error ? e.message : "Could not delete the temporary Gemini PDF.");
    }
  }
  try {
    await PdfImportChunk.deleteMany({ uploadId: input.data.uploadId });
  } catch (e) {
    cleanupErrors.push(e instanceof Error ? e.message : "Could not delete the temporary PDF upload chunks.");
  }

  if (processingError || cleanupErrors.length) {
    const details = [processingError, ...cleanupErrors].filter(Boolean).join(" ");
    return NextResponse.json({ error: details }, { status: 500 });
  }
  return NextResponse.json({ products });
}
