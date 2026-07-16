import type { ChatMessage, CommunicationEntry } from "./types";

export function getRoomMessages(entry: CommunicationEntry): ChatMessage[] {
  if (entry.messages?.length) return entry.messages;
  const messages: ChatMessage[] = [];
  if (entry.rawContent) messages.push({ id: `${entry.id}-original`, entryId: entry.id, senderId: entry.authorId, content: entry.rawContent, createdAt: entry.createdAt });
  if (entry.analysis) messages.push({ id: `${entry.id}-ai`, entryId: entry.id, senderId: "ai", content: `${entry.analysis.neutralUnderstanding}\n\n我的当前判断：${entry.analysis.coreConcern}\n\n需要留意：${entry.analysis.uncertainAssumptions.join("；")}`, createdAt: entry.analysis.generatedAt });
  messages.push(...entry.responses.map((response) => ({ id: response.id, entryId: entry.id, senderId: response.authorId, content: response.content, createdAt: response.createdAt })));
  return messages;
}

export function isRoomShared(entry: CommunicationEntry) {
  return entry.roomShared ?? !["draft", "analyzed"].includes(entry.status);
}
