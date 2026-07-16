import { Check, Cloud, LoaderCircle } from "lucide-react";
import { cn } from "@/lib/utils";

export function AutosaveIndicator({ saving = false }: { saving?: boolean }) {
  return <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">{saving ? <LoaderCircle className="size-3.5 animate-spin" /> : <Cloud className="size-3.5" />}{saving ? "正在保存…" : "已自动保存"}</span>;
}

export function LoadingAnalysis({ label = "正在整理你的表达" }: { label?: string }) {
  return <div className="mx-auto flex min-h-[420px] max-w-md flex-col items-center justify-center text-center"><span className="relative mb-6 grid size-14 place-items-center rounded-2xl bg-primary-soft text-primary"><LoaderCircle className="size-6 animate-spin" /></span><h2 className="text-xl font-semibold">{label}</h2></div>;
}

export function EmptyState({ title, description, action }: { title: string; description?: string; action?: React.ReactNode }) {
  return <div className="rounded-2xl border border-dashed border-border px-6 py-12 text-center"><span className="mx-auto mb-4 grid size-10 place-items-center rounded-full bg-primary-soft text-primary"><Check className="size-5" /></span><h3 className="font-medium">{title}</h3>{description && <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-muted-foreground">{description}</p>}{action && <div className="mt-5">{action}</div>}</div>;
}

export function PageHeader({ eyebrow, title, description, action }: { eyebrow?: string; title: string; description?: string; action?: React.ReactNode }) {
  return <header className="mb-8 flex items-start justify-between gap-4 sm:gap-5"><div className="min-w-0 flex-1">{eyebrow && <p className="mb-2 text-xs font-semibold tracking-[0.12em] text-primary">{eyebrow}</p>}<h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>{description && <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">{description}</p>}</div>{action && <div className="shrink-0">{action}</div>}</header>;
}

export function SectionCard({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <section className={cn("rounded-2xl border border-border bg-white p-5 shadow-card sm:p-6", className)}>{children}</section>;
}
