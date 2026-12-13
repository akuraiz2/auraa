// v5.60: void guard (stats + rewards come back out), Type Sprint, Daily Word.
const H = require('../harness/harness.cjs');
const fs = require('fs'), path = require('path');
const O = path.join(__dirname, '../output/p28/'); fs.mkdirSync(O, { recursive: true });
(async () => {
  const h = await H.launch({ dir: path.join(__dirname, '../../dist'), viewport: { width: 1366, height: 768 } });
  const p = h.page;
  const U = () => p.evaluate(() => { const d = window.__fake.getDoc('users/' + state.user.email.toLowerCase()) || {}; return { aura: d.aura || 0, spent: d.auraSpent || 0, claims: d.auraClaims || {}, void: d.auraVoid || {}, voids: d.totalVoids || 0, games: d.auraGames || null }; });
  await p.evaluate(() => document.querySelectorAll('.tour-ov,.qg').forEach(e => e.remove()));

  // ---------- void guard ----------
  const today = await p.evaluate(() => tzDateKey(Date.now()));
  await p.evaluate((today) => {
    const now = Date.now();
    for (let i = 0; i < 41; i++) state.logEntries.push({ entryId: 'v' + i, idempotencyKey: 'k' + i, taskId: String(9000 + i), status: i % 3 ? 'Submitted' : 'Skipped', skipExplanation: i % 3 ? '' : 'Not a freeway', objects: 3, currentDate: today, syncStatus: 'Logged manually', loggedAtISO: new Date(now - (41 - i) * 60000).toISOString(), startISO: new Date(now - (42 - i) * 60000).toISOString(), endISO: new Date(now - (41 - i) * 60000).toISOString(), actId: i === 0 ? 'act0' : undefined });
    window.__fake.setDoc('activity/act0', { email: state.user.email.toLowerCase(), taskId: '9000', status: 'Skipped' });
    window.__fake.setDoc('spins/' + state.user.email.toLowerCase(), { day: today, used: 3, paid: 0, total: 3, pL: 0, pM: 0, hist: [] });
    persistLog(); updateDailyGoal();
  }, today);
  await p.waitForTimeout(1500);
  const u0 = await U();
  console.log('level claimed at 41', JSON.stringify(u0.claims[today] || []), 'aura', u0.aura);
  await p.evaluate(() => { window.wS = null; });
  // open the spin tab once so the spin state loads
  await p.evaluate(() => { document.getElementById('tab-shop').hidden = false; }); await p.click('#tab-shop'); await p.waitForTimeout(500);
  const sp = await p.$('[data-cat="spin"]'); if (sp) { await sp.click(); await p.waitForTimeout(900); }
  await p.click('#tab-dashboard'); await p.waitForTimeout(500);

  const voidOne = async (id) => { p.evaluate((id) => voidEntry(id), id); await p.waitForSelector('[data-confirm]'); const msg = await p.textContent('.modal-msg'); await p.click('[data-confirm]'); await p.waitForTimeout(900); return msg; };
  const m1 = await voidOne('v0');
  console.log('void#1 dialog says:', JSON.stringify(m1));
  const u1 = await U();
  console.log('after void#1: claims', JSON.stringify(u1.claims[today] || []), 'spent', u1.spent, 'ledger', JSON.stringify(u1.void[today] || null), 'voids', u1.voids);
  const dl = await p.evaluate((d) => window.__fake.getDoc('dailyLogs/' + state.user.email.toLowerCase() + '_' + d), today);
  console.log('dailyLogs after void', JSON.stringify(dl));
  console.log('activity marked', JSON.stringify(await p.evaluate(() => window.__fake.getDoc('activity/act0'))));
  // void down to 29 live tasks: earned spins drop from 3 to 2, so one used spin is charged
  for (let i = 1; i <= 11; i++) { await p.evaluate((id) => { const e = state.logEntries.find(x => x.entryId === id); e.syncStatus = 'Voided'; e.voidedAtISO = new Date().toISOString(); }, 'v' + i); }
  await p.evaluate(() => persistLog());
  const m2 = await voidOne('v12');
  console.log('void#13 dialog says:', JSON.stringify(m2));
  const u2 = await U();
  console.log('after spin claw: spent', u2.spent, 'ledger', JSON.stringify(u2.void[today]));
  // undo the last void: level stays lost (28->29 live, under 40), nothing paid twice
  await p.evaluate(() => { const b = document.querySelector('.toast [data-undo], .toast button'); if (b) b.click(); });
  await p.waitForTimeout(900);
  const u3 = await U();
  console.log('after undo: spent', u3.spent, 'aura', u3.aura, 'voids', u3.voids);
  // filters + exports skip voided
  console.log('All filter count', await p.evaluate(() => { state.dashFilter = 'all'; return applyDashFilter(state.logEntries).length; }), 'live', await p.evaluate(() => state.logEntries.filter(e => e.syncStatus !== 'Voided').length));
  await p.screenshot({ path: O + '01-dashboard-after-voids.png' });

  // ---------- Type Sprint ----------
  await p.click('#tab-shop'); await p.waitForTimeout(500);
  await p.click('[data-cat="sprint"]'); await p.waitForTimeout(800);
  await p.screenshot({ path: O + '02-sprint-intro.png' });
  await p.click('[data-tsgo]'); await p.waitForTimeout(700);
  await p.screenshot({ path: O + '03-sprint-mutator.png' });
  await p.waitForSelector('#ts-in', { timeout: 6000 });
  await p.waitForTimeout(200);
  console.log('mutator', await p.evaluate(() => AuraGames.ts().mut.id));
  // type ~20 words for real (trusted key events), one typo on purpose
  for (let k = 0; k < 14; k++) {
    const w = await p.evaluate(() => { const t = AuraGames.ts(); return t.words[t.i].w; });
    await p.keyboard.type(k === 4 ? w + 'x' : w, { delay: 75 });
    if (k === 6) await p.screenshot({ path: O + '04-sprint-typing.png' });
    await p.keyboard.press('Space');
  }
  console.log('typed state', JSON.stringify(await p.evaluate(() => { const t = AuraGames.ts(); return { i: t.i, good: t.good, typos: t.typos, wpm: AuraGames.wpm() }; })));
  // paste is blocked
  await p.evaluate(() => { const i = document.getElementById('ts-in'); const ev = new ClipboardEvent('paste', { cancelable: true, bubbles: true }); i.dispatchEvent(ev); window.__pasteBlocked = ev.defaultPrevented; });
  console.log('paste blocked', await p.evaluate(() => window.__pasteBlocked));
  // untrusted keys ignored
  await p.evaluate(() => { const i = document.getElementById('ts-in'); i.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', bubbles: true, cancelable: true })); });
  console.log('untrusted ignored buf=', JSON.stringify(await p.evaluate(() => AuraGames.ts().buf)));
  await p.evaluate(() => { AuraGames.ts().endAt = Date.now() + 50; AuraGames.bar(); }); await p.waitForTimeout(1600);
  console.log('result', JSON.stringify(await p.evaluate(() => AuraGames.ts().res)));
  await p.waitForTimeout(600); await p.screenshot({ path: O + '05-sprint-result.png' });
  await p.evaluate(() => window.AuraFX && AuraFX.close(true)); await p.waitForTimeout(300);
  console.log('games doc', JSON.stringify((await U()).games));
  await p.screenshot({ path: O + '06-sprint-result-closed.png' });

  // ---------- Daily Word ----------
  await p.click('[data-cat="word"]'); await p.waitForTimeout(800);
  const W = await p.evaluate(() => AuraGames.wdFor(AuraGames.day()));
  console.log('word', W.word.length, 'letters, twist', W.twist.id, '#' + W.no, 'tomorrow differs', await p.evaluate(() => AuraGames.wdFor(tzDateKey(Date.now() + 86400000)).word !== AuraGames.wdFor(AuraGames.day()).word));
  await p.screenshot({ path: O + '07-word-start.png' });
  const wrong = (W.twist.id === 'start' ? W.word[0] : 'Z') + 'QXJVKWYZQX'.slice(0, W.word.length - 1);
  if (W.twist.id !== 'hard') { await p.keyboard.type(wrong.toLowerCase(), { delay: 20 }); await p.keyboard.press('Enter'); await p.waitForTimeout(1500); }
  await p.keyboard.type(W.word.slice(0, 2).toLowerCase(), { delay: 20 }); await p.keyboard.press('Enter'); await p.waitForTimeout(400);
  console.log('short guess msg', JSON.stringify(await p.textContent('.wd-msg')));
  await p.keyboard.type(W.word.slice(2).toLowerCase(), { delay: 20 });
  await p.screenshot({ path: O + '08-word-typing.png' });
  await p.keyboard.press('Enter'); await p.waitForTimeout(150 * W.word.length + 700);
  await p.screenshot({ path: O + '09-word-flip.png' });
  await p.waitForTimeout(1500);
  const gw = (await U()).games;
  console.log('word saved', JSON.stringify(gw && gw.wd), 'streak', gw && gw.wdStreak);
  await p.evaluate(() => window.AuraFX && AuraFX.close(true)); await p.waitForTimeout(400);
  await p.screenshot({ path: O + '10-word-won.png' });
  const share = await p.$('[data-wdshare]'); if (share) { await share.click(); await p.waitForTimeout(600); }
  console.log('shared moment', JSON.stringify(await p.evaluate(() => { const c = window.__fake.list ? null : null; const docs = []; try { const s = window.__fake.getColl ? window.__fake.getColl('board') : null; } catch (e) { } return Object.keys(localStorage).filter(k => k.indexOf('aura.mo.word') === 0); })));
  // reload keeps the finished game (server state, not localStorage)
  await p.evaluate(() => AuraGames.reset()); await p.click('[data-cat="sprint"]'); await p.click('[data-cat="word"]'); await p.waitForTimeout(800);
  console.log('after reload state done', await p.evaluate(() => AuraGames.wdState().s.done));
  // Classic skin + low-end
  await p.evaluate(() => document.documentElement.setAttribute('data-perf', 'off')); await p.waitForTimeout(200);
  await p.screenshot({ path: O + '11-word-lowend.png' });
  await p.setViewportSize({ width: 1024, height: 640 }); await p.click('[data-cat="sprint"]'); await p.waitForTimeout(500);
  await p.screenshot({ path: O + '12-sprint-1024.png' });
  console.log('ERR', JSON.stringify(h.errors.filter(e => !/qr.png|404|giphy|429/i.test(e))));
  process.exit(0);
})();
