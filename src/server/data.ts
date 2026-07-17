import "server-only";

import { getRoomMessages } from "@/lib/room";
import { defaultShareSettings } from "@/lib/seed";
import type { AIConsensusDraft, AppData, AppSettings, CommunicationEntry, SharedRecord, User } from "@/lib/types";
import { execute, getDb, queryAll, queryOne, type DatabaseExecutor } from "./db";
import { ForbiddenError, ValidationError, listPublicUsers } from "./auth";

type EntryRow = { id: string; author_id: User["id"]; status: string; room_shared: number; data_json: string };
type RecordRow = { data_json: string };

const parseEntry = (row: EntryRow) => JSON.parse(row.data_json) as CommunicationEntry;
const roomIsShared = (entry: CommunicationEntry) => entry.roomShared ?? !["draft", "analyzed"].includes(entry.status);
const canView = (entry: CommunicationEntry, userId: User["id"]) => entry.authorId === userId || roomIsShared(entry);

function sanitizeEntry(entry: CommunicationEntry, userId: User["id"]): CommunicationEntry | null {
  if (!canView(entry, userId)) return null;
  if (entry.authorId === userId) return entry;
  const settings = entry.sharedSettings;
  const analysis = entry.analysis ? {
    ...entry.analysis,
    neutralUnderstanding: settings.neutralUnderstanding ? entry.analysis.neutralUnderstanding : "",
    coreConcern: settings.neutralUnderstanding ? entry.analysis.coreConcern : "",
    confirmedInformation: settings.confirmedInformation ? entry.analysis.confirmedInformation : [],
    uncertainAssumptions: settings.uncertainAssumptions ? entry.analysis.uncertainAssumptions : [],
    refinedExpression: settings.refinedExpression ? entry.analysis.refinedExpression : "",
  } : undefined;
  return {
    ...entry,
    rawContent: settings.originalContent ? entry.rawContent : "",
    context: undefined,
    feeling: undefined,
    worry: undefined,
    hope: undefined,
    supplement: settings.supplement ? entry.supplement : undefined,
    analysis,
    messages: roomIsShared(entry) ? entry.messages : undefined,
  };
}

async function userSettings(userId: User["id"]): Promise<Pick<AppSettings, "defaultShareSettings" | "keepClosedRecords">> {
  const row = await queryOne<{ settings_json: string }>("SELECT settings_json FROM user_settings WHERE user_id = ?", [userId]);
  if (!row) return { defaultShareSettings: { ...defaultShareSettings }, keepClosedRecords: true };
  try { return JSON.parse(row.settings_json) as Pick<AppSettings, "defaultShareSettings" | "keepClosedRecords">; }
  catch { return { defaultShareSettings: { ...defaultShareSettings }, keepClosedRecords: true }; }
}

export async function getAppData(userId: User["id"]): Promise<AppData> {
  const [entryRows, recordRows, drafts, settings, users] = await Promise.all([
    queryAll<EntryRow>("SELECT id, author_id, status, room_shared, data_json FROM entries ORDER BY updated_at DESC"),
    queryAll<RecordRow>("SELECT data_json FROM shared_records ORDER BY created_at DESC"),
    queryAll<{ entry_id: string; content: string }>("SELECT entry_id, content FROM response_drafts WHERE user_id = ?", [userId]),
    userSettings(userId),
    listPublicUsers(),
  ]);
  const entries = entryRows.map(parseEntry).map((entry) => sanitizeEntry(entry, userId)).filter((entry): entry is CommunicationEntry => entry !== null);
  const sharedRecords = recordRows.map((row) => JSON.parse(row.data_json) as SharedRecord);
  const responseDrafts = Object.fromEntries(drafts.map((draft) => [`${userId}:${draft.entry_id}`, draft.content]));
  return { entries, sharedRecords, responseDrafts, settings: { users, activeUserId: userId, ...settings } };
}

