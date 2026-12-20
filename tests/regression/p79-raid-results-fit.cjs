// Victory and loss screens fit, centre, and the claim button is reachable at many sizes.
const H = require('../harness/harness.cjs');
const SIZES = [[1280, 720], [1366, 768], [1920, 1080], [2560, 1080]];
(async function () {
  const out = {};
  for (const mode of ['won', 'lost']) for (const [w, hgt] of SIZES) {
    const h = await H.launch({ resetRtdb: true, dir: __dirname + '/../../dist', viewport: { width: w, height: hgt }, user: { me: 'raid.res@digitaldividedata.com', name: 'Raid Res', firstName: 'Raid' } });
    try {
      const p = h.page;
      await p.evaluate(function () { document.querySelectorAll('.tour-ov,.qg').forEach(function (e) { e.remove(); }); });
      await p.click('#tab-shop'); await p.waitForTimeout(500); await p.click('[data-cat="raid"]'); await p.waitForTimeout(900);
      await p.evaluate(function (m) { const uid = firebase.auth().currentUser.uid, now = Date.now(), id = 'raid_res_test'; const room = { host: uid, runner: uid, runnerLeaseUntil: now + 10000, boss: 'storm', diff: 'normal', privacy: 'team', practice: false, state: 'live', createdAt: now, seed: 7, startAt: now - 5000, endAt: now + 3500, maxHp: 150000, players: {} }; room.players[uid] = { name: 'Raid', ready: true, joinedAt: now }; if (m === 'won') room.hits = {}, room.hits[uid] = { dmg: 150000, n: 30, t: now }; return firebase.database().ref('raids/' + id).set(room).then(function () { return firebase.database().ref('raidActive/' + uid).set({ raidId: id, expiresAt: now + 900000 }); }); }, mode);
      await p.locator('[data-raid-host]').click();
      await p.waitForSelector('.raid-victory-screen', { timeout: 15000 });
      await p.waitForTimeout(1500);
      const g = await p.evaluate(function () { const e = document.querySelector('.raid-victory-screen'), r = e.getBoundingClientRect(), c = e.querySelector('.raid-claim-btn'), cr = c ? c.getBoundingClientRect() : null, de = document.documentElement; return { l: Math.round(r.left), r: Math.round(r.right), t: Math.round(r.top), b: Math.round(r.bottom), vw: innerWidth, vh: innerHeight, claim: cr ? { t: Math.round(cr.top), b: Math.round(cr.bottom) } : null, scrollX: de.scrollWidth > de.clientWidth + 1, title: (e.querySelector('h1') || {}).textContent, stats: (e.querySelector('.raid-victory-stats') || {}).textContent }; });
      const bad = g.l < -1 || g.r > g.vw + 1 || g.t < -1 || g.b > g.vh + 1 || Math.abs((g.l + g.r) / 2 - g.vw / 2) > 6 || g.scrollX || !g.claim || g.claim.b > g.vh + 1 || g.claim.t < 0 || /04:12|34,820/.test(g.stats || '') || (mode === 'won' && !/150,000/.test(g.stats || ''));
      out[mode + ' ' + w + 'x' + hgt] = g;
      if (bad) throw new Error('results screen bad at ' + mode + ' ' + w + 'x' + hgt + ' ' + JSON.stringify(g));
    } finally { await h.close(); }
  }
  console.log(JSON.stringify(out));
}()).catch(function (e) { console.error(e.stack || e); process.exitCode = 1; });
