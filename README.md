# AirMitra — Household Air Coach

> **Live:** https://airmitra-app.vercel.app  
> **A household air-quality coach for India** — live AQI, grounded GenAI guidance, 13 languages.  
> **Status:** portfolio project · MIT licensed

AirMitra tells an Indian household what to do about the air today — for their
people, their home, and their routine — and why it matters. It is a data-first
PWA with a grounded GenAI brief, not a chat-only app.

Most AQI apps answer one question: what is the number? AirMitra answers a
different one: what should this household do today, and why?

## Highlights

- **Ground-first AQI with receipts.** The headline is the median of the official
  stations when a city has more than one, with the station range, source,
  distance and freshness.
- **Home vs current.** Home is saved in Settings; current is set from the header
  or GPS and never overwrites home.
- **Grounded GenAI.** A Gemini brief and Ask answers built on the live reading
  and household profile, with a deterministic rule fallback.
- **13 Indian languages.** The interface, brief and answers follow the choice.
- **A card for the family group.** Best hours, three actions, the impact and one
  daily give-back idea, ready for WhatsApp or Instagram.
- **Public city pages, PWA, dark mode.** No accounts, no analytics, no PII.

**Stack:** Next.js 16 · TypeScript · Tailwind CSS · Google Gemini ·
CPCB/OpenAQ · Open-Meteo CAMS · Vercel

## Screenshots

<p align="center">
  <img src="docs/screenshots/home.jpg" alt="AirMitra Today screen with live AQI, weather, station median and the household brief" width="760" />
</p>

<p align="center"><em>Today: the median of the official stations, with source, distance, freshness and a brief for the household.</em></p>

## Demo video

