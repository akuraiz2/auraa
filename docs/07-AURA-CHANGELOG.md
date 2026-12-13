# Aura changelog

**Current release: v5.50** (13 Dec 2026). `CACHE_NAME = 'aura-app-20261213-v550'`. Firestore rules: v5.40 (unchanged). Realtime Database rules: `database.rules.json` (new).
Add a row at the top of the table for every release. Keep each row to one or two lines.

| Version | What changed |
|---|---|
| **5.50** | Cloud task sync: the queue and the last 60 days of the work log live in Firebase Realtime Database (`/u/{uid}/q`, `/u/{uid}/l/{day}`), so every PC on the same account sees the same tasks live, with no Save. 3-way merge against a per-PC base: offline edits and reloads are kept, removed or logged tasks never come back, two PCs editing at once settle on one value. Changes wait while you type in a task card. Header pill shows Synced live / Syncing / Offline · saved here. Drive stays as a backup and no longer merges the queue while sync is on. Control Center > Features > Cloud task sync = Off restores the old behaviour. SDK loads after sign-in. CSP allows `*.firebasedatabase.app`. Test harness gets a shared fake Realtime Database and `h.peer()` (a second PC); new test p27. |
| 5.40 (source) | Restructure only, no behaviour change: source split into about 90 files under `src/` (html, styles, js/app, feed, chat, aura, addons, platform) + `tools/` (build, serve, check, bump) + `tests/` (runner, harness, 23 regression tests). The build output is byte-identical to the shipped v5.40 `index.html`. |
| **5.40** | Intro cube centred. Daily spin: Neon ring wheel (A) and Prize reel (C), each person switches, admin sets the default. Reveals: Decrypt (Epic, Legendary) and Holo card (Mythic, with "Turn it on"). New mythic cursors Neon Glitch and Void Rift next to Comet Trail, each with a click effect (Supernova, data burst, collapse) and Try 15 s. Level-up "Overdrive" (admin options kept, effect styles are variants). Reason match settings (time, pairs, rewarded plays, Peek, Easy mode). Team Feed "Together": night-sky team goal + full-moon chest (+100,000 each), milestones, thank-you cards (+2,000, 3 a day), me too, pass it on, kindness chain + sticker, auto moments (level, personal best, good drop, new look, first day), best answer + save to reason library, shift mood + team weather, your week, here today, handover notes, profiles with banner, favourite looks, love the look. Good-drop alerts (admin picks rarities, people can opt out). Photo safety: NSFWJS check on the PC, review queue, report hides at once, hold every photo. GIPHY: up to 4 keys that rotate on limit. Control Center Team tab. CSP allows cdn.jsdelivr.net. Visual audit pass: reel cards show tier colours, Decrypt card frame drawn on the cut corners, reveal buttons line up, chest laid out as a column (fits 768 px high), spin page stacks below 1320 px, footer no longer covers the Shop (`.hc` class clash with the admin chart). |
| 5.30 | Fixes: intro text and art back (shop `.sp-stage` clipped it), spin hub no longer jumps, Shop page readable over busy backgrounds, name colours show on Shop cards, live preview works for items you do not own and starts at the top, blur slider now works on video backgrounds, your dim beats the item's dim, settings fade while you drag a Look slider, v5.20 style tag renamed (`aurafx-css`, it clashed with `#aura-fx`). New: Classic skin for Settings + Shop (game look only in HUD), 3D spin wheel (rim lights, gold hub, pointer pin, win glow), Comet Trail 15 s try + test mode, Aura moments 2.0 (1-8 levels, effects Flames/Storm/Gold rain/Galaxy/Petals, emblems, message, light rays, next-level bar, 3D card, letter title). |
| 5.20 | AuraFX animations: rarity reveal for Epic/Legendary/Mythic spins, ticking pointer, result glow, balance count-up, achievement claim burst + "+X", daily-goal burst, shop cards slide in on tab change, card sheen, button press. Removed the 8 px blur from page switching. Content lock greys out goal/interval. Esc on the reveal no longer closes the Shop. |
| 5.10 | Control Center (`config/app`): Features on/only me/off, Economy, Team look + lock, Content (skip reasons, goal, interval) + lock, People (adjust Aura, give item, reset spins, mute chat), App health (banner, maintenance, reload everyone), History with Bring back. Rules: `appEco`, `adminAdjust`, configurable spin limits, chat mute. |
| 5.00 | Relic Vault removed completely (about 83 KB). One-time 100,000 Aura gift for everyone (`auraGift.vault_bye_v5`). Vault rules removed. |
| 4.11 | Personal settings follow the account (`auraPrefs`). Weekly recap + Monday notice. Streak shield fix. |
| 4.10 | AI background appraiser: auto name, description, price, look preset for new video/GIF/image backgrounds. Optional Gemini. |
| 4.09 | New tags, wishlist (+ ping on deal), 15-second "Preview on my page". |
| 4.08 | Comfort tab (UI size, contrast, sticky buttons, Up next), Effects (comet, pause video), custom accent colour. |
| 4.07 | Reason library two-column layout with Capture preview. |
| 4.06 | Cosmetic engine 3: SMIL animation, more SVG parts, `k-` classes, higher limits, AI prompt "ENGINE 3". `AuraSmil` pauses animation. |
| 4.04 | Background colour match (`AuraBgMatch`). |
| 4.02-4.03 | Achievements (11) + streak with shield, Loadouts (3), Alt+L / Alt+R / Ctrl+K. |
| 4.01 | Reason Match mini game. |
| 4.00 | Approved HUD mockups built: full-screen Settings + Shop page. HUD style added; Glass + Neo removed. |
| 3.98 | Daily spin with pity + paid spins, Comet Trail mythic cursor. |
| 3.96-3.97 | Shop becomes a full page with Play + Shop groups. |
| 3.95 | Panel opacity, background blur and dim sliders. Two-tone palettes removed. |
| 3.94 | Refunds on item/pack delete (`auraPaid`, `refunds/`). |
| 3.93 | Reason library: merge keeps full sentences; per-reason order with drag. |
| 3.92 | Bug hunt: phone profile menu z-index, `_headers` no-cache. |
| 3.85 | Capture: newest task is the main card, "Up next" section, smooth flash, skipped layout grid, Classic without blur. |
| 3.84 | Capture speed: `content-visibility` on cards 4+, in-place preview. Measured with 50 tasks at 6x CPU throttle: slowest add 900-1100 -> 335 ms, slowest move 1000 -> 200 ms. |
| 3.77h-j | Removed-task tombstones (`sc3tf.qtomb.v1` -> Drive `queueTomb`); durable log write before queue removal; Capture card shows only missing fields. |
| 3.77g | "Clear saved queue" in the + menu. |
| 3.77-3.77f | Relic Vault (later removed in 5.00), performance audit, rules split for Firestore limits, toast/notification fixes. |
| 3.73-3.76 | Chat photos + image viewer, @mentions, Chat & Media admin, shop control room, Team Feed look, saved comments, splash, quick guide, help page. |
| 3.72 | CSP image fix (`data:` photos), scanner auto-add with duplicate warning + Undo. |
| 3.71 | Baseline. |
