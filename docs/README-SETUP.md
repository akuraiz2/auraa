> OLD. Use docs/13-NEW-CHAT-START.md for the current setup.

# Set up the "Aura - by rksaa" Claude project

## 1. Fill the New project form
- **Name:** Aura - by rksaa
- **What do you want to work on:** paste everything under "# Paste this into the project's instructions box" from `00-PROJECT-INSTRUCTIONS.md`. If the project has a separate Instructions box after it is created, paste it there too.
- **Environment:** pick the cloud environment that has a shell (code runs there). Claude needs it to patch `index.html` and run the Playwright tests.
- **Context > Add context:** upload the files listed below.

## 2. Files to upload as project context
| File | Why |
|---|---|
| `00-PROJECT-INSTRUCTIONS.md` | How Claude should work on Aura |
| `01-AURA-RULES.md` | Hard rules (stack, words, icons, speed, data safety, release routine) |
| `02-AURA-CODE-MAP.md` | Where everything is in `index.html` (search anchors) |
| `03-AURA-DATA-MODEL.md` | Firestore, localStorage, Drive, rules summary, `config/app` |
| `04-AURA-ECONOMY.md` | Prices, spin odds, prizes, badges, refunds |
| `05-AURA-DESIGN-SYSTEM.md` + `UI-Inspiration-HUD.jpg` | HUD look, colours, rarity colours, motion |
| `06-AURA-WORKFLOW-AND-TESTING.md` | Patch loop, tests, release checklist, deploy |
| `07-AURA-CHANGELOG.md` | Version history (current version at the top) |
| `08-AURA-BACKLOG-AND-RISKS.md` | Ideas not done, untested areas |
| `09-UPGRADE-REQUEST-TEMPLATES.md` | Ready-made first messages for new chats |
| `10-AURA-COSMETIC-PACK-PROMPT.md` | The live AI prompt for making shop packs |
| `11-AURA-ADMIN-GUIDE.md` | Control Center and admin tools |
| `12-AURA-QUEUE-DATA-LOCATIONS.md` | Where queue data lives (support questions) |
| `firestore-rules.txt` | Current full rules (v5.10) |
| `tools/aura_patch.py`, `tools/v377-harness.js`, `tools/v377-fake-firebase.js`, `tools/example-test.js` | Patch + test tools (if the upload refuses `.py`/`.js`, rename them to `.txt` and say so in the chat) |

## 3. Do NOT upload as project context
- `index.html` (1.8 MB, too big to keep in every chat). **Attach it to the first message of each chat** instead, together with `sw.js`, `manifest.json`, `_headers`.
- Screenshots (only attach the ones you want to talk about).

## 4. Keep it up to date
At the end of each upgrade chat, ask: "update the project docs" (template in `09`). Replace `07`, `08` and any changed file (`02`, `03`, `04`, `firestore-rules.txt`) in the project. The code map uses search anchors, so it stays mostly correct between versions.
