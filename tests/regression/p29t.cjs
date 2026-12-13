// v5.61: Control Center settings for Type Sprint + Daily Word, and the motion polish states.
const H = require('../harness/harness.cjs');
const fs = require('fs'), path = require('path');
const O = path.join(__dirname, '../output/p29/'); fs.mkdirSync(O, { recursive: true });
(async () => {
  const h = await H.launch({ dir: path.join(__dirname, '../../dist'), viewport: { width: 1366, height: 768 } });
  const p = h.page;
  await p.evaluate(() => { document.querySelectorAll('.tour-ov,.qg').forEach(e => e.remove()); document.documentElement.setAttribute('data-perf', 'full'); const a = document.getElementById('tab-admin'); if (a) a.hidden = false; document.getElementById('tab-shop').hidden = false; });

  // ---------- Control Center: new sections ----------
  await p.evaluate(() => { try { ADMIN_EMAILS.push(state.user.email.toLowerCase()); } catch (e) { } const t = document.getElementById('tab-admin'); t.hidden = false; t.click(); }); await p.waitForTimeout(800);
  await p.evaluate(() => { const b = document.querySelector('[data-admin-tab="control"]'); if (b) b.click(); if (window.AuraCC) AuraCC.render(); }); await p.waitForTimeout(800);
  await p.evaluate(() => { const b = document.querySelector('[data-cct="eco"]'); if (b) b.click(); }); await p.waitForTimeout(600);
  const ids = await p.evaluate(() => ['eco.sprint.max', 'eco.sprint.mult.0', 'eco.sprint.plays', 'eco.sprint.secs', 'eco.sprint.top', 'eco.sprint.cap', 'eco.sprint.clean', 'eco.word.pay.0', 'eco.word.pay.5', 'eco.word.step', 'eco.word.smax'].map(k => { const i = document.querySelector('[data-num="' + k + '"]'); return k + '=' + (i ? i.value : 'MISSING'); }));
  console.log('cc inputs', ids.join(' '));
  console.log('cc twists', await p.evaluate(() => document.querySelectorAll('[data-chk^="eco.sprint.tw."]').length + ' sprint, ' + document.querySelectorAll('[data-chk^="eco.word.tw."]').length + ' word'));
  await p.evaluate(() => { const h = [...document.querySelectorAll('.cc-sec h3')].find(x => x.textContent === 'Type Sprint'); if (h) h.scrollIntoView({ block: 'start' }); window.scrollBy(0, -90); });
  await p.waitForTimeout(300); await p.screenshot({ path: O + '01-cc-games.png' });
  // edit a value -> draft becomes dirty, estimate mentions the three games
  await p.evaluate(() => { const i = document.querySelector('[data-num="eco.sprint.max"]'); if (i) { i.value = '4500'; i.dispatchEvent(new Event('input', { bubbles: true })); } });
  console.log('estimate', JSON.stringify(await p.evaluate(() => (document.querySelector('#cc-root .cc-est') || {}).textContent || '')));

  // ---------- settings take effect (preview on this screen) ----------
  await p.evaluate(() => { const c = AuraApp.raw(); c.eco.sprint = Object.assign({}, c.eco.sprint, { max: 4500, secs: 20, clean: 0, tw: { surge: false, blackout: false, combo: false, numbers: false, gold: true, sudden: false } }); c.eco.word = Object.assign({}, c.eco.word, { pay: [9000, 8000, 7000, 6000, 5000, 4000], tw: { plain: false, start: false, hard: true, five: false } }); AuraApp.preview(c); });
  await p.click('#tab-shop'); await p.waitForTimeout(500);
  await p.click('[data-cat="sprint"]'); await p.waitForTimeout(700);
  console.log('intro says', JSON.stringify(await p.evaluate(() => (document.querySelector('.ts-hero b') || {}).textContent)), '| promise', JSON.stringify(await p.evaluate(() => (document.querySelector('.ts .hc-promise') || {}).textContent)));
  await p.click('[data-tsgo]'); await p.waitForTimeout(450);
  await p.screenshot({ path: O + '02-mutator-scan.png' });
  console.log('rolled', await p.evaluate(() => AuraGames.ts().mut.id), 'time', await p.evaluate(() => AuraGames.ts().timeMs));
  // catch the GO beat
  await p.waitForFunction(() => { const b = document.querySelector('.ts-cd b'); return b && b.textContent === 'GO'; }, null, { timeout: 6000 });
  await p.screenshot({ path: O + '03-go.png' });
  await p.waitForSelector('#ts-in');
  for (let k = 0; k < 6; k++) { const w = await p.evaluate(() => { const t = AuraGames.ts(); return t.words[t.i].w; }); await p.keyboard.type(k === 2 ? w + 'q' : w, { delay: 70 }); await p.keyboard.press('Space'); if (k === 3) { await p.waitForTimeout(60); await p.screenshot({ path: O + '04-word-commit.png' }); } }
  console.log('just class', await p.evaluate(() => !!document.querySelector('.ts-w.just')));
  await p.evaluate(() => { AuraGames.ts().endAt = Date.now() + 4200; AuraGames.bar(); }); await p.waitForTimeout(1400);
  console.log('low-time state', await p.evaluate(() => document.querySelector('.ts.rm').classList.contains('low')));
  await p.screenshot({ path: O + '05-low-time.png' });
  await p.waitForTimeout(3600);
  await p.evaluate(() => window.AuraFX && AuraFX.close(true)); await p.waitForTimeout(250);
  await p.screenshot({ path: O + '06-result-countup.png' });
  await p.waitForTimeout(900);
  console.log('result', JSON.stringify(await p.evaluate(() => AuraGames.ts().res)), 'shown reward text', JSON.stringify(await p.evaluate(() => [...document.querySelectorAll('.ts-rs b')].map(b => b.textContent))));
  await p.screenshot({ path: O + '07-result-final.png' });

  // Daily Word follows the admin twist list
  await p.click('[data-cat="word"]'); await p.waitForTimeout(700);
  console.log('word twist', await p.evaluate(() => AuraGames.wdFor(AuraGames.day()).twist.id), '| promise', JSON.stringify(await p.evaluate(() => (document.querySelector('.wd .hc-promise') || {}).textContent)));
  const W = await p.evaluate(() => AuraGames.wdFor(AuraGames.day()).word);
  const g1 = W.split('').reverse().join('');
  await p.keyboard.type(g1.toLowerCase(), { delay: 25 }); await p.keyboard.press('Enter');
  await p.waitForTimeout(250);
  console.log('keys before flip done', await p.evaluate(() => document.querySelectorAll('.wd-k.s-g,.wd-k.s-p,.wd-k.s-a').length));
  await p.screenshot({ path: O + '08-word-flip-mid.png' });
  await p.waitForTimeout(120 * W.length + 700);
  console.log('keys after flip', await p.evaluate(() => document.querySelectorAll('.wd-k.s-g,.wd-k.s-p,.wd-k.s-a').length), 'popped', await p.evaluate(() => document.querySelectorAll('.wd-k.chg').length));
  await p.screenshot({ path: O + '09-word-keys.png' });
  console.log('ERR', JSON.stringify(h.errors.filter(e => !/qr.png|404|giphy|429/i.test(e))));
  process.exit(0);
})();
