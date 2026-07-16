import { Textarea } from "./ui/textarea";

export function LargeTextEditor({ value, onChange, placeholder, minLength = 260 }: { value: string; onChange: (value: string) => void; placeholder: string; minLength?: number }) {
  return <div><Textarea value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} className="text-editor" style={{ minHeight: minLength }} /><div className="mt-2 text-right text-xs text-muted-foreground">{value.length} 字</div></div>;
}
