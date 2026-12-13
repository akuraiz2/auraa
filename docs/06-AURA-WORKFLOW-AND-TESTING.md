# Aura workflow and testing (v5.40 source layout)

## Setup
- Get the repo (GitHub) or the `aura/` folder. Node 20+. Playwright + Chromium for tests (`require('playwright')`; in cloud sessions they are pre-installed, run with `NODE_PATH=$(npm root -g)`, which `tests/run.mjs` does for you).
- No npm packages are needed for build, preview or checks.

## Edit loop
1. Find the file: `src/index.html` is the table of contents; `docs/02-AURA-CODE-MAP.md` says what each file holds. `grep -rn "anchor" src/` finds the exact spot.
2. Edit the file in `src/` (small, exact edits). Never edit `dist/`.
3. `npm run dev` for a live preview, or `npm run check` for a quick parse check.
4. Add or update a test in `tests/regression/` (copy a similar one). Run one with `node tests/run.mjs p25t`.
5. Release: `node tools/bump.mjs 5.41`, update `docs/07-AURA-CHANGELOG.md`, then `npm run release` (build + check + all tests).

Rules:
- New module: new file + one `@@include` line in the right place. Export one global (`window.AuraXxx`).
- New CSS: a file in `src/styles/releases/`, included in the release `<style>` block. Grep class names first (`.hc` and `aura-fx` clashed before).
- Files under `js/app`, `js/feed`, `js/chat`, `js/aura` are pieces of ONE script (shared scope). Keep their order.
- Keep every CSS file brace-balanced (`npm run check` tells you).

## Testing (fake Firebase)
- `tests/harness/harness.cjs` serves `dist/`, swaps Firebase for an in-memory fake, signs in `H.ME`, returns `{page, errors}`.
- A test prints what it checked and ends with `ERR [...]` (page errors) and `process.exit(0)`. The runner fails a test on a non-empty `ERR`, a `FAIL` line or a crash.
- Fake helpers in the page: `window.__fake.setDoc(path, data)`, `getDoc(path)`, `docs(col)`.
- Remove overlays first: `.tour-ov, .qg`. Unhide tabs (`#tab-shop`, `#tab-admin`). Admin: `ADMIN_EMAILS.push(state.user.email)`.
- Force a spin tier: `Math.random = () => 0.9993` (Mythic) or `0.995` (Legendary) for the click only.
- p26 needs the NSFWJS files: `npm pack nsfwjs@4.2.1`, unpack, copy `package/dist/browser` and `package/dist/models` into `tests/fixtures/nsfwjs/` (not in git, about 6 MB).
- Screenshots go to `tests/output/` (not in git). For Reaksa: 1366x768.

## What the fake cannot test
Real Firestore rules (no emulator), Google Drive sync, real sign-in, low-end PC speed, phones. Say "untested" for these.

## Release checklist
- [ ] `npm run release` all green.
- [ ] Version bumped (`tools/bump.mjs`).
- [ ] Full `firestore.rules` if any write path changed.
- [ ] `docs/07` changelog (+ `02`, `03`, `04`, `08` when they change).
- [ ] Deploy `dist/` (rules first). Short report: changed / tested how / untested / risks.
