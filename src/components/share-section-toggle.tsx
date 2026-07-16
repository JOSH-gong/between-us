import { Switch } from "./ui/switch";

export function ShareSectionToggle({ title, description, checked, onCheckedChange, caution }: { title: string; description: string; checked: boolean; onCheckedChange: (value: boolean) => void; caution?: boolean }) {
  return <div className="flex items-start gap-4 border-b border-border py-4 last:border-0"><div className="min-w-0 flex-1"><p className="text-sm font-medium">{title}{caution && <span className="ml-2 text-xs font-normal text-amber-700">谨慎分享</span>}</p><p className="mt-1 text-xs leading-5 text-muted-foreground">{description}</p></div><Switch checked={checked} onCheckedChange={onCheckedChange} aria-label={title} /></div>;
}
