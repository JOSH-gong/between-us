"use client";

import { LockKeyhole } from "lucide-react";
import { Button } from "./ui/button";

export function AccessDenied({ description = "这部分内容只对它的作者开放。" }: { description?: string }) {
  return <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center text-center"><span className="mb-5 grid size-12 place-items-center rounded-2xl bg-primary-soft text-primary"><LockKeyhole className="size-5" /></span><h1 className="text-xl font-semibold">你没有权限查看此页面</h1><p className="mt-3 text-sm leading-6 text-muted-foreground">{description}</p><Button className="mt-6" onClick={() => { window.location.href = "/home"; }}>返回首页</Button></div>;
}
