"use client";

import { Bot, Check, KeyRound, LogOut, Shield } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { PageHeader, SectionCard } from "@/components/feedback";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { useAppStore } from "@/store/app-store";

export default function SettingsPage() {
  const router = useRouter();
  const { data, activeUser, updateSettings, updateProfile, logout } = useAppStore();
  const [displayName, setDisplayName] = useState(activeUser.name);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [profileMessage, setProfileMessage] = useState("");
  const [passwordMessage, setPasswordMessage] = useState("");

  const saveName = async () => {
    const result = await updateProfile({ displayName });
    setProfileMessage(result.ok ? "显示名称已更新。" : result.error || "修改失败。 ");
  };
  const savePassword = async () => {
    if (newPassword !== confirmPassword) { setPasswordMessage("两次输入的新密码不一致。 "); return; }
    const result = await updateProfile({ currentPassword, newPassword });
    setPasswordMessage(result.ok ? "登录密码已更新。" : result.error || "修改失败。 ");
    if (result.ok) { setCurrentPassword(""); setNewPassword(""); setConfirmPassword(""); }
  };

  return <><PageHeader eyebrow="账户与共同空间" title="设置" description="你只能修改自己的名称和登录密码。对方资料由对方登录后自行修改。" /><div className="mx-auto max-w-3xl space-y-6">
    <SectionCard><div className="flex items-center justify-between gap-4"><div><p className="text-xs text-muted-foreground">当前登录身份</p><h2 className="mt-1 font-semibold">{activeUser.name}</h2></div><Button variant="outline" onClick={async () => { await logout(); router.replace("/login"); }}><LogOut className="size-4" />退出登录</Button></div><div className="mt-5 border-t border-border pt-5"><label><span className="mb-2 block text-sm font-medium">我的显示名称</span><div className="flex gap-3"><Input className="min-w-0 flex-1" value={displayName} onChange={(event) => { setDisplayName(event.target.value); setProfileMessage(""); }} maxLength={30} /><Button onClick={() => void saveName()} disabled={!displayName.trim()}>保存名称</Button></div></label>{profileMessage && <p className="mt-3 flex items-center gap-1.5 text-xs text-primary"><Check className="size-3.5" />{profileMessage}</p>}</div></SectionCard>
    <SectionCard><div className="mb-4 flex items-center gap-2"><KeyRound className="size-4 text-primary" /><h2 className="font-semibold">修改登录密码</h2></div><div className="space-y-4"><label className="block"><span className="mb-2 block text-xs text-muted-foreground">当前密码</span><Input type="password" autoComplete="current-password" value={currentPassword} onChange={(event) => { setCurrentPassword(event.target.value); setPasswordMessage(""); }} /></label><label className="block"><span className="mb-2 block text-xs text-muted-foreground">新密码</span><Input type="password" autoComplete="new-password" value={newPassword} onChange={(event) => { setNewPassword(event.target.value); setPasswordMessage(""); }} /></label><label className="block"><span className="mb-2 block text-xs text-muted-foreground">再次输入新密码</span><Input type="password" autoComplete="new-password" value={confirmPassword} onChange={(event) => { setConfirmPassword(event.target.value); setPasswordMessage(""); }} /></label><Button onClick={() => void savePassword()} disabled={!currentPassword || !newPassword || !confirmPassword}>更新密码</Button>{passwordMessage && <p className="text-xs text-muted-foreground">{passwordMessage}</p>}</div></SectionCard>
    <SectionCard><div className="flex items-center justify-between gap-4"><div><h2 className="font-semibold">显示已结束记录</h2><p className="mt-1 text-xs leading-5 text-muted-foreground">关闭后，已结束的沟通会暂时隐藏，随时可以重新显示。</p></div><Switch checked={data.settings.keepClosedRecords} onCheckedChange={(value) => updateSettings({ keepClosedRecords: value })} /></div></SectionCard>
    <SectionCard><div className="flex items-start gap-3"><Shield className="mt-0.5 size-5 text-primary" /><div><h2 className="font-semibold">隐私</h2><p className="mt-2 text-sm leading-7 text-muted-foreground">你的密码不会以明文保存。只有你主动分享的内容，才会向对方开放。</p></div></div><div className="mt-5 flex items-start gap-3 border-t border-border pt-5"><Bot className="mt-0.5 size-5 text-primary" /><div><h2 className="font-semibold">关于 AI</h2><p className="mt-2 text-sm leading-7 text-muted-foreground">AI 会帮助双方理解表达、整理分歧与共识，但最终决定始终由你们自己确认。</p></div></div></SectionCard>
  </div></>;
}
