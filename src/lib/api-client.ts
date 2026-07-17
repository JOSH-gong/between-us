import type { AIAnalysis, AIChatTurn, AIConsensusDraft, AppData, AppSettings, CommunicationEntry, ConversationReview, SharedRecord, User } from "./types";
import { storage } from "./storage";

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, { credentials: "same-origin", cache: "no-store", ...init, headers: { "Content-Type": "application/json", ...init?.headers } });
  } catch (error) {
    throw new ApiClientError("无法连接服务器。", 0, "NETWORK_ERROR", { cause: error });
  }
  const body = await response.json().catch(() => ({})) as T & { error?: string; code?: string };
  if (!response.ok) {
    const code = body.code || (response.status === 404 ? "ROUTE_NOT_FOUND" : "REQUEST_FAILED");
    throw new ApiClientError(body.error || "请求失败。", response.status, code);
  }
  return body;
}

export class ApiClientError extends Error {
  constructor(message: string, public status: number, public code: string, options?: ErrorOptions) {
    super(message, options);
    this.name = "ApiClientError";
  }
}

export const api = {
  async accounts() { return (await request<{ users: User[] }>("/api/auth/accounts")).users; },
  async session() {
    try { return (await request<{ user: User }>("/api/auth/session")).user; }
    catch (error) { if (error instanceof ApiClientError && error.status === 401) return null; throw error; }
  },
  async login(userId: User["id"], password: string) { return (await request<{ user: User }>("/api/auth/login", { method: "POST", body: JSON.stringify({ userId, password }) })).user; },
  async logout() { await request("/api/auth/logout", { method: "POST", body: "{}" }); },
  async data() { return (await request<{ data: AppData }>("/api/data")).data; },
  async saveEntry(entry: CommunicationEntry) { return (await request<{ entry: CommunicationEntry }>("/api/data", { method: "POST", body: JSON.stringify({ action: "saveEntry", payload: entry }) })).entry; },
  async addSharedRecord(record: SharedRecord) { return (await request<{ record: SharedRecord }>("/api/data", { method: "POST", body: JSON.stringify({ action: "addSharedRecord", payload: record }) })).record; },
  async saveResponseDraft(key: string, content: string) { return request("/api/data", { method: "POST", body: JSON.stringify({ action: "saveResponseDraft", payload: { key, content } }) }); },
  async saveSettings(settings: Partial<AppSettings>) { return request("/api/data", { method: "POST", body: JSON.stringify({ action: "saveSettings", payload: settings }) }); },
  async analyzeEntry(entryId: string) { return (await request<{ result: AIAnalysis }>("/api/ai", { method: "POST", body: JSON.stringify({ action: "analyzeEntry", entryId }) })).result; },
  async reviewConversation(entryId: string) { return (await request<{ result: ConversationReview }>("/api/ai", { method: "POST", body: JSON.stringify({ action: "reviewConversation", entryId }) })).result; },
  async respondInRoom(entryId: string) { return (await request<{ result: AIChatTurn }>("/api/ai", { method: "POST", body: JSON.stringify({ action: "respondInRoom", entryId }) })).result; },
  async summarizeConsensus(entryId: string) { return (await request<{ result: AIConsensusDraft }>("/api/ai", { method: "POST", body: JSON.stringify({ action: "summarizeConsensus", entryId }) })).result; },
  async setConsensusDraft(entryId: string, draft: AIConsensusDraft) { return (await request<{ entry: CommunicationEntry }>("/api/data", { method: "POST", body: JSON.stringify({ action: "setConsensusDraft", payload: { entryId, draft } }) })).entry; },
  async confirmConsensus(entryId: string) { return request<{ entry: CommunicationEntry; record?: SharedRecord }>("/api/data", { method: "POST", body: JSON.stringify({ action: "confirmConsensus", payload: { entryId } }) }); },
  async cancelConsensus(entryId: string) { return (await request<{ entry: CommunicationEntry }>("/api/data", { method: "POST", body: JSON.stringify({ action: "cancelConsensus", payload: { entryId } }) })).entry; },
  async updateProfile(input: { displayName?: string; currentPassword?: string; newPassword?: string }) { return (await request<{ user: User }>("/api/profile", { method: "PATCH", body: JSON.stringify(input) })).user; },
  async migrateLocal(userId: User["id"]) {
    const marker = `between-us:backend-migrated:v1:${userId}`;
    const local = storage.existing();
    if (!local || window.localStorage.getItem(marker)) return null;
    const result = await request<{ data: AppData }>("/api/migrate", { method: "POST", body: JSON.stringify({ data: local }) });
    window.localStorage.setItem(marker, new Date().toISOString());
    return result.data;
  },
};
