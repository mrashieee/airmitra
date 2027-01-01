"use client";

import { useSyncExternalStore } from "react";
import type { Reading } from "@/lib/aqi";
import type { BandKey } from "@/lib/air/naqi";

export type HistoryEntry = {
  at: string;
  aqi: number;
  band: BandKey;
  source: "ground" | "approximate" | "model";
};

const PREFIX = "airmitra.history.v1:";
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_ENTRIES = 168;
const BAND_KEYS = new Set([
  "good",
  "satisfactory",
  "moderate",
  "poor",
  "veryPoor",
  "severe",
]);
const SOURCES = new Set(["ground", "approximate", "model"]);
const EMPTY: HistoryEntry[] = [];

const cache = new Map<string, HistoryEntry[]>();
const listeners = new Set<() => void>();

export function historyKeyFor(
  reading: Pick<Reading, "state" | "area">,
): string {
  return `${PREFIX}${reading.state.code}:${reading.area}`;
}

function sanitize(raw: unknown): HistoryEntry[] {
  if (!Array.isArray(raw)) return EMPTY;
  const valid = raw.filter((item): item is HistoryEntry => {
    if (!item || typeof item !== "object") return false;
    const entry = item as Partial<HistoryEntry>;
    return (
      typeof entry.at === "string" &&
      Number.isFinite(Date.parse(entry.at)) &&
      typeof entry.aqi === "number" &&
      Number.isFinite(entry.aqi) &&
      typeof entry.band === "string" &&
      BAND_KEYS.has(entry.band) &&
      typeof entry.source === "string" &&
      SOURCES.has(entry.source)
    );
  });
  return valid.length ? valid : EMPTY;
}

function load(key: string): HistoryEntry[] {
  const cached = cache.get(key);
  if (cached) return cached;
  let list: HistoryEntry[] = EMPTY;
  try {
    const raw = window.localStorage.getItem(key);
    if (raw) list = sanitize(JSON.parse(raw));
  } catch {
    list = EMPTY;
  }
  cache.set(key, list);
  return list;
}

function notify() {
  for (const listener of listeners) listener();
}

function persist(key: string, list: HistoryEntry[]) {
  cache.set(key, list);
  try {
    if (list.length) window.localStorage.setItem(key, JSON.stringify(list));
    else window.localStorage.removeItem(key);
  } catch {
    // Storage can be unavailable or full; the UI still shows the session list.
  }
  notify();
}

/** Record the latest reading for a place, one entry per clock hour. */
export function recordReading(reading: Reading): void {
  if (reading.demo) return;
  const key = historyKeyFor(reading);
  const nowMs = Date.now();
  const entry: HistoryEntry = {
    at: new Date(nowMs).toISOString(),
    aqi: reading.aqi,
    band: reading.band.key,
    source: reading.source.type,
  };
  const current = load(key).filter(
    (item) => nowMs - Date.parse(item.at) <= MAX_AGE_MS,
  );
  const last = current[current.length - 1];
  const sameHour =
    last &&
    Math.floor(Date.parse(last.at) / 3_600_000) ===
      Math.floor(nowMs / 3_600_000);
  if (sameHour) current[current.length - 1] = entry;
  else current.push(entry);
  persist(key, current.slice(-MAX_ENTRIES));
}

export function clearHistory(key: string): void {
  persist(key, EMPTY);
}

function subscribe(callback: () => void) {
  listeners.add(callback);
  return () => {
    listeners.delete(callback);
  };
}

export function useReadingHistory(
  reading: Pick<Reading, "state" | "area">,
): HistoryEntry[] {
  const key = historyKeyFor(reading);
  return useSyncExternalStore(
    subscribe,
    () => load(key),
    () => EMPTY,
  );
}
