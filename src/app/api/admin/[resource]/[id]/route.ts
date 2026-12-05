import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { guardAdmin } from "@/lib/auth";
import { RESOURCES, cleanupImage } from "@/lib/resources";
import { Category } from "@/models/Category";
import { Product } from "@/models/Product";

type P = { params: { resource: string; id: string } };

export async function PUT(req: Request, { params }: P) {
  const g = await guardAdmin();
  if ("error" in g) return g.error;
  const r = RESOURCES[params.resource];
  if (!r) return NextResponse.json({ error: "Not found" }, { status: 404 });
  await connectDB();
  try {
    const body = await req.json();
    const data = r.prepare ? await r.prepare(body, params.id) : body;
    const doc = await r.model.findByIdAndUpdate(params.id, data, { new: true, runValidators: true });
    return NextResponse.json(doc);
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
}

export async function DELETE(_: Request, { params }: P) {
  const g = await guardAdmin();
  if ("error" in g) return g.error;
  const r = RESOURCES[params.resource];
  if (!r) return NextResponse.json({ error: "Not found" }, { status: 404 });
  await connectDB();

  // Don't orphan data
  if (params.resource === "categories") {
    const children = await Category.countDocuments({ parent: params.id });
    const used = await Product.countDocuments({ $or: [{ category: params.id }, { subcategory: params.id }] });
    if (children || used)
      return NextResponse.json({ error: "Move or delete its subcategories and products first" }, { status: 409 });
  }
  if (params.resource === "brands" && (await Product.countDocuments({ brand: params.id })))
    return NextResponse.json({ error: "This brand still has products" }, { status: 409 });

  const doc = await r.model.findByIdAndDelete(params.id);
  await cleanupImage(doc);
  return NextResponse.json({ ok: true });
}
