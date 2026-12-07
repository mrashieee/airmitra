# Agile delivery

AirMitra is maintained by one person, with AI agents doing most of the typing. This
is a deliberately small Scrum-lite process: **one-week sprints, GitHub Issues as the
backlog, short-lived branches, a PR gate, and release-please for versioning.**

The goal is simple: a feature starts as an issue, gets built on a branch, passes CI,
lands on `master`, and ships as a versioned release without anyone remembering a
long checklist.

## Cadence

| When | Ritual | Output |
|---|---|---|
| Monday | Sprint planning | A milestone, 1–3 issues pulled into it, each with acceptance criteria |
| Daily | Async standup | One comment on the active issue: done / next / blocked |
| Friday | Review + retro | Demo the merged work, note what slowed us down, close the milestone |
| When ready | Release | Merge the release-please PR → tag + GitHub release → deploy |

One-week sprints, not two. A solo maintainer gets more feedback loops and less
stale planning. If a sprint has no shippable slice, the issue was too big.

## Source of truth

- **Backlog:** GitHub Issues. No private TODO list.
- **Sprint:** a GitHub Milestone named `Sprint N — YYYY-MM-DD`.
- **Board:** optional GitHub Project with `Backlog → Ready → In progress → In review → Done`.
  If you do not use the Project, the labels below are the board.
- **Priority:** `priority:P0` (drop everything), `priority:P1` (this sprint),
  `priority:P2` (backlog).
- **Type:** `type:feature`, `type:bug`, `type:chore`, `type:docs`.
- **Size:** `size:S` (< half a day), `size:M` (1–2 days), `size:L` (> 2 days — split it).
- **Blocked:** `status:blocked` plus a comment saying what unblocks it.

## Definition of Ready

An issue can enter a sprint only when it has:

- a user value or a concrete risk it removes
- scope and explicit out-of-scope
- acceptance criteria that can be checked
- a size of S or M (L issues are split first)
- no unresolved dependency on an external decision

## Definition of Done

A change is done when:

- acceptance criteria are met
- `npm run lint`, `npm run typecheck`, and `npm run build` pass
- the relevant manual check is recorded (URL, screenshot, console/network)
- docs change when setup or behaviour changes
- no secrets, `.env`, API keys or personal data are in the diff
- the PR is squash-merged and the issue closes
- a release exists when the change is user-visible

## Flow

```
Issue (Ready) ──► branch ──► commits ──► PR ──► CI green ──► squash merge ──► release PR ──► tag ──► deploy
```

1. Pick one `priority:P1` issue from the sprint milestone.
2. Branch from `master`:
   - `feat/<issue>-short-slug`
   - `fix/<issue>-short-slug`
   - `chore/<issue>-short-slug`
   - `docs/<issue>-short-slug`
3. Keep the branch short-lived — one issue, one PR.
4. Push and open a PR with `Closes #<issue>`.
5. CI must be green. Self-review the diff before merging.
6. Squash merge to `master`.
7. release-please opens or updates a release PR. Merge it when you want to ship.
8. Vercel deploys `master`; the tag and release note record what shipped.

**WIP limit: 2.** One in progress, one in review. A third branch is a warning sign.

## Commits

Conventional Commits, because release-please reads them:

```
feat(brief): add evening give-back rotation
fix(aqi): handle a station with a null pollutant
chore(ci): cache npm downloads
docs(readme): update the desktop release link
```

Use `!` or a `BREAKING CHANGE:` footer for a breaking change. `feat` bumps the
minor version, `fix` bumps the patch, `!` bumps the major.

## Pull requests

- One focused change. If the title needs "and", split it.
- Description states the user-visible change and the verification performed.
- Link the issue with `Closes #N`.
- CI must pass: `.github/workflows/ci.yml`.
- Do not merge with failing checks, unresolved review comments, or secrets.
- Use squash merge; the PR title becomes the commit subject.

## Releases

release-please runs on every push to `master`:

1. It opens/updates a PR titled `chore(master): release X.Y.Z`.
2. The PR updates `package.json` and `CHANGELOG.md`.
3. Merging it creates the `vX.Y.Z` tag and a GitHub release.
4. Vercel deploys the new `master` commit automatically.

Release rules:

- `feat` → minor, `fix` → patch, breaking → major.
- A release should be deployable at any time; do not tag a broken build.
- If a release is bad, revert the merge commit and cut a patch release. Do not
  force-push `master`.
- Hotfix: branch `fix/<issue>-slug` from `master`, PR, merge, release. Same flow,
  shorter scope.

## Weekly checklist

Monday:

- [ ] Close the previous sprint milestone (move unfinished issues to the next one)
- [ ] Pick 1–3 issues, set the new milestone, confirm acceptance criteria
- [ ] Check Dependabot and security alerts

Friday:

- [ ] Demo merged work against acceptance criteria
- [ ] Merge the release-please PR if there is user-visible work
- [ ] Note one process improvement for next week

## Agents

When an agent picks up work:

1. Read the issue and restate acceptance criteria before changing code.
2. Create the branch, implement, and run the project checks.
3. Open a PR; never push directly to `master`.
4. Report what changed, how it was verified, and anything left undone.

`AGENTS.md` carries the short version of these rules for coding agents.
