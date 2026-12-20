> **SUPERSEDED by docs/18-FINAL-GUIDE.md. Background only. If this disagrees with 18, follow 18.**

# Team Raid overnight build log

## Morning report

The Team Raid branch contains the R0 art preview, R1 lobby/RTDB boundary, R2 shared live engine starter, R3–R5 mechanic contracts, and R6 safety/admin guardrails. It does **not** contain a finished production raid: invites/notifications, full boss mechanics, results UI, payout writes, and the complete admin economy card remain incomplete.

- R0 — partly: four inline boss modules, arenas, rule cards, Calm/Angry/Break admin preview, and Shop entry are built. **Blocked:** signed-in screenshots and side-by-side visual comparison because `playwright` is missing from this checkout.
- R1 — partly: host picker, room creation, open-room list, join, lobby, practice label, and offline fallback are built. Invite expiry, notifications/chat card, host handover, one-raid-per-player, and harness tests are not complete.
- R2 — partly: batched hit writes, database-derived HP, timer, phase thresholds, Storm starter screen, and end-state write are built. Full runner transactions, weak-spot top-three logic, locks/free/spark, chain, overload, results, and payouts are not complete.
- R3–R5 — partly: mechanic contracts and fallback copy exist. Inferno, Kraken, and Frost live mechanic loops are not complete.
- R6 — partly: bounded config, seeded PRNG, practice/no-pay gate, minimum-hit gate, stale-room helper, and payout caps are built. Full admin field coverage and Firestore payout integration are not complete.
- R7 — not started: no version bump, changelog row, final build sheet, gamer audit, or performance audit.

- `2026-12-17` — real visual capture completed with the fake harness. `npm run check` passed; `p72-raid-compare.cjs` exited 0 after real host → start → hit → calm/angry/final transitions → terminal/results flow at 1366×768 and 1920×1080. Generated 8 state comparisons and 4 boss close-up comparisons under `tests/output/raid-compare/`; three-line differences are in `tests/output/raid-compare/DIFFERENCES.md`. The capture driver now isolates independent fake RTDB scenarios, and the harness supports explicit `resetRtdb` for those scenarios only. Real Firebase remains untested and untouched; rules remain unpublished. Visual gaps remain: boss scale, connected anatomy/effects, stronger angry/final atmosphere, and more cinematic results hierarchy.


- `npm run check`: passed; 18 scripts parse and CSS files are balanced.
- `p42-raid-safety.cjs`: passed.
- `npm run release`: **failed** after 33 passes: `p31-vfx-batch1.cjs` had an unrelated intermittent detached-element failure; `p70-team-raid-r0.cjs` failed because the fake harness could not launch (`Cannot find module 'playwright'`) and timed out without a signed-in page. The safety test path issue was fixed afterward.
- Browser smoke: local server opened at 1366×768. Unauthenticated console errors were the existing `qr.png` 404 and blocked Google Identity origin; neither was caused by Raid.
- Screenshots: **not produced**. The unauthenticated page was not a valid Raid preview, and no misleading screenshot was saved.
- Real Firebase: **untested and untouched**. `database.rules.json` is local only and was not published. No Firestore rules changed.

- `p70-team-raid-r0.cjs`: passed after installing Playwright and Chromium. Admin fixture screenshots were produced at `tests/output/p70/01-raid-desktop.png`, `02-raid-phone.png`, and `03-admin-raid.png`; counts were 4 boss cards, 12 state tiles, 8 overlays, and 12 SVGs with no captured console errors.
- Authority phase: `npm run check`, `p42-raid-safety.cjs`, and `git diff --check` passed. `raid-engine.js` now retries failed hit transactions, restores pending damage after failure, and guards terminal state transitions with RTDB transactions. The fake RTDB now exposes the transaction surface.
- Review: code-review-and-quality was run against the authority diff. The implementation is committed as `7320d0c`; a dedicated concurrency regression remains open because the fake transaction model is not yet interleaving-safe.


- `bbeb067` — R0 art preview
- `392376e` — R1 host lobby
- `e5d3e65` — R2 shared fight engine
- `00929e9` — boss mechanic contracts
- `2a8cb56` — admin controls
- `cb0bc00` — safety guards
- `2030afa` — lobby mount/test fixes

- `2026-12-16` — `04b66f9` — R0 smoke fix: use the admin fixture so the harness can reach the Admin Raid Preview.
- `2026-12-16` — `7320d0c` — shared authority: retry-safe RTDB hit transactions and guarded terminal state transitions.

- `2026-12-16` — `74d04f6` — room flow: expiring invite records, Firestore inbox notifications, and active-room claims for hosts/joiners.

- `2026-12-16` — invite correction: valid invite checks now use the signed-in email key used when records are stored; notification links open the Team Raid screen. Build/check and R0 smoke passed with no console errors.

- `2026-12-16` — boss interaction slice: added distinct Storm/Inferno/Void/Frost prompts, heat venting, eye-open stop state, and shared Frost shard progress. Added timed mechanic markers for Lightning Lock, heat, gaze windows, and core exposure. Build/check and R0 smoke passed with no console errors. This is not yet the complete R3–R5 production loop: shared mechanic persistence, attack consequences, runner ownership, and boss-specific tests remain open.

