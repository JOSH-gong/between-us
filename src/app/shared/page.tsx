"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { EmptyState, PageHeader, SectionCard } from "@/components/feedback";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { formatDate, uid } from "@/lib/utils";
import { useAppStore } from "@/store/app-store";

export default function SharedPage() {
  const { data, activeUser, addSharedRecord } = useAppStore();
  const [open, setOpen] = useState(false);
  const [content, setContent] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const save = async () => {
    const value = content.trim();
    if (!value || saving) return;
    setSaving(true);
    setError("");
    try {
      await addSharedRecord({ id: uid("record"), content: value, createdAt: new Date().toISOString(), createdBy: activeUser.id });
      setContent("");
      setOpen(false);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "保存失败，请重试。");
    } finally {
      setSaving(false);
    }
  };

  return <>
    <PageHeader title="共同记录" action={<Button size="sm" onClick={() => setOpen(true)}><Plus className="size-4" />新记录</Button>} />
    {data.sharedRecords.length ? <div className="grid gap-4 md:grid-cols-2">{data.sharedRecords.map((record) => {
      const jointlyConfirmed = record.id.startsWith("consensus:");
      return <SectionCard key={record.id}>
        <p className="whitespace-pre-wrap text-sm leading-7">{record.content}</p>
        <p className="mt-5 text-xs text-muted-foreground">{formatDate(record.createdAt, true)} · {jointlyConfirmed ? "双方确认" : `由 ${record.createdBy === activeUser.id ? "我" : "对方"} 记录`}</p>
      </SectionCard>;
    })}</div> : <EmptyState title="还没有共同记录" action={<Button onClick={() => setOpen(true)}>添加记录</Button>} />}
    <Dialog open={open} onOpenChange={setOpen}><DialogContent><DialogTitle>新增共同记录</DialogTitle><DialogDescription>写下你们想一起保留的内容。</DialogDescription><Textarea value={content} onChange={(event) => setContent(event.target.value)} className="mt-5 min-h-36" placeholder="写下内容……" />{error && <p className="mt-3 text-sm text-destructive">{error}</p>}<div className="mt-5 flex justify-end"><Button onClick={() => void save()} disabled={!content.trim() || saving}>{saving ? "保存中…" : "保存"}</Button></div></DialogContent></Dialog>
  </>;
}
