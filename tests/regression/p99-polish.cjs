// v6.18 polish: leave a live raid (rejoin-free, lobby comes back), raid follows Settings > Effects live, offline pill,
// repeated notices do not stack, chat box shrinks after sending, one highlighted admin filter, no "3 per day" text without a limit.
const H = require('../harness/harness.cjs');
const sleep = (p, ms) => p.waitForTimeout(ms);
const ok = (c, m) => { if (!c) throw new Error(m); };
(async () => {
  const h = await H.launch({ resetRtdb: true, dir: __dirname + '/../../dist', viewport: { width: 1366, height: 768 }, user: { me: 'insp.y@digitaldividedata.com', name: 'Polish T', firstName: 'Polish' } });
  const p = h.page, low = () => p.evaluate(() => document.documentElement.classList.contains('raid-lowfx'));
  const perf = (v) => p.evaluate((x) => document.documentElement.setAttribute('data-perf', x), v);
  try {
    await p.evaluate(() => { window.__raidPops = true; document.querySelectorAll('.tour-ov,.qg').forEach(e => e.remove()); });
    // notices
    const n = await p.evaluate(() => { for (let i = 0; i < 5; i++) document.querySelector('.palette-tile').click(); return [...document.querySelectorAll('.toast')].filter(t => /Palette:/.test(t.textContent)).length; });
    ok(n === 1, 'same notice stacked ' + n);
    // offline pill
    const pill = () => p.evaluate(() => document.querySelector('.status-pill[data-sync]').getAttribute('data-sync') + '|' + document.querySelector('.status-pill[data-sync]').textContent.trim());
    await h.ctx.setOffline(true); await sleep(p, 1500); const off = await pill(); ok(/Offline/.test(off), 'pill while offline: ' + off);
    await h.ctx.setOffline(false); await sleep(p, 1500); const on = await pill(); ok(!/Offline/.test(on), 'pill after reconnect: ' + on);
    // raid
    await p.click('#tab-shop'); await sleep(p, 400); await p.click('[data-cat="raid"]'); await sleep(p, 1500);
    ok(!/3 per day|Up to 3 paid/.test(await p.evaluate(() => document.querySelector('#view-shop').textContent)), 'old daily limit text');
    await p.click('[data-raid-cta]'); await sleep(p, 300); await p.click('[data-raid-host]'); await p.waitForSelector('.raid-room', { timeout: 8000 });
    await p.click('[data-raid-start]'); await p.waitForSelector('.raid-live-page', { timeout: 8000 }); await sleep(p, 1500);
    await perf('full'); await sleep(p, 100); ok(!(await low()), 'Full should show full raid effects');
    await perf('reduced'); await sleep(p, 100); ok(await low(), 'Office PC should lighten the raid');
    await perf('off'); await sleep(p, 100); ok(await low(), 'Minimal should lighten the raid'); await perf('full');
    await p.click('[data-raid-leave]'); ok(await p.evaluate(() => !!document.querySelector('.raid-live-page')), 'one click must not leave');
    await p.click('[data-raid-leave]'); await p.waitForSelector('[data-raid-cta]', { timeout: 8000 }); await sleep(p, 1500);
    const s = await p.evaluate(() => ({ live: !!document.querySelector('.raid-live-page'), rfx: document.querySelectorAll('[data-rfx]').length, dash: !!document.querySelector('#tab-dashboard').offsetParent }));
    ok(!s.live && !s.rfx && s.dash, 'leftovers after leaving ' + JSON.stringify(s));
    await p.reload({ waitUntil: 'load' }); await p.waitForSelector('#chat-fab:not([hidden])', { timeout: 20000 }); await sleep(p, 1500);
    await p.click('#tab-shop'); await sleep(p, 400); await p.click('[data-cat="raid"]'); await sleep(p, 2500);
    ok(!(await p.evaluate(() => !!document.querySelector('.raid-live-page'))), 'reload pulled the leaver back into the fight');
    // chat box
    await p.click('#chat-fab'); await sleep(p, 700); await p.click('#chat-input');
    const h0 = await p.evaluate(() => document.getElementById('chat-input').offsetHeight);
    await p.keyboard.type('long words here '.repeat(20)); const h1 = await p.evaluate(() => document.getElementById('chat-input').offsetHeight);
    await p.keyboard.press('Enter'); await sleep(p, 900); const h2 = await p.evaluate(() => document.getElementById('chat-input').offsetHeight);
    ok(h1 > h0 && h2 <= h0 + 2, 'chat box heights ' + [h0, h1, h2]);
    ok(!h.errors.filter(e => !/404|qr/i.test(e)).length, 'errors ' + h.errors.join('|'));
    console.log('p99 PASS');
  } finally { await h.close(); }
  process.exit(0);
})().catch(e => { console.error('p99 FAIL', e.message); process.exit(1); });
