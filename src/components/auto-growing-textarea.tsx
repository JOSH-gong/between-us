"use client";

import { useCallback, useLayoutEffect, useRef } from "react";
import { Textarea } from "./ui/textarea";
import { cn } from "@/lib/utils";

interface AutoGrowingTextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  maxRows?: number;
}

export function AutoGrowingTextarea({ className, maxRows = 3, onInput, value, ...props }: AutoGrowingTextareaProps) {
  const ref = useRef<HTMLTextAreaElement>(null);

  const resize = useCallback(() => {
    const element = ref.current;
    if (!element) return;
    element.style.height = "auto";
    const styles = window.getComputedStyle(element);
    const lineHeight = Number.parseFloat(styles.lineHeight) || 24;
    const verticalPadding = Number.parseFloat(styles.paddingTop) + Number.parseFloat(styles.paddingBottom);
    const maxHeight = lineHeight * maxRows + verticalPadding;
    element.style.height = `${Math.min(element.scrollHeight, maxHeight)}px`;
    element.style.overflowY = element.scrollHeight > maxHeight ? "auto" : "hidden";
  }, [maxRows]);

  useLayoutEffect(() => {
    resize();
  }, [resize, value]);

  return <Textarea ref={ref} rows={1} value={value} onInput={(event) => { resize(); onInput?.(event); }} className={cn("min-h-0 overflow-y-hidden", className)} {...props} />;
}
