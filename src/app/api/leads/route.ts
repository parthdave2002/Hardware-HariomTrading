import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { leadSchema } from "@/lib/leads";
import { Lead } from "@/models/Lead";

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Please submit a valid message." }, { status: 400 });
  }

  const parsed = leadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  }

  try {
    await connectDB();
    const lead = await Lead.create({
      ...parsed.data,
      name: parsed.data.name || undefined,
      topic: parsed.data.topic || undefined,
    });
    return NextResponse.json({ id: String(lead._id), message: "Your message has been received." }, { status: 201 });
  } catch (error) {
    console.error("Unable to save contact lead", error);
    return NextResponse.json({ error: "We couldn't save your message. Please try again later." }, { status: 500 });
  }
}
