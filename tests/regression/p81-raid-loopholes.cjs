// A8 extras: second tab, guest leaves, host leaves lobby, host vanishes mid-fight, join after start.
const H = require('../harness/harness.cjs');
const RUN = Date.now().toString(36);
const mail = (n) => 'lh.' + n + RUN + '@digitaldividedata.com';
const sleep = (p, ms) => p.waitForTimeout(ms);
async function open(p) { await p.evaluate(function () { document.querySelectorAll('.tour-ov,.qg').forEach(function (e) { e.remove(); }); }); await p.click('#tab-shop'); await sleep(p, 400); await p.click('[data-cat="raid"]'); await sleep(p, 1200); }
const stage = (p) => p.evaluate(function () { const q = function (s) { return !!document.querySelector(s); }; return q('.raid-victory-screen') ? 'result' : q('.raid-live-page') ? 'live' : q('.raid-room') ? 'room' : q('.raid-lobby-page') ? 'lobby' : 'none'; });
const hit = (p, n) => p.evaluate(async function (n) { const A = window.AuraApp; if (A && !A.__fastPlay) { const o = A.eco; A.eco = function () { const e = o.apply(this, arguments); try { e.raid = Object.assign({}, e.raid, { play: Object.assign({}, e.raid && e.raid.play, { clickDmg: 1000, clickGapMs: 30, antiBot: false }) }); } catch (x) {} return e; }; A.__fastPlay = 1; } const b = document.querySelector('[data-raid-hit]'); if (!b) return 0; for (let i = 0; i < n; i++) { b.click(); await new Promise(r => setTimeout(r, 34)); } return n; }, n);
const rooms = (p) => p.evaluate(function () { return firebase.database().ref('raids').once('value').then(function (s) { return s.val() || {}; }); });
const ok = (c, m) => { if (!c) throw new Error(m); };
async function pair(tag, extra) {
  const h = await H.launch({ resetRtdb: true, dir: __dirname + '/../../dist', viewport: { width: 1366, height: 768 }, user: { me: mail('h' + tag), name: 'Host ' + tag, firstName: 'Host' } });
  const g = await h.peer({ viewport: { width: 1366, height: 768 }, user: { me: mail('g' + tag), name: 'Guest ' + tag, firstName: 'Guest' } });
  await open(h.page); await open(g.page);
  await h.page.locator('[data-raid-host]').click(); await h.page.waitForSelector('.raid-room', { timeout: 8000 });
  await g.page.locator('[data-raid-refresh]').click(); await sleep(g.page, 800);
  await g.page.locator('[data-raid-join]').first().click(); await g.page.waitForSelector('.raid-room', { timeout: 8000 }); await sleep(g.page, 800);
  return { h: h, g: g, hp: h.page, gp: g.page };
}
const clean = (x) => x.h.errors.concat(x.g.errors).filter(function (e) { return !/qr\.png|404/.test(e); });
const cases = {
  async names() { const x = await pair('n'); try {
    const t = await x.hp.evaluate(function () { return document.querySelector('[data-raid-players]').innerText; });
    ok(/Host n/.test(t) && /Guest n/.test(t) && !/You/.test(t), 'player names wrong: ' + t);
  } finally { await x.h.close(); } },
  async doubleJoin() { const x = await pair('d'); try {
    const id = Object.keys(await rooms(x.hp))[0];
    await x.gp.evaluate(function (id) { return firebase.database().ref('raids/' + id + '/players').once('value'); }, id);
    ok(Object.keys((await rooms(x.hp))[id].players).length === 2, 'double join created a third entry');
  } finally { await x.h.close(); } },
  async secondTab() { const x = await pair('t'); try {
    const t2 = await x.h.peer({ viewport: { width: 1366, height: 768 }, user: { me: mail('ht') , name: 'Host t', firstName: 'Host' } });
    await open(t2.page); await sleep(t2.page, 1500);
    const st = await stage(t2.page); ok(st === 'room', 'second tab of the host did not open the running room: ' + st);
    await t2.page.close();
    ok(Object.keys(await rooms(x.hp)).length === 1, 'second tab created another room');
  } finally { await x.h.close(); } },
  async guestLeavesRoom() { const x = await pair('l'); try {
    await x.gp.locator('[data-raid-back]').click(); await sleep(x.gp, 1500);
    ok((await stage(x.gp)) === 'lobby', 'guest not back in lobby');
    const id = Object.keys(await rooms(x.hp))[0];
    ok(Object.keys((await rooms(x.hp))[id].players).length === 1, 'guest still listed after leaving');
    ok(!/Guest l/.test(await x.hp.evaluate(function () { return document.querySelector('[data-raid-players]').innerText; })), 'host list still shows guest');
  } finally { await x.h.close(); } },
  async hostLeavesLobby() { const x = await pair('x'); try {
    await x.hp.locator('[data-raid-back]').click(); await sleep(x.gp, 2500);
    ok((await stage(x.gp)) === 'lobby', 'guest stuck in a room that no longer exists: ' + (await stage(x.gp)));
    // guest must be free to host again
    await x.gp.locator('[data-raid-host]').click(); await x.gp.waitForSelector('.raid-room', { timeout: 8000 });
  } finally { await x.h.close(); } },
  async joinAfterStart() { const x = await pair('s'); try {
    await x.hp.locator('[data-raid-start]').click(); await x.hp.waitForSelector('.raid-live-page', { timeout: 8000 });
    const late = await x.h.peer({ viewport: { width: 1366, height: 768 }, user: { me: mail('late'), name: 'Late', firstName: 'Late' } });
    await open(late.page); await sleep(late.page, 800);
    ok((await late.page.locator('[data-raid-join]').count()) === 0, 'a room that already started is still joinable');
  } finally { await x.h.close(); } },
  async guestLeavesMidFight() { const x = await pair('m'); try {
    await x.hp.locator('[data-raid-start]').click(); await sleep(x.hp, 4500);
    await hit(x.gp, 40); await sleep(x.gp, 800);
    await x.gp.close();
    for (let i = 0; i < 14 && (await stage(x.hp)) !== 'result'; i++) { await hit(x.hp, 40); await sleep(x.hp, 500); }
    await x.hp.waitForSelector('.raid-victory-screen', { timeout: 20000 });
    const e = clean(x); ok(!e.length, 'errors ' + e.slice(0, 2).join(' || '));
  } finally { await x.h.close(); } },
  async hostVanishes() { const x = await pair('v'); try {
    await x.hp.locator('[data-raid-start]').click(); await sleep(x.hp, 4500);
    await hit(x.gp, 50); await sleep(x.gp, 800);
    await x.hp.close();
    await sleep(x.gp, 13000); // lease is 10 s
    for (let i = 0; i < 16 && (await stage(x.gp)) !== 'result'; i++) { await hit(x.gp, 40); await sleep(x.gp, 500); }
    await x.gp.waitForSelector('.raid-victory-screen', { timeout: 20000 });
  } finally { await x.h.close(); } }
};
(async function () {
  const only = process.env.ONLY, out = {}; let bad = 0;
  for (const k of Object.keys(cases)) { if (only && only !== k) continue; try { await cases[k](); out[k] = 'ok'; console.error('  ok   ' + k); } catch (e) { bad++; out[k] = 'FAIL ' + String(e.message).slice(0, 300); console.error('  FAIL ' + k + ': ' + String(e.message).slice(0, 300)); } }
  console.log(JSON.stringify(out)); process.exitCode = bad ? 1 : 0;
}());
