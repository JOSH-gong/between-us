import Link from "next/link";
import { ArrowUpRight, Circle, Trash2 } from "lucide-react";
import type { CommunicationEntry, User } from "@/lib/types";
import { formatDate } from "@/lib/utils";
import { StatusBadge } from "./status-badge";

export function EntryCard({ entry, activeUser, compact = false, onDeleteLocal }: { entry: CommunicationEntry; activeUser: User; compact?: boolean; onDeleteLocal?: (entry: CommunicationEntry) => void }) {
  const authorName = entry.authorId === activeUser.id ? "我" : "对方";
  const unread = entry.authorId !== activeUser.id && !entry.viewedBy.includes(activeUser.id);
  return (
    <div className="group flex items-center gap-2 border-b border-border/80 px-1 py-1 last:border-0 sm:gap-3">
      <Link href={`/room/${entry.id}`} className="flex min-w-0 flex-1 items-center gap-3 py-3 sm:gap-4">
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2"><h3 className="truncate text-sm font-medium sm:text-[15px]">{entry.title || "未命名的内容"}</h3>{unread && <Circle className="size-2 fill-primary text-primary" />}</div>
        <p className="mt-1.5 text-xs text-muted-foreground">{authorName}发起 · {formatDate(entry.createdAt)}{!compact && ` · 更新于 ${formatDate(entry.updatedAt, true)}`}</p>
      </div>
      <StatusBadge status={entry.status} />
      <ArrowUpRight className="hidden size-4 text-muted-foreground transition group-hover:text-primary sm:block" />
      </Link>
      {onDeleteLocal && <button type="button" aria-label="隐藏记录" title="隐藏记录" onClick={() => onDeleteLocal(entry)} className="rounded-lg p-2 text-muted-foreground transition hover:bg-destructive/10 hover:text-destructive"><Trash2 className="size-4" /></button>}
    </div>
  );
}