export async function getEntryForAI(userId: User["id"], entryId: string, purpose: "analyze" | "review" | "room" | "consensus") {
  if (!entryId || entryId.length > 160) throw new ValidationError("事项数据无效。 ");
  const row = await queryOne<EntryRow>("SELECT id, author_id, status, room_shared, data_json FROM entries WHERE id = ?", [entryId]);
  if (!row) throw new ValidationError("没有找到这条沟通。 ");
  const entry = parseEntry(row);
  if (purpose === "analyze") {
    if (entry.authorId !== userId) throw new ForbiddenError("只有作者可以整理这条内容。 ");
    return entry;
  }
  if (!canView(entry, userId)) throw new ForbiddenError("无权使用这条沟通。 ");
  if (!roomIsShared(entry)) {
    if (purpose === "consensus") throw new ValidationError("邀请对方加入后，才能整理双方共识。 ");
    return purpose === "room" ? { ...entry, messages: getRoomMessages(entry) } : entry;
  }
  const completeEntry = { ...entry, messages: getRoomMessages(entry) };
  const participantView = sanitizeEntry(completeEntry, entry.authorId === "me" ? "partner" : "me");
  if (!participantView) throw new ForbiddenError("这条沟通尚未向双方开放。 ");
  if (purpose === "consensus") {
    if (entry.consensus?.sharedRecordId) throw new ValidationError("这次沟通的共识已经写入共同记录。 ");
    const speakers = new Set(participantView.messages?.filter((message) => message.senderId !== "ai").map((message) => message.senderId));
    if (!speakers.has("me") || !speakers.has("partner")) throw new ValidationError("双方都表达过自己的想法后，才能请 AI 整理共识。 ");
  }
  return participantView;
}

function validateEntry(entry: CommunicationEntry) {
  if (!entry.id || entry.id.length > 160) throw new ValidationError("事项数据无效。 ");
  if (entry.title.length > 300) throw new ValidationError("标题不能超过 300 个字符。 ");
  if (entry.rawContent.length > 100_000) throw new ValidationError("内容过长。 ");
}

function preserveOtherParticipantContent(existing: CommunicationEntry, proposed: CommunicationEntry, userId: User["id"]) {
  const oldMessages = existing.messages ?? [];
  const oldMessageIds = new Set(oldMessages.map((message) => message.id));
  const messages = [...oldMessages, ...(proposed.messages ?? []).filter((message) => !oldMessageIds.has(message.id) && (message.senderId === userId || message.senderId === "ai"))];
  const oldResponses = existing.responses ?? [];
  const oldResponseIds = new Set(oldResponses.map((response) => response.id));
  const responses = [...oldResponses, ...(proposed.responses ?? []).filter((response) => !oldResponseIds.has(response.id) && response.authorId === userId)];
  return { messages, responses };
}

export async function saveEntry(userId: User["id"], proposed: CommunicationEntry, executor?: DatabaseExecutor) {
  validateEntry(proposed);
  const row = await queryOne<EntryRow>("SELECT id, author_id, status, room_shared, data_json FROM entries WHERE id = ?", [proposed.id], executor);
  let entry: CommunicationEntry;
  if (!row) {
    entry = { ...proposed, authorId: userId, roomShared: false, viewedBy: [userId], responses: (proposed.responses ?? []).filter((response) => response.authorId === userId), messages: (proposed.messages ?? []).filter((message) => message.senderId === userId || message.senderId === "ai"), consensus: undefined };
  } else {
    const existing = parseEntry(row);
    if (!canView(existing, userId)) throw new ForbiddenError("无权访问这条沟通。 ");
    const participantContent = preserveOtherParticipantContent(existing, proposed, userId);
    const hasNewMessages = participantContent.messages.length > (existing.messages?.length ?? 0);
    const consensus = hasNewMessages ? undefined : existing.consensus;
    if (existing.authorId === userId) {
      entry = { ...proposed, id: existing.id, authorId: existing.authorId, messages: participantContent.messages, responses: participantContent.responses, viewedBy: Array.from(new Set([...existing.viewedBy, ...proposed.viewedBy])), consensus };
    } else {
      entry = { ...existing, messages: participantContent.messages, responses: participantContent.responses, roomInsight: proposed.roomInsight ?? existing.roomInsight, review: proposed.review ?? existing.review, consensus, viewedBy: Array.from(new Set([...existing.viewedBy, userId])), status: ["responded", "in_discussion", "closed", "archived"].includes(proposed.status) ? proposed.status : existing.status, updatedAt: proposed.updatedAt };
    }
  }
  const roomShared = roomIsShared(entry) ? 1 : 0;
  await execute(`INSERT INTO entries (id, author_id, status, room_shared, data_json, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET status=excluded.status, room_shared=excluded.room_shared, data_json=excluded.data_json, updated_at=excluded.updated_at`, [entry.id, entry.authorId, entry.status, roomShared, JSON.stringify(entry), entry.createdAt, entry.updatedAt], executor);
  return sanitizeEntry(entry, userId);
}

