import * as React from "react";
import { cn } from "@/lib/utils";

export const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(function Textarea({ className, ...props }, ref) {
  return <textarea ref={ref} className={cn("w-full resize-none rounded-2xl border border-border bg-white px-4 py-3.5 text-[15px] leading-7 outline-none transition focus:border-primary/50 focus:ring-2 focus:ring-primary/10 placeholder:text-muted-foreground", className)} {...props} />;
});
