import { getSessionUser } from "@/server/auth";
import { diagnosticError } from "@/server/diagnostics";
import { apiError } from "@/server/responses";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user) return Response.json({ error: "未登录或会话已失效。", code: "UNAUTHORIZED" }, { status: 401 });
    return Response.json({ user });
  } catch (error) {
    diagnosticError("session.read_failed", error);
    return apiError(error, "SESSION_READ_FAILED");
  }
}
