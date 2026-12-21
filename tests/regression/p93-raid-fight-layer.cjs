// v6.01 fight layer: word power, hit pops, player HP, down + rise, teammate cursor, Done returns to lobby.
const H = require('../harness/harness.cjs');
const sleep = (p, ms) => p.waitForTimeout(ms);
const ok = (c, m) => { if (!c) throw new Error(m); };
(async () => {
  const h = await H.launch({ resetRtdb: true, dir: __dirname + '/../../dist', viewport: { width: 1440, height: 900 }, user: { me: 'ff.' + Date.now().toString(36) + '@digitaldividedata.com', name: 'Fight Layer', firstName: 'Fight' } });
  const p = h.page;
  try {
    await p.evaluate(() => { window.__raidPops = true; document.querySelectorAll('.tour-ov,.qg').forEach(e => e.remove()); const o = AuraApp.eco; AuraApp.eco = function () { const e = o(); return Object.assign({}, e, { raid: Object.assign({}, e.raid, { durationMs: 40000, startDelayMs: 1000, play: Object.assign({}, e.raid.play, { antiBot: false, clickGapMs: 30 }) }) }); }; });
    await p.click('#tab-shop'); await sleep(p, 400); await p.click('[data-cat="raid"]'); await sleep(p, 1500);
    await p.click('[data-raid-cta]'); await sleep(p, 300); await p.click('[data-raid-host]'); await p.waitForSelector('.raid-room', { timeout: 8000 });
    await p.click('[data-raid-start]'); await p.waitForSelector('.raid-live-page', { timeout: 8000 });
    ok(await p.locator('[data-rfx]').count() === 1, 'fight layer missing');
    await sleep(p, 1500);
    for (let i = 0; i < 6; i++) { await p.click('[data-raid-hit]', { force: true }); await sleep(p, 60); }
    ok(await p.locator('.rfx-num').count() > 0, 'no damage numbers');
    // word pop sits away from the boss face and powers you up
    await p.waitForFunction(() => { const w = document.querySelector('[data-rfx-word]'); return w && !w.hidden && w.textContent.length > 4; }, null, { timeout: 15000 });
    const pos = await p.evaluate(() => { const w = document.querySelector('[data-rfx-word]').getBoundingClientRect(), b = document.querySelector('.raid-boss-art svg').getBoundingClientRect(); const cx = w.left + w.width / 2, cy = w.top + w.height / 2; return { onFace: cx > b.left + b.width * .3 && cx < b.left + b.width * .7 && cy > b.top && cy < b.top + b.height * .35 }; });
    ok(!pos.onFace, 'word pop is on the boss face');
    const word = await p.evaluate(() => document.querySelector('[data-rfx-wtext]').textContent);
    await p.fill('[data-raid-word]', word); await sleep(p, 600);
    const pw = await p.evaluate(() => window.__raidPlay.stats().pw); ok(pw >= 1, 'power did not go up: ' + pw);
    ok(await p.evaluate(() => document.querySelector('[data-rfx]').getAttribute('data-tone')) !== 'none', 'aura tone not shown');
    await p.screenshot({ path: require('os').homedir() + '/shots/p93-fight.png' }).catch(() => {});
    // knocked down, then rise now
    await p.evaluate(() => window.__raidPlay._hurt(150)); await sleep(p, 300);
    ok(await p.evaluate(() => !document.querySelector('[data-rfx-down]').hidden), 'down screen missing');
    const before = await p.evaluate(() => document.querySelector('[data-raid-your-damage]').textContent);
    await p.click('[data-raid-hit]', { force: true }).catch(() => {}); await sleep(p, 200);
    ok(await p.evaluate(() => document.querySelector('[data-raid-your-damage]').textContent) === before, 'downed player could still hit');
    await p.screenshot({ path: require('os').homedir() + '/shots/p93-down.png' }).catch(() => {});
    await sleep(p, 1400); await p.click('[data-rfx-rise]'); await sleep(p, 300);
    const st = await p.evaluate(() => window.__raidPlay.stats()); ok(!st.down && st.paid === 1 && st.hp === 100 && st.pw === 0, 'rise wrong: ' + JSON.stringify(st));
    // a teammate cursor shows up, downed teammates can be lifted
    await p.evaluate(async () => { const r = window.__raidRdb(); const s = await r.ref('raids').once('value'); const id = Object.keys(s.val() || {})[0]; window.__rid = id; await r.ref('raidLive/' + id + '/ghost').set({ x: .3, y: .4, t: Date.now(), hp: 0, dn: true, pw: 7, c: 3, n: 'Ghost' }); });
    await p.waitForSelector('.rfx-pc[data-u="ghost"].dn', { timeout: 4000 });
    // results: Done goes back to the lobby without a refresh
    await p.waitForSelector('.raid-victory-screen', { timeout: 60000 });
    await sleep(p, 800);
    const lines = await p.evaluate(() => document.querySelector('.raid-reward-lines').innerText); ok(/WORDS LANDED/.test(lines) && /PAID RISES/.test(lines), 'stats lines: ' + lines);
    await p.click('[data-raid-done]'); await sleep(p, 1200);
    ok(await p.locator('.raid-victory-screen').count() === 0, 'results screen still showing after Done');
    ok(await p.locator('[data-rfx]').count() === 0, 'fight layer left behind');
    ok(await p.locator('.raid-lobby-page,.raid-hero').count() > 0, 'lobby not back');
    const errs = h.errors.filter(e => !/qr\.png|404|example\.com|ERR_/.test(e)); ok(!errs.length, 'errors ' + errs.join(' | '));
    console.log('p93 ok');
  } finally { await h.close(); }
})().catch(e => { console.error('p93 FAIL', e.message); process.exit(1); });
