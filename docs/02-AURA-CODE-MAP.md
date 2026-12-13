# Aura code map (v5.40)

Since the v5.40 restructure the source lives in `src/` (about 90 files). `npm run build` stitches them into one `dist/index.html` (about 1.9 MB, CRLF), which is what gets deployed. **Edit files in `src/`, never `dist/`.** `src/index.html` lists every part in load order; that list is the table of contents.

## Where things live
| Path | What |
|---|---|
| `src/index.html` | Page skeleton + the ordered `@@include` list (styles, markup, scripts) |
| `src/html/header.html`, `splash.html`, `login.html`, `fab.html`, `overlays.html` | Top bar, entrance splash, sign-in, floating buttons, modals/toasts roots |
| `src/html/views/*.html` | Capture, Dashboard, Team Feed, Admin markup (Shop is drawn by JS into `#shop-page`) |
| `src/html/settings/drawer.html` + `panel-*.html` | Settings page and its 4 panels |
| `src/styles/01-base.css`, `app/01..15-*.css` | Base + app CSS in cascade order (history order; later files win) |
| `src/styles/effects/aurafx.css` | `#aurafx-css` (v5.20 animations). Never name anything `aura-fx`: that id is the level moment |
| `src/styles/releases/` | Per-release CSS: `v530-classic-moments.css` (`#aura530-css`), `v540-spin-reveals.css`, `v540-overdrive.css`, `v540-team-feed.css` (`#aura540-css`) |
| `src/styles/app/14-legacy-vault.css` | Old Relic Vault CSS, unused since v5.00: safe to delete after a check |
| `src/js/app/00..12-*.js` | The main script, SECTION 1-9 + notifications + profile photo (one scope with feed/chat/aura) |
| `src/js/sync/cloud-sync.js` | v5.50 `AuraSync`: queue + recent log in Realtime Database. Hooks: end of `persistDrafts()` → `AuraSync.queueChanged()`, end of `persistLog()` → `AuraSync.logChanged()`, sign-in → `start()`, sign-out → `stop()`, `AuraApp.applyFeat` → `check()`. `mergeFromRemote` skips Drive drafts while `AuraSync.owns()` |
| `src/js/feed/`, `src/js/chat/` | NOTES & HELP board, Team Feed "Together", media, image viewer, chat admin, team chat |
| `src/js/aura/01..17-*.js` | The Shop IIFE cut by feature: levels/Overdrive, frames, shop core, spin, mythic cursors, Reason match, achievements, loadouts, new items, gift + shop page, shop admin, team helpers, navbar fx, packs, appraiser, refunds, admin page. `01` opens the IIFE and `17` closes it |
| `src/js/addons/` | Late stand-alone modules, each its own `<script>` |
| `src/js/platform/` | `AuraApp` (config/app), Control Center (`AuraCC`), `AuraFX` |
| `public/` | `sw.js` (CACHE_NAME), `manifest.json`, `_headers` |

