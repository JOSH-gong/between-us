import { Button } from "./ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "./ui/dialog";

export function ConfirmDialog({ open, onOpenChange, title, description, confirmLabel = "确认", onConfirm, destructive = false }: { open: boolean; onOpenChange: (open: boolean) => void; title: string; description: string; confirmLabel?: string; onConfirm: () => void; destructive?: boolean }) {
  return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent><DialogTitle>{title}</DialogTitle><DialogDescription>{description}</DialogDescription><div className="mt-6 flex justify-end gap-3"><DialogClose asChild><Button variant="outline">取消</Button></DialogClose><Button variant={destructive ? "destructive" : "default"} onClick={() => { onConfirm(); onOpenChange(false); }}>{confirmLabel}</Button></div></DialogContent></Dialog>;
}
