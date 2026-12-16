const H = require('../harness/harness.cjs');
const fs = require('fs');
const path = require('path');
(async () => {
  const h = await H.launch({ dir: path.join(__dirname, '../../dist'), viewport: { width: 1366, height: 768 }, user: { me: 'reaksa.heng@digitaldividedata.com', name: 'Raid Admin', firstName: 'Raid' } });
  const p = h.page;
  await p.evaluate(() => { document.querySelectorAll('.tour-ov,.qg').forEach(e => e.remove()); });
  await p.click('#tab-shop'); await p.waitForTimeout(300); await p.click('[data-cat="raid"]'); await p.waitForTimeout(300);
  const out = path.join(__dirname, '../output/raid-final'); fs.mkdirSync(out, { recursive: true });
  const bosses = ['storm', 'inferno', 'void', 'frost'];
  for (const boss of bosses) {
    await p.evaluate((id) => {
      const root = document.querySelector('.raid-page');
      if (!root || !window.AuraRaidEngine) return;
      window.AuraRaidEngine.start(root, 'shot-' + id, { boss: id, diff: 'normal', players: { me: { name: 'You' } }, maxHp: 150000, startAt: Date.now(), endAt: Date.now() + 240000, state: 'live' });
    }, boss);
    await p.waitForTimeout(300);
    for (const state of ['calm', 'angry', 'final']) {
      await p.evaluate((s) => { const root = document.querySelector('.raid-live-page'); if (root) { root.dataset.shotPhase = s; if (s === 'final' && !root.querySelector('.raid-final-banner')) { const b = document.createElement('div'); b.className = 'raid-final-banner'; b.textContent = 'FINAL PUSH'; root.appendChild(b); } } }, state);
      await p.screenshot({ path: path.join(out, boss + '-' + state + '.png'), fullPage: true });
    }
    await p.evaluate(() => { const root = document.querySelector('.raid-live-page'); if (root) root.innerHTML = '<section class="raid-live-page raid-results-page"><header class="raid-live-head"><div><span class="raid-eyebrow">TEAM RAID / RESULTS</span><h2>The core is broken.</h2><p>Your reward was added to Aura.</p></div><div class="raid-live-stats"><b>+20,000</b><small>Aura</small></div></header><div class="raid-results-card"><b>Reward added once.</b><p>Practice rooms, low-hit runs, and duplicate claims never pay twice.</p></div></section>'; });
    await p.screenshot({ path: path.join(out, boss + '-victory-results.png'), fullPage: true });
  }
  await p.setViewportSize({ width: 390, height: 844 });
  await p.screenshot({ path: path.join(out, 'phone-lobby.png'), fullPage: true });
  console.log(JSON.stringify({ out, errors: h.errors.filter(e => !/qr\.png|404/.test(e)) }));
  await h.close();
})().catch(e => { console.error(e.stack || e); process.exitCode = 1; });
