import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { guardAdmin } from "@/lib/auth";
import { ImportJob } from "@/models/ImportJob";
import { Product } from "@/models/Product";

// Publishes every draft from this import that has a category and a price.
export async function POST(_: Request, { params }: { params: { id: string } }) {
  const g = await guardAdmin();
  if ("error" in g) return g.error;
  await connectDB();
  const r = await Product.updateMany(
    { importJob: params.id, status: "draft", category: { $exists: true, $ne: null }, "variants.price": { $gt: 0 } },
    { $set: { status: "published" } }
  );
  const left = await Product.countDocuments({ importJob: params.id, status: "draft" });
  if (!left) await ImportJob.findByIdAndUpdate(params.id, { status: "published" });
  return NextResponse.json({ published: r.modifiedCount, remaining: left });
}

export async function DELETE(_: Request, { params }: { params: { id: string } }) {
  const g = await guardAdmin();
  if ("error" in g) return g.error;
  await connectDB();
  await Product.deleteMany({ importJob: params.id, status: "draft" });
  await ImportJob.findByIdAndDelete(params.id);
  return NextResponse.json({ ok: true });
}
