# Daily Word upgrade: AI word banks (idea, saved 15 Dec 2026, not started)

Reaksa's idea: AI keeps the Daily Word fresh (never the same cycle), with categories (General, MCU, Animals, Phnom Penh, ...) that work with difficulty levels. Words are checked by AI before they enter the game.

## Shape
- Word bank, made in advance (not live): each word has category, difficulty score, short clue, fun fact, used date. No repeat until a category is used up; refill when low.
- Quality gate: AI writes a batch -> automatic checks (A-Z, length, not in bank, not like recent words, not on a bad-word list) -> second AI pass rates commonness, spelling, difficulty -> admin approves (untick to drop).
- Categories: General, Animals, Food, MCU and Movies, Phnom Penh and Cambodia (MEKONG, TUKTUK, AMOK, KAMPOT, PAGODA, RIEL, ANGKOR), Sports, Tech, Work. Admin can add more (e.g. "Christmas week").
- Difficulty Easy/Medium/Hard from length, commonness, tricky letters (J Q X Z, repeats) and real play data; words move level if most people fail or solve them fast.
- New: clue hint (costs part of the reward), fun fact after the game, category of the day, Word Ladder by category, weekly theme, word stats for admins.

## Tech options
1. No server (simple): banks live in app config; console users can still read answers (as today).
2. Cloudflare Worker: bank stays on the server, the Worker scores guesses (answers never reach the browser, fixes audit item 16), and refills categories with AI on an admin button. Needs an AI key on the server and a rules change.

## Phases
1. Categories + difficulty, first banks (150-300 words per category, clue + fact each, reviewed), no repeats, clue hint, fun fact, category of the day, admin settings. No rules change.
2. Admin "Word Lab": review, approve, edit, retire words; word stats; difficulty that adjusts from play.
3. Worker: server-checked guesses + "Generate 50 more" with AI. Rules change + one-time setup.

## Open questions for Reaksa
1. Phnom Penh category: English words, Khmer words in Latin letters, or both?
2. Names (THANOS, GROOT) allowed in MCU-type categories?
3. Daily team word category: rotate by itself, or admin picks?
4. Phase 3 AI: Cloudflare Workers AI (cheapest, weaker) or Claude API (better words, small monthly cost)?
