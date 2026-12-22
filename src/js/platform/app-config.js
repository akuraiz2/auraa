/* =====================================================================
   v5.10 AuraApp: team-wide settings from ONE doc, config/app (staff read, admin write).
   One live listener, cached for a fast start. Missing values = today's defaults.
   ===================================================================== */
window.__bootAt = Date.now();
window.AuraApp = (function () {
  var D = {
    feat: { shop: "on", spin: "on", game: "on", ach: "on", load: "on", chat: "on", bgmatch: "on", comet: "on", cloudq: "on", sprint: "on", word: "on" },
    eco: { odds: [60, 25, 10, 4, 0.9, 0.1], paid: [25000, 40000, 60000], paidMore: 60000, perTasks: 15, maxFree: 50, pityL: 60, pityM: 300, gameMax: 3000, gameCap: 30000, gameTail: [0.15, 0.05], gameTailAt: 10, gameMult: [1, 0.6, 0.3], game: { secs: 60, pairs: 6, plays: 3, hint: false, easy: false }, spinView: "wheel", ach: {}, raid: { enabled: true, minPlayers: 1, inviteExpiryMs: 600000, roomIdleMs: 300000, startDelayMs: 3000, durationMs: 240000, practiceAllowed: true, difficulties: ["easy", "normal", "hard"], dailyCap: 50000, dayLimit: false, paidPerDay: 3, minHits: 10, winChest: 10000, lossRate: 0.25, maxPayout: 30000, rewards: { winEasy: 40000, winNormal: 120000, winHard: 300000, loseRate: 0.2, payCap: 450000, dayCap: 0, mvp: 0.15, riseCut: 0.2, easyWin: 5000, hardWin: 18000, easyHp: 0.6, hardHp: 1.6, baseShare: 0.7, firstWinMult: 1.2, lastRaidMult: 0.5, shardWin: 2, shardLoss: 1, shardNeed: 10, shardsPerDay: 8 }, play: { clickDmg: 100, critDmg: 1000, wordEveryMs: 12000, wordLitMs: 7000, comboStep: 0.25, comboMax: 2, comboWindowMs: 3000, clickGapMs: 70, antiBot: true, botLockMs: 5000, botJitterMs: 6, typoLockMs: 1500 }, ui: { heroMedia: "", championName: "", championPhoto: "", championDmg: 0, msgBot: "Aww, a robot click. Cute. Use your actual hand.", msgBotCaught: "Busted. Autoclicker detected. Go touch grass, then click by hand. Paused {s}s.", msgBotPaused: "Still paused. Your auto-clicker is not the main character.", msgTypo: "Wrong word. Wait {s}s and try again.", coach1: "Step 1: Click or tap the boss to hit it.", coach2: "Step 2: Type {word} in the box for a big hit!", coachKeep: "Keep hitting. A new word lights up soon.", coachTeam: "Teamwork! Combo x{x}", coachOn: true, guideOn: true, firstTimeGuide: true, showStats: true, guideInRoom: true, headline: "Hold the line together.", sub: "Team up, hit the boss, share the reward.", guideTitle: "How Team Raid works", steps: ["Pick a boss and a level. Easy is gentler and pays less. Hard has more health and pays more.", "Press Host raid. Invite teammates, or let anyone join from Open rooms.", "When your team is in, the host presses Start. A short countdown begins.", "Tap the glowing core to hit the boss. Type the lit word for a big critical hit.", "Hit together to build the team chain. Break the boss before the timer ends.", "Win and your Aura reward is added to your balance by itself."], tips: ["Each boss has one trick. Read its rule card first.", "Hits only count while the fight is live.", "Refreshed the page? Open Team Raid and you are back in your fight.", "Practice rooms are free to try but pay no Aura."] } },
      sprint: { max: 3000, mult: [1, 0.6, 0.3], plays: 3, diff: "normal", secs: 30, top: 75, cap: 230, clean: 15, tw: { surge: true, blackout: true, combo: true, numbers: true, gold: true, sudden: true } },
      word: { ai: { on: false, auto: true, kill: false, batch: 20, dayCap: 150, min: 40, model: "gemini-flash-latest" }, pay: [5000, 4000, 3000, 2200, 1500, 1000], step: 10, smax: 50, minLen: 5, maxLen: 5, tries: 6, set: "easy", custom: "", only: false, endless: true, hints: 2, hcost: 25, hfree: 1, categories: ["General", "Animals", "Food", "Cambodia", "MCU", "Movies", "Sports", "Tech", "Work"], rotation: ["General", "Animals", "Food", "Cambodia", "MCU", "Movies", "Sports", "Tech", "Work"], weekdayPins: {}, categorySchedule: "", weeklyTheme: [], level: "mixed", ladderLevels: ["e", "m", "h", "mixed"], ladderCategories: ["General", "Animals", "Food", "Cambodia", "MCU", "Movies", "Sports", "Tech", "Work"], ladderDefault: "mixed", ladderMultE: 100, ladderMultM: 125, ladderMultH: 150, ladderMultMixed: 120, clue: true, clueAfter: 2, fact: true, names: true, retired: {}, tw: { plain: true, start: true, hard: false, five: false } } },
    look: { theme: "", style: "", palette: "", accent: "", lock: false },
    content: { reasons: [], goal: 15, interval: 8, lock: false },
    team: { goal: 600, chest: 100000, ms: [{ at: 300, aura: 5000, label: "Bonus for everyone" }, { at: 450, aura: 10000, label: "Shooting stars" }], thx: 2000, thxMax: 3, chain: 10, alerts: ["leg", "myt"], photo: "scan", hold: false, giphy: [] },
    health: { banner: { on: false, text: "", kind: "info" }, maint: { on: false, msg: "Aura is getting an update. Back in a few minutes." }, reloadAt: 0 }
  };
  var cfg = null, prev = null, started = false, ORIG = null, CK = "aura.app.v1";
  function clone(x) { return JSON.parse(JSON.stringify(x)); }
  function merge(a, b) { var o = clone(a); if (!b || typeof b !== "object") return o; Object.keys(b).forEach(function (k) { if (b[k] && typeof b[k] === "object" && !Array.isArray(b[k]) && o[k] && typeof o[k] === "object" && !Array.isArray(o[k])) o[k] = merge(o[k], b[k]); else if (b[k] !== undefined) o[k] = b[k]; }); return o; }
  try { cfg = merge(D, JSON.parse(localStorage.getItem(CK) || "null")); } catch (e) { cfg = clone(D); }
  function me() { try { return String((state.user && state.user.email) || "").toLowerCase(); } catch (e) { return ""; } }
  function admin() { var m = me(); try { return !!m && ADMIN_EMAILS.some(function (e) { return String(e).toLowerCase() === m; }); } catch (e) { return false; } }
  function get() { return prev || cfg; }
  function feat(k) { var v = (get().feat || {})[k] || "on"; return v === "me" ? admin() : v !== "off"; }
  // ---------- apply to this screen ----------
  function applyFeat() {
    document.documentElement.toggleAttribute("data-nochat", !feat("chat"));
    try { if (window.AuraShop && AuraShop.comet) AuraShop.comet(); } catch (e) { }
    try { if (window.AuraBgMatch) AuraBgMatch.read(); } catch (e) { }
    try { if (window.AuraSync) AuraSync.check(); } catch (e) { }
    var t = document.getElementById("tab-shop"), b = document.getElementById("shop-btn");
    if (!feat("shop")) { if (t) t.hidden = true; if (b) b.hidden = true; try { if (state.tab === "shop") switchTab("capture"); } catch (e) { } }
    if (window.__invDraw) try { window.__invDraw(); } catch (e) { }
  }
  function applyLook() {
    var L = get().look || {}, own = false; try { own = localStorage.getItem("aura.look.own") === "1"; } catch (e) { }
    if (!L.lock && own) return;
    try { if (L.theme && document.documentElement.getAttribute("data-theme") !== L.theme) ThemeManager.apply(L.theme); } catch (e) { }
    try { if (L.palette && document.documentElement.getAttribute("data-palette") !== L.palette) PaletteManager.apply(L.palette); } catch (e) { }
    try { if (L.style) GlassManager.applyStyle(L.style, true); } catch (e) { }
    var r = document.documentElement;
    if (L.accent) { r.style.setProperty("--accent", L.accent); var hx = /^#([0-9a-f]{6})$/i.exec(L.accent); if (hx) { var nv = parseInt(hx[1], 16), li = function (c) { c /= 255; return c <= .03928 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4); }; r.style.setProperty("--on-accent", .2126 * li(nv >> 16) + .7152 * li(nv >> 8 & 255) + .0722 * li(nv & 255) > .3 ? "#15120d" : "#ffffff"); } r.setAttribute("data-cacc", ""); }
    else if (L.lock) { try { if (!localStorage.getItem("aura.accent")) { r.style.removeProperty("--accent"); r.removeAttribute("data-cacc"); } } catch (e) { } }
    document.querySelectorAll(".mode-btn, .style-tile, .palette-tile, #cx-acc, #cx-acc-clear").forEach(function (x) { x.disabled = !!L.lock && !admin(); });
  }
  function applyContent() {
    var C = get().content || {};
    try {
      if (!ORIG) ORIG = SKIP_REASONS.slice();
      var list = Array.isArray(C.reasons) && C.reasons.length ? C.reasons : ORIG;
      if (JSON.stringify(list) !== JSON.stringify(SKIP_REASONS)) { SKIP_REASONS.splice.apply(SKIP_REASONS, [0, SKIP_REASONS.length].concat(list)); if (typeof renderQueue === "function") renderQueue(); }
      if (C.lock && state.config) {
        var ch = false;
        if (C.goal && state.config.dailyGoal !== C.goal) { state.config.dailyGoal = C.goal; ch = true; }
        if (C.interval && state.config.intervalMinutes !== C.interval) { state.config.intervalMinutes = C.interval; ch = true; }
        if (ch) { try { recalcTimes(); renderQueue(); renderSessionNote(); } catch (e) { } }
      }
      var lk = !!(C.lock && !admin());
      ["cfg-goal", "cfg-interval"].forEach(function (id) { var i = document.getElementById(id); if (!i) return; i.disabled = lk; i.title = lk ? "Set for the whole team" : ""; if (lk && state.config) i.value = String(id === "cfg-goal" ? state.config.dailyGoal : state.config.intervalMinutes); });
    } catch (e) { }
  }
  var reloadTries = 0;
  function applyHealth() {
    var H = get().health || {}, B = H.banner || {}, el = document.getElementById("cc-banner");
    var key = "cc-b-" + (B.text || "").length + "-" + String(B.text || "").slice(0, 24);
    var hide = false; try { hide = sessionStorage.getItem("cc-b-x") === key; } catch (e) { }
    if (B.on && B.text && !hide) {
      if (!el) { el = document.createElement("div"); el.id = "cc-banner"; el.setAttribute("role", "status"); document.body.appendChild(el); }
      el.className = "cc-banner " + (B.kind || "info"); el.innerHTML = "<i></i><span></span><button type=\"button\" aria-label=\"Hide this message\">×</button>";
      el.querySelector("span").textContent = B.text; el.querySelector("button").onclick = function () { try { sessionStorage.setItem("cc-b-x", key); } catch (e) { } el.remove(); };
    } else if (el) el.remove();
    var M = H.maint || {}, mo = document.getElementById("cc-maint"), pill = document.getElementById("cc-adminpill");
    if (M.on && !admin()) { if (!mo) { mo = document.createElement("div"); mo.id = "cc-maint"; mo.className = "cc-maint"; mo.innerHTML = "<div><h2>Back soon</h2><p></p></div>"; document.body.appendChild(mo); } mo.querySelector("p").textContent = M.msg || ""; }
    else if (mo) mo.remove();
    if (M.on && admin()) { if (!pill) { pill = document.createElement("div"); pill.id = "cc-adminpill"; pill.className = "cc-adminpill"; pill.textContent = "Maintenance mode is on"; document.body.appendChild(pill); } } else if (pill) pill.remove();
    if (H.reloadAt && H.reloadAt > window.__bootAt && !prev) {
      var by = H.reloadBy || ""; if (by && by === me()) { window.__bootAt = H.reloadAt; return; }
      var typing = function () { var a = document.activeElement; return a && (a.tagName === "TEXTAREA" || (a.tagName === "INPUT" && a.type !== "checkbox" && a.type !== "radio")) && a.value; };
      var go = function () { if (typing() && reloadTries++ < 6) { setTimeout(go, 10000); return; } try { sessionStorage.setItem("aura.swr", "1"); } catch (e) { } location.reload(); };
      window.__bootAt = H.reloadAt;
      try { toast("A new version of Aura is ready. Reloading in 10 seconds.", "info", 9500); } catch (e) { }
      setTimeout(go, 10000);
    }
  }
  function applyAll() { applyFeat(); applyLook(); applyContent(); applyHealth(); }
  function start() {
    if (started) return; try { if (!state.user || typeof db === "undefined") return; } catch (e) { return; }
    started = true;
    db.collection("config").doc("app").onSnapshot(function (d) {
      cfg = merge(D, d.exists ? d.data() : null);
      try { localStorage.setItem(CK, JSON.stringify(cfg)); } catch (e) { }
      applyAll(); if (window.AuraCC) AuraCC.live();
    }, function () { });
  }
  document.addEventListener("click", function (e) { if (e.target.closest && e.target.closest(".mode-btn, .style-tile, .palette-tile, #cx-acc-clear")) { try { localStorage.setItem("aura.look.own", "1"); } catch (x) { } } });
  document.addEventListener("input", function (e) { if (e.target && e.target.id === "cx-acc") { try { localStorage.setItem("aura.look.own", "1"); } catch (x) { } } });
  var tries = 0; (function wait() { start(); if (!started && tries++ < 120) setTimeout(wait, 1000); })();
  setTimeout(applyAll, 1500);
  return {
    defaults: function () { return clone(D); }, raw: function () { return clone(cfg); }, feat: feat, admin: admin,
    eco: function () { return get().eco || D.eco; },
    team: function () { return get().team || D.team; },
    preview: function (c) { prev = c ? merge(D, c) : null; applyAll(); }, previewing: function () { return !!prev; }
  };
})();
