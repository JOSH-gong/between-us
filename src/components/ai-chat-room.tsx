"use client";

import { Archive, BookOpenCheck, Bot, CheckCircle2, ChevronRight, LoaderCircle, LockKeyhole, MoreHorizontal, RotateCcw, Send, Sparkles, Trash2, Users } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ConfirmDialog } from "./confirm-dialog";
import { AutoGrowingTextarea } from "./auto-growing-textarea";
import { StatusBadge } from "./status-badge";
import { Button } from "./ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "./ui/dialog";
import { aiProvider } from "@/lib/ai-provider";
import { getRoomMessages, isRoomShared } from "@/lib/room";
import type { ChatMessage, CommunicationEntry, EntryStatus } from "@/lib/types";
import { formatDate, uid } from "@/lib/utils";
import { useAppStore } from "@/store/app-store";

export function AIChatRoom({ entry }: { entry: CommunicationEntry }) {
  const router = useRouter();
  const { activeUser, partner, updateEntry, hideEntryLocally, setConsensusDraft, confirmConsensus, cancelConsensus } = useAppStore();
  const messages = getRoomMessages(entry);
  const shared = isRoomShared(entry);
  const isAuthor = entry.authorId === activeUser.id;
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(messages.at(-1)?.senderId !== "ai");
  const [aiError, setAIError] = useState("");
  const [shareConfirm, setShareConfirm] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(false);
  const [manageOpen, setManageOpen] = useState(false);
  const [consensusOpen, setConsensusOpen] = useState(false);
  const [consensusBusy, setConsensusBusy] = useState(false);
  const [consensusError, setConsensusError] = useState("");
  const autoReplyStarted = useRef(false);
  const messageListRef = useRef<HTMLDivElement>(null);
  const hasPositionedMessages = useRef(false);

  useLayoutEffect(() => {
    const list = messageListRef.current;
    if (!list) return;
    list.scrollTo({ top: list.scrollHeight, behavior: hasPositionedMessages.current ? "smooth" : "auto" });
    hasPositionedMessages.current = true;
  }, [entry.id, messages.length, sending]);

  const requestAI = async (nextMessages: ChatMessage[]) => {
    setAIError("");
    try {
      const result = await aiProvider.respondInRoom(entry, nextMessages, activeUser);
      await updateEntry(entry.id, (current) => ({ ...current, messages: [...(current.messages ?? nextMessages), result.message], roomInsight: result.insight, status: isRoomShared(current) ? "in_discussion" : "analyzed", updatedAt: new Date().toISOString() }));
    } catch (error) {
      setAIError(error instanceof Error ? error.message : "AI 暂时无法回应，请重试。");
    } finally {
      setSending(false);
    }
  };

  useEffect(() => {
    if (autoReplyStarted.current || messages.length === 0 || messages.at(-1)?.senderId === "ai") return;
    autoReplyStarted.current = true;
    setAIError("");
    void aiProvider.respondInRoom(entry, messages, activeUser).then((result) => {
      updateEntry(entry.id, (current) => ({ ...current, messages: [...(current.messages ?? messages), result.message], roomInsight: result.insight, status: isRoomShared(current) ? "in_discussion" : "analyzed", updatedAt: new Date().toISOString() }));
      setSending(false);
    }).catch((error: unknown) => {
      setAIError(error instanceof Error ? error.message : "AI 暂时无法回应，请重试。");
      setSending(false);
    });
  }, [activeUser, entry, messages, updateEntry]);

  const send = async () => {
    const content = input.trim();
    if (!content || sending) return;
    const message: ChatMessage = { id: uid("message"), entryId: entry.id, senderId: activeUser.id, content, createdAt: new Date().toISOString() };
    const nextMessages = [...messages, message];
    autoReplyStarted.current = true;
    setInput("");
    setSending(true);
    await updateEntry(entry.id, (current) => ({ ...current, messages: nextMessages, status: shared ? "in_discussion" : current.status, updatedAt: new Date().toISOString() }));
    await requestAI(nextMessages);
  };

  const shareRoom = () => updateEntry(entry.id, (current) => ({ ...current, messages: getRoomMessages(current), roomShared: true, status: "awaiting_response", updatedAt: new Date().toISOString() }));

  const humanSpeakers = new Set(messages.filter((message) => message.senderId !== "ai").map((message) => message.senderId));
  const bothHaveSpoken = humanSpeakers.has("me") && humanSpeakers.has("partner");

  const prepareConsensus = async () => {
    setManageOpen(false);
    setConsensusOpen(true);
    if (entry.consensus) return;
    setConsensusBusy(true);
    setConsensusError("");
    try {
      const draft = await aiProvider.summarizeConsensus(entry, messages);
      await setConsensusDraft(entry.id, draft);
    } catch (error) {
      setConsensusError(error instanceof Error ? error.message : "AI 暂时无法整理共识，请重试。");
    } finally {
      setConsensusBusy(false);
    }
  };

  const confirmCurrentConsensus = async () => {
    setConsensusBusy(true);
    setConsensusError("");
    try {
      await confirmConsensus(entry.id);
    } catch (error) {
      setConsensusError(error instanceof Error ? error.message : "确认失败，请重试。");
    } finally {
      setConsensusBusy(false);
    }
  };

  const continueDiscussion = async () => {
    setConsensusBusy(true);
    setConsensusError("");
    try {
      await cancelConsensus(entry.id);
      setConsensusOpen(false);
    } catch (error) {
      setConsensusError(error instanceof Error ? error.message : "暂时无法继续沟通，请重试。");
    } finally {
      setConsensusBusy(false);
    }
  };

  const changeStatus = async (status: EntryStatus) => {
    await updateEntry(entry.id, (current) => ({ ...current, status, updatedAt: new Date().toISOString() }));
    setManageOpen(false);
  };

  const inactive = entry.status === "closed" || entry.status === "archived";

  return <div className="grid h-[calc(100dvh-72px)] min-h-0 gap-0 sm:h-auto sm:min-h-[calc(100vh-5rem)] sm:gap-6 xl:h-[calc(100dvh-5.5rem)] xl:min-h-0 xl:grid-cols-[minmax(0,1fr)_320px] xl:overflow-hidden">
    <section className="flex h-full min-h-0 flex-col overflow-hidden border-b border-border bg-white sm:h-auto sm:min-h-[680px] sm:rounded-2xl sm:border sm:shadow-card xl:h-full xl:min-h-0">
      <header className="flex items-start justify-between gap-4 border-b border-border px-5 py-4 sm:px-6"><div className="min-w-0"><div className="mb-1 flex items-center gap-2 text-xs text-muted-foreground">{shared ? <><Users className="size-3.5" />三方沟通室 · 双方可见</> : <><LockKeyhole className="size-3.5" />私密 AI 对话 · 仅你可见</>}</div><h1 className="truncate text-lg font-semibold">{entry.title || "和 AI 说说这件事"}</h1></div><div className="flex shrink-0 items-center gap-2">{isAuthor && !shared && <Button size="sm" variant="outline" onClick={() => setShareConfirm(true)}><Users className="size-4" /><span className="hidden sm:inline">邀请 {partner.name} 查看并加入</span></Button>}<button type="button" aria-label="管理这次沟通" title="管理这次沟通" onClick={() => setManageOpen(true)} className="rounded-lg border border-border p-2.5 text-muted-foreground transition hover:bg-muted hover:text-foreground"><MoreHorizontal className="size-4" /></button></div></header>
      <MobileRoomInsight entry={entry} />
      <div ref={messageListRef} className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain bg-[#fafaf8] px-4 py-6 sm:px-6">
        {messages.map((message) => <ChatBubble key={message.id} message={message} activeUserId={activeUser.id} currentName={activeUser.name} partnerName={partner.name} />)}
        {sending && <div className="flex gap-3"><span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary text-white"><Bot className="size-4" /></span><div className="rounded-2xl rounded-tl-sm border border-border bg-white px-4 py-3 text-sm text-muted-foreground">AI 正在重新理解双方的表达<span className="ml-1 animate-pulse">…</span></div></div>}
      </div>
      <div className="border-t border-border bg-white p-3 sm:p-5">{aiError && <p className="mb-2 text-xs text-destructive">{aiError}</p>}{entry.consensus && !entry.consensus.sharedRecordId && <button type="button" onClick={() => setConsensusOpen(true)} className="mb-3 flex w-full items-center gap-3 rounded-xl bg-primary-soft px-4 py-3 text-left text-primary"><Sparkles className="size-4 shrink-0" /><span className="min-w-0 flex-1"><span className="block text-sm font-medium">AI 已整理一份共同结论</span><span className="mt-0.5 block text-xs text-primary/70">{entry.consensus.confirmedBy.includes(activeUser.id) ? `你已确认，等待 ${partner.name}` : "查看内容并决定是否确认"}</span></span><ChevronRight className="size-4 shrink-0" /></button>}{inactive ? <div className="flex items-center justify-between gap-3 rounded-2xl bg-muted px-4 py-3"><div><p className="text-sm font-medium">{entry.status === "archived" ? "这次沟通已归档" : "这次沟通已结束"}</p><p className="mt-0.5 text-xs text-muted-foreground">{entry.consensus?.sharedRecordId ? "双方确认的结论已保存到共同记录。" : "需要时可以继续沟通。"}</p></div><Button size="sm" variant="outline" onClick={() => void changeStatus("in_discussion")}><RotateCcw className="size-4" />继续沟通</Button></div> : <div className="flex items-end gap-2 rounded-2xl border border-border bg-white p-2 focus-within:border-primary/50 focus-within:ring-2 focus-within:ring-primary/10"><AutoGrowingTextarea value={input} onChange={(event) => setInput(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); void send(); } }} placeholder={shared ? "说说你的想法…" : "继续和 AI 聊聊…"} maxRows={3} className="flex-1 border-0 px-2 py-1.5 text-[15px] leading-6 shadow-none focus:ring-0" /><Button size="sm" onClick={() => void send()} disabled={!input.trim() || sending}><Send className="size-4" /><span className="hidden sm:inline">发送给 AI</span></Button></div>}</div>
    </section>
    <RoomInsightPanel entry={entry} />
    <ConfirmDialog open={shareConfirm} onOpenChange={setShareConfirm} title={`邀请 ${partner.name} 加入这次 AI 对话？`} description="对方将能看到当前整段 AI 对话，包括你此前输入的内容和 AI 的判断；加入后，双方都可以继续在同一个输入框发言。" confirmLabel="开放对话并邀请" onConfirm={shareRoom} />
    <Dialog open={manageOpen} onOpenChange={setManageOpen}><DialogContent className="max-w-sm p-5"><DialogTitle>管理这次沟通</DialogTitle><div className="mt-4 flex items-center justify-between rounded-xl bg-muted px-3 py-2.5"><span className="text-sm text-muted-foreground">当前状态</span><StatusBadge status={entry.status} /></div><div className="mt-4 grid gap-2">{!inactive && shared && bothHaveSpoken && <Button variant="outline" className="justify-start" onClick={() => void prepareConsensus()}><Sparkles className="size-4" />{entry.consensus ? "查看共同结论" : "整理共同结论"}</Button>}{!inactive && (!shared || !bothHaveSpoken) && <Button variant="outline" className="justify-start" onClick={() => void changeStatus("closed")}><CheckCircle2 className="size-4" />结束这次沟通</Button>}{entry.status === "closed" && <Button variant="outline" className="justify-start" onClick={() => void changeStatus("archived")}><Archive className="size-4" />归档这次沟通</Button>}{inactive && <Button variant="outline" className="justify-start" onClick={() => void changeStatus("in_discussion")}><RotateCcw className="size-4" />重新开始沟通</Button>}<Button variant="ghost" className="justify-start text-destructive hover:bg-destructive/10 hover:text-destructive" onClick={() => { setManageOpen(false); setDeleteConfirm(true); }}><Trash2 className="size-4" />隐藏记录</Button></div></DialogContent></Dialog>
    <Dialog open={consensusOpen} onOpenChange={setConsensusOpen}><DialogContent className="max-w-lg p-5"><DialogTitle>{entry.consensus?.sharedRecordId ? "共同结论已保存" : "确认共同结论"}</DialogTitle><DialogDescription>{entry.consensus?.sharedRecordId ? "这份内容已经进入共同记录。" : "AI 根据双方的实际对话整理。只有两个人都确认后，才会写入共同记录并结束这次沟通。"}</DialogDescription>{consensusBusy && !entry.consensus ? <div className="my-8 flex items-center justify-center gap-2 text-sm text-muted-foreground"><LoaderCircle className="size-4 animate-spin" />AI 正在整理双方达成的共识</div> : entry.consensus ? <><div className="mt-5 whitespace-pre-wrap rounded-xl bg-muted p-4 text-sm leading-7">{entry.consensus.content}</div><div className="mt-4 flex flex-wrap gap-2 text-xs"><span className={`rounded-full px-3 py-1.5 ${entry.consensus.confirmedBy.includes(activeUser.id) ? "bg-primary-soft text-primary" : "bg-muted text-muted-foreground"}`}>{activeUser.name} · {entry.consensus.confirmedBy.includes(activeUser.id) ? "已确认" : "待确认"}</span><span className={`rounded-full px-3 py-1.5 ${entry.consensus.confirmedBy.includes(partner.id) ? "bg-primary-soft text-primary" : "bg-muted text-muted-foreground"}`}>{partner.name} · {entry.consensus.confirmedBy.includes(partner.id) ? "已确认" : "待确认"}</span></div></> : null}{consensusError && <p className="mt-4 text-sm text-destructive">{consensusError}</p>}<div className="mt-6 flex flex-wrap justify-end gap-2">{entry.consensus?.sharedRecordId ? <Button onClick={() => router.push("/shared")}><BookOpenCheck className="size-4" />查看共同记录</Button> : <>{entry.consensus && <Button variant="ghost" onClick={() => void continueDiscussion()} disabled={consensusBusy}>继续讨论</Button>}{entry.consensus && !entry.consensus.confirmedBy.includes(activeUser.id) && <Button onClick={() => void confirmCurrentConsensus()} disabled={consensusBusy}><CheckCircle2 className="size-4" />我确认这份共识</Button>}{entry.consensus?.confirmedBy.includes(activeUser.id) && <Button disabled>等待 {partner.name} 确认</Button>}{!entry.consensus && !consensusBusy && <Button onClick={() => void prepareConsensus()}><RotateCcw className="size-4" />重新整理</Button>}</>}</div></DialogContent></Dialog>
    <ConfirmDialog open={deleteConfirm} onOpenChange={setDeleteConfirm} title="从这台设备隐藏记录？" description="隐藏后不会影响对方看到的内容。" confirmLabel="隐藏记录" destructive onConfirm={() => { hideEntryLocally(entry); router.replace("/history"); }} />
  </div>;
}

