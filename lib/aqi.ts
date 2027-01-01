import { BANDS, bandFor, comfortWindows } from "@/lib/air/naqi";
import { bandLabel, localeTag, optionLabel, t } from "@/lib/i18n";
import { istClock, istDayIndex, periodFor, type DayPeriod } from "@/lib/time";
import type { Band, BandKey } from "@/lib/air/naqi";
import type {
  AirForecast,
  AirReading,
  ForecastPoint,
  NearbyStation,
} from "@/lib/air/types";
import type { FamilyMember, Profile } from "./profile";
import type { StateEntry } from "./states";

export { BANDS, bandFor };
export type { Band, BandKey };

export type Reading = {
  language: string;
  state: StateEntry;
  area: string;
  aqi: number;
  band: Band;
  dominant: string;
  basis?: string;
  pollutants: { label: string; value: number; unit: string }[];
  weather: AirReading["weather"];
  source: {
    type: "ground" | "approximate" | "model";
    station: string;
    distanceKm: number;
    updated: string;
    /** ISO timestamp of the underlying station/model reading, when known. */
    observedAt?: string;
  };
  /** True when the source did not report PM2.5 or PM10. */
  missingPm: boolean;
  /** Optional CAMS model forecast for planning; not used in the headline. */
  forecast?: AirForecast;
  cached?: boolean;
  stale?: boolean;
  degraded?: boolean;
  fallbackReason?: string;
  nearestStationKm?: number;
  usAqi?: number;
  usAqiBasis?: string;
  nearby?: NearbyStation[];
  stations?: NearbyStation[];
  aqiRange?: { min: number; max: number };
  windows: { best: string; avoid: string };
  period: DayPeriod;
  periodLabel: string;
  periodAdvice: string;
  adviceTime: string;
  demo: boolean;
  guidelines: string[];
  family: { name: string; meta: string; advice: string; tone: "warn" | "calm" }[];
  mustGoOut: { name: string; advice: string }[];
  doNow: { title: string; body: string; impact: string }[];
  helpTheAir: { title: string; body: string }[];
  impact: { title: string; value: string; note: string };
};

const MODEL_ONLY = new Set(["AN", "LD", "LA", "MZ", "NL", "AR", "SK", "DN"]);
const MOCK_ISO = "2026-01-01T00:00:00.000Z";

function hash(input: string): number {
  let h = 0;
  for (let i = 0; i < input.length; i += 1) {
    h = (h * 31 + input.charCodeAt(i)) % 100000;
  }
  return h;
}

function guidelinesFor(
  key: BandKey,
  language: string,
  missingPm = false,
): string[] {
  const { best, avoid } = comfortWindows(key);

  // Without PM2.5/PM10 the headline is built on other pollutants only. Do not
  // show the good-band "open up and go out" copy for an incomplete reading.
  if (missingPm && (key === "good" || key === "satisfactory")) {
    return [
      t(language, "r.guide.noPm.0"),
      t(language, "r.guide.noPm.1"),
    ];
  }

  if (key === "severe" || key === "veryPoor") {
    return [
      t(language, "r.guide.severe.0", { avoid }),
      t(language, "r.guide.severe.1"),
      t(language, "r.guide.severe.2", { best }),
    ];
  }
  if (key === "poor" || key === "moderate") {
    return [
      t(language, "r.guide.poor.0", { best, avoid }),
      t(language, "r.guide.poor.1"),
      t(language, "r.guide.poor.2"),
    ];
  }
  return [
    t(language, "r.guide.good.0", { best }),
    t(language, "r.guide.good.1"),
    t(language, "r.guide.good.2", { avoid }),
  ];
}

