import type { AIConsensusDraft, AppSettings, CommunicationEntry, SharedRecord } from "@/lib/types";
import { assertSameOrigin, requireSessionUser } from "@/server/auth";
import { cancelConsensus, confirmConsensus, getAppData, saveEntry, saveResponseDraft, saveSharedRecord, saveUserSettings, setConsensusDraft } from "@/server/data";
import { apiError } from "@/server/responses";
import { diagnosticError, diagnosticInfo } from "@/server/diagnostics";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  let stage = "session";
  try {
    const user = await requireSessionUser();
    stage = "database";
    const data = await getAppData(user.id);
    diagnosticInfo("data.get_succeeded", { sessionParsed: true });
    return Response.json({ data });
  } catch (error) {
    diagnosticError("data.get_failed", error, { stage });
    return apiError(error, "DATA_LOAD_FAILED");
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const user = await requireSessionUser();
    const body = await request.json() as { action?: string; payload?: unknown };
    if (body.action === "saveEntry") return Response.json({ entry: await saveEntry(user.id, body.payload as CommunicationEntry) });
    if (body.action === "addSharedRecord") return Response.json({ record: await saveSharedRecord(user.id, body.payload as SharedRecord) });
    if (body.action === "saveResponseDraft") { const payload = body.payload as { key: string; content: string }; await saveResponseDraft(user.id, payload.key, payload.content); return Response.json({ ok: true }); }
    if (body.action === "saveSettings") { await saveUserSettings(user.id, body.payload as Partial<AppSettings>); return Response.json({ ok: true }); }
    if (body.action === "setConsensusDraft") { const payload = body.payload as { entryId: string; draft: AIConsensusDraft }; return Response.json({ entry: await setConsensusDraft(user.id, payload.entryId, payload.draft) }); }
    if (body.action === "confirmConsensus") { const payload = body.payload as { entryId: string }; return Response.json(await confirmConsensus(user.id, payload.entryId)); }
    if (body.action === "cancelConsensus") { const payload = body.payload as { entryId: string }; return Response.json({ entry: await cancelConsensus(user.id, payload.entryId) }); }
    return Response.json({ error: "未知的数据操作。" }, { status: 400 });
  } catch (error) {
    diagnosticError("data.post_failed", error);
    return apiError(error, "DATA_WRITE_FAILED");
  }
}
