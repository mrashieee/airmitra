# Contributing to AirMitra

AirMitra is a single-maintainer project. Small, focused contributions are welcome.

## Setup

Requires Node.js 22+.

```bash
npm install
npm run dev        # http://localhost:3000
```

Add local keys to `.env.local` using `.env.example` as the template. Never commit
`.env`, `.env.local`, API keys, or personal data.

## Checks

Run before every PR:

```bash
npm run lint
npm run typecheck
npm run build
```

There is no separate test suite yet; record the manual check (URL, screenshot, or
browser console) in the PR when you change a screen or an API route.

## Delivery flow

This repository follows [AGILE.md](./AGILE.md). The short version:

1. Every change starts as an issue (`feature`, `bug`, `chore`, or `docs`).
2. Branch from `master` as `feat/<issue>-slug`, `fix/<issue>-slug`, etc.
3. Use Conventional Commits (`feat:`, `fix:`, `chore:`, `docs:`).
4. Open a PR with `Closes #<issue>`; CI must pass.
5. Squash merge. release-please handles the version and changelog.
6. Vercel deploys `master`.

Do not push directly to `master`, and do not include build output (`.next/`,
`node_modules/`) or secrets.

## Ground rules

- Data first: the deterministic AQI layer decides; the model writes.
- Never invent a station, reading, or family member.
- Keep the app usable with no account, no analytics, and no PII.
- Preserve the offline/PWA path and the 13-language behaviour.
- Accessibility is a requirement, not a follow-up.
