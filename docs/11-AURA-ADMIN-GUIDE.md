# Aura admin guide (v5.40)

For admins only. Do not share with the team.

## Control Center (Admin > Control Center)

Every change follows the same flow:
1. Change something.
2. **Preview** to see it on your screen only.
3. **Publish** to send it to everyone (you confirm first).
4. If something goes wrong: **History > Bring back** restores an older version.

Team settings live in one Firestore document: `config/app`. History entries are `config/apph_<time>` (last 30 shown).

### Features
Each feature can be **On**, **Only me** or **Off**: Shop, Daily spin, Reason match, Achievements, Loadouts, Chat, Background match, Mythic cursors, **Cloud task sync** (v5.50: queue and log follow people to any PC; Off = the old local + Drive saving).
Use **Only me** to try something before the team sees it.

### Economy
- Spin odds per tier (must add up to 100%; the tab warns you).
- Paid spin prices (3 steps), tasks per bonus spin, max free spins a day, pity counts (Legendary, Mythic).
- Reason match top reward, the 3 play multipliers, time limit, pairs, rewarded plays a day, Peek button, Easy mode.
- **Spin look**: Wheel or Reel as the default for everyone (people can switch on the spin page).
- Achievement rewards per badge.
- The live **Aura per day** estimate shows what an average worker earns from games with your numbers.
- Paid spin prices and spin limits are also checked by the Firestore rules.

### Team (v5.40)
- **Team goal**: stars for a full moon (1 task = 1 star, whole team, per day) and the chest each person gets. **Preview the chest** shows the animation on your screen.
- **Milestones**: up to 4 smaller rewards on the way (stars, Aura, label).
- **Thank-you cards**: Aura per card, cards per person a day, cards needed for the kindness chain sticker.
- **Good-drop alerts**: which rarities pop up for the team (Epic, Legendary, Mythic). People can switch alerts off in Settings.
- **Photo safety**: "Check with AI" (on each person's PC, free) or "No check"; "Hold every photo" makes every photo wait for you.
- **Review queue**: held and reported posts. **Show** puts it back for everyone, **Delete** removes it. Reports never show who reported.
- GIPHY keys are in Chat & Media: paste up to 4 keys separated by commas. When one hits its limit the next one is used.

### Team look
Mode (light/dark), style, palette, accent. Turn on **Lock** to force it for everyone; their own look controls are then disabled.

### Content
- Skip reasons list (one per line).
- Daily goal and task interval.
- **Lock** forces goal and interval for everyone and greys out their inputs.

### People
Table of everyone with balance. Open a row to:
- Give or take Aura (a reason is required).
- Give an item.
- Reset today's spins.
- Mute or unmute in chat (muted users cannot post; the rules also block them).
Each action sends that person a notice.

### App health
- **Team banner** at the top for everyone (they can close it for the session).
- **Maintenance screen** for everyone except admins.
- **Reload everyone now**: open Aura windows reload about 10 seconds later (later if someone is typing). Use it after a deploy.

## Aura levels (Admin > Aura > Levels and effects)
- 1 to 8 levels. Add level adds one after the last; X removes one. Each needs more tasks than the one before.
- Per level: name, tasks in a day, Aura (max 5,000,000), colour, intensity, effect (Flames, Storm, Gold rain, Galaxy, Petals), emblem, seconds, message, shake, flash, lightning, light rays.
- Preview shows it on your screen only. Save levels sends it to everyone.
- Add new levels at the end of the day list, not in the middle, so nobody gets a level twice that day.

## Shop admin (Admin > Shop)
- **Packs > Add background**: pick a video, GIF or image. The appraiser fills name, description and price and suggests a look. "Name and price again" redoes it.
- Optional Gemini: paste a key in the appraiser. It is saved only in this browser (`aura.ai.key`), never in Firestore.
- Deleting an item or pack refunds every buyer automatically (what they paid, or the current price for old buys) and sends them a notice. Running it twice does not pay twice.

## What the admin still cannot change from the app
New pages, new item types, layout changes, rules changes. These need a code update.

## Safety notes
- Aura gains from spins, games and badges are limited by the rules but not checked by a server. A modified browser could still cheat small amounts. Fully closing this needs Cloud Functions (paid Blaze plan).
- Keep the admin email list short. Admin status comes from `ADMIN_EMAILS` in `index.html` and from the rules.

## Games (v5.61)
Control Center > Economy > Type Sprint / Daily Word. Change numbers, tick which twists can roll, then Preview on my screen or Publish to everyone. Daily Word twists are picked from the ticked list by date, so everyone gets the same one. Turning a game off: Features > Type Sprint / Daily Word.

## Games (v5.71), Control Center > Economy
- **Games: daily cap**: most aura one person earns per game per day; after play 3 a game pays the "after play 3" rate until "from play", then the "then pays" rate.
- **Daily Word**: shortest/longest word, guesses, word set (Easy, Work, Both), your own words (space separated), "use only my own words", pick the word for a day (`2026-12-20 HAPPY`, one per line), Endless Words on/off, hints per word, hint cost (% of that word's reward), free hints. A change starts with the next word; a word already started keeps its settings. If the team finds it too hard: 4-5 letters, 7 guesses, Easy words, Head start on, Hard mode off.
- **Type Sprint**: word difficulty (Easy = short words).
- **Reason Match**: wrong pair costs seconds.
- Note: if you published Economy settings before v5.71, Hard mode and Five tries may still be ticked: untick them for an easier word.