function adviceForMember(
  member: FamilyMember,
  aqi: number,
  key: BandKey,
  language: string,
): { advice: string; tone: "warn" | "calm" } {
  const hasResp = member.conditions.some((c) =>
    ["Asthma", "COPD", "Heart"].includes(c),
  );
  const ageStart = Number.parseInt(member.ageBand, 10);
  const isSenior = Number.isFinite(ageStart) ? ageStart >= 60 : false;
  const isChild = Number.isFinite(ageStart)
    ? ageStart <= 12
    : member.ageBand === "0-5";
  const pregnant = member.conditions.includes("Pregnant");
  const severe = member.severity === "Severe";
  const moderateCondition = member.severity === "Moderate";

  const high = aqi > (severe ? 100 : 150);
  const veryHigh = aqi > (severe ? 200 : moderateCondition ? 250 : 300);
  const moderate = aqi > (severe ? 60 : 100);

  if (veryHigh) {
    return {
      advice: t(
        language,
        hasResp ? "r.advice.veryHighResp" : "r.advice.veryHigh",
      ),
      tone: "warn",
    };
  }
  if (hasResp) {
    return high
      ? { advice: t(language, "r.advice.respHigh"), tone: "warn" }
      : { advice: t(language, "r.advice.respCalm"), tone: "calm" };
  }
  if (isChild) {
    return moderate
      ? { advice: t(language, "r.advice.childWarn"), tone: "warn" }
      : { advice: t(language, "r.advice.childCalm"), tone: "calm" };
  }
  if (isSenior) {
    return high
      ? { advice: t(language, "r.advice.seniorWarn"), tone: "warn" }
      : { advice: t(language, "r.advice.seniorCalm"), tone: "calm" };
  }
  if (pregnant) {
    return moderate
      ? { advice: t(language, "r.advice.pregnantWarn"), tone: "warn" }
      : { advice: t(language, "r.advice.pregnantCalm"), tone: "calm" };
  }
  if (key === "good" || key === "satisfactory") {
    return { advice: t(language, "r.advice.good"), tone: "calm" };
  }
  return high
    ? { advice: t(language, "r.advice.genericWarn"), tone: "warn" }
    : { advice: t(language, "r.advice.genericCalm"), tone: "calm" };
}

function familyFor(
  aqi: number,
  key: BandKey,
  profile: Profile | undefined,
  language: string,
) {
  if (!profile?.family.length) return [];

  return profile.family.map((member) => {
    const result = adviceForMember(member, aqi, key, language);
    const meta = [
      member.ageBand,
      member.conditions
        .map((condition) => optionLabel(language, "condition", condition))
        .join(", "),
      member.severity !== "None"
        ? optionLabel(language, "severity", member.severity)
        : null,
    ]
      .filter(Boolean)
      .join(" · ");

    return {
      name: optionLabel(language, "relation", member.relation),
      meta,
      advice: result.advice,
      tone: result.tone,
    };
  });
}

function doNowFor(
  state: StateEntry,
  profile: Profile | undefined,
  language: string,
  period: DayPeriod,
  windows: { best: string; avoid: string },
) {
  const item = (key: string) => ({
    title: t(language, `r.do.${key}.title`),
    body: t(language, `r.do.${key}.body`),
    impact: t(language, `r.do.${key}.impact`),
  });

  const nowItem = {
    title: t(language, `r.period.${period}.title`),
    body: t(language, `r.period.${period}.body`, { best: windows.best }),
    impact: t(language, `r.period.${period}.impact`),
  };

  const fallback = [
    item("clean"),
    item("exhaust"),
    item("smoke"),
    item("road"),
  ];

  if (!profile) {
    const offset = hash(state.code) % fallback.length;
    return [
      nowItem,
      ...fallback.slice(offset),
      ...fallback.slice(0, offset),
    ].slice(0, 3);
  }

  const home = profile.home;
  const items: typeof fallback = [];

  if (home.purifiers === "None" || home.purifiers === "Not sure") {
    items.push(fallback[0]);
  } else {
    items.push(item("purifier"));
  }

  if (home.cooking.includes("LPG") || home.cooking.includes("Wood/coal")) {
    items.push(fallback[1]);
  }

  if (
    home.indoorSmoke.some((s) =>
      ["Agarbatti", "Karpooram/havan", "Mosquito coil"].includes(s),
    )
  ) {
    items.push(fallback[2]);
  }

  if (
    home.cleaning.includes("Dry sweeping") &&
    home.cleaningFrequency !== "Rarely"
  ) {
    items.push(item("mop"));
  }

  if (home.carpet) {
    items.push(item("carpet"));
  }

  if (home.damp) {
    items.push(item("damp"));
  }

  items.push(fallback[3]);

  const unique = items.filter(
    (entry, index) => items.findIndex((x) => x.title === entry.title) === index,
  );
  const rest = (unique.length ? unique : fallback).filter(
    (entry) => entry.title !== nowItem.title,
  );

  return [nowItem, ...rest].slice(0, 3);
}

