"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { api, ApiClientError } from "@/lib/api-client";
import { isChatLocallyHidden, localChatVisibility, type LocallyHiddenChats } from "@/lib/local-chat-visibility";
import type { AIConsensusDraft, AppData, AppSettings, CommunicationEntry, SharedRecord, User } from "@/lib/types";
import { defaultShareSettings } from "@/lib/seed";

interface StoreValue {
  data: AppData;
  visibleEntries: CommunicationEntry[];
  hydrated: boolean;
  isAuthenticated: boolean;
  activeUser: User;
  partner: User;
  login: (id: User["id"], password: string) => Promise<LoginResult>;
  logout: () => Promise<void>;
  updateProfile: (input: { displayName?: string; currentPassword?: string; newPassword?: string }) => Promise<{ ok: boolean; error?: string }>;
  upsertEntry: (entry: CommunicationEntry) => Promise<void>;
  updateEntry: (id: string, updater: (entry: CommunicationEntry) => CommunicationEntry) => Promise<void>;
  addSharedRecord: (record: SharedRecord) => Promise<void>;
  setConsensusDraft: (entryId: string, draft: AIConsensusDraft) => Promise<void>;
  confirmConsensus: (entryId: string) => Promise<boolean>;
  cancelConsensus: (entryId: string) => Promise<void>;
  updateSettings: (settings: Partial<AppSettings>) => void;
  setResponseDraft: (entryId: string, value: string) => void;
  hideEntryLocally: (entry: CommunicationEntry) => void;
}

export type LoginResult = { ok: true } | { ok: false; error: string };

function loginErrorMessage(error: unknown) {
  if (!(error instanceof ApiClientError)) return "登录服务异常，请稍后重试。";
  if (error.status === 401) return "身份或密码不正确，请检查后再试。";
  if (error.status === 404) return "登录接口不存在，请稍后重试。";
  if (error.code === "SESSION_CREATION_FAILED") return "Session 创建失败，请稍后重试。";
  if (error.status === 0) return "无法连接登录服务，请检查网络后重试。";
  return "登录服务或数据库异常，请稍后重试。";
}

function dataLoadErrorMessage(error: unknown) {
  const prefix = "登录成功，但数据加载失败，请稍后重试。";
  if (!(error instanceof ApiClientError)) return prefix;
  if (error.status === 401 || error.code === "SESSION_READ_FAILED") return `${prefix} Session 未能创建或读取。`;
  if (error.status === 403) return `${prefix} 当前账户权限不足。`;
  if (error.status === 404) return `${prefix} 数据接口不存在。`;
  if (error.status === 500 || error.code === "DATA_LOAD_FAILED") return `${prefix} 数据库或服务内部异常。`;
  if (error.status === 0) return `${prefix} 无法连接服务器。`;
  return prefix;
}

const fallbackUsers: User[] = [{ id: "me", name: "林默" }, { id: "partner", name: "程屿" }];
const emptyData = (users: User[] = fallbackUsers, activeUserId: User["id"] = "me"): AppData => ({ entries: [], sharedRecords: [], responseDrafts: {}, settings: { users, activeUserId, defaultShareSettings: { ...defaultShareSettings }, keepClosedRecords: true } });
const StoreContext = createContext<StoreValue | null>(null);

