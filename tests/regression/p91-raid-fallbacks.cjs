// Start works with older database rules (fallback chain), shows a compat notice, and the admin rules check lists every step.
const H = require('../harness/harness.cjs');
const sleep = (p, ms) => p.waitForTimeout(ms);
const ok = (c, m) => { if (!c) throw new Error(m); };
(async () => {
  const h = await H.launch({ resetRtdb: true, dir: __dirname + '/../../dist', viewport: { width: 1366, height: 1000 }, user: { me: 'fb.' + Date.now().toString(36) + '@digitaldividedata.com', name: 'Fall Back', firstName: 'Fall' } });
  const p = h.page;
  try {
    await p.evaluate(() => { window.__raidPops = true; document.querySelectorAll('.tour-ov,.qg').forEach(e => e.remove()); });
    await p.click('#tab-shop'); await sleep(p, 400); await p.click('[data-cat="raid"]'); await sleep(p, 1500);
    await p.click('[data-raid-cta]'); await sleep(p, 300); await p.click('[data-raid-host]'); await p.waitForSelector('.raid-room', { timeout: 8000 });
    // old rules: any start write that has limits or health is refused, plain state write passes
    await p.evaluate(() => { window.__upd = []; const r = window.__raidRdb(); const o = r.ref.bind(r); r.ref = function (path) { const x = o(path); if (/^raids\/[^/]+$/.test(path || '')) { const u = x.update.bind(x); x.update = function (d) { window.__upd.push(Object.keys(d).join(',')); if (d.lim || d.maxHp) return Promise.reject({ code: 'PERMISSION_DENIED' }); return u(d); }; } return x; }; });
    await p.click('[data-raid-start]'); await sleep(p, 2500);
    const tried = await p.evaluate(() => window.__upd);
    ok(tried.length >= 3 && /lim/.test(tried[0]) && !/lim|maxHp/.test(tried[tried.length - 1]), 'chain not tried: ' + JSON.stringify(tried));
    ok(await p.locator('.raid-live-page').count() === 1, 'fight did not start in compatibility mode');
    ok(await p.locator('[data-raid-compat]').count() === 1, 'compat notice missing');
    ok(await p.locator('[data-raid-starterr]').count() === 0, 'start error should not show');
    // hits: full write refused twice, then slim write used
    const mode = await p.evaluate(() => window.__raidStartMode); ok(mode && mode !== 'full', 'start mode not recorded: ' + mode);
    // admin check lists steps
    const rows = await p.evaluate(() => window.AuraRaid.probe());
    ok(Array.isArray(rows) && rows.length >= 5 && rows.every(r => r.n && typeof r.ok === 'boolean'), 'probe rows: ' + JSON.stringify(rows));
    const errs = h.errors.filter(e => !/qr\.png|404|example\.com|ERR_|raid start failed/.test(e)); ok(!errs.length, 'errors ' + errs.join(' | '));
    console.log('p91 ok');
  } finally { await h.close(); }
})().catch(e => { console.error('p91 FAIL', e.message); process.exit(1); });
