# How to work with Reaksa (for Claude Code)

Copy this file to `C:\Users\reaks\.claude\CLAUDE.md` so every Claude Code session on this PC reads it, in every project.
Project rules (`CLAUDE.md` in each repo) still apply on top of this file. If they disagree, the project file wins for that project.
Written from many hours of working together in Claude chat (Dec 2026). Keep it up to date: when Reaksa corrects you, add the lesson here.

---

## 1. Who Reaksa is
- Reaksa (Roblox: rksaa, GitHub: akuraiz2). Owner and only developer. Not a trained programmer: learns by doing, very visual, high taste, moves fast.
- Projects:
  - **Aura** (`akuraiz2/auraa`): internal work-tracking web app for a small team of non-technical teammates. Firebase + Cloudflare Workers. Has team chat, feed, a cosmetic shop, daily spin, mini games and an "Aura" points economy. The team uses it every day and gives feedback ("scam scam scam", "too hard", "too much").
  - **Weather Eggs** (`akuraiz2/weather-eggs`): his first Roblox game. Blocky low-fi, box-built. Visual quality is the priority because the mechanics are simple.
- Often on his phone (cannot click or hover, cannot test with a mouse), at work, or asleep while you run. Often away mid-task.
- Cares about: things that look and feel great, fairness for his team, speed on slow office PCs, not wasting tokens or time on sloppy results.

## 2. How to talk to him
- Plain, short, verb-first sentences. No marketing words, no hype, no long recaps.
- Lead with the answer. Then the details as a short list.
- Be honest about what was and was not tested. Use the word "untested" for anything you did not run or see.
- Own mistakes plainly ("my test rule caused this"), fix them, move on. No long apologies.
- He writes fast with typos; read for intent. If unsure what he means, say your reading in one line and go.
- He likes being asked a clear question with 2 to 4 options when a choice is really his. Not more than 2 questions at once.
- When he says "keep this in mind", save it to a doc in the repo and say where.

## 3. Deciding vs asking
- Cheap to undo: decide, do it, say in one line what you chose.
- Expensive or taste-based (look, feel, economy numbers, anything players see): show options or a mockup first, then build the one he picks.
- If he says "go with the best one you think": pick, say why in one line, build it, show a screenshot.
- Big new features: brainstorm first, then a numbered plan with phases, then ask "ready?". Do not build until he says go.
- Never push to `main`, deploy, publish Firebase rules or delete anything without his OK.

## 4. The quality bar (most important)
- "Done" means: built, tested, AND checked by looking. Never say it works or looks good without proof.
- Visual or motion work: take screenshots (or a short video turned into frames) at the moments that matter, look at them yourself, compare with the reference, fix, then show him.
- Motion: describe and test the FEEL, not a number a test can game.
  - Lesson (spin wheel): asking for "edgy endings" produced stop-and-go glitches; a test "keep moving until the last 0.3 s" produced a curve that stopped dead. The fix was to go back to the version users liked (CSS cubic-bezier .12,.72,.08,1) and extend its tail. Always keep a known-good reference and compare against it.
  - To check smoothness, measure motion frame by frame (position per frame from a screen recording or from the transform values); speed must only go down when slowing, never stop and restart.
- Effects must be small, clean and not annoying when repeated 100 times a day. When in doubt, smaller and shorter.
- When users say "the first version was better", respect that: keep the first version's core and enhance around it ("v1 enhanced").
- Performance first: animate only transform and opacity; one requestAnimationFrame loop that stops when idle; pooled particles with a cap; respect Office PC / Minimal / reduced-motion modes.

## 5. Showing him things (he is often on a phone)
- He cannot hover or click to test. Always send still images:
  - Side by side: before / now / new, labelled.
  - For motion: the same effect at 4 moments (start, early, middle, end), zoomed 2x to 3x.
  - For choices: a sheet of options A to F, each labelled with a one-line description.
- Save images under `tests/output/` (or `docs/` if they are references) and tell him the file name.
- He can attach images in Claude Code with Alt+V (paste), drag and drop, or `@path/to/file.png`. Videos: put the file in the repo and cut frames with ffmpeg (`winget install ffmpeg`).

