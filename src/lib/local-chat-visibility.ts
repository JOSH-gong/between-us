import type { CommunicationEntry, User } from "./types";

export type LocallyHiddenChats = Record<string, string>;

const keyFor = (userId: User["id"]) => `between-us:hidden-chats:v1:${userId}`;

export const localChatVisibility = {
  read(userId: User["id"]): LocallyHiddenChats {
    if (typeof window === "undefined") return {};
    try {
      const value = window.localStorage.getItem(keyFor(userId));
      if (!value) return {};
      const parsed = JSON.parse(value) as unknown;
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
      return Object.fromEntries(Object.entries(parsed).filter((item): item is [string, string] => typeof item[1] === "string"));
    } catch {
      return {};
    }
  },

  hide(userId: User["id"], entry: CommunicationEntry, current: LocallyHiddenChats) {
    const next = { ...current, [entry.id]: new Date().toISOString() };
    window.localStorage.setItem(keyFor(userId), JSON.stringify(next));
    return next;
  },
};

export function isChatLocallyHidden(entry: CommunicationEntry, hidden: LocallyHiddenChats) {
  return Object.hasOwn(hidden, entry.id);
}
