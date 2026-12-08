"use client";

import React, { useEffect, useState, useSyncExternalStore } from "react";
import { Moon, Settings, Sun, Trash2 } from "lucide-react";
import {
  clearAllLocalData,
  getFavoriteToolSlugs,
  getRecentToolSlugs,
  getStoredTheme,
  listStagedFiles,
  setStoredTheme,
  subscribeStorageChange,
  type ThemePreference,
} from "@/lib/storage";

export default function SettingsPage() {
  const theme = useSyncExternalStore<ThemePreference>(
    subscribeStorageChange,
    getStoredTheme,
    () => "light",
  );
  const recentCount = useSyncExternalStore(
    subscribeStorageChange,
    () => getRecentToolSlugs().length,
    () => 0,
  );
  const favCount = useSyncExternalStore(
    subscribeStorageChange,
    () => getFavoriteToolSlugs().length,
    () => 0,
  );
  const [stagedCount, setStagedCount] = useState(0);
  const [cleared, setCleared] = useState(false);

  useEffect(() => {
    let active = true;
    const syncStaged = () => {
      void listStagedFiles()
        .then((items) => {
          if (active) setStagedCount(items.length);
        })
        .catch(() => {
          if (active) setStagedCount(0);
        });
    };
    syncStaged();
    const unsub = subscribeStorageChange(syncStaged);
    return () => {
      active = false;
      unsub();
    };
  }, []);

  async function handleClearAll() {
    await clearAllLocalData();
    setStagedCount(0);
    setCleared(true);
    setTimeout(() => setCleared(false), 2200);
  }

  return (
    <div className="space-y-6">
      <header className="flex items-center gap-4 rounded-[2.4rem] bg-[var(--bg-forest)] p-7 text-[var(--fg-on-forest)] sm:p-9">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--accent-lime)] text-[var(--accent-lime-ink)]">
          <Settings size={20} />
        </span>
        <div>
          <h1 className="font-display text-4xl font-extrabold text-[var(--accent-lime)]">
            Settings
          </h1>
          <p className="text-sm text-[var(--fg-on-forest-muted)]">
            Manage appearance and inspect or erase local browser storage.
          </p>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <section className="studio-card p-6 sm:p-7">
          <h2 className="font-display text-2xl font-bold text-[var(--fg-primary)]">
            Color theme
          </h2>
          <p className="mt-1 text-sm text-[var(--fg-muted)]">
            Switch between bright Studio Ivory and Midnight Forest Obsidian.
          </p>
          <div className="mt-5 flex gap-2 rounded-full bg-[var(--bg-soft)] p-1.5">
            <button
              type="button"
              onClick={() => setStoredTheme("light")}
              className={`inline-flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-full text-sm font-semibold transition-colors ${
                theme === "light"
                  ? "tab-active-pill"
                  : "text-[var(--fg-muted)] hover:text-[var(--fg-primary)]"
              }`}
            >
              <Sun size={16} />
              <span>Light studio</span>
            </button>
            <button
              type="button"
              onClick={() => setStoredTheme("dark")}
              className={`inline-flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-full text-sm font-semibold transition-colors ${
                theme === "dark"
                  ? "tab-active-pill"
                  : "text-[var(--fg-muted)] hover:text-[var(--fg-primary)]"
              }`}
            >
              <Moon size={16} />
              <span>Dark forest</span>
            </button>
          </div>
        </section>

        <section className="studio-card p-6 sm:p-7">
          <h2 className="font-display text-2xl font-bold text-[var(--fg-primary)]">
            Local browser storage
          </h2>
          <dl className="mt-4 grid grid-cols-3 gap-3 text-sm">
            <div className="rounded-2xl bg-[var(--bg-soft)] p-3.5">
              <dt className="text-xs text-[var(--fg-muted)]">Recent</dt>
              <dd className="font-mono-tech text-xl font-bold text-[var(--fg-primary)]">
                {recentCount}
              </dd>
            </div>
            <div className="rounded-2xl bg-[var(--bg-soft)] p-3.5">
              <dt className="text-xs text-[var(--fg-muted)]">Favorites</dt>
              <dd className="font-mono-tech text-xl font-bold text-[var(--fg-primary)]">
                {favCount}
              </dd>
            </div>
            <div className="rounded-2xl bg-[var(--bg-soft)] p-3.5">
              <dt className="text-xs text-[var(--fg-muted)]">IndexedDB</dt>
              <dd className="font-mono-tech text-xl font-bold text-[var(--fg-primary)]">
                {stagedCount}
              </dd>
            </div>
          </dl>

          <button
            type="button"
            onClick={() => void handleClearAll()}
            className="btn-crimson-outline mt-5 inline-flex min-h-[42px] items-center gap-2 rounded-full px-5 py-2 text-sm font-semibold"
          >
            <Trash2 size={15} />
            <span>{cleared ? "Local data cleared" : "Clear all local data"}</span>
          </button>
        </section>
      </div>
    </div>
  );
}
