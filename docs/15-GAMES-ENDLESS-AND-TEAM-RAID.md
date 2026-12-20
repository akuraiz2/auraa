> **SUPERSEDED by docs/18-FINAL-GUIDE.md. Background only. If this disagrees with 18, follow 18.**

# Brief: endless mini games + a live team game (written 15 Dec 2026)
> **Team Raid is replaced by `17-TEAM-RAID-BUILD.md` (16 Dec 2026). Use that file for the raid.**
Read with 01-05, 07, 13. Plan only: nothing here is built or tested.

## Part 1: endless play instead of cooldowns
Reaksa wants the games (Reason Match, Type Sprint, Daily Word, others) to be playable without a hard cap, like a grind game.
Risk: unlimited plays x full rewards = Aura inflation (shop prices lose meaning). So: endless play, soft-capped rewards.

| Rule | Default (admin-editable in Control Center) |
|---|---|
| Plays | Unlimited. Remove "no plays left" screens. |
| Reward per play | Play 1-3: 100%, 60%, 30% (today). Then 15% for plays 4-10, then 5% floor forever. Never 0, so it never feels dead. |
| Daily Aura cap per game | e.g. 30,000. After it: play for score, XP and streak only. Show "Daily Aura done: playing for score". |
| Score streak | Beating your best today gives +bonus (once per new best). |
| Difficulty | Rises with plays (Type Sprint harder phrases, Reason Match more pairs), so grinding is a challenge, not autopilot. |
| Daily Word | Keep the ONE daily team word as is (special). Add "Endless Words" mode: new random word each round from a big list, fast rounds, soft-capped rewards. |
| Leaderboard (optional) | Today's best scores per game, team view. Ask Reaksa: earlier he said no leaderboards. |
Data: per-game counters per day (`plays`, `auraToday`, `best`). Rules: cap one game write at the per-play max, and auraToday <= daily cap. Economy tab: update "Aura per day" estimate. Tests: 50 plays in a row, payout matches the table, cap stops Aura but not play, two tabs cannot double-pay.

## Part 2: live team game: "Team Raid" (recommended)
One idea, simple to understand, fun together, short (does not stop work).

**What it is:** a big boss (the "Storm Titan") appears for the whole team at set times (admin picks, e.g. 11:00 and 16:00, or Reaksa presses "Start raid now"). It stays 5 minutes. Everyone online sees one shared HP bar.

**How you play (3 actions, all one click or one word):**
1. **Hit:** click the boss. Small damage. Max 3 hits per second per person.
2. **Weak spot:** every 10 s a short word flashes on the boss. First 3 people to type it do a critical hit (x10).
3. **Team combo:** when 3+ people hit within 2 s, a combo meter fills; full meter = team super attack (everyone sees it fire).
Logging a real task during the raid = a big "work strike" (keeps it tied to work).

**Phases:** at 50% HP the boss gets angry (faster weak spots, screen tint); at 10% "final push" banner. Win = HP 0 before time ends.

**Rewards:** win: everyone who hit at least once gets the base chest (e.g. 20,000) + a share by damage (capped). Lose: 25% consolation. Top 3 damage get a title for the day ("Titan Slayer"). Once per raid, no farming.

**Why it fits:** 5 minutes, click-and-type only, works with 2 people or 20, readable in one look (one bar, one boss), and it uses things Aura already has (chatPresence for who is online, team moments, AuraFX reveals).

**Tech:** Realtime Database (already used by cloud sync): `raids/{id}` with hp, phase, endsAt, weakWord; `raids/{id}/hits/{email}` damage counters. Each client sends batched damage every 500 ms (not every click). Rules: damage per write <= cap, writes per second limited by a timestamp check, only during the raid window. One admin client (or the first online) runs the phase timer; if it leaves, the next takes over (lowest email). HP shown = max HP - sum of hits. Rewards paid by each person's own client from the final result, once (`raidPaid/{id}`), checked by Firestore rules caps.
Performance: boss is CSS/SVG, hit sparks pooled (max 20 on screen), Office PC mode = no shake, fewer sparks.
Tests: fake RTDB with 3 simulated players: HP adds up, combo fires, cap blocks spam, a player leaving mid-raid, timer handover, reward paid once.

### Phase R: Team Raid build (decided 16 Dec 2026: its own phase, full focus, visual polish last)
Art reference: `docs/art-ref/06-team-raid-boss.jpg` (not cutesy). Every number below is a Control Center setting (rule "Admin control").
| Step | What | Done when |
|---|---|---|
| R1 | Data + RTDB rules + admin: schedule times, "Start raid now" / "Stop", duration, boss HP (or HP per online player), damage caps, rewards, titles, on/off | ONE full `database.rules.json` + Firestore rules if needed; admin can start/stop a raid in the fake harness |
| R2 | Play: hit (batched every 500 ms), weak-spot word (first 3 typists crit x10), team combo meter + super attack, "work strike" for a task logged during the raid | 3 fake players: HP adds up, combo fires, caps block spam |
| R3 | Boss phases (angry at 50%, final push at 10%), timer handover when the runner leaves, win/lose, rewards once per raid (`raidPaid`), Top 3 titles | tests: leave mid-raid, handover, paid once, two tabs can't double-pay |
| R4 | Gamer audit: try to break it like a naughty player (spam, console writes, late joins, reload mid-raid, clock skew) | audit list in AUDIT-LOG.md, all fixed or listed |
| R5 | **Visual polish:** boss art (CSS/SVG from ref 06), idle/hit/angry/defeat states, HP bar with damage ghost, hit sparks (pooled, max 20), crit numbers, combo meter, super attack, win/lose reveal with AuraFX, Office PC + Minimal modes | phone-friendly screenshot sheet of every state for Reaksa |

### Other ideas (if Reaksa wants a second one later)
- **Word Relay:** the team builds a chain of words; each word starts with the last letter of the previous one; 60 s timer resets on each word; the chain length is the team score.
- **Sky Lantern:** everyone holds a button to keep a lantern up; it rises only while 3+ people hold; reach the stars before time ends.
- **Team Bingo:** a daily 5x5 card of work-and-fun goals (log 20 tasks, 3 thank-yous, win a game); any teammate can fill a square; a full line = team chest.
