"use client";

import type { Profile } from "@/lib/profile";
import {
  LANGUAGES as LANGUAGE_OPTIONS,
  reviewKeyFor,
  TRANSLATION_FEEDBACK_URL,
} from "@/lib/i18n";
import { useT } from "./language-provider";
import { cn } from "@/lib/ui";
import {
  setMotionPreference,
  useDarkReaderDetected,
  useMotionPreference,
  useSystemReducedMotion,
} from "@/lib/motion";
import { ProfileEditor } from "./profile-editor";
import { WindIcon } from "./icons";
import {
  setThemePreference,
  useThemePreference,
} from "@/lib/theme";

export function SettingsPanel({
  profile,
  onSaveProfile,
  language,
  setLanguage,
  largeText,
  setLargeText,
  onEdit,
}: {
  profile: Profile;
  onSaveProfile: (next: Profile) => void;
  language: string;
  setLanguage: (v: string) => void;
  largeText: boolean;
  setLargeText: (v: boolean) => void;
  onEdit: () => void;
}) {
  const { t } = useT();
  const selectedLanguage =
    LANGUAGE_OPTIONS.find((entry) => entry.name === language) ??
    LANGUAGE_OPTIONS[0];
  const motion = useMotionPreference();
  const systemReduced = useSystemReducedMotion();
  const darkReader = useDarkReaderDetected();
  const theme = useThemePreference();

  return (
    <div className="space-y-4">
      <ProfileEditor profile={profile} onSave={onSaveProfile} />
      <button
        type="button"
        onClick={onEdit}
        className="w-full rounded-xl bg-paper px-3 py-2 text-[11px] font-medium text-muted ring-1 ring-line transition hover:text-ink"
      >
        {t("ui.settings.guided")}
      </button>
      <section className="rounded-2xl bg-card p-4 ring-1 ring-black/5">
        <h2 className="text-sm font-semibold text-ink">
          {t("ui.settings.language")}
        </h2>
        <p className="mt-1 text-xs leading-5 text-muted">
          {t("ui.settings.languageHint")}
        </p>
        <select
          aria-label={t("ui.settings.language")}
          value={language}
          onChange={(e) => setLanguage(e.target.value)}
          className="mt-3 w-full rounded-xl border border-line bg-paper px-3 py-2.5 text-sm outline-none"
        >
          {LANGUAGE_OPTIONS.map((l) => (
            <option key={l.code} value={l.name}>
              {l.native} · {l.name} — {t(reviewKeyFor(l.name))}
            </option>
          ))}
        </select>
        <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-muted">
          <span
            className={cn(
              "rounded-full px-2 py-0.5 text-[10px] font-medium ring-1",
              selectedLanguage.review === "reviewed"
                ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                : selectedLanguage.review === "source"
                  ? "bg-teal-50 text-teal-700 ring-teal-200"
                  : "bg-amber-50 text-amber-800 ring-amber-200",
            )}
          >
            {t(reviewKeyFor(selectedLanguage.name))}
          </span>
          <a
            href={TRANSLATION_FEEDBACK_URL}
            target="_blank"
            rel="noreferrer"
            className="font-medium text-brand underline decoration-brand/30 underline-offset-2 hover:decoration-brand"
          >
            {t("lang.fix")} ↗
          </a>
        </div>
      </section>

      <section className="rounded-2xl bg-card p-4 ring-1 ring-black/5">
        <h2 className="text-sm font-semibold text-ink">{t("ui.settings.textSize")}</h2>
        <button
          type="button"
          onClick={() => setLargeText(!largeText)}
          className={cn(
            "mt-3 flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm ring-1 transition",
            largeText ? "bg-ink text-white ring-ink" : "bg-paper text-ink ring-line",
          )}
        >
          <span>{t("ui.settings.larger")}</span>
          <span
            className={cn(
              "relative h-5 w-9 rounded-full transition",
              largeText ? "bg-teal-400" : "bg-slate-300",
            )}
          >
            <span
              className={cn(
                "absolute top-0.5 h-4 w-4 rounded-full bg-white transition",
                largeText ? "left-[18px]" : "left-0.5",
              )}
            />
          </span>
        </button>
      </section>

      <section className="rounded-2xl bg-card p-4 ring-1 ring-black/5">
        <h2 className="text-sm font-semibold text-ink">{t("ui.settings.appearance")}</h2>
        <p className="mt-1 text-xs leading-5 text-muted">
          {t("ui.settings.appearanceHint")}
        </p>
        <div className="mt-3 grid grid-cols-3 gap-1.5">
          {(["light", "dark", "system"] as const).map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => setThemePreference(option)}
              className={cn(
                "rounded-xl px-2 py-2 text-[11px] font-medium ring-1 transition",
                theme === option
                  ? "bg-brand text-white ring-brand"
                  : "bg-paper text-ink ring-line hover:bg-white",
              )}
            >
              {option === "light"
                ? t("ui.settings.light")
                : option === "dark"
                  ? t("ui.settings.dark")
                  : t("ui.settings.system")}
            </button>
          ))}
        </div>
      </section>

      <section className="rounded-2xl bg-card p-4 ring-1 ring-black/5">
        <h2 className="text-sm font-semibold text-ink">{t("ui.settings.animations")}</h2>
        <p className="mt-1 text-xs leading-5 text-muted">
          {t("ui.settings.animationsHint")}
        </p>
        <div className="mt-3 grid grid-cols-3 gap-1.5">
          {(["auto", "on", "off"] as const).map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => setMotionPreference(option)}
              className={cn(
                "rounded-xl px-2 py-2 text-[11px] font-medium ring-1 transition",
                motion === option
                  ? "bg-ink text-white ring-ink"
                  : "bg-paper text-ink ring-line hover:bg-white",
              )}
            >
              {option === "auto"
                ? t("ui.settings.auto")
                : option === "on"
                  ? t("ui.settings.on")
                  : t("ui.settings.off")}
            </button>
          ))}
        </div>
        {darkReader ? (
          <p className="mt-2 rounded-lg bg-amber-50 px-2.5 py-2 text-[11px] leading-5 text-amber-800 ring-1 ring-amber-200">
            Dark Reader is on. It replaces the weather colours and can hide the
            background animation. Pause Dark Reader for this site to see it.
          </p>
        ) : null}
        {motion === "auto" && systemReduced ? (
          <p className="mt-2 rounded-lg bg-amber-50 px-2.5 py-2 text-[11px] leading-5 text-amber-800 ring-1 ring-amber-200">
            Your laptop reports Reduce Motion, so animations are paused. Choose
            On to see them anyway.
          </p>
        ) : null}
      </section>

      <section className="rounded-2xl bg-card p-4 ring-1 ring-black/5">
        <h2 className="text-sm font-semibold text-ink">{t("ui.settings.data")}</h2>
        <p className="mt-1 text-xs leading-5 text-muted">
          {t("ui.settings.dataHint")}
        </p>
        <div className="mt-3 flex items-center gap-2 text-[11px] text-muted">
          <WindIcon className="h-3.5 w-3.5" />
          {t("ui.settings.noAccounts")}
        </div>
      </section>

      <section className="rounded-2xl bg-card p-4 ring-1 ring-black/5">
        <h2 className="text-sm font-semibold text-ink">
          {t("ui.about.standardsTitle")}
        </h2>
        <p className="mt-1 text-xs leading-5 text-muted">
          {t("ui.about.standardsBody")}
        </p>
        <p className="mt-2 text-[11px] leading-5 text-muted">
          {t("ui.about.standardsNote")}
        </p>
        <div className="mt-2 flex flex-wrap gap-3 text-[11px]">
          <a
            href="https://airquality.cpcb.gov.in/"
            target="_blank"
            rel="noreferrer"
            className="font-medium text-brand underline decoration-brand/30 underline-offset-2 hover:decoration-brand"
          >
            CPCB ↗
          </a>
          <a
            href="https://www.who.int/publications/i/item/9789240034228"
            target="_blank"
            rel="noreferrer"
            className="font-medium text-brand underline decoration-brand/30 underline-offset-2 hover:decoration-brand"
          >
            WHO 2021 ↗
          </a>
        </div>
      </section>

      <section className="rounded-2xl bg-card p-4 ring-1 ring-black/5">
        <h2 className="text-sm font-semibold text-ink">
          {t("ui.about.privacyTitle")}
        </h2>
        <ul className="mt-2 space-y-1.5 text-xs leading-5 text-muted">
          <li>· {t("ui.about.privacy1")}</li>
          <li>· {t("ui.about.privacy2")}</li>
          <li>· {t("ui.about.privacy3")}</li>
        </ul>
      </section>
    </div>
  );
}
