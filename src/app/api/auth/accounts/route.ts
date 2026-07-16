import { listPublicUsers } from "@/server/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  return Response.json({ users: await listPublicUsers() });
}