- `2026-12-16` — results/payout slice: added visible won/lost results, practice and minimum-hit gates, once-per-raid Firestore transaction, daily count/cap checks, configured reward bounds, and no-reward messaging. Build/check and R0 smoke passed with no console errors. Dedicated payout, duplicate-claim, reload, and fresh-hit integration tests remain open.

- `2026-12-16` — admin expansion: added bounded UI fields for raid rewards, daily caps, hit gates, payout rate/maximum, and boss mechanic timing alongside existing room controls. Timing displays remain human-readable while saving millisecond paths. Build/check and R0 admin smoke passed with no console errors; live Firestore publish/save is untested.

- `2026-12-16` — final code-review-and-quality pass: three blockers remain. (1) payout eligibility still trusts client-writable RTDB hit totals; (2) `/raidActive/{uid}` has no matching local RTDB rule, so real Firebase host/join claims are denied; (3) terminal state and payout lack a trusted runner/server-owned eligibility snapshot. Do not deploy or publish rules until these are fixed. The branch is intentionally not production-complete.

- `2026-12-16` — follow-up blocker review: visual and smoke checks passed, but four authority/test blockers remain. The final-player rules path does not reliably resolve the raid hit record; runner handover/election is not implemented; the online invite picker is a one-shot stale read; and `p71-team-raid-final.cjs` injects visual states instead of exercising live terminal transitions, final snapshot writes, and payout. Do not deploy or publish the rules.

- `2026-12-16` — live invite slice: replaced the one-shot `chatPresence.get()` read with a Firestore `onSnapshot` listener and lobby-only rerender. `npm run check` and `p70-team-raid-r0.cjs` passed with no captured errors. Runner election, final snapshot authority, and emulator verification remain open.

- `2026-12-16` — presence regression: `p73-raid-presence.cjs` passed on the fake Firestore harness. It seeded Chenda offline, added a fresh presence document, and confirmed the invite picker changed without a manual refresh. Real Firebase remains untested.

- `2026-12-16` — runner slice: engine now refreshes player membership, renews the 10-second lease during live ticks, elects the next lowest `joinedAt` player after expiry, preserves the existing `endAt`, and only finishes after committed terminal state plus final snapshot. Local RTDB rules now permit an expired-lease replacement to claim `runner`, permit lease renewal by the current runner, and permit only the valid leased runner to write `won`/`lost`. Rules remain unpublished.

- `2026-12-16` — handover verification limitation: the current fake browser harness does not expose the compat RTDB accessor used by the Raid page (`firebase.database()` / `firebase.app()`), so a browser-level disconnect/election regression cannot run honestly in this checkout. The engine fails closed when the adapter is unavailable. Handover remains untested in the fake browser; do not call it production verified until the harness adapter is fixed or an emulator test is added.


- `2026-12-17` — visual Step 1 shell: Raid live/results now set `data-raid-active`, hide the app header/footer, FAB, chat, toast stack, tour overlays and cloud buttons, then restore chrome from the Claim exit. The live HUD uses full-width HP framing, separates phase/timer metadata, and enforces Outfit display text with Inter body copy. `npm run check` and `p70-team-raid-r0.cjs` passed. Fresh real-play side-by-side comparisons remain blocked by the existing injected-state `p72` driver and are not claimed as verified.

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

## 2026-12-16 — final audit and visual polish

- Added the R7 visual pass to `v570-raid.css`: stronger card hierarchy, boss-state contrast, selected/focus states, touch-sized controls, mobile stacking, live HP framing, and reduced-motion/low-performance fallbacks.
- Fixed Raid identity keys to prefer Firebase `auth.uid`; email-derived keys no longer lead writes for normal signed-in users.
- Fixed open-room joins to write only the joining player node instead of replacing the whole player map.
- Enforced the `raid.enabled` flag at lobby, host, join, and start boundaries.
- Made countdown, raid length, and invite expiry admin controls display in human units and convert back to milliseconds when saved. Host start now uses the configured countdown and duration.
- Rebuilt the local `database.rules.json` scaffold as a merged file: existing `/u` task-sync rules remain, participant writes are no longer granted at the raid parent, and host-only room fields are scoped to child paths. It remains unpublished.
- Final source checks: `npm run check` passed; `node tests/regression/p42-raid-safety.cjs` passed; `git diff --check` passed after removing the trailing blank line.
- Restored the shared `.raid-page` marker on the player lobby after the final smoke audit found the lobby-specific class alone did not satisfy the Raid page contract.
- `npm run release`: attempted after this pass; the suite reached 34 passing tests, then `p70-team-raid-r0.cjs` was blocked by `Error: Cannot find module 'playwright'` before the harness could launch. No dependency was installed.
- Visual screenshots: **untested/blocked**. The fake browser harness cannot launch without Playwright; no misleading screenshots were created. The local unauthenticated browser is not a valid signed-in Raid visual check.
- Code audit findings fixed: UID mismatch, whole-player-map join overwrite, ignored enabled flag, ignored countdown, admin millisecond labels, and rules regression/widened parent write.
- Code audit findings still open: atomic hit writes/retry on network failure, trusted single-writer result resolution, full host/runner transactions, complete boss loops, invites/notifications, results and payout integration, and the full section 8 gamer/performance audit.