function mustGoOutFor(profile: Profile | undefined, language: string) {
  if (!profile?.family.length) {
    return [
      {
        name: t(language, "r.must.anyone.name"),
        advice: t(language, "r.must.anyone.advice"),
      },
    ];
  }

  return profile.family.slice(0, 3).map((member) => {
    const ageStart = Number.parseInt(member.ageBand, 10);
    const sensitive =
      member.conditions.length > 0 ||
      (Number.isFinite(ageStart) && (ageStart <= 12 || ageStart >= 60));
    const severe = member.severity === "Severe";
    return {
      name: optionLabel(language, "relation", member.relation),
      advice: severe
        ? t(language, "r.must.severe")
        : sensitive
          ? t(language, "r.must.sensitive")
          : t(language, "r.must.normal"),
    };
  });
}

function helpTheAirFor(
  profile: Profile | undefined,
  language: string,
  day: number,
) {
  const plant = {
    title: t(language, "r.help.plant.title"),
    body: t(language, "r.help.plant.body"),
  };
  const drives = profile?.routine.commute.some((mode) =>
    ["Car", "Two-wheeler", "Auto"].includes(mode),
  );
  const commute = {
    title: t(language, "r.help.commute.title"),
    body: t(language, "r.help.commute.body"),
  };
  const compost = {
    title: t(language, "r.help.compost.title"),
    body: t(language, "r.help.compost.body"),
  };
  const items = drives ? [plant, commute, compost] : [plant, compost, commute];
  const offset = ((day % items.length) + items.length) % items.length;
  return [...items.slice(offset), ...items.slice(0, offset)];
}

function relativeTime(iso: string, language: string): string {
  const then = new Date(iso).getTime();
  if (!Number.isFinite(then)) return t(language, "time.recently");

  const minutes = Math.max(0, Math.round((Date.now() - then) / 60000));
  if (minutes < 1) return t(language, "time.justNow");
  if (minutes < 60) return t(language, "time.minAgo", { n: minutes });

  const hours = Math.round(minutes / 60);
  if (hours < 24) return t(language, "time.hoursAgo", { n: hours });

  return new Date(iso).toLocaleDateString(localeTag(language), {
    day: "numeric",
    month: "short",
  });
}

export const CPCB_NAQI_URL = "https://airquality.cpcb.gov.in/";
export const CAMS_DOCS_URL = "https://open-meteo.com/en/docs/air-quality-api";

/**
 * Plain-language explanation of how the headline number was produced, with
 * the reading clock and the primary source link. Deterministic and derived
 * only from fields already on the reading.
 */
