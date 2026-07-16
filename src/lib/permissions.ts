import type { CommunicationEntry, User } from "./types";

export function canViewEntry(entry: CommunicationEntry, userId: User["id"]) {
  if (entry.authorId === userId) return true;
  return !["draft", "analyzed"].includes(entry.status);
}

export function canEditEntry(entry: CommunicationEntry, userId: User["id"]) {
  return entry.authorId === userId;
}
