# Gamer audit log (15 Dec 2026, v5.69, branch vfx-pass)

Played as a suspicious, experienced player in the fake-Firebase harness (script: run by Claude, not part of `npm test`).
Untested: real Firestore rules, real phones, slow office PCs, real sign-in.

| # | Severity | Area | What I tried | Result |
|---|---|---|---|---|
| 1 | Wrong result | Spin items | Win a spin-exclusive Legendary | **Was broken, fixed (v5.69).** The 6 items were only names in the spin code, not shop items: winning one added an id the app did not know, so nothing showed and it could not be equipped. Now they are real items with animated looks, "Spin exclusive" in the shop, equip works. |
| 2 | Looks like a scam | Reel | Watch 4,000 reel cards | **Was broken, fixed.** The strip showed Epic/Legendary/Mythic far above the real odds and could show prizes you cannot win. Now: real odds (60/25/10/4/0.9/0.1, checked), only winnable, unowned prizes. |
| 3 | Looks like a scam | Rarity | Compare labels shop vs spin | **Was broken, fixed.** Shop cards used their own rule; spin "Uncommon" items showed as "Common" in the shop; Neon (600K) could be won as "Epic" but showed "Legendary"; pack items showed as "Mythic". One rule now (AuraRarity), pools match it. |
| 4 | Looks like a scam | Spin | Reload in the middle of a paid spin | **Improved.** The result was saved, but the "Your last spin" message only appeared after opening the spin page. Now it shows once when the app opens. |
| 5 | Money hole | Spin | Spam the paid button 8 times | OK: 1 spin, charged once (25,000). |
| 6 | Money hole | Shop | Double click and two fast clicks on Buy | OK: 1 copy, charged once. |
| 7 | Wrong result | Odds | 20,000 simulated rolls | OK: 59.9 / 24.7 / 10.4 / 4.1 / 0.86 / 0.06 % vs 60 / 25 / 10 / 4 / 0.9 / 0.1. |
| 8 | Money hole | Shop | Buy a spin-exclusive item | OK: no Buy button; `buyItem` refuses; the rules only allow l_* ids with a spin. |
| 9 | Visual bug | Spin | Resize the window during a spin; switch graphics mode mid-spin | OK: winner highlight drawn, no errors. |
| 10 | Feel | Spin reveal | Win a spin-exclusive | Works ("LEGENDARY // RING, Prism Orbit"). Missing: a "SPIN EXCLUSIVE" ribbon (art-ref 02 style reveal not done yet). |
| 11 | Feel | Logging | Log a task | **Was broken, fixed (v5.68).** The check animation never showed. |

| 12 | Money hole | Reason Match | Clear browser data to reset plays | **Was broken, fixed (v5.70).** The play count lived in localStorage, so clearing it gave full rewards again. Now counted in the user doc with a daily cap. |
| 13 | Money hole | Endless games | 14 plays in a row; a huge score | OK: pays 100/60/30/15/5%, stops at the daily cap (30,000), each play counted once. |
| 14 | Money hole | Day | Move the PC clock forward | **Fixed (v5.73).** The game day follows the server clock. |
| 15 | Money hole | Games | Send paid results in a fast loop | **Fixed (v5.73).** Two paid results within 4 s pay once. |
| 16 | Known limit | All rewards | Write aura from the browser console | **Open.** The app trusts the browser; rules only cap 5M per write. Daily caps are checked in the app only. Daily and Word Ladder answers can be read by a console user. Real fix: Firestore rules caps or a server function (needs a rules publish). |

Open for Reaksa (not bugs): Team Raid (needs a Realtime Database rules change).