async function persistEntry(entry: CommunicationEntry, executor: DatabaseExecutor) {
  await execute("UPDATE entries SET status = ?, room_shared = ?, data_json = ?, updated_at = ? WHERE id = ?", [entry.status, roomIsShared(entry) ? 1 : 0, JSON.stringify(entry), entry.updatedAt, entry.id], executor);
}

function validateConsensusEntry(entry: CommunicationEntry, userId: User["id"]) {
  if (!canView(entry, userId) || !roomIsShared(entry)) throw new ForbiddenError("这次沟通尚未向双方开放。 ");
  const speakers = new Set(getRoomMessages(entry).filter((message) => message.senderId !== "ai").map((message) => message.senderId));
  if (!speakers.has("me") || !speakers.has("partner")) throw new ValidationError("双方都表达过自己的想法后，才能整理共识。 ");
}

export async function setConsensusDraft(userId: User["id"], entryId: string, draft: AIConsensusDraft) {
  const content = draft.content?.trim();
  if (!entryId || !content || content.length > 20_000) throw new ValidationError("AI 共识内容无效。 ");
  const transaction = await getDb().transaction("write");
  try {
    const row = await queryOne<EntryRow>("SELECT id, author_id, status, room_shared, data_json FROM entries WHERE id = ?", [entryId], transaction);
    if (!row) throw new ValidationError("没有找到这条沟通。 ");
    const entry = parseEntry(row);
    validateConsensusEntry(entry, userId);
    if (entry.consensus?.sharedRecordId) throw new ValidationError("这次沟通的共识已经写入共同记录。 ");
    const next: CommunicationEntry = { ...entry, consensus: { content, generatedAt: new Date().toISOString(), confirmedBy: [] }, status: "in_discussion", updatedAt: new Date().toISOString() };
    await persistEntry(next, transaction);
    await transaction.commit();
    return sanitizeEntry(next, userId)!;
  } finally {
    transaction.close();
  }
}

export async function confirmConsensus(userId: User["id"], entryId: string) {
  const transaction = await getDb().transaction("write");
  try {
    const row = await queryOne<EntryRow>("SELECT id, author_id, status, room_shared, data_json FROM entries WHERE id = ?", [entryId], transaction);
    if (!row) throw new ValidationError("没有找到这条沟通。 ");
    const entry = parseEntry(row);
    validateConsensusEntry(entry, userId);
    if (!entry.consensus) throw new ValidationError("请先请 AI 整理这次沟通的共识。 ");
    if (entry.consensus.sharedRecordId) return { entry: sanitizeEntry(entry, userId)!, record: undefined };

    const confirmedBy = Array.from(new Set([...entry.consensus.confirmedBy, userId]));
    const complete = confirmedBy.includes("me") && confirmedBy.includes("partner");
    let record: SharedRecord | undefined;
    const now = new Date().toISOString();
    const consensus = { ...entry.consensus, confirmedBy };
    if (complete) {
      record = await saveSharedRecord(userId, { id: `consensus:${entry.id}:${Date.parse(consensus.generatedAt)}`, content: consensus.content, sourceEntryId: entry.id, createdAt: now, createdBy: userId }, transaction);
      consensus.sharedRecordId = record.id;
    }
    const next: CommunicationEntry = { ...entry, consensus, status: complete ? "closed" : "in_discussion", updatedAt: now };
    await persistEntry(next, transaction);
    await transaction.commit();
    return { entry: sanitizeEntry(next, userId)!, record };
  } finally {
    transaction.close();
  }
}

