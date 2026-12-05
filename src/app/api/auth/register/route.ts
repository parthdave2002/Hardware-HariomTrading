import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { User } from "@/models/User";
import { signToken, cookieOpts } from "@/lib/auth";

const schema = z.object({
  name: z.string().min(2, "Enter your full name"),
  email: z.string().email("Enter a valid email"),
  phone: z.string().regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit mobile number"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

export async function POST(req: Request) {
  const parsed = schema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  const { name, email, phone, password } = parsed.data;

  await connectDB();
  if (await User.findOne({ email })) return NextResponse.json({ error: "This email is already registered. Log in instead." }, { status: 409 });

  const user = await User.create({ name, email, phone, passwordHash: await bcrypt.hash(password, 11) });
  const res = NextResponse.json({ ok: true, role: user.role });
  res.cookies.set("token", await signToken({ id: String(user._id), role: user.role, name: user.name }), cookieOpts);
  return res;
}
