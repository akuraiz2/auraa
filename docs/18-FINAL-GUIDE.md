# 18 · FINAL GUIDE (Team Raid finish + live AI words)

**This is the only guide for the remaining work.** Docs 15, 16 and 17 are background only. If they disagree with this file, this file wins. Do not create new guide docs; update this one (tick boxes, add notes at the bottom).

Owner: Reaksa. Plain, short, verb-first reports. Say "untested" for anything not run.

## 0. How to work (read first, applies to everything)

0. **PHASE GATES.** Work ONE phase at a time (phases are listed at the bottom). After each phase: run its tests, take its screenshots, commit, tick it in "Progress", write a 5-line report, then **STOP and wait for Reaksa to say "next"**. Never start the next phase on your own.

1. One step at a time, in the order below. Commit after each step with a clear message. Max 3 tries per step; then write what is left in "Open items" at the bottom and move on.
2. Branch `final-polish` from latest `main`. Never push to `main`, never deploy. When everything is done, report and ask "Push to main?" (say whether any rules changed).
3. Verify with evidence, not by reading code: run the thing, look at 1 screenshot per visual step (1366x768 and 1920x1080), and run the tests. "Done" means the acceptance line of that step passes.
4. Tests use the fake-Firebase harness, plus the rules emulator for rules (section A7). Never real Firebase data or Reaksa's real login.
5. If a rules file changes, give ONE full file at the end (RTDB and/or Firestore). Tell Reaksa which.
6. Every user-facing setting must be controllable from the admin control center (standing rule).
7. Keep token use low: read only the files you need, no full-file dumps, no long recaps. `/clear` between tracks.
8. Finish with `npm run release` (build + check + all tests; p30 is a known flaky, re-run it alone), bump the version, add a changelog row.

---

## TRACK A · Team Raid final (no bugs)

Context: raid code is in `src/js/aura/raid/`, styles in `src/styles/releases/v570-raid.css`, rules in `database.rules.json` (already published to Firebase by Reaksa; keep it matching unless a test proves a bug). Screen recording of the bugs: Reaksa saw them on the live site (v5.80 to v5.82).

### What the recording shows (fix all)

- **A1. Room screen gets torn down.** After Host, the "Room ready" screen shows for ~1 s, then the page jumps back to the boss picker. Hosting again then fails with "You already have an active raid". Cause is unknown. Likely something re-renders the raid container (a shop re-render, a Firestore/RTDB snapshot, the presence listener) and rebuilds the lobby, because the raid view lives only in the DOM.
  - Fix properly: keep the current raid view (lobby / room / countdown / live / results) in one in-memory state object. Any re-render of the raid container must restore the current view, never reset to the lobby. Then find and remove whatever triggers the extra re-render.
  - Acceptance: after Host, the room screen stays for 60 s with no jump, even while presence/balance snapshots arrive (simulate them in a test).
- **A2. No dead ends.** Every error state has a Back button (done in v5.83). Add a **Leave raid** button in room/live. Leaving as host before start deletes the room and the active marker. A resume row exists for a running raid (done in v5.83; keep).
- **A3. Stale rooms listed.** The open-rooms list showed 3 old rooms with 1 player. Show only lobby rooms younger than 15 min. The host's client deletes its own room when leaving. Admin gets a "Clear stale rooms" button.
- **A4. Listener leaks.** `stopPresence` in `raid-core.js` is never called, so every open adds another Firestore listener (read cost, possible slowdowns). Unsubscribe every listener when the raid view closes (presence, RTDB `on` listeners, timers, intervals). Add a test that opens and closes the raid 10 times and counts live listeners (must be 0 after close, 1 per type while open).
- **A5. Scroll jump.** Opening a raid view scrolls to the top once; the title must never be cut off by the nav.
- **A6. Screens fit.** Full-screen raid layers must fit at 1280x720, 1366x768, 1536x864, 1920x1080, 2560x1080 (v5.83 fixed the parent-transform bug; add a regression check: `.raid-takeover` and `.raid-victory-screen` rects are within the viewport at those sizes).

### A7. Real-rules test (new)