export async function cancelConsensus(userId: User["id"], entryId: string) {
  const transaction = await getDb().transaction("write");
  try {
    const row = await queryOne<EntryRow>("SELECT id, author_id, status, room_shared, data_json FROM entries WHERE id = ?", [entryId], transaction);
    if (!row) throw new ValidationError("没有找到这条沟通。 ");
    const entry = parseEntry(row);
    validateConsensusEntry(entry, userId);
    if (entry.consensus?.sharedRecordId) throw new ValidationError("已经写入共同记录的共识不能撤回。 ");
    const next: CommunicationEntry = { ...entry, consensus: undefined, status: "in_discussion", updatedAt: new Date().toISOString() };
    await persistEntry(next, transaction);
    await transaction.commit();
    return sanitizeEntry(next, userId)!;
  } finally {
    transaction.close();
  }
}

export async function saveSharedRecord(userId: User["id"], record: SharedRecord, executor?: DatabaseExecutor) {
  const safe = { ...record, createdBy: userId, content: record.content.trim() };
  if (!safe.id || !safe.content || safe.content.length > 20_000) throw new ValidationError("共同记录内容无效。 ");
  await execute("INSERT OR REPLACE INTO shared_records (id, created_by, data_json, created_at) VALUES (?, ?, ?, ?)", [safe.id, userId, JSON.stringify(safe), safe.createdAt], executor);
  return safe;
}

export async function saveResponseDraft(userId: User["id"], key: string, content: string) {
  const entryId = key.startsWith(`${userId}:`) ? key.slice(userId.length + 1) : key;
  const row = await queryOne<EntryRow>("SELECT id, author_id, status, room_shared, data_json FROM entries WHERE id = ?", [entryId]);
  if (!row || !canView(parseEntry(row), userId)) throw new ForbiddenError("无权保存这条回应草稿。 ");
  await execute(`INSERT INTO response_drafts (user_id, entry_id, content, updated_at) VALUES (?, ?, ?, ?)
    ON CONFLICT(user_id, entry_id) DO UPDATE SET content=excluded.content, updated_at=excluded.updated_at`, [userId, entryId, content, new Date().toISOString()]);
}

export async function saveUserSettings(userId: User["id"], settings: Partial<AppSettings>) {
  const current = await userSettings(userId);
  const next = { defaultShareSettings: settings.defaultShareSettings ?? current.defaultShareSettings, keepClosedRecords: settings.keepClosedRecords ?? current.keepClosedRecords };
  await execute(`INSERT INTO user_settings (user_id, settings_json, updated_at) VALUES (?, ?, ?)
    ON CONFLICT(user_id) DO UPDATE SET settings_json=excluded.settings_json, updated_at=excluded.updated_at`, [userId, JSON.stringify(next), new Date().toISOString()]);
}

export async function migrateLocalData(userId: User["id"], data: AppData) {
  if (process.env.ALLOW_LOCAL_DATA_MIGRATION !== "true") return false;
  const key = `local-migration:${userId}`;
  const transaction = await getDb().transaction("write");
  try {
    if (await queryOne<{ value: string }>("SELECT value FROM metadata WHERE key = ?", [key], transaction)) return false;
    for (const entry of data.entries.filter((item) => item.authorId === userId)) await saveEntry(userId, entry, transaction);
    for (const record of data.sharedRecords.filter((item) => item.createdBy === userId)) await saveSharedRecord(userId, record, transaction);
    await execute("INSERT INTO metadata (key, value) VALUES (?, ?)", [key, new Date().toISOString()], transaction);
    await transaction.commit();
    return true;
  } finally {
    transaction.close();
  }
}