## Main script sections (anchor = the comment text, now one file each in `src/js/app`, `feed`, `chat`, `aura`)
| Anchor | Contents |
|---|---|
| `SECTION 1: CONFIG & CONSTANTS` | `firebaseConfig` (project `aura-2323z`), `SKIP_REASONS` (~13076), `STORAGE_KEYS` |
| `SECTION 2: STORAGE & DATABASES` | localStorage wrappers, IndexedDB `LogDB` (work log), Drive backup |
| `SECTION 3: UI ENGINE & VISUALS` | theme, palettes, styles, `toast()` |
| `SECTION 4: AUTH & USER SESSION` | Google sign-in, user doc load (sets `window.__chatMuted`) |
| `SECTION 5: GLOBAL STATE & UTILITIES` | `state`, `el[...]` element cache, `tzDateKey()` |
| `SECTION 6: CAPTURE & QUEUE LOGIC` | Capture card, queue, Copy & Log, daily goal (`goalPrev` / goal reached notice), Phase B reason library (`learned reasons + comment snippets`) |
| `SECTION 7: DASHBOARD & CHARTS` | Dashboard ranges, log history rows, pagination, inline edit, change history |
| `CROSS-PC SAFETY` | New-PC guard, merge hardening, SaveGuard |
| `SECTION 8: ADMIN DASHBOARD (FIREBASE)` | Admin tabs; `ADMIN_EMAILS` (~25075) |
| `SECTION 9: EVENT LISTENERS & BINDINGS` | Wiring, keyboard shortcuts (Alt+L, Alt+R, Ctrl+K), tour, feedback |
| `NOTES & HELP` | Team board (Firestore `board`), shift note. `render()` hands thanks/moment posts to `AuraTeam.card()`, shows the best answer (`tg-best`), hides `held`/`hid` posts from everyone but the author and admins. `ask()` calls `AuraTeam.compose()` (thanks / look) and `AuraTeam.scan()` (photo check) |
| `v5.40 TEAM FEED "TOGETHER"` | `AuraTeam`: sky + moon (`paintSky`), side panels (`paintSide`), chest (`chest`), payouts via `AuraShop.payOnce`, moments (`moment`), thank-you composer (`paintExtra`, `compose`, `posted`), profiles (`prof`, `editProf`), handover (`hoOn`, `hoSave`), presence listener only while the feed is open, photo safety (`nsfw`, `scan`, `warm`) |
| `MEDIA (v3.64)` | `AuraMedia`: chat photos/GIFs as small Firestore docs |
| `IMAGE VIEWER (v3.73)` | Gallery, zoom, loupe |
| `v3.74 CHAT & MEDIA ADMIN` | `config/chat` controls |
| `TEAM CHAT` | `chat`, `chatLog`, presence, mentions; blocks send when `__chatMuted` |
| `NOTIFICATIONS` | `AuraNotify`: bell, `inbox/{email}`, `announce/current` |
| `AURA  (daily levels` | **Shop IIFE** (~28143-30380). Starts with the level system: `DT` defaults, `LV_MAX` 8, `LV_FX` effects, `LV_EM` emblems, `norm()`, `check()`, `altSprite()`, `flames(cv, {mode})` canvas engine, `show(idx, t, real, list)` the v5.40 Overdrive moment (`#aura-fx.od`), `levelOf()` maps any level count to ring frame 1-3. Admin editor: `fillSettings()`, `lvRender(list)`, `readAll()`, `[data-lvadd]`, `[data-lvdel]`. See below |
| `PROFILE PHOTO REFRESH` | Drive "about" photo check |

