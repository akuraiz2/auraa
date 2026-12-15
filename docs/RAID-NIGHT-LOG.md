# Team Raid overnight build log

## Morning report

The Team Raid branch contains the R0 art preview, R1 lobby/RTDB boundary, R2 shared live engine starter, R3–R5 mechanic contracts, and R6 safety/admin guardrails. It does **not** contain a finished production raid: invites/notifications, full boss mechanics, results UI, payout writes, and the complete admin economy card remain incomplete.

- R0 — partly: four inline boss modules, arenas, rule cards, Calm/Angry/Break admin preview, and Shop entry are built. **Blocked:** signed-in screenshots and side-by-side visual comparison because `playwright` is missing from this checkout.
- R1 — partly: host picker, room creation, open-room list, join, lobby, practice label, and offline fallback are built. Invite expiry, notifications/chat card, host handover, one-raid-per-player, and harness tests are not complete.
- R2 — partly: batched hit writes, database-derived HP, timer, phase thresholds, Storm starter screen, and end-state write are built. Full runner transactions, weak-spot top-three logic, locks/free/spark, chain, overload, results, and payouts are not complete.
- R3–R5 — partly: mechanic contracts and fallback copy exist. Inferno, Kraken, and Frost live mechanic loops are not complete.
- R6 — partly: bounded config, seeded PRNG, practice/no-pay gate, minimum-hit gate, stale-room helper, and payout caps are built. Full admin field coverage and Firestore payout integration are not complete.
- R7 — not started: no version bump, changelog row, final build sheet, gamer audit, or performance audit.

## Verification

- `npm run check`: passed; 18 scripts parse and CSS files are balanced.
- `p42-raid-safety.cjs`: passed.
- `npm run release`: **failed** after 33 passes: `p31-vfx-batch1.cjs` had an unrelated intermittent detached-element failure; `p70-team-raid-r0.cjs` failed because the fake harness could not launch (`Cannot find module 'playwright'`) and timed out without a signed-in page. The safety test path issue was fixed afterward.
- Browser smoke: local server opened at 1366×768. Unauthenticated console errors were the existing `qr.png` 404 and blocked Google Identity origin; neither was caused by Raid.
- Screenshots: **not produced**. The unauthenticated page was not a valid Raid preview, and no misleading screenshot was saved.
- Real Firebase: **untested and untouched**. `database.rules.json` is local only and was not published. No Firestore rules changed.

## Commits

- `bbeb067` — R0 art preview
- `392376e` — R1 host lobby
- `e5d3e65` — R2 shared fight engine
- `00929e9` — boss mechanic contracts
- `2a8cb56` — admin controls
- `cb0bc00` — safety guards
- `2030afa` — lobby mount/test fixes

## 2026-12-16 — R0 art port

- Decision: keep the supplied boss SVGs inline and use CSS arenas, overlays, and state treatments. No new libraries.
- Added four local boss art modules under `src/js/aura/raid/`.
- Added Team Raid to the Shop play menu.
- Added an admin-only Raid Preview tab with Calm, Angry, and Break cards for all four bosses.
- Added R0 rule cards and attack-overlay labels.

## 2026-12-16 — R1 host and lobby

- Added the player Team Raid lobby with boss picker, difficulty picker, practice label, host action, open-room list, join action, and lobby room screen.
- Added the local RTDB adapter boundary and a 3-second offline fallback. R1 does not issue Aura or write Firestore rewards.
- Added `database.rules.json` as a full local rules file. It is not published.

## 2026-12-16 — R2 shared engine and Storm Titan

- Added shared live screen and Storm Titan starter loop: hit batching, typed weak-spot hit, database-derived HP, 500 ms timer refresh, calm/angry/final phase thresholds, and end-state write.
- Added visible rule text and a final-push banner. R2 engine is intentionally reward-free until the payout phase.

## 2026-12-16 — R3–R5 boss mechanic contracts

- Added boss mechanic contracts for Inferno, Void, and Frost, plus Storm fallback data.
- Added player-count fallbacks and reduced-motion detection for mechanic state.

## 2026-12-16 — R6 safety and admin guardrails

- Added bounded Team Raid config helpers, deterministic seeded PRNG, stale-room detection, practice/no-pay gate, minimum-hit gate, loss payout, and payout caps.
- Added daily cap / paid-per-day / minimum-hit / chest defaults to the app config source.
- Added `p42-raid-safety.cjs`; it passes.