function ChatBubble({ message, activeUserId, currentName, partnerName }: { message: ChatMessage; activeUserId: "me" | "partner"; currentName: string; partnerName: string }) {
  const isAI = message.senderId === "ai";
  const isMine = message.senderId === activeUserId;
  const name = isAI ? "中立 AI" : isMine ? currentName : partnerName;
  return <div className={`flex gap-3 ${isMine ? "flex-row-reverse" : ""}`}><span className={`grid size-8 shrink-0 place-items-center rounded-full text-xs font-semibold ${isAI ? "bg-primary text-white" : isMine ? "bg-slate-700 text-white" : "bg-stone-200 text-stone-700"}`}>{isAI ? <Bot className="size-4" /> : name.slice(0, 1)}</span><div className={`max-w-[86%] sm:max-w-[75%] ${isMine ? "text-right" : ""}`}><div className="mb-1.5 text-xs text-muted-foreground">{name} · {formatDate(message.createdAt, true)}</div><div className={`whitespace-pre-wrap rounded-2xl px-4 py-3 text-left text-sm leading-7 ${isAI ? "rounded-tl-sm border border-border bg-white" : isMine ? "rounded-tr-sm bg-primary text-white" : "rounded-tl-sm bg-stone-200/70"}`}>{message.content}</div></div></div>;
}

