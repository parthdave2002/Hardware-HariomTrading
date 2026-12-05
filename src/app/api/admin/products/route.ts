import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { guardAdmin } from "@/lib/auth";
import { Product } from "@/models/Product";
import { uniqueSlug } from "@/lib/utils";

export async function POST(req: Request) {
  const g = await guardAdmin();
  if ("error" in g) return g.error;
  await connectDB();
  try {
    const data = await req.json();
    data.slug = uniqueSlug(data.title || "product");
    for (const k of ["category", "subcategory", "brand"]) if (!data[k]) delete data[k];
    if (data.status === "published" && !data.category)
      return NextResponse.json({ error: "Choose a category before publishing" }, { status: 400 });
    const p = await Product.create(data);
    return NextResponse.json(p, { status: 201 });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
}