Add `tests/rules/rtdb-rules.test.cjs` and `npm run test:rules`. Use the Firebase Realtime Database emulator (Java + `firebase-tools` + `@firebase/rules-unit-testing`) loading the real `database.rules.json`. No real project, no network data. If Java is missing, the script prints "skipped: install Java" and exits 0 (so `npm run release` still works on machines without Java; Reaksa's PC has it).
Cases (allowed = A, denied = D):
- Signed-in user creates a raid with own `host`, state `lobby` (A); with someone else's `host` (D); signed-out (D).
- Open-rooms listing: signed-in read of `raids` (A); signed-out (D).
- Join: write own `players/{uid}` (A); write another's (D).
- Hits: only own uid, only when state is `live`; first write over 5000 (D); delta over 5000 (D); two writes under 300 ms apart (D); normal hit (A).
- Final: only the runner, only once; players with zero hits allowed (A); `hits`/`dmg` above real hits (D).
- `state` won/lost only by the runner with a valid lease; host cannot set won/lost (D).
- `/u/{uid}` task sync and `l` logs: unchanged behaviour (owner with verified company email A; others D).
- Invites: `from` must be the writer; recipient can delete own (A).
Any rule bug found: fix `database.rules.json`, re-run, and tell Reaksa the new full file must be pasted/published.

### A8. Full playthrough test (harness, 2 players)

One test that plays the whole flow at 1366x768 and 1920x1080: host, invite, second player joins, start, countdown, hits through all 3 phases, win, claim (once only), results. Repeat for a loss. Then **refresh the page at each stage** (room, countdown, live, results) and assert the player lands back on the same stage. Also: a second tab for the same user, a player who leaves mid-fight, and the host disappearing (lease handover). No console errors allowed.

### A acceptance (all must be true)
A1–A8 pass; no console errors in the playthrough; `npm run release` passes; screenshots at both sizes of lobby, room, live (3 phases), victory, loss.

---

## TRACK B · Live AI words (Daily Word + Word Ladder)

Goal: players never run out of fresh words. New words are generated by AI **ahead of time**, checked, stored, and ready; play never waits on AI. The static bank (`word-bank.js`, 534 words) stays as the permanent fallback.

### Design (decided)
1. **Generator** runs from the **admin's browser**, no Worker or cron needed. Model: a free-tier Gemini Flash model. **The Gemini key is entered by Reaksa in admin settings** and saved in an admin-only Firestore doc (`adminSecrets/gemini`; rules: read/write only for admins; never in the repo, never in logs, never shown back in full, show last 4 chars). Top-ups run when an admin opens the app (if a bucket is low) and on a "Generate now" button. Players never touch the key or the AI.
2. **What it makes:** batches per `category x level x length` (categories as in the game, including Cambodia, easy common words). Output is strict JSON `{w, clue, fact}`; clues stay vague (never contain the word, never a full sentence giveaway). Also **word groups**: themed sets of 6 to 10 related words for Daily Word themes.
3. **Reads the pattern:** the client sends anonymous throttled stats (category, level, length, solved yes/no, tries) into Firestore counters `wordStats/{cat_level_len}`. The generator reads them to (a) fill the buckets players use most, (b) aim for ~60 to 70% solve rate (easier words if too hard, harder if too easy).
4. **Check before storing** (discard on any failure): letters only, length 3 to 10, not already in the bank or pool, passes a profanity filter, passes a second AI pass "is this a common English word with this meaning?", clue does not contain the word.
5. **Store:** Firestore `wordPool/{cat}_{level}` (arrays, up to 200 words per doc) with `status`, `genAt`, `plays`, `solves`. Keep at least 200 unplayed words per active bucket (cron tops up). Retire words with solve rate under 15% or over 95% after 30 plays.
6. **Client:** prefetch 30 words for the selected bucket into localStorage, use pool words first, static bank second. Ladder keeps the v5.79 no-repeat logic over pool + bank. Never block on the network; any failure silently uses the static bank.
7. **Admin controls:** on/off, which categories/levels, batch size, daily generation cap, auto-publish vs approve-first, "Generate now" button, counters (generated, rejected, live, retired), kill switch.
8. **Safety:** rate limit calls, daily cap, request timeouts, retry with backoff (max 3), one in-flight generation per bucket, JSON parse failure means discard that batch, never crash the Worker.

### Needs from Reaksa
- He pastes his free Gemini key (Google AI Studio) into the admin settings field. Until then the generator shows "no key" and the game uses the static bank.
- Firestore rules for `wordPool`, `wordStats`, `adminSecrets`: give ONE full `firestore.rules` file (players read pool and increment their own stat counters; only admins read/write `adminSecrets` and write pool docs).

### B tests (fake Gemini, fake Firestore)
Validators reject bad words; duplicates skipped; pool low triggers top-up; AI down or key missing falls back to static; no-repeat holds across pool + bank; admin switch off uses static only; stats counters throttled; retire rule works.

### B acceptance
Game plays normally with the AI unreachable; with a fake Gemini, a "Generate now" fills a bucket and the next Ladder round uses a pool word; all admin controls take effect; `npm run release` passes.

---

## Phases (stop after each, wait for "next")
- **P1** A1 room jump-back + A2 Leave button. Test + screenshots.
- **P2** A3 stale rooms + A4 listener leaks + A5 scroll.
- **P3** A6 screen-fit check across sizes.
- **P4** A7 real-rules emulator test (fix rules if it finds bugs).
- **P5** A8 full 2-player playthrough incl. refresh at every stage. Then `npm run release`, version bump, changelog. Track A can ship here.
- **P6** B: generator + validators + pool storage + admin key field and controls (fake Gemini in tests).
- **P7** B: client prefetch + stats + retire logic + Daily Word and Ladder wiring, release, rules file, report.

## Progress (tick when done)
- [x] P1  - [x] P2  - [x] P3  - [x] P5 (v5.87)  - [~] P4 (test written, NOT yet run: emulator download blocked in cloud; run `npm run test:rules` on PC, needs Java 11+)  - [ ] P5  - [x] P6 (v6.10)  - [x] P7 (v6.10; Daily team word kept on the static list on purpose: pool loads at different times per PC, so mixing it in could give players different daily words)

## Final report format
What changed (3 to 6 lines) · tests run and results · rules changed? (which file, give the full file) · open items · "Push to main?"

## Open items (Claude Code writes here)
- P4: tests/rules/rtdb-rules.test.cjs (47 cases from A7 + lobby delete) written, untested. Run on PC; paste any FAIL lines back.
- Track C (planned after P5): animated raid bosses. Layered SVG rigs (idle, hit flinch, attack wind-up and strike, angry form, death), hit VFX at click point, boss attacks with a visible tell that knock a player out ~5 s (personal shield). Only transform/opacity, respect html[data-perf] and reduced motion, desktop only, all settings in admin control center, connected body parts, no mouths. Reference art: docs/art-ref/raid/boss-*.png (storm golem, lava golem, void eye, ice golem).

## Animation hooks (v5.94): so the polish phase needs no logic changes
The fight engine announces everything that can be animated. Animation code only listens.
- DOM event on `window`: `aura:raid-fx`, `event.detail = { type, boss, at, ... }`.
- The boss art (`.raid-boss-art`) also gets `data-fx="<type>"` for 400 ms, so plain CSS can react.
- Types: `hit` {dmg, combo}, `crit` {dmg}, `word-lit` {word}, `word-miss`, `bot-block` {why}, `phase` {phase: calm|angry|final}, `win`, `lose`.
- Not built yet (add the emit call + the effect together): boss attack tell, knocked-out player, hit-reaction by boss. Add new types here when they appear.
- `[data-raid-hit]` (the boss art) is the click target. Keep that attribute when swapping in animated rigs.

## Server guard (rules v4, v5.94)
- A raid stores `lim` {gap, word, click, crit} once (host, at start) plus `startAt`, `endAt`, `maxHp` once each. Rules bound them (gap >= 50 ms, click <= 1000, crit <= 3000, start near now, boss health 20k to 1M).
- Each player hit record has `dmg, n, t, c (clicks), k (word hits)`. Rules require: clicks <= time since start / gap (+15), word hits <= time / word interval (+2), dmg <= c x click + k x crit, nothing ever goes down, per write limits.
- A cheater with the SDK can therefore do at best what a perfect auto-clicker does, never more.
- Still not checkable by rules: the runner declaring "won" without the sum reaching max HP. Payout caps (3 raids a day, daily cap) limit that. A fix needs a server function.
- Rules v4 is UNTESTED in an emulator (blocked in the cloud). Run `npm run test:rules` on the PC before publishing.