export function AppStoreProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<AppData>(emptyData());
  const [sessionUser, setSessionUser] = useState<User | null>(null);
  const [locallyHiddenChats, setLocallyHiddenChats] = useState<LocallyHiddenChats>({});
  const [hydrated, setHydrated] = useState(false);
  const dataRef = useRef(data);

  useEffect(() => {
    dataRef.current = data;
  }, [data]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const users = await api.accounts();
      const session = await api.session();
      if (cancelled) return;
      if (!session) {
        setData(emptyData(users));
        setLocallyHiddenChats({});
        setHydrated(true);
        return;
      }
      setSessionUser(session);
      setLocallyHiddenChats(localChatVisibility.read(session.id));
      const migrated = await api.migrateLocal(session.id);
      const remoteData = migrated ?? await api.data();
      if (cancelled) return;
      setData(remoteData);
      setHydrated(true);
    })().catch(() => { if (!cancelled) { setData(emptyData()); setHydrated(true); } });
    return () => { cancelled = true; };
  }, []);

  const login = useCallback(async (id: User["id"], password: string): Promise<LoginResult> => {
    let user: User;
    try {
      user = await api.login(id, password);
    } catch (error) {
      return { ok: false, error: loginErrorMessage(error) };
    }

    setSessionUser(user);
    setLocallyHiddenChats(localChatVisibility.read(user.id));
    try {
      const migrated = await api.migrateLocal(user.id);
      const remoteData = migrated ?? await api.data();
      setData(remoteData);
      return { ok: true };
    } catch (error) {
      return { ok: false, error: dataLoadErrorMessage(error) };
    }
  }, []);

  const logout = useCallback(async () => {
    try { await api.logout(); } finally {
      const users = dataRef.current.settings.users;
      setSessionUser(null);
      setLocallyHiddenChats({});
      setData(emptyData(users));
    }
  }, []);

  const updateProfile = useCallback(async (input: { displayName?: string; currentPassword?: string; newPassword?: string }) => {
    try {
      const user = await api.updateProfile(input);
      setSessionUser(user);
      setData((previous) => ({ ...previous, settings: { ...previous.settings, users: previous.settings.users.map((item) => item.id === user.id ? user : item) } }));
      return { ok: true };
    } catch (error) { return { ok: false, error: error instanceof Error ? error.message : "修改失败。" }; }
  }, []);

  const upsertEntry = useCallback(async (entry: CommunicationEntry) => {
    setData((previous) => ({ ...previous, entries: previous.entries.some((item) => item.id === entry.id) ? previous.entries.map((item) => item.id === entry.id ? entry : item) : [entry, ...previous.entries] }));
    const saved = await api.saveEntry(entry);
    setData((previous) => ({ ...previous, entries: previous.entries.map((item) => item.id === saved.id ? saved : item) }));
  }, []);

  const updateEntry = useCallback(async (id: string, updater: (entry: CommunicationEntry) => CommunicationEntry) => {
    const current = dataRef.current.entries.find((entry) => entry.id === id);
    if (!current) return;
    const next = updater(current);
    setData((previous) => ({ ...previous, entries: previous.entries.map((entry) => entry.id === id ? next : entry) }));
    const saved = await api.saveEntry(next);
    setData((previous) => ({ ...previous, entries: previous.entries.map((entry) => entry.id === id ? saved : entry) }));
  }, []);

  const addSharedRecord = useCallback(async (record: SharedRecord) => {
    const saved = await api.addSharedRecord(record);
    setData((previous) => ({ ...previous, sharedRecords: [saved, ...previous.sharedRecords.filter((item) => item.id !== saved.id)] }));
  }, []);

  const setConsensusDraft = useCallback(async (entryId: string, draft: AIConsensusDraft) => {
    const entry = await api.setConsensusDraft(entryId, draft);
    setData((previous) => ({ ...previous, entries: previous.entries.map((item) => item.id === entry.id ? entry : item) }));
  }, []);

  const confirmConsensus = useCallback(async (entryId: string) => {
    const { entry, record } = await api.confirmConsensus(entryId);
    setData((previous) => ({
      ...previous,
      entries: previous.entries.map((item) => item.id === entry.id ? entry : item),
      sharedRecords: record ? [record, ...previous.sharedRecords.filter((item) => item.id !== record.id)] : previous.sharedRecords,
    }));
    return Boolean(record);
  }, []);

  const cancelConsensus = useCallback(async (entryId: string) => {
    const entry = await api.cancelConsensus(entryId);
    setData((previous) => ({ ...previous, entries: previous.entries.map((item) => item.id === entry.id ? entry : item) }));
  }, []);

  const updateSettings = useCallback((settings: Partial<AppSettings>) => {
    setData((previous) => ({ ...previous, settings: { ...previous.settings, ...settings, users: previous.settings.users, activeUserId: previous.settings.activeUserId } }));
    void api.saveSettings(settings);
  }, []);

  const setResponseDraft = useCallback((entryId: string, value: string) => {
    setData((previous) => ({ ...previous, responseDrafts: { ...previous.responseDrafts, [entryId]: value } }));
    void api.saveResponseDraft(entryId, value);
  }, []);

  const hideEntryLocally = useCallback((entry: CommunicationEntry) => {
    if (!sessionUser) return;
    setLocallyHiddenChats((current) => localChatVisibility.hide(sessionUser.id, entry, current));
  }, [sessionUser]);

  const activeUserId = sessionUser?.id ?? data.settings.activeUserId;
  const activeUser = data.settings.users.find((user) => user.id === activeUserId) ?? fallbackUsers[0];
  const partner = data.settings.users.find((user) => user.id !== activeUserId) ?? fallbackUsers[1];
  const visibleEntries = useMemo(() => data.entries.filter((entry) => !isChatLocallyHidden(entry, locallyHiddenChats)), [data.entries, locallyHiddenChats]);
  const value = useMemo(() => ({ data, visibleEntries, hydrated, isAuthenticated: sessionUser !== null, activeUser, partner, login, logout, updateProfile, upsertEntry, updateEntry, addSharedRecord, setConsensusDraft, confirmConsensus, cancelConsensus, updateSettings, setResponseDraft, hideEntryLocally }), [data, visibleEntries, hydrated, sessionUser, activeUser, partner, login, logout, updateProfile, upsertEntry, updateEntry, addSharedRecord, setConsensusDraft, confirmConsensus, cancelConsensus, updateSettings, setResponseDraft, hideEntryLocally]);
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useAppStore() {
  const context = useContext(StoreContext);
  if (!context) throw new Error("useAppStore must be used inside AppStoreProvider");
  return context;
}
