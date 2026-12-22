/* Team Raid v6.01 fight layer: word power, player HP, boss strikes, guard/parry, revive, live cursors, screen feel.
   Runs beside raid-engine.js. Everything here is optional: if any part fails the fight still works (hits, words, results). */
(function () {
  var POW_MAX = 10, POW_STEP = 0.05, HP_MAX = 100;
  var COLORS = ["#7aa2ff", "#ff7a59", "#43e0a5", "#ffd84a", "#c77dff", "#4fd8ff", "#ff5fa2", "#b6ff5c"];
  var reduce = false; try { reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { }
  function hash(s) { var h = 0; s = String(s || ""); for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }
  function rng(seed) { var a = hash(seed) || 1; return function () { a += 0x6D2B79F5; var t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]; }); }
  function tone(pw) { return pw >= 9 ? "white" : pw >= 6 ? "gold" : pw >= 3 ? "violet" : pw >= 1 ? "blue" : "none"; }

  function create(o) {
    var S = { pw: 0, lastWord: 0, lastDecay: 0, hp: HP_MAX, down: false, downAt: 0, revives: 0, paid: 0, parries: 0, words: 0, lastHurt: 0, lastRegen: 0, guard: {}, hitDone: {}, cur: { x: .5, y: .5 }, clicks: 0, sent: "", sentAt: 0, sendFails: 0, others: {}, seenC: {}, revBy: 0, weak: null, weakDone: {}, stopped: false, trailAt: 0 };
    var dur = Math.max(60000, (o.end || 0) - (o.startAt || 0)), R = rng(o.id + ":strikes"), strikes = [], t = 14000;
    while (t < dur - 3000) { strikes.push(t); t += 15000 + R() * 8000; }
    var W = rng(o.id + ":weak"), weaks = []; t = 9000 + W() * 6000; while (t < dur - 2000) { weaks.push({ at: t, x: .3 + W() * .4, y: .25 + W() * .45 }); t += 17000 + W() * 9000; }
    var diffK = o.diff === "hard" ? 1.3 : o.diff === "easy" ? .7 : 1;

    // ---------- layer ----------
    var L = document.createElement("div"); L.className = "rfx"; L.setAttribute("data-rfx", ""); L.setAttribute("data-tone", "none");
    L.innerHTML = '<i class="rfx-storm" data-rfx-storm></i><i class="rfx-crack" data-rfx-crack></i><i class="rfx-me" data-rfx-me></i><i class="rfx-edge"></i><i class="rfx-flames"></i><i class="rfx-red"></i><i class="rfx-flash"></i><div class="rfx-cur" data-rfx-cur></div><div class="rfx-pops" data-rfx-pops></div>' +
      '<div class="rfx-word" data-rfx-word hidden><small data-rfx-wlabel>TYPE</small><b data-rfx-wtext></b><i><em data-rfx-wbar></em></i></div>' +
      '<div class="rfx-strike" data-rfx-strike hidden><i></i><span>GUARD <kbd>SPACE</kbd> or <kbd>RIGHT-CLICK</kbd></span></div>' +
      '<button type="button" class="rfx-weak" data-rfx-weak hidden aria-label="Weak point"><i></i></button>' +
      '<div class="rfx-hud"><div class="rfx-hp"><span>YOU</span><i><em data-rfx-hpbar></em></i><b data-rfx-hp>100</b></div><div class="rfx-pw" data-rfx-pw>' + new Array(POW_MAX + 1).join("<i></i>") + '</div><button type="button" class="rfx-guard" data-rfx-guard>GUARD</button></div>' +
      '<div class="rfx-down" data-rfx-down hidden><div><b>YOU ARE DOWN</b><p data-rfx-downmsg>Back in 15s</p><button type="button" class="rfx-rise" data-rfx-rise></button><small>Or a teammate can hold their cursor on you to lift you up.</small></div></div>';
    document.body.appendChild(L); document.documentElement.classList.add("raid-fx-on"); // v6.18: follow Settings > Effects (Full = everything, Office PC / Minimal = light), also when it changes mid-fight. "Auto" already measures the PC.
    function fxLevel() { try { var pf = document.documentElement.getAttribute("data-perf") || "full", low = pf !== "full" || reduce || window.__raidLowFx === true; if (window.__raidLowFx === false) low = false; still = pf === "off"; document.documentElement.classList.toggle("raid-lowfx", !!low); } catch (eL) { } }
    var still = false, fxObs = null; fxLevel(); try { fxObs = new MutationObserver(fxLevel); fxObs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-perf"] }); } catch (eO) { }
    var TK = null; setTimeout(function () { try { if (window.AuraRaidTricks) TK = AuraRaidTricks.create(o.boss || "storm", o, { layer: L, bossBox: function () { return bossBox(); }, stage: function () { return stage(); }, popNum: function (a, b, c, d, e) { popNum(a, b, c, d, e); }, shake: function (a, b) { shake(a, b); }, flash: function (k) { flash(k); }, hurt: function (n) { hurt(n); }, isDown: function () { return S.down; }, cursor: function () { return { x: M.cx || 0, y: M.cy || 0, seen: !!M.seen }; }, losePower: function () { setPw(S.pw - 1); }, sparks: function (a, b, c, d) { sparks(a, b, c, d); } }); } catch (eT) { TK = null; } }, 0);
    var $ = function (s) { return L.querySelector(s); };

    function stage() { return o.root.querySelector(".raid-arena") || o.root.querySelector(".raid-boss-stage") || o.root; }
    function bossBox() { var a = o.root.querySelector(".raid-boss-art"); return (a || stage()).getBoundingClientRect(); }
    function page() { return o.root.querySelector(".raid-live-page"); }

    // ---------- feel ----------
    function shake(px, ms) {
      if (reduce || still || !px) return; var p = page(); if (!p || !p.animate) return;
      var f = []; for (var i = 0; i < 6; i++) f.push({ transform: "translate(" + ((Math.random() * 2 - 1) * px).toFixed(1) + "px," + ((Math.random() * 2 - 1) * px).toFixed(1) + "px)" }); f.push({ transform: "translate(0,0)" });
      try { p.animate(f, { duration: ms || 160, easing: "linear" }); } catch (e) { }
    }
    function flash(kind) { var f = $(".rfx-flash"); f.className = "rfx-flash " + kind; void f.offsetWidth; f.classList.add("go"); }
    function hitStop(ms) { var a = o.root.querySelector(".raid-boss-art"); if (!a) return; a.classList.add("rfx-stop"); setTimeout(function () { a.classList.remove("rfx-stop"); }, ms || 90); }
    var popN = 0;
    function popNum(x, y, txt, cls, size) {
      var pops = $("[data-rfx-pops]"); if (!pops || pops.childNodes.length > 40) return;
      var n = document.createElement("b"); n.className = "rfx-num " + (cls || ""); n.textContent = txt; if (!/tag|parry/.test(cls || "")) { popN = (popN + 1) % 5; x += [0, -34, 30, -16, 44][popN]; y -= [0, 16, 30, 44, 8][popN]; } n.style.left = x + "px"; n.style.top = y + "px";
      n.style.setProperty("--dx", ((Math.random() * 2 - 1) * 60).toFixed(0) + "px"); n.style.setProperty("--s", String(size || 1));
      pops.appendChild(n); setTimeout(function () { n.remove(); }, 900);
    }
    function sparks(x, y, n, cls, to) {
      var pops = $("[data-rfx-pops]"); if (!pops || reduce) return; n = Math.min(n, 18);
      for (var i = 0; i < n; i++) {
        var s = document.createElement("i"); s.className = "rfx-spark " + (cls || ""); s.style.left = x + "px"; s.style.top = y + "px";
        var a = Math.random() * Math.PI * 2, d = 30 + Math.random() * 70;
        s.style.setProperty("--tx", (to ? to.x - x + (Math.random() * 30 - 15) : Math.cos(a) * d).toFixed(0) + "px"); s.style.setProperty("--ty", (to ? to.y - y + (Math.random() * 30 - 15) : Math.sin(a) * d).toFixed(0) + "px");
        s.style.animationDelay = (to ? i * 18 : 0) + "ms"; pops.appendChild(s); (function (q) { setTimeout(function () { q.remove(); }, 900); })(s);
      }
    }
    function ring(x, y, cls) { var pops = $("[data-rfx-pops]"); if (!pops || reduce) return; var r = document.createElement("i"); r.className = "rfx-ring " + (cls || ""); r.style.left = x + "px"; r.style.top = y + "px"; pops.appendChild(r); setTimeout(function () { r.remove(); }, 700); }

    // ---------- power ----------
    function setPw(v) {
      S.pw = Math.max(0, Math.min(POW_MAX, v)); L.setAttribute("data-tone", tone(S.pw)); L.style.setProperty("--pw", String(S.pw / POW_MAX));
      var dots = L.querySelectorAll("[data-rfx-pw] i"); for (var i = 0; i < dots.length; i++) dots[i].className = i < S.pw ? "on" : "";
    }
    function mult() { return 1 + S.pw * POW_STEP; }

    // ---------- events from the engine ----------
    function bossAnim(cls, ms) { var a = o.root.querySelector(".raid-boss-art"); if (!a) return; a.classList.remove(cls); void a.offsetWidth; a.classList.add(cls); clearTimeout(a["_t" + cls]); a["_t" + cls] = setTimeout(function () { a.classList.remove(cls); }, ms); }
    function onClick(ev, dmg, crit) {
      S.clicks++; bossAnim(crit ? "rb-crit" : "rb-hit", crit ? 360 : 220);
      var x = ev && ev.clientX, y = ev && ev.clientY; if (!x && !y) { var b = bossBox(); x = b.left + b.width / 2; y = b.top + b.height / 2; }
      var k = S.pw / POW_MAX;
      popNum(x, y - 10, "+" + dmg, crit ? "crit" : "", 0.9 + k * 0.9);
      sparks(x, y, 4 + Math.round(k * 8), "t-" + tone(S.pw)); if (S.pw >= 6) ring(x, y, "t-" + tone(S.pw));
      shake(crit ? 9 : 1 + k * 3, crit ? 240 : 110); if (crit) { hitStop(110); flash("crit"); }
    }
    function onWord(dmg, fast) {
      S.words++; S.lastWord = Date.now(); setPw(S.pw + (fast ? 2 : 1));
      var w = $("[data-rfx-word]"), b = bossBox(), to = { x: b.left + b.width / 2, y: b.top + b.height * .45 };
      if (w && !w.hidden) { var r = w.getBoundingClientRect(); sparks(r.left + r.width / 2, r.top + r.height / 2, 16, "t-word", to); w.classList.add("rfx-shatter"); setTimeout(function () { w.hidden = true; w.classList.remove("rfx-shatter"); }, 380); }
      setTimeout(function () { bossAnim("rb-crit", 360); hitStop(140); shake(12, 300); flash("crit"); ring(to.x, to.y, "big t-" + tone(S.pw)); popNum(to.x, to.y - 30, dmg.toLocaleString("en-US"), "word", 1.8 + S.pw * .08); }, 330);
    }
    function onMiss() { setPw(S.pw - 1); var w = $("[data-rfx-word]"); if (w) { w.classList.remove("rfx-bad"); void w.offsetWidth; w.classList.add("rfx-bad"); } shake(4, 180); }
    function onTyping(v, word) {
      var tx = $("[data-rfx-wtext]"); if (!tx) return; var sp = tx.querySelectorAll("span"); v = String(v || "").toUpperCase();
      for (var i = 0; i < sp.length; i++) sp[i].className = v.slice(0, i + 1) === word.slice(0, i + 1) ? "on" : "";
    }

    // ---------- word pop placement ----------
    var wordKey = "";
    function showWord(w, state, left, litMs) {
      var box = $("[data-rfx-word]"); if (!box) return;
      if (state !== "lit" || S.down) { if (!box.classList.contains("rfx-shatter")) box.hidden = true; wordKey = state === "lit" ? wordKey : ""; return; }
      var key = w.k + ":" + w.word, bar = $("[data-rfx-wbar]");
      if (bar) bar.style.width = Math.max(0, left / litMs * 100) + "%";
      if (key === wordKey) return; wordKey = key;
      var st = stage().getBoundingClientRect(), rr = rng(o.id + ":w" + w.k), zone = Math.floor(rr() * 4), px, py;
      // four zones around the boss, never on its face
      if (zone === 0) { px = .06 + rr() * .18; py = .18 + rr() * .55; } else if (zone === 1) { px = .76 + rr() * .18; py = .18 + rr() * .55; } else if (zone === 2) { px = .2 + rr() * .6; py = .82 + rr() * .08; } else { px = .14 + rr() * .2; py = .72 + rr() * .14; }
      py = Math.min(py, .8); var bx = Math.max(st.left + 130, Math.min(st.right - 130, st.left + st.width * px)); box.style.left = bx + "px"; box.style.top = Math.min(st.top + st.height * py, st.bottom - 120) + "px";
      $("[data-rfx-wtext]").innerHTML = w.word.split("").map(function (c, i) { return '<span style="--i:' + i + '">' + esc(c) + "</span>"; }).join("");
      box.hidden = false; box.classList.remove("rfx-in"); void box.offsetWidth; box.classList.add("rfx-in");
    }

    // ---------- boss strikes, guard, HP ----------
    function phaseK() { var p = page(); var ph = p && p.getAttribute("data-raid-phase"); return ph === "final" ? 1.45 : ph === "angry" ? 1.2 : 1; }
    function guard() {
      if (S.down) return; var el = o.nowS() - o.startAt;
      for (var i = 0; i < strikes.length; i++) { var s = strikes[i]; if (el >= s - 2200 && el < s + 50 && !S.guard[i]) { S.guard[i] = s - el <= 650 ? "parry" : "block"; var g = $("[data-rfx-guard]"); if (g) { g.classList.remove("go"); void g.offsetWidth; g.classList.add("go"); } return; } }
    }
    function hurt(n) {
      S.hp = Math.max(0, S.hp - n); S.lastHurt = Date.now(); hud();
      flash("hurt"); shake(16, 380);
      if (S.hp <= 0 && !S.down) { S.down = true; S.downAt = Date.now(); setPw(0); hud(); }
    }
    function heal(to) { S.hp = Math.min(HP_MAX, Math.max(S.hp, to)); hud(); }
    function rise(pct, by) { if (!S.down) return; S.down = false; S.downAt = 0; heal(pct); flash("rise"); hud(); if (by) { var b = bossBox(); popNum(b.left + b.width / 2, b.top + 40, "LIFTED BY " + String(by).toUpperCase(), "rise", 1); } }
    function hud() {
      var hb = $("[data-rfx-hpbar]"), hv = $("[data-rfx-hp]"); if (hb) hb.style.width = S.hp + "%"; if (hv) hv.textContent = Math.ceil(S.hp);
      L.classList.toggle("low", !S.down && S.hp <= 30); L.classList.toggle("is-down", S.down);
      var d = $("[data-rfx-down]"); if (d) d.hidden = !S.down;
      var rb = $("[data-rfx-rise]"); if (rb) { var cut = Math.round((1 - Math.pow(0.8, S.paid + 1)) * 100); rb.innerHTML = "RISE NOW<small>Burns all your power and " + cut + "% of this raid's reward</small>"; rb.disabled = S.paid >= 3; }
    }
    function riseNow() { if (!S.down || S.paid >= 3 || Date.now() - S.downAt < 1200) return; S.paid++; S.revives++; setPw(0); rise(HP_MAX); }

    // ---------- live cursors ----------
    var liveRef = null, mine = null, listener = null;
    try { liveRef = o.ref("raidLive/" + o.id); mine = o.ref("raidLive/" + o.id + "/" + o.me); } catch (e) { }
    function send() {
      if (!mine || S.sendFails > 3 || S.stopped) return; var now = Date.now(); if (now - S.sentAt < 120) return;
      var v = { x: Math.round(S.cur.x * 1000) / 1000, y: Math.round(S.cur.y * 1000) / 1000, t: now, hp: Math.ceil(S.hp), dn: S.down, pw: S.pw, c: S.clicks % 100000, n: String(o.name || "Player").slice(0, 24) }, key = JSON.stringify([v.x, v.y, v.hp, v.dn, v.pw, v.c]);
      if (key === S.sent && now - S.sentAt < 3000) return; S.sent = key; S.sentAt = now;
      try { mine.update(v).then(function () { S.sendFails = 0; }).catch(function () { S.sendFails++; }); } catch (e) { S.sendFails++; }
    }
    function onLive(snap) {
      var all = (snap && snap.val && snap.val()) || {}, me = all[o.me];
      if (me && me.rv && Number(me.rv.at) > S.downAt && S.down) rise(60, me.rv.name || "a teammate");
      S.others = all; drawCursors();
    }
    try { if (liveRef && liveRef.on) { listener = liveRef.on("value", onLive, function () { }); } } catch (e) { }
    var holdT = null;
    function drawCursors() {
      var box = $("[data-rfx-cur]"); if (!box) return; var st = stage().getBoundingClientRect(), now = Date.now(), seen = {};
      Object.keys(S.others || {}).forEach(function (u) {
        if (u === o.me) return; var v = S.others[u]; if (!v || now - Number(v.t || 0) > 8000 && !v.dn) return; seen[u] = 1;
        var el = box.querySelector('[data-u="' + u + '"]'), col = COLORS[hash(u) % COLORS.length];
        if (!el) { el = document.createElement("div"); el.className = "rfx-pc"; el.setAttribute("data-u", u); el.style.setProperty("--c", col); el.innerHTML = '<svg viewBox="0 0 16 16"><path d="M1 1l5.5 13 2-5.5L14 6.5z"/></svg><span></span><button type="button" class="rfx-lift" data-rfx-lift="' + esc(u) + '"><i></i>HOLD TO LIFT</button>'; box.appendChild(el); }
        el.style.transform = "translate(" + (st.left + st.width * Number(v.x || 0)).toFixed(0) + "px," + (st.top + st.height * Number(v.y || 0)).toFixed(0) + "px)";
        el.querySelector("span").textContent = String(v.n || "Player"); el.classList.toggle("dn", !!v.dn); el.setAttribute("data-tone", tone(Number(v.pw) || 0));
        var c = Number(v.c) || 0; if (S.seenC[u] != null && c > S.seenC[u]) { ring(st.left + st.width * Number(v.x || 0), st.top + st.height * Number(v.y || 0), "other"); } S.seenC[u] = c;
      });
      Array.prototype.slice.call(box.children).forEach(function (el) { if (!seen[el.getAttribute("data-u")]) el.remove(); });
    }
    function liftStart(u, btn) {
      if (S.down) return; clearTimeout(holdT); btn.classList.add("holding");
      holdT = setTimeout(function () { btn.classList.remove("holding"); try { o.ref("raidLive/" + o.id + "/" + u + "/rv").set({ by: o.me, name: String(o.name || "").slice(0, 24), at: Date.now() }).then(function () { setPw(S.pw + 2); }).catch(function () { }); } catch (e) { } }, 1200);
    }
    function liftEnd(btn) { clearTimeout(holdT); if (btn) btn.classList.remove("holding"); }

    // ---------- input ----------
    // ---------- mouse mechanics: hold to charge, click rhythm chain, right-click guard ----------
    var M = { sx: 0, sy: 0, maxD: 0, slash: 0, lastSlash: 0, slashes: 0, stagUntil: 0, staggers: 0, downAt: 0, onBoss: false, lastCharge: 0, chain: 0, lastHit: 0, chargeEl: null, chargeT: 0, charges: 0, finishers: 0 };
    function onBossEl(t) { return !!(t && t.closest && t.closest("[data-raid-hit], .raid-boss-art")); }
    function chargeShow(ev) {
      clearTimeout(M.chargeT); M.chargeT = setTimeout(function () { if (!M.onBoss || reduce) return; var pops = $("[data-rfx-pops]"); if (!pops) return; var c = document.createElement("i"); c.className = "rfx-charge"; c.style.left = ev.clientX + "px"; c.style.top = ev.clientY + "px"; pops.appendChild(c); M.chargeEl = c; }, 180);
    }
    function chargeHide() { clearTimeout(M.chargeT); if (M.chargeEl) { M.chargeEl.remove(); M.chargeEl = null; } }
    function clickKind(ev) {
      var now = Date.now(), held = M.onBoss && M.downAt ? now - M.downAt : 0, gap = now - M.lastHit; M.downAt = 0; chargeHide();
      M.chain = gap >= 140 && gap <= 650 ? M.chain + 1 : 1; M.lastHit = now;
      if (TK && TK.blocked()) { M.lastHit = now; return { block: true }; }
      var stag = (now < M.stagUntil ? 1.6 : 1) * (TK ? TK.mult() : 1); try { if (TK) TK.onHit(); } catch (eH) { }
      if (M.slash && now - M.slash < 400) { M.slash = 0; M.slashes++; return { n: Math.max(2, Math.ceil(2 * stag)), mul: 2 * stag, kind: "slash" }; }
      if (held >= 550 && now - M.lastCharge > 3500) { M.lastCharge = now; M.charges++; M.chain = 0; return { n: Math.max(3, Math.ceil(3.2 * stag)), mul: 3.2 * stag, kind: "charge" }; }
      if (M.chain > 0 && M.chain % 12 === 0) { M.finishers++; return { n: Math.max(2, Math.ceil(2.4 * stag)), mul: 2.4 * stag, kind: "finish" }; }
      return { n: Math.max(1, Math.ceil(stag)), mul: stag, kind: "hit", chain: M.chain, stag: stag > 1 };
    }
    function onHeavy(ev, kind, dmg) {
      var x = ev && ev.clientX || 0, y = ev && ev.clientY || 0, b = bossBox(); if (!x) { x = b.left + b.width / 2; y = b.top + b.height * .45; }
      if (kind === "charge") { bossAnim("rb-crit", 360); hitStop(120); shake(10, 260); flash("crit"); ring(x, y, "big t-" + tone(Math.max(3, S.pw))); sparks(x, y, 18, "t-gold"); popNum(x, y - 20, dmg, "crit", 1.5); popNum(x, y - 64, "CHARGED", "tag", 1); }
      else if (kind === "slash") { slashFx(); bossAnim("rb-crit", 300); hitStop(90); shake(9, 220); sparks(x, y, 14, "t-white"); popNum(x, y - 20, dmg, "crit", 1.35); popNum(x, y - 60, "SLASH", "tag", 1); }
      else if (kind === "finish") { bossAnim("rb-crit", 300); hitStop(80); shake(7, 200); ring(x, y, "t-" + tone(Math.max(1, S.pw))); sparks(x, y, 12, "t-blue"); popNum(x, y - 20, dmg, "crit", 1.25); popNum(x, y - 58, "CHAIN x12", "tag", 1); }
    }
    function chainTag(ev, n) { if (n >= 4 && n % 12 !== 0 && ev && ev.clientX) popNum(ev.clientX + 26, ev.clientY - 34, "x" + n, "chain", .8); }
    function onCtx(ev) { if (!page() || !ev.target.closest || !ev.target.closest(".raid-live-page")) return; ev.preventDefault(); guard(); }
    function slashFx() { var pops = $("[data-rfx-pops]"); if (!pops || reduce) return; var dx = M.ex - M.sx, dy = M.ey - M.sy, len = Math.sqrt(dx * dx + dy * dy); var e = document.createElement("i"); e.className = "rfx-slash"; e.style.left = M.sx + "px"; e.style.top = M.sy + "px"; e.style.width = len + "px"; e.style.transform = "rotate(" + Math.atan2(dy, dx) + "rad)"; pops.appendChild(e); setTimeout(function () { e.remove(); }, 450); }
    function stagger() { M.stagUntil = Date.now() + 3000; M.staggers++; bossAnim("rb-stagger", 1100); var b = bossBox(); popNum(b.left + b.width / 2, b.top + b.height * .2, "STAGGERED", "parry", 1.2); L.classList.add("rfx-stag"); setTimeout(function () { L.classList.remove("rfx-stag"); }, 3000); }
    function attack(i, wind) { return i % 2 ? (wind ? "rfx-burstw" : "rfx-burst") : (wind ? "rfx-wind" : "rfx-hit"); }
    function stormFx(kind) { var e = $(kind === "burst" ? "[data-rfx-storm]" : "[data-rfx-crack]"); if (!e || reduce) return; e.classList.remove("go"); void e.offsetWidth; e.classList.add("go"); }
    function onMove(ev) {
      if (M.downAt && M.onBoss && (ev.buttons & 1)) { var ddx = ev.clientX - M.sx, ddy = ev.clientY - M.sy; M.maxD = Math.max(M.maxD, Math.sqrt(ddx * ddx + ddy * ddy)); M.ex = ev.clientX; M.ey = ev.clientY; if (M.maxD > 40) chargeHide(); }
      M.cx = ev.clientX; M.cy = ev.clientY; M.seen = true;
      var me = L.querySelector("[data-rfx-me]"); if (me) me.style.transform = "translate(" + ev.clientX + "px," + ev.clientY + "px)";
      var st = stage().getBoundingClientRect(); if (!st.width) return;
      S.cur.x = Math.max(0, Math.min(1, (ev.clientX - st.left) / st.width)); S.cur.y = Math.max(0, Math.min(1, (ev.clientY - st.top) / st.height));
      if (S.pw >= 9 && !reduce && Date.now() - S.trailAt > 35) { S.trailAt = Date.now(); var pops = $("[data-rfx-pops]"); if (pops && pops.childNodes.length < 50) { var e = document.createElement("i"); e.className = "rfx-ember"; e.style.left = ev.clientX + "px"; e.style.top = ev.clientY + "px"; pops.appendChild(e); setTimeout(function () { e.remove(); }, 600); } }
    }
    function onKey(ev) { var ae = document.activeElement, inWord = !!(ae && ae.matches && ae.matches("[data-raid-word]")); if (!inWord && (ev.key === "Enter" || ev.key === "/" || ev.key === "Tab") && !(ae && /INPUT|TEXTAREA/.test(ae.tagName))) { var wi = o.root.querySelector("[data-raid-word]"); if (wi && !wi.disabled) { ev.preventDefault(); wi.focus(); return; } } if (inWord && ev.key === "Escape") { ev.preventDefault(); ae.blur(); return; } if (ev.code === "Space" || ev.key === " ") { var el = o.nowS() - o.startAt, near = strikes.some(function (s) { return el >= s - 2400 && el < s + 100; }); if (near || document.activeElement && document.activeElement.matches && document.activeElement.matches("[data-raid-word]")) { ev.preventDefault(); guard(); } } }
    function onDown(ev) {
      if (ev.button === 0 && onBossEl(ev.target)) { M.onBoss = true; M.downAt = Date.now(); M.sx = M.ex = ev.clientX; M.sy = M.ey = ev.clientY; M.maxD = 0; chargeShow(ev); } else M.onBoss = false;
      var lb = ev.target.closest && ev.target.closest("[data-rfx-lift]"); if (lb) { ev.preventDefault(); liftStart(lb.getAttribute("data-rfx-lift"), lb); return; }
      var sh = ev.target.closest && ev.target.closest("[data-rtk-shard]"); if (sh) { ev.preventDefault(); ev.stopPropagation(); if (TK) TK.onShard(Number(sh.getAttribute("data-rtk-shard")), ev); return; }
      if (ev.target.closest && ev.target.closest("[data-rfx-guard]")) { ev.preventDefault(); guard(); return; }
      if (ev.target.closest && ev.target.closest("[data-rfx-rise]")) { ev.preventDefault(); riseNow(); return; }
      var wk = ev.target.closest && ev.target.closest("[data-rfx-weak]"); if (wk && S.weak != null && !S.weakDone[S.weak]) { ev.preventDefault(); S.weakDone[S.weak] = 1; wk.hidden = true; var r = wk.getBoundingClientRect(); if (o.onWeak) o.onWeak({ clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, isTrusted: ev.isTrusted }); flash("crit"); ring(r.left + r.width / 2, r.top + r.height / 2, "big t-gold"); }
    }
    function onUp() { if (M.downAt && M.maxD >= 130 && Date.now() - M.downAt < 450 && Date.now() - M.lastSlash > 900) { M.slash = Date.now(); M.lastSlash = M.slash; M.downAt = 0; chargeHide(); } else if (M.maxD >= 40) { M.downAt = 0; chargeHide(); } if (!M.downAt) chargeHide(); var b = L.querySelector(".rfx-lift.holding"); liftEnd(b); }
    document.addEventListener("pointermove", onMove, true); document.addEventListener("keydown", onKey, true); document.addEventListener("pointerdown", onDown, true); document.addEventListener("pointerup", onUp, true); document.addEventListener("contextmenu", onCtx, true);

    // ---------- clock ----------
    function tick(w, state, left, litMs) {
      try { var ph0 = page() && page().getAttribute("data-raid-phase"); if (ph0 && S.lastPh && ph0 !== S.lastPh && ph0 !== "calm") { bossAnim("rb-roar", 1350); shake(ph0 === "final" ? 14 : 9, 600); flash("crit"); var bb = bossBox(); ring(bb.left + bb.width / 2, bb.top + bb.height * .55, "big t-white"); } if (ph0) S.lastPh = ph0; } catch (eR) { }
      if (S.stopped) return; var now = Date.now(), el = o.nowS() - o.startAt;
      if (el < 0) return;
      try { showWord(w, state, left, litMs); } catch (e) { }
      try { if (TK) TK.tick(el); } catch (eT) { }
      // power fades if no word for 30 s
      if (S.pw > 0 && now - Math.max(S.lastWord, S.lastDecay) > 30000) { S.lastDecay = now; setPw(S.pw - 1); }
      // strikes
      var sEl = $("[data-rfx-strike]"), winding = -1;
      for (var i = 0; i < strikes.length; i++) {
        var s = strikes[i];
        if (el >= s - 2200 && el < s) winding = i;
        if (el >= s && el < s + 1500 && !S.hitDone[i]) {
          S.hitDone[i] = 1; var g = S.guard[i]; bossAnim(attack(i, false), 620); stormFx(i % 2 ? "burst" : "crack");
          if (S.down || window.__raidNoStrikes) continue;
          if (g === "parry") { S.parries++; setPw(S.pw + 1); stagger(); flash("parry"); shake(5, 150); var b = bossBox(); popNum(b.left + b.width / 2, b.top + b.height * .3, "PARRY", "parry", 1.4); }
          else hurt(Math.round(26 * diffK * phaseK() * (g === "block" ? .4 : 1)));
        }
      }
      if (sEl) { sEl.hidden = winding < 0 || S.down; if (winding >= 0) sEl.style.setProperty("--p", String(Math.max(0, Math.min(1, (strikes[winding] - el) / 2200)))); sEl.classList.toggle("guarded", winding >= 0 && !!S.guard[winding]); }
      var art = o.root.querySelector(".raid-boss-art"); if (art) { art.classList.toggle("rfx-wind", winding >= 0 && winding % 2 === 0); art.classList.toggle("rfx-burstw", winding >= 0 && winding % 2 === 1); } if (sEl) sEl.classList.toggle("burst", winding >= 0 && winding % 2 === 1);
      // regen after 6 s without damage
      if (!S.down && S.hp < HP_MAX && now - S.lastHurt > 6000 && now - S.lastRegen > 1500) { S.lastRegen = now; heal(S.hp + 2); }
      // down timer
      if (S.down) { var lefts = Math.max(0, 15 - Math.floor((now - S.downAt) / 1000)), m = $("[data-rfx-downmsg]"); if (m) m.textContent = "Back in " + lefts + "s"; if (!lefts) rise(40); }
      // weak point
      var wk = $("[data-rfx-weak]"), on = null; for (var j = 0; j < weaks.length; j++) if (el >= weaks[j].at && el < weaks[j].at + 2600 && !S.weakDone[j]) on = j;
      S.weak = on; if (wk) { if (on == null || S.down) wk.hidden = true; else { var bb = bossBox(); wk.style.left = (bb.left + bb.width * weaks[on].x) + "px"; wk.style.top = (bb.top + bb.height * weaks[on].y) + "px"; wk.hidden = false; } }
      var hd = $(".rfx-hud"), sr = stage().getBoundingClientRect(); if (hd && sr.width) { hd.style.left = (sr.left + 12) + "px"; hd.style.top = (sr.top + 12) + "px"; }
      send(); drawCursors();
    }
    var clock = setInterval(function () { if (!document.body.contains(L)) return; try { if (o.poll) o.poll(); } catch (e) { } }, 100);

    function death(cb) {
      var a = o.root.querySelector(".raid-boss-art"), done = false, fin = function () { if (done) return; done = true; try { cb(); } catch (e) { } };
      if (!a || reduce) return fin();
      a.classList.remove("rfx-wind", "rfx-burstw"); a.classList.add("rb-dying"); L.classList.add("rfx-dying"); flash("crit"); shake(18, 500); hitStop(260);
      var b = bossBox(), n = 0, iv = setInterval(function () { n++; var x = b.left + b.width * (.3 + Math.random() * .4), y = b.top + b.height * (.2 + Math.random() * .55); sparks(x, y, 10, "t-white"); ring(x, y, n % 2 ? "t-white" : "big t-white"); shake(6 + n, 160); if (n >= 7) clearInterval(iv); }, 230);
      setTimeout(function () { flash("win"); shake(22, 600); ring(b.left + b.width / 2, b.top + b.height * .45, "big t-gold"); a.classList.add("rb-gone"); }, 1750);
      setTimeout(fin, 2900);
    }
    function stop() {
      if (S.stopped) return; S.stopped = true; clearInterval(clock);
      document.removeEventListener("pointermove", onMove, true); document.removeEventListener("keydown", onKey, true); document.removeEventListener("pointerdown", onDown, true); document.removeEventListener("pointerup", onUp, true); document.removeEventListener("contextmenu", onCtx, true); chargeHide(); try { if (TK) TK.stop(); } catch (eT) { }
      try { if (liveRef && liveRef.off) liveRef.off("value", listener); } catch (e) { }
      try { if (mine && mine.remove) mine.remove().catch(function () { }); } catch (e) { }
      try { if (fxObs) fxObs.disconnect(); } catch (eO) { }
      L.remove(); document.documentElement.classList.remove("raid-fx-on", "raid-lowfx");
    }
    setPw(0); hud();
    return { _tk: function () { return TK; }, death: death, clickKind: clickKind, onHeavy: onHeavy, chainTag: chainTag, mult: mult, canHit: function () { return !S.down; }, onClick: onClick, onWord: onWord, onMiss: onMiss, onTyping: onTyping, tick: tick, stop: stop, guard: guard, stats: function () { return { tricks: TK ? TK.stats() : null, slashes: M.slashes, staggers: M.staggers, charges: M.charges, finishers: M.finishers, words: S.words, parries: S.parries, revives: S.revives, paid: S.paid, pw: S.pw, hp: S.hp, down: S.down }; }, _strikes: strikes, _weaks: weaks, _hurt: hurt };
  }
  window.AuraRaidPlay = { create: create, POW_MAX: POW_MAX, POW_STEP: POW_STEP };
})();
