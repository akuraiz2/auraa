# Next upgrade brief: Daily Spin rework + visual/animation polish

Written 15 Dec 2026 for the next chat (after v5.61). Read with `13-NEW-CHAT-START.md`, `01`, `02`, `03`, `04`, `05`, `07`.
Reaksa's words: "this app shouldn't be too limited to play", "they keep saying scam scam scam", "edgy when about to stop", "never the same pattern", "prioritize performance always".

Do it in 3 parts, each released and tested before the next: **A. Economy + trust (+ rules)**, **B. Spinner animation**, **C. App-wide visual polish**. Stop after each part with a short report.

---

## 0. Facts in the code today (checked 15 Dec)
- Spin code: `src/js/aura/04-daily-spin.js` (155 lines). Roll = `wRoll`, transaction = `wSpinNow`, wheel anim = `wAnimate` (CSS transition on `.wh-disc`, 5.2 s fallback), reel anim = `reelGo`.
- Defaults: `src/js/platform/app-config.js` `eco`: maxFree 4, perTasks 15, paid [25000, 40000, 60000], pityL 60, pityM 300.
- Control Center limits: "Free spins a day (max)" input is clamped **1 to 10** (`control-center.js` line ~31).
- Rules `spinDocOk()` (`firestore.rules` ~175): `used <= eco.maxFree`, **`paid <= 3`**, `hist.size() <= 12`, `total == old + 1`.
- Free spins come from tasks: 1 after the first task, +1 per `perTasks` tasks, up to `maxFree`.
- Items already owned are never rolled (`wPool` skips owned). When the pool is empty the prize becomes points. So "duplicates" today silently become points, with no message. That silence is part of the "scam" feeling.
- The roll runs in the browser inside a Firestore transaction. Honest limit: someone who edits the page could cheat the roll. Rules only check counters.

## 1. Decisions (defaults chosen; Reaksa can change)
| # | Question | Default |
|---|---|---|
| D1 | "Spinning time 50 per day" | Means **max free spins a day = 50**. Raise the Control Center clamp to 1-50. Keep `perTasks` as Reaksa sets it (at 15 tasks per spin, 50 needs 735 tasks: tell Reaksa to lower `perTasks`, e.g. 2, if he wants 50 to be reachable). Check `config/app` in Firestore for what he actually saved. |
| D2 | "Aura spending unlimited by using other button" | After the 3 tiered paid spins, a second button **"Spin with Aura"** stays available all day at a flat price `eco.paidMore` (default 60,000, admin-editable). No daily cap. Rules: `paid` no longer capped at 3 (cap at a safe 500 to stop runaway writes). |
| D3 | "Separate legendary item" | Add **3 spin-only Legendary items** (like the Mythic cursors, never in the shop). Default theme: Legendary **profile ring effects** (animated): `l_halo` Golden Halo, `l_storm` Storm Crown, `l_prism` Prism Orbit. Legendary roll: 50% one of these (if not owned), else today's prize. |
| D4 | "Same item converts back to aura" | Every item prize already owned (or pool empty) shows **"Duplicate → converted to X Aura"** with its own animation. Value table below. |
| D5 | Batch spins | Add "Spin x10" for the Aura button only (one transaction per spin, results shown as a 10-card grid). Optional, part B. |

### Duplicate conversion values (put in `eco.dupe`, admin-editable)
| Tier | Converts to |
|---|---|
| Uncommon item | 25,000 |
| Epic item | 150,000 |
| Legendary item / spin-only legendary | 500,000 |
| Mythic cursor | 1,000,000 |

## 2. Part A: economy and trust ("scam" proofing)
Goal: every spin is explainable after the fact, nothing is ever lost, and players can see the odds.

### A1. Show the truth on screen
- **Odds button** (i) on the spin panel: exact % per tier from `eco.odds`, what each tier can give, dupe values. Always read from the live config, never hard-coded text.
- **Pity meter**: "Legendary guaranteed within N spins", "Mythic within M". A thin bar that fills; glows at the last 10.
- **History** panel: last 30 spins (time, free or cost, tier, prize, "duplicate → X" if so). Raise `hist` limit to 30 in code and rules.
- **Today counter**: free used / free earned, paid spins today, Aura spent on spins today.
- The wheel's segments should match the odds closely enough to not look like a lie: keep 12 segments but show a small "Odds" label; never draw a tier on the wheel that cannot be won.

