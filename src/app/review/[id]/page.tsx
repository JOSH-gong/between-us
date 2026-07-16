"use client";
import { Archive, Pause, RotateCcw, Sparkles } from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AnalysisSection } from "@/components/analysis-section";
import { AccessDenied } from "@/components/access-denied";
import { LoadingAnalysis, PageHeader, SectionCard } from "@/components/feedback";
import { Button } from "@/components/ui/button";
import { aiProvider } from "@/lib/ai-provider";
import type { ConversationReview } from "@/lib/types";
import { canViewEntry } from "@/lib/permissions";
import { useAppStore } from "@/store/app-store";

export default function ReviewPage() {
  const { id } = useParams<{ id: string }>(); const router = useRouter(); const { data, activeUser, partner, updateEntry } = useAppStore(); const entry = data.entries.find((item) => item.id === id); const [review, setReview] = useState<ConversationReview | undefined>(entry?.review); const [loading, setLoading] = useState(!entry?.review); const [aiError, setAIError] = useState("");
  useEffect(() => {
    if (!entry || entry.review || !canViewEntry(entry, activeUser.id)) return;
    let cancelled = false;
    void aiProvider.reviewConversation(entry, entry.responses).then((result) => {
      if (cancelled) return;
      setReview(result);
      updateEntry(id, (current) => ({ ...current, review: result, status: "in_discussion", updatedAt: new Date().toISOString() }));
      setLoading(false);
    }).catch((error: unknown) => { if (!cancelled) { setAIError(error instanceof Error ? error.message : "AI 暂时无法整理，请重试。"); setLoading(false); } });
    return () => { cancelled = true; };
  }, [entry, id, activeUser.id, updateEntry]);
  if (!entry) return <LoadingAnalysis label="正在读取沟通内容" />;
  if (!canViewEntry(entry, activeUser.id)) return <AccessDenied description="这条沟通尚未向你开放。" />;
  if (loading) return <LoadingAnalysis label="正在综合双方的表达" />;
  if (!review) return <PageHeader title="AI 暂时无法综合这次沟通" description={aiError || "请稍后重新打开此页面尝试。"} />;
  const setStatus = (status: import("@/lib/types").EntryStatus) => { updateEntry(id, (current) => ({ ...current, status, updatedAt: new Date().toISOString() })); router.push(`/entry/${id}`); };
  return <><PageHeader eyebrow="双方沟通整理" title={entry.title || "这次沟通"} /><div className="mx-auto max-w-4xl"><SectionCard><AnalysisSection title="已经理解一致的地方"><List items={review.aligned} /></AnalysisSection><AnalysisSection title="仍然存在差异的地方"><List items={review.differences} /></AnalysisSection><AnalysisSection title="双方各自在意的内容"><ul className="space-y-3">{review.concerns.map((concern, index) => <li key={`${concern.userId}-${index}`}><span className="mr-2 font-medium text-primary">{concern.userId === activeUser.id ? activeUser.name : partner.name}</span>{concern.content}</li>)}</ul></AnalysisSection><AnalysisSection title="尚未解决的问题" muted><List items={review.unresolved} /></AnalysisSection><AnalysisSection title="可以继续沟通的方向"><List items={review.directions} /></AnalysisSection></SectionCard><div className="mt-6 flex flex-wrap gap-3"><Button onClick={() => router.push(`/respond/${id}`)}><RotateCcw className="size-4" />继续回应</Button><Button variant="outline" onClick={() => setStatus("in_discussion")}><Pause className="size-4" />暂时停一下</Button><Button variant="secondary" onClick={() => router.push(`/room/${id}`)}><Sparkles className="size-4" />与 AI 整理共同结论</Button><Button variant="ghost" onClick={() => setStatus("archived")}><Archive className="size-4" />归档</Button></div></div></>;
}
function List({ items }: { items: string[] }) { return <ul className="space-y-1.5">{items.map((item) => <li key={item}>— {item}</li>)}</ul>; }
