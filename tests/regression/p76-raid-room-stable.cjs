// The room screen must survive shop re-renders (config/balance updates) and Leave must free the player.
const H = require('../harness/harness.cjs');
(async function () {
  const h = await H.launch({ resetRtdb: true, dir: __dirname + '/../../dist', viewport: { width: 1366, height: 768 }, user: { me: 'raid.stable@digitaldividedata.com', name: 'Raid Stable', firstName: 'Raid' } });
  const out = {};
  try {
    const p = h.page;
    await p.evaluate(function () { document.querySelectorAll('.tour-ov,.qg').forEach(function (e) { e.remove(); }); });
    await p.click('#tab-shop'); await p.waitForTimeout(500); await p.click('[data-cat="raid"]'); await p.waitForTimeout(900);
    await p.locator('[data-raid-host]').click(); await p.waitForSelector('.raid-room', { timeout: 5000 });
    let gone = 0;
    for (let i = 0; i < 10; i++) {
      await p.evaluate(function (n) { return firebase.firestore().collection('config').doc('shop').set({ open: true, tick: n }, { merge: true }); }, i).catch(function () {});
      await p.waitForTimeout(2000);
      if (!(await p.evaluate(function () { return !!document.querySelector('.raid-room'); }))) gone++;
    }
    out.gone = gone;
    if (gone) throw new Error('room screen disappeared ' + gone + ' times after shop updates');
    await p.locator('[data-raid-back]').click(); await p.waitForTimeout(1200);
    out.afterLeave = await p.evaluate(function () { const uid = firebase.auth().currentUser.uid; return firebase.database().ref('raidActive/' + uid).once('value').then(function (s) { return { lobby: !!document.querySelector('.raid-lobby-page'), marker: !!s.val() }; }); });
    if (!out.afterLeave.lobby || out.afterLeave.marker) throw new Error('leave failed ' + JSON.stringify(out.afterLeave));
    await p.locator('[data-raid-host]').click(); await p.waitForTimeout(1500);
    out.rehost = await p.evaluate(function () { return !!document.querySelector('.raid-room'); });
    if (!out.rehost) throw new Error('could not host again after leaving');
  } finally { await h.close(); }
  console.log(JSON.stringify(out));
}()).catch(function (e) { console.error(e.stack || e); process.exitCode = 1; });
