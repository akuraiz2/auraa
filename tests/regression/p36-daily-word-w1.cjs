// v5.74 Phase W1: category cycle, schedules, clue and fact coverage.
const H = require('../harness/harness.cjs');
const fs = require('fs'), path = require('path');
const O = path.join(__dirname, '../output/p36/'); fs.mkdirSync(O, { recursive: true });
(async () => {
  const cfg = { eco: { word: { minLen: 4, maxLen: 8, categories: ['Animals', 'Food'], rotation: ['Animals', 'Food'], clue: true, clueAfter: 2, hcost: 25, fact: true, names: true, tw: { plain: true, start: false, hard: false, five: false } } } };
  const h = await H.launch({ dir: path.join(__dirname, '../../dist'), viewport: { width: 1366, height: 768 }, user: { configApp: cfg } });
  const p = h.page;
  await p.evaluate(() => { document.querySelectorAll('.tour-ov,.qg').forEach(e => e.remove()); document.getElementById('tab-shop').hidden = false; });
  await p.click('#tab-shop'); await p.waitForTimeout(500); console.log('checkpoint shop'); await p.click('[data-cat="word"]'); await p.waitForTimeout(1200); console.log('checkpoint word');
  const W = await p.evaluate(() => { const a = AuraGames.wdFor(AuraGames.day()), next = AuraGames.wdFor(tzDateKey(Date.now() + 86400000)); return { word: a.word, cat: a.category, nextCat: next.category, fact: a.item && a.item.fact, clue: a.item && a.item.clue }; });
  console.log('today', JSON.stringify(W));
  if (!['Animals', 'Food'].includes(W.cat)) throw new Error('category not enabled');
  if (W.cat === W.nextCat) console.log('same category allowed at small rotation size');
  await p.screenshot({ path: path.join(O, '01-player-start.png') });
  if (await p.$('[data-wdclue]') === null) throw new Error('clue button missing');
  const locked = await p.evaluate(() => document.querySelector('[data-wdclue]').disabled); if (!locked) throw new Error('clue unlocked early');
  const wrongGuess = await p.evaluate(() => { const w = AuraGames.wdState().t.word; return w.split('').map(() => 'Z').join('') === w ? 'A'.repeat(w.length) : 'Z'.repeat(w.length); });
  for (let i = 0; i < 2; i++) { const g = String.fromCharCode(90 - i).repeat(wrongGuess.length); await p.keyboard.type(g.toLowerCase()); await p.keyboard.press('Enter'); await p.waitForTimeout(1200); }
  await p.click('[data-cat="sprint"]'); await p.click('[data-cat="word"]'); await p.waitForTimeout(300); console.log('wrong state', JSON.stringify(await p.evaluate(() => AuraGames.wdState().s)));
  if (await p.evaluate(() => document.querySelector('[data-wdclue]').disabled)) throw new Error('clue stayed locked');
  await p.click('[data-wdclue]'); await p.waitForTimeout(300);
  if ((await p.textContent('.wd-clue')).indexOf(W.clue) < 0) throw new Error('clue text missing');
  await p.screenshot({ path: path.join(O, '02-player-clue.png') });
  await p.evaluate(() => { AuraApp.preview({ eco: { word: { categorySchedule: '2027-01-05 Cambodia', categories: ['Cambodia'], rotation: ['Cambodia'] } } }); });
  const scheduled = await p.evaluate(() => AuraGames.wdCategory('2027-01-05')); if (scheduled !== 'Cambodia') throw new Error('schedule did not beat rotation: ' + scheduled);
  await p.evaluate(() => AuraApp.preview({ eco: { word: { retired: { MANGO: true }, categories: ['Food'], rotation: ['Food'] } } }));
  const retired = await p.evaluate(() => AuraGames.wdFor('2027-02-01').word); if (retired === 'MANGO') throw new Error('retired word selected');
  await p.evaluate(() => AuraApp.preview(null));
  await p.evaluate(() => { const a = document.getElementById('tab-admin'); if (a) a.hidden = false; try { ADMIN_EMAILS.push(state.user.email.toLowerCase()); } catch (e) {} a.click(); }); await p.waitForTimeout(700);
  await p.evaluate(() => { const b = document.querySelector('[data-admin-tab="control"]'); if (b) b.click(); AuraCC.render(); }); await p.waitForTimeout(700);
  await p.evaluate(() => { const b = document.querySelector('[data-cct="eco"]'); if (b) b.click(); }); await p.waitForTimeout(500);
  if (await p.$('[data-chk="eco.word.categories.Animals"]') === null) throw new Error('category controls missing');
  if (!/Next seven days/.test(await p.textContent('#cc-root'))) throw new Error('preview missing');
  await p.screenshot({ path: path.join(O, '03-admin-word.png') });
  const errs = h.errors.filter(e => !/qr.png|404|giphy|429/i.test(e)); console.log('ERR', JSON.stringify(errs));
  if (errs.length) throw new Error('page errors ' + JSON.stringify(errs));
  console.log('PASS p36'); await h.close(); process.exit(0);
})().catch(e => { console.error('FAIL', e.message || e); process.exit(1); });
