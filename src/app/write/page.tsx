"use client";

import { Bot, LockKeyhole, Send, Sparkles } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AutoGrowingTextarea } from "@/components/auto-growing-textarea";
import { Button } from "@/components/ui/button";
import type { ChatMessage, CommunicationEntry } from "@/lib/types";
import { uid } from "@/lib/utils";
import { useAppStore } from "@/store/app-store";

export default function NewAIRoomPage() {
  const router = useRouter();
  const { data, activeUser, upsertEntry } = useAppStore();
  const [input, setInput] = useState("");

  const startConversation = async () => {
    const content = input.trim();
    if (!content) return;
    const id = uid("room");
    const now = new Date().toISOString();
    const firstMessage: ChatMessage = { id: uid("message"), entryId: id, senderId: activeUser.id, content, createdAt: now };
    const entry: CommunicationEntry = {
      id,
      title: content.length > 22 ? `${content.slice(0, 22)}…` : content,
      rawContent: content,
      authorId: activeUser.id,
      createdAt: now,
      updatedAt: now,
      status: "draft",
      sharedSettings: { ...data.settings.defaultShareSettings, originalContent: false },
      viewedBy: [],
      responses: [],
      messages: [firstMessage],
      roomShared: false,
    };
    await upsertEntry(entry);
    router.push(`/room/${id}`);
  };

  return <div className="mx-auto flex min-h-[calc(100dvh-72px)] max-w-4xl flex-col overflow-hidden border-b border-border bg-white sm:min-h-[calc(100vh-6rem)] sm:rounded-2xl sm:border sm:shadow-card">
    <header className="flex items-center justify-between border-b border-border px-4 py-4 sm:px-6"><div className="min-w-0"><p className="flex items-center gap-1.5 text-xs text-muted-foreground"><LockKeyhole className="size-3.5 shrink-0" />私密 AI 对话 · 暂时只有你能看到</p><h1 className="mt-1.5 truncate text-xl font-semibold sm:text-lg">先和 AI 说说这件事</h1></div><span className="ml-4 grid size-10 shrink-0 place-items-center rounded-xl bg-primary text-white sm:size-9"><Bot className="size-5" /></span></header>
    <div className="flex flex-1 flex-col justify-start bg-[#fafaf8] px-4 py-5 sm:justify-center sm:px-8 sm:py-8">
      <div className="mx-auto w-full max-w-2xl space-y-4 sm:space-y-6">
        <div className="flex items-start gap-2.5 sm:gap-3"><span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary text-white sm:size-9"><Bot className="size-4" /></span><div className="min-w-0 flex-1"><p className="mb-1.5 text-xs text-muted-foreground">中立 AI</p><div className="space-y-3 rounded-2xl rounded-tl-sm border border-border bg-white px-4 py-3.5 text-sm leading-6 sm:leading-7"><p>你可以从任何地方开始。告诉我发生了什么、你怎么理解，或者此刻最难受的是什么。</p><p>我会陪你一起区分事实、感受和猜测，也会指出哪些判断有依据、哪些推断还需要确认。</p></div></div></div>
        <div className="rounded-xl bg-primary-soft px-3.5 py-3 text-xs leading-5 text-primary sm:px-4"><Sparkles className="mr-1.5 inline size-3.5" />这不是一次性“润色”。AI 会持续回应，并逐步提炼真正的主要矛盾。</div>
      </div>
    </div>
    <div className="border-t border-border bg-white p-3 sm:p-5"><div className="flex items-end gap-2 rounded-2xl border border-border p-2 focus-within:border-primary/50 focus-within:ring-2 focus-within:ring-primary/10"><AutoGrowingTextarea value={input} onChange={(event) => setInput(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); void startConversation(); } }} placeholder="说说你想聊的事…" maxRows={3} className="flex-1 border-0 px-2 py-1.5 text-[15px] leading-6 shadow-none focus:ring-0" /><Button size="sm" onClick={() => void startConversation()} disabled={!input.trim()}><Send className="size-4" /><span className="sm:hidden">开始</span><span className="hidden sm:inline">开始对话</span></Button></div></div>
  </div>;
}
