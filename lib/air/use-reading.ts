"use client";

import { useEffect, useState } from "react";
import type { AirReading } from "./types";

const LAST_READING_PREFIX = "airmitra.last-reading.v1:";

type StationStreak = { updatedAt: string; count: number };

type SavedReading = {
  savedAt: string;
  reading: AirReading;
  streaks?: Record<string, StationStreak>;
};

function storageKey(code: string, city: string): string {
  return `${LAST_READING_PREFIX}${code}:${city}`;
}

function readSaved(key: string, code: string, city: string): SavedReading | null {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SavedReading;
    if (
      parsed?.reading?.state?.code !== code ||
      parsed.reading.state.city !== city ||
      typeof parsed.savedAt !== "string"
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function useAirReading(
  code: string,
  lat: number,
  lon: number,
  city: string,
) {
  const [data, setData] = useState<AirReading | null>(null);
  const [error, setError] = useState(false);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const key = storageKey(code, city);
    const params = new URLSearchParams({
      state: code,
      lat: String(lat),
      lon: String(lon),
      city,
    });

    fetch(`/api/aqi?${params.toString()}`, {
      signal: controller.signal,
      cache: "no-store",
    })
      .then(async (response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return (await response.json()) as AirReading;
      })
      .then((reading) => {
        const previous = readSaved(key, code, city);
        const streaks: Record<string, StationStreak> = {};
        const stations = reading.stations?.map((station) => {
          const prev = previous?.streaks?.[station.name];
          const count =
            prev && prev.updatedAt === station.updatedAt ? prev.count + 1 : 1;
          streaks[station.name] = { updatedAt: station.updatedAt, count };
          return !station.flagged && count >= 3
            ? { ...station, flagged: "stuck" as const }
            : station;
        });
        const shown = stations ? { ...reading, stations } : reading;
        setData(shown);
        setError(false);
        setSavedAt(null);
        try {
          window.localStorage.setItem(
            key,
            JSON.stringify({
              savedAt: new Date().toISOString(),
              reading: shown,
              streaks,
            } satisfies SavedReading),
          );
        } catch {
          // Storage can be unavailable or full; the live reading still works.
        }
      })
      .catch((reason: unknown) => {
        if (reason instanceof DOMException && reason.name === "AbortError") {
          return;
        }
        setError(true);
        const saved = readSaved(key, code, city);
        if (saved) {
          setData({
            ...saved.reading,
            cached: true,
            stale: true,
            degraded: true,
          });
          setSavedAt(saved.savedAt);
        }
      });

    return () => controller.abort();
  }, [code, lat, lon, city, attempt]);

  const current =
    data?.state.code === code && data.state.city === city ? data : null;

  return {
    data: current,
    error,
    loading: !current,
    savedAt,
    retry: () => {
      setError(false);
      setSavedAt(null);
      setAttempt((value) => value + 1);
    },
  };
}
