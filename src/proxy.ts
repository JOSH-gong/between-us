import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE } from "@/lib/auth-constants";
import { readSignedSessionToken } from "@/server/session-token";

const publicPaths = new Set(["/login"]);

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (publicPaths.has(pathname)) return NextResponse.next();
  if (!readSignedSessionToken(request.cookies.get(SESSION_COOKIE)?.value)) return NextResponse.redirect(new URL("/login", request.url));
  return NextResponse.next();
}

export const config = {
  matcher: ["/", "/home/:path*", "/write/:path*", "/room/:path*", "/history/:path*", "/shared/:path*", "/settings/:path*", "/entry/:path*", "/analyze/:path*", "/share/:path*", "/respond/:path*", "/review/:path*"],
};
