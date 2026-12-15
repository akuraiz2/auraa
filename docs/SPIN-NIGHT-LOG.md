# Spin night log

## v5.66 update
- Replaced the remaining launch/cruise/crawl piecewise timing with one analytic curve over the full duration: `E(u) = 1 - (1 - u^1.25)^k`. Its velocity rises once during the short launch, then decreases continuously to zero at the landing; wheel and reel share the same motion.
- Motion plan now varies only turns 5–9, total duration 3.4–5.6 seconds, easing k 4.5–7, and the winning landing position. Adjacent plan keys remain non-identical.
- Updated the focused fake-Firebase regression for the new plan format. No Firestore rules changed.

- Reworked Daily Spin wheel and reel stopping on branch `spin-rework`.
- Added phased rAF motion: launch, cruise, staged brake, creep, and settle. Added 5–9 turns, finish-style/curve history, short Minimal/reduced motion, hidden-tab completion, and saved-result recovery.
- Measured the real winning wheel path and reel card after stop. Re-measures on redraw, resize, and font-ready. Reel winner centers under the pointer and stays inside the clipped strip.
- Tested with fake Firebase only. `npm run release`: 27 passed, 0 failed. Focused `p30-spin-rework`: landing markers, reel bounds/center, 1366/1024 screenshots, reload recovery, Minimal mode, and 4× CPU long-task check passed. Headed review passed with screenshots and video at `tests/output/spin-rework-video/`.
- Untested: real Firebase and rules, real sign-in, real phones, slow office PCs, a 300-spin per-tier/style matrix, a 100-random pixel-boundary matrix, a 30-spin no-repeat matrix, interruption abuse matrix, and a full five-spin-per-view recording.
- Risks: the browser still decides the animation path; the transaction result remains authoritative. Legendary/Mythic double tease is now excluded in the production selector. Existing unrelated comet canvas errors were not changed.

## v5.65 update
- Replaced the old piecewise finish planner and all tease/reversal styles with one shared launch, cruise, and continuously decreasing crawl curve for wheel and reel.
- Motion plan varies turns 5–9, cruise 0.6–1.4 s, crawl 2.5–4.5 s, and easing k 4.5–7; the last four plan keys are retained without an identical adjacent combination. All tiers use the same ranges.
- Added paid result accounting: the transaction returns charge, prize value, before/after balance; the result card shows `Spent X, won Y, net Z Aura`, and the visible local balance applies the charge before the prize increment.
- `npm run release`: 27 passed, 0 failed. Headed fake-Firebase review passed with `HEADED=1 SLOWMO=1 VIDEO=1`; output: `tests/output/spin-v565-headed/`.
- Still untested: the requested 60-spin per-frame sampling matrix, 100-random highlight pixels at all zooms, real Firebase/rules, sign-in, phones, and slow office PCs. Five paid spins at a 10,000 price passed; a 30-spin paid matrix remains untested.
- Final headed fake-Firebase run passed the spin checks with `fps: 178`, no long tasks, five wheel and five reel spins, and five paid-accounting spins. Video/screenshots: `tests/output/spin-v565-headed-final/`.
- The headed run reproduced the pre-existing comet canvas error (`arc` received a negative radius around `-0.0217`); it is unrelated to the wheel/reel motion and remains unmodified.
- Read project rules, code map, data model, economy, design system, changelog, and spin brief.
- Created branch `spin-rework`.
- Chosen safe approach: keep the saved transaction result authoritative; use the real wheel path/card as the highlight source after measuring its final box. No Firestore rules changes.
- Reworked wheel and reel motion into phased rAF motion with launch, cruise, staged brake, creep, and settle behavior. Added 5–9 turns, finish-style history, brake-curve history, hidden-tab completion, and 1.2-second Minimal/reduced motion.
- Replaced assumed reward overlays with measured wheel path and reel card markers. Added resize and font-ready remeasurement.
- Added `p30-spin-rework.cjs` for wheel/reel mounting, marker containment, zoom-width screenshots, motion history, and Minimal mode.
- Focused checks passed: `npm run check`, `p22t`, and `p30-spin-rework`.

## Open
- Full release after the latest test timing update.
- 300-spin landing/style matrix, pixel-level highlight test, interruption/reload test, and CPU-throttle test.
- Final 200-spin gamer audit.
