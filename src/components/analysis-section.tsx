import { CircleHelp } from "lucide-react";

export function AnalysisSection({ title, children, muted = false }: { title: string; children: React.ReactNode; muted?: boolean }) {
  return <section className={muted ? "rounded-xl bg-muted/70 p-4" : "border-b border-border py-5 last:border-0"}><h3 className="mb-2 flex items-center gap-2 text-sm font-semibold">{muted && <CircleHelp className="size-4 text-muted-foreground" />}{title}</h3><div className="text-sm leading-7 text-foreground/80">{children}</div></section>;
}
