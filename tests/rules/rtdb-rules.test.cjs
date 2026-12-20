// Real-rules test: loads database.rules.json into the Firebase RTDB emulator.
// Run via: npm run test:rules (wrapper skips cleanly if Java/emulator is missing).
const fs = require('fs'), path = require('path');
const { initializeTestEnvironment, assertSucceeds, assertFails } = require('@firebase/rules-unit-testing');
const { ref, set, get, remove, update } = require('firebase/database');

const RULES = fs.readFileSync(path.join(__dirname, '..', '..', 'database.rules.json'), 'utf8');
const [HOST, PORT] = (process.env.FIREBASE_DATABASE_EMULATOR_HOST || '127.0.0.1:9000').split(':');
const MIN = 60000;
let env, pass = 0, fail = 0;

const co = { email: 'someone@digitaldividedata.com', email_verified: true };
const db = (uid, claims) => env.authenticatedContext(uid, claims || co).database();
const anon = () => env.unauthenticatedContext().database();
const seed = (fn) => env.withSecurityRulesDisabled((c) => fn(c.database()));
const P = { name: 'N', ready: false, joinedAt: 1 };

async function t(name, fn) {
  await env.clearDatabase();
  try { await fn(); pass++; console.log('  ok   ' + name); }
  catch (e) { fail++; console.log('  FAIL ' + name + '\n       ' + String(e.message || e).split('\n')[0]); }
}
const A = (p) => assertSucceeds(p), D = (p) => assertFails(p);
const lobby = (host, extra) => Object.assign({ host, state: 'lobby', createdAt: Date.now(), maxHp: 1000, players: { [host]: P } }, extra || {});
const LIM = { gap: 60, word: 12000, click: 200, crit: 2000 };
const live = (host, extra) => lobby(host, Object.assign({ state: 'live', startAt: Date.now() - 60000, endAt: Date.now() + 180000, lim: LIM, players: { [host]: P, bob: P, carol: P } }, extra || {}));

