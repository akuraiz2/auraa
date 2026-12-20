> **SUPERSEDED by docs/18-FINAL-GUIDE.md. Background only. If this disagrees with 18, follow 18.**

# Team Raid: full build plan (approved by Reaksa, 16 Dec 2026)

Read with: `CLAUDE.md`, `docs/REAKSA-WORKING-STYLE.md`, 01 (incl. "Admin control"), 02, 03, 04, 05, 07, 11, `15-GAMES-ENDLESS-AND-TEAM-RAID.md` (older idea; **this file wins**).
Art: `docs/art-ref/raid/` (see its README). Nothing here is built yet.

---

## 0. How to run this (overnight, unattended)

- Branch `team-raid` from an up-to-date `main` (`git checkout main && git pull` first). **Never merge to main, never deploy, never publish rules.**
- Work phase by phase (R0 → R7, section 10). Each phase ends with: tests pass (`npm run release`), screenshots, the **self-audit** (section 11), one commit, one entry in `docs/RAID-NIGHT-LOG.md`. Then start the next phase without waiting.
- Decide small things yourself and write the choice in the log. Stop a phase only when the same problem fails 3 fix attempts: log it under "Blocked", skip to the next phase if it does not depend on it.
- **Visual quality is the top priority.** Never call a screen done without looking at a screenshot of it next to the reference.
- Real Firebase is never touched. Tests use the fake-Firebase harness (`tests/harness/harness.cjs`); extend the fake with a Realtime Database part if it has none (in-memory tree, `on/once/set/update/transaction/onDisconnect`, `.info/serverTimeOffset`).
- Use only free tools and no new libraries (rule 01). The bosses are inline SVG + CSS, not a 3D engine.
- Morning report format: section 13.

---

## 1. What it is (one paragraph)

A 4-minute boss fight that teammates host and play together, like a world boss in a phone game. Anyone can host. The host picks a boss and difficulty, invites people, and starts when ready. Everyone hits the same boss and shares one HP bar. Each boss plays differently (section 4). Win = chest of Aura for everyone who helped. It never starts on its own.

---

## 2. Flow and states

`lobby → countdown (3 s) → live → won | lost → results → ended`

| Screen | What the player sees | Reference |
|---|---|---|
| Host | "Host raid" button (Shop › Play › Team Raid, and a button on the Dashboard card). Picker: boss (4 cards with art + rule card), difficulty (Easy/Normal/Hard, shows reward %), who can join (Team / Invite only), start (Now / 1–5 min) | `bosses-sheet.png` for the cards |
| Invite | Host ticks teammates from the online list (+ "Invite everyone online"). Invitee gets the raid banner (flow-1) + a chat card "Dara is hosting Storm Titan · Join". Invites expire after 10 min | `flow-1-main.png` |
| Live raids list | Open raids the player can join: boss, host, players, state, "Join" | new, same style as flow-1 |
| Lobby | Boss arrives (flow-2) with its rule card, player avatars with ready ticks, host sees "Start" (enabled at min players), others "Ready" | `flow-2-arrival.png` |
| Live | HP bar, timer, phase pill, live feed (left), damage list + team combo (right), boss + mechanic overlays (centre), typing box (bottom) | `flow-3-fight.png`, `flow-4-angry.png`, `flow-5-finalpush.png` + boss panel overlays in `bosses-sheet.png` |
| Won / Lost | Boss breaks (won) or leaves (lost), chest card with lines, Claim | `flow-6-victory.png` |
| Results | Podium top 3 + titles, team stats, "Host another" / "Back to work" | `flow-7-results.png` |

