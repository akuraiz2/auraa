# Aura data model (v5.50)

## Where data lives
1. **localStorage** (per PC): settings, queue, caches. Keys start with `sc3tf.` (old) or `aura.` (new).
2. **IndexedDB `LogDB`** (per PC): the full work log.
3. **Firestore** (shared): users, chat, feed, shop config, spins, team settings.
4. **Google Drive** (per user, folder `AURA-Backup`): `sc3_backup.json` (queue + log + templates + config), `sc3_backup.prev.json`. Quick Save/Restore merge = union of local + remote (keeps tasks safe across PCs). Removed queue tasks are kept out by tombstones (`sc3tf.qtomb.v1`, 45 days, saved to Drive as `queueTomb`; `mergeDrafts` filters by them). "Clear saved queue" (+ menu) uploads an empty queue.

The queue is NOT in Firestore. Since v5.50 it lives in **Firebase Realtime Database** (same project, free Spark plan), together with the last 60 days of the work log. Each PC keeps a local copy (localStorage queue, IndexedDB log) and Drive keeps a backup.

### Realtime Database (v5.50, rules in `database.rules.json`)
| Path | What |
|---|---|
| `u/{uid}/q/t/{taskId}` | One queue task (draft fields + `o` = position). View-only fields (`collapsed`, `copyOpen`, `commentOpen`) stay on the PC |
| `u/{uid}/q/del/{taskId}` | Removal time. Pruned after 3 days |
| `u/{uid}/l/{yyyy-mm-dd}/{entryId}` | Work log entries, last 60 days. Older days are removed from the cloud (the PC keeps its full log) |
Only the signed-in owner (verified company email or the admin Gmail) can read or write their own `u/{uid}`. Per-PC merge bases: `aura.sync.qb.{uid}` (queue), `aura.sync.lb.{uid}` + `aura.sync.ld.{uid}` (log hashes, days).

Logging path: `persistLog(only)` -> `window.__logWrite`; `markLogged` persists drafts only after it resolves. Each logged task makes 3 Firestore writes on purpose (do not batch). `persistDrafts` is not debounced on purpose. Queue: new tasks `state.queue.unshift`; `recalcTimes` runs top to bottom (never reverse it).

## Firestore collections
| Path | Who writes | Notes |
|---|---|---|
| `users/{email}` | self (limited fields), admin (adjust), refund flow | Profile mirror + all Aura fields (below) |
| `config/{doc}` | admin | `aura` = level system `{enabled, tiers:[{id, at, aura (max 5,000,000), name, color, intensity 1-5, secs 3-12, shake, flash, bolts, style, emblem, rays, msg}]}` (1-8 tiers, ids t1..tN by task count). Also: `shop`, `shopIndex`, `pack_<id>`, `pgf_<id>` (page-art chunks), `pgimg_<id>`, `media`, `chat`, `aura`, `app` (Control Center), `apph_<ts>` (Control Center history, `kind:"apphist"`) |
| `spins/{email}` | self | Daily spin state: day, used, paid, pL/pM pity, total |
| `refunds/{id}` | admin | Refund records |
| `shopLog/{id}` | self | Purchase log |
| `chat/{id}`, `chatLog/{id}`, `chatPresence/{email}`, `chatMedia/{id}` | staff | Team chat. Create denied when the user doc has `chatMuted == true`. v5.40: presence also carries `d` (date), `n` (tasks today, max 600, = stars), `md`/`mdd` (shift mood 0-3 + date). Sent with the normal heartbeat (about every 2 min, 20 s after a task) |
| `board/{id}`, `feedMedia/{id}` | staff | Team Feed. Kinds: update, question, tip, **thanks** (`to`, `toName`, `why`, `pass`, `mt` = "me too" emails), **moment** (`sub` = level, best, drop, look, hello, moon; `tier`, `item`, `iid`). Questions: `best` = index of the best reply. Safety: `held` (waits for admin), `hid` (hidden after a report) |
| `profiles/{email}` | self; others may only add their email to `love` | v5.40 public profile: `name`, `pic`, `bg` (banner = a page background they own), `favs` [{id, note}] x4, `good` [3 strings], `stk` {kindness, moon}, `eq` (equipped looks), `love` [emails], `at` |
| `handover/{yyyy-mm-dd}` | staff | v5.40 shared handover notes `{items:[{t, by, bn, done, db}]}` max 20 |
| `reports/{id}` | staff create, admin read | v5.40 `{post, by, at}`. The reporter is never shown to the team |
| `inbox/{email}`, `announce/current` | staff/admin | Bell notices |
| `dailyLogs/{email_date}`, `activity/{id}` | self | Activity mirrors |
| `feedback/{id}` | staff create, admin read | Feedback |

