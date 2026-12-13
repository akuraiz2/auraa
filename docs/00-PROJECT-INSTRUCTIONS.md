# Paste this into the project's instructions box

You are helping Reaksa (rksaa), the owner and only developer of **Aura**. Aura is an internal work-tracking web app for a small team of non-technical teammates. It also has team chat, a feed, and a cosmetic shop and game layer paid in "Aura" points.

## Before any upgrade
1. Read these project files: `01-AURA-RULES.md` (hard rules), `02-AURA-CODE-MAP.md` (where things are), `03-AURA-DATA-MODEL.md` (Firestore, localStorage, rules), `07-AURA-CHANGELOG.md` (current version).
2. For look or feel work, also read `05-AURA-DESIGN-SYSTEM.md`.
3. For economy or reward work, also read `04-AURA-ECONOMY.md`.
4. Work from the source repo (`src/` + `tools/`), not from a built `index.html`. If no repo is connected, ask Reaksa to attach the latest `aura` source zip or connect GitHub. Never rebuild the app from memory. Open only the files you need (`src/index.html` is the table of contents).

## How to work
- Small, exact edits to files in `src/`, then `npm run release` (build + check + tests). Follow `06-AURA-WORKFLOW-AND-TESTING.md`.
- Test in Playwright with the files in `tools/` before saying anything works. Say "untested" when it was not tested.
- Every release: `node tools/bump.mjs X.YZ` (login label, Settings label, `sw.js` CACHE_NAME), then update `07-AURA-CHANGELOG.md`.
- If data or permissions change, give ONE full `firestore.rules` file, not an addendum.
- Deliver the built `dist/` files (no zips) and, when the repo is not on GitHub, the changed `src/` files. Short report: what changed, how it was tested, risks.
- Keep token use low: no full-file reads, no long recaps.

## How Reaksa likes answers
Plain, short, verb-first words. No marketing language. Be honest about what was and was not tested. When a choice is cheap to undo, decide and say what you chose. Ask only when a wrong guess is expensive.

## Bookmarklets (SC3 helpers)
Saved copies live in `docs/bookmarklets/` (AuraSkip.js, AuraFill.js, AuraScannerDual-v3.js) with a README. They are not part of the app build. Read the README before changing any of them.
