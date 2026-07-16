"use client";

import { Search } from "lucide-react";
import { useState } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { EntryCard } from "@/components/entry-card";
import { EmptyState, PageHeader } from "@/components/feedback";
import { Input } from "@/components/ui/input";
import { entryStatusFilters, matchesEntryStatusFilter, type EntryStatusFilter } from "@/lib/entry-status";
import type { CommunicationEntry } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/store/app-store";

export default function HistoryPage() {
  const { data, visibleEntries, activeUser, hideEntryLocally } = useAppStore();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<EntryStatusFilter>("all");
  const [deleteTarget, setDeleteTarget] = useState<CommunicationEntry | null>(null);
  const entries = [...visibleEntries]
    .filter((entry) => (data.settings.keepClosedRecords || entry.status !== "closed") && (entry.status !== "draft" || entry.authorId === activeUser.id) && matchesEntryStatusFilter(entry.status, status) && entry.title.toLowerCase().includes(query.toLowerCase()))
    .sort((a, b) => +new Date(b.updatedAt) - +new Date(a.updatedAt));

  return <>
    <PageHeader title="沟通记录" />
    <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-center"><div className="relative max-w-md flex-1"><Search className="absolute left-3.5 top-3.5 size-4 text-muted-foreground" /><Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜索标题" className="pl-10" /></div><div className="flex gap-1 overflow-x-auto rounded-xl bg-muted p-1">{entryStatusFilters.filter((filter) => data.settings.keepClosedRecords || filter.value !== "closed").map((filter) => <button key={filter.value} onClick={() => setStatus(filter.value)} className={cn("whitespace-nowrap rounded-lg px-3 py-2 text-xs", status === filter.value ? "bg-white font-medium text-primary shadow-sm" : "text-muted-foreground")}>{filter.label}</button>)}</div></div>
    {entries.length ? <div className="rounded-2xl border border-border bg-white px-5 shadow-card">{entries.map((entry) => <EntryCard key={entry.id} entry={entry} activeUser={activeUser} onDeleteLocal={setDeleteTarget} />)}</div> : <EmptyState title="没有符合条件的记录" description="换一个关键词或状态试试。" />}
    <ConfirmDialog open={deleteTarget !== null} onOpenChange={(open) => { if (!open) setDeleteTarget(null); }} title="从这台设备隐藏记录？" description="隐藏后不会影响对方看到的内容。" confirmLabel="隐藏记录" destructive onConfirm={() => { if (deleteTarget) hideEntryLocally(deleteTarget); setDeleteTarget(null); }} />
  </>;
}
