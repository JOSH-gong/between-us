"use client";
import { ArrowLeft, RefreshCw, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AnalysisSection } from "@/components/analysis-section";
import { AccessDenied } from "@/components/access-denied";
import { LoadingAnalysis, PageHeader, SectionCard } from "@/components/feedback";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { aiProvider } from "@/lib/ai-provider";
import type { AIAnalysis } from "@/lib/types";
import { canEditEntry } from "@/lib/permissions";
import { useAppStore } from "@/store/app-store";

export default function AnalyzePage() {
  const { id } = useParams<{ id: string }>(); const router = useRouter(); const { data, activeUser, updateEntry } = useAppStore();
  const entry = data.entries.find((item) => item.id === id); const [analysis, setAnalysis] = useState<AIAnalysis | undefined>(entry?.analysis); const [loading, setLoading] = useState(!entry?.analysis); const [aiError, setAIError] = useState("");
  const analyze = async () => { if (!entry || !canEditEntry(entry, activeUser.id)) return; setLoading(true); setAIError(""); try { const result = await aiProvider.analyzeEntry(entry); setAnalysis(result); await updateEntry(id, (current) => ({ ...current, analysis: result, status: "analyzed", updatedAt: new Date().toISOString() })); } catch (error) { setAIError(error instanceof Error ? error.message : "AI 暂时无法整理，请重试。"); } finally { setLoading(false); } };
  useEffect(() => {
    if (!entry || entry.analysis || !canEditEntry(entry, activeUser.id)) return;
    let cancelled = false;
    void aiProvider.analyzeEntry(entry).then((result) => {
      if (cancelled) return;
      setAnalysis(result);
      updateEntry(id, (current) => ({ ...current, analysis: result, status: "analyzed", updatedAt: new Date().toISOString() }));
      setLoading(false);
    }).catch((error: unknown) => { if (!cancelled) { setAIError(error instanceof Error ? error.message : "AI 暂时无法整理，请重试。"); setLoading(false); } });
    return () => { cancelled = true; };
  }, [entry, id, activeUser.id, updateEntry]);
  if (!entry) return <LoadingAnalysis label="正在读取你的内容" />;
  if (!canEditEntry(entry, activeUser.id)) return <AccessDenied description="AI 整理和原始表达只对这条内容的作者开放。" />;
  if (loading) return <LoadingAnalysis />;
  if (!analysis) return <><PageHeader title="AI 暂时无法完成整理" description={aiError || "请稍后重新尝试。"} /><div className="mx-auto max-w-3xl"><Button onClick={() => void analyze()}><RefreshCw className="size-4" />重新整理</Button></div></>;
  const editExpression = (value: string) => { const next = { ...analysis, refinedExpression: value }; setAnalysis(next); updateEntry(id, (current) => ({ ...current, analysis: next, updatedAt: new Date().toISOString() })); };
  return <><PageHeader eyebrow="AI 表达整理" title="把想说的话，整理得更清楚" description="你仍然拥有最后的表达权。下面的任何内容都可以修改，也不会自动分享给对方。" />
    <div className="mx-auto max-w-3xl"><div className="mb-5 flex items-start gap-3 rounded-xl bg-primary-soft px-4 py-3 text-sm leading-6 text-primary"><ShieldCheck className="mt-0.5 size-4 shrink-0" />AI 只帮助整理表达，不代表事实判断，也不能决定谁对谁错。</div><SectionCard><AnalysisSection title="中立理解">{analysis.neutralUnderstanding}</AnalysisSection><AnalysisSection title="你可能真正介意的内容">{analysis.coreConcern}</AnalysisSection><AnalysisSection title="已经明确的信息"><List items={analysis.confirmedInformation} /></AnalysisSection><AnalysisSection title="尚不能确定的推测" muted><List items={analysis.uncertainAssumptions} /></AnalysisSection><div className="pt-5"><h3 className="mb-2 text-sm font-semibold">更容易让对方理解的表达</h3><p className="mb-3 text-xs text-muted-foreground">这是你的话，你可以直接编辑。</p><Textarea value={analysis.refinedExpression} onChange={(event) => editExpression(event.target.value)} className="min-h-52" /></div></SectionCard>
    <div className="mt-6 flex flex-wrap items-center justify-between gap-3"><Button variant="ghost" onClick={() => router.back()}><ArrowLeft className="size-4" />返回修改</Button><div className="flex flex-wrap gap-3"><Button variant="outline" onClick={() => updateEntry(id, (current) => ({ ...current, status: "analyzed" }))}>保存为私密内容</Button><Button variant="outline" onClick={() => void analyze()}><RefreshCw className="size-4" />重新整理</Button><Button onClick={() => router.push(`/share/${id}`)}>进入分享设置</Button></div></div><Link href={`/entry/${id}`} className="mt-5 block text-center text-xs text-muted-foreground hover:text-primary">暂不分享，查看私密内容</Link></div></>;
}
function List({ items }: { items: string[] }) { return <ul className="space-y-1.5">{items.map((item) => <li key={item} className="flex gap-2"><span className="text-primary">—</span><span>{item}</span></li>)}</ul>; }
