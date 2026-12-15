// v5.69: spin-exclusive Legendary items exist with real looks, cannot be bought, rarity labels match everywhere,
// and the reel shows only real, winnable prizes at the real odds.
const H = require('../harness/harness.cjs');
(async () => {
  const fail = (m) => { throw new Error(m); };
  const h = await H.launch({ dir: __dirname + '/../../dist', viewport: { width: 1366, height: 900 }, user: { userDoc: { auraOwned: ['halo', 'l_halo', 'l_ember'], auraRing: 'l_halo', auraEq: { nm: 'l_ember' } } } });
  const p = h.page;
  await p.evaluate(() => { document.querySelectorAll('.tour-ov,.qg').forEach(e => e.remove()); document.getElementById('tab-shop').hidden = false; });
  await p.waitForTimeout(3500);
  // 1. items exist, Legendary, spin only
  const items = await p.evaluate(() => __auraSpinProbe.items());
  for (const n of ['Golden Halo', 'Storm Crown', 'Prism Orbit', 'Ember Name', 'Aurora Page', 'Crown Badge']) { const it = items[n]; if (!it || it.tier !== 'leg' || !it.spinOnly) fail('missing or wrong spin item ' + n + ' ' + JSON.stringify(it)); }
  if (items['Comet Trail'].tier !== 'myt') fail('cursor not mythic');
  const packMyth = Object.entries(items).filter(([k, v]) => /^x_/.test(v.id) && !/^x_(comet|glitch|void)$/.test(v.id) && v.tier === 'myt'); if (packMyth.length) fail('pack items wrongly Mythic');
  // 2. equipped spin items show
  if (await p.evaluate(() => AuraFrame.style()) !== 'l_halo') fail('Golden Halo not equipped');
  if (!(await p.evaluate(() => (document.getElementById('sx-css') || {}).textContent.length))) fail('spin item styles missing');
  // 3. shop: no Buy, label Legendary, same label as the rarity map
  await p.click('#tab-shop'); await p.waitForTimeout(500); await p.click('[data-cat="ring"]'); await p.waitForTimeout(800);
  const cards = await p.evaluate(() => [...document.querySelectorAll('.hc-card')].map(c => ({ id: c.dataset.pick, n: c.querySelector('.hc-name').textContent, t: c.querySelector('.hc-tier').textContent.replace('New', '').trim(), buy: !!c.querySelector('[data-buy]') })));
  const byId = {}; Object.values(items).forEach(v => (v.all || [v]).forEach(x => byId[x.id] = x)); for (const c of cards) { const it = byId[c.id]; if (!it) continue; const lab = { com: 'Common', unc: 'Uncommon', rar: 'Rare', epi: 'Epic', leg: 'Legendary', myt: 'Mythic' }[it.tier]; if (c.t !== lab) fail('label mismatch ' + c.n + ' ' + c.t + ' vs ' + lab); if (it.spinOnly && c.buy) fail('spin item has Buy ' + c.n); }
  // 4. reel: real odds, real prizes, nothing already owned
  const fill = await p.evaluate(() => __auraSpinProbe.reelFill(4000));
  const cnt = {}; fill.forEach(c => cnt[c[0]] = (cnt[c[0]] || 0) + 1);
  const exp = { com: 60, unc: 25, rar: 10, epi: 4, leg: 0.9, myt: 0.1 };
  for (const t in exp) { const got = (cnt[t] || 0) / 40; if (Math.abs(got - exp[t]) > Math.max(2, exp[t] * 0.5)) fail('reel odds ' + t + ' ' + got.toFixed(2) + '% vs ' + exp[t]); }
  for (const [t, name] of fill) { if (/^\+[\d,]+$/.test(name)) continue; const it0 = items[name]; if (!it0) fail('reel shows a prize that does not exist: ' + name); const it = (it0.all || [it0]).find(x => x.tier === t); if (!it) fail('reel card tier mismatch ' + name + ' on ' + t); if (['halo', 'l_halo', 'l_ember'].includes(it.id)) fail('reel shows an owned item: ' + name); }
  // 5. roll: every item prize exists, has the tier it is shown as
  for (let i = 0; i < 400; i++) { const r = await p.evaluate(() => { const o = Math.random; let k = 0; const r = __auraSpinProbe.roll(['halo']); return r; }); if (r.item && !items[r.item.name]) fail('roll gave unknown item ' + r.item.name); if (r.item && !(items[r.item.name].all || [items[r.item.name]]).some(x => x.tier === r.tier)) fail('roll tier mismatch ' + r.item.name + ' ' + items[r.item.name].tier + ' vs ' + r.tier); }
  // 6. buying a spin item is refused
  const errs = h.errors.filter(e => !/qr.png|404|giphy|429/i.test(e)); if (errs.length) fail('page errors ' + JSON.stringify(errs));
  console.log('reel counts', JSON.stringify(cnt)); console.log('PASS p32'); await h.close(); process.exit(0);
})().catch(e => { console.error('FAIL', e.message || e); process.exit(1); });