function MobileRoomInsight({ entry }: { entry: CommunicationEntry }) {
  const [open, setOpen] = useState(false);
  const summary = entry.roomInsight?.coreConflict || "继续聊下去后，AI 会在这里更新主要矛盾和当前判断。";
  return <div className="border-b border-border bg-white px-4 py-3 xl:hidden"><button type="button" onClick={() => setOpen(true)} className="flex w-full items-center gap-3 rounded-xl bg-primary-soft px-3.5 py-3 text-left text-primary"><span className="grid size-8 shrink-0 place-items-center rounded-lg bg-white"><Bot className="size-4" /></span><span className="min-w-0 flex-1"><span className="block text-xs font-semibold">AI 当前判断</span><span className="mt-1 block truncate text-xs text-primary/75">{summary}</span></span><ChevronRight className="size-4 shrink-0" /></button><Dialog open={open} onOpenChange={setOpen}><DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto p-5"><DialogTitle className="flex items-center gap-2"><Bot className="size-5 text-primary" />AI 当前判断</DialogTitle><DialogDescription>这是根据目前对话形成的暂时理解，会随着双方继续表达而更新。</DialogDescription><div className="mt-5"><RoomInsightPanel entry={entry} embedded /></div></DialogContent></Dialog></div>;
}

function RoomInsightPanel({ entry, embedded = false }: { entry: CommunicationEntry; embedded?: boolean }) {
  const { data } = useAppStore();
  const insight = entry.roomInsight;
  const userName = (id: "me" | "partner") => data.settings.users.find((user) => user.id === id)?.name ?? "对方";
  return <aside className={embedded ? "space-y-4" : "hidden space-y-4 xl:block xl:h-full xl:overflow-y-auto xl:overscroll-contain xl:pr-1"}><section className="rounded-2xl border border-border bg-white p-5 shadow-card"><div className="mb-4 flex items-center gap-2"><Bot className="size-4 text-primary" /><h2 className="text-sm font-semibold">AI 当前判断</h2></div>{insight ? <><p className="text-xs font-medium text-muted-foreground">主要矛盾</p><p className="mt-2 text-sm font-medium leading-6">{insight.coreConflict}</p><div className="my-4 border-t border-border" /><p className="text-xs font-medium text-muted-foreground">判断与边界</p><p className="mt-2 text-sm leading-6 text-foreground/80">{insight.currentJudgement}</p></> : <p className="text-sm leading-6 text-muted-foreground">继续和 AI 说说具体发生了什么。AI 会在这里更新主要矛盾与当前判断。</p>}</section>{insight?.perspectives.length ? <section className="rounded-2xl border border-border bg-white p-5 shadow-card"><h2 className="mb-3 text-sm font-semibold">双方分别在意什么</h2><div className="space-y-3">{insight.perspectives.map((perspective) => <div key={perspective.userId} className="rounded-xl bg-muted p-3"><p className="text-xs font-medium text-primary">{userName(perspective.userId)}</p><p className="mt-1.5 text-xs leading-5 text-foreground/75">{perspective.summary}</p></div>)}</div></section> : null}{insight?.openQuestions.length ? <section className="rounded-2xl border border-border bg-white p-5 shadow-card"><h2 className="mb-3 text-sm font-semibold">还需要确认</h2><ul className="space-y-2 text-xs leading-5 text-muted-foreground">{insight.openQuestions.map((question) => <li key={question}>— {question}</li>)}</ul></section> : null}</aside>;
}
