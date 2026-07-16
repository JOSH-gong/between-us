"use client";
import { Eye, Send } from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AutosaveIndicator, PageHeader, SectionCard } from "@/components/feedback";
import { AccessDenied } from "@/components/access-denied";
import { LargeTextEditor } from "@/components/large-text-editor";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { uid } from "@/lib/utils";
import { canViewEntry } from "@/lib/permissions";
import { useAppStore } from "@/store/app-store";

export default function RespondPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data, activeUser, updateEntry, setResponseDraft } = useAppStore();
  const entry = data.entries.find((item) => item.id === id);
  const draftKey = `${activeUser.id}:${id}`;
  const [content, setContent] = useState(data.responseDrafts[draftKey] || "");
  const [preview, setPreview] = useState(false);

  useEffect(() => {
    if (!content) return;
    const timer = window.setTimeout(() => setResponseDraft(draftKey, content), 600);
    return () => window.clearTimeout(timer);
  }, [content, draftKey, setResponseDraft]);

  if (!entry) return <PageHeader title="没有找到这条沟通" />;
  if (!canViewEntry(entry, activeUser.id)) return <AccessDenied description="对方尚未把这条私密内容分享给你，因此不能回应。" />;
  const submit = async () => {
    await updateEntry(id, (current) => ({ ...current, responses: [...current.responses, { id: uid("response"), entryId: id, authorId: activeUser.id, content, createdAt: new Date().toISOString() }], status: current.responses.length >= 1 ? "in_discussion" : "responded", updatedAt: new Date().toISOString(), viewedBy: Array.from(new Set([...current.viewedBy, activeUser.id])) }));
    setResponseDraft(draftKey, "");
    router.push(`/entry/${id}`);
  };
  return <>
    <PageHeader eyebrow="自由回应" title={`回应：${entry.title || "这件事"}`} description="你可以解释、表达不同意见，也可以坦白自己还没有完全理解。不需要按步骤回答。" />
    <div className="mx-auto max-w-3xl"><div className="mb-4 flex justify-end"><AutosaveIndicator /></div><SectionCard><LargeTextEditor value={content} onChange={setContent} placeholder="写下你真实的回应。你可以认同，也可以不同意；可以说明当时发生了什么，也可以只说此刻的感受……" minLength={320} /></SectionCard><div className="mt-6 flex justify-end gap-3"><Button variant="outline" onClick={() => setPreview(true)} disabled={!content.trim()}><Eye className="size-4" />预览</Button><Button onClick={() => void submit()} disabled={!content.trim()}><Send className="size-4" />提交回应</Button></div></div>
    <Dialog open={preview} onOpenChange={setPreview}><DialogContent><DialogTitle>回应预览</DialogTitle><DialogDescription>提交后，对方会在这次沟通中看到以下内容。</DialogDescription><div className="mt-5 whitespace-pre-wrap rounded-xl bg-muted p-4 text-sm leading-7">{content}</div></DialogContent></Dialog>
  </>;
}
