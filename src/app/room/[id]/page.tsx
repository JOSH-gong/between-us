"use client";

import { useParams } from "next/navigation";
import { AccessDenied } from "@/components/access-denied";
import { AIChatRoom } from "@/components/ai-chat-room";
import { EmptyState } from "@/components/feedback";
import { canViewEntry } from "@/lib/permissions";
import { useAppStore } from "@/store/app-store";

export default function RoomPage() {
  const { id } = useParams<{ id: string }>();
  const { visibleEntries, activeUser } = useAppStore();
  const entry = visibleEntries.find((item) => item.id === id);
  if (!entry) return <EmptyState title="没有找到这次 AI 对话" />;
  if (!canViewEntry(entry, activeUser.id)) return <AccessDenied description="这次 AI 对话尚未向你开放，只有发起者本人可以查看。" />;
  return <AIChatRoom entry={entry} />;
}
