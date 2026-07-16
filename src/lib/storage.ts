import type { AppData } from "./types";

const STORAGE_KEY = "between-us:data:v1";

// 仅用于把旧版 localStorage 数据一次性迁移到后端。
export const storage = {
  existing(): AppData | null {
    if (typeof window === "undefined") return null;
    try {
      const value = window.localStorage.getItem(STORAGE_KEY);
      return value ? (JSON.parse(value) as AppData) : null;
    } catch { return null; }
  },
};
