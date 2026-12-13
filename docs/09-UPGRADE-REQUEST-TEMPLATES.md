# Templates for starting a chat in this project

Attach the latest `index.html` (and `sw.js`, `manifest.json`, `_headers`, `firestore.rules`) to the first message. Then paste one of these and fill in the brackets. Short is fine. Claude reads the project files for the rest.

## New feature
```
Current version: v[5.20]. Files attached.
Add: [what you want, in your own words].
Who sees it: [everyone / only admins].
Must not change: [anything you want kept].
Test it, bump the version, send the files and screenshots.
```

## Fix a bug
```
Current version: v[5.20]. Files attached.
Bug: [what happens] when I [steps]. Expected: [what should happen].
Where: [page / button]. PC or phone: [...]. Screenshot attached: [yes/no].
Find the cause, fix it, test it, bump the version.
```

## Look / design change
```
Current version: v[5.20]. Files attached (+ screenshot or reference image).
Change the look of [page/part] to [description].
Keep the HUD style rules. Make a mockup first: [yes/no].
```

## Economy / balance change
```
Current version: v[5.20].
I want [players to earn more/less, a new reward, a new price ...].
Tell me first if this can be done in Control Center without code. If code is needed, check 04-AURA-ECONOMY.md and the rules.
```

## New cosmetic pack (no code)
```
Use 10-AURA-COSMETIC-PACK-PROMPT.md. Make a pack: theme [...], [N] items, slots [ring/bub/nm/bd/tt/deco], price range [...].
Reply with the JSON only.
```

## Batch of upgrades
```
Current version: v[5.20]. Files attached.
Do these in phases, report each phase in about 5 lines and keep going until all are done:
1. [...]
2. [...]
Only send the files when I say "done".
```

## End of a working session
```
Write the progress report (09 sections like before), update 07-AURA-CHANGELOG.md and 08-AURA-BACKLOG-AND-RISKS.md, and send me the updated project docs so I can replace them in the project.
```
