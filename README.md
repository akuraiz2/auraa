# Aura

Task capture, team feed, chat and rewards for the labeling team. Runs on Netlify with Firebase Auth + Firestore and Google Drive backup.

The **source** is split into small files under `src/`. The **build** stitches them back into the one `index.html` the team has always deployed, so deploys, the service worker and Netlify settings do not change.

## Commands (Node 20+, no packages to install)
| Command | What it does |
|---|---|
| `npm run dev` | Live preview on http://localhost:5173. Edit anything in `src/` and the page reloads. |
| `npm run build` | Writes `dist/` (index.html + sw.js + manifest.json + _headers). |
| `npm run check` | Build, then make sure every script parses and every CSS file has balanced braces. |
| `npm test` | Build, then run all Playwright tests in `tests/regression` against `dist/` with a fake Firebase. |
| `npm run release` | Build + check + all tests. Run this before every deploy. |
| `node tools/bump.mjs 5.41` | New version: login label, Settings label, `sw.js` cache name, package.json. |

## Deploy
1. If data or permissions changed: publish `firestore.rules` in Firebase console > Firestore > Rules **first**.
   For Realtime Database rules: Firebase console > Realtime Database > Rules, paste `database.rules.json`, Publish.
2. `npm run release`, then merge to `main`. Cloudflare builds and deploys it.
3. Admin > Control Center > App health > "Reload everyone now".

Hosting: Cloudflare Workers (project `auraa-rksaa`, config in `wrangler.jsonc`) builds from GitHub on every push to `main` (build `npm run build`, deploy `npx wrangler deploy`). Pull requests get preview links. Add the site address to Firebase Authentication > Authorized domains and to the Google OAuth client's Authorized JavaScript origins.

## Folder layout
```
src/
  index.html            the page skeleton: lists every part in load order with @@include(...)
  html/                 markup: header, splash, login, overlays, fab, views/*, settings/*
  styles/               CSS in cascade order: 01-base, app/01..15, effects, releases/v530, v540-*, admin
  js/
    boot/               splash (runs before sign-in)
    app/                main app sections 00-12 (config, storage, UI engine, auth, state, capture, dashboard, admin, events...)
    feed/               Team Feed board + "Together" (sky, thanks, moments, profiles, photo safety)
    chat/               team chat, media, image viewer, chat admin
    aura/               levels, frames, shop, spin, cursors, game, achievements, loadouts, packs, appraiser, refunds
    addons/             small stand-alone modules (comfort, prefs sync, bg match, quick guide, ...)
    platform/           AuraApp (config/app), Control Center, AuraFX
public/                 sw.js, manifest.json, _headers (copied to dist/ as is)
tests/                  harness (fake Firebase), regression tests, fixtures
tools/                  build, serve, check, bump
docs/                   project docs (rules, code map, data model, economy, design, changelog, admin guide)
firestore.rules         paste into Firebase console
```

## How the build works (important)
`@@include(path)` on its own line is replaced by that file. Nothing else changes: the files under `js/app`, `js/feed`, `js/chat`, `js/aura` are **one script** cut into pieces, so they share one scope exactly like before. Keep pieces in the order `src/index.html` lists them. A piece does not have to be valid on its own (an IIFE can start in one file and end in another), but every CSS file is kept brace-balanced.

## Adding things
- New feature module: a new file in the right folder, an `@@include` line in `src/index.html` (or in the parent file), export one global (`window.AuraXxx`).
- New CSS: a new file in `src/styles/releases/` (for example `v541-xxx.css`) included in the release `<style>` block. Grep the class names first; two clashes have happened before.
- Docs to update every release: `docs/07-AURA-CHANGELOG.md`, plus `02` (code map), `03` (data), `04` (economy) when they change.
