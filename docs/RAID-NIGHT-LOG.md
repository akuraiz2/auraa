# Team Raid overnight build log

## Morning report

R0 is in progress. The local art port and admin preview are wired; live raid phases are not started yet.

## 2026-12-16 — R0 art port

- Decision: keep the supplied boss SVGs inline and use CSS arenas, overlays, and state treatments. No new libraries.
- Added four local boss art modules under `src/js/aura/raid/`.
- Added Team Raid to the Shop play menu.
- Added an admin-only Raid Preview tab with Calm, Angry, and Break cards for all four bosses.
- Added R0 rule cards and attack-overlay labels.
- Built `dist/index.html` successfully.
- Screenshots and visual comparison: pending browser harness capture.
- Self-audit: pending full pass.

### R0 verification note

- `npm run check`: passed; 18 scripts parse and CSS files are balanced.
- Browser smoke: local server opened at 1366×768. The unauthenticated screen showed only pre-existing `qr.png` 404 and Google Identity origin errors.
- Fake-harness smoke: **Blocked** before launch because this checkout has no installed `playwright` package (`Cannot find module 'playwright'`). No dependency was installed; no real Firebase or Google login was used.
- Screenshot capture: **Blocked** by the same fake-harness dependency. The live unauthenticated page was not a valid Raid preview and was not saved as a misleading screenshot.
- Self-audit: code/build pass complete; signed-in visual audit pending when the harness dependency is available.

## 2026-12-16 — R1 host and lobby

- Added the player Team Raid lobby with boss picker, difficulty picker, practice label, host action, open-room list, join action, and lobby room screen.
- Added the local RTDB adapter boundary and a 3-second offline fallback. R1 does not issue Aura or write Firestore rewards.
- Added `database.rules.json` as a full local rules file. It is not published.
- Added the admin-configurable R1 defaults to `config/app` defaults: enabled, player minimum, invite expiry, countdown, duration, practice, and allowed difficulties.
- Self-audit: build/style pass complete. Fake-harness execution is blocked by missing `playwright`; signed-in screenshots are pending. Offline handling is covered by the code path, but untested in the harness.

## 2026-12-16 — R2 shared engine and Storm Titan

- Added shared live screen and Storm Titan starter loop: hit batching, typed weak-spot hit, database-derived HP, 500 ms timer refresh, calm/angry/final phase thresholds, and end-state write.
- Added visible rule text and a final-push banner. R2 engine is intentionally reward-free until the payout phase.
- Self-audit: `npm run check` passed. Fake-harness and screenshot checks remain blocked by missing `playwright`; live Firebase is untested and was not touched.

## 2026-12-16 — R3–R5 boss mechanic contracts

- Added boss mechanic contracts for Inferno, Void, and Frost, plus Storm fallback data. These are local tell/state contracts; shared HP remains in the R2 engine.
- Added player-count fallbacks: solo skips targeted attacks, solo Inferno shield checks count the host, solo Kraken skips Eye Contact, and Frost shard merges remain monotonic.
- Added reduced-motion detection for mechanic state.
- Self-audit: `npm run check` passed. Gameplay and visual screenshot audit remain blocked by the missing harness `playwright` dependency; no real Firebase used.

## 2026-12-16 — R6 safety and admin guardrails

- Added bounded Team Raid config helpers, deterministic seeded PRNG, stale-room detection, practice/no-pay gate, minimum-hit gate, loss payout, and payout caps.
- Added daily cap / paid-per-day / minimum-hit / chest defaults to the app config source.
- Added `p42-raid-safety.cjs`; it passes.
- Self-audit: money checks pass for the pure guard functions. Full two-tab payout and reload tests are **Blocked** by missing `playwright`; real Firebase is untested.