Rules of the room:
- One active raid per player (joining a new one leaves the old lobby; can't leave a live raid for another).
- Late join while HP ≥ 50% (admin). Late joiners' HP share is added to the boss on join (section 5.2).
- Leaving the tab does not leave the raid; closing Aura does (presence timeout 15 s).
- **Solo practice:** host can start alone; label "Practice · no rewards", rewards 0.

---

## 3. Shared fight engine (all bosses)

- **Hit:** click/tap the boss = 1 hit = `dmgHit` (default 100) × multipliers. Max `hitsPerSec` (default 6) counted locally; extra clicks are ignored (no error).
- **Typing box:** one input at the bottom, always focusable with one click, Enter not needed (word is checked as you type, case-insensitive, A–Z only). Used by weak spots, shields, thaw, finishers. Shows what the current word is for, in plain words.
- **Damage numbers** pop from the hit point (pooled, max 20 on screen); crits bigger and gold.
- **Batching:** each client sums its damage and writes every 500 ms (`hits/{uid}`), never per click.
- **HP** = `maxHp − Σ hits` clamped ≥ 0, computed on every client.
- **Timer** from `startAt` + `duration` using server time (`.info/serverTimeOffset` / existing `AuraClock`).
- **Attack schedule is deterministic:** every client computes the same timeline from `seed + boss + difficulty + startAt` (and the sorted player uid list when an attack targets players). **No writes needed for attacks.** Use one seeded PRNG module shared by all bosses (e.g. mulberry32), unit-tested.
- **Phases:** Calm (100–51%), Angry (≤ 50%), Final push (≤ 10%, finisher). Colour shift per boss (section 4), banner on change.
- **Team combo:** hits from ≥ 3 different players inside 2 s fill the combo meter (shown right). Full = team super attack (big beam/blast, fixed damage `superDmg`, everyone sees it). Combo source = each client's 500 ms write includes `lastHitAt`; meter computed locally from others' timestamps.
- **Runner:** one client (lowest uid among players seen in the last 10 s) writes state changes (`countdown→live`, `won`, `lost`, `ended`) with transactions. Any client may write `won` if it sees HP 0 (transaction: only if state is `live`).
- **Work strike:** logging a real task during the raid = one big hit (`workStrike`, default 2,000), max 3 per raid per player.

---

## 4. The four bosses

Each boss has: a **rule card** (exact player-facing text, shown in the picker, the lobby, and a "?" button during the fight), damage loop, signature attack, team moment, angry change, finisher, and its own fallbacks. All numbers are defaults and live in admin (section 7). Art: SVG in `docs/art-ref/raid/<boss>.svg`, arena + overlays in `bosses-sheet.html`.

### 4.1 Storm Titan (lightning golem) · teamwork + typing
**Rule card** (show exactly):
> **Storm Titan**
> - Hit it. When a word lights up on its core, type it. The first 3 people crit ×10.
> - Frozen teammate? Click their face to free them. You both get ×2 for 5 s.
> - Hit together to build a Thunder Chain.

| Part | Detail |
|---|---|
| Damage | Clicks. **Weak spot**: every `wsEvery` (12 s) a word glows on the core for `wsTime` (6 s); first `wsTop` (3) correct typists get ×`wsCrit` (10) on their next `wsHits` (5) hits. Word list: Daily Word Easy bank, 4–7 letters |
| Signature: Lightning Lock | Every `lockEvery` (35 s) stuns `lockCount` (3) players (seeded pick, never the same player twice in a row) for `lockTime` (8 s): their hits do nothing, their screen gets a blue frost-glass overlay with "Stunned · a teammate can free you". Their avatars glow blue in everyone's player strip; clicking one frees them and gives both ×2 for 5 s ("Spark") |
| Team moment: Thunder Chain | ≥ 3 players hit within 1 s → lightning arc drawn between their avatars, chain length = number of players, multiplier 1 + 0.1 × length (max ×2) for 3 s |
| Angry (≤ 50%) | Cloud layer covers the lower half of the boss (clicks there still count, just harder to see), words 6–8 letters, lock count 5 |
| Finisher (≤ 10%): Overload | One long word for everyone (shown big). Every player who finishes in 10 s adds `overloadDmg` × (finishers ÷ players). Then normal fight continues if HP left |
| Fallbacks | Stunned player leaves → unstun. Nobody frees → stun just ends. Fewer players than `lockCount` → lock at most players − 1 (never everyone; solo = none) |

### 4.2 Inferno Guardian (fire spirit) · risk + timing
**Rule card:**
> **Inferno Guardian**
> - Hitting heats you up. Keep your heat in the orange zone for ×2 damage. Red = overheat, you can't hit for 3 s.
> - When its mask glows and the bar fills, type the shield word before it ends.
> - Click falling embers to throw them back.

| Part | Detail |
|---|---|
| Damage | Clicks raise **Heat** +`heatPerHit` (6%), it cools `heatCool` (15%/s). Heat 70–99% = ×2 ("hot hits", orange glow on your cursor area). 100% = overheat for `overheatTime` (3 s), hits ignored, screen edge smokes. Heat bar sits above the typing box |
| Signature: Inferno Blast | Every `blastEvery` (30 s): mask glows, charge bar `blastCharge` (6 s), shield word shown. Each player who types it is shielded (shield icon on avatar). At the end, if shielded share < `blastNeed` (50%): boss heals `blastHeal` (5% max HP, capped so it never heals above the HP at blast start) and everyone's heat → 100% |
| Team moment: Ember Toss | Embers fall from the top of your screen every few seconds (local, seeded): click one = `emberDmg` (300), streak ×1.2 per catch (max ×2), miss resets streak |
| Angry | Blasts come in pairs (second word new); a lava band (20% of the fight area, moves every 10 s) where clicks do nothing, shown as glowing cracks |
| Finisher: Cool Down | Core opens; **hold** the mouse on the core. Meter fills only while ≥ `holdNeed` (3, or all players if fewer) are holding at once (hold state sent in the 500 ms write). Full meter = `coolDmg` |
| Fallbacks | Touch / keyboard: hold = press and hold Space while the typing box is not focused. Solo or 2 players: `holdNeed` = player count. Blast with nobody online except host → host alone counts |

### 4.3 Void Kraken (deep space eye) · attention + nerves
**Rule card:**
> **Void Kraken**
> - Hit only when the eye is closed. Eye open = STOP. Hits while it watches heal it.
> - Tentacles cover your screen: click each one 3 times to tear it off.
> - If the eye picks you, don't click for 5 s. Everyone else hits ×2.

| Part | Detail |
|---|---|
| Damage | Clicks while the eye is closed |
| Signature: The Gaze | Seeded cycle: closed 6–10 s → **tell** (pupil glows + iris ring pulses + soft sound, `gazeTell` 1.2 s) → open `gazeOpen` (3 s). Screen gets a red border + "IT'S WATCHING · STOP" (bosses-sheet). Hits while open heal `gazeHeal` (2× the hit's damage). A short grace of 150 ms after the eye opens (reaction time) |
| Grab | Every `grabEvery` (20 s) 1–2 tentacles slide over random parts of **your** screen (local, seeded per uid), covering the boss partly. 3 clicks each to tear off (`grabClicks`) |
| Team moment: Eye Contact | Every `contactEvery` (40 s) the eye locks on one player (spotlight on their avatar + name banner "The eye is on Dara"). That player must not click for 5 s; everyone else ×2. If they click, boss heals `contactHeal`. Then everyone gets a "Survived" toast |
| Angry | Tell shortens to 0.8 s; fake-outs (eye half-opens and shuts) 1 in 3 |
| Finisher: Blink | Below 10%, the boss can only die after the team survives `blinkGazes` (3) gazes with zero heals in a row (counter shown). Until then HP stops at 1% |
| Fallbacks | Reduced motion: tell is a big text countdown "Eye opens in 1…" instead of animation only. Picked player leaves → contact ends early. Solo → contact never picks |

### 4.4 Frost Guardian (floating ice guardian) · aim + focus
**Rule card:**
> **Frost Guardian**
> - Its 4 ice shards block your hits. Click the flying shards to break them.
> - All 4 broken = the core opens: ×3 damage for 10 s.
> - Frost on your screen? Type the thaw word to clear it.

| Part | Detail |
|---|---|
| Damage | While shards are up, clicks on the body do `armorDmg` (10%) damage. Shards orbit (seeded path), each needs `shardClicks` (12, team-shared, written in the 500 ms batch as `shard[i]`). All 4 at 0 → **core window** `coreTime` (10 s) at ×`coreMult` (3), then shards regrow |
| Signature: Freeze | Every `freezeEvery` (25 s) frost creeps in from your screen edges over 6 s (local, CSS mask). Type the thaw word (3–5 letters) to clear. Fully frozen = your hits ×0.5 until thawed |
| Team moment: Perfect Shatter | If the last shards are broken by ≥ 2 different players within 2 s → "PERFECT SHATTER", core window ×4 |
| Angry | Shards orbit 1.5× faster, regrow 30% sooner, `shardClicks` +50%; light blizzard overlay (reduced in Office PC mode) |
| Finisher: Avalanche | Ice chunks fall (local, seeded); click to hurl back, `avalancheDmg` each, 15 s |
| Fallbacks | Shard counts conflict between clients → max of reported breaks wins (monotonic). Slow PCs: shards move on a simple CSS transform path, no JS per frame |

---

## 5. Rewards, scaling, anti-abuse

### 5.1 Rewards (defaults, admin-editable)
| Item | Default |
|---|---|
| Win chest | 20,000 Aura per player who hit at least `minHits` (10) times |
| Damage bonus | share of `bonusPool` (30,000) by damage %, capped 10,000 per player |
| Host bonus | +2,000 (only when ≥ 2 other players took part) |
| Loss | 25% of win chest |
| Difficulty | Easy ×0.8 HP / ×0.8 reward, Normal ×1 / ×1, Hard ×1.5 / ×1.4 |
| Titles | Top 3 damage: "Titan Slayer" (boss-specific: "Flame Breaker", "Void Walker", "Frost Breaker"), shown on name in chat until midnight |
| Paid raids per day | 3 per player (more raids = fun only, label "Daily raid rewards done") |
| Daily raid Aura cap | 100,000 |
| Paid only if | ≥ `minPlayers` (2) players hit, raid lasted ≥ 60 s, not practice |

### 5.2 HP scaling
`maxHp = hpBase (150,000) + hpPerPlayer (120,000) × players at start`, × difficulty. Late join adds `hpPerPlayer × 0.5` (boss heals that much, shown "+HP Vanna joined").

### 5.3 Anti-abuse
- Each player writes only `hits/{own uid}`; rules cap damage per write (`maxDmgPerWrite`, derived from hitsPerSec × 0.5 s × max multiplier × dmgHit, plus finisher amounts) and require writes ≥ 400 ms apart (timestamp check) and state `live`.
- Payout: once per raid per player, recorded as `auraGames.raid.paid` (list of raidIds, last 20) + `auraGames.raid.d/n/aura` (day, count, Aura today). Firestore rules: payout ≤ max possible payout, n ≤ paid raids/day, aura ≤ cap. Reuse the `gmCommit` path style and the existing 5M write cap.
- The client computes its own payout from the final RTDB numbers; it cannot pay for another player.
- Known limit (same as audit item 16): a console user can still fake their own damage up to the caps. Caps keep it small. Log this honestly in AUDIT-LOG.md.

---

## 6. Data model

**Realtime Database** (`raids/{raidId}`), raidId = push key:
```
raids/{raidId}: {
  host: uid, hostName, boss: "titan"|"inferno"|"kraken"|"frost", diff: "easy"|"normal"|"hard",
  privacy: "team"|"invite", invited: { uid: true }, practice: bool,
  state: "lobby"|"countdown"|"live"|"won"|"lost"|"ended",
  createdAt, startAt, endAt, seed, maxHp, hpAdd (late-join heals), heals (boss heals total),
  players: { uid: { name, ready, joinedAt, ping } },
  hits:    { uid: { dmg, n, t, lastHitAt, hold, shard: [4] } },
  runner: uid
}
invites/{uid}/{raidId}: { from, boss, at }   // expires 10 min
```
HP = `maxHp + hpAdd + heals − Σ hits.dmg`.

**Firestore:** `users/{email}.auraGames.raid { d, n, aura, paid:[] }`, `config/app.raid` (section 7). Titles: reuse the existing day-title / badge mechanism if one exists; else `users/{email}.raidTitle { t, d }`.

**Rules:** give ONE full `database.rules.json` and, if Firestore changes, ONE full `firestore.rules` (never an addendum). Keep every existing rule. Validate: host-only fields, own `players/{uid}` and `hits/{uid}` only, state transitions allowed only in order, `invited` writable by host, invites writable by the host of that raid.

---

## 7. Admin controls (Control Center › new "Team Raid" card in Economy, plus a Raid section)

Every number in section 4 and 5 gets a field with its default, a plain label and a live summary line ("4-minute raids · 3 paid a day · up to 100,000 Aura"). Also:
- Raid on/off (kill switch), each boss on/off, default difficulty, which difficulties hosts may pick.
- Invite-only allowed, practice allowed, late join until HP %.
- "Test raid" button (admin only): start a practice raid with 3 fake bot players that hit at random (local only, for checking visuals).
- `checkDraft()` warnings: rewards above cap, cap 0, no boss on, min players < 1, duration < 60 s.
- Admin summary shows today's raids count and Aura paid (from a light counter, if cheap; else skip and note).

---

## 8. Safe fallbacks (every one must exist and be tested where possible)

| Situation | What happens |
|---|---|
| Raid switched off in admin | Host button hidden; live raids finish normally; no new ones |
| Realtime Database unreachable or rules not published | Raid entry shows "Raids are offline right now. Try again later." Nothing else in Aura breaks. Detected by a timed read (3 s) |
| Host leaves lobby | Next player (lowest uid) becomes host; if lobby empty for 60 s → `ended` |
| Runner leaves mid-raid | Next lowest active uid becomes runner within 10 s; timer continues from `endAt` |
| Everyone leaves | Raid ends at `endAt`; any client opening the raid list marks stale raids (`endAt` + 2 min) as `ended` |
| Player disconnects mid-raid | Hits buffered locally (max 30 s) and sent on reconnect, capped; banner "Reconnecting…" |
| Reload mid-raid | `sessionStorage` keeps raidId; rejoins the live raid or shows results if it ended |
| Clock wrong on a PC | All timers use server offset; never the PC clock |
| Tab hidden | Animations pause; writes continue; hits impossible anyway |
| Payout write fails | Retry 3× with backoff; card shows "Saving…" then "Saved"; idempotent by raidId; next app start retries unpaid finished raids (once) |
| Unknown or disabled boss id | Falls back to Storm Titan |
| Boss SVG fails to render | Simple silhouette + name; still playable |
| Low frame rate | Measure first 5 s; if average frame > 33 ms, switch to reduced effects automatically and say so once ("Lighter effects on") |
| Word bank empty | Built-in fallback list of 40 easy words |
| Invitee offline | Invite waits 10 min in their notifications; expired invites hidden |
| Player already in another raid | Join asks "Leave your lobby and join?"; live raids can't be left for another |
| Admin config invalid | Clamp to safe defaults; never crash |
| Fewer players than an attack needs | Attack scales down (sections 4.x fallbacks); solo never gets player-target attacks |
| HP math mismatch between clients | HP always recomputed from the database; never stored as one number |
| Two clients write `won` | Transaction: only the first counts |
| Reduced motion / Minimal mode | No shake, no particles, simple fades; all tells also shown as text |

---

## 9. Visual spec (most important)

- **Source of truth:** `docs/art-ref/raid/bosses-sheet.png` (bosses, arenas, overlays) and `flow-*.png` (screen layouts). The flow PNGs show an older Titan drawing: use their **layout**, use the **boss art from the sheet / SVGs**.
- Port each boss SVG and arena from `bosses-sheet.html` into the app (one module per boss: `src/js/aura/raid/boss-<id>.js` returning SVG markup + named groups for animation). Keep the faceted light/shadow look and glow gradients. Unique gradient ids per instance.
- **Light 3D:** boss container has CSS `perspective`; the boss sways `rotateY ±12°` + floats 8 px (7 s ease-in-out alternate). Off in Minimal/reduced motion.
- **Feedback for every action:**
  - Hit: boss flinches (scale 0.98 → 1, 120 ms), spark burst at the click point (pooled DOM, max 20), damage number.
  - Crit: gold number, small screen shake (2 px, 150 ms, off in Office PC mode), core flash.
  - Attack tells: always a visual + text + timer bar, 1 s+ before it hits (see each boss).
  - Phase change: colour wash over 600 ms, banner slides in, boss glow colour changes (Titan blue → red → purple on break; Inferno orange → deep red; Kraken purple → magenta; Frost cyan → white).
  - Team super attack: full-width beam/blast 900 ms, big number.
  - Win: boss cracks then shatters into faceted shards (CSS transforms on the SVG pieces), chest card flips in (reuse `AuraFX.reveal` style).
  - Lose: boss rises and fades out, "The Titan got away" card.
- Arenas: each boss has its own arena background from the sheet (storm stone, volcano, deep space, blizzard). Static SVG, a few looping CSS layers max (rain, embers, stars, snow) with counts lowered in Office PC mode.
- Layout must fit 1280×720 and 1920×1080 without scrolling; text ≥ 12 px; contrast 4.5:1.
- Rule card "?" button always visible during the fight.
- Performance: only `transform`/`opacity` animations, no JS animation loops except short finite `requestAnimationFrame` bursts and the 500 ms write timer (allowed exception, documented), respect `html[data-perf]`.

---

## 10. Phases (each one fully done before the next)

| Phase | Build | Done when |
|---|---|---|
| **R0 Art port** | 4 boss modules + 4 arenas + rule cards, a hidden admin preview page that shows each boss in calm/angry/break and all overlays | Screenshot of each boss next to `bosses-sheet.png`, differences listed and fixed (max 3 rounds) |
| **R1 Host & lobby** | Host picker, invites (banner + chat card + notifications), live raids list, lobby with ready, start rules, host handover, practice, RTDB fake in harness, full rules files | Tests: host, invite, join, leave, handover, invite expiry, one-raid-per-player, offline fallback |
| **R2 Engine + Storm Titan** | Section 3 + 4.1 complete, win/lose, results, payout once, titles | Tests with 3 fake players: HP sums, batching, caps, weak spot top 3, lock/free/spark, chain, overload, runner handover, reload rejoin, payout once, two tabs can't double-pay |
| **R3 Inferno Guardian** | 4.2 complete | Tests: heat/overheat, blast pass/fail + heal cap, embers, lava band, hold-together finisher (incl. 2 players) |
| **R4 Void Kraken** | 4.3 complete | Tests: gaze heal, grace window, fake-outs, grabs, eye contact incl. target leaving, blink gate |
| **R5 Frost Guardian** | 4.4 complete | Tests: shard sharing + monotonic merge, core window, perfect shatter, freeze/thaw, avalanche |
| **R6 Admin + rewards + safety** | Section 5, 7, 8 complete; Economy estimate updated; docs 03/04/11 updated | Every admin field changes the game in a test; every fallback row has a test or a written reason it can't be tested |
| **R7 Polish + audits** | Full visual pass on every state, gamer audit (try to break it like a naughty player), performance audit in Office PC mode, final screenshot sheet `docs/art-ref/raid/BUILD-SHEET.png` (all screens and boss states, phone-readable) | Audit lists in AUDIT-LOG.md all fixed or listed; release notes in 07 changelog draft |

Version: bump to the next free version at R7 only (`node tools/bump.mjs`), changelog row "Team Raid".

---

## 11. Self-audit after EVERY phase (write results in the night log)

1. **Look:** screenshots of every new state at 1280×720 and 1920×1080, in Full and Office PC mode. Compare with the references. List differences, fix the real ones.
2. **Play like a gamer:** spam clicks, type wrong words, reload mid-fight, open two tabs, leave and rejoin, join late, change PC clock (+2 days) in the test, set admin numbers to 0 and to huge values.
3. **Money check:** can anyone get Aura twice, more than the cap, or for practice? Must be no.
4. **Fallbacks:** run the rows of section 8 that this phase touches.
5. **Speed:** count DOM nodes added, check no long tasks > 50 ms during a fight in the harness trace, effects respect `data-perf`.
6. **Words:** every player-facing text is short, plain, verb-first, no admin wording, no emoji (rule 01).

---

## 12. Tests to add

`p37-raid-host`, `p38-raid-engine-titan`, `p39-raid-inferno`, `p40-raid-kraken`, `p41-raid-frost`, `p42-raid-admin-safety`, plus a unit test for the seeded PRNG/timeline (same seed → same schedule on 3 clients). Existing tests must keep passing (p30 is known flaky in the cloud: note it, don't "fix" it by weakening).

---

## 13. Morning report (end of `docs/RAID-NIGHT-LOG.md` + final chat message)

- What is done per phase (✓ / partly / blocked), with screenshot paths.
- What Reaksa must do: publish the rules files (exact files), deploy steps, anything to check by eye.
- Known limits, honest. "Untested on real Firebase" stated plainly.
- Then ask: "Push to main?" and say "Firebase rules change: yes" (Realtime Database, maybe Firestore).