## Shop IIFE (inside `AURA  (daily levels`)
| Anchor | What |
|---|---|
| `v3.98 Daily Spin` | `W_TIERS`, `W_SEG`, `W_PAID`, pity, `ecoSync()` (also Reason match settings), `wAvail()`, `wRoll()` (Mythic = a mythic cursor you don't own), `wSpinNow()`, `wAnimate()` (wheel or `reelGo()`; posts a good-drop moment), v5.40: `spinView()`, `wheelSvg()` neon segments, `neonHTML()`, `reelHTML()`, `reelFill()`, `reelGo()`, `W_TC` tier colours. `MYTHS`/`MYTH_ID`, `Comet` canvas engine (trail + click per cursor), `curUse()`, `cometTry(id)` |
| `v4.01 Reason Match` | Memory game. `RM_MS`, `RM_N`, `RM_PLAYS`, `RM_HINT`, `RM_EASY` come from `config/app.eco.game`; `rmMult(p)`, `rmPeek()` |
| `v4.02 Achievements` | `achDays()`, `achStreak()` (one shield), badge list, `achClaim()` |
| `v4.02 Loadouts` | 3 looks in `auraLoad` |
| `v4.09 New items, wishlist` | `aura.seen.items`, `auraWish`, 15 s preview |
| `v5.00 thank-you gift` | 100K one-time gift, `auraGift.vault_bye_v5` |
| `const CATS = [["spin"` (~28325) | Shop page menu: spin, ach, game, load / ring, nav, chat, me |
| `function drawPage` | Draws the HUD Shop page (`hc-*` classes). `tierOf()` = rarity from price |
| `openInventory(` | Opens Shop (`asPage` true = full page in `#view-shop > #shop-page`) |
| `const PK_PROMPT` | AI cosmetic pack prompt (copy in `10-AURA-COSMETIC-PACK-PROMPT.md`) |
| `v4.10 Appraiser` | `apGrab`, `apMeasure`, `apScore`, `apName`, optional Gemini |
| refund functions | `refundPlan`, `refundRun`, `refundGate` |

Exports: `window.AuraShop = {payOnce(key, amt), mine(), item(id), look(id, pic), bg(id), items, comet, open, page, go, pkCheck, ...}`, `window.__invDraw()` (redraw Shop), `window.AuraAch`, `window.AuraFrame`, `window.AuraTiers`.

## Late add-on modules (small scripts after the main one)
| Anchor | Global | What |
|---|---|---|
| `v3.90 phone mode` | - | `html[data-phone="1"]`: sign-in + chat only |
| `v4.04 Background colour match` | `AuraBgMatch` | Samples `#pgbg`, sets `--accent` etc. |
| `v4.08 Comfort + Motion + custom accent` | `AuraComfort` | UI size (`zoom`), contrast, sticky, accent |
| `v4.11 Personal settings follow your account` | `AuraPrefs` | Syncs `auraPrefs` field |
| `v5.10 Control Center` | `AuraApp`, `AuraCC` | `config/app` runtime + admin UI |
| `v5.20 AuraFX` | `AuraFX` | `reveal({tier, label, name, sub, icon, kind, act})` (v5.40: Decrypt template, Holo card for Mythic), `burst()`, `plus()`, `roll()`, `snap()`, `goal()`, `level()` |

Other globals: `AuraConfirm` (confirm dialog), `AuraNotify`, `AuraMedia`, `AuraGuide`, `AuraSplash`, `AuraSys`, `AuraView`, `AuraSmil` (pauses SVG animation), `AuraChatCfg`.

## AuraApp (Control Center runtime)
- `AuraApp.feat(k)`: is a feature on for me? Keys: shop, spin, game, ach, load, chat, bgmatch, comet. Values "on" / "off" / "me" (admins only).
- `AuraApp.eco()`: odds, paid, perTasks, maxFree, pityL, pityM, gameMax, gameMult, game{secs, pairs, plays, hint, easy}, spinView, ach{id:reward}.
- `AuraApp.team()`: goal, chest, ms[], thx, thxMax, chain, alerts[], photo, hold.
- `look`, `content`, `health` are applied automatically (`applyLook`, `applyContent`, `applyHealth`).
- `AuraApp.preview(draft)` applies on the admin's screen only.

## Views and DOM
- Top tabs `#tab-<name>` -> `#view-<name>` (capture, dashboard, shop, admin, ...).
- Admin tabs: `[data-admin-tab="..."]` -> `#admin-panel-...` (Control Center = `control`, root `#cc-root`).
- Settings is a full-screen HUD page with `data-appage` groups (look, effects, comfort, ...).
- `html` attributes: `data-theme`, `data-style`, `data-hud`, `data-perf`, `data-phone`, `data-hc`, `data-nosticky`, `data-novid`, `data-nochat`.

## v5.60 files
| File | What |
|---|---|
| `src/js/aura/16v-void-guard.js` | `AuraVoid.preview/settle/regain`: takes back level Aura + used free spins when a task is voided |
| `src/js/aura/16w-type-sprint.js` | Games core (`gmCommit`, `gmFx`, `users.auraGames`) + Type Sprint |
| `src/js/aura/16x-daily-word.js` | Daily Word + `window.__gameMount` (called after each Shop draw) + `window.AuraGames` (test hook) |
| `src/js/app/07-dashboard.js` `voidStats()` | reverses skip reasons, dailyLogs, activity row on void / undo |
| `src/styles/releases/v560-games.css` | game boards (dark arena), void flag |
| `src/styles/releases/v551-polish.css` | low-end mode + layout fixes |
