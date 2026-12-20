// In-game inputs: random letters do nothing, no Next button, click rate limit, lit word crits once, combo shows real value.
const H = require('../harness/harness.cjs');
const sleep = (p, ms) => p.waitForTimeout(ms);
const ok = (c, m) => { if (!c) throw new Error(m); };
(async () => {
  const h = await H.launch({ resetRtdb: true, dir: __dirname + '/../../dist', viewport: { width: 1366, height: 768 }, user: { me: 'in.' + Date.now().toString(36) + '@digitaldividedata.com', name: 'Solo In', firstName: 'Solo' } });
  const p = h.page;
  try {
    await p.evaluate(() => document.querySelectorAll('.tour-ov,.qg').forEach(e => e.remove()));
    await p.click('#tab-shop'); await sleep(p, 400); await p.click('[data-cat="raid"]'); await sleep(p, 1200);
    await p.locator('[data-raid-host]').click(); await p.waitForSelector('.raid-room', { timeout: 8000 });
    await p.locator('[data-raid-start]').click(); await p.waitForSelector('.raid-live-page', { timeout: 8000 });
    await sleep(p, 3600);
    await p.evaluate(() => { const A = window.AuraApp; const o = A.eco; A.eco = function () { const e = o.apply(this, arguments); try { e.raid = Object.assign({}, e.raid, { play: Object.assign({}, e.raid && e.raid.play, { antiBot: false, typoLockMs: 300 }) }); } catch (x) {} return e; }; });
    await p.evaluate(() => { window.__fx = []; addEventListener('aura:raid-fx', e => window.__fx.push(e.detail.type)); });
    const dmg = () => p.evaluate(() => Number(document.querySelector('[data-raid-your-damage]').textContent) || 0);
    ok(await p.locator('.raid-next-btn').count() === 0, 'Next button still there');
    ok(await dmg() === 0, 'damage not 0 at start');
    // random letters: wrong word, short, long
    const inp = p.locator('[data-raid-word]');
    for (const t of ['abc', 'zzzzzzzz', 'qwer', 'xyz1']) { await inp.fill(t); await sleep(p, 120); }
    ok(await dmg() === 0, 'random letters did damage: ' + await dmg());
    // click rate limit: 30 instant clicks count once
    await p.evaluate(() => { const b = document.querySelector('[data-raid-hit]'); for (let i = 0; i < 30; i++) b.click(); });
    const afterBurst = await dmg(); ok(afterBurst === 100, 'burst of 30 instant clicks should be 100, got ' + afterBurst);
    await sleep(p, 100); await p.evaluate(() => document.querySelector('[data-raid-hit]').click());
    ok(await dmg() === 200, 'slow click did not count, got ' + await dmg());
    // lit word: chip visible, real word, crit once
    await p.waitForFunction(() => { const c = document.querySelector('[data-raid-chip]'); return c && c.getAttribute('data-state') === 'lit' && parseFloat(document.querySelector('[data-raid-chip-bar]').style.width) > 60; }, null, { timeout: 25000 });
    const word = await p.evaluate(() => document.querySelector('[data-raid-chip-word]').textContent);
    ok(/^[A-Z]{3,8}$/.test(word), 'bad word ' + word);
    await inp.fill('nope'); await sleep(p, 100); ok(await dmg() === 200, 'wrong word did damage');
    await inp.fill(word.toLowerCase()); await sleep(p, 200);
    ok(await dmg() === 1200, 'lit word crit should add 1000, got ' + await dmg());
    await sleep(p, 300); await p.evaluate((w) => { const i = document.querySelector('[data-raid-word]'); i.value = w; i.dispatchEvent(new Event('input', { bubbles: true })); }, word); await sleep(p, 200);
    ok(await dmg() === 1200, 'same word crit twice: ' + await dmg());
    ok(await p.evaluate(() => document.querySelector('[data-raid-chip]').getAttribute('data-state') === 'done'), 'chip should show done after crit');
    const cmb = await p.evaluate(() => document.querySelector('[data-raid-combo]').textContent); ok(cmb === '×1.0', 'solo combo should be ×1.0, got ' + cmb);
    // damage reaches the shared boss
    await sleep(p, 1500);
    const stored = await p.evaluate(() => firebase.database().ref('raids').once('value').then(s => { const r = s.val() || {}; const k = Object.keys(r)[0]; const hs = (r[k] && r[k].hits) || {}; return Object.values(hs).reduce((a, x) => a + (x.dmg || 0), 0); }));
    ok(stored === 1200, 'stored damage should be 1200, got ' + stored);
    const fxs = await p.evaluate(() => window.__fx); ok(['hit', 'crit', 'word-miss'].every(x => fxs.includes(x)), 'animation events missing, got: ' + fxs.join(','));
    const errs = h.errors.filter(e => !/qr\.png|404/.test(e)); ok(!errs.length, 'page errors: ' + errs.join(' | '));
    console.log('p83 ok');
  } finally { await h.close(); }
})().catch(e => { console.error('p83 FAIL', e.message); process.exit(1); });
