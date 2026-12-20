// One-screen lobby: details are popups, host popup starts a room, host can invite from the room, a failed start shows a message.
const H = require('../harness/harness.cjs');
const sleep = (p, ms) => p.waitForTimeout(ms);
const ok = (c, m) => { if (!c) throw new Error(m); };
(async () => {
  const h = await H.launch({ resetRtdb: true, dir: __dirname + '/../../dist', viewport: { width: 1366, height: 1000 }, user: { me: 'pp.' + Date.now().toString(36) + '@digitaldividedata.com', name: 'Solo Pp', firstName: 'Solo' } });
  const p = h.page;
  try {
    await p.evaluate(() => { window.__raidPops = true; document.querySelectorAll('.tour-ov,.qg').forEach(e => e.remove()); });
    await p.click('#tab-shop'); await sleep(p, 400); await p.click('[data-cat="raid"]'); await sleep(p, 1500);
    const vis = (sel) => p.evaluate((s) => { const e = document.querySelector(s); return !!e && e.getBoundingClientRect().width > 0 && getComputedStyle(e).display !== 'none'; }, sel);
    ok(!(await vis('.raid-guide')) && !(await vis('.raid-start-panel')) && !(await vis('.raid-open-panel')), 'popups should start closed');
    ok(await vis('[data-raid-pop="guide"]'), 'dock missing');
    await p.click('[data-raid-pop="guide"]'); await sleep(p, 300); ok(await vis('.raid-guide') && await p.evaluate(() => document.querySelector('.raid-guide').open), 'guide popup did not open');
    await p.keyboard.press('Escape'); await sleep(p, 300); ok(!(await vis('.raid-guide')), 'Esc did not close guide');
    await p.click('[data-raid-pop="rule"]'); await sleep(p, 300); ok(await vis('.raid-rulepop'), 'rule popup missing');
    await p.click('.raid-rulepop [data-raid-popclose]'); await sleep(p, 300); ok(!(await vis('.raid-rulepop')), 'rule X did not close');
    await p.click('[data-raid-pop="rooms"]'); await sleep(p, 300); ok(await vis('.raid-open-panel'), 'rooms popup missing');
    await p.keyboard.press('Escape'); await sleep(p, 200);
    await p.click('[data-raid-cta]'); await sleep(p, 300); ok(await vis('.raid-start-panel'), 'host popup missing');
    await p.click('[data-raid-host]'); await p.waitForSelector('.raid-room', { timeout: 8000 });
    ok(await p.locator('[data-raid-invite-open]').count() === 1, 'invite button missing for host');
    await p.click('[data-raid-invite-open]'); await sleep(p, 300);
    await p.fill('[data-raid-rinvites]', 'friend.one@digitaldividedata.com, bad-email'); await p.click('[data-raid-invsend]'); await sleep(p, 3500);
    const im = await p.locator('[data-raid-invmsg]').innerText(); ok(/Invited 1 teammate/.test(im), 'invite message wrong: ' + im + ' ERR ' + h.errors.join(' | '));
    const inv = await p.evaluate(async () => { const rdb = window.__raidRdb(); const s = await rdb.ref('raids').once('value'); const v = s.val() || {}; const k = Object.keys(v)[0]; return v[k] && v[k].invited; });
    ok(inv && Object.values(inv).some(x => x.email === 'friend.one@digitaldividedata.com' && x.expiresAt > Date.now()), 'invite not stored: ' + JSON.stringify(inv));
    await p.click('.raid-invbox [data-raid-invclose]'); await sleep(p, 200);
    // a rejected start shows a message
    await p.evaluate(() => { const r = window.__raidRdb(); const o = r.ref.bind(r); r.ref = function (path) { const x = o(path); if (/^raids\/[^/]+$/.test(path || '')) { const u = x.update; x.update = function () { return Promise.reject({ code: 'PERMISSION_DENIED' }); }; } return x; }; });
    await p.click('[data-raid-start]'); await sleep(p, 800);
    ok(/Could not start the raid \(PERMISSION_DENIED\)/.test(await p.locator('[data-raid-starterr]').innerText()), 'start error not shown');
    const errs = h.errors.filter(e => !/qr\.png|404|example\.com|ERR_|raid start failed/.test(e)); ok(!errs.length, 'errors ' + errs.join(' | '));
    console.log('p89 ok');
  } finally { await h.close(); }
})().catch(e => { console.error('p89 FAIL', e.message); process.exit(1); });
