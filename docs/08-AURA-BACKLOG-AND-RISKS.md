# Aura backlog and known risks (after v5.40)

## Ideas not done yet (pick from here)
| Idea | Status / note |
|---|---|
| Graphics presets Ultra / High / Balanced / Custom | Skipped. Today: Auto, Full, Office PC, Minimal |
| Mode "Auto (follow Windows)" | Skipped. Today: Light, Dark |
| Comfort: density + text size, "Edge line" slider, live preview card | Skipped |
| Effects: UI sounds, focus mode, performance hint dots | Skipped |
| Shop "Try it" level 1/2/3 switch for rings, "Save X more" progress | Not done |
| Collection page with completion % | Later (Reaksa) |
| Break reminder, seasonal items, media manager | Not picked yet (team goal done in v5.40; no leaderboards on purpose) |
| Team Feed "On this day" memory card, chat avatars opening profiles, photo check for chat photos | v5.40 left these out |
| Richer per-level art for bubbles, names, badges | Later |
| Rename SC3 / AuraFill, bookmarklet compatibility, "Email Reaksa" -> AuraToolz | Later (Reaksa said wait) |
| Admin UI for new pages / item types without code | Needs code each time |

## Known risks / untested
- v5.50 cloud sync was tested with a fake Realtime Database shared by 3 simulated PCs (offline, reload while offline, logging, typing, same-task conflict, off switch). Not run against the real database; `database.rules.json` was checked by reading only. If the rules are missing or wrong, reads fail and Aura falls back to local + Drive on its own.
- v5.50 two PCs editing the same field of the same task at the same moment: one value wins (the last one the server got).
- v5.40 team stars are added up on each PC from what people share in `chatPresence` (`n`, capped at 600 a person by the rules). Capped, not proven by a server: someone could fake a higher count. Payouts are once per person per day (`teamPaid`).
- v5.40 thank-you limit (3 a day) and the +2,000 are checked on the PC, not by the rules.
- v5.40 shift mood is anonymous on screen only. The raw `md` value sits in `chatPresence`, which the whole team can read.
- v5.40 photo check: NSFWJS (MobileNetV2) is about 90% accurate and about 6 MB, loaded from cdn.jsdelivr.net the first time someone attaches a photo (with SRI hashes). If it cannot load (offline, blocked), the photo is held for an admin. Tested in a headless browser with the files served locally, not from the real CDN.
- v5.40 profiles and "Love the look" need the person to have opened Aura once since the update (that creates `profiles/{email}`).
- v5.40 presence now writes `d`/`n`/`md`; with the old rules those writes fail and Aura falls back to the old presence fields (tested by code reading, not live).
- `firestore.rules` v5.40 was never run in an emulator. Publish it in the Firebase console; a typo would reject writes.
- v5.30: page-background preview fix checked by code + navbar-theme preview in test (no page-background item in the test data). 3D wheel, moments and Classic skin checked in screenshots on desktop Chromium only.
- Inserting a level in the middle renumbers level ids (t1..tN) for that day; someone mid-day could get one level again. Add new levels at the end to be safe.
- Everything was tested with a fake Firebase on desktop Chromium only.
- `firestore.rules` v5.10 was never run in an emulator. A typo would reject writes.
- Real Google Drive sync, real sign-in, phones and low-end PC speed are untested.
- 100K gift "pays once" is transaction-guarded but not proven across two PCs opening at the same moment.
- Aura gains (spin, game, badges) are capped by rules, not proven by a server. Fully closing this needs Cloud Functions (paid Blaze plan).
- Ring "Preview on my page" needs a frame level; the test user had none.
- Appraiser tested on one short clip; Gemini path untested (no key).
- Light mode of the newest pages was only spot-checked.
- At 375 px phone width the top tab bar was wider than the screen (old issue; phone mode now shows only sign-in + chat).
- `qr.png` (login QR) is 1.3 MB (old, not on the critical path).

## Old test scripts
p4, p5, p8, p13 from the v3.92-v5.00 work target the old modal shop and the removed vault. Do not use them. Current tests: p1-p3, p6, p7, p9-p12, p14-p21, p21b (all passed on v5.40), plus new p23 (spin, reveals, cursors), p24 (Overdrive, Reason match settings), p25 (Team Feed), p26 (photo check, report, review queue, GIPHY rotation). p22's last check looks for the old reveal card (`.fx-card`) and is replaced by p23. Copy `tools/example-test.js` for new ones.

## Data you may delete (unused since v5.00)
Firestore: `vaultUsers`, `vaultLog`, `config/vault`.