export function readingBasisFor(reading: Reading): {
  text: string;
  time: string | null;
  link: string;
  href: string;
} {
  const language = reading.language;
  const time = istClock(reading.source.observedAt);
  const stationCount = reading.stations?.length ?? 0;

  if (reading.source.type === "model") {
    return {
      text: t(language, "ui.basis.model"),
      time,
      link: t(language, "ui.basis.camsLink"),
      href: CAMS_DOCS_URL,
    };
  }

  if (reading.source.type === "approximate") {
    return {
      text:
        stationCount > 1
          ? t(language, "ui.basis.medianMonitors", { n: stationCount })
          : t(language, "ui.basis.nearestMonitor", {
              km: reading.source.distanceKm,
            }),
      time,
      link: t(language, "ui.basis.cpcbLink"),
      href: CPCB_NAQI_URL,
    };
  }

  return {
    text:
      stationCount > 1
        ? t(language, "ui.basis.medianStations", { n: stationCount })
        : t(language, "ui.basis.singleStation"),
    time,
    link: t(language, "ui.basis.cpcbLink"),
    href: CPCB_NAQI_URL,
  };
}

export const KEY_POLLUTANTS = ["PM2.5", "PM10", "NO₂", "O₃"] as const;

/** Reported / not reported state for the four key pollutants. */
export function completenessFor(
  reading: Reading,
): { label: string; present: boolean }[] {
  const reported = new Set(reading.pollutants.map((p) => p.label));
  return KEY_POLLUTANTS.map((label) => ({
    label,
    present: reported.has(label),
  }));
}

/**
 * How well the headline is corroborated, using only existing station count,
 * range and model-proximity fields. No invented confidence score.
 */
export function confidenceFor(reading: Reading): string {
  const language = reading.language;
  const count = reading.stations?.length ?? 0;

  if (reading.source.type === "model") {
    const nearest = reading.nearby?.[0]?.distanceKm ?? reading.nearestStationKm;
    if (typeof nearest === "number" && Number.isFinite(nearest)) {
      return t(language, "ui.conf.modelNearby", {
        km: Math.round(nearest),
      });
    }
    return t(language, "ui.conf.modelOnly");
  }

  if (count > 1 && reading.aqiRange) {
    return t(
      language,
      reading.source.type === "approximate"
        ? "ui.conf.corroboratedMonitors"
        : "ui.conf.corroboratedStations",
      {
        n: count,
        min: reading.aqiRange.min,
        max: reading.aqiRange.max,
      },
    );
  }

  return t(
    language,
    reading.source.type === "approximate"
      ? "ui.conf.singleMonitorNear"
      : "ui.conf.singleMonitor",
  );
}

/**
 * Wide official-station ranges that deserve an explicit explanation. Returns
 * null for single-station readings or tight ranges.
 */
export function stationSpreadFor(
  reading: Reading,
): { min: number; max: number; count: number } | null {
  const stations = reading.stations;
  const range = reading.aqiRange;
  if (!stations || stations.length < 2 || !range) return null;
  const spansBands = bandFor(range.min).key !== bandFor(range.max).key;
  if (range.max - range.min < 50 && !spansBands) return null;
  return { min: range.min, max: range.max, count: stations.length };
}

/**
 * Counts of reporting stations per CPCB band, in band order. Returns an empty
 * list when station data is thin (<3 stations) so the range remains the only
 * summary.
 */