### A2. Never lose anything
- Charge and prize in the **same transaction** (already true). Keep it.
- Save the result before the animation starts (already true). If the tab closes or the connection drops mid-animation, on next open show **"Your last spin: X"** (read `hist[0]`, compare with a `seen` marker in localStorage).
- If the item cannot be added (unknown id, removed item): convert to its dupe value, never zero.
- Double-click, Enter spam, two tabs: a lock flag + the transaction. Second click while spinning does nothing (button disabled with a visible state).
- Not enough Aura: the button says how much is missing, before the click.
- Insufficient-balance race between two PCs: the transaction re-checks; show "Balance changed, nothing was charged".
- Network error: toast says **"Nothing was charged"** when the transaction failed (it is atomic, so that is true).

### A3. Admin side (to answer "scam" claims)
- Optional `spinLog/{autoId}` doc per spin: `{ by, at, tier, prize, cost, dupe, pL, pM }` (create-only by the spinner, read by admin). Admin > Activity gets a "Spins" filter per person.
- Control Center: new fields `paidMore`, `dupe` values, `maxFree` up to 50, the 3 spin-only legendary on/off.
- Economy tab "Aura per day" estimate must include unlimited spins (show cost per spin vs average payout, so Reaksa sees the house edge).

### A4. Expected value check (do the maths, show it in the report)
Average payout of one spin with the current odds (points only, items at their dupe values) versus the price of "Spin with Aura". With the current table a spin pays roughly 30K-40K on average: at 60,000 the unlimited button **loses Aura on average**, which is intended (it is a sink), but say it plainly in the report and to Reaksa. Do not change odds without asking.

### A5. Rules (ONE full `firestore.rules`)
- `spinDocOk`: `paid <= 500`; `hist.size() <= 30`; allow new keys only if added (`seen` is local, not in the doc).
- New legendary item ids (`l_halo`, `l_storm`, `l_prism`) may be added to `auraOwned` only together with `spins.total + 1`, like the Mythic cursor rule (see the comment at the top of the rules, line ~24).
- Dupe Aura: one spin may add at most 1,000,000 Aura (already under the 5M write cap).
- `spinLog` block (create-only, admin read).
- Reaksa publishes the rules **before** deploying `dist/`.

## 3. Part B: the spinner (visual + motion)
### B1. Principles
- The result is decided first (transaction), then the animation **must** end on that result. Every ending style must finish inside the target segment with at least 3 degrees of margin.
- Performance first: animate only `transform` and `opacity`. One `requestAnimationFrame` loop while spinning, nothing when idle. No layout reads inside the loop (measure once before). No animated `box-shadow`, `filter`, `backdrop-filter`: use pre-drawn glow layers and fade their opacity. `will-change: transform` only during the spin.
- Respect the app's graphics modes (Auto, Full, Office PC, Minimal) and `prefers-reduced-motion`: Minimal and reduced motion = 1.2 s spin, no shake, no particles. Office PC = no particles, simpler glow.
- Pause when the tab is hidden; on return jump to the end state (result is already saved).

### B2. Replace the CSS transition with a JS motion engine
A small engine in the spin module (no library):
- Angle over time = a phase list: **launch** (fast ramp-up, 0.25 s), **cruise** (constant fast spin, random 0.8-1.6 s), **brake** (deceleration), **ending** (one of the styles below).
- Random per spin: total turns (5-9), cruise length, brake curve (pick from 6 easing functions), and the ending style.
- **No repeats:** keep the last 4 ending styles and the last 4 brake curves in localStorage; never pick one of those. Also vary the landing spot inside the segment (left edge, centre, right edge).
- The pointer (flapper) is driven from the angle: each time a segment line passes, the flapper kicks (rotate -18 deg, spring back). Kick strength follows speed. Optional tick sound, very quiet, off by default, throttled to 1 per 40 ms.

### B3. Ending styles ("edgy when about to stop")
| Style | What the player sees |
|---|---|
| Crawl over the edge | Slows to a crawl on the segment before, hangs on the line for 0.3 s, then tips over into the result |
| Bounce back | Passes the result by half a segment, stops, rolls back into it |
| False stop | Seems to stop one segment early, holds 0.4 s, then creeps forward one more |
| Hard brake | Fast until the last second, then a sharp stop with a small wobble on the pin |
| Double tease | Slows near a Legendary or Mythic segment, then speeds up slightly and lands elsewhere (only when the result is not that tier) |
| Pin fight | The flapper catches on a segment line, the wheel shivers 3 times, then pops through |
| Slow-mo reveal | For Epic+ only: the last 0.6 s plays in slow motion with a zoom of 1.04 and a vignette |
| Clean glide | Plain smooth stop (kept as the calm option, needed so the others feel special) |
Rules: endings must never fake the result. The tease is motion only; the odds panel stays the truth.

