import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

const secret = () => new TextEncoder().encode(process.env.JWT_SECRET || "dev-secret-change-me");

export type Session = { id: string; role: "customer" | "admin" | "manager"; name: string };

export async function signToken(s: Session) {
  return new SignJWT({ ...s })
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime("7d")
    .sign(secret());
}

export async function verifyToken(token?: string): Promise<Session | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    return payload as unknown as Session;
  } catch {
    return null;
  }
}

export async function getSession() {
  return verifyToken(cookies().get("token")?.value);
}

export const isStaff = (s: Session | null) => !!s && (s.role === "admin" || s.role === "manager");

/** Use inside route handlers. Returns a Response when access is denied. */
export async function guardAdmin(): Promise<{ session: Session } | { error: NextResponse }> {
  const session = await getSession();
  if (!isStaff(session)) return { error: NextResponse.json({ error: "Forbidden" }, { status: 403 }) };
  return { session: session! };
}

export const cookieOpts = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: 60 * 60 * 24 * 7,
};
