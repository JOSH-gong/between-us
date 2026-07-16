import type { User } from "@/lib/types";
import { assertSameOrigin, loginUser } from "@/server/auth";
import { apiError } from "@/server/responses";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const body = await request.json() as { userId?: User["id"]; password?: string };
    if (!body.userId || !["me", "partner"].includes(body.userId) || typeof body.password !== "string") return Response.json({ error: "登录信息不完整。" }, { status: 400 });
    const user = await loginUser(body.userId, body.password);
    if (!user) return Response.json({ error: "身份或密码不正确。" }, { status: 401 });
    return Response.json({ user });
  } catch (error) { return apiError(error); }
}
