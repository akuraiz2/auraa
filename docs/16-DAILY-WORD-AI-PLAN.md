> **SUPERSEDED by docs/18-FINAL-GUIDE.md. Background only. If this disagrees with 18, follow 18.**

# Daily Word upgrade: word banks, categories, clues, Gemini (plan, decided 16 Dec 2026)
Read with 01 (incl. "Admin control"), 02, 03, 04, 07, 11. Nothing here is built yet.

## Reaksa's decisions (16 Dec)
| Question | Decision |
|---|---|
| Admin control | Every player-side part below has Control Center settings, built and tested in the same release. |
| Phnom Penh category | Renamed **Cambodia**. **Easy, well-known words only**: English words about Cambodia (MEKONG, ANGKOR, TEMPLE, PAGODA, MONSOON, RICE, MANGO, LOTUS) + very common Khmer words in Latin letters the whole team knows (AMOK, RIEL, TUKTUK, KAMPOT, NOM?). No rare or debated spellings. |
| AI | **Gemini** (free tier, key from Google AI Studio). Free tier note: Google may use free-tier prompts to improve its products, so only word-list prompts are sent, never user data. |
| Clue hints | **Not too obvious.** A nudge, not the answer (rules below). |
| Names (THANOS, GROOT) | Default: allowed in MCU & Movies only. Admin toggle. |
| Category of the day | Default: rotates by itself. Admin can pin weekdays ("MCU Friday"), schedule dates, or set a weekly theme. |
| Team Raid | Its own phase after the word phases, focused only on it, visual polish at the end (see `15-GAMES-ENDLESS-AND-TEAM-RAID.md`, Phase R). |

## Correction (16 Dec, Reaksa): players choose
Category and difficulty are the **player's choice**, not only admin's.
- **Daily team word:** stays ONE shared word for everyone (category of the day from the admin rotation/schedule). Shows its category and level.
- **Word Ladder / endless:** before playing (and any time between rounds) the player picks **category** (chips: All + each category admin offers) and **difficulty** (Easy / Medium / Hard / Mixed). Remembered per player (saved in `auraGames`, synced across PCs). Changing it mid-climb restarts the ladder at step 0 (say so in one line).
- **Harder pays more** so not everyone picks Easy: reward multiplier per level (admin, defaults Easy 100%, Medium 125%, Hard 150%, Mixed 120%). Daily Aura cap unchanged.
- **Admin decides the menu, players decide the order:** which categories and levels are offered, the default pick for new players, the multipliers. Admin does not force a player's pick.

## Clue rules (what "not too obvious" means)
- Never the word, part of it, a rhyme, a translation, or its letter count / first letter.
- No dictionary definitions. Hint at a use, a place, a habit, a feeling, or a famous moment. 2 to 6 words.
- The easier the word, the vaguer the clue.
- The clue unlocks only after N wrong guesses (admin, default 2) and costs more than a letter hint (admin, default 35% of the reward).

| Word | Too obvious (don't) | Good |
|---|---|---|
| TIGER | Big striped cat | Never changes its pattern |
| CLOCK | Tells the time | Always running, never leaves |
| MANGO | Yellow tropical fruit | Sticky rice's best friend |
| MEKONG | Big river in Cambodia | Starts in Tibet, ends in the sea |
| THANOS | Purple Marvel villain | Collects six, snaps once |
| PIZZA | Italian food with cheese | Round, sliced into triangles |

## Phase W1: categories, banks, clue hint, fun fact (no rules change)
**Word bank (built in, reviewed by Claude Code):** `src/js/aura/data/word-bank.js`
- Entry: `{ w, cat, lvl: "e"|"m"|"h", clue, fact }`. A-Z only, 4 to 8 letters.
- Categories: General, Animals, Food, Cambodia, MCU & Movies, Sports, Tech, Work (labelling). About 150 to 250 words each.
- Level: from length, how common, tricky letters (J Q X Z, double letters). Cambodia is mostly Easy.
- Fact: one short true sentence, safe for work. Check every fact; drop the word if unsure.
- Bad-word filter + no near-duplicates (same root, plural of another word).
- Admin additions and retirements live in `config/wordbank` (config is admin-writable already, so no rules change). If a new path is needed: stop and ask.

**Picking words:**
- Daily team word: category of the day → that category's words shuffled with a fixed seed per cycle; day N takes item N. **No repeat until the whole category is used**, same word for everyone, no writes needed. Retired words are skipped.
- Category of the day: rotation list (admin order) → pinned weekdays → dated schedule → weekly theme (later rows win).
- Word Ladder: a category picker (All + the categories admin turns on). Steps keep today's length rule.

**Player side:**
- Category chip above the board ("Today: Animals").
- **Clue hint** button: locked until N wrong guesses, then shows the clue; costs the clue %. Counts as a hint for the grade.
- **Fun fact** card after the game (win or lose), with the fact.
- Free letters and paid letter hints stay as they are.

**Admin (Control Center > Economy > Daily Word card, plus a new "Categories" section):**
- Categories on/off, rotation order, weekday pins, dated schedule, weekly theme.
- Level for daily word and for Ladder (Easy / Medium / Hard / Mixed).
- Clue: on/off, unlock after N wrong guesses, cost %. Fun fact on/off. Names allowed per category.
- Preview: the next 7 days' categories (word hidden, "Reveal" button for admin).
- Publish warnings (`checkDraft`): a category with too few words left, clue cost ≥ 100%, no category on.

**Tests (new p36):** no repeat over a full cycle; schedule beats rotation; retired word skipped; clue locked then unlocked at N; clue cost math; fact shows after win and loss; ladder category filter; every admin field changes the game.

## Phase W2: Word Lab (admin) + Gemini generate (no server)
- Admin page "Word Lab": search, filter by category and level, edit clue/fact/level, retire, restore, add.
- **Generate with Gemini:** admin pastes a Gemini key (kept in that browser only, same as the Appraiser). "Generate 40 more" for a category → automatic checks (A-Z, length, not in bank, not near recent, bad-word list, clue rules) → a second Gemini pass rates commonness, spelling, level, and clue obviousness → admin ticks and approves. Approved words go to `config/wordbank`.
- Word stats: solve rate, average guesses, hardest words this week. Level adjusts from play (admin switch): Easy words most people fail move up.
- Model: newest free Flash model; admin can change the model name.

## Phase W3: server-checked guesses (later, rules change)
- A Cloudflare Worker route on the existing `rksaa` Worker holds the answers and returns green/yellow per guess, so answers can't be read from the browser (fixes audit item 16 for words). Gemini key as a Worker secret, so "Generate" works for any admin.
- Needs: Firestore rules change (ONE full rules file) + `wrangler secret put GEMINI_KEY` on Reaksa's PC.

## Order
W1 → W2 → Team Raid (Phase R, own phase) → W3. One version per step, screenshots for Reaksa, "Push to main?" before merging.
