import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { guardAdmin } from "@/lib/auth";
import { RESOURCES } from "@/lib/resources";

export async function GET(_: Request, { params }: { params: { resource: string } }) {
  const g = await guardAdmin();
  if ("error" in g) return g.error;
  const r = RESOURCES[params.resource];
  if (!r) return NextResponse.json({ error: "Not found" }, { status: 404 });
  await connectDB();
  return NextResponse.json(await r.model.find().sort(r.sort).lean());
}

export async function POST(req: Request, { params }: { params: { resource: string } }) {
  const g = await guardAdmin();
  if ("error" in g) return g.error;
  const r = RESOURCES[params.resource];
  if (!r) return NextResponse.json({ error: "Not found" }, { status: 404 });
  await connectDB();
  try {
    const data = r.prepare ? await r.prepare(await req.json()) : await req.json();
    return NextResponse.json(await r.model.create(data), { status: 201 });
  } catch (e: unknown) {
    const msg = (e as { code?: number }).code === 11000 ? "That name or slug already exists" : (e as Error).message;
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
