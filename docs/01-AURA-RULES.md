# Aura hard rules

Break none of these without Reaksa saying so.

## Stack (do not change)
- Single-file PWA: `index.html` (all CSS + inline scripts, UTF-8, **CRLF line endings**) + `sw.js` + `manifest.json` + `_headers`.
- Hosted on Netlify (drag and drop, no build step). Firebase Auth + Firestore (free Spark plan, no Cloud Functions). Google Drive per-user backup.
- Firebase compat SDK 10.8.0 from gstatic. **No new libraries, no frameworks, no bundler.**
- Free tools only.

## Admin control (Reaksa, 16 Dec 2026)
- **Every user-side feature is wired to admin.** Anything players see or earn (games, rewards, costs, hints, categories, timers, schedules, on/off) gets a setting in Control Center with a safe default, a short label, and a live summary. No hard-coded tuning numbers in user code. A feature is not done until its admin controls are built and tested.

## Users and hardware
- Teammates are non-technical and use a mouse (do not depend on keyboard-only or touch-only flows). The average PC is a low-end Windows 11 office laptop (about 4-core i5 class, integrated graphics). Phones only use sign-in + team chat (phone mode).
- **Never mention admin features to standard users** (no "ask your admin", no admin wording in their UI). Admin UI is hidden by `ADMIN_EMAILS` + rules.

## Words and look
- Fonts: **Inter** (UI), **Outfit** (titles/numbers), **Kantumruy Pro** (Khmer).
- Wording: short, plain, verb-first ("Save", "Log task", "Bring back"). Buttons 2-6 words, labels at most about 12 words. Beginner friendly. No jargon, no exclamation spam.
- Icons: **Lucide-style inline SVG** (24 viewBox, stroke 1.8-2, round caps). **No emoji** in UI.
- Styles: Classic and **HUD** (`html[data-hud]`, see design system). Glass and Neo were removed and must not come back.

## Performance (low-end PCs)
- No `backdrop-filter` on lists, cards, toasts or popovers (only the single page background may blur).
- No `:has()` on `body`, `html` or `*`.
- No JS animation loops and no polling timers. A short finite `requestAnimationFrame` (under 1 s) is fine. Firestore `onSnapshot` instead of polling.
- Animate only `transform` and `opacity`. Endless CSS animations only when tiny and paused off-screen. Respect `html[data-perf]` (`auto`/`full`/`reduced` = Office PC/`off` = Minimal) and `prefers-reduced-motion`.
- New modules stay lazy: no listeners, timers or DOM until first use.

## Data safety
- Never break: balances (`aura`, `auraSpent`), ownership (`auraOwned`), purchases (`auraPaid`), equipped items (`auraEq`, `auraRing`), old cosmetic packs, the work log, the queue, Drive backups.
- Old data must still load. Add fields; do not rename or repurpose them.
- Removing an item or pack refunds buyers (existing refund flow).
- Any new Firestore write path needs a matching rule. Give the whole rules file.
- Reaksa chose: each logged task makes 3 Firestore writes (do not batch them), and `persistDrafts` is not debounced. Leave both as they are.

## Release routine
- Bump: login label `AURA vX.YZ`, Settings footer `Aura vX.YZ ·`, `sw.js` `CACHE_NAME = 'aura-app-YYYYMMDD-vXYZ'`.
- Keep CRLF. Check that every inline script compiles (`node --check`).
- Ship raw files, never zips. Update `07-AURA-CHANGELOG.md`.
- Check visual changes in dark + light, at 1366 and 1920 wide.
- Reaksa's PC sometimes cannot download files: when a change is small, also offer it as copyable text.

## Deferred on purpose (do not do unless asked)
- Renaming SC3 / AuraFill, bookmarklet compatibility changes, the Settings "Email Reaksa" -> AuraToolz link.

## Code style
- New features go in clearly bounded, commented blocks: `/* vX.YZ Feature name: one-line purpose */`.
- Modules are IIFEs that talk through `window.AuraXxx` APIs.
- CSS for a feature sits in one block with its version comment. Avoid generic class names (use a short prefix; check with grep for clashes first).

## Working style Reaksa asked for
- Low token use: grep + small windows, never the whole file; short replies.
- Big jobs: work in phases, report each phase in about 5 lines. Keep going through phases when Reaksa says "continue" or "do it till done".
- Be honest: tested / checked by reading code / untested.
- Extras ("sugar") are welcome when cheap and safe. List them as extras in the report.
