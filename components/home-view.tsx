"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  bandFor,
  bestForecastWindow,
  completenessFor,
  confidenceFor,
  CPCB_NAQI_URL,
  forecastPointsFor,
  readingBasisFor,
  stationCategoryCounts,
  stationSpreadFor,
  ventilationCueFor,
  type Reading,
} from "@/lib/aqi";
import { subIndex, type PollutantKey } from "@/lib/air/naqi";
import type { Brief } from "@/lib/ai/types";
import { BAND_STYLES, cn } from "@/lib/ui";
import type { Tab } from "@/lib/nav";
import {
  AlertIcon,
  ChatIcon,
  HomeIcon,
  MaskIcon,
  PinIcon,
  ShareIcon,
  SparkIcon,
  WindIcon,
} from "./icons";
import { WeatherScene } from "./weather-scene";
import { shortStationName } from "@/lib/format";
import {
  bandLabel,
  languageOption,
  localeTag,
  weatherLabelFor,
} from "@/lib/i18n";
import { istClock } from "@/lib/time";
import {
  clearHistory,
  historyKeyFor,
  hourlySeries,
  recordReading,
  useReadingHistory,
} from "@/lib/history";
import { AqiNumber } from "./aqi-number";
import { useT } from "./language-provider";
import { stationLabel } from "@/lib/i18n";

type PollutantItem = Reading["pollutants"][number];

const POLLUTANT_KEY_BY_LABEL: Record<string, PollutantKey> = {
  "PM2.5": "pm25",
  PM10: "pm10",
  "NO₂": "no2",
  "SO₂": "so2",
  "O₃": "o3",
  CO: "co",
  "NH₃": "nh3",
};

type Props = {
  reading: Reading;
  onNavigate: (tab: Tab) => void;
  brief?: Brief | null;
  briefLoading?: boolean;
  onRefreshBrief?: () => void;
  isHome?: boolean;
};

function SectionCard({
  icon,
  title,
  subtitle,
  children,
  delay = 0,
  variant = "plain",
}: {
  icon: React.ReactNode;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  delay?: number;
  variant?: "plain" | "panel";
}) {
  return (
    <section
      className={cn(
        "animate-rise",
        variant === "panel"
          ? "rounded-2xl border border-line/80 bg-card p-5"
          : "border-t border-line pt-5",
      )}
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
        <div className="flex min-w-0 items-baseline gap-2">
          <span className="shrink-0 text-brand">{icon}</span>
          <h2 className="font-display text-[20px] font-semibold tracking-[-0.01em] text-ink">
            {title}
          </h2>
        </div>
        {subtitle ? (
          <p className="text-[11px] leading-4 text-muted sm:max-w-[48%] sm:text-right">
            {subtitle}
          </p>
        ) : null}
      </div>
      <div className="mt-3.5">{children}</div>
    </section>
  );
}

function speechText(parts: string[]): string {
  return parts
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => (/[.!?।]$/.test(part) ? part : `${part}.`))
    .join(" ");
}

