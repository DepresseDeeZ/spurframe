import { openDB, type IDBPDatabase } from "idb";
import type { StagedFileRecord } from "./tools/types";

const DB_NAME = "spurframe-local-db";
const DB_VERSION = 1;
const STAGED_STORE = "staged-files";

const RECENT_KEY = "spurframe:recent-tools";
const FAVORITES_KEY = "spurframe:favorite-tools";
const THEME_KEY = "spurframe:theme";
const CONSENT_KEY = "spurframe:cookie-consent";
const MAX_RECENT = 12;

export type ThemePreference = "light" | "dark";

let dbPromise: Promise<IDBPDatabase> | null = null;

function getDb(): Promise<IDBPDatabase> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("IndexedDB is only available in the browser."));
  }
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(STAGED_STORE)) {
          db.createObjectStore(STAGED_STORE, { keyPath: "id" });
        }
      },
    });
  }
  return dbPromise;
}

export async function stageFileInIndexedDb(file: File): Promise<StagedFileRecord> {
  const id =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `file-${Date.now()}-${Math.random().toString(16).slice(2)}`;

  const record: StagedFileRecord = {
    id,
    name: file.name,
    type: file.type,
    size: file.size,
    lastModified: file.lastModified,
    blob: file,
    createdAt: Date.now(),
  };

  const db = await getDb();
  await db.put(STAGED_STORE, record);
  return record;
}

export async function getStagedFile(id: string): Promise<StagedFileRecord | undefined> {
  const db = await getDb();
  return db.get(STAGED_STORE, id);
}

export async function deleteStagedFile(id: string): Promise<void> {
  const db = await getDb();
  await db.delete(STAGED_STORE, id);
}

export async function listStagedFiles(): Promise<StagedFileRecord[]> {
  if (typeof window === "undefined") return [];
  const db = await getDb();
  return db.getAll(STAGED_STORE);
}

const EMPTY_ARRAY: string[] = [];
const arrayCache = new Map<string, { raw: string | null; value: string[] }>();

function readStringArray(key: string): string[] {
  if (typeof window === "undefined") return EMPTY_ARRAY;
  try {
    const raw = window.localStorage.getItem(key);
    const cached = arrayCache.get(key);
    if (cached && cached.raw === raw) {
      return cached.value;
    }
    if (!raw) {
      arrayCache.set(key, { raw: null, value: EMPTY_ARRAY });
      return EMPTY_ARRAY;
    }
    const parsed = JSON.parse(raw);
    const value = Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === "string")
      : EMPTY_ARRAY;
    arrayCache.set(key, { raw, value });
    return value;
  } catch {
    return EMPTY_ARRAY;
  }
}

function writeStringArray(key: string, values: string[]): void {
  if (typeof window === "undefined") return;
  const raw = JSON.stringify(values);
  arrayCache.set(key, { raw, value: values });
  window.localStorage.setItem(key, raw);
  window.dispatchEvent(new CustomEvent("spurframe:storage-change"));
}

export function getRecentToolSlugs(): string[] {
  return readStringArray(RECENT_KEY);
}

export function recordRecentTool(slug: string): string[] {
  const next = [slug, ...getRecentToolSlugs().filter((item) => item !== slug)].slice(0, MAX_RECENT);
  writeStringArray(RECENT_KEY, next);
  return next;
}

export function getFavoriteToolSlugs(): string[] {
  return readStringArray(FAVORITES_KEY);
}

export function toggleFavoriteTool(slug: string): string[] {
  const current = getFavoriteToolSlugs();
  const next = current.includes(slug)
    ? current.filter((item) => item !== slug)
    : [slug, ...current];
  writeStringArray(FAVORITES_KEY, next);
  return next;
}

export function subscribeStorageChange(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("spurframe:storage-change", callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener("spurframe:storage-change", callback);
    window.removeEventListener("storage", callback);
  };
}

export function getStoredTheme(): ThemePreference {
  if (typeof window === "undefined") return "dark";
  const val = window.localStorage.getItem(THEME_KEY);
  if (val === "dark" || val === "light") return val;
  return "dark";
}

export function setStoredTheme(theme: ThemePreference): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(THEME_KEY, theme);
  document.documentElement.setAttribute("data-theme", theme);
  window.dispatchEvent(new CustomEvent("spurframe:storage-change"));
}

export async function clearAllLocalData(): Promise<void> {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(RECENT_KEY);
  window.localStorage.removeItem(FAVORITES_KEY);
  window.localStorage.removeItem(THEME_KEY);
  window.localStorage.removeItem(CONSENT_KEY);
  try {
    const db = await getDb();
    await db.clear(STAGED_STORE);
  } catch {
    // IndexedDB may already be empty or unavailable in restricted contexts.
  }
  window.dispatchEvent(new CustomEvent("spurframe:storage-change"));
}
