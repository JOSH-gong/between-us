import { assertSameOrigin, requireSessionUser, updateCurrentUser } from "@/server/auth";
import { apiError } from "@/server/responses";

export const runtime = "nodejs";

export async function PATCH(request: Request) {
  try {
    assertSameOrigin(request);
    const current = await requireSessionUser();
    const body = await request.json() as { displayName?: string; currentPassword?: string; newPassword?: string };
    const user = await updateCurrentUser(current.id, body);
    return Response.json({ user });
  } catch (error) { return apiError(error); }
}
