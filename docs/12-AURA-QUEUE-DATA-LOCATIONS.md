# Where the queue data lives (reference)

> Written for v3.77g. Still true in v5.20 except: since v3.77h removed tasks are kept out by tombstones (`sc3tf.qtomb.v1`, saved to Drive as `queueTomb`), so they no longer come back after Save/Restore. Use this for support questions about lost or returning tasks.


Date: 7 Dec 2026 · applies to v3.77g (same storage layout since v3.73) · all locations verified in the code (`STORAGE_KEYS` ~line 12325, `driveFindBackups` ~line 18685, Firestore writes listed below).

## Short answer

The task queue is **not in Firebase**. It lives in exactly two persistent places: **the browser's localStorage** (each PC) and **the signed-in user's own Google Drive** (inside the `AURA-Backup` folder). Firestore only holds chat, board, activity, feedback and small profile / stats mirrors — no queue items at all.

## Layer 1 — Browser (per PC, per browser profile)

- DevTools (`F12`) → **Application → Local Storage** → the app origin (e.g. `https://<your-site>.netlify.app`) → key:
  - **`sc3tf.drafts.v3`** → `{"v":3,"tasks":[ …the queue… ],"savedAt":"…"}` — `tasks` is the queue.
- Deleting that key manually has the same effect as Settings → *Clear queue drafts*: local only. **It does not touch Drive**, so tasks can still come back on the next restore.
- Related keys you will see nearby — leave them alone: `sc3tf.config.v3`, `sc3tf.templates.v3`, `sc3tf.session.v1`, `sc3tf.restoreDone`, `sc3tf.cloudLastSaved`. The full work log lives in **IndexedDB** (`LogDB`), not localStorage.

## Layer 2 — Google Drive (this used to resurrect removed tasks before tombstones)

- **Whichever Google account authorised the Drive popup on that PC** (normally the staff member's own) → drive.google.com → **My Drive → folder `AURA-Backup`** (or search "AURA-Backup").
- Inside the folder:
  - **`sc3_backup.json`** ← the only file the app reads/writes. Download it and open it in a text editor: the queue is the **`"drafts": [ … ]`** array (each task object has `id`, `taskId`, `url`, `project`, `status`…). The same file also holds `log`, `config`, `templates` — leave those alone.
  - `sc3_backup.prev.json` — safety copy of the previous backup (rewritten on every save, refreshed at most hourly).
  - `sc3_backup.daily.<date>.json` — daily snapshots (~7 kept).
- **Critical detail (verified in `driveFindBackups`):** backups are located with the query `name = 'sc3_backup.json'` and the app **union-merges the drafts of every file carrying that exact name**. So editing one copy while leaving another `sc3_backup.json` (or the old content) behind means the old tasks merge straight back. One file, one name, always.

## Layer 3 — Firebase Console (Firestore) — nothing queue-related to delete

What each collection actually holds (verified against every `db.collection(...)` write in the app):

| Collection | Contents |
| --- | --- |
| `users/{email}` | profile mirror: name, picture, `uiPrefs` (theme/palette/density/style/glass), `totalActiveMs`, `totalIdleMs`, `totalTasks`, `totalSubmitted`, `totalSkips`, `auraSpent`, `lastSeen` |
| `dailyLogs/{email_date}` | daily active/idle time, `lastActive` |
| `activity`, `chat`, `chatLog`, `board`, `feedMedia`, `feedback` | social features |
| `config/*` | live settings docs (chat, shop, app, packs) |
| `shopLog` | shop purchase log (the old vault collections were removed in v5.00) |

**Do not delete a `users/{email}` doc to "clear" anything queue-related — there is no queue data in it, and deleting it breaks the profile / stats mirror.**

## Safe manual removal (only if the v3.77g button can't be used)

**Recommended first: the app's own button.** v3.77g has **Clear saved queue** in the floating **+** menu — one confirm and it wipes this browser's queue **and** rewrites the Drive backup with an empty queue, correctly handling the merge-skip, in-flight uploads and the new-PC guard. That is the safe path; everything below is the manual equivalent.

**Manual, in Drive (per user):**

1. Sign into the Google account that owns that backup → Drive → `AURA-Backup`.
2. Download `sc3_backup.json`, open it in a text editor, set `"drafts": [],` (or delete the specific task objects), save.
3. In Drive: **delete the old `sc3_backup.json` first, then upload the edited file with the exact same name** — exactly one file with that name must remain, never two (see the duplicate-name trap above).
4. Optional but clean: also delete `sc3_backup.prev.json` and the `sc3_backup.daily.*` files — safe, the app recreates them on the next save; the app never reads them during restore (restore matches the main filename only).
5. The user refreshes the app → the queue comes back empty, and save/restore can no longer resurrect anything.

**Manual, in the browser:** DevTools → Application → Local Storage → right-click `sc3tf.drafts.v3` → Delete → refresh. (Equivalent to Settings → Clear queue drafts; local only.)

## Honest caveat about "their" data

The Drive backup lives in **each user's own Google account** (the OAuth token is minted in their browser). There is no central copy in your Firebase or in your own Drive, so an admin **cannot bulk-clear everyone from one console**. That is exactly why the v3.77g button exists: each user clears their own browser + Drive copy safely in two clicks, including the merge-skip that makes the wipe stick — a manual Drive edit can miss the duplicate-file trap, so use the button wherever possible.
