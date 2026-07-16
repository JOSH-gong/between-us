import type { EntryStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

const labels: Record<EntryStatus, string> = { draft: "私密整理", analyzed: "私密整理", shared: "等待回应", awaiting_response: "等待回应", responded: "沟通中", in_discussion: "沟通中", closed: "已结束", archived: "已归档" };

export function StatusBadge({ status }: { status: EntryStatus }) {
  return <span className={cn("inline-flex rounded-full px-2.5 py-1 text-xs font-medium", status === "shared" || status === "awaiting_response" ? "bg-amber-50 text-amber-700" : status === "in_discussion" || status === "responded" ? "bg-blue-50 text-blue-700" : status === "draft" || status === "analyzed" ? "bg-slate-100 text-slate-600" : status === "closed" || status === "archived" ? "bg-stone-100 text-stone-600" : "bg-primary-soft text-primary")}>{labels[status]}</span>;
}
