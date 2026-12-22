# Bookmarklets (SC3 / Gulp helpers)

Saved copies of the browser bookmarklets used alongside Aura. They are not part of the app build (`src/` and `dist/`).

| File | What it does |
|---|---|
| `AuraSkip.js` | Gulp skip stager v4 (messages show in a pill at the top, no blocking alerts). Backup for the Scanner's own skip box. Reads the SC3 payload from the clipboard, checks the task ID matches the open Gulp task, opens the Skip dialog, picks the reason, fills the comment, and focuses the final Skip button. Never clicks Skip itself. |
| `AuraFill.js` | SC3 form filler v2.7 (Google Form). Fills each question, checks each dropdown pick, stops if the task was already sent, and never submits by itself. |
| `AuraScannerDual-v3.js` | Scanner (v3.1, needs Aura 6.19). Reads the task, you pick the skip reason, Send copies it to Aura. After Copy & Log it fills Gulp's skip box and focuses Skip. Never clicks Skip. |

How to install: replace the bookmarklet URL with the full contents of the file (the `javascript:` prefix is added by the browser when you save the bookmark). Keep the safety behavior: the final submit/skip is always confirmed by a person.

Notes
- The fill and skip scripts depend on the current SC3 and Google Form markup. If a form changes, the selectors break first.
- Fonts: all three bookmarklets have Manrope packed in. Nothing is downloaded.

## Audit (v5.51, 13 Dec 2026)
- `AuraSkip.js`: parses fine. Tested on a fake Gulp only.
- `AuraFill.js`: parses fine. Tested on a fake form only.
- `AuraScannerDual-v3.js`: parses fine. Checks the page every 800 ms and rewrites the sub-line each time; cheap, but it could skip the write when nothing changed. Loads Geist fonts from Google Fonts on the work site. Toasts put the reason text into HTML without escaping (only your own templates, low risk).
