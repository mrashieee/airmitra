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
const MAX_AGE_MS = 14 * 24 * 60 * 60 * 1000;
const MAX_ENTRIES = 336;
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

export type WeeklySummary = {
  best: { date: Date; aqi: number };
  worst: { date: Date; aqi: number };
  bestHour: { date: Date; aqi: number };
  worstHour: { date: Date; aqi: number };
  avg: number;
  prevAvg: number | null;
  days: number;
};

const IST_DAY = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Kolkata',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

export function weeklySummary(
  entries: HistoryEntry[],
  now: Date = new Date(),
): WeeklySummary | null {
  const latestByDay = new Map<string, HistoryEntry>();
  for (const entry of entries) {
    const time = Date.parse(entry.at);
    if (!Number.isFinite(time)) continue;
    const key = IST_DAY.format(new Date(time));
    const previous = latestByDay.get(key);
    if (!previous || Date.parse(previous.at) <= time) {
      latestByDay.set(key, entry);
    }
  }
  const keyForOffset = (offsetDays: number) =>
    IST_DAY.format(new Date(now.getTime() - offsetDays * 86400000));
  const collect = (offsets: number[]): HistoryEntry[] => {
    const rows: HistoryEntry[] = [];
    for (const offset of offsets) {
      const entry = latestByDay.get(keyForOffset(offset));
      if (entry) rows.push(entry);
    }
    return rows;
  };
  const thisWeek = collect([6, 5, 4, 3, 2, 1, 0]);
  if (thisWeek.length < 2) return null;
  const lastWeek = collect([13, 12, 11, 10, 9, 8, 7]);
  const average = (rows: HistoryEntry[]) =>
    Math.round(rows.reduce((sum, row) => sum + row.aqi, 0) / rows.length);
  let best = thisWeek[0];
  let worst = thisWeek[0];
  for (const row of thisWeek) {
    if (row.aqi < best.aqi) best = row;
    if (row.aqi > worst.aqi) worst = row;
  }
  const weekStartMs = now.getTime() - 7 * 86400000;
  const weekEntries = entries.filter((entry) => {
    const time = Date.parse(entry.at);
    return Number.isFinite(time) && time >= weekStartMs && time <= now.getTime();
  });
  let bestHour = weekEntries[0];
  let worstHour = weekEntries[0];
  for (const row of weekEntries) {
    if (row.aqi < bestHour.aqi) bestHour = row;
    if (row.aqi > worstHour.aqi) worstHour = row;
  }
  return {
    best: { date: new Date(best.at), aqi: best.aqi },
    worst: { date: new Date(worst.at), aqi: worst.aqi },
    bestHour: { date: new Date(bestHour.at), aqi: bestHour.aqi },
    worstHour: { date: new Date(worstHour.at), aqi: worstHour.aqi },
    avg: average(thisWeek),
    prevAvg: lastWeek.length ? average(lastWeek) : null,
    days: thisWeek.length,
  };
}

export type HourlySlot = {
  hourStart: Date;
  label: string;
  entry: HistoryEntry | null;
};

const IST_HOUR = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Kolkata',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

/** Latest saved entry per IST clock hour for the last 24 hours. */
export function hourlySeries(
  entries: HistoryEntry[],
  now: Date = new Date(),
): HourlySlot[] {
  const istHourStart = (ms: number) =>
    Math.floor((ms + 19800000) / 3600000) * 3600000 - 19800000;
  const currentHourMs = istHourStart(now.getTime());
  const latestByHour = new Map<number, HistoryEntry>();
  for (const entry of entries) {
    const time = Date.parse(entry.at);
    if (!Number.isFinite(time)) continue;
    const hour = istHourStart(time);
    if (hour < currentHourMs - 23 * 3600000 || hour > currentHourMs) continue;
    const previous = latestByHour.get(hour);
    if (!previous || Date.parse(previous.at) <= time) latestByHour.set(hour, entry);
  }
  return Array.from({ length: 24 }, (_, i) => {
    const hourStart = new Date(currentHourMs - (23 - i) * 3600000);
    const entry = latestByHour.get(hourStart.getTime()) ?? null;
    return {
      hourStart,
      label: IST_HOUR.format(hourStart),
      entry,
    };
  });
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
