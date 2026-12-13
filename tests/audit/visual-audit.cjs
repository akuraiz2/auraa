// Visual + perf audit. Not part of `npm test`. Run: node tests/audit/visual-audit.cjs [perf]
// Writes screenshots to tests/output/audit/ and prints per-screen stats.
const H = require('../harness/harness.cjs');
const path = require('path'), fs = require('fs');
const PERF = process.argv[2] || 'auto';
const OUT = path.join(__dirname, '../output/audit', PERF);
fs.mkdirSync(OUT, { recursive: true });

(async () => {
  const h = await H.launch({ dir: path.join(__dirname, '../../dist'), viewport: { width: 1366, height: 768 } });
  const p = h.page;
  const t0 = Date.now();
  await p.evaluate((perf) => {
    document.querySelectorAll('.tour-ov,.qg').forEach(e => e.remove());
    if (perf !== 'auto') document.documentElement.setAttribute('data-perf', perf);
    document.getElementById('tab-shop').hidden = false;
    const a = document.getElementById('tab-admin'); if (a) a.hidden = false;
  }, PERF);

  async function stats(name) {
    await p.evaluate(() => document.querySelectorAll('.toast,.toast-wrap').forEach(e => e.remove()));
    const s = await p.evaluate(() => {
      let bf = 0, bfList = [];
      const all = document.querySelectorAll('body *');
      for (const el of all) {
        if (!el.offsetParent && getComputedStyle(el).position !== 'fixed') continue;
        const cs = getComputedStyle(el);
        const v = cs.backdropFilter || cs.webkitBackdropFilter;
        if (v && v !== 'none') { bf++; if (bfList.length < 6) bfList.push((el.id ? '#' + el.id : '') + '.' + String(el.className).split(' ')[0]); }
      }
      const anims = document.getAnimations().filter(a => a.playState === 'running');
      const inf = anims.filter(a => { const t = a.effect && a.effect.getTiming && a.effect.getTiming(); return t && t.iterations === Infinity; });
      return {
        perf: document.documentElement.getAttribute('data-perf'),
        nodes: all.length, backdrop: bf, bfList,
        anims: anims.length, infinite: inf.length,
        infList: inf.slice(0, 6).map(a => (a.animationName || a.id || '?') + '@' + ((a.effect && a.effect.target && (a.effect.target.id || String(a.effect.target.className).split(' ')[0])) || '')),
        hscroll: document.documentElement.scrollWidth > window.innerWidth + 1,
      };
    });
    await p.screenshot({ path: path.join(OUT, name + '.png') });
    console.log(name.padEnd(14), JSON.stringify(s));
  }

  // seed a few tasks + log entries
  await p.evaluate(() => {
    try {
      for (let i = 0; i < 3; i++) state.logEntries.push({ entryId: 'e' + i, taskId: String(5000 + i), status: i ? 'Submitted' : 'Skipped', loggedAtISO: new Date().toISOString(), startISO: new Date().toISOString(), syncStatus: 'Synced', project: 'Demo', frames: '1', objects: '3' });
    } catch (e) {}
  });
  const tab = async (id) => { await p.click('#' + id); await p.waitForTimeout(700); };
  await tab('tab-capture'); await stats('01-capture');
  await tab('tab-dashboard'); await stats('02-dashboard');
  await tab('tab-guide'); await stats('03-feed');
  await tab('tab-shop'); await stats('04-shop');
  for (const c of ['spin', 'game', 'ach', 'ring']) {
    const el = await p.$('[data-cat="' + c + '"]');
    if (el) { await el.click(); await p.waitForTimeout(700); await stats('05-shop-' + c); }
  }
  const adm = await p.$('#tab-admin:not([hidden])');
  if (adm) { await tab('tab-admin'); await stats('06-admin'); }
  await tab('tab-capture');
  const gear = await p.$('#settings-btn, [data-open="settings"], button[aria-label*="Settings" i]');
  if (gear) { await gear.click(); await p.waitForTimeout(700); await stats('07-settings'); await p.keyboard.press('Escape'); }
  const chat = await p.$('#chat-fab, .chat-fab, button[aria-label*="chat" i]');
  if (chat) { await chat.click(); await p.waitForTimeout(800); await stats('08-chat'); await p.keyboard.press('Escape'); }

  // narrow laptop width
  await p.setViewportSize({ width: 1024, height: 640 });
  await tab('tab-capture'); await stats('09-capture-1024');
  await tab('tab-shop'); await stats('10-shop-1024');

  const errs = h.errors.filter(e => !/qr.png|404|giphy|429/i.test(e));
  console.log('ERR', JSON.stringify(errs), 'total ms', Date.now() - t0);
  process.exit(0);
})();