Removed in v5.00 (safe to delete): `vaultUsers`, `vaultLog`, `config/vault`.

## `users/{email}` Aura fields
| Field | Meaning |
|---|---|
| `aura` | Lifetime earned total |
| `auraSpent` | Spent total. Balance = `aura - auraSpent` |
| `auraOwned` | Array of owned item ids |
| `auraPaid` | `{itemId: pricePaid}` (for refunds; old buys have none) |
| `auraEq` | Equipped per slot `{bub, nm, bd, tt, deco, pg, ...}` |
| `auraRing` | Equipped ring id |
| `auraAch` | Claimed badge ids |
| `auraLoad` | 3 saved loadouts |
| `auraWish` | Wishlist ids |
| `auraPrefs` | Personal settings that follow the account (style, panels, comfort, accent, match, comet) + time |
| `auraGift` | One-time gifts, e.g. `vault_bye_v5` |
| `chatMuted` | Set by admin. Blocks chat posts |
| `teamPaid` | v5.40 `{key: time}` team payouts already collected (milestones `ms_<day>_<i>`, chest `moon_<day>`, thank-you cards `thx_<postId>`, chain `chain_<day>`). Last 150 kept |

## Rules (`firestore-rules.txt`, v5.40 = current)
Key helpers: `signedIn()` (verified email), `isAdmin()`, `isStaff()`, `shopCfg()`, `packIdx()`, `buyOk()`, `auraSafe()` (self-updates may only spend, own, equip within prices), `refundOk()`, `appEco()` (reads `config/app` eco), `adminAdjust()` (admin may change only aura, auraSpent, auraOwned, chatMuted; numbers >= 0, balance >= 0), `spinOk()`/`spinDocOk()` (spin gains and limits match config), `appTeam()` (reads `config/app.team`, used for "hold every photo"), `profOk()` (profile fields and sizes). `spinItemOk` allows the three mythic cursors `x_comet`, `x_glitch`, `x_void`.

`users` update = `(self && (auraSafe() || spinOk())) || refundOk() || adminAdjust()`.

Limits:
- Firestore rules allow at most 10 `get()`/`exists()` calls per request and have a variable cap. Split helpers if needed.
- Point gains from spins, games and badges are capped by rules, not proven by a server (no Cloud Functions on Spark).
- The rules have never run in an emulator here (download blocked). Reaksa publishes in the Firebase console.

