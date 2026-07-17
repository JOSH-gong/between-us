"use client";

import { LockKeyhole, ShieldCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { User } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/store/app-store";

export default function LoginPage() {
  const router = useRouter();
  const { data, login } = useAppStore();
  const [userId, setUserId] = useState<User["id"]>("me");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    const result = await login(userId, password);
    if (!result.ok) {
      setError(result.error);
      setSubmitting(false);
      return;
    }
    router.replace("/home");
  };

  return <div className="mx-auto grid min-h-screen max-w-6xl items-center px-5 py-10 sm:px-8 lg:grid-cols-[1fr_440px] lg:gap-20 lg:px-12">
    <section className="hidden lg:block"><span className="mb-8 grid size-12 place-items-center rounded-2xl bg-primary text-white"><ShieldCheck className="size-6" /></span><p className="text-xs font-semibold tracking-[0.14em] text-primary">我们之间 · BETWEEN US</p><h1 className="mt-5 max-w-lg text-4xl font-semibold leading-tight">只有被邀请的两个人，<br />才能进入这段对话。</h1><p className="mt-5 max-w-lg text-sm leading-7 text-muted-foreground">先确认自己的身份，再查看属于你的内容。原始文字不会因为登录而自动分享给另一方。</p></section>
    <section className="rounded-2xl border border-border bg-white p-6 shadow-card sm:p-8"><div className="mb-7 lg:hidden"><span className="mb-4 grid size-10 place-items-center rounded-xl bg-primary text-white"><ShieldCheck className="size-5" /></span><p className="text-sm font-semibold">我们之间 · Between Us</p></div><h2 className="text-2xl font-semibold">进入我们的空间</h2><p className="mt-2 text-sm leading-6 text-muted-foreground">请选择自己的身份，并输入登录密码。</p>
      <form onSubmit={submit} className="mt-7"><fieldset><legend className="mb-2 text-sm font-medium">我是</legend><div className="grid grid-cols-2 gap-3">{data.settings.users.map((user) => <button type="button" key={user.id} onClick={() => { setUserId(user.id); setPassword(""); setError(""); }} className={cn("rounded-xl border px-4 py-3 text-left transition", userId === user.id ? "border-primary bg-primary-soft text-primary" : "border-border hover:bg-muted")}><span className="block text-sm font-medium">{user.name}</span></button>)}</div></fieldset>
        <label className="mt-5 block"><span className="mb-2 block text-sm font-medium">登录密码</span><div className="relative"><LockKeyhole className="absolute left-3.5 top-3.5 size-4 text-muted-foreground" /><Input type="password" autoComplete="current-password" value={password} onChange={(event) => { setPassword(event.target.value); setError(""); }} placeholder="输入登录密码" className="pl-10" /></div></label>
        {error && <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}
        <Button type="submit" className="mt-6 w-full" disabled={!password || submitting}>{submitting ? "正在验证…" : "登录"}</Button>
      </form>
    </section>
  </div>;
}
