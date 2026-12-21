/* v6.13 boss tricks. One per boss, same schedule for the whole room (seeded by raid id). They only change YOUR hits (bonus or blocked)
   and your own HP, so the shared boss HP and the database rules stay the same. raid-play.js calls tick(), mult(), blocked(), onClickAt().
   Storm: storm zone (keep your cursor out when it strikes). Inferno: heat bar (orange zone = bonus, overheat = locked).
   Void: the eye opens (do not click while it watches; hold still = bonus). Frost: ice shards shield the boss (break them = core opens). */
(function () {
  "use strict";
  function hash(s) { var h = 0; s = String(s || ""); for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }
  function rng(seed) { var a = hash(seed) || 1; return function () { a += 0x6D2B79F5; var t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function sched(seed, first, gap, jitter, dur) { var R = rng(seed), out = [], t = first; while (t < dur - 4000) { out.push({ at: t, x: .15 + R() * .7, y: .2 + R() * .55, r: R() }); t += gap + R() * jitter; } return out; }

  function create(boss, o, api) {
    var dur = Math.max(60000, (o.end || 0) - (o.startAt || 0)), L = api.layer, low = function () { return document.documentElement.classList.contains("raid-lowfx"); };
    var el = document.createElement("div"); el.className = "rtk rtk-" + boss; el.setAttribute("data-rtk", boss); L.appendChild(el);
    var T = { boss: boss, bonusUntil: 0, bonusMult: 1, lockUntil: 0, stats: { dodged: 0, hitBy: 0, bonus: 0 } };
    function tag(txt, cls) { var b = api.bossBox(); api.popNum(b.left + b.width / 2, b.top + b.height * .16, txt, "tag " + (cls || ""), 1.1); }
    function stageBox() { return api.stage().getBoundingClientRect(); }
    var impl = {};

    // ---------- STORM: storm zone ----------
    if (boss === "storm") {
      var Z = sched(o.id + ":zone", 11000, 17000, 6000, dur), zEl = document.createElement("i"); zEl.className = "rtk-zone"; zEl.hidden = true; el.appendChild(zEl);
      impl.tick = function (elT) {
        var on = null; for (var i = 0; i < Z.length; i++) if (elT >= Z[i].at - 3200 && elT < Z[i].at + 500) on = i;
        if (on == null) { zEl.hidden = true; return; }
        var z = Z[on], sb = stageBox(), rad = Math.max(90, sb.width * .14), cx = sb.left + sb.width * z.x, cy = sb.top + sb.height * z.y;
        zEl.hidden = false; zEl.style.left = cx + "px"; zEl.style.top = cy + "px"; zEl.style.width = zEl.style.height = rad * 2 + "px"; zEl.style.margin = -rad + "px 0 0 " + -rad + "px";
        zEl.style.setProperty("--p", String(Math.max(0, Math.min(1, 1 - (z.at - elT) / 3200))));
        if (elT >= z.at && !z.done) {
          z.done = true; zEl.classList.remove("strike"); void zEl.offsetWidth; zEl.classList.add("strike"); api.shake(10, 300);
          var cur = api.cursor(), dx = cur.x - cx, dy = cur.y - cy, inside = cur.seen && dx * dx + dy * dy <= rad * rad;
          if (inside && !api.isDown() && !window.__raidNoStrikes) { T.stats.hitBy++; api.hurt(18); T.lockUntil = Date.now() + 1500; api.flash("hurt"); tag("STUNNED", "t-hurt"); }
          else if (cur.seen) { T.stats.dodged++; T.bonusUntil = Date.now() + 3000; T.bonusMult = 1.3; tag("DODGED", "t-good"); }
        }
      };
    }
    // ---------- INFERNO: heat ----------
    if (boss === "inferno") {
      var heat = 0, lastT = Date.now(), over = 0, bar = document.createElement("div"); bar.className = "rtk-heat"; bar.innerHTML = '<span>HEAT</span><i><em></em><b></b></i>'; el.appendChild(bar);
      impl.tick = function () {
        var now = Date.now(), dt = (now - lastT) / 1000; lastT = now; heat = Math.max(0, heat - 15 * dt);
        if (over && now > over) { over = 0; heat = 55; el.classList.remove("over"); }
        var sb = stageBox(); bar.style.left = (sb.left + sb.width / 2) + "px"; bar.style.top = (sb.bottom - 62) + "px";
        bar.querySelector("em").style.width = Math.min(100, heat) + "%"; bar.setAttribute("data-zone", over ? "over" : heat >= 40 && heat <= 80 ? "hot" : heat > 80 ? "danger" : "cold");
      };
      impl.onHit = function () { if (over) return; heat += 6; if (heat >= 100) { heat = 100; over = Date.now() + 3000; T.lockUntil = over; el.classList.add("over"); api.flash("hurt"); api.shake(8, 300); tag("OVERHEATED", "t-hurt"); } };
      impl.mult = function () { return !over && heat >= 40 && heat <= 80 ? 1.5 : 1; };
      impl.label = function () { return !over && heat >= 40 && heat <= 80 ? "SEARING" : ""; };
    }
    // ---------- VOID: the eye ----------
    if (boss === "void") {
      var G = sched(o.id + ":gaze", 13000, 19000, 6000, dur), eye = document.createElement("div"); eye.className = "rtk-eye"; eye.innerHTML = '<i></i>'; el.appendChild(eye);
      var clickedIn = {};
      impl.tick = function (elT) {
        var phase = "", g = null; for (var i = 0; i < G.length; i++) { if (elT >= G[i].at - 1200 && elT < G[i].at) { phase = "tell"; g = i; } else if (elT >= G[i].at && elT < G[i].at + 3000) { phase = "open"; g = i; } }
        el.setAttribute("data-gaze", phase);
        if (g != null && phase === "open" && !G[g].opened) { G[g].opened = 1; api.shake(6, 300); tag("IT SEES YOU", "t-void"); }
        if (g != null && elT >= G[g].at + 3000 && !G[g].closed) { G[g].closed = 1; }
        for (var j = 0; j < G.length; j++) if (elT >= G[j].at + 3000 && !G[j].paid) { G[j].paid = 1; if (!clickedIn[j] && !api.isDown()) { T.stats.dodged++; T.bonusUntil = Date.now() + 4000; T.bonusMult = 1.5; tag("UNSEEN · x1.5", "t-good"); } }
        T._gaze = phase === "open" ? g : null;
      };
      impl.blocked = function () { if (T._gaze == null) return false; if (!clickedIn[T._gaze]) { clickedIn[T._gaze] = 1; T.stats.hitBy++; api.hurt(12); api.flash("hurt"); api.losePower(); tag("SEEN", "t-hurt"); } return true; };
    }
    // ---------- FROST: shards ----------
    if (boss === "frost") {
      var F = sched(o.id + ":shard", 12000, 24000, 6000, dur), wrap = document.createElement("div"); wrap.className = "rtk-shards"; el.appendChild(wrap);
      var cur = -1, hp = [], openUntil = 0;
      impl.tick = function (elT) {
        var on = -1; for (var i = 0; i < F.length; i++) if (elT >= F[i].at && elT < F[i].at + 16000) on = i;
        if (on !== cur) { cur = on; wrap.innerHTML = ""; hp = []; if (on >= 0) { for (var k = 0; k < 3; k++) { var s = document.createElement("button"); s.type = "button"; s.className = "rtk-shard"; s.setAttribute("data-rtk-shard", k); s.setAttribute("aria-label", "Ice shard"); s.innerHTML = "<i></i>"; wrap.appendChild(s); hp.push(6); } tag("SHIELDED", "t-ice"); } }
        if (on >= 0) { var b = api.bossBox(), pos = [[.18, .32], [.82, .38], [.5, .78]]; Array.prototype.forEach.call(wrap.children, function (s, k) { s.style.left = (b.left + b.width * pos[k][0]) + "px"; s.style.top = (b.top + b.height * pos[k][1]) + "px"; }); }
        el.classList.toggle("shielded", on >= 0 && hp.some(function (x) { return x > 0; }));
        el.classList.toggle("open", Date.now() < openUntil);
      };
      impl.onShard = function (k, ev) {
        if (cur < 0 || !(hp[k] > 0)) return; hp[k]--; var s = wrap.children[k]; if (!s) return; s.style.setProperty("--hp", String(hp[k] / 6)); s.classList.remove("hit"); void s.offsetWidth; s.classList.add("hit");
        var r = s.getBoundingClientRect(); api.sparks(r.left + r.width / 2, r.top + r.height / 2, hp[k] ? 4 : 14, "t-white");
        if (!hp[k]) { s.classList.add("gone"); api.shake(5, 160); if (hp.every(function (x) { return x <= 0; })) { openUntil = Date.now() + 8000; T.bonusUntil = openUntil; T.bonusMult = 2; T.stats.bonus++; api.flash("crit"); api.shake(12, 400); tag("SHATTERED · CORE OPEN x2", "t-good"); } }
      };
      impl.mult = function () { return cur >= 0 && hp.some(function (x) { return x > 0; }) ? .5 : 1; };
      impl.label = function () { return cur >= 0 && hp.some(function (x) { return x > 0; }) ? "SHIELDED" : ""; };
    }

    return {
      tick: function (elT) { try { if (impl.tick) impl.tick(elT); } catch (e) { } el.classList.toggle("bonus", Date.now() < T.bonusUntil); },
      // multiplier for your click damage; >1 bonus, <1 shield
      mult: function () { var m = impl.mult ? impl.mult() : 1; if (Date.now() < T.bonusUntil) m *= T.bonusMult; return m; },
      blocked: function () { if (Date.now() < T.lockUntil) return true; return impl.blocked ? impl.blocked() : false; },
      onHit: function () { if (impl.onHit) impl.onHit(); },
      onShard: function (k, ev) { if (impl.onShard) impl.onShard(k, ev); },
      stats: function () { return T.stats; },
      stop: function () { try { el.remove(); } catch (e) { } }
    };
  }
  window.AuraRaidTricks = { create: create };
})();