export function stationCategoryCounts(
  reading: Reading,
): { key: BandKey; count: number }[] {
  const stations = reading.stations;
  if (!stations || stations.length < 3) return [];
  const counts = new Map<BandKey, number>();
  for (const station of stations) {
    const key = bandFor(station.aqi).key;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return BANDS.flatMap((band) => {
    const count = counts.get(band.key) ?? 0;
    return count > 0 ? [{ key: band.key, count }] : [];
  });
}

export type VentilationWindow = {
  start: string;
  end: string;
  avgAqi: number;
};

/** Forecast points still relevant now, capped at the next 24 hours. */
export function forecastPointsFor(
  reading: Reading,
  now: Date = new Date(),
): ForecastPoint[] {
  const points = reading.forecast?.points ?? [];
  const cutoff = now.getTime() - 60 * 60 * 1000;
  return points.filter((p) => Date.parse(p.iso) >= cutoff).slice(0, 24);
}

const DAY_START_HOUR = 6;
const DAY_END_START_HOUR = 19;

/**
 * Lowest 3-hour modelled window in the next 24 h, preferring a daytime window
 * (06:00–22:00 local). Returns null without a usable forecast.
 */
export function bestForecastWindow(
  reading: Reading,
  now: Date = new Date(),
): VentilationWindow | null {
  const points = forecastPointsFor(reading, now);
  if (points.length < 3) return null;

  const contiguous = (a: ForecastPoint, b: ForecastPoint) =>
    Date.parse(b.iso) - Date.parse(a.iso) <= 90 * 60 * 1000;

  const pick = (daytimeOnly: boolean): { i: number; avg: number } | null => {
    let best: { i: number; avg: number } | null = null;
    for (let i = 0; i + 2 < points.length; i += 1) {
      const chunk = points.slice(i, i + 3);
      if (!contiguous(chunk[0], chunk[1]) || !contiguous(chunk[1], chunk[2])) {
        continue;
      }
      const startHour = Number(chunk[0].time.slice(0, 2));
      if (
        daytimeOnly &&
        (startHour < DAY_START_HOUR || startHour > DAY_END_START_HOUR)
      ) {
        continue;
      }
      const avg = chunk.reduce((sum, p) => sum + p.aqi, 0) / 3;
      if (!best || avg < best.avg) best = { i, avg };
    }
    return best;
  };

  const best = pick(true) ?? pick(false);
  if (!best) return null;

  const last = points[best.i + 2];
  const endHour = (Number(last.time.slice(0, 2)) + 1) % 24;
  return {
    start: points[best.i].time,
    end: `${String(endHour).padStart(2, "0")}:00`,
    avgAqi: Math.round(best.avg),
  };
}

export type VentilationCue = {
  open: boolean;
  title: string;
  detail: string;
};

/**
 * Deterministic window cue from current outdoor AQI, weather and the optional
 * model forecast. Never claims indoor measurements or health guarantees.
 */
export function ventilationCueFor(
  reading: Reading,
  now: Date = new Date(),
): VentilationCue {
  const language = reading.language;
  const weatherBad =
    reading.weather.rain ||
    ["rain", "drizzle", "thunder", "snow"].includes(reading.weather.condition) ||
    (reading.weather.windKph ?? 0) >= 35;

  if (weatherBad) {
    return {
      open: false,
      title: t(language, "ui.vent.closedTitle"),
      detail: t(language, "ui.vent.weatherDetail"),
    };
  }

  if (reading.aqi <= 100) {
    return {
      open: true,
      title: t(language, "ui.vent.openTitle"),
      detail: t(language, "ui.vent.openDetail"),
    };
  }

  const window = bestForecastWindow(reading, now);
  if (window && window.avgAqi <= 100) {
    return {
      open: false,
      title: t(language, "ui.vent.closedTitle"),
      detail: t(language, "ui.vent.windowDetail", {
        start: window.start,
        end: window.end,
      }),
    };
  }

  return {
    open: false,
    title: t(language, "ui.vent.closedTitle"),
    detail: t(language, "ui.vent.staleDetail"),
  };
}

export function readingFromAir(
  state: StateEntry,
  air: AirReading,
  updatedLabel?: string,
  demo = false,
  profile?: Profile,
  now: Date = new Date(),
): Reading {
  const language = profile?.language ?? "English";
  const band = BANDS.find((b) => b.key === air.band) ?? bandFor(air.aqi);
  const high = air.aqi > 150;
  const windows = comfortWindows(band.key);
  const period = periodFor(now);
  const missingPm = !air.pollutants.some(
    (p) => p.key === "pm25" || p.key === "pm10",
  );
  const hasChild = (profile?.family ?? []).some(
    (member) => Number.parseInt(member.ageBand, 10) <= 12,
  );

  return {
    language,
    state,
    area: air.area,
    aqi: air.aqi,
    band: { ...band, label: bandLabel(language, band.key) },
    dominant: air.dominant,
    basis: air.basis,
    pollutants: air.pollutants.map(({ label, value, unit }) => ({
      label,
      value,
      unit,
    })),
    weather: air.weather,
    source: {
      type: air.source.type,
      station: air.source.station,
      distanceKm: air.source.distanceKm,
      updated: updatedLabel ?? relativeTime(air.source.updatedAt, language),
      observedAt: air.source.updatedAt,
    },
    cached: air.cached,
    stale: air.stale,
    degraded: air.degraded,
    fallbackReason: air.fallbackReason,
    nearestStationKm: air.nearestStationKm,
    usAqi: air.usAqi,
    usAqiBasis: air.usAqiBasis,
    nearby: air.nearby,
    stations: air.stations,
    aqiRange: air.aqiRange,
    missingPm,
    forecast: air.forecast,
    windows,
    period,
    periodLabel: t(language, `ui.period.${period}`),
    periodAdvice: t(language, `r.must.period.${period}`),
    adviceTime: now.toLocaleTimeString(localeTag(language), {
      hour: "numeric",
      minute: "2-digit",
    }),
    demo,
    guidelines: guidelinesFor(air.band, language, missingPm),
    family: familyFor(air.aqi, air.band, profile, language),
    mustGoOut: mustGoOutFor(profile, language),
    doNow: doNowFor(state, profile, language, period, windows),
    helpTheAir: helpTheAirFor(profile, language, istDayIndex(now)),
    impact: high
      ? {
          title: t(
            language,
            hasChild ? "r.impact.school.title" : "r.impact.errand.title",
          ),
          value: t(language, "r.impact.high.value"),
          note: t(language, "r.impact.high.note"),
        }
      : {
          title: t(language, "r.impact.open.title", { best: windows.best }),
          value: t(language, "r.impact.low.value"),
          note: t(language, "r.impact.low.note"),
        },
  };
}

export function mockReading(
  state: StateEntry,
  profile?: Profile,
  now: Date = new Date(),
): Reading {
  const aqi = state.code === "DL" ? 312 : 90 + (hash(state.code) % 290);
  const band = bandFor(aqi);
  const isModel = MODEL_ONLY.has(state.code);

  const air: AirReading = {
    area: state.code === "DL" ? "Anand Vihar" : state.capital,
    aqi,
    band: band.key,
    bandLabel: band.label,
    dominant: "PM2.5",
    basis: "PM2.5/PM10",
    pollutants: [
      { key: "pm25", label: "PM2.5", value: Math.round(aqi * 0.8), unit: "µg/m³" },
      { key: "pm10", label: "PM10", value: Math.round(aqi * 1.2), unit: "µg/m³" },
      { key: "no2", label: "NO₂", value: Math.round(aqi * 0.29), unit: "µg/m³" },
      { key: "so2", label: "SO₂", value: Math.round(aqi * 0.04), unit: "µg/m³" },
      { key: "o3", label: "O₃", value: Math.round(aqi * 0.13), unit: "µg/m³" },
      { key: "co", label: "CO", value: 1.2, unit: "mg/m³" },
    ],
    source: {
      type: isModel ? "model" : "ground",
      station: isModel
        ? "CAMS · model grid"
        : state.code === "DL"
          ? "Anand Vihar · CPCB"
          : `${state.capital} · CPCB`,
      distanceKm: isModel ? 0 : 3.2,
      updatedAt: MOCK_ISO,
    },
    state: {
      code: state.code,
      name: state.name,
      capital: state.capital,
      city: state.capital,
      lat: state.lat,
      lon: state.lon,
    },
    weather: {
      tempC: 24,
      windKph: aqi > 300 ? 3 : 9,
      rain: false,
      code: 0,
      isDay: true,
      condition: "clear",
    },
    fetchedAt: MOCK_ISO,
    cached: false,
    stale: false,
    degraded: false,
  };

  return readingFromAir(state, air, "12 min ago", true, profile, now);
}