### B4. Reel view
Same engine on the strip (translateX). Endings: crawl, bounce back, false stop, hard brake. Fill cards only with prizes that exist and can be won.

### B5. Result reveal per tier
- Common: small pop and number count-up.
- Uncommon: pop + 12 particles.
- Rare: pop + ring wave + 22 particles.
- Epic: screen-edge glow pulse, card flip.
- Legendary: gold beams behind the card, short shake (2 px, off in Minimal), team broadcast (exists).
- Mythic: dark flash, glitch frames (2-3, opacity only), then the cursor demo (exists).
- **Duplicate**: the item card shows, a stamp "DUPLICATE" slams on, the card breaks into coins that fly into the Aura counter, counter counts up. This must look like a win, not a loss.
- **Spin-only legendary**: unique reveal with a "SPIN EXCLUSIVE" ribbon.
- Count-up of the balance uses one rAF loop, max 0.8 s.

### B6. More ideas (pick with Reaksa; mark each done/skipped)
- Spin x10 with a fast grid reveal (each card flips 60 ms apart, best card last and bigger).
- "Skip animation" toggle (remember it).
- Pity meter heartbeat in the last 10 spins.
- Wheel skins as shop cosmetics (neon, gold, glass, pixel). Needs new item slot; later.
- Lucky hour (admin sets a 1-hour +X% luck window, banner on the wheel). Changes odds: ask first.
- Streak: 3 spins in a row of Rare+ gives a small flame on the button (visual only).
- Share result to team chat button (uses the existing moment system).
- Rumble: when the wheel passes a Mythic segment during the brake, the pointer glows for that frame.

## 4. Part C: app-wide visual/animation polish
Method (do not skip the audit):
1. **Audit:** screenshot every main screen at 1366x768 in Full and Minimal mode (home/queue, log, shop, spin, achievements, chat, feed, profile, Control Center). List the 10 weakest moments (no feedback, jumpy layout, flat empty states, slow transitions). Send the list to Reaksa before fixing.
2. **Fix in batches of 3**, release each batch.
3. Use only tokens and motion rules from `05-AURA-DESIGN-SYSTEM.md`. Durations: 120-180 ms for UI feedback, 250-400 ms for panels, longer only for rewards.
Candidates: button press feedback, tab and panel transitions, list item add/remove, task logged feedback, toast entrance, shop buy flow, level-up moment, loading skeletons, empty states, number count-ups.

## 5. Performance budget (all parts)
- Spin: median frame time under 16.7 ms on a 4x CPU slowdown (Playwright + CDP `Emulation.setCPUThrottlingRate`), no long task over 50 ms during the spin.
- No new image over 100 KB; prefer CSS/SVG.
- Idle: zero running rAF loops when nothing animates (check with a counter in tests).
- Office PC and Minimal modes must look calm and stay fast.

## 6. Tests to add (`tests/regression/`)
- Landing: 300 forced spins (stub `Math.random`) for each tier and each ending style: the final angle is inside the target segment with 3 deg margin. Same for the reel.
- No repeats: 30 spins in a row never use an ending from the last 4.
- Dupes: own everything in a tier, spin that tier, Aura goes up by the dupe value, history says "duplicate".
- Spin-only legendary: appears, is added once, second time converts.
- Unlimited button: price, charge, balance checks, 20 spins in a row, insufficient balance message, `paid` beyond 3 is accepted by the fake (and by the rules file text).
- Free spins: with `maxFree` 50 and `perTasks` 2, the counts are right.
- Interruptions: close the panel mid-spin, hide the tab, reload: result is shown once, nothing charged twice.
- Graphics modes: Minimal and reduced motion use the short spin.
- Performance: CPU throttle test above.
- For the look: Playwright video (`recordVideo`) of 5 spins per view into `tests/output/` so Reaksa can watch them. Screenshots of each reveal tier and the dupe stamp.
Untested by the harness: real rules (until the emulator is set up), real phones, slow office PCs. Say so.

## 7. Release
Part A: bump, changelog, full rules file, `04-AURA-ECONOMY.md` updated (new tables), `03` if data shape changed. Part B and C: bump + changelog each. Deploy order: rules first, then `dist/`.

## 8. First message for the new chat
> Read CLAUDE.md, docs/13-NEW-CHAT-START.md and docs/14-NEXT-SPIN-AND-VISUALS-BRIEF.md, then 01, 02, 03, 04, 05, 07. Repo: akuraiz2/auraa (attach it). Do Part A only. Check the D1-D5 defaults against config/app first and tell me if anything does not fit. Test with the harness, give me the full firestore.rules, release, and stop with a short report.
Then later: "Do Part B", then "Do Part C, start with the audit".
