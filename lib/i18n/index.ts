import enMessages from "./locales/en.json";

export type Locale =
  | "en"
  | "hi"
  | "ml"
  | "ta"
  | "te"
  | "kn"
  | "mr"
  | "bn"
  | "gu"
  | "pa"
  | "or"
  | "ur"
  | "as";

export type TranslationReview = "source" | "reviewed" | "machine";

export type LanguageOption = {
  code: Locale;
  /** Stored value in the profile. */
  name: string;
  /** Name in the language itself, for the picker. */
  native: string;
  tag: string;
  dir: "ltr" | "rtl";
  /** Provenance of this language pack's reviewed strings. */
  review: TranslationReview;
};

/** Prefilled GitHub new-issue link for translation corrections. */
export const TRANSLATION_FEEDBACK_URL =
  "https://github.com/mrashieee/airmitra/issues/new?title=Translation%20correction";

export const LANGUAGES: LanguageOption[] = [
  { code: "en", name: "English", native: "English", tag: "en-IN", dir: "ltr", review: "source" },
  { code: "hi", name: "Hindi", native: "हिन्दी", tag: "hi-IN", dir: "ltr", review: "reviewed" },
  { code: "ml", name: "Malayalam", native: "മലയാളം", tag: "ml-IN", dir: "ltr", review: "reviewed" },
  { code: "ta", name: "Tamil", native: "தமிழ்", tag: "ta-IN", dir: "ltr", review: "machine" },
  { code: "te", name: "Telugu", native: "తెలుగు", tag: "te-IN", dir: "ltr", review: "machine" },
  { code: "kn", name: "Kannada", native: "ಕನ್ನಡ", tag: "kn-IN", dir: "ltr", review: "machine" },
  { code: "mr", name: "Marathi", native: "मराठी", tag: "mr-IN", dir: "ltr", review: "machine" },
  { code: "bn", name: "Bengali", native: "বাংলা", tag: "bn-IN", dir: "ltr", review: "machine" },
  { code: "gu", name: "Gujarati", native: "ગુજરાતી", tag: "gu-IN", dir: "ltr", review: "machine" },
  { code: "pa", name: "Punjabi", native: "ਪੰਜਾਬੀ", tag: "pa-IN", dir: "ltr", review: "machine" },
  { code: "or", name: "Odia", native: "ଓଡ଼ିଆ", tag: "or-IN", dir: "ltr", review: "machine" },
  { code: "ur", name: "Urdu", native: "اردو", tag: "ur-IN", dir: "rtl", review: "machine" },
  { code: "as", name: "Assamese", native: "অসমীয়া", tag: "as-IN", dir: "ltr", review: "machine" },
];

/** UI key for a language pack's provenance label. */
export function reviewKeyFor(language: string): string {
  const review = languageOption(language).review;
  return review === "source"
    ? "lang.source"
    : review === "reviewed"
      ? "lang.reviewed"
      : "lang.machine";
}

const BY_NAME = new Map(
  LANGUAGES.flatMap((entry) => [
    [entry.name.toLowerCase(), entry],
    [entry.code, entry],
    [entry.native.toLowerCase(), entry],
  ]),
);

export function languageOption(language: string): LanguageOption {
  return BY_NAME.get(language.toLowerCase()) ?? LANGUAGES[0];
}

export function localeFor(language: string): Locale {
  return languageOption(language).code;
}

export function nativeFor(language: string): string {
  return languageOption(language).native;
}

export function localeTag(language: string): string {
  return languageOption(language).tag;
}

export function directionFor(language: string): "ltr" | "rtl" {
  return languageOption(language).dir;
}

type Messages = Record<string, string>;
const DICT: Partial<Record<Locale, Messages>> = {
  en: enMessages as Messages,
};

const LOADERS: Record<Locale, () => Promise<{ default: Messages }>> = {
  en: () => import("./locales/en.json"),
  hi: () => import("./locales/hi.json"),
  ml: () => import("./locales/ml.json"),
  ta: () => import("./locales/ta.json"),
  te: () => import("./locales/te.json"),
  kn: () => import("./locales/kn.json"),
  mr: () => import("./locales/mr.json"),
  bn: () => import("./locales/bn.json"),
  gu: () => import("./locales/gu.json"),
  pa: () => import("./locales/pa.json"),
  or: () => import("./locales/or.json"),
  ur: () => import("./locales/ur.json"),
  as: () => import("./locales/as.json"),
};

/** Loads one locale pack on demand (one network chunk per language). */
export async function loadLocale(code: Locale): Promise<void> {
  if (DICT[code]) return;
  const mod = await LOADERS[code]();
  DICT[code] = mod.default;
}


/**
 * Look up a UI or reading string in the chosen language.
 * Falls back to English, then to the key itself.
 */
export function t(
  language: string,
  key: string,
  vars?: Record<string, string | number>,
): string {
  const locale = localeFor(language);
  const value =
    DICT[locale]?.[key] ??
    DICT.en?.[key] ??
    key;

  if (!vars) return value;

  return value.replace(/\{(\w+)\}/g, (match, name: string) =>
    vars[name] !== undefined ? String(vars[name]) : match,
  );
}

/** Translate a stored option value (e.g. "Father", "Severe") for display. */
export function optionLabel(
  language: string,
  group: "relation" | "condition" | "severity",
  value: string,
): string {
  const slug = value
    .toLowerCase()
    .replace(/[\s/_-]+/g, "")
    .replace(/[^a-z0-9]/g, "");
  const key = `option.${group}.${slug}`;
  return t(language, key);
}

/**
 * Translate any stored setup value (home type, fuel, commute, age band...) for
 * display while keeping the canonical English value in the profile.
 */
export function choiceLabel(language: string, value: string): string {
  const slug = value
    .toLowerCase()
    .replace(/\+/g, "plus")
    .replace(/&/g, "and")
    .replace(/[\s/_-]+/g, "")
    .replace(/[^a-z0-9]/g, "");
  return t(language, `choice.${slug}`);
}

export function bandLabel(language: string, key: string): string {
  return t(language, `band.${key}`);
}

/** Localized weather condition, with a specific label for clear nights. */
export function weatherLabelFor(
  language: string,
  condition: string,
  isDay: boolean,
): string {
  if (!isDay && condition === "clear") {
    return t(language, "ui.weather.clearNight");
  }
  if (!isDay && condition === "partly") {
    return t(language, "ui.weather.partlyNight");
  }
  return t(language, `ui.weather.${condition}`);
}

/** "2 nearest monitors · median" -> localized "Median of 2 monitors". */
export function stationLabel(language: string, station: string): string {
  const match = station.match(
    /^(\d+) (?:nearest monitors|official stations) · median$/,
  );
  if (match) {
    return t(language, "ui.share.median", { n: match[1] });
  }
  return station;
}