[Play the 1:29 product film](https://mrashieee.github.io/airmitra/) ·
[MP4](https://mrashieee.github.io/airmitra/video/AirMitra_Demo_720p.mp4) ·
[thumbnail](docs/video/Thumbnail_1280x720.jpg)

[![AirMitra demo](docs/video/Thumbnail_1280x720.jpg)](https://mrashieee.github.io/airmitra/)

## Get the app

- **Android:** [signed APK 1.0.1](https://github.com/mrashieee/airmitra/releases/tag/v1.0.1) — security signing-key rotation; uninstall any 1.0.0 installation before installing.
- **iOS:** Add to Home Screen from Safari
- **Desktop:** [Linux AppImage and Windows .exe](https://github.com/mrashieee/airmitra/releases/tag/v1.0.0) (Electron shell; source in `packaging/desktop`)
- **Packaging notes:** [PACKAGING.md](PACKAGING.md)
- **Security policy:** [SECURITY.md](SECURITY.md)
- **Changelog:** [CHANGELOG.md](CHANGELOG.md)

## What it does

- **Live AQI** from CPCB ground stations, then OpenAQ monitors, then CAMS model
  data. Cities with 2+ official monitors use the **median of the station AQI
  values** and show the station range.
- **Home and current location are separate.** Home is saved in the profile and
  edited in Settings; current is set from the header, the state/city search, or
  the GPS button. Switching current never overwrites home, and a badge always
  says which one is on screen. When other cities are within 60 km, a compact
  "Not here? Nearby" row lets you correct Current to one of the three closest
  places (with distance) without touching Home. Up to three other places can
  be saved locally ("Save {city}"); saved chips switch Current and can be
  removed, stored only in this browser (`airmitra.saved-places.v1`).
- **Last-known fallback** — each successful reading is saved locally per
  place; if the live request fails, Today shows it with a
  "Last saved · … · not live" banner and a Retry button (never sent to the
  model as live data). Share previews carry `airmitra-app.vercel.app`.
- **Where the data comes from** is always visible: station name, distance,
  freshness, a `ground monitor` / `model estimate` label, a plain-language
  reading basis (median of N official stations, nearest live monitor, or CAMS
  model estimate) with the reading time in IST and a link to CPCB NAQI, plus
  the CPCB category range and its official descriptor. A confidence label says
  whether the number is corroborated by several stations, a single monitor or
  a model estimate, and a completeness row marks PM2.5, PM10, NO₂ and O₃ as
  reported or not reported. A reading without PM2.5/PM10 never shows good-band
  "open up" advice. The station range pill on Today opens the stations behind
  the median (name, AQI, distance, age, monitor type) with a "not your exact
  address" note; city pages list the same stations in full. With 3+ stations,
  the sheet and city list also show per-category counts ("Reporting now: 3
  Poor · 1 Moderate"); thinner data falls back to the range alone. When the station
  range is wide (≥50 AQI or spanning two CPCB bands), Today and city pages say
  so explicitly: "Stations disagree: min–max across N monitors. The median is
  shown; this reflects local variation. A conservative sanity check flags
  physically impossible readings (zero/negative PM or AQI) and consensus
  outliers (>=150 AQI from the median of 3+ agreeing stations), holds only those
  out of the median, and always shows them with raw value and reason. A
  station whose timestamp is unchanged across 3 consecutive saved readings is
  additionally labelled stuck on Today (client-side; the median is unchanged)..
- **Planning (model, clearly separate)** — Today adds a deterministic
  ventilation cue ("Windows: open now" / "Windows: keep closed" with reason and
  "based on outdoor data — no indoor sensor") and a next-24-hour CAMS forecast
  strip (CAMS ~45 km model, hourly-interpolated, best 3-hour daytime window,
  never mixed into or used for the measured headline AQI).
- **City pages** at `/aqi/<state>/<city>` with canonical metadata and a sitemap.
- **Why numbers differ** — the final onboarding step explains CPCB NAQI vs the US scale, the station median with range, and source/freshness labels, so first-run readings that differ from other apps make sense.
- **Language first** — 13 Indian languages (English, Hindi, Malayalam, Tamil,
  Telugu, Kannada, Marathi, Bengali, Gujarati, Punjabi, Odia, Urdu, Assamese).
  Hindi and Malayalam are hand-checked; the other packs are machine-assisted.
  Each pack's status (source / reviewed by a person / machine-assisted) is
  shown in the onboarding language cards, the Settings picker and the footer,
  with a "Suggest a correction" link to a prefilled GitHub issue. The
  interface, the brief and the answers follow the choice.
- **Household profile** — you, family, conditions, home inventory, routine.
  Starts with **You**; no invented family members. The last setup step is
  **Accessibility**: text size and light / dark / system theme.
- **Grounded GenAI brief and ask** (`gemini-3.1-flash-lite` → lite fallback →
  deterministic templates). The model writes; the data layer decides.
- **Time-aware guidance** — the GenAI brief refreshes hourly, “Do now” and
  “If you must go out” change by morning / afternoon / evening / night, and the
  give-back idea rotates daily. The server caches each hour's brief.
- **Last 24 hours (hourly)** — the history card also draws the last 24 IST clock hours from the same hourly snapshots (hollow slots for missing hours), and share cards name the week's best and worst saved hour alongside best/worst day.
- **Your 7-day watch** — Today keeps one local snapshot per hour per place in
  `localStorage` (max 7 days / 168 entries), draws 7 IST-day bars with hollow
  slots for days without a saved reading, shows source in each bar's title
  (ground / approximate / model), and offers Clear local history. Nothing is
  sent to the server.
- **Pollutant sheet** — tapping a pollutant chip on Today opens a deterministic
  dialog with the full pollutant name, measured/modelled concentration,
  CPCB NAQI sub-index band, official CPCB category descriptor, the 24-hour
  breakpoint caveat and a CPCB link. No AI, no extra network call.
- **GRAP check (Delhi)** — Delhi readings link out to CAQM (“Check today's GRAP stage at CAQM”) rather than stating a stage AirMitra cannot verify: the CAQM site has no structured stage feed, so the link is the honest path.
- **Listen (on-device)** — Today's brief or guidelines card has an opt-in
  Listen/Stop button using the browser's own `speechSynthesis` voice for the
  selected language; no autoplay, no upload, text stays visible, pauses when
  the tab is hidden, and shows a plain message when no voice is installed.
- **Share week line** — share cards add a line from on-device history: “7-day watch: best … · worst …” plus “This week avg … vs last week …” when last-week data exists (history is retained 14 days locally; the strip shows 7).
- **Status / story cards** — high-quality story image with time windows,
  actions, the impact payoff and one give-back idea (plant a native tree,
  compost, or leave the car), shareable to WhatsApp, X, Telegram, Facebook,
  LinkedIn, or Instagram (download + caption).
- **Inline settings** — every field editable without the setup wizard.
  Settings also carries a dated index-vs-standard note (CPCB NAQI vs India's
  24-hour PM2.5 NAAQS vs WHO 2021) and a "Stays on your device" panel
  grounding the no-account, local-profile and GPS behaviour.
- **Weather-aware hero** with day/night sun, moon, stars, clouds, rain and fog,
  plus the current condition, temperature and wind speed.
- **PWA** — installable, responsive, reduced-motion aware, true-black dark mode.
  The manifest declares narrow screenshots for the install prompt and app
  shortcuts to Today (`/?tab=today`), Ask (`/?tab=ask`) and Settings
  (`/?tab=settings`).

## Home vs current

| | Home | Current |
|---|---|---|
| Where it lives | `profile.location`, saved on the device | Transient app state, reset to home on reload |
| How it changes | Settings → **Home location**, or onboarding | Header search, state change, or the GPS button |
| What it drives | Household advice, the Home button, the saved base | The reading on screen right now |
| Badge | `Home` | `Current` |

The GPS button uses `navigator.geolocation`, reverse-geocodes to the nearest
known Indian city through `/api/reverse`, and falls back to the nearest city in
the index. Permission and accuracy errors are shown inline. Current location is
never written back to the saved home.

## Data chain

```
CPCB (data.gov.in) ─┐
OpenAQ (nearest) ───┼─> median of official stations (<=15 km, 2+)
nearby monitors ────┤   (<=60 km, median of up to 3, labelled approximate)
CAMS (Open-Meteo) ──┘   only when no live monitor is within 60 km
                        and the model timestamp is <= 3 hours old
```

- AQI uses **CPCB NAQI**, not US AQI. The US equivalent is shown for comparison.
- When a city has 2+ official monitors, the headline is the **rounded median of
  their AQI values**; the pollutant chips remain median concentrations. The
  station range is shown next to the headline.
- Stale OpenAQ sensor rows are discarded (freshness window relative to the
  station's newest reading).
- If no monitor is within 30 km, the app uses the **median of up to three live
  monitors within 60 km** as an approximate reading, with the distance range
  shown. With one fresh monitor, that monitor is used and labelled. CAMS is used
  only when no live monitor exists within 60 km, and only when its own timestamp
  is within 3 hours.

## Architecture

```
app/
  page.tsx                     app shell entry
  aqi/[state]/[city]/page.tsx  public city pages
  api/{aqi,search,geocode,reverse,ask,brief,health}/
components/
  app-shell, home-view, panels, settings-panel, profile-editor,
  location-bar, location-picker, onboarding, share-cards, weather-scene, aqi-number
lib/
  air/            providers (CPCB, OpenAQ, CAMS, nearby), resolve, cache, NAQI, aggregate
  ai/             context, prompts, client, templates, cache keys
  city-index.ts   curated + GeoNames city index with monitor tags
  profile*.ts     types, defaults, migrations, server allow-list
  api-guard.ts    body limits, validation, rate limiting
  story-image.ts  canvas story renderer
data/
  states.json, cities.json, city-index.json
scripts/
  build-city-index.mjs         regenerate the city/monitor index
```

## Security & privacy

- **No accounts, no PII, no analytics.** The profile and saved settings stay in
  `localStorage`. AI routes receive a sanitised profile to generate advice but
  do not persist it.
- **Geolocation is opt-in.** The GPS button only runs after the browser grants
  permission; the coordinates are used for the current reading, not saved as
  home and not sent to AI routes.
- **Secrets are server-side only** (`.env`, gitignored). No secret is exposed to
  the browser.
- **Allow-listed inputs** on AI routes: profile fields are sanitised and capped
  server-side before they enter the prompt; question text is length- and
  control-character-limited.
- **Rate limits** on AI and data routes, shared across serverless instances
  through Upstash Redis, with an in-memory fallback for local development.
- **Cost controls:** `/api/brief` always reads its cache (no public force
  bypass), and Gemini calls have a daily ceiling
  (`GEMINI_DAILY_CALL_BUDGET`).
- **CSP and security headers** in production: `default-src 'self'`,
  `frame-ancestors 'none'`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`,
  HSTS, no `X-Powered-By`.
- **Prompt-injection guardrail:** context and questions are treated as data, not
  instructions.
- **No diagnosis or prescriptions.** If symptoms look urgent, the UI says to see
  a doctor.

## Run locally

```bash
npm install
cp .env.example .env   # add keys (see below)
npm run dev
```

Open http://localhost:3000.

```bash
npm run typecheck   # tsc --noEmit
npm run lint
npm run build
npm run index:cities   # rebuild data/city-index.json
```

### Browser smoke test

Playwright drives a production build through Today, the Settings language switch and one Ask round-trip.

```bash
npx playwright install chromium   # once per machine
npm run build
npm run test:smoke                # Today, language switch, Ask
npm run test:a11y                 # axe audit on Today + keyboard-only setup
```

Set `BASE_URL=https://airmitra-app.vercel.app npm run test:smoke` to run the same checks against a deployed URL. On failure, screenshots, traces and the attached console log stay in `test-results/`; CI uploads them as the `playwright-artifacts` artifact.

## Environment

| Variable | Purpose |
|---|---|
| `GEMINI_API_KEY` | Gemini, server-side only |
| `GEMINI_MODEL` | Primary model (default `gemini-3.1-flash-lite`) |
| `GEMINI_MODEL_FALLBACK` | Fallback lite model |
| `DATA_GOV_API_KEY` | CPCB real-time AQI (data.gov.in) |
| `OPENAQ_API_KEY` | OpenAQ ground fallback |
| `OPEN_METEO_*` | CAMS + weather endpoints (no key) |
| `AQI_CACHE_TTL_SECONDS` | Air cache TTL (default 900) |
| `LLM_CACHE_TTL_SECONDS` | AI response cache TTL |
| `UPSTASH_REDIS_REST_URL` | Upstash Redis URL for shared rate limits (Vercel KV `KV_REST_API_URL` also works) |
| `UPSTASH_REDIS_REST_TOKEN` | Upstash Redis token (Vercel KV `KV_REST_API_TOKEN` also works) |
| `GEMINI_DAILY_CALL_BUDGET` | Hard daily Gemini call ceiling (default 1000) |

## Known limitations

- `data.gov.in` is unreachable from Vercel's network, so production uses
  OpenAQ → CAMS. CPCB remains first when reachable.
- Some towns have no continuous monitor; they show CAMS model data and nearby
  monitor context.
- The median path needs 2+ fresh stations. With one fresh station the app uses
  that station; with none it falls back to CAMS and says so.
- Manual NAMP samples are not used live (they can be months old).
- The 13 language packs are machine-translated and then hand-checked for the
  most visible Hindi and Malayalam strings. Gemini-generated advice follows the
  chosen language; if Gemini is unavailable, the localized rule templates are
  used.
- iOS native shipping needs macOS/Xcode and an Apple Developer account; the
  practical install today is Add to Home Screen.

## License

Code is MIT licensed. See `LICENSE`. Data files keep their upstream licenses:
GeoNames (CC BY 4.0), OpenAQ, CPCB/data.gov.in, Open-Meteo/CAMS, and
OpenStreetMap/Photon. Attribution is in the README and on each city page.

## AI disclaimer

AirMitra uses Gemini to draft the daily brief and answer questions. The output
is generated text, not a verified fact, and it can be incomplete or wrong even
when the AQI is correct. It is grounded in the supplied reading and profile,
but it is not independently checked.

AirMitra is **not** a medical service. It does not diagnose, prescribe, or
replace a doctor. For breathlessness at rest, chest tightness, or any emergency,
seek medical help immediately.

Air quality data can be delayed, sparse, or wrong. Model estimates and nearby
monitor context are labelled. Do not use AirMitra for regulatory, legal, or
safety-critical decisions.

## Data credits

CPCB / data.gov.in, OpenAQ, Open-Meteo (CAMS), GeoNames (CC BY 4.0), and
OpenStreetMap/Photon for geocoding.
