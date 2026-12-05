import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { guardAdmin } from "@/lib/auth";
import { Product } from "@/models/Product";
import { destroyAsset } from "@/lib/cloudinary";

type P = { params: { id: string } };

export async function PUT(req: Request, { params }: P) {
  const g = await guardAdmin();
  if ("error" in g) return g.error;
  await connectDB();
  try {
    const data = await req.json();
    delete data.slug; // keep URLs stable
    const $unset: Record<string, 1> = {};
    for (const k of ["category", "subcategory", "brand"]) if (!data[k]) { delete data[k]; $unset[k] = 1; }
    if (data.status === "published" && !data.category)
      return NextResponse.json({ error: "Choose a category before publishing" }, { status: 400 });
    const p = await Product.findByIdAndUpdate(
      params.id,
      { $set: data, ...(Object.keys($unset).length ? { $unset } : {}) },
      { new: true, runValidators: true }
    );
    return NextResponse.json(p);
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
}

export async function DELETE(_: Request, { params }: P) {
  const g = await guardAdmin();
  if ("error" in g) return g.error;
  await connectDB();
  const p = await Product.findByIdAndDelete(params.id);
  for (const i of p?.images ?? []) if (i.publicId) await destroyAsset(i.publicId).catch(() => {});
  return NextResponse.json({ ok: true });
}
