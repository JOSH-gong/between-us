import { assertSameOrigin, requireSessionUser } from "@/server/auth";
import { getAIProvider } from "@/server/ai/provider";
import { getEntryForAI } from "@/server/data";
import { apiError } from "@/server/responses";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type AIAction = "analyzeEntry" | "reviewConversation" | "respondInRoom" | "summarizeConsensus";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const user = await requireSessionUser();
    const body = await request.json() as { action?: AIAction; entryId?: string };
    if (!body.entryId || !body.action) return Response.json({ error: "AI 请求数据无效。" }, { status: 400 });
    const provider = getAIProvider();
    if (body.action === "analyzeEntry") {
      const entry = await getEntryForAI(user.id, body.entryId, "analyze");
      return Response.json({ result: await provider.analyzeEntry(entry) });
    }
    if (body.action === "reviewConversation") {
      const entry = await getEntryForAI(user.id, body.entryId, "review");
      return Response.json({ result: await provider.reviewConversation(entry, entry.responses) });
    }
    if (body.action === "respondInRoom") {
      const entry = await getEntryForAI(user.id, body.entryId, "room");
      return Response.json({ result: await provider.respondInRoom(entry, entry.messages ?? [], user) });
    }
    if (body.action === "summarizeConsensus") {
      const entry = await getEntryForAI(user.id, body.entryId, "consensus");
      return Response.json({ result: await provider.summarizeConsensus(entry, entry.messages ?? []) });
    }
    return Response.json({ error: "未知的 AI 操作。" }, { status: 400 });
  } catch (error) {
    return apiError(error);
  }
}
