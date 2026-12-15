# Aura economy (v5.40 defaults)

Most numbers can be changed live in Admin > Control Center > Economy (`config/app.eco`). Code defaults live in the Shop IIFE.

## Balance
Balance = `aura - auraSpent`. Everyone got a one-time 100,000 gift in v5.00.

## Shop item rarity (from price, `tierOf()`)
| Price | Rarity |
|---|---|
| < 120,000 | Common |
| 120,000-299,999 | Rare |
| 300,000-599,999 | Epic |
| >= 600,000 | Legendary |
| Comet Trail | Mythic (spin only) |

Item prices allowed in packs: 10,000-3,000,000 (cheap 10K-100K, nice 150K-500K, rare 600K+).

## Daily levels (Aura moments)
Admin > Aura > Levels and effects. 1 to 8 levels, each with a task count per day and an Aura reward (max 5,000,000, the rules cap one write at 5M). Defaults: 40 tasks +100,000, 80 tasks +500,000, 100 tasks +1,000,000. Each level pays once a day. Ring frames have 3 looks: with more than 3 levels the top level always shows frame 3.

## Daily spin
- Free spins: 1 after the first task of the day, +1 per 15 tasks, max 50 a day by default (admin can change this from 1 to 50).
- Paid spins: 25,000 / 40,000 / 60,000 for the first three, then unlimited spins at 60,000 each by default (`paidMore`). Paid result cards show the charge, prize value, and net Aura; the visible balance drops by the charge before the prize is counted up.
- Odds: Common 60, Uncommon 25, Rare 10, Epic 4, Legendary 0.9, Mythic 0.1 (%).
- Pity: a Legendary by spin 60, a Mythic by spin 300 (`pityL`, `pityM`). Legendary or Mythic resets the Legendary counter.
- Duplicates return Aura visibly: Uncommon 25,000; Epic 150,000; Legendary 500,000; Mythic 1,000,000. History keeps the last 30 spins.
- Legendary prizes: 80% spin-exclusive item when available, 20% shop item priced 300K+; exclusive items are never sold in the shop.
- Wheel: 12 segments `com unc com rar com unc epi com unc leg com myt`. The Reel view uses the same roll; only the animation differs.

| Tier | Prize |
|---|---|
| Common | 2,000-8,000 points |
| Uncommon | 10,000-25,000 points, or 30% chance of an unowned item under 120K (name, badge, title, bubble) |
| Rare | 40,000-80,000 points |
| Epic | 50% chance of an unowned ring/deco at 120K-300K, else 150,000 points |
| Legendary | Unowned ring at 300K-750K or page/deco at 300K-900K, else 500,000 points |
| Mythic | A mythic cursor you don't own yet (Comet Trail `x_comet`, Neon Glitch `x_glitch`, Void Rift `x_void`), or 1,000,000 points if you own all three |

## Reason Match (mini game)
Memory game with real skip reasons. Defaults: 60 s, 6 pairs, 3 rewarded plays a day at 100% / 60% / 30% of the top reward (3,000). Admin can set 20-180 s, 3-10 pairs, 0-5 rewarded plays (after 3 the last % repeats), a Peek button (once a game, costs 5 s) and Easy mode (all cards shown 3 s, wrong pairs stay up longer). Score scales with pairs found and time left. Play count is in `aura.rm`.

## Team Feed rewards (v5.40)
Each person collects their own share once (guard: `users.teamPaid`). All amounts are admin settings in Control Center > Team.
| What | Default |
|---|---|
| Milestones on the way to the moon | 300 stars +5,000, 450 stars +10,000 |
| Full moon (team goal, 600 stars = 600 tasks by the whole team in a day) | +100,000 each + a Full moon sticker |
| Thank-you card received | +2,000 (each person can send 3 a day) |
| Kindness chain (10 cards in a day) | Kindness sticker for everyone (no Aura) |

## Achievements (11 badges, `auraAch`)
| id | Name | Goal | Reward |
|---|---|---|---|
| first | First task | 1 task | 1,000 |
| goal1 | Goal reached | daily goal once | 5,000 |
| t100 | Hundred club | 100 tasks | 10,000 |
| clean1 | Clean day | goal with no voided task | 8,000 |
| s7 | One week strong | 7 work-day streak | 20,000 |
| t500 | Five hundred | 500 tasks | 40,000 |
| clean5 | Careful hands | 5 clean days | 30,000 |
| own10 | Collector | own 10 items | 15,000 |
| s30 | Unbreakable | 30 work-day streak | 80,000 |
| t1000 | Thousand | 1,000 tasks | 100,000 |
| myth | Mythic luck | win the Comet Trail | 50,000 |

Streak: counts the weekdays you usually work (last 28 days). One shield bridges one missed work day, only when you worked the work day before the gap. Rewards >= 50,000 get the full reveal animation.

## Refunds
Removing an item or pack refunds each buyer min(price paid, current price). Old buys with no record are refunded at the current price (marked estimated). Each buyer gets a notice. Running it twice pays nothing.

## Rough daily income (average worker)
The Control Center Economy tab shows a live "Aura per day" estimate. Use it before changing odds or prices.

## Voids (v5.60)
A voided task gives back what it earned. Level Aura for a level no longer reached that day is taken back (and paid again if the count comes back). Free spins already used beyond what the remaining tasks earn are charged at the cheapest paid spin (25,000). Charges raise `auraSpent`; the balance may go below 0 and buying or paid spins wait until it is back above 0. Ledger: `users.auraVoid[day] = { lv, sp, amt }` (14 days). Honest limit: this runs in the browser; someone who edits the page could skip it. Admins see void counts per person (`dailyLogs.voids`, `users.totalVoids`).

## Games (v5.60)
| Game | Reward | Daily limit |
|---|---|---|
| Reason match | up to 3,000 | 3 rewarded plays (100/60/30%) |
| Type Sprint | up to 3,000 (score 75 = max; score = WPM x accuracy^2 x twist) | 3 rewarded runs (100/60/30%), `eco.sprint = {max, plays, secs}` |
| Daily Word | 5,000 / 4,000 / 3,000 / 2,200 / 1,500 / 1,000 by guesses, x twist (Head start 0.8, Hard 1.25, Five tries 1.3), streak +10%/day up to +50% | 1 word a day |
Plays are stored in `users.auraGames`, so clearing the browser does not reset them.

## Endless games (v5.70)
- Reason Match, Type Sprint and Endless Words have no play limit.
- Reward per play: plays 1-3 use the game's own list (default 100%, 60%, 30%), then 15% until play 10, then 5% forever.
- Daily cap per game per person: `eco.gameCap` (default 30,000 aura). After it: score only.
- Counters live in `users/{email}.auraGames` (`rm`, `rmA`, `ts`, `tsA`, `we`, `weA`), written in the same transaction as the aura. No rules change (auraSafe already allows it).
- Daily Word stays one shared word a day; Endless Words starts after it is finished.
