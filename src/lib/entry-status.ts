import type { EntryStatus } from "@/lib/types";

export type EntryStatusFilter =
  | "all"
  | "private"
  | "awaiting"
  | "discussion"
  | "closed"
  | "archived";

export const entryStatusFilters: { label: string; value: EntryStatusFilter }[] = [
  { label: "全部", value: "all" },
  { label: "私密整理", value: "private" },
  { label: "等待回应", value: "awaiting" },
  { label: "沟通中", value: "discussion" },
  { label: "已结束", value: "closed" },
  { label: "已归档", value: "archived" },
];

const statusGroups: Record<Exclude<EntryStatusFilter, "all">, EntryStatus[]> = {
  private: ["draft", "analyzed"],
  awaiting: ["shared", "awaiting_response"],
  discussion: ["responded", "in_discussion"],
  closed: ["closed"],
  archived: ["archived"],
};

export function matchesEntryStatusFilter(status: EntryStatus, filter: EntryStatusFilter) {
  return filter === "all" || statusGroups[filter].includes(status);
}
