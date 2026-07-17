import type { User } from "@/lib/types";
import { NextResponse } from "next/server";
import { SESSION_COOKIE, sessionCookieOptions } from "@/lib/auth-constants";
import { assertSameOrigin, createLoginSession, SessionCreationError } from "@/server/auth";
import { diagnosticError, diagnosticInfo } from "@/server/diagnostics";
import { apiError } from "@/server/responses";

export const runtime = "nodejs";

export async function POST(request: Request) {
  diagnosticInfo("login.request_received");
  try {
    assertSameOrigin(request);
    const body = await request.json() as { userId?: User["id"]; password?: string };
    if (!body.userId || !["me", "partner"].includes(body.userId) || typeof body.password !== "string") return Response.json({ error: "登录信息不完整。" }, { status: 400 });
    const session = await createLoginSession(body.userId, body.password);
    if (!session) return Response.json({ error: "身份或密码不正确。", code: "INVALID_CREDENTIALS" }, { status: 401 });
    const response = NextResponse.json({ user: session.user });
    try {
      response.cookies.set(SESSION_COOKIE, session.cookieValue, sessionCookieOptions);
    } catch (error) {
      throw new SessionCreationError({ cause: error });
    }
    diagnosticInfo("login.cookie_set", { cookieSet: response.cookies.has(SESSION_COOKIE) });
    return response;
  } catch (error) {
    diagnosticError("login.failed", error);
    return apiError(error, "LOGIN_SERVICE_FAILED");
  }
}
