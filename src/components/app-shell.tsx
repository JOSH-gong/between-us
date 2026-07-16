"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { BookOpen, Bot, Home, LogOut, MessageSquareText, Settings, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/store/app-store";

const navigation = [
  { href: "/home", label: "首页", icon: Home },
  { href: "/write", label: "和 AI 聊聊", icon: Bot },
  { href: "/history", label: "沟通记录", icon: MessageSquareText },
  { href: "/shared", label: "共同记录", icon: BookOpen },
  { href: "/settings", label: "设置", icon: Settings },
];

function isActive(pathname: string, href: string) {
  if (href === "/home") return pathname === "/home";
  if (href === "/write") return pathname.startsWith("/write") || pathname.startsWith("/room") || pathname.startsWith("/analyze") || pathname.startsWith("/share");
  if (href === "/history") return pathname.startsWith("/history") || pathname.startsWith("/entry") || pathname.startsWith("/respond") || pathname.startsWith("/review");
  return pathname.startsWith(href);
}

export function DesktopSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { activeUser, logout } = useAppStore();
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-border bg-sidebar px-4 py-6 lg:flex lg:flex-col">
      <Link href="/home" className="mb-8 flex items-center gap-3 px-2">
        <span className="grid size-9 place-items-center rounded-xl bg-primary text-white"><ShieldCheck className="size-5" /></span>
        <span><span className="block text-[15px] font-semibold tracking-wide">我们之间</span><span className="block text-[10px] uppercase tracking-[0.2em] text-muted-foreground">Between Us</span></span>
      </Link>
      <nav className="space-y-1">
        {navigation.map(({ href, label, icon: Icon }) => <Link key={href} href={href} className={cn("flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition", isActive(pathname, href) ? "bg-primary-soft font-medium text-primary" : "text-muted-foreground hover:bg-white hover:text-foreground")}><Icon className="size-[18px]" />{label}</Link>)}
      </nav>
      <div className="mt-auto space-y-4">
        <p className="px-2 text-xs leading-5 text-muted-foreground">原始内容默认仅你可见。<br />你决定分享什么。</p>
        <div className="flex items-center gap-3 rounded-xl border border-border bg-white p-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary-soft text-sm font-semibold text-primary">{activeUser.name.slice(0, 1)}</span>
          <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{activeUser.name}</p><p className="text-xs text-muted-foreground">已登录</p></div>
          <button aria-label="退出登录" className="rounded-lg p-2 text-muted-foreground hover:bg-muted hover:text-foreground" onClick={async () => { await logout(); router.replace("/login"); }}><LogOut className="size-4" /></button>
        </div>
      </div>
    </aside>
  );
}

export function MobileBottomNav() {
  const pathname = usePathname();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 flex h-[72px] items-start justify-around border-t border-border bg-white/95 px-2 pt-2 backdrop-blur lg:hidden">
      {navigation.map(({ href, label, icon: Icon }) => <Link key={href} href={href} className={cn("flex min-w-14 flex-col items-center gap-1 rounded-xl px-2 py-1.5 text-[10px]", isActive(pathname, href) ? "text-primary" : "text-muted-foreground")}><Icon className="size-5" /><span>{label === "和 AI 聊聊" ? "AI 对话" : label}</span></Link>)}
    </nav>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { hydrated, isAuthenticated } = useAppStore();
  const immersiveChat = pathname === "/write" || pathname.startsWith("/room/");
  useEffect(() => {
    if (!hydrated) return;
    if (!isAuthenticated && pathname !== "/login") router.replace("/login");
    if (isAuthenticated && pathname === "/login") router.replace("/home");
  }, [hydrated, isAuthenticated, pathname, router]);

  if (!hydrated) return <div className="grid min-h-screen place-items-center bg-background text-sm text-muted-foreground">正在进入…</div>;
  if (pathname === "/login") return <main className="min-h-screen bg-background">{children}</main>;
  if (!isAuthenticated) return <div className="grid min-h-screen place-items-center bg-background text-sm text-muted-foreground">正在前往登录页面…</div>;
  return <div className="min-h-screen bg-background"><DesktopSidebar /><main className="min-h-screen pb-[72px] lg:ml-64 lg:pb-0"><div className={cn("mx-auto w-full max-w-6xl", immersiveChat ? "px-0 py-0 sm:px-8 sm:py-9 lg:px-12 lg:py-11" : "px-5 py-6 sm:px-8 sm:py-9 lg:px-12 lg:py-11")}>{children}</div></main><MobileBottomNav /></div>;
}
