import type { AppData } from "@/lib/types";
import { assertSameOrigin, requireSessionUser } from "@/server/auth";
import { getAppData, migrateLocalData } from "@/server/data";
import { apiError } from "@/server/responses";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const user = await requireSessionUser();
    const body = await request.json() as { data?: AppData };
    const migrated = body.data ? await migrateLocalData(user.id, body.data) : false;
    return Response.json({ migrated, data: await getAppData(user.id) });
  } catch (error) { return apiError(error); }
}