function ListenButton({ text }: { text: string }) {
  const { t, language } = useT();
  const [speaking, setSpeaking] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  useEffect(() => {
    return () => {
      utteranceRef.current = null;
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  useEffect(() => {
    const onVisibility = () => {
      if (
        typeof window === "undefined" ||
        !("speechSynthesis" in window) ||
        !utteranceRef.current
      ) {
        return;
      }
      if (document.hidden) window.speechSynthesis.pause();
      else window.speechSynthesis.resume();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  function toggle() {
    setNotice(null);
    if (
      typeof window === "undefined" ||
      !("speechSynthesis" in window) ||
      typeof SpeechSynthesisUtterance === "undefined"
    ) {
      setNotice(t("ui.listen.unsupported"));
      return;
    }

    const synth = window.speechSynthesis;
    if (speaking) {
      synth.cancel();
      utteranceRef.current = null;
      setSpeaking(false);
      return;
    }

    if (!text.trim()) return;

    const option = languageOption(language);
    const prefix = option.code.toLowerCase();
    const voices = synth.getVoices();
    const voice =
      voices.find((entry) => entry.lang.toLowerCase() === option.tag.toLowerCase()) ??
      voices.find((entry) => {
        const lang = entry.lang.toLowerCase().replace("_", "-");
        return lang === prefix || lang.startsWith(`${prefix}-`);
      });

    if (!voice) {
      setNotice(t("ui.listen.noVoice"));
      return;
    }

    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = option.tag;
    utterance.voice = voice;
    utterance.onend = () => {
      utteranceRef.current = null;
      setSpeaking(false);
    };
    utterance.onerror = () => {
      utteranceRef.current = null;
      setSpeaking(false);
      setNotice(t("ui.listen.noVoice"));
    };
    utteranceRef.current = utterance;
    setSpeaking(true);
    synth.speak(utterance);
  }

  return (
    <span className="inline-flex flex-col items-start gap-1">
      <button
        type="button"
        onClick={toggle}
        aria-pressed={speaking}
        className={cn(
          "rounded-full px-2.5 py-1 text-[10px] font-medium ring-1 transition",
          speaking
            ? "bg-ink text-white ring-ink"
            : "bg-paper text-muted ring-line hover:text-ink",
        )}
      >
        {speaking ? t("ui.listen.stop") : t("ui.listen.button")}
      </button>
      {notice ? (
        <span role="status" className="text-[10px] leading-4 text-muted">
          {notice}
        </span>
      ) : null}
    </span>
  );
}

export function HomeView({
  reading,
  onNavigate,
  brief,
  briefLoading,
  onRefreshBrief,
  isHome = true,
}: Props) {
  const { t, language } = useT();
  const [showStations, setShowStations] = useState(false);
  const [selectedPollutant, setSelectedPollutant] =
    useState<PollutantItem | null>(null);
  const styles = BAND_STYLES[reading.band.key];
  const basisLine = readingBasisFor(reading);
  const confidenceLine = confidenceFor(reading);
  const stationSpread = stationSpreadFor(reading);
  const stationCounts = stationCategoryCounts(reading);
  const completeness = completenessFor(reading);
  const ventCue = ventilationCueFor(reading);
  const forecastPoints = forecastPointsFor(reading);
  const forecastStep = Math.max(1, Math.ceil(forecastPoints.length / 8));
  const forecastBars = forecastPoints
    .filter((_, index) => index % forecastStep === 0)
    .slice(0, 8);
  const maxForecastAqi = Math.max(
    100,
    ...forecastBars.map((point) => point.aqi),
  );
  const forecastWindow = bestForecastWindow(reading);
  const forecastFetched = istClock(reading.forecast?.fetchedAt);
  const selectedKey = selectedPollutant
    ? POLLUTANT_KEY_BY_LABEL[selectedPollutant.label]
    : undefined;
  const selectedSub =
    selectedPollutant && selectedKey
      ? subIndex(selectedKey, selectedPollutant.value)
      : null;
  const selectedBand =
    selectedSub !== null ? bandFor(selectedSub) : reading.band;

  useEffect(() => {
    if (!selectedPollutant) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSelectedPollutant(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectedPollutant]);

  const history = useReadingHistory(reading);
  useEffect(() => {
    recordReading(reading);
  }, [reading]);
  const historyDays = useMemo(() => {
    const keyFormatter = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
    const dayFormatter = new Intl.DateTimeFormat(localeTag(language), {
      timeZone: "Asia/Kolkata",
      weekday: "short",
    });
    const current = new Date();
    return Array.from({ length: 7 }, (_, index) => {
      const date = new Date(current.getTime() - (6 - index) * 86_400_000);
      const key = keyFormatter.format(date);
      const dayEntries = history.filter(
        (item) => keyFormatter.format(new Date(item.at)) === key,
      );
      const latest = dayEntries.length
        ? dayEntries[dayEntries.length - 1]
        : null;
      return { key, label: dayFormatter.format(date), latest };
    });
  }, [history, language]);
  const historyMax = Math.max(
    50,
    ...historyDays.map((day) => day.latest?.aqi ?? 0),
  );
  const hasHistory = historyDays.some((day) => day.latest);
  const hourly = hourlySeries(history);
  const hourlyMax = Math.max(50, ...hourly.map((slot) => slot.entry?.aqi ?? 0));
  const pollutantOrder = ["PM2.5", "PM10", "NO₂", "SO₂", "O₃", "NH₃"];
  const displayPollutants = [...reading.pollutants]
    .filter((p) => p.label !== "CO")
    .sort(
      (a, b) =>
        pollutantOrder.indexOf(a.label) - pollutantOrder.indexOf(b.label),
    )
    .slice(0, 6);
  const briefTime = brief?.generatedAt
    ? new Date(brief.generatedAt).toLocaleTimeString(localeTag(language), {
        hour: "numeric",
        minute: "2-digit",
      })
    : null;
  const briefSpeech = brief
    ? speechText([
        brief.directive,
        brief.why,
        `${t("ui.brief.mustGoLabel")} ${brief.mustGoOut}`,
        ...brief.doNow.slice(0, 3),
      ])
    : "";

  return (
    <div className="space-y-6">
      {/* Hero */}
      <section
        className={cn(
          "weather-hero animate-rise relative overflow-hidden rounded-3xl ring-1 ring-black/5 shadow-[0_1px_2px_rgba(16,24,40,0.04)]",
          !reading.weather.isDay && "hero-night",
        )}
      >
        <WeatherScene
          condition={reading.weather.condition}
          isDay={reading.weather.isDay}
          aqi={reading.aqi}
        />
        <span className="animate-sheen pointer-events-none absolute inset-y-0 -left-1/3 z-[1] w-1/3 bg-gradient-to-r from-transparent via-white/35 to-transparent" />
        <div className="relative z-10 p-5">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-xs text-muted">
              <PinIcon className="h-3.5 w-3.5" />
              <span className="truncate">
                {reading.area}, {reading.state.name}
              </span>
              <span
                className={cn(
                  "shrink-0 rounded-full px-1.5 py-0.5 text-[9px] font-medium ring-1",
                  isHome
                    ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                    : "bg-amber-50 text-amber-700 ring-amber-200",
                )}
              >
                {t(isHome ? "ui.location.home" : "ui.location.current")}
              </span>
            </div>

            <div className="mt-3 flex flex-wrap items-end gap-3">
              <div className="relative flex items-end">
                <div
                  className={cn(
                    "animate-glow pointer-events-none absolute -left-5 -top-4 h-28 w-28 rounded-full blur-3xl",
                    styles.dot,
                  )}
                />
                <AqiNumber
                  value={reading.aqi}
                  className="relative text-[64px] font-semibold leading-none tracking-[-0.04em] text-ink"
                />
              </div>
              <span
                className={cn(
                  "mb-1.5 rounded-full px-3 py-1 text-xs font-semibold ring-1",
                  styles.soft,
                  styles.text,
                  styles.ring,
                )}
              >
                {reading.band.label} · {reading.band.min}–{reading.band.max}
              </span>
            </div>

            <p className="mt-2 text-sm text-muted">
              <span className="font-medium text-ink">{reading.dominant}</span>{" "}
              {t("ui.hero.dominant")}
              {reading.basis ? (
                <span className="ml-1 text-[10px] text-muted">
                  {t("ui.hero.aqiFrom", { basis: reading.basis })}
                </span>
              ) : null}
            </p>

            <p className="mt-1 text-[11px] leading-5 text-muted">
              {t("ui.band.official", {
                text: t(`band.desc.${reading.band.key}`),
              })}
            </p>

            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted">
              <span className="font-medium text-ink">
                {weatherLabelFor(
                  language,
                  reading.weather.condition,
                  reading.weather.isDay,
                )}
              </span>
              {reading.weather.tempC !== null ? (
                <span>{Math.round(reading.weather.tempC)}°C</span>
              ) : null}
              {reading.weather.windKph !== null ? (
                <span>{Math.round(reading.weather.windKph)} km/h</span>
              ) : null}
              {reading.weather.rain ? (
                <span>{t("ui.weather.rainNow")}</span>
              ) : null}
            </div>
          </div>


        </div>

        {reading.source.type === "model" ? (
          <p className="mt-2 text-[11px] leading-5 text-muted">
            {t("ui.hero.modelNote")}{" "}
            {reading.nearby?.length
              ? t("ui.hero.nearestMonitor", {
                  km: reading.nearby[0].distanceKm,
                  aqi: reading.nearby[0].aqi,
                })
              : t("ui.hero.noMonitor60")}
          </p>
        ) : null}

        {reading.source.type === "approximate" ? (
          <p className="mt-2 text-[11px] leading-5 text-muted">
            {reading.stations && reading.stations.length > 1
              ? t("ui.hero.approxMany", {
                  n: reading.stations.length,
                  min: Math.min(...reading.stations.map((s) => s.distanceKm)),
                  max: Math.max(...reading.stations.map((s) => s.distanceKm)),
                })
              : t("ui.hero.approxOne", {
                  km: reading.source.distanceKm,
                })}
          </p>
        ) : null}
        {reading.source.type === "approximate" && reading.stations?.length ? (
          <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[10px] text-muted">
            <span className="font-medium text-ink">
              {t("ui.hero.reference")}
            </span>
            {reading.stations.map((station) => (
              <span
                key={station.name}
                className="rounded-full bg-white/55 px-2 py-0.5 ring-1 ring-white/60"
              >
                {shortStationName(station.name)} · {station.distanceKm} km · AQI{" "}
                {station.aqi}
              </span>
            ))}
          </div>
        ) : null}
        <div className="mt-4 flex flex-wrap items-center gap-2 text-[11px] text-muted">
          <span
            className={cn(
              "h-1.5 w-1.5 rounded-full",
              reading.source.type === "ground"
                ? "bg-emerald-500"
                : reading.source.type === "approximate"
                  ? "bg-orange-500"
                  : "bg-amber-500",
            )}
          />
          <span className="font-medium text-ink">
            {stationLabel(language, reading.source.station)}
          </span>
          {reading.source.distanceKm > 0 ? <span>· {reading.source.distanceKm} km</span> : null}
          <span>· {reading.source.updated}</span>
          {reading.source.type === "model" && reading.nearestStationKm ? (
            <span>
              · {t("ui.hero.nearestCpcb", {
                km: Math.round(reading.nearestStationKm),
              })}
            </span>
          ) : null}
          <span className="rounded-full bg-white/55 px-2 py-0.5 ring-1 ring-white/60 backdrop-blur-sm">
            {reading.source.type === "ground"
              ? t("ui.hero.ground")
              : reading.source.type === "approximate"
                ? reading.stations && reading.stations.length > 1
                  ? t("ui.hero.nearestMany")
                  : t("ui.hero.nearestOne")
                : t("ui.hero.model")}
          </span>
          {reading.usAqi ? (
            <span
              title={`US EPA scale for comparison, driven by ${reading.usAqiBasis ?? "PM"}. The two scales cross over, so this can be higher or lower than NAQI.`}
              className="rounded-full bg-white/55 px-2 py-0.5 ring-1 ring-white/60 backdrop-blur-sm"
            >
              US AQI {reading.usAqi}
              {reading.usAqiBasis ? ` · ${reading.usAqiBasis}` : ""}
            </span>
          ) : null}
          {reading.aqiRange && reading.stations?.length ? (
            <button
              type="button"
              onClick={() => setShowStations((open) => !open)}
              aria-expanded={showStations}
              aria-controls="stations-behind-median"
              title={t("ui.stations.pillTitle")}
              className="rounded-full bg-white/55 px-2 py-0.5 ring-1 ring-white/60 backdrop-blur-sm underline decoration-dotted underline-offset-2 transition-colors hover:bg-white/80"
            >
              {reading.source.type === "approximate"
                ? t("ui.hero.monitors")
                : t("ui.hero.stations")}{" "}
              {reading.aqiRange.min}–{reading.aqiRange.max}
            </button>
          ) : reading.aqiRange ? (
            <span
              title={t("ui.stations.pillTitle")}
              className="rounded-full bg-white/55 px-2 py-0.5 ring-1 ring-white/60 backdrop-blur-sm"
            >
              {reading.source.type === "approximate"
                ? t("ui.hero.monitors")
                : t("ui.hero.stations")}{" "}
              {reading.aqiRange.min}–{reading.aqiRange.max}
            </span>
          ) : null}
          {reading.demo ? (
            <span className="rounded-full bg-amber-50 px-2 py-0.5 font-medium text-amber-700 ring-1 ring-amber-200">
              {t("ui.hero.demo")}
            </span>
          ) : reading.degraded ? (
            <span className="rounded-full bg-amber-50 px-2 py-0.5 font-medium text-amber-700 ring-1 ring-amber-200">
              {t("ui.status.degraded")}
            </span>
          ) : reading.stale ? (
            <span className="rounded-full bg-amber-50 px-2 py-0.5 font-medium text-amber-700 ring-1 ring-amber-200">
              {t("ui.hero.cached")}
            </span>
          ) : reading.source.type === "approximate" ? (
            <span className="rounded-full bg-orange-50 px-2 py-0.5 font-medium text-orange-700 ring-1 ring-orange-200">
              {t("ui.hero.approx")}
            </span>
          ) : reading.source.type === "model" ? (
            <span className="rounded-full bg-amber-50 px-2 py-0.5 font-medium text-amber-700 ring-1 ring-amber-200">
              {t("ui.hero.modelOnly")}
            </span>
          ) : (
            <span className="rounded-full bg-teal-50 px-2 py-0.5 font-medium text-teal-700 ring-1 ring-teal-100">
              {t("ui.hero.live")}
            </span>
          )}
        </div>

        <p className="mt-3 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[11px] text-muted">
          <span>
            {basisLine.text}
            {basisLine.time
              ? ` · ${t("ui.basis.readAt", { time: basisLine.time })}`
              : ""}
          </span>
          <span aria-hidden="true">·</span>
          <a
            href={basisLine.href}
            target="_blank"
            rel="noreferrer"
            className="font-medium text-brand underline decoration-brand/30 underline-offset-2 hover:decoration-brand"
          >
            {basisLine.link} ↗
          </a>
        </p>

        <p className="mt-1 text-[11px] leading-5 text-muted">
          {confidenceLine}
        </p>

        {stationSpread ? (
          <p className="mt-1 text-[11px] leading-5 text-muted">
            {t("ui.stations.disagree", stationSpread)}
          </p>
        ) : null}

        {reading.stations?.some((s) => s.flagged) ? (
          <p className="mt-1 text-[11px] leading-5 text-muted">
            {t("ui.stations.flaggedCount", {
              n: reading.stations.length,
              m: reading.stations.filter((s) => s.flagged).length,
            })}
          </p>
        ) : null}

        <div className="pollutant-grid mt-5 grid grid-cols-3 gap-2 sm:grid-cols-6">
          {displayPollutants.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => setSelectedPollutant(p)}
              aria-haspopup="dialog"
              className={cn(
                "block rounded-xl px-2.5 py-2 text-left ring-1 backdrop-blur-sm transition hover:ring-line",
                p.label === "PM2.5"
                  ? cn(styles.soft, styles.ring)
                  : "bg-white/55 ring-white/60",
              )}
            >
              <span className="block text-[10px] font-medium uppercase tracking-wide text-muted">
                {p.label}
              </span>
              <span className="tabular mt-1 block text-sm font-semibold text-ink">
                {p.value}
                <span className="ml-1 text-[9px] font-normal text-muted">
                  {p.unit}
                </span>
              </span>
            </button>
          ))}
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[10px] text-muted">
          <span className="font-medium text-ink">
            {t("ui.complete.title")}:
          </span>
          {completeness.map((item) => (
            <span
              key={item.label}
              className={cn(
                "rounded-full px-1.5 py-0.5 ring-1",
                item.present
                  ? "bg-white/55 ring-white/60"
                  : "bg-amber-50/80 text-amber-800 ring-amber-200",
              )}
            >
              {item.label} {item.present ? "✓" : t("ui.complete.missing")}
            </span>
          ))}
        </div>

        {showStations && reading.stations?.length ? (
          <div
            id="stations-behind-median"
            className="mt-4 rounded-2xl bg-white/70 p-3 ring-1 ring-white/70 backdrop-blur-sm"
          >
            <div className="text-[11px] font-medium text-ink">
              {t(
                reading.source.type === "approximate"
                  ? "ui.stations.titleMonitors"
                  : "ui.stations.titleStations",
              )}
            </div>
            <p className="mt-0.5 text-[10px] leading-4 text-muted">
              {t("ui.stations.note")}
            </p>
            {stationCounts.length ? (
              <p className="mt-0.5 text-[10px] leading-4 text-muted">
                {t("ui.stations.split", {
                  list: stationCounts
                    .map(
                      (entry) =>
                        `${entry.count} ${bandLabel(language, entry.key)}`,
                    )
                    .join(" · "),
                })}
              </p>
            ) : null}
            <ul className="mt-2 space-y-1.5">
              {reading.stations.map((station) => (
                <li
                  key={station.name}
                  className="flex items-start justify-between gap-3 rounded-xl bg-white/65 px-2.5 py-1.5 ring-1 ring-white/60"
                >
                  <div className="min-w-0">
                    <div className="truncate text-[11px] font-medium text-ink">
                      {station.name}
                    </div>
                    <div className="text-[10px] leading-4 text-muted">
                      {t("ui.city.kmAway", { km: station.distanceKm })} ·{" "}
                      {station.ageMinutes < 60
                        ? t("time.minAgo", { n: station.ageMinutes })
                        : t("time.hoursAgo", {
                            n: Math.round(station.ageMinutes / 60),
                          })}{" "}
                      ·{" "}
                      {t(
                        reading.source.type === "approximate"
                          ? "ui.stations.kindNearby"
                          : "ui.stations.kindOfficial",
                      )}
                      {station.flagged ? (
                        <>
                          {" "}·{" "}
                          {t(
                            station.flagged === "impossible"
                              ? "ui.stations.flagImpossible"
                              : station.flagged === "stuck"
                                ? "ui.stations.flagStuck"
                                : "ui.stations.flagOutlier",
                          )}
                        </>
                      ) : null}
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="tabular text-[12px] font-semibold text-ink">
                      {station.aqi}
                    </div>
                    <div className="text-[10px] text-muted">
                      {bandLabel(language, bandFor(station.aqi).key)}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        </div>
      </section>

      <div
        className={cn(
          "animate-rise rounded-2xl border px-4 py-3",
          ventCue.open
            ? "border-emerald-200 bg-emerald-50/80"
            : "border-line/80 bg-card",
        )}
      >
        <div className="flex items-center gap-2 text-sm font-semibold text-ink">
          <WindIcon
            className={cn(
              "h-4 w-4",
              ventCue.open ? "text-emerald-700" : "text-muted",
            )}
          />
          {ventCue.title}
        </div>
        <p className="mt-1 text-[11px] leading-5 text-muted">
          {ventCue.detail}
        </p>
        {reading.state.code === "DL" ? (
          <p className="mt-1 text-[11px]">
            <a
              href="https://caqm.nic.in/"
              target="_blank"
              rel="noreferrer"
              className="font-medium text-brand underline decoration-brand/30 underline-offset-2 hover:decoration-brand"
            >
              {t("ui.grap.check")} ↗
            </a>
          </p>
        ) : null}
      </div>

      {forecastBars.length >= 3 ? (
        <SectionCard
          icon={<SparkIcon className="h-4 w-4" />}
          title={t("ui.forecast.title")}
          subtitle={`${t("ui.forecast.sub")}${
            forecastFetched
              ? ` · ${t("ui.forecast.updated", { time: forecastFetched })}`
              : ""
          }`}
          delay={25}
        >
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-paper px-2.5 py-1 text-[10px] font-medium text-ink ring-1 ring-line">
              {t("ui.forecast.badge")}
            </span>
            {forecastWindow ? (
              <span className="rounded-full bg-paper px-2.5 py-1 text-[10px] text-muted ring-1 ring-line">
                {t("ui.forecast.best", {
                  start: forecastWindow.start,
                  end: forecastWindow.end,
                  aqi: forecastWindow.avgAqi,
                })}
              </span>
            ) : null}
          </div>
          <div className="mt-3 flex items-end gap-1.5 sm:gap-2">
            {forecastBars.map((point) => {
              const pointStyle = BAND_STYLES[point.band];
              const heightPct = Math.max(
                10,
                Math.round((point.aqi / maxForecastAqi) * 100),
              );
              return (
                <div
                  key={point.iso}
                  className="flex min-w-0 flex-1 flex-col items-center gap-1"
                >
                  <span className="tabular text-[10px] font-semibold text-ink">
                    {point.aqi}
                  </span>
                  <div
                    className="flex h-24 w-full items-end overflow-hidden rounded-md bg-paper ring-1 ring-line"
                    title={`${point.time} · AQI ${point.aqi}`}
                  >
                    <div
                      className={cn("w-full rounded-md", pointStyle.dot)}
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <span className="text-[9px] text-muted">{point.time}</span>
                </div>
              );
            })}
          </div>
          <p className="mt-3 text-[11px] leading-5 text-muted">
            {t("ui.forecast.note")}
          </p>
        </SectionCard>
      ) : null}

      {hasHistory ? (
        <SectionCard
          icon={<SparkIcon className="h-4 w-4" />}
          title={t("ui.history.title")}
          subtitle={t("ui.history.sub")}
          delay={30}
        >
          <div
            className="flex items-end gap-2"
            role="img"
            aria-label={t("ui.history.aria")}
          >
            {historyDays.map((day) => {
              const entry = day.latest;
              const pointStyle = entry ? BAND_STYLES[entry.band] : null;
              const heightPct = entry
                ? Math.max(12, Math.round((entry.aqi / historyMax) * 100))
                : 0;
              const sourceLabel = entry
                ? t(
                    entry.source === "ground"
                      ? "ui.hero.ground"
                      : entry.source === "approximate"
                        ? "ui.hero.approx"
                        : "ui.hero.model",
                  )
                : t("ui.history.gap");
              return (
                <div
                  key={day.key}
                  className="flex min-w-0 flex-1 flex-col items-center gap-1"
                  title={`${day.label} · ${
                    entry ? `AQI ${entry.aqi}` : t("ui.history.gap")
                  }${entry ? ` · ${sourceLabel}` : ""}`}
                >
                  <span className="tabular text-[10px] font-semibold text-ink">
                    {entry ? entry.aqi : "–"}
                  </span>
                  <div className="flex h-20 w-full items-end overflow-hidden rounded-md bg-paper ring-1 ring-line">
                    {entry && pointStyle ? (
                      <div
                        className={cn("w-full rounded-md", pointStyle.dot)}
                        style={{ height: `${heightPct}%` }}
                      />
                    ) : (
                      <div className="h-full w-full border-b border-dashed border-line" />
                    )}
                  </div>
                  <span className="text-[9px] text-muted">{day.label}</span>
                </div>
              );
            })}
          </div>
          <div className="mt-4">
            <div className="text-[11px] font-medium text-ink">
              {t("ui.history.hoursTitle")}
            </div>
            <div className="mt-1.5 flex items-end gap-0.5" aria-hidden="true">
              {hourly.map((slot) => {
                const entry = slot.entry;
                const pointStyle = entry ? BAND_STYLES[entry.band] : null;
                const heightPct = entry
                  ? Math.max(12, Math.round((entry.aqi / hourlyMax) * 100))
                  : 0;
                return (
                  <div
                    key={slot.hourStart.toISOString()}
                    className="flex min-w-0 flex-1 flex-col items-center"
                    title={`${slot.label} · ${
                      entry ? `AQI ${entry.aqi}` : t("ui.history.gap")
                    }`}
                  >
                    <div className="flex h-14 w-full items-end overflow-hidden rounded-sm bg-paper ring-1 ring-line">
                      {entry && pointStyle ? (
                        <div
                          className={cn("w-full rounded-sm", pointStyle.dot)}
                          style={{ height: `${heightPct}%` }}
                        />
                      ) : (
                        <div className="h-full w-full border-b border-dashed border-line" />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="mt-1 flex justify-between text-[9px] text-muted">
              <span>{hourly[0]?.label}</span>
              <span>{hourly[12]?.label}</span>
              <span>{hourly[23]?.label}</span>
            </div>
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[10px] leading-4 text-muted">
            <span className="max-w-[70%]">{t("ui.history.note")}</span>
            <button
              type="button"
              onClick={() => clearHistory(historyKeyFor(reading))}
              className="rounded-full bg-paper px-2.5 py-1 text-[10px] font-medium text-muted ring-1 ring-line transition hover:text-ink"
            >
              {t("ui.history.clear")}
            </button>
          </div>
        </SectionCard>
      ) : null}

      {reading.source.type === "model" && reading.nearby?.length ? (
        <SectionCard
          icon={<PinIcon className="h-4 w-4" />}
          title={t("ui.section.nearest")}
          subtitle={t("ui.sub.nearest", { city: reading.area })}
          delay={30}
        >
          <div className="space-y-2">
            {reading.nearby.map((station) => (
              <div
                key={station.name}
                className="flex items-center justify-between gap-3 rounded-xl bg-paper px-3 py-2 ring-1 ring-line"
              >
                <div className="min-w-0">
                  <div className="truncate text-xs font-medium text-ink">
                    {station.name}
                  </div>
                  <div className="text-[10px] text-muted">
                    {station.distanceKm} km away · updated{" "}
                    {station.ageMinutes < 60
                      ? `${station.ageMinutes} min ago`
                      : `${Math.round(station.ageMinutes / 60)}h ago`}
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <div className="tabular text-sm font-semibold text-ink">
                    {station.aqi}
                  </div>
                  <div className="text-[10px] text-muted">{station.bandLabel}</div>
                </div>
              </div>
            ))}
          </div>
          <p className="mt-3 text-[11px] leading-5 text-muted">
            {t("ui.notice.nearest", { city: reading.area })}
          </p>
        </SectionCard>
      ) : null}
      {brief ? (
        <SectionCard
          variant="panel"
          icon={<SparkIcon className="h-4 w-4" />}
          title={t("ui.section.brief")}
          subtitle={
            brief.source === "ai"
              ? `${t("ui.sub.briefAI", { model: brief.model ?? "Gemini" })} · ${reading.periodLabel}`
              : `${t("ui.sub.briefRules")} · ${reading.periodLabel}`
          }
          delay={40}
        >
          <p className="text-sm font-medium leading-6 text-ink">
            {brief.directive}
          </p>
          <p className="mt-2 text-sm leading-6 text-muted">{brief.why}</p>
          <div className="mt-3 rounded-xl bg-paper p-3 text-xs leading-5 text-ink/80 ring-1 ring-line">
            <span className="font-semibold text-ink">
              {t("ui.brief.mustGoLabel")}
            </span>{" "}
            {brief.mustGoOut}
          </div>
          {brief.doNow.length ? (
            <div className="mt-3 flex flex-wrap gap-2">
              {brief.doNow.slice(0, 3).map((item) => (
                <span
                  key={item}
                  className="rounded-full bg-paper px-2.5 py-1 text-[10px] text-muted ring-1 ring-line"
                >
                  {item}
                </span>
              ))}
            </div>
          ) : null}
          <p className="mt-3 text-[11px] text-muted">
            {t("ui.brief.disclaimer")}
          </p>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[10px] text-muted">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
              {briefTime
                ? t("ui.brief.updated", { time: briefTime })
                : null}
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <ListenButton text={briefSpeech} />
              {onRefreshBrief ? (
                <button
                  type="button"
                  onClick={onRefreshBrief}
                  className="rounded-full bg-paper px-2.5 py-1 text-[10px] font-medium text-muted ring-1 ring-line transition hover:text-ink"
                >
                  {t("ui.brief.refresh")}
                </button>
              ) : null}
            </div>
          </div>
        </SectionCard>
      ) : (
        <SectionCard
          icon={<WindIcon className="h-4 w-4" />}
          title={t("ui.section.guideline")}
          subtitle={
            briefLoading
              ? t("ui.sub.guidelineLoading")
              : t("ui.sub.guideline")
          }
          delay={40}
        >
          <ul className="space-y-2.5">
            {reading.guidelines.map((g) => (
              <li key={g} className="flex gap-2.5 text-sm leading-6 text-ink/90">
                <span className={cn("mt-2 h-1.5 w-1.5 shrink-0 rounded-full", styles.dot)} />
                <span>{g}</span>
              </li>
            ))}
          </ul>
          <div className="mt-3 flex flex-wrap items-end justify-between gap-2">
            <p className="text-[11px] text-muted">
              {t("ui.guideline.disclaimer")}
            </p>
            <ListenButton text={speechText(reading.guidelines.slice(0, 3))} />
          </div>
        </SectionCard>
      )}

      {/* Family */}
      <SectionCard
        icon={<HomeIcon className="h-4 w-4" />}
        title={t("ui.section.family")}
        subtitle={
          reading.family.length === 1
            ? t("ui.sub.familyCountOne")
            : reading.family.length
              ? t("ui.sub.familyCount", { count: reading.family.length })
              : t("ui.sub.familyEmpty")
        }
        delay={80}
      >
        <div className="space-y-2">
          {reading.family.length === 0 ? (
            <div className="rounded-xl bg-paper p-3 ring-1 ring-line">
              <p className="text-sm leading-6 text-muted">
                {t("ui.family.empty")}
              </p>
              <button
                type="button"
                onClick={() => onNavigate("settings")}
                className="mt-2 rounded-full bg-brand px-3 py-1.5 text-[11px] font-medium text-white"
              >
                {t("ui.family.add")}
              </button>
            </div>
          ) : null}
          {reading.family.map((person) => (
            <div
              key={person.name}
              className={cn(
                "flex items-start gap-3 rounded-xl p-3 ring-1",
                person.tone === "warn"
                  ? "bg-red-50/70 ring-red-100"
                  : "bg-paper ring-line",
              )}
            >
              <span
                className={cn(
                  "grid h-9 w-9 shrink-0 place-items-center rounded-full text-xs font-semibold",
                  person.tone === "warn"
                    ? "bg-red-100 text-red-700"
                    : "bg-teal-50 text-teal-700",
                )}
              >
                {person.name.slice(0, 1)}
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-baseline gap-2">
                  <span className="text-sm font-semibold text-ink">{person.name}</span>
                  <span className="text-[11px] text-muted">{person.meta}</span>
                </div>
                <p className="mt-1 text-sm leading-5 text-ink/85">{person.advice}</p>
              </div>
            </div>
          ))}
        </div>
      </SectionCard>

      {/* If you must go out */}
      <SectionCard
        icon={<MaskIcon className="h-4 w-4" />}
        title={t("ui.section.mustGo")}
        subtitle={t("ui.period.plan", {
          period: reading.periodLabel,
          time: reading.adviceTime,
        })}
        delay={120}
      >
        <div className="mb-3 rounded-xl bg-brand/10 p-3 ring-1 ring-brand/20">
          <div className="text-[10px] font-semibold uppercase tracking-[0.12em] text-brand">
            {reading.periodLabel}
          </div>
          <p className="mt-1 text-sm leading-5 text-ink/85">
            {reading.periodAdvice}
          </p>
        </div>
        <div className="space-y-2">
          {reading.mustGoOut.map((row) => (
            <div key={row.name} className="rounded-xl bg-paper p-3 ring-1 ring-line">
              <div className="text-xs font-semibold text-ink">{row.name}</div>
              <p className="mt-1 text-sm leading-5 text-ink/85">{row.advice}</p>
            </div>
          ))}
        </div>
        <p className="mt-3 flex items-center gap-1.5 text-[11px] text-muted">
          <AlertIcon className="h-3.5 w-3.5" />
          {t("ui.hero.windows", {
            best: reading.windows.best,
            avoid: reading.windows.avoid,
          })}
        </p>
      </SectionCard>

      {/* Do now */}
      <SectionCard
        icon={<HomeIcon className="h-4 w-4" />}
        title={t("ui.section.doNow")}
        subtitle={t("ui.period.plan", {
          period: reading.periodLabel,
          time: reading.adviceTime,
        })}
        delay={160}
      >
        <div className="space-y-2">
          {reading.doNow.map((item) => (
            <div key={item.title} className="rounded-xl border border-line p-3">
              <div className="flex items-start justify-between gap-3">
                <div className="text-sm font-semibold text-ink">{item.title}</div>
                <span className="shrink-0 rounded-full bg-teal-50 px-2 py-0.5 text-[10px] font-medium text-teal-700 ring-1 ring-teal-100">
                  {item.impact}
                </span>
              </div>
              <p className="mt-1 text-sm leading-5 text-muted">{item.body}</p>
            </div>
          ))}
        </div>
      </SectionCard>

      {/* Help the air */}
      <SectionCard
        icon={<SparkIcon className="h-4 w-4" />}
        title={t("ui.help.title")}
        subtitle={t("ui.help.subtitle")}
        delay={180}
      >
        <div className="space-y-2">
          {reading.helpTheAir.map((item, index) => (
            <div key={item.title} className="rounded-xl bg-paper p-3 ring-1 ring-line">
              <div className="flex items-center justify-between gap-2">
                <div className="text-sm font-semibold text-ink">{item.title}</div>
                {index === 0 ? (
                  <span className="shrink-0 rounded-full bg-teal-50 px-2 py-0.5 text-[10px] font-medium text-teal-700 ring-1 ring-teal-100">
                    {t("ui.period.today")}
                  </span>
                ) : null}
              </div>
              <p className="mt-1 text-sm leading-5 text-muted">{item.body}</p>
            </div>
          ))}
        </div>
      </SectionCard>

      {/* Impact */}
      <section
        className="animate-rise overflow-hidden rounded-2xl bg-[#083d39] p-5 text-white shadow-[0_1px_2px_rgba(16,24,40,0.04)]"
        style={{ animationDelay: "200ms" }}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.14em] text-teal-200">
            <SparkIcon className="h-4 w-4" />
            {t("ui.section.impact")}
          </div>
          <span className="text-[10px] text-teal-100/85">
            {reading.area} · AQI {reading.aqi}
          </span>
        </div>

        <div className="mt-4 space-y-2.5">
          <div className="flex items-baseline justify-between gap-4 border-b border-white/10 pb-2.5">
            <span className="text-[10px] font-medium uppercase tracking-[0.14em] text-teal-200/80">
              {t("ui.impact.when")}
            </span>
            <span className="text-right text-sm font-semibold">
              {reading.windows.best}
            </span>
          </div>
          <div className="flex items-baseline justify-between gap-4 border-b border-white/10 pb-2.5">
            <span className="text-[10px] font-medium uppercase tracking-[0.14em] text-teal-200/80">
              {t("ui.impact.do")}
            </span>
            <span className="text-right text-sm font-medium text-teal-50">
              {reading.impact.title}
            </span>
          </div>
          <div className="flex items-baseline justify-between gap-4">
            <span className="text-[10px] font-medium uppercase tracking-[0.14em] text-teal-200/80">
              {t("ui.impact.payoff")}
            </span>
            <span className="text-right text-sm font-semibold">
              {reading.impact.value}
            </span>
          </div>
        </div>

        <p className="mt-3 text-[11px] leading-5 text-teal-100/85">
          {reading.impact.title}. {reading.impact.note}
        </p>

        <button
          type="button"
          onClick={() => onNavigate("cards")}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-white/10 px-4 py-2.5 text-xs font-medium text-white ring-1 ring-white/15 transition hover:bg-white/15 active:scale-[0.99]"
        >
          <ShareIcon className="h-3.5 w-3.5" />
          {t("ui.impact.button")}
        </button>
      </section>

      {/* Primary action - one CTA, nav handles the rest */}
      <div>
        <button
          type="button"
          onClick={() => onNavigate("ask")}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 py-3 text-sm font-medium text-white transition hover:bg-[#0a4a3e] active:scale-[0.99] sm:w-auto"
        >
          <ChatIcon className="h-4 w-4" />
          {t("ui.action.ask")}
        </button>
      </div>

      {selectedPollutant ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center"
          onClick={() => setSelectedPollutant(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="pollutant-sheet-title"
            className="max-h-[85vh] w-full max-w-md overflow-y-auto rounded-2xl bg-card p-5 shadow-xl ring-1 ring-line"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2
                  id="pollutant-sheet-title"
                  className="font-display text-lg font-semibold text-ink"
                >
                  {t("ui.pollutant.title", {
                    pollutant: selectedPollutant.label,
                  })}
                </h2>
                <p className="mt-0.5 text-xs text-muted">
                  <span className="font-medium text-ink">
                    {t("ui.pollutant.fullName")}:
                  </span>{" "}
                  {selectedKey
                    ? t(`pollutant.${selectedKey}.name`)
                    : selectedPollutant.label}
                </p>
              </div>
              <button
                type="button"
                autoFocus
                onClick={() => setSelectedPollutant(null)}
                className="shrink-0 rounded-full bg-paper px-2.5 py-1 text-[11px] font-medium text-muted ring-1 ring-line transition hover:text-ink"
              >
                {t("ui.pollutant.close")}
              </button>
            </div>

            <div className="mt-4 rounded-xl bg-paper p-3 ring-1 ring-line">
              <div className="text-[10px] font-medium uppercase tracking-wide text-muted">
                {t(
                  reading.source.type === "model"
                    ? "ui.pollutant.modeled"
                    : "ui.pollutant.measured",
                )}
              </div>
              <div className="tabular mt-1 text-2xl font-semibold text-ink">
                {selectedPollutant.value}
                <span className="ml-1 text-xs font-normal text-muted">
                  {selectedPollutant.unit}
                </span>
              </div>
              {selectedSub !== null ? (
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <span
                    className={cn(
                      "rounded-full px-2.5 py-0.5 text-[10px] font-semibold ring-1",
                      BAND_STYLES[selectedBand.key].soft,
                      BAND_STYLES[selectedBand.key].text,
                      BAND_STYLES[selectedBand.key].ring,
                    )}
                  >
                    {bandLabel(language, selectedBand.key)} ·{" "}
                    {selectedBand.min}–{selectedBand.max}
                  </span>
                  <span className="text-[10px] text-muted">
                    CPCB NAQI {selectedSub}
                  </span>
                </div>
              ) : null}
            </div>

            <p className="mt-3 text-[11px] leading-5 text-muted">
              {t("ui.band.official", {
                text: t(`band.desc.${selectedBand.key}`),
              })}
            </p>
            <p className="mt-2 text-[11px] leading-5 text-muted">
              {t("ui.pollutant.breakpointNote")}
            </p>
            <a
              href={CPCB_NAQI_URL}
              target="_blank"
              rel="noreferrer"
              className="mt-2 inline-block text-[11px] font-medium text-brand underline decoration-brand/30 underline-offset-2 hover:decoration-brand"
            >
              {t("ui.basis.cpcbLink")} ↗
            </a>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function TodaySkeleton({ city }: { city: string }) {
  const { t } = useT();
  const hour = Number(
    new Intl.DateTimeFormat("en-GB", {
      hour: "2-digit",
      hour12: false,
      timeZone: "Asia/Kolkata",
    }).format(new Date()),
  );
  const night = hour < 6 || hour >= 18;

  return (
    <div className="space-y-4" aria-busy="true" aria-live="polite">
      <div
        className={cn(
          "animate-soft relative overflow-hidden rounded-3xl p-5 ring-1 ring-black/5",
          night ? "weather-hero hero-night" : "bg-line/30",
        )}
      >
        {night ? (
          <div className="absolute inset-0 opacity-65">
            <WeatherScene condition="clear" isDay={false} aqi={0} />
          </div>
        ) : null}
        <div className="relative z-10">
          <div
            className={cn(
              "h-3 w-28 rounded-full",
              night ? "bg-white/20" : "bg-card/70",
            )}
          />
          <div className="mt-4 flex items-end gap-3">
            <div
              className={cn(
                "h-14 w-28 rounded-2xl",
                night ? "bg-white/15" : "bg-card/80",
              )}
            />
            <div
              className={cn(
                "mb-2 h-6 w-20 rounded-full",
                night ? "bg-white/10" : "bg-card/60",
              )}
            />
          </div>
          <div
            className={cn(
              "mt-4 h-3 w-64 max-w-full rounded-full",
              night ? "bg-white/15" : "bg-card/60",
            )}
          />
          <div
            className={cn(
              "mt-2 h-3 w-44 rounded-full",
              night ? "bg-white/10" : "bg-card/50",
            )}
          />
          <div className="mt-6 flex gap-2">
            <div
              className={cn(
                "h-8 w-24 rounded-full",
                night ? "bg-white/15" : "bg-card/60",
              )}
            />
            <div
              className={cn(
                "h-8 w-24 rounded-full",
                night ? "bg-white/10" : "bg-card/50",
              )}
            />
          </div>
          <p
            className={cn(
              "mt-5 text-[11px] font-medium",
              night ? "text-white/80" : "text-muted",
            )}
          >
            {t("ui.header.loading")} {city}
          </p>
        </div>
      </div>
      <div className="animate-soft h-36 rounded-2xl bg-card ring-1 ring-black/5" />
      <div className="animate-soft h-28 rounded-2xl bg-card ring-1 ring-black/5" />
    </div>
  );
}
