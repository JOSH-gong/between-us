"use client";
import Link from "next/link";
import { ArrowRight, Bot, Clock3, LockKeyhole } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState, PageHeader, SectionCard } from "@/components/feedback";
import { EntryCard } from "@/components/entry-card";
import { useAppStore } from "@/store/app-store";

export default function HomePage() {
  const { data, visibleEntries, activeUser, partner } = useAppStore();
  const displayedEntries = visibleEntries.filter((entry) => data.settings.keepClosedRecords || entry.status !== "closed");
  const incoming = displayedEntries.filter((entry) => entry.authorId !== activeUser.id && !["draft", "archived"].includes(entry.status) && (!entry.viewedBy.includes(activeUser.id) || entry.status === "awaiting_response"));
  const outgoing = displayedEntries.filter((entry) => entry.authorId === activeUser.id && entry.status === "awaiting_response");
  const recent = [...displayedEntries].filter((entry) => entry.status !== "draft" || entry.authorId === activeUser.id).sort((a, b) => +new Date(b.updatedAt) - +new Date(a.updatedAt)).slice(0, 4);
  return <>
    <div className="mb-7 flex items-center justify-between gap-4 lg:hidden"><Link href="/home" className="text-sm font-semibold">我们之间</Link><span className="rounded-full bg-primary-soft px-3 py-1.5 text-xs font-medium text-primary">{activeUser.name} · 已登录</span></div>
    <PageHeader eyebrow={`当前身份 · ${activeUser.name}`} title={`下午好，${activeUser.name}`} description={`先和 AI 把事情聊清楚。需要的时候，再邀请 ${partner.name} 进入同一个三方沟通室。`} />
    <SectionCard className="relative mb-8 overflow-hidden bg-[#f4f6f5] p-6 sm:p-8">
      <div className="max-w-xl"><div className="mb-4 inline-flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-xs text-muted-foreground"><LockKeyhole className="size-3.5 text-primary" />开始时只有你和 AI</div><h2 className="text-xl font-semibold sm:text-2xl">先和 AI 聊，再决定是否邀请对方。</h2><p className="mt-3 text-sm leading-6 text-muted-foreground">AI 会持续追问、给出当前判断、指出未经确认的推测，并抓住真正的主要矛盾。</p><Button className="mt-6" size="lg" onClick={() => location.href = "/write"}><Bot className="size-4" />开始和 AI 对话</Button></div>
    </SectionCard>
    <div className="grid gap-6 xl:grid-cols-2">
      <SectionCard><div className="mb-2 flex items-center justify-between"><h2 className="font-semibold">等待我加入的 AI 对话</h2><span className="text-xs text-muted-foreground">{incoming.length} 件</span></div>{incoming.length ? incoming.slice(0, 3).map((entry) => <EntryCard key={entry.id} entry={entry} activeUser={activeUser} compact />) : <EmptyState title="暂时没有邀请" description="对方开放一段 AI 对话后，会出现在这里。" />}</SectionCard>
      <SectionCard><div className="mb-2 flex items-center justify-between"><h2 className="font-semibold">我已邀请对方的对话</h2><span className="text-xs text-muted-foreground">{outgoing.length} 件</span></div>{outgoing.length ? outgoing.slice(0, 3).map((entry) => <EntryCard key={entry.id} entry={entry} activeUser={activeUser} compact />) : <EmptyState title="还没有开放的对话" description="先和 AI 讨论，准备好后再邀请对方加入。" />}</SectionCard>
    </div>
    <section className="mt-8"><div className="mb-3 flex items-center justify-between"><h2 className="flex items-center gap-2 font-semibold"><Clock3 className="size-4 text-primary" />最近沟通</h2><Link href="/history" className="flex items-center gap-1 text-sm text-primary">查看全部<ArrowRight className="size-4" /></Link></div><div className="rounded-2xl border border-border bg-white px-5 shadow-card">{recent.map((entry) => <EntryCard key={entry.id} entry={entry} activeUser={activeUser} />)}</div></section>
  </>;
}
