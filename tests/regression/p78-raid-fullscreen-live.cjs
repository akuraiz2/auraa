// Live raid screen: fills + centres in the viewport at many sizes, is playable (hit works), survives shop re-renders; stale rooms are hidden.
const H = require('../harness/harness.cjs');
const SIZES = [[1280, 720], [1366, 768], [1920, 1080], [2560, 1080]];
(async function () {
  const out = { sizes: {} };
  for (const [w, hgt] of SIZES) {
    const h = await H.launch({ resetRtdb: true, dir: __dirname + '/../../dist', viewport: { width: w, height: hgt }, user: { me: 'raid.full@digitaldividedata.com', name: 'Raid Full', firstName: 'Raid' } });
    try {
      const p = h.page;
      await p.evaluate(function () { document.querySelectorAll('.tour-ov,.qg').forEach(function (e) { e.remove(); }); });
      await p.click('#tab-shop'); await p.waitForTimeout(500); await p.click('[data-cat="raid"]'); await p.waitForTimeout(900);
      if (w === 1280) {
        await p.evaluate(function () { const now = Date.now(), b = { host: 'x', hostName: 'Old', boss: 'storm', diff: 'normal', privacy: 'team', state: 'lobby', players: { x: { name: 'x' } } }; return Promise.all([firebase.database().ref('raids/old1').set(Object.assign({ createdAt: now - 3600000 }, b)), firebase.database().ref('raids/new1').set(Object.assign({ createdAt: now - 60000 }, b, { hostName: 'Fresh' }))]); });
        await p.locator('[data-raid-refresh]').click(); await p.waitForTimeout(800);
        out.rooms = await p.evaluate(function () { return Array.from(document.querySelectorAll('.raid-open-row b')).map(function (e) { return e.textContent; }); });
        if (out.rooms.indexOf('Old') >= 0 || out.rooms.indexOf('Fresh') < 0) throw new Error('stale filter wrong ' + JSON.stringify(out.rooms));
      }
      await p.evaluate(function () { const uid = firebase.auth().currentUser.uid, now = Date.now(), id = 'raid_full_test'; const room = { host: uid, runner: uid, runnerLeaseUntil: now + 10000, boss: 'storm', diff: 'normal', privacy: 'team', practice: true, state: 'live', createdAt: now, seed: 7, startAt: now - 2000, endAt: now + 200000, maxHp: 150000, players: {} }; room.players[uid] = { name: 'Raid', ready: true, joinedAt: now }; return firebase.database().ref('raids/' + id).set(room).then(function () { return firebase.database().ref('raidActive/' + uid).set({ raidId: id, expiresAt: now + 900000 }); }); });
      await p.locator('[data-raid-host]').click(); await p.waitForSelector('.raid-live-page', { timeout: 5000 });
      for (let i = 0; i < 4; i++) { await p.evaluate(function (n) { return firebase.firestore().collection('config').doc('shop').set({ open: true, tick: n }, { merge: true }); }, i).catch(function () {}); await p.waitForTimeout(1500); }
      await p.waitForSelector('.raid-live-page', { timeout: 3000 }).catch(async function (e) { console.error('DUMP', await p.evaluate(function () { const m = document.querySelector('.hc-main'); return (window.__raidKeep || 'nokeep') + ' ' + (m ? m.innerHTML.slice(0, 300) : 'nomain'); })); throw e; });
      const geo = await p.evaluate(function () { const r = document.querySelector('.raid-live-page').getBoundingClientRect(), de = document.documentElement; return { l: Math.round(r.left), r: Math.round(r.right), t: Math.round(r.top), b: Math.round(r.bottom), vw: innerWidth, vh: innerHeight, scrollX: de.scrollWidth > de.clientWidth + 1 }; });
      const cx = (geo.l + geo.r) / 2;
      if (geo.l < -1 || geo.r > geo.vw + 1 || geo.t < -1 || geo.b > geo.vh + 1 || Math.abs(cx - geo.vw / 2) > 6 || geo.scrollX) throw new Error('not centred/fit at ' + w + 'x' + hgt + ' ' + JSON.stringify(geo));
      const uidv = await p.evaluate(function () { return firebase.auth().currentUser.uid; });
      await p.locator('[data-raid-hit]').click(); await p.waitForTimeout(1200);
      const dmg = await p.evaluate(function (u) { return firebase.database().ref('raids/raid_full_test/hits/' + u).once('value').then(function (s) { return (s.val() || {}).dmg || 0; }); }, uidv);
      if (!(dmg > 0)) throw new Error('hit did not register at ' + w + 'x' + hgt);
      out.sizes[w + 'x' + hgt] = { geo: geo, dmg: dmg };
    } finally { await h.close(); }
  }
  console.log(JSON.stringify(out));
}()).catch(function (e) { console.error(e.stack || e); process.exitCode = 1; });
