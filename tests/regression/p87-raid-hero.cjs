// Lobby hero: media slot + champion card come from admin settings, bad links are ignored, buttons work, difficulty cards show real numbers.
const H = require('../harness/harness.cjs');
const sleep = (p, ms) => p.waitForTimeout(ms);
const ok = (c, m) => { if (!c) throw new Error(m); };
(async () => {
  const h = await H.launch({ resetRtdb: true, dir: __dirname + '/../../dist', viewport: { width: 1366, height: 900 }, user: { me: 'hr.' + Date.now().toString(36) + '@digitaldividedata.com', name: 'Solo Hr', firstName: 'Solo' } });
  const p = h.page;
  try {
    await p.evaluate(() => { const A = window.AuraApp, o = A.eco; A.eco = function () { const e = o.apply(this, arguments); try { e.raid = Object.assign({}, e.raid, { ui: Object.assign({}, e.raid && e.raid.ui, { heroMedia: 'https://example.com/thumb.webm', championName: 'Top Tester', championPhoto: 'javascript:alert(1)', championDmg: 123456 }) }); } catch (x) {} return e; }; document.querySelectorAll('.tour-ov,.qg').forEach(e => e.remove()); });
    await p.click('#tab-shop'); await sleep(p, 400); await p.click('[data-cat="raid"]'); await sleep(p, 1500);
    ok(await p.locator('[data-raid-media] video[src="https://example.com/thumb.webm"]').count() === 1, 'hero video slot missing');
    const champ = await p.evaluate(() => { const c = document.querySelector('[data-raid-champ]'); return c ? { t: c.innerText, img: !!c.querySelector('img') } : null; });
    ok(champ && /Top Tester/.test(champ.t) && /123,456/.test(champ.t) && !champ.img, 'champion card wrong: ' + JSON.stringify(champ));
    const diffs = await p.evaluate(() => Array.from(document.querySelectorAll('[data-raid-diff]')).map(b => b.innerText.replace(/\s+/g, ' ')));
    ok(/0\.6.*40,000/.test(diffs[0]) && /1.*120,000/.test(diffs[1]) && /1\.6.*300,000/.test(diffs[2]), 'difficulty cards wrong: ' + diffs.join(' | '));
    ok(await p.locator('[data-raid-me]').innerText().then(t => /no limit/.test(t) && /×1\.2/.test(t)), 'personal bar missing');
    await p.click('[data-raid-boss="void"]'); await sleep(p, 500);
    ok(/VOID KRAKEN/.test(await p.locator('[data-raid-hero]').innerText()), 'hero did not follow the chosen boss');
    await p.locator('[data-raid-cta]').click(); await p.waitForSelector('.raid-room', { timeout: 8000 });
    const errs = h.errors.filter(e => !/qr\.png|404|example\.com|ERR_/.test(e)); ok(!errs.length, 'page errors: ' + errs.join(' | '));
    console.log('p87 ok');
  } finally { await h.close(); }
})().catch(e => { console.error('p87 FAIL', e.message); process.exit(1); });
