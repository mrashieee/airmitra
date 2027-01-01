"use client";

import { useSyncExternalStore } from "react";

export type SavedPlace = {
  stateCode: string;
  city: string;
  lat: number;
  lon: number;
};

export const MAX_SAVED_PLACES = 3;

const KEY = "airmitra.saved-places.v1";
const EMPTY: SavedPlace[] = [];

let snapshot: SavedPlace[] | null = null;
const listeners = new Set<() => void>();

function sanitize(raw: unknown): SavedPlace[] {
  if (!Array.isArray(raw)) return EMPTY;
  const seen = new Set<string>();
  const places: SavedPlace[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const place = item as Partial<SavedPlace>;
    if (
      typeof place.stateCode !== "string" ||
      typeof place.city !== "string" ||
      typeof place.lat !== "number" ||
      !Number.isFinite(place.lat) ||
      typeof place.lon !== "number" ||
      !Number.isFinite(place.lon)
    ) {
      continue;
    }
    const key = `${place.stateCode}:${place.city}`;
    if (seen.has(key)) continue;
    seen.add(key);
    places.push({
      stateCode: place.stateCode,
      city: place.city,
      lat: place.lat,
      lon: place.lon,
    });
    if (places.length >= MAX_SAVED_PLACES) break;
  }
  return places.length ? places : EMPTY;
}

function read(): SavedPlace[] {
  if (snapshot) return snapshot;
  let places: SavedPlace[] = EMPTY;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) places = sanitize(JSON.parse(raw));
  } catch {
    places = EMPTY;
  }
  snapshot = places;
  return places;
}

function notify() {
  for (const listener of listeners) listener();
}

function persist(places: SavedPlace[]) {
  snapshot = places.length ? places : EMPTY;
  try {
    if (snapshot.length) {
      window.localStorage.setItem(KEY, JSON.stringify(snapshot));
    } else {
      window.localStorage.removeItem(KEY);
    }
  } catch {
    // Storage unavailable: keep the in-memory list for this session.
  }
  notify();
}

export function addSavedPlace(place: SavedPlace): boolean {
  const current = read();
  if (current.length >= MAX_SAVED_PLACES) return false;
  if (
    current.some(
      (entry) =>
        entry.stateCode === place.stateCode && entry.city === place.city,
    )
  ) {
    return false;
  }
  persist([
    ...current,
    {
      stateCode: place.stateCode,
      city: place.city,
      lat: place.lat,
      lon: place.lon,
    },
  ]);
  return true;
}

export function removeSavedPlace(
  place: Pick<SavedPlace, "stateCode" | "city">,
): void {
  persist(
    read().filter(
      (entry) =>
        !(entry.stateCode === place.stateCode && entry.city === place.city),
    ),
  );
}

function subscribe(callback: () => void) {
  listeners.add(callback);
  return () => {
    listeners.delete(callback);
  };
}

export function useSavedPlaces(): SavedPlace[] {
  return useSyncExternalStore(
    subscribe,
    read,
    () => EMPTY,
  );
}
