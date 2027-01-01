<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Delivery workflow

Read `AGILE.md` before starting work. The short version:

- Work from a GitHub issue. Restate its acceptance criteria before changing code.
- Branch from `master`: `feat/<issue>-slug`, `fix/<issue>-slug`, `chore/<issue>-slug`.
- Use Conventional Commits (`feat:`, `fix:`, `chore:`, `docs:`).
- Run `npm run lint`, `npm run typecheck`, and `npm run build` before opening a PR.
- Open a PR with `Closes #<issue>`; never push directly to `master`.
- Record the manual verification in the PR (URL, screenshot, or console output).
- Do not commit `.env`, secrets, `.next/`, or `node_modules/`.


## Agent roster

`.opencode/agents/` defines the project team: `lead` (default), `researcher`, `recruiter`, `developer`, `designer`, `reviewer`, and `devops`. Commands: `/research`, `/design`, `/review`, `/recruit`. Research reports go to `research/` and are gitignored.

## Latest local build and test version

Standing user preference, and this is the highest-priority project for it:

- After any change, build the latest local version and make it available for the user to test without extra setup: run `npm run lint`, `npm run typecheck`, and `npm run build`, then keep the latest production build served locally with `npm run start` (normally `http://localhost:3000`).
- Always verify the startup/first-run path from a clean browser profile or cleared `localStorage` (onboarding, home/current location, language, PWA manifest/service worker) before reporting.
- If a change touches packaging (Android/desktop/iOS), also rebuild the relevant local artifact per `PACKAGING.md`. Never read or modify `.env`/`.env.local` secrets.
- Report the local URL/port and what was verified. Do not commit, merge, push, tag, or deploy to Vercel without explicit user approval; local build/install and a test version are expected, remote deployment is not.

