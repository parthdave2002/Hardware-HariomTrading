import { NextResponse } from "next/server";
import { guardAdmin } from "@/lib/auth";
import { signUpload } from "@/lib/cloudinary";

const FOLDERS = ["products", "categories", "brands", "banners", "brochures"];

export async function POST(req: Request) {
  const g = await guardAdmin();
  if ("error" in g) return g.error;
  const { folder } = await req.json();
  if (!FOLDERS.includes(folder)) return NextResponse.json({ error: "Invalid folder" }, { status: 400 });
  return NextResponse.json(signUpload(`hardware-store/${folder}`));
}