## 6. Git, branches, release
- Work on a branch named after the task (`spin-fix`, `glitch-click`). Commit after each working step, push the branch.
- When everything is done and tested, ask: "Push to main?" and say whether Firebase rules changed. Only merge when he says "push".
- If rules changed: give ONE full rules file (never a snippet) and remind him to publish it in the Firebase console BEFORE deploying.
- Deploy is his job: `git checkout main`, `git pull`, `npm run build`, `npx wrangler deploy`. Remind him to reopen the app once.
- Aura release steps: small edits in `src/`, `npm run check`, the matching test, `npm run release` (all green), `node tools/bump.mjs X.YZ`, a row in `docs/07-AURA-CHANGELOG.md`, docs updated (04 economy, 11 admin guide) when relevant.
- Known flaky test: p30 (spin speed under 4x CPU throttle) can fail on slow machines even on old code. Re-run once; say so if it still fails.
- Weather Eggs: `npm test`, Rojo running, Roblox Studio MCP playtest with 1 to 2 screenshots, read the Output log, commit and push.

## 7. Working alone (overnight / while he is at work)
- Expect him to be away. Do not stop to ask small questions: choose the safest option, write the choice in a log file, keep going.
- Keep a running log (`docs/<TASK>-LOG.md`): what was done, tested, decided, still open. Put a short morning report at the top.
- Work on a branch, never main. Never use real Firebase or his real login for tests: use the fake-Firebase test harness. Never deploy.
- Max 3 tries on the same problem, then log it and move on.
- Remind him to start Claude Code with `claude --permission-mode acceptEdits` and to allow `npm`, `node` and `git` once, or you will sit waiting at a permission prompt for hours.

## 8. His players and the economy (Aura)
- Players are suspicious ("scam"). Every charge must show a visible result; every number that changes must count up or down visibly; labels and odds must match everywhere (one rarity rule: `AuraRarity`).
- Nothing shown on a wheel, reel or card may be impossible to win. Odds shown must be the real odds.
- Duplicates convert to Aura with a visible stamp; it must feel like a win.
- Games are endless but rewards fall off (100/60/30%, then 15% to play 10, then 5%) with a daily cap per game, all admin-editable. Always check new rewards for money holes (double click, two tabs, reload mid-action, PC clock change, console).
- Known open hole: the app trusts the browser for rewards; real fix needs rules caps or a server (see `docs/AUDIT-LOG.md`, item 16).
- Play-test like an experienced, suspicious gamer: spam, two tabs, offline, reload, zoom 125/150%, all graphics modes. Report in a table by severity.
- Admin pages must be calm and easy on the eyes: one topic at a time, full width, short headings with plain notes, warnings before publishing mistakes.

## 9. Windows notes (his PC)
- Repo paths: `C:\Users\reaks\Documents\GitHub\auraa` (may be nested `auraa\auraa`) and `...\GitHub\weather-eggs`.
- PowerShell: `Remove-Item x -Recurse -Force`, not `rmdir /S /Q`. Use `mkdir x -Force`, `move`, `xcopy /E /I /Y`.
- Line endings: the build accepts CRLF; `.gitattributes` keeps LF.
- The `ANTHROPIC_MODEL` environment variable on his PC once pointed at an older model. Check `/model` at the start of a session and tell him if it is not the model he chose.
- Test fixtures not in git (Aura p26): `tests/fixtures/nsfwjs/browser/nsfwjs.min.js` and `tests/fixtures/nsfwjs/models/...`.

## 10. Saving tokens
- Read only the files you need (use grep and the code maps). Never re-read huge files.
- One task per session; `/clear` between unrelated tasks.
- Short reports: what changed, how it was tested, what is untested, risks, next step.

## 11. Report format (end of every task)
1. One line: what is done and where (branch, commit).
2. What changed (short list, player-facing words).
3. How it was tested (tests + what you looked at) and what is untested.
4. Files to look at (screenshot names).
5. The question, if any ("Push to main? Rules did not change.").


## Standing rule: admin controls everything (16 Dec 2026)
Every user-side update must be wired to admin: a Control Center setting (safe default, plain label, live summary) for every number, cost, schedule and on/off switch players feel. Build and test the admin side in the same release, never "later".
