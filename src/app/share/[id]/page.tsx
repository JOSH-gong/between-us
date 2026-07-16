"use client";
import { LockKeyhole, Send } from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { AccessDenied } from "@/components/access-denied";
import { PageHeader, SectionCard } from "@/components/feedback";
import { ShareSectionToggle } from "@/components/share-section-toggle";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import type { SharedContentSettings } from "@/lib/types";
import { canEditEntry } from "@/lib/permissions";
import { useAppStore } from "@/store/app-store";

export default function SharePage() {
  const { id } = useParams<{ id: string }>(); const router = useRouter(); const { data, activeUser, partner, updateEntry } = useAppStore(); const entry = data.entries.find((item) => item.id === id);
  const [settings, setSettings] = useState<SharedContentSettings>(entry?.sharedSettings ?? data.settings.defaultShareSettings); const [supplement, setSupplement] = useState(entry?.supplement ?? ""); const [confirmRaw, setConfirmRaw] = useState(false); const [pendingRaw, setPendingRaw] = useState(false);
  if (!entry || !entry.analysis) return <PageHeader title="暂时找不到可分享的整理结果" description="请先返回沟通记录，确认内容是否已完成整理。" />;
  if (!canEditEntry(entry, activeUser.id)) return <AccessDenied description="只有作者本人可以决定分享哪些内容。" />;
  const set = (key: keyof SharedContentSettings, value: boolean) => { if (key === "originalContent" && value) { setPendingRaw(true); setConfirmRaw(true); return; } setSettings((current) => ({ ...current, [key]: value })); };
  const share = () => { updateEntry(id, (current) => ({ ...current, sharedSettings: settings, supplement, status: "awaiting_response", updatedAt: new Date().toISOString() })); router.push(`/entry/${id}`); };
  return <><PageHeader eyebrow="由你决定" title={`让 ${partner.name} 看到哪些内容？`} description="默认只分享你确认后的整理表达。关闭的部分对方无法看到，包括原始内容。" />
    <div className="mx-auto max-w-3xl"><SectionCard><ShareSectionToggle title="整理后的表达" description="你已经确认并可以继续编辑的那段话。" checked={settings.refinedExpression} onCheckedChange={(value) => set("refinedExpression", value)} /><ShareSectionToggle title="AI 的中立理解" description="AI 对这段内容的非判断性概括。" checked={settings.neutralUnderstanding} onCheckedChange={(value) => set("neutralUnderstanding", value)} /><ShareSectionToggle title="已经明确的信息" description="目前能够从你的描述中确认的内容。" checked={settings.confirmedInformation} onCheckedChange={(value) => set("confirmedInformation", value)} /><ShareSectionToggle title="尚不能确定的部分" description="被明确标记为推测、仍需对方确认的内容。" checked={settings.uncertainAssumptions} onCheckedChange={(value) => set("uncertainAssumptions", value)} /><ShareSectionToggle title="原始内容" description="可能包含你尚未整理、只想留给自己的真实表达。" caution checked={settings.originalContent} onCheckedChange={(value) => set("originalContent", value)} /><ShareSectionToggle title="补充说明" description="分享时临时补充的一段自由文本。" checked={settings.supplement} onCheckedChange={(value) => set("supplement", value)} />{settings.supplement && <div className="pt-4"><Textarea value={supplement} onChange={(event) => setSupplement(event.target.value)} placeholder="还有什么想让对方知道？" className="min-h-28" /></div>}</SectionCard>
    <div className="mt-4 flex items-start gap-2 text-xs leading-5 text-muted-foreground"><LockKeyhole className="mt-0.5 size-3.5 shrink-0" />你之后仍可查看自己的完整内容。对方只能看到本页开启的部分。</div><div className="mt-6 flex justify-end gap-3"><Button variant="outline" onClick={() => router.back()}>返回</Button><Button onClick={share} disabled={!Object.values(settings).some(Boolean)}><Send className="size-4" />确认分享</Button></div></div>
    <ConfirmDialog open={confirmRaw} onOpenChange={(open) => { setConfirmRaw(open); if (!open) setPendingRaw(false); }} title="确定分享原始内容吗？" description="原始内容可能包含未经整理的情绪、猜测或敏感信息。开启后，对方会看到你最初写下的完整文字。" confirmLabel="仍然分享" onConfirm={() => { if (pendingRaw) setSettings((current) => ({ ...current, originalContent: true })); }} />
  </>;
}
