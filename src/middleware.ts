import { NextResponse, type NextRequest } from "next/server";
import { verifyToken } from "@/lib/auth";

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const session = await verifyToken(req.cookies.get("token")?.value);

  const toLogin = () => {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.search = `?next=${encodeURIComponent(pathname)}`;
    return NextResponse.redirect(url);
  };

  if (pathname.startsWith("/admin")) {
    if (!session) return toLogin();
    if (session.role === "customer") return NextResponse.redirect(new URL("/", req.url));
  }
  if ((pathname.startsWith("/checkout") || pathname.startsWith("/account") || pathname.startsWith("/invoice")) && !session) {
    return toLogin();
  }
  return NextResponse.next();
}

export const config = { matcher: ["/admin/:path*", "/checkout/:path*", "/account/:path*", "/invoice/:path*"] };
