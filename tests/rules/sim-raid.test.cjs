// Offline rules check (no emulator, no Java): the same writes the app makes, run against database.rules.json by tools/rules-sim.cjs.
const { Sim } = require('../../tools/rules-sim.cjs'); const path = require('path'); const RULES = path.join(__dirname, '../../database.rules.json');
let pass = 0, fail = 0; const t = (name, got, want) => { const ok = got === want; ok ? pass++ : fail++; if (!ok) console.log('FAIL', name, '- wanted', want, 'got', got); };
const now = 1800000000000, A = { uid: 'HOST' }, B = { uid: 'GUEST' }, C = { uid: 'EVIL' };
const lobby = (extra) => Object.assign({ host: 'HOST', state: 'lobby', boss: 'storm', diff: 'normal', createdAt: now - 4000, lastActive: now - 1000, idleMs: 300000, players: { HOST: { name: 'h', ready: true, joinedAt: now - 4000 }, GUEST: { name: 'g', ready: true, joinedAt: now - 3000 } } }, extra || {});
const LIM = { gap: 70, word: 12000, click: 200, crit: 2000 };
const sim = (room, n) => new Sim(RULES, { raids: { r1: room } }, { now: n || now });
const start = (o) => Object.assign({ state: 'live', startAt: now + 3000, endAt: now + 243000, maxHp: 150000, lim: LIM }, o || {});
// create
t('host creates lobby', new Sim(RULES, {}, { now }).write('raids/r1', { '': lobby() }, A).ok, true);
t('cannot create a room for someone else', new Sim(RULES, {}, { now }).write('raids/r1', { '': lobby({ host: 'HOST' }) }, C).ok, false);
t('create with invite object', new Sim(RULES, {}, { now }).write('raids/r1', { '': lobby({ invited: { a_b_com: { email: 'a@b.com', expiresAt: now + 60000, status: 'pending' } } }) }, A).ok, true);
// start (the exact write rstart makes, and each fallback step)
t('host full start', sim(lobby()).write('raids/r1', start(), A).ok, true);
t('host start without limits', sim(lobby()).write('raids/r1', { state: 'live', startAt: now + 3000, endAt: now + 243000, maxHp: 150000 }, A).ok, true);
t('guest cannot start', sim(lobby()).write('raids/r1', start(), B).ok, false);
t('stranger cannot start', sim(lobby()).write('raids/r1', start(), C).ok, false);
t('start in the past too far', sim(lobby()).write('raids/r1', start({ startAt: now - 5000 }), A).ok, false);
t('start too far ahead', sim(lobby()).write('raids/r1', start({ startAt: now + 60000 }), A).ok, false);
t('fight shorter than 30s', sim(lobby()).write('raids/r1', start({ endAt: now + 10000 }), A).ok, false);
t('fight longer than 18 min', sim(lobby()).write('raids/r1', start({ endAt: now + 2000000 }), A).ok, false);
t('tiny boss health', sim(lobby()).write('raids/r1', start({ maxHp: 10 }), A).ok, false);
t('limits too generous', sim(lobby()).write('raids/r1', start({ lim: { gap: 50, word: 12000, click: 3000, crit: 30001 } }), A).ok, false);
t('limits gap too tiny', sim(lobby()).write('raids/r1', start({ lim: { gap: 10, word: 12000, click: 200, crit: 2000 } }), A).ok, false);
const live = () => { const s = sim(lobby()); const r = s.write('raids/r1', start({ startAt: now - 2000 }), A); s.commit(r); return s; };
t('start fields write once', live().write('raids/r1', { startAt: now }, A).ok, false);
t('limits write once', live().write('raids/r1', { lim: { gap: 50, word: 3000, click: 1000, crit: 3000 } }, A).ok, false);
// hits
const hit = (o) => Object.assign({ dmg: 1000, n: 5, t: now, c: 5, k: 0 }, o || {});
t('first hit ok', live().write('raids/r1/hits/GUEST', { '': hit() }, B).ok, true);
t('hit for someone else', live().write('raids/r1/hits/HOST', { '': hit() }, B).ok, false);
t('hit with no clicks counted', live().write('raids/r1/hits/GUEST', { '': { dmg: 1000, n: 5, t: now } }, B).ok, false);
t('damage above click cap', live().write('raids/r1/hits/GUEST', { '': hit({ dmg: 4000, c: 5 }) }, B).ok, false);
t('clicks faster than gap', live().write('raids/r1/hits/GUEST', { '': hit({ dmg: 1000, c: 40, n: 40 }) }, B).ok, true);
t('too many clicks for elapsed time', (() => { const s = live(); return s.write('raids/r1/hits/GUEST', { '': hit({ dmg: 8000, c: 40, n: 40 }) }, B).ok; })(), false);
t('hits refused before start', (() => { const s = sim(lobby()); s.commit(s.write('raids/r1', start(), A)); return s.write('raids/r1/hits/GUEST', { '': hit({ dmg: 400, c: 2, n: 2 }) }, B).ok; })(), false);
t('hits refused while in lobby', sim(lobby()).write('raids/r1/hits/GUEST', { '': hit() }, B).ok, false);
t('dmg cannot go down', (() => { const s = live(); s.commit(s.write('raids/r1/hits/GUEST', { '': hit() }, B)); s.now += 1000; return s.write('raids/r1/hits/GUEST', { '': hit({ dmg: 500, t: now + 1000 }) }, B).ok; })(), false);
t('second hit ok', (() => { const s = live(); s.commit(s.write('raids/r1/hits/GUEST', { '': hit() }, B)); s.now += 1000; return s.write('raids/r1/hits/GUEST', { '': hit({ dmg: 1400, c: 7, n: 7, t: now + 1000 }) }, B).ok; })(), true);
t('jump of 5000+ in one write', (() => { const s = live(); s.commit(s.write('raids/r1/hits/GUEST', { '': hit() }, B)); s.now += 9000; return s.write('raids/r1/hits/GUEST', { '': hit({ dmg: 7000, c: 45, n: 45, t: now + 9000 }) }, B).ok; })(), false);
// invites after creation (Invite button)
t('host invites later', sim(lobby()).write('raids/r1/invited/x_y_com', { '': { email: 'x@y.com', expiresAt: now + 60000, status: 'pending' } }, A).ok, true);
t('guest cannot invite', sim(lobby()).write('raids/r1/invited/x_y_com', { '': { email: 'x@y.com', expiresAt: now + 60000, status: 'pending' } }, B).ok, false);
t('invite must be an object', sim(lobby()).write('raids/r1/invited/x_y_com', { '': true }, A).ok, false);
// delete
t('host deletes lobby', sim(lobby()).write('raids/r1', { '': null }, A).ok, true);
t('guest cannot delete fresh lobby', sim(lobby()).write('raids/r1', { '': null }, B).ok, false);
t('anyone deletes idle lobby', (() => { const s = sim(lobby({ lastActive: now - 400000 })); return s.write('raids/r1', { '': null }, B).ok; })(), true);
// v6.01 live cursors + teammate lift
const liveSim = () => { const s = new Sim(RULES, { raids: { r1: lobby() } }, { now }); return s; };
const cur = { x: .4, y: .5, t: now, hp: 80, dn: false, pw: 3, c: 12, n: 'h' };
t('player sends own cursor', liveSim().write('raidLive/r1/GUEST', cur, B).ok, true);
t('stranger cannot send a cursor', liveSim().write('raidLive/r1/EVIL', cur, C).ok, false);
t('cannot write another cursor', liveSim().write('raidLive/r1/HOST', cur, B).ok, false);
t('cursor out of range refused', liveSim().write('raidLive/r1/GUEST', Object.assign({}, cur, { x: 3 }), B).ok, false);
t('unknown field refused', liveSim().write('raidLive/r1/GUEST', Object.assign({}, cur, { aura: 999 }), B).ok, false);
t('teammate lifts a downed player', (() => { const s = liveSim(); s.commit(s.write('raidLive/r1/HOST', cur, A)); return s.write('raidLive/r1/HOST/rv', { '': { by: 'GUEST', at: now } }, B).ok; })(), true);
t('cannot lift yourself', (() => { const s = liveSim(); s.commit(s.write('raidLive/r1/HOST', cur, A)); return s.write('raidLive/r1/HOST/rv', { '': { by: 'HOST', at: now } }, A).ok; })(), false);
t('lift must name the lifter', (() => { const s = liveSim(); s.commit(s.write('raidLive/r1/HOST', cur, A)); return s.write('raidLive/r1/HOST/rv', { '': { by: 'EVIL', at: now } }, B).ok; })(), false);
t('player removes own cursor', (() => { const s = liveSim(); s.commit(s.write('raidLive/r1/GUEST', cur, B)); return s.write('raidLive/r1/GUEST', { '': null }, B).ok; })(), true);
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