(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-aura-rules', database: { rules: RULES, host: HOST, port: Number(PORT) } });

  console.log('Create / read');
  await t('create own lobby room', () => A(set(ref(db('alice'), 'raids/r1'), { host: 'alice', state: 'lobby', createdAt: Date.now() })));
  await t('create room with someone else as host (denied)', () => D(set(ref(db('alice'), 'raids/r1'), { host: 'bob', state: 'lobby', createdAt: Date.now() })));
  await t('create room already live (denied)', () => D(set(ref(db('alice'), 'raids/r1'), { host: 'alice', state: 'live', createdAt: Date.now() })));
  await t('create room signed out (denied)', () => D(set(ref(anon(), 'raids/r1'), { host: 'alice', state: 'lobby', createdAt: Date.now() })));
  await t('list raids signed in', () => A(get(ref(db('bob'), 'raids'))));
  await t('list raids signed out (denied)', () => D(get(ref(anon(), 'raids'))));

  console.log('Join');
  await t('write own player entry', async () => { await seed((d) => set(ref(d, 'raids/r1'), lobby('alice'))); await A(set(ref(db('bob'), 'raids/r1/players/bob'), P)); });
  await t('write another player entry (denied)', async () => { await seed((d) => set(ref(d, 'raids/r1'), lobby('alice'))); await D(set(ref(db('bob'), 'raids/r1/players/carol'), P)); });
  await t('host may write a player entry', async () => { await seed((d) => set(ref(d, 'raids/r1'), lobby('alice'))); await A(set(ref(db('alice'), 'raids/r1/players/carol'), P)); });

  console.log('Lobby delete');
  await t('host deletes own lobby room', async () => { await seed((d) => set(ref(d, 'raids/r1'), lobby('alice'))); await A(remove(ref(db('alice'), 'raids/r1'))); });
  await t('other deletes fresh lobby room (denied)', async () => { await seed((d) => set(ref(d, 'raids/r1'), lobby('alice'))); await D(remove(ref(db('bob'), 'raids/r1'))); });
  await t('other deletes stale (>15 min) lobby room', async () => { await seed((d) => set(ref(d, 'raids/r1'), lobby('alice', { createdAt: Date.now() - 16 * MIN }))); await A(remove(ref(db('bob'), 'raids/r1'))); });
  await t('nobody deletes a live room (denied)', async () => { await seed((d) => set(ref(d, 'raids/r1'), live('alice', { createdAt: Date.now() - 60 * MIN }))); await D(remove(ref(db('alice'), 'raids/r1'))); });

  console.log('Hits');
  const H = (dmg, n, tt, c, k) => ({ dmg, n, t: tt, c: c == null ? n : c, k: k || 0 });
  await t('normal first hit while live', async () => { await seed((d) => set(ref(d, 'raids/r1'), live('alice'))); await A(set(ref(db('bob'), 'raids/r1/hits/bob'), H(100, 1, 1000))); });
  await t('hit while lobby (denied)', async () => { await seed((d) => set(ref(d, 'raids/r1'), lobby('alice'))); await D(set(ref(db('bob'), 'raids/r1/hits/bob'), H(100, 1, 1000))); });
  await t("hit on another player's uid (denied)", async () => { await seed((d) => set(ref(d, 'raids/r1'), live('alice'))); await D(set(ref(db('alice'), 'raids/r1/hits/bob'), H(100, 1, 1000))); });
  await t('first write over 5000 dmg (denied)', async () => { await seed((d) => set(ref(d, 'raids/r1'), live('alice'))); await D(set(ref(db('bob'), 'raids/r1/hits/bob'), H(6000, 1, 1000))); });
  await t('delta over 5000 (denied)', async () => { await seed((d) => set(ref(d, 'raids/r1'), live('alice', { hits: { bob: H(100, 1, 1000) } }))); await D(set(ref(db('bob'), 'raids/r1/hits/bob'), H(6200, 2, 2000))); });
  await t('two writes <300 ms apart (denied)', async () => { await seed((d) => set(ref(d, 'raids/r1'), live('alice', { hits: { bob: H(100, 1, 1000) } }))); await D(set(ref(db('bob'), 'raids/r1/hits/bob'), H(200, 2, 1100))); });
  await t('normal follow-up hit', async () => { await seed((d) => set(ref(d, 'raids/r1'), live('alice', { hits: { bob: H(100, 1, 1000) } }))); await A(set(ref(db('bob'), 'raids/r1/hits/bob'), H(200, 2, 1500))); });

  console.log('Hits: time and per-click limits');
  await t('too many clicks for the time since start (denied)', async () => { await seed((d) => set(ref(d, 'raids/r1'), live('alice', { startAt: Date.now() - 1000 }))); await D(set(ref(db('bob'), 'raids/r1/hits/bob'), H(100, 40, 1000, 40))); });
  await t('damage above clicks x max per click (denied)', async () => { await seed((d) => set(ref(d, 'raids/r1'), live('alice'))); await D(set(ref(db('bob'), 'raids/r1/hits/bob'), H(1000, 1, 1000, 1))); });
  await t('damage with crits within limit', async () => { await seed((d) => set(ref(d, 'raids/r1'), live('alice'))); await A(set(ref(db('bob'), 'raids/r1/hits/bob'), H(2200, 1, 1000, 1, 1))); });
  await t('three crits in one write (denied)', async () => { await seed((d) => set(ref(d, 'raids/r1'), live('alice'))); await D(set(ref(db('bob'), 'raids/r1/hits/bob'), H(100, 1, 1000, 1, 3))); });
  await t('hit without clicks and crits fields (denied)', async () => { await seed((d) => set(ref(d, 'raids/r1'), live('alice'))); await D(set(ref(db('bob'), 'raids/r1/hits/bob'), { dmg: 100, n: 1, t: 1000 })); });
  await t('hit when the raid has no limits (denied)', async () => { await seed((d) => set(ref(d, 'raids/r1'), live('alice', { lim: null }))); await D(set(ref(db('bob'), 'raids/r1/hits/bob'), H(100, 1, 1000))); });
  await t('damage going down (denied)', async () => { await seed((d) => set(ref(d, 'raids/r1'), live('alice', { hits: { bob: H(400, 2, 1000) } }))); await D(set(ref(db('bob'), 'raids/r1/hits/bob'), H(100, 2, 1500))); });
  await t('clicks going down (denied)', async () => { await seed((d) => set(ref(d, 'raids/r1'), live('alice', { hits: { bob: H(400, 2, 1000) } }))); await D(set(ref(db('bob'), 'raids/r1/hits/bob'), H(400, 2, 1500, 1))); });

  console.log('Idle rooms');
  const idleRoom = (last, idle) => Object.assign(bare0(), { lastActive: last, idleMs: idle });
  function bare0() { return { host: 'alice', state: 'lobby', createdAt: Date.now() - 20 * MIN, players: { alice: P } }; }
  await t('other deletes a room idle past its limit', async () => { await seed((d) => set(ref(d, 'raids/r1'), idleRoom(Date.now() - 6 * MIN, 5 * MIN))); await A(remove(ref(db('bob'), 'raids/r1'))); });
  await t('other deletes a room that is still active (denied)', async () => { await seed((d) => set(ref(d, 'raids/r1'), idleRoom(Date.now() - 2 * MIN, 5 * MIN))); await D(remove(ref(db('bob'), 'raids/r1'))); });
  await t('old room with a long idle limit is kept (denied)', async () => { await seed((d) => set(ref(d, 'raids/r1'), idleRoom(Date.now() - 20 * MIN, 30 * MIN))); await D(remove(ref(db('bob'), 'raids/r1'))); });
  await t('idle live room is never deleted (denied)', async () => { await seed((d) => set(ref(d, 'raids/r1'), Object.assign(idleRoom(Date.now() - 60 * MIN, 5 * MIN), { state: 'live' }))); await D(remove(ref(db('bob'), 'raids/r1'))); });
  await t('player in the room refreshes activity', async () => { await seed((d) => set(ref(d, 'raids/r1'), Object.assign(idleRoom(Date.now() - 2 * MIN, 5 * MIN), { players: { alice: P, bob: P } }))); await A(set(ref(db('bob'), 'raids/r1/lastActive'), Date.now())); });
  await t('outsider refreshes activity (denied)', async () => { await seed((d) => set(ref(d, 'raids/r1'), idleRoom(Date.now() - 2 * MIN, 5 * MIN))); await D(set(ref(db('carol'), 'raids/r1/lastActive'), Date.now())); });
  await t('activity time far in the future (denied)', async () => { await seed((d) => set(ref(d, 'raids/r1'), idleRoom(Date.now(), 5 * MIN))); await D(set(ref(db('alice'), 'raids/r1/lastActive'), Date.now() + 3600000)); });
  await t('host creates room with idle limit', () => A(set(ref(db('alice'), 'raids/r1'), { host: 'alice', state: 'lobby', createdAt: Date.now(), lastActive: Date.now(), idleMs: 300000 })));
  await t('host creates room with idle limit of 10 hours (denied)', () => D(set(ref(db('alice'), 'raids/r1'), { host: 'alice', state: 'lobby', createdAt: Date.now(), lastActive: Date.now(), idleMs: 36000000 })));

  console.log('Start fields (host, once)');
  const bare = () => ({ host: 'alice', state: 'lobby', createdAt: Date.now(), players: { alice: P } });
  await t('host sets limits once', async () => { await seed((d) => set(ref(d, 'raids/r1'), bare())); await A(set(ref(db('alice'), 'raids/r1/lim'), LIM)); });
  await t('host rewrites limits (denied)', async () => { await seed((d) => set(ref(d, 'raids/r1'), Object.assign(bare(), { lim: LIM }))); await D(set(ref(db('alice'), 'raids/r1/lim'), { gap: 50, word: 3000, click: 900, crit: 2900 })); });
  await t('limits with click gap under 50 (denied)', async () => { await seed((d) => set(ref(d, 'raids/r1'), bare())); await D(set(ref(db('alice'), 'raids/r1/lim'), { gap: 10, word: 12000, click: 200, crit: 2000 })); });
  await t('limits with huge damage per click (denied)', async () => { await seed((d) => set(ref(d, 'raids/r1'), bare())); await D(set(ref(db('alice'), 'raids/r1/lim'), { gap: 60, word: 12000, click: 5000, crit: 2000 })); });
  await t('non-host sets limits (denied)', async () => { await seed((d) => set(ref(d, 'raids/r1'), bare())); await D(set(ref(db('bob'), 'raids/r1/lim'), LIM)); });
  await t('host sets start time now', async () => { await seed((d) => set(ref(d, 'raids/r1'), bare())); await A(set(ref(db('alice'), 'raids/r1/startAt'), Date.now() + 3000)); });
  await t('host sets start time far in the past (denied)', async () => { await seed((d) => set(ref(d, 'raids/r1'), bare())); await D(set(ref(db('alice'), 'raids/r1/startAt'), Date.now() - 600000)); });
  await t('host moves start time again (denied)', async () => { await seed((d) => set(ref(d, 'raids/r1'), Object.assign(bare(), { startAt: Date.now() }))); await D(set(ref(db('alice'), 'raids/r1/startAt'), Date.now() - 2000)); });
  await t('host sets boss health to 1 (denied)', async () => { await seed((d) => set(ref(d, 'raids/r1'), bare())); await D(set(ref(db('alice'), 'raids/r1/maxHp'), 1)); });
  await t('host sets normal boss health', async () => { await seed((d) => set(ref(d, 'raids/r1'), bare())); await A(set(ref(db('alice'), 'raids/r1/maxHp'), 150000)); });
  await t('host changes boss health after it is set (denied)', async () => { await seed((d) => set(ref(d, 'raids/r1'), Object.assign(bare(), { maxHp: 150000 }))); await D(set(ref(db('alice'), 'raids/r1/maxHp'), 20000)); });
  await t('host sets a raid length of 10 seconds (denied)', async () => { await seed((d) => set(ref(d, 'raids/r1'), bare())); await D(set(ref(db('alice'), 'raids/r1/endAt'), Date.now() + 10000)); });

  console.log('Final + state');
  const lease = () => Date.now() + 5 * MIN;
  const fin = (ps) => ({ state: 'won', at: Date.now(), players: ps });
  const base = (extra) => live('alice', Object.assign({ runner: 'bob', runnerLeaseUntil: lease(), hits: { bob: H(300, 3, 5000) } }, extra || {}));
  const okPlayers = { bob: { hits: 3, dmg: 300, eligible: true }, carol: { hits: 0, dmg: 0, eligible: false } };
  await t('runner writes final (incl. zero-hit player)', async () => { await seed((d) => set(ref(d, 'raids/r1'), base())); await A(set(ref(db('bob'), 'raids/r1/final'), fin(okPlayers))); });
  await t('final written twice (denied)', async () => { await seed((d) => set(ref(d, 'raids/r1'), base({ final: fin(okPlayers) }))); await D(set(ref(db('bob'), 'raids/r1/final'), fin(okPlayers))); });
  await t('non-runner writes final (denied)', async () => { await seed((d) => set(ref(d, 'raids/r1'), base())); await D(set(ref(db('carol'), 'raids/r1/final'), fin(okPlayers))); });
  await t('final hits above real hits (denied)', async () => { await seed((d) => set(ref(d, 'raids/r1'), base())); await D(set(ref(db('bob'), 'raids/r1/final'), fin({ bob: { hits: 9, dmg: 300, eligible: true } }))); });
  await t('final dmg above real dmg (denied)', async () => { await seed((d) => set(ref(d, 'raids/r1'), base())); await D(set(ref(db('bob'), 'raids/r1/final'), fin({ bob: { hits: 3, dmg: 99999, eligible: true } }))); });
  await t('eligible player with zero hits (denied)', async () => { await seed((d) => set(ref(d, 'raids/r1'), base())); await D(set(ref(db('bob'), 'raids/r1/final'), fin({ carol: { hits: 0, dmg: 0, eligible: true } }))); });
  await t('runner sets won with valid lease', async () => { await seed((d) => set(ref(d, 'raids/r1'), base())); await A(set(ref(db('bob'), 'raids/r1/state'), 'won')); });
  await t('runner sets won with expired lease (denied)', async () => { await seed((d) => set(ref(d, 'raids/r1'), base({ runnerLeaseUntil: Date.now() - MIN }))); await D(set(ref(db('bob'), 'raids/r1/state'), 'won')); });
  await t('host (not runner) sets won (denied)', async () => { await seed((d) => set(ref(d, 'raids/r1'), base())); await D(set(ref(db('alice'), 'raids/r1/state'), 'won')); });
  await t('host moves lobby to countdown', async () => { await seed((d) => set(ref(d, 'raids/r1'), lobby('alice'))); await A(set(ref(db('alice'), 'raids/r1/state'), 'countdown')); });
  await t('non-host moves state (denied)', async () => { await seed((d) => set(ref(d, 'raids/r1'), lobby('alice'))); await D(set(ref(db('bob'), 'raids/r1/state'), 'countdown')); });

  console.log('/u task sync and logs');
  const task = { id: 'x1' };
  await t('owner with company email writes task', () => A(set(ref(db('alice'), 'u/alice/q/t/t1'), task)));
  await t('owner with allowed gmail writes task', () => A(set(ref(db('alice', { email: 'reaksaheng555@gmail.com', email_verified: true }), 'u/alice/q/t/t1'), task)));
  await t('unverified email (denied)', () => D(set(ref(db('alice', { email: 'a@digitaldividedata.com', email_verified: false }), 'u/alice/q/t/t1'), task)));
  await t('other gmail (denied)', () => D(set(ref(db('alice', { email: 'x@gmail.com', email_verified: true }), 'u/alice/q/t/t1'), task)));
  await t("other user's tree (denied)", () => D(set(ref(db('bob'), 'u/alice/q/t/t1'), task)));
  await t('signed out (denied)', () => D(set(ref(anon(), 'u/alice/q/t/t1'), task)));
  await t('task without id (denied)', () => D(set(ref(db('alice'), 'u/alice/q/t/t1'), { nope: 1 })));
  await t('log with good day key', () => A(set(ref(db('alice'), 'u/alice/l/2026-01-01/e1'), { entryId: 'e1' })));
  await t('log with bad day key (denied)', () => D(set(ref(db('alice'), 'u/alice/l/today/e1'), { entryId: 'e1' })));

  console.log('Invites');
  await t('host writes invite with own uid in from', () => A(set(ref(db('alice'), 'invites/bob/r1'), { from: 'alice' })));
  await t('invite with someone else in from (denied)', () => D(set(ref(db('alice'), 'invites/bob/r1'), { from: 'carol' })));
  await t('recipient deletes own invite', async () => { await seed((d) => set(ref(d, 'invites/bob/r1'), { from: 'alice' })); await A(remove(ref(db('bob'), 'invites/bob/r1'))); });
  await t("other user reads someone's invite (denied)", async () => { await seed((d) => set(ref(d, 'invites/bob/r1'), { from: 'alice' })); await D(get(ref(db('carol'), 'invites/bob/r1'))); });

  await env.cleanup();
  console.log(`\nrules test: ${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