## localStorage keys you will touch most
| Key | What |
|---|---|
| `sc3tf.style` | "classic" / "hud" |
| `sc3tf.theme`, `sc3tf.palette`, `sc3tf.perf`, `sc3tf.density` | Look + graphics preset |
| `sc3tf.config.v3` | Daily goal, interval, etc. |
| `sc3tf.drafts.v3` | The queue |
| `sc3tf.aura.v1`, `sc3tf.aura.shop` | Aura cache, shop cache |
| `aura.pnl.v1` | Panel opacity / blur / dim |
| `aura.accent`, `aura.bgmatch`, `aura.bgmatch.c` | Custom accent, background match + cache |
| `aura.cx.*` (zoom, hc, sticky, upnext, vid) | Comfort settings |
| `aura.comet`, `aura.comet.own` | Mythic cursor on / owned |
| `aura.cur` | Which mythic cursor is active (`x_comet`, `x_glitch`, `x_void`) |
| `aura.spinview` | This person's spin look: `wheel` or `reel` (else the admin default) |
| `aura.mood` | Today's shift mood `{d, m}` |
| `aura.drops` | "0" = good-drop alerts off (Settings) |
| `aura.tp.*`, `aura.thx.<id>`, `aura.thxsent` | Team payout guards and thank-you cards sent today (the real guard is `teamPaid`) |
| `aura.mo.<sub>[.key]` | Auto moment already posted today |
| `aura.prof.sig`, `aura.hello` | Profile sync signature, first-day hello done |
| `aura.giphy.i`, `aura.giphy.cool` | GIPHY key in use, keys resting after a limit |
| `aura.seen.items` | "New" tags |
| `aura.rm` | Reason Match plays today |
| `aura.app.v1` | Cached `config/app` |
| `aura.sync.qb.{uid}`, `aura.sync.lb.{uid}`, `aura.sync.ld.{uid}` | v5.50 cloud sync bases: the last version this PC knows the cloud had. Do not edit |
| `aura.look.own` | User picked their own look (team look won't override unless locked) |
| `aura.prefs.at` | Last prefs sync time |
| `aura.ai.key`, `aura.ai.model` | Gemini key for the appraiser (this browser only, never Firestore) |

## `config/app` shape (Control Center)
```json
{
  "feat": {"shop":"on","spin":"on","game":"on","ach":"on","load":"on","chat":"on","bgmatch":"on","comet":"on","cloudq":"on"},
  "eco": {"odds":[60,25,10,4,0.9,0.1],"paid":[25000,40000,60000],"perTasks":15,"maxFree":4,"pityL":60,"pityM":300,"gameMax":3000,"gameMult":[1,0.6,0.3],"game":{"secs":60,"pairs":6,"plays":3,"hint":false,"easy":false},"spinView":"wheel","ach":{}},
  "team": {"goal":600,"chest":100000,"ms":[{"at":300,"aura":5000,"label":"Bonus for everyone"},{"at":450,"aura":10000,"label":"Shooting stars"}],"thx":2000,"thxMax":3,"chain":10,"alerts":["leg","myt"],"photo":"scan","hold":false},
  "look": {"theme":"","style":"","palette":"","accent":"","lock":false},
  "content": {"reasons":[],"goal":15,"interval":8,"lock":false},
  "health": {"banner":{"on":false,"text":"","kind":"info"},"maint":{"on":false,"msg":""},"reloadAt":0,"reloadBy":""}
}
```
Empty or missing doc = these defaults.

## v5.60 fields
- `users/{email}`: `auraGames` `{ d, ts, tsPb, tsWpm, wd: { d, g: [guesses], done, win }, wdStreak, wdLast }`; `auraVoid` `{ day: { lv: [tier ids], sp, amt } }` (14 days); `totalVoids` (number).
- `dailyLogs/{email}_{day}`: `voids` (number). A void lowers `tasksLogged`, `tasksSkipped`, `objectsProcessed` for the task's own day.
- `activity/{id}`: `voided` (bool), `voidedAt` (ms). Log entries keep `actId` (the activity row id) from v5.60 on.
- `board`: moments `word` (with `grid`, e.g. `apaag/ggggg`) and `sprint`.
- Feature switches: `sprint`, `word` (default on).
- `config/app.eco.sprint` `{ max, mult[3], plays, secs, top, cap, clean, tw: {surge, blackout, combo, numbers, gold, sudden} }`; `config/app.eco.word` `{ pay[6], step, smax, tw: {plain, start, hard, five} }` (v5.61, Control Center > Economy).
