import { assertSameOrigin, logoutUser } from "@/server/auth";
import { apiError } from "@/server/responses";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try { assertSameOrigin(request); await logoutUser(); return Response.json({ ok: true }); }
  catch (error) { return apiError(error); }
}
