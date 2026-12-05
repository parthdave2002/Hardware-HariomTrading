import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/db";
import { User } from "@/models/User";
import { signToken, cookieOpts } from "@/lib/auth";

export async function POST(req: Request) {
  const { email, password } = await req.json();
  await connectDB();
  const user = await User.findOne({ email: String(email).toLowerCase() }).select("+passwordHash");
  if (!user || !(await bcrypt.compare(String(password), user.passwordHash)))
    return NextResponse.json({ error: "Email or password is incorrect" }, { status: 401 });

  const res = NextResponse.json({ ok: true, role: user.role });
  res.cookies.set("token", await signToken({ id: String(user._id), role: user.role, name: user.name }), cookieOpts);
  return res;
}
