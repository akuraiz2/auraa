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
- Free spins: 1 after the first task of the day, +1 per 15 tasks, max 4 a day (`perTasks`, `maxFree`).
- Paid spins: 25,000 / 40,000 / 60,000 (`paid`, 3 a day).
- Odds: Common 60, Uncommon 25, Rare 10, Epic 4, Legendary 0.9, Mythic 0.1 (%).
- Pity: a Legendary by spin 60, a Mythic by spin 300 (`pityL`, `pityM`). Legendary or Mythic resets the Legendary counter.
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
