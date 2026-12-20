// Idle lobby rooms disappear: host auto-closes, stale rooms are hidden and swept, active rooms stay.
const H = require('../harness/harness.cjs');
const sleep = (p, ms) => p.waitForTimeout(ms);
const ok = (c, m) => { if (!c) throw new Error(m); };
const mail = (n) => 'ir.' + n + Date.now().toString(36) + '@digitaldividedata.com';
async function open(p) { await p.evaluate(() => document.querySelectorAll('.tour-ov,.qg').forEach(e => e.remove())); await p.click('#tab-shop'); await sleep(p, 400); await p.click('[data-cat="raid"]'); await sleep(p, 1200); }
const rooms = (p) => p.evaluate(() => firebase.database().ref('raids').once('value').then(s => s.val() || {}));
(async () => {
  const h = await H.launch({ resetRtdb: true, dir: __dirname + '/../../dist', viewport: { width: 1366, height: 768 }, user: { me: mail('h'), name: 'Host Ir', firstName: 'Host' } });
  const g = await h.peer({ viewport: { width: 1366, height: 768 }, user: { me: mail('g'), name: 'Guest Ir', firstName: 'Guest' } });
  try {
    await open(h.page); await open(g.page);
    await h.page.locator('[data-raid-host]').click(); await h.page.waitForSelector('.raid-room', { timeout: 8000 });
    let r = await rooms(h.page); const id = Object.keys(r)[0];
    ok(id && r[id].idleMs === 300000 && Number(r[id].lastActive) > 0, 'room has no idle fields: ' + JSON.stringify(r[id]));
    await sleep(h.page, 1500);
    ok(/Room closes in 4:5\d|Room closes in 5:00/.test(await h.page.locator('[data-raid-idle]').innerText()), 'countdown text wrong: ' + await h.page.locator('[data-raid-idle]').innerText());
    // guest joins: activity refreshes
    await g.page.locator('[data-raid-refresh]').click(); await sleep(g.page, 800);
    await g.page.locator('[data-raid-join]').first().click(); await g.page.waitForSelector('.raid-room', { timeout: 8000 }); await sleep(g.page, 800);
    r = await rooms(h.page); ok(Object.keys(r[id].players).length === 2, 'guest did not join');
    // make it look idle for 6 minutes -> host room closes by itself
    await h.page.evaluate((id) => firebase.database().ref('raids/' + id + '/lastActive').set(Date.now() - 6 * 60000), id);
    await h.page.waitForSelector('.raid-lobby-page', { timeout: 8000 });
    await sleep(h.page, 1500); await h.page.waitForSelector('[data-raid-notice]', { timeout: 4000 });
    await sleep(h.page, 800);
    r = await rooms(h.page); ok(!r[id], 'idle room was not removed');
    await g.page.waitForSelector('.raid-lobby-page', { timeout: 8000 });
    // a stale team room made by someone else is hidden and swept when the lobby loads
    await g.page.evaluate(() => firebase.database().ref('raids/stale1').set({ host: 'ghost', hostName: 'Ghost', boss: 'storm', privacy: 'team', state: 'lobby', createdAt: Date.now() - 600000, lastActive: Date.now() - 600000, idleMs: 300000, players: {} }));
    await g.page.evaluate(() => firebase.database().ref('raids/fresh1').set({ host: 'ghost2', hostName: 'Ghost Two', boss: 'storm', privacy: 'team', state: 'lobby', createdAt: Date.now(), lastActive: Date.now(), idleMs: 300000, players: {} }));
    await g.page.locator('[data-raid-refresh]').click(); await sleep(g.page, 1200);
    const txt = await g.page.evaluate(() => document.querySelector('.raid-lobby-page').innerText);
    ok(!/Ghost\b(?! Two)/.test(txt) && /Ghost Two/.test(txt), 'lobby list wrong: ' + txt.slice(0, 300));
    r = await rooms(g.page); ok(!r.stale1 && r.fresh1, 'stale not swept or fresh removed: ' + Object.keys(r).join(','));
    const errs = h.errors.concat(g.errors).filter(e => !/qr\.png|404/.test(e)); ok(!errs.length, 'page errors: ' + errs.join(' | '));
    console.log('p86 ok');
  } finally { await h.close(); }
})().catch(e => { console.error('p86 FAIL', e.message); process.exit(1); });
