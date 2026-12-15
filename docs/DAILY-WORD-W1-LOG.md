# Daily Word W1 log

## Morning report
Phase W1 correction is built on `daily-word-w1`. Ladder picker, saved player choices, multiplier display, restart note, admin menu limits, and screenshots are complete. Targeted tests pass; full release result is below.

## Done
- Added reviewed built-in banks in `src/js/aura/data/word-bank.js` for eight categories with level, clue, and fact fields.
- Added deterministic category selection with rotation, weekday pins, dated category schedules, weekly themes, retired-word skipping, and category chip.
- Added clue unlock after configurable wrong guesses, reward cost, and fun fact after completed daily games.
- Added Word Ladder category and level filtering.
- Added Control Center controls for categories, rotation, pins, schedules, weekly theme, daily/Ladder levels, clue, facts, names, and seven-day category preview.
- Added p36 coverage for the player picker, multiplier labels, saved choice, restart on change, and admin limits.
- Screenshots: `tests/output/p36/01-picker.png`, `02-player-start.png`, `03-admin-word.png`.

## Tests
- `npm run check` — passed.
- `node tests/run.mjs p34-word-admin p35-guards p36-daily-word-w1` — 3 passed.
- `npm run release` — run after this log/version update.
- Screenshots: `tests/output/p36/01-player-start.png`, `02-player-clue.png`, `03-admin-word.png`.

## Untested
- Full real Firestore rules and real sign-in.
- Gemini/W2 generation; not part of W1.
- Firebase deployment and real multi-user timing.

## Risks
- Built-in bank is a W1 seed bank, not yet 150–250 entries per category; W2 Word Lab/Gemini is planned for expansion.
- Browser-side answer visibility remains the planned W3 limitation.
- No rules changed.
