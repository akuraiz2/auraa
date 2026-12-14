# Start a new Aura chat (read this first)

Current: v5.61 on `main` (github.com/akuraiz2/auraa). `README-SETUP.md` is old (single index.html era): this file replaces it.

## 1. The tool chain (what talks to what)
| Piece | What it does | How it connects |
|---|---|---|
| GitHub repo `akuraiz2/auraa` | The source of truth (`src/`, `tools/`, `tests/`, `docs/`). `dist/` is built output | Claude in chat: attach the repo (add_repo). Claude Code: `git clone` + `git pull` |
| Claude (chat, cloud shell) | Edits `src/`, runs tests, pushes to GitHub | Repo attached to the chat. Has Node + Playwright + Chromium pre-installed |
| Claude Code (your PC, optional) | Same work on your own machine, can open your real browser | Run in the repo folder. `CLAUDE.md` is read on start |
| Fake Firebase harness | Real browser tests with an in-memory Firebase (fast, safe) | `tests/harness/harness.cjs`, run by `node tests/run.mjs` |
| Live preview | See the app as you or the AI would | `npm run dev` (serves `dist/`) |
| Firebase console | Real rules and data. Only you publish rules | You paste `firestore.rules` and click Publish |
| Cloudflare Workers | Hosting | `npm run build` then `npx wrangler deploy` (uploads `dist/`) |

## 2. How the AI tests in real time (3 levels)
1. **Fast, every edit:** `npm run check` (parse) then one regression test: `node tests/run.mjs NAME`. Headless Chromium + fake Firebase. Screenshots go to `tests/output/` (1366x768).
2. **Before release:** `npm run release` (build + check + all tests). Must be all green.
3. **Real browser, real look (optional):** run `npm run dev`, then the AI drives a browser: Claude Code with Playwright MCP (`claude mcp add playwright -- npx @playwright/mcp@latest`) or Claude in Chrome. Use it for layout and motion checks. It cannot replace level 1 for data logic.

What the fake cannot test (always say "untested"): real Firestore rules, Google Drive sync, real sign-in, phones, slow PCs.
To close the rules gap later: Firebase emulator (`npm i -D firebase-tools`, `firebase emulators:start --only firestore`), and a rules test using `@firebase/rules-unit-testing`. Not set up yet: say so if you want it, it is a separate task.

## 3. Setup on a new machine (once)
1. Install Node 20+ and Git. `git clone https://github.com/akuraiz2/auraa && cd auraa`
2. `npm i -g playwright && npx playwright install chromium`
3. `npm run release` must pass. If it does, the tool chain works.
4. Optional: install Claude Code, run it in this folder.

## 4. Every chat: the loop
1. Read the files named in `CLAUDE.md` (01, 02, 03, 07; 05 for look, 04 for economy).
2. Small edits in `src/`. Add or update a test in `tests/regression/`.
3. `npm run check`, then the one test, then `npm run release`.
4. `node tools/bump.mjs X.YZ`, update `docs/07-AURA-CHANGELOG.md`.
5. If data or permissions changed: ONE full `firestore.rules`, and Reaksa publishes it.
6. Commit, push. Report: what changed, how tested, untested, risks.

## 5. Open items right now
- v5.60 Firestore rules are in the repo but **not yet published** by Reaksa in the Firebase console (Type Sprint, Daily Word). Until then those writes may be refused.
- `docs/08-AURA-BACKLOG-AND-RISKS.md` lists ideas and untested areas.
- Deploy of v5.61: check with Reaksa whether `dist/` was deployed.

## 6. First message to paste in the new chat
> Read CLAUDE.md and docs/13-NEW-CHAT-START.md, then 01, 02, 03 and 07. Repo: akuraiz2/auraa (attach it). Task: [what you want]. Test it with the harness and, for anything visual, in a real browser with a screenshot. Say "untested" for anything you did not run. Short report at the end.

## 7. Claude project box (if you use a Claude project)
Paste the block under "# Paste this into the project's instructions box" from `00-PROJECT-INSTRUCTIONS.md`. Upload docs 01 to 08 and this file. Do not upload `dist/` or screenshots. Attach the repo to each chat instead of uploading code.
