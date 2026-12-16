// v5.77 Word Ladder: no word twice in a row, no early repeats in small slots, memory survives a reload, safe fallback when a slot is empty.
const H = require('../harness/harness.cjs');
const path = require('path');
(async () => {
  const cfg = { eco: { word: { minLen: 4, maxLen: 8, categories: ['Animals', 'Food'], rotation: ['Animals', 'Food'], ladderCategories: ['Animals', 'Food'], ladderLevels: ['e', 'm', 'h', 'mixed'], ladderDefault: 'mixed', ladderMultE: 100, ladderMultM: 125, ladderMultH: 150, ladderMultMixed: 120, clue: true, clueAfter: 2, hcost: 25, fact: true, names: true, tw: { plain: true, start: false, hard: false, five: false } } } };
  const h = await H.launch({ dir: path.join(__dirname, '../../dist'), viewport: { width: 1366, height: 768 }, user: { configApp: cfg } });
  const p = h.page;
  const fail = (m) => { throw new Error(m); };
  await p.evaluate(() => { document.querySelectorAll('.tour-ov,.qg').forEach(e => e.remove()); document.getElementById('tab-shop').hidden = false; });
  await p.click('#tab-shop'); await p.waitForTimeout(400); await p.click('[data-cat="word"]'); await p.waitForTimeout(800);

  // 1) Pools are unique and never empty, even for slots with 0 words (Animals / Hard / 8 letters).
  const pools = await p.evaluate(() => {
    const out = {};
    [['all', 'mixed'], ['Animals', 'm'], ['Animals', 'h'], ['Food', 'h'], ['Food', 'e']].forEach(([c, l]) => { for (let L = 4; L <= 8; L++) { const P = AuraGames.ladderPool(L, c, l); out[c + '/' + l + '/' + L] = { n: P.length, uniq: new Set(P).size, ok: P.every(w => /^[A-Z]{4,8}$/.test(w)) }; } });
    return out;
  });
  for (const k in pools) { const v = pools[k]; if (!v.n) fail('empty pool ' + k); if (v.uniq !== v.n) fail('duplicates in pool ' + k); if (!v.ok) fail('bad word in pool ' + k); }
  console.log('pools ok', Object.keys(pools).length, 'smallest', Math.min(...Object.values(pools).map(v => v.n)));

  // 2) 60 rounds: never the same word twice in a row, and no repeat inside a pool-sized window.
  await p.evaluate(() => AuraGames.endless(true)); await p.waitForTimeout(200);
  const run = async (n) => p.evaluate((n) => { const ws = []; for (let i = 0; i < n; i++) { AuraGames.endless(true); ws.push(AuraGames.wdState().t.word); } return ws; }, n);
  const ws = await run(60);
  for (let i = 1; i < ws.length; i++) if (ws[i] === ws[i - 1]) fail('same word twice in a row: ' + ws[i] + ' at ' + i);
  const poolN = await p.evaluate(() => { const S = AuraGames.wdState(); return AuraGames.ladderPool(S.t.word.length, 'all', 'mixed').length; });
  const win = Math.max(1, Math.min(poolN - 2, 10));
  for (let i = 0; i < ws.length; i++) for (let j = i + 1; j < Math.min(ws.length, i + 1 + win); j++) if (ws[i] === ws[j]) fail('repeat within ' + win + ': ' + ws[i]);
  console.log('60 rounds ok, window', win, 'distinct', new Set(ws).size);

  // 3) Smallest slot (Animals / Medium): still no back-to-back repeats.
  await p.click('[data-wd-pick-cat="Animals"]'); await p.waitForTimeout(150); await p.click('[data-wd-pick-level="m"]'); await p.waitForTimeout(150);
  const small = await run(30);
  for (let i = 1; i < small.length; i++) if (small[i] === small[i - 1]) fail('small slot repeat: ' + small[i]);
  console.log('small slot ok', new Set(small).size, 'distinct of 30');

  // 4) Memory survives leaving the ladder and coming back (the old bug).
  const last = await p.evaluate(() => AuraGames.wdState().t.word);
  const after = await p.evaluate(() => { AuraGames.endless(false); AuraGames.endless(true); return AuraGames.wdState().t.word; });
  if (after === last) fail('repeat after leaving and coming back: ' + after);
  const seenLen = await p.evaluate(() => JSON.parse(localStorage.getItem('aura.ladderSeen') || '[]').length);
  if (!(seenLen >= 5)) fail('recent words not remembered: ' + seenLen);

  // 5) Safe fallback: broken storage and an emptied bank still give a valid word.
  const fb = await p.evaluate(() => {
    localStorage.setItem('aura.ladderSeen', '{broken'); AuraGames.endless(true); const a = AuraGames.wdState().t.word;
    const keep = window.AuraWordBank.categories.Animals; window.AuraWordBank.categories.Animals = []; let b = '';
    try { AuraGames.endless(true); b = AuraGames.wdState().t.word; } finally { window.AuraWordBank.categories.Animals = keep; }
    return [a, b];
  });
  if (!fb.every(w => /^[A-Z]{4,8}$/.test(w))) fail('fallback word invalid: ' + fb);
  console.log('fallbacks ok', fb.join(' '));
  await h.close();
  console.log('p60 ladder no-repeat passed');
})().catch(e => { console.error('FAIL', e.message); process.exit(1); });
