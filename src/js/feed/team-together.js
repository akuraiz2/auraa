    // =====================================================================
    // v5.40 TEAM FEED "TOGETHER": night-sky team goal + chest, thank-you cards, auto moments,
    // shift mood, your week, here today, handover notes, profiles. No rankings anywhere.
    // Stars = sum of today's task counts that each person shares in chatPresence (client counted, capped by rules).
    // =====================================================================
    (function () {
      const root = document.getElementById("view-guide"); if (!root) return;
      const $t = function (id) { return document.getElementById(id); };
      const meE = function () { return state.user && state.user.email ? state.user.email.toLowerCase() : ""; };
      const today = function () { return tzDateKey(Date.now()); };
      const fmt = function (n) { return Number(n || 0).toLocaleString("en-US"); };
      const first = function (s) { return String(s || "").trim().split(/[\s@]/)[0] || "Someone"; };
      const isAdm = function () { return !!(meE() && ADMIN_EMAILS.some(function (e) { return String(e).toLowerCase() === meE(); })); };
      const ls = function (k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } };
      const calm = function () { const p = document.documentElement.getAttribute("data-perf"); return p === "off" || p === "reduced"; };
      const I = {
        star: '<path d="m12 2 3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z"/>',
        heart: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
        party: '<path d="M5.8 11.3 2 22l10.7-3.79"/><path d="M4 3h.01M22 8h.01M15 2h.01M22 20h.01"/><path d="m22 2-2.24.75a2.9 2.9 0 0 0-1.96 3.12c.1.86-.57 1.63-1.45 1.63h-.38c-.86 0-1.6.6-1.76 1.44L14 10"/><path d="m22 13-.82-.33c-.86-.34-1.82.2-1.98 1.11-.11.7-.72 1.22-1.43 1.22H17"/><path d="m11 2 .33.82c.34.86-.2 1.82-1.11 1.98-.7.1-1.22.72-1.22 1.43V7"/><path d="M11 13c1.93 1.93 2.83 4.17 2 5-.83.83-3.07-.07-5-2-1.93-1.93-2.83-4.17-2-5 .83-.83 3.07.07 5 2Z"/>',
        hand: '<path d="M18 11V6a2 2 0 0 0-4 0v5"/><path d="M14 10V4a2 2 0 0 0-4 0v2"/><path d="M10 10.5V6a2 2 0 0 0-4 0v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"/>',
        up: '<path d="m22 7-8.5 8.5-5-5L2 17"/><path d="M16 7h6v6"/>',
        gem: '<path d="M6 3h12l4 6-10 13L2 9z"/><path d="M11 3 8 9l4 13 4-13-3-6"/><path d="M2 9h20"/>',
        crown: '<path d="m2 5 4 11h12l4-11-6 6-4-7-4 7z"/><path d="M6 20h12"/>',
        shirt: '<path d="M20.38 3.46 16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23z"/>',
        sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
        csun: '<path d="M12 2v2M4.93 4.93l1.41 1.41M20 12h2M19.07 4.93l-1.41 1.41M15.95 12.7A4 4 0 0 0 8.1 10.1"/><path d="M13 22H7a5 5 0 1 1 4.9-6H13a3 3 0 0 1 0 6Z"/>',
        cloud: '<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/>',
        rain: '<path d="M4 14.9A7 7 0 1 1 15.7 8h1.8a4.5 4.5 0 0 1 2.5 8.2"/><path d="M16 14v6M8 14v6M12 16v6"/>',
        x: '<path d="M18 6 6 18M6 6l12 12"/>', pic: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/>',
        lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>', link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>'
      };
      const svg = function (k, s) { return '<svg viewBox="0 0 24 24" width="' + (s || 16) + '" height="' + (s || 16) + '" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (I[k] || "") + '</svg>'; };
      const DEF = { goal: 600, chest: 100000, ms: [{ at: 300, aura: 5000, label: "Bonus for everyone" }, { at: 450, aura: 10000, label: "Shooting stars" }], thx: 2000, thxMax: 3, chain: 10, alerts: ["leg", "myt"], photo: "scan" };
      function cfg() { const c = (window.AuraApp && AuraApp.team) ? AuraApp.team() : null; const o = Object.assign({}, DEF, c || {}); o.goal = Math.max(10, Number(o.goal) || 600); o.ms = (Array.isArray(o.ms) ? o.ms : []).filter(function (m) { return m && Number(m.at) > 0 && Number(m.at) < o.goal; }).sort(function (a, b) { return a.at - b.at; }).slice(0, 4); return o; }
      const WHY = [["help", "Helped me"], ["tip", "Great tip"], ["cover", "Covered for me"], ["welcome", "Welcome"], ["kind", "Kind words"]];
      const WHYL = {}; WHY.forEach(function (w) { WHYL[w[0]] = w[1]; });
      const TIER = { com: "Common", unc: "Uncommon", rar: "Rare", epi: "Epic", leg: "Legendary", myt: "Mythic" };
      const TC = { com: "#8f95ad", unc: "#2dd4bf", rar: "#4fa8ff", epi: "#b07cff", leg: "#f5b942", myt: "#ff6bd6" };
      const MOOD = [["sun", "Great"], ["csun", "Good"], ["cloud", "Okay"], ["rain", "Rough"]];
      let pres = {}, presUnsub = null, prevN = {}, lastLit = "", items = [], ho = { items: [] }, hoUnsub = null, hoDay = "", vis = false, profCache = {};

      // ---------- presence share (read by the chat heartbeat) ----------
      function myCount() { const k = today(); return (state.logEntries || []).filter(function (e) { return e && e.currentDate === k && e.syncStatus !== "Voided"; }).length; }
      function myMood() { try { const o = JSON.parse(ls("aura.mood") || "{}"); return o.d === today() ? o.m : null; } catch (e) { return null; } }
      function pres0() { const o = { d: today(), n: Math.min(600, myCount()) }, m = myMood(); if (m != null) { o.md = m; o.mdd = today(); } return o; }
      let beatT = 0;
      function soon() { if (beatT) return; beatT = setTimeout(function () { beatT = 0; if (window.__presBeat) window.__presBeat(); }, 20000); }
      let lastCount = -1;

      // ---------- stars ----------
      function stars() { const k = today(); let s = 0; Object.keys(pres).forEach(function (e) { const p = pres[e]; if (p && p.d === k) s += Math.max(0, Math.min(600, Number(p.n) || 0)); }); const mine = myCount(), p0 = pres[meE()]; if (!p0 || p0.d !== k) s += mine; else s += Math.max(0, mine - Math.min(600, Number(p0.n) || 0)); return s; }
      function people(all) { const k = today(); return Object.keys(pres).filter(function (e) { const p = pres[e]; return p && (all || p.d === k); }).map(function (e) { return { e: e, name: pres[e].name || e, pic: pres[e].pic || "", ts: pres[e].ts || 0, n: pres[e].d === k ? Number(pres[e].n) || 0 : 0 }; }).sort(function (a, b) { return String(a.name).localeCompare(String(b.name)); }); }
      function presOn(v) {
        if (v && !presUnsub && meE()) { try { presUnsub = db.collection("chatPresence").onSnapshot(function (s) { const nx = {}; s.docs.forEach(function (d) { nx[d.id] = d.data(); }); const k = today(); Object.keys(nx).forEach(function (e) { const n = nx[e].d === k ? Number(nx[e].n) || 0 : 0; if (prevN[e] != null && n > prevN[e] && e !== meE()) lastLit = first(nx[e].name || e); prevN[e] = n; }); pres = nx; paint(); claimGoal(); }, function () { presUnsub = null; }); } catch (e) { } }
        if (!v && presUnsub) { presUnsub(); presUnsub = null; }
      }
      // ---------- payouts: each person collects their own share, once (users/{me}.teamPaid) ----------
      function pay(key, amt, msg) { if (!window.AuraShop || !AuraShop.payOnce) return Promise.resolve(false); return AuraShop.payOnce(key, amt).then(function (ok) { if (ok && msg) toast(msg, "success", 3200); return ok; }).catch(function () { return false; }); }
      let claiming = false;
      function claimGoal() {
        if (claiming || !meE()) return; const c = cfg(), s = stars(), d = today(); claiming = true;
        const jobs = [];
        c.ms.forEach(function (m, i) { if (s >= m.at && Number(m.aura) > 0 && ls("aura.tp.ms" + i) !== d) jobs.push(function () { return pay("ms_" + d + "_" + i, Number(m.aura), "Team reached " + m.at + " stars. +" + fmt(m.aura) + " aura").then(function () { ls("aura.tp.ms" + i, d); }); }); });
        if (s >= c.goal && ls("aura.tp.moon") !== d) jobs.push(function () { return pay("moon_" + d, Number(c.chest) || 0, "").then(function (ok) { ls("aura.tp.moon", d); if (ok) { stick("moon"); chest(c); } }); });
        jobs.reduce(function (p, f) { return p.then(f); }, Promise.resolve()).then(function () { claiming = false; }, function () { claiming = false; });
      }
      function stick(k) { const m = meE(); if (!m) return; const u = {}; u["stk." + k] = firebase.firestore.FieldValue.increment(1); db.collection("profiles").doc(m).set({ stk: {} }, { merge: true }).then(function () { return db.collection("profiles").doc(m).update(u); }).catch(function () { }); }

      // ---------- chest (cyberpunk team cache) ----------
      function chest(c) {
        const old = $t("tg-chest"); if (old) old.remove(); const ppl = people(false).slice(0, 10), el = document.createElement("div");
        el.id = "tg-chest"; el.className = "tg-chest" + (calm() ? " still" : ""); el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "Team chest");
        let rain = ""; if (!calm()) for (let i = 0; i < 16; i++) rain += '<i style="left:' + ((i * 61 + 7) % 100) + '%;animation-delay:-' + (i * 0.37).toFixed(2) + 's;animation-duration:' + (1.6 + (i % 5) * 0.4).toFixed(1) + 's"></i>';
        el.innerHTML = '<div class="tc-grid"></div><div class="tc-rain">' + rain + '</div><i class="tc-c tl"></i><i class="tc-c tr"></i><i class="tc-c bl"></i><i class="tc-c br"></i>' +
          '<div class="tc-hd"><span>TEAM_CACHE // FULL MOON ' + fmt(c.goal) + ' / ' + fmt(c.goal) + '</span><span class="pk">' + ppl.length + ' OF US TONIGHT</span></div>' +
          '<div class="tc-box"><i class="tc-beam"></i><svg class="tc-rings" viewBox="0 0 340 210" aria-hidden="true"><g class="r1"><circle cx="170" cy="105" r="128" fill="none" stroke="#2de2e6" stroke-width="2" stroke-dasharray="40 14 6 14"/></g><g class="r2"><circle cx="170" cy="105" r="112" fill="none" stroke="#ff2a6d" stroke-width="1.5" stroke-dasharray="80 20"/></g></svg><i class="tc-dl"><b></b></i><i class="tc-dr"><b></b></i><span class="tc-lock">' + svg("lock", 18) + '</span></div>' +
          '<div class="tc-num">+' + fmt(c.chest) + '</div><div class="tc-up"><b>AURA FOR EVERYONE</b><span>The whole team filled the moon. Your share is in your balance.</span></div>' +
          '<div class="tc-av">' + ppl.map(function (p, i) { return '<span style="--c:' + ["#2de2e6", "#ff2a6d", "#f5e663", "#9b5cff", "#2dd4bf"][i % 5] + '">' + esc(first(p.name).charAt(0).toUpperCase()) + '</span>'; }).join("") + '</div><button type="button" class="tc-ok">Nice</button>';
        document.body.appendChild(el);
        const close = function () { el.classList.add("out"); setTimeout(function () { el.remove(); }, 300); document.removeEventListener("keydown", key); };
        const key = function (e) { if (e.key === "Escape" || e.key === "Enter") close(); };
        el.addEventListener("click", function (e) { if (e.target.closest(".tc-ok") || e.target === el) close(); }); document.addEventListener("keydown", key);
        setTimeout(function () { if (el.isConnected) close(); }, 12000);
      }
      window.__tgChest = function () { chest(cfg()); };

      // ---------- layout ----------
      function mount() {
        const pane = root.querySelector('[data-nh-pane="board"]'); if (!pane || $t("tg-sky")) return;
        const col = pane.querySelector(".tf-col"); pane.classList.add("tg");
        const sky = document.createElement("section"); sky.id = "tg-sky"; sky.className = "tg-sky"; col.insertBefore(sky, col.firstChild);
        const side = document.createElement("aside"); side.id = "tg-side"; side.className = "tg-side"; side.setAttribute("aria-label", "Team"); pane.appendChild(side);
        const kinds = root.querySelector(".tf-kinds");
        if (kinds && !kinds.querySelector('[data-kind="thanks"]')) {
          kinds.insertAdjacentHTML("afterbegin", '<button class="nh-kind" type="button" data-kind="thanks" aria-pressed="false">Say thanks</button>');
          kinds.insertAdjacentHTML("beforeend", '<button class="nh-kind" type="button" data-kind="look" aria-pressed="false">Share a look</button>');
          const sel = $t("nh-kind"); if (sel) { sel.insertAdjacentHTML("afterbegin", '<option value="thanks">Thanks</option>'); sel.insertAdjacentHTML("beforeend", '<option value="look">Look</option>'); }
          kinds.insertAdjacentHTML("afterend", '<div class="tg-extra" id="tg-extra" hidden></div>');
        }
        const fl = $t("nh-filters"); if (fl && !fl.querySelector('[data-f="thanks"]')) fl.insertAdjacentHTML("beforeend", '<button class="chip" data-f="thanks">Thanks <i>0</i></button>');
      }
      function seed(i) { const x = Math.sin(i * 12.9898) * 43758.5453; return x - Math.floor(x); }
      function paintSky() {
        const el = $t("tg-sky"); if (!el) return; const c = cfg(), s = stars(), p = Math.min(1, s / c.goal), N = 90, lit = Math.round(p * N), cols = ["#f5b942", "#9b5cff", "#2dd4bf", "#ff6bd6", "#4fa8ff", "#ffffff"];
        if (!el.dataset.st) { let h = ""; for (let i = 0; i < N; i++) { const sz = 1.5 + (i % 3); h += '<i style="left:' + (seed(i) * 98 + 1).toFixed(1) + '%;top:' + (seed(i + 99) * 62 + 3).toFixed(1) + '%;width:' + sz + 'px;height:' + sz + 'px;--sc:' + cols[i % 6] + ';animation-delay:' + (i % 7 * .3).toFixed(1) + 's"></i>'; } el.innerHTML = '<div class="tg-aur"></div><div class="tg-stars">' + h + '</div><div class="tg-moon"><i></i><b></b></div><div class="tg-sky-t"></div><ol class="tg-ms"></ol>'; el.dataset.st = "1"; }
        el.querySelectorAll(".tg-stars i").forEach(function (st, i) { st.classList.toggle("on", i < lit); st.classList.toggle("tw", i < lit && i % 5 === 0); });
        el.style.setProperty("--p", Math.round(p * 100) + "%"); el.classList.toggle("full", p >= 1);
        const left = Math.max(0, c.goal - s);
        el.querySelector(".tg-moon b").textContent = p >= 1 ? "FULL MOON" : Math.round(p * 100) + "% TO FULL MOON";
        el.querySelector(".tg-sky-t").innerHTML = '<span class="tg-eb">TODAY\'S SKY · BUILT BY ALL OF US</span><h3><b>' + fmt(s) + '</b> stars lit</h3><p>' + (p >= 1 ? "Full moon. The team chest is open: everyone gets " + fmt(c.chest) + " aura." : (lastLit ? esc(lastLit) + " just lit one. " : "Every task lights a star. ") + fmt(left) + " more for a full moon, and the team chest gives everyone " + fmt(c.chest) + ".") + '</p>' + (p >= 1 && isAdm() ? '<button type="button" class="tg-mini" data-tg="chest">Replay chest</button>' : "");
        el.querySelector(".tg-ms").innerHTML = c.ms.map(function (m) { const ok = s >= m.at; return '<li class="' + (ok ? "ok" : "") + '"><i>' + (ok ? svg("star", 12) : "") + '</i><span><b>' + fmt(m.at) + '</b> · ' + esc(m.label || "Bonus") + (m.aura ? " +" + fmt(m.aura) : "") + (ok ? " · done" : "") + '</span></li>'; }).join("") +
          '<li class="' + (p >= 1 ? "ok" : "") + ' moon"><i>' + (p >= 1 ? svg("star", 12) : "") + '</i><span><b>' + fmt(c.goal) + '</b> · full moon chest, ' + fmt(c.chest) + ' each</span></li>';
      }
      // ---------- side panels ----------
      function weekBars() {
        const by = {}; (state.logEntries || []).forEach(function (e) { if (e && e.syncStatus !== "Voided" && e.currentDate) by[e.currentDate] = (by[e.currentDate] || 0) + 1; });
        const now = new Date(), dow = (now.getDay() + 6) % 7, mon = new Date(now.getFullYear(), now.getMonth(), now.getDate() - dow), out = []; let tw = 0, lw = 0;
        for (let i = 0; i < 7; i++) { const d = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + i), k = tzDateKey(d.getTime()), n = by[k] || 0; if (i < 5 || n) out.push({ d: d.toLocaleDateString("en-US", { weekday: "short" }), n: n, fut: i > dow }); if (i <= dow) tw += n; const l = new Date(d.getTime() - 7 * 864e5); if (i <= dow) lw += by[tzDateKey(l.getTime())] || 0; }
        return { out: out, tw: tw, lw: lw };
      }
      function paintSide() {
        const el = $t("tg-side"); if (!el) return; const c = cfg(), k = today(), me = meE();
        const mm = myMood(), moods = people(false).map(function (p) { const x = pres[p.e]; return x && x.mdd === k ? Number(x.md) : null; }).filter(function (x) { return x != null && x >= 0 && x < 4; });
        const cnt = [0, 0, 0, 0]; moods.forEach(function (m) { cnt[m]++; }); const top = moods.length ? cnt.indexOf(Math.max.apply(null, cnt)) : -1, WX = ["mostly sunny", "bright with some clouds", "a bit cloudy", "rainy, be kind today"];
        const thxToday = items.filter(function (q) { return q.kind === "thanks" && tzDateKey(tms(q)) === k; }).length, links = Math.min(c.chain, thxToday);
        const w = weekBars(), mx = Math.max.apply(null, w.out.map(function (x) { return x.n; }).concat([1])), best = w.out.reduce(function (a, b) { return b.n > a.n ? b : a; }, { n: 0, d: "" });
        const shelf = items.filter(function (q) { return q.kind === "thanks" && (q.to || "") === me; });
        const here = people(false), on = function (p) { return Date.now() - p.ts < 5 * 60000; };
        const BG = ["linear-gradient(150deg,#138f7e,#063b34)", "linear-gradient(150deg,#6d43d9,#2a1660)", "linear-gradient(150deg,#b7791f,#5a3a0a)"];
        el.innerHTML =
          '<section class="tg-card"><h4>How\'s your shift?</h4><div class="tg-moods">' + MOOD.map(function (m, i) { return '<button type="button" data-tg="mood" data-v="' + i + '" aria-pressed="' + (mm === i) + '">' + svg(m[0], 18) + '<span>' + m[1] + '</span></button>'; }).join("") + '</div><p class="tg-mut">Team weather: <b>' + (top < 0 ? "no reports yet" : WX[top]) + '</b>. Anonymous, no names.</p></section>' +
          '<section class="tg-card"><div class="tg-h"><h4>Kindness chain</h4><span>' + links + ' / ' + c.chain + ' links</span></div><div class="tg-chain">' + Array.from({ length: c.chain }, function (_, i) { return '<i class="' + (i < links ? "on" : "") + '">' + (i < links ? svg("link", 12) : "") + '</i>'; }).join("") + '</div><p class="tg-mut">Each thank-you card today adds a link. At ' + c.chain + ', everyone gets a Kindness sticker.</p></section>' +
          '<section class="tg-card"><span class="tg-eb">YOUR WEEK · ONLY YOU SEE THIS</span><div class="tg-week">' + w.out.map(function (x) { return '<div class="' + (x === best && best.n ? "b" : "") + '"><i style="height:' + Math.max(4, Math.round(x.n / mx * 64)) + 'px"></i><span>' + x.d + '</span></div>'; }).join("") + '</div><p class="tg-mut">' + (best.n ? esc(best.d) + " was your best day. " : "") + (w.lw ? (w.tw >= w.lw ? "+" : "") + Math.round((w.tw - w.lw) / w.lw * 100) + "% on last week. " : "") + 'You lit ' + myCount() + ' of today\'s stars.</p></section>' +
          '<section class="tg-card tg-shelf-c"><div class="tg-h"><h4>Your thank-you shelf</h4><span>' + shelf.length + ' card' + (shelf.length === 1 ? "" : "s") + '</span></div>' + (shelf.length ? '<div class="tg-shelf">' + shelf.slice(0, 3).map(function (q, i) { return '<div style="background:' + BG[i % 3] + ';--r:' + (i * 4 - 4) + 'deg;--x:' + (i * 46) + 'px;--y:' + (i * 8) + 'px"><b>' + esc((WHYL[q.why] || "Thanks").toUpperCase()) + '</b><span>"' + esc(String(q.text || "").slice(0, 70)) + '"</span><em>from ' + esc(first(q.name)) + '</em></div>'; }).join("") + '</div>' : '<p class="tg-mut">Cards people send you land here.</p>') + '</section>' +
          '<section class="tg-card"><div class="tg-h"><h4>Here today</h4><span>' + here.length + '</span></div><div class="tg-here">' + (here.length ? here.map(function (p) { return '<button type="button" data-prof="' + esc(p.e) + '" title="' + esc(p.name) + '">' + avatar(p.pic, p.name, 34) + '<i class="' + (on(p) ? "on" : "") + '"></i><span>' + esc(first(p.name)) + '</span></button>'; }).join("") : '<p class="tg-mut">Nobody yet. Log a task to light the first star.</p>') + '</div></section>' +
          '<section class="tg-card"><h4>Handover notes</h4><div class="tg-ho">' + (ho.items || []).map(function (x, i) { return '<div class="' + (x.done ? "done" : "") + '"><label><input type="checkbox" data-tg="hotg" data-i="' + i + '"' + (x.done ? " checked" : "") + '> <span>' + esc(x.t) + '</span></label><em>' + esc(first(x.bn || x.by)) + '</em>' + ((x.by === me || isAdm()) ? '<button type="button" data-tg="hodel" data-i="' + i + '" aria-label="Remove">' + svg("x", 12) + '</button>' : "") + '</div>'; }).join("") + '</div><input class="text-input tg-hoin" id="tg-hoin" maxlength="140" placeholder="Add a note for the next shift…" autocomplete="off"></section>';
      }
      function avatar(pic, name, sz) { return pic ? '<img class="tg-av" src="' + esc(pic) + '" referrerpolicy="no-referrer" alt="" style="width:' + sz + 'px;height:' + sz + 'px">' : '<span class="tg-av" style="width:' + sz + 'px;height:' + sz + 'px">' + esc(first(name).charAt(0).toUpperCase()) + '</span>'; }
      function paint() { if (!vis) return; paintSky(); const a = document.activeElement; if (a && a.id === "tg-hoin") { const v = a.value; paintSide(); const n = $t("tg-hoin"); if (n) { n.value = v; n.focus(); } } else paintSide(); }
      const tms = function (q) { return q.createdAt && q.createdAt.toMillis ? q.createdAt.toMillis() : Date.now(); };

      // ---------- handover notes (handover/{date}) ----------
      function hoOn(v) {
        const d = today();
        if (v && (!hoUnsub || hoDay !== d) && meE()) { if (hoUnsub) hoUnsub(); hoDay = d; try { hoUnsub = db.collection("handover").doc(d).onSnapshot(function (s) { ho = s.exists ? s.data() : { items: [] }; if (!Array.isArray(ho.items)) ho.items = []; paint(); }, function () { hoUnsub = null; }); } catch (e) { } }
        if (!v && hoUnsub) { hoUnsub(); hoUnsub = null; }
      }
      function hoSave(list) { return db.collection("handover").doc(today()).set({ items: list.slice(-20) }).catch(function () { toast("Could not save the note.", "error"); }); }

      // ---------- cards for thanks + moments (called by the feed renderer) ----------
      function reactBtn(q, k, label, ic) { const a = (q.rx && q.rx[k]) || [], on = a.indexOf(meE()) >= 0; return '<button type="button" class="tg-rx' + (on ? " on" : "") + '" data-act="tgrx" data-k="' + k + '" data-id="' + esc(q.id) + '" aria-pressed="' + on + '">' + svg(ic, 14) + '<span>' + label + (a.length ? " · " + a.length : "") + '</span></button>'; }
      function ago(ms) { const m = Math.max(0, Math.round((Date.now() - ms) / 60000)); if (m < 1) return "just now"; if (m < 60) return m + " min ago"; const h = Math.round(m / 60); return h < 24 ? h + " h ago" : Math.round(h / 24) + " d ago"; }
      function card(q, menu, extra) {
        const me = meE(), t = tms(q), who = '<button type="button" class="tg-nm" data-prof="' + esc(q.email || "") + '">' + esc(first(q.name || q.email)) + '</button>';
        if (q.kind === "thanks") {
          const mt = q.mt || [], did = mt.indexOf(me) >= 0, toMe = (q.to || "") === me;
          return '<article data-qid="' + esc(q.id) + '" class="nh-q tg-post tg-thx' + (toMe ? " to-me" : "") + '">' + menu + '<div class="tg-thx-k">THANK-YOU CARD · ' + esc(ago(t).toUpperCase()) + (q.why ? '<span>' + esc(WHYL[q.why] || "") + '</span>' : "") + '</div>' +
            '<p class="tg-thx-t">' + who + ' thanked <button type="button" class="tg-nm" data-prof="' + esc(q.to || "") + '">' + esc(first(q.toName || q.to)) + '</button>: <q>' + linkify(esc(q.text || "")) + '</q></p>' +
            '<div class="tg-act">' + (mt.length ? '<span class="tg-mt">' + mt.slice(0, 5).map(function (e) { return '<i>' + esc(e.charAt(0).toUpperCase()) + '</i>'; }).join("") + '<em>' + mt.length + (mt.length === 1 ? " person" : " people") + ' said "me too"</em></span>' : "") +
            '<span class="sp"></span>' + ((q.email || "") !== me && !toMe ? '<button type="button" class="tg-btn' + (did ? " on" : "") + '" data-act="metoo" data-id="' + esc(q.id) + '"' + (did ? " disabled" : "") + '>' + svg("heart", 14) + 'Me too</button>' : "") + '<button type="button" class="tg-btn gold" data-act="pass" data-id="' + esc(q.id) + '">' + svg("link", 14) + 'Pass a thanks on</button></div>' + (extra || "") + '</article>';
        }
        const S = { level: ["up", "#9b5cff", "LEVEL UP"], best: ["up", "#2dd4bf", "PERSONAL BEST"], drop: ["gem", TC[q.tier] || "#f5b942", "GOOD DROP"], look: ["shirt", "#ff6bd6", "NEW LOOK"], hello: ["hand", "#4fa8ff", "FIRST DAY"], moon: ["star", "#f5e663", "FULL MOON"], word: ["star", "#3fb950", "DAILY WORD"], sprint: ["up", "#4fa8ff", "TYPE SPRINT"] }[q.sub] || ["star", "#f5b942", "MOMENT"];
        const head = q.sub === "hello" ? 'Say hi to ' + who : q.sub === "drop" ? who + ' pulled <b style="color:' + S[1] + '">' + esc(q.item || "something rare") + '</b>' + (q.tier ? ' <span class="tg-tier" style="--tc:' + S[1] + '">' + esc(TIER[q.tier] || "") + '</span>' : "") : q.sub === "look" ? who + ' is wearing <b>' + esc(q.item || "a new look") + '</b>' : who + ' ' + esc(q.text || "");
        const sub = q.sub === "word" && typeof q.grid === "string" && /^[gpa\/]{1,60}$/.test(q.grid) ? '<span class="tg-wgrid">' + q.grid.split("/").map(function (r) { return '<span>' + r.split("").map(function (c) { return '<i class="s-' + c + '"></i>'; }).join("") + '</span>'; }).join("") + '</span>' : q.sub === "hello" ? "First day on the team. A hello goes a long way." : q.sub === "look" && q.text ? '"' + esc(q.text) + '"' : q.sub === "drop" ? "From the Daily spin." : "";
        const nrep = (q.replies || []).length;
        return '<article data-qid="' + esc(q.id) + '" class="nh-q tg-post tg-mo" style="--mc:' + S[1] + '">' + menu + '<button type="button" class="tg-mo-av" data-prof="' + esc(q.email || "") + '">' + avatar(q.picture, q.name, 44) + '</button><div class="tg-mo-b"><span class="tg-mo-k">' + svg(S[0], 12) + S[2] + ' · ' + esc(ago(t)) + '</span><p>' + head + '</p>' + (sub ? '<em>' + sub + '</em>' : "") +
          '<div class="tg-act">' + (q.sub === "hello" ? ((q.email || "").toLowerCase() !== me ? '<button type="button" class="tg-btn blue" data-act="hello" data-id="' + esc(q.id) + '">' + svg("hand", 14) + 'Say hello' + (nrep ? " · " + nrep : "") + '</button>' : (nrep ? '<span class="tg-left">' + nrep + ' said hello</span>' : "")) : reactBtn(q, "cheer", "Cheer", "party") + reactBtn(q, "love", "Love it", "heart")) + '</div>' + (extra || "") + '</div></article>';
      }

      // ---------- moments (auto posts) ----------
      function moment(sub, o) {
        const m = meE(); if (!m || typeof db === "undefined") return; o = o || {};
        const key = "aura.mo." + sub + (o.key ? "." + o.key : ""); if (sub !== "drop" && sub !== "look" && ls(key) === today()) return; ls(key, today());
        const doc = { email: m, name: state.user.name || m, picture: state.user.picture || null, kind: "moment", sub: sub, text: String(o.text || sub).slice(0, 200), pinned: false, solved: false, replies: [], createdAt: firebase.firestore.FieldValue.serverTimestamp() };
        if (o.tier) doc.tier = o.tier; if (o.item) doc.item = String(o.item).slice(0, 60); if (o.iid) doc.iid = String(o.iid).slice(0, 60); if (o.grid && /^[gpa\/]{1,60}$/.test(o.grid)) doc.grid = o.grid;
        return db.collection("board").add(doc).catch(function (e) { console.warn("moment", e); });
      }
      function tasks(count) {
        if (count === lastCount) return; const first0 = lastCount < 0; lastCount = count; if (first0) return;
        soon(); if (vis) paint();
        if (count < 5) return; const by = {}; (state.logEntries || []).forEach(function (e) { if (e && e.syncStatus !== "Voided" && e.currentDate) by[e.currentDate] = (by[e.currentDate] || 0) + 1; });
        const k = today(), prev = Object.keys(by).filter(function (d) { return d !== k; }).map(function (d) { return by[d]; }), best = prev.length >= 3 ? Math.max.apply(null, prev) : 0;
        if (best >= 5 && count === best + 1) moment("best", { text: "beat their own record: " + count + " tasks in a day." });
      }
      function hello() {
        const m = meE(); if (!m || ls("aura.hello") || (state.logEntries || []).length) return; ls("aura.hello", "1");
        db.collection("users").doc(m).get().then(function (d) { if (!d.exists || !(Number((d.data() || {}).totalTasks) > 0)) moment("hello", { text: "joined the team." }); }).catch(function () { });
      }
      // ---------- public profile (profiles/{email}) ----------
      function syncProf(force) {
        const m = meE(); if (!m || !window.AuraShop || !AuraShop.mine) return; const mine = AuraShop.mine(), sig = today() + JSON.stringify(mine.eq) + (state.user.picture || "");
        if (!force && ls("aura.prof.sig") === sig) return; ls("aura.prof.sig", sig);
        db.collection("profiles").doc(m).set({ name: state.user.name || m, pic: state.user.picture || "", eq: mine.eq, at: Date.now() }, { merge: true }).catch(function (e) { console.warn("profile", e); });
      }
      function itemsSnap(list) {
        items = list || []; const me = meE(), c = cfg();
        items.forEach(function (q) { if (q.kind === "thanks" && (q.to || "") === me && Date.now() - tms(q) < 7 * 864e5 && ls("aura.thx." + q.id) !== "1") { ls("aura.thx." + q.id, "1"); pay("thx_" + q.id, c.thx, first(q.name) + " thanked you. +" + fmt(c.thx) + " aura"); } });
        const k = today(), n = items.filter(function (q) { return q.kind === "thanks" && tzDateKey(tms(q)) === k; }).length;
        if (n >= c.chain && ls("aura.tp.chain") !== k) { ls("aura.tp.chain", k); pay("chain_" + k, 0, "").then(function (ok) { if (ok) { stick("kindness"); toast("The kindness chain is complete. You got a Kindness sticker.", "success", 3600); } }); }
        if (vis) paint();
      }
      function added(x, id) {
        const me = meE(); if (!x || (x.email || "").toLowerCase() === me || !window.AuraNotify) return false;
        if (x.kind === "thanks") { if ((x.to || "") === me) AuraNotify.local("team", first(x.name) + " sent you a thank-you card", { link: "board", toast: true, key: "tx:" + id, once: true }); return true; }
        if (x.kind !== "moment") return false;
        if (x.sub === "drop") { const c = cfg(); if (ls("aura.drops") !== "0" && (c.alerts || []).indexOf(x.tier) >= 0) AuraNotify.local("team", first(x.name) + " just pulled " + (x.item || "something rare") + " (" + (TIER[x.tier] || "rare") + ")", { link: "board", toast: true, key: "dr:" + id, once: true }); return true; }
        if (x.sub === "hello") { AuraNotify.local("team", "Say hi to " + first(x.name) + ". It is their first day.", { link: "board", toast: true, key: "hi:" + id, once: true }); return true; }
        return true;
      }
      // ---------- composer extras (Say thanks, Share a look) ----------
      let mode = "", passFrom = "", toPre = "";
      function sentToday() { const k = today(), me = meE(); let n = 0; try { const o = JSON.parse(ls("aura.thxsent") || "{}"); n = o.d === k ? o.n : 0; } catch (e) { } return Math.max(n, items.filter(function (q) { return q.kind === "thanks" && (q.email || "") === me && tzDateKey(tms(q)) === k; }).length); }
      function paintExtra(kind) {
        mode = kind; const ex = $t("tg-extra"); if (!ex) return; const c = cfg();
        if (kind === "thanks") {
          const me = meE(), seen = {}; const ppl = people(true).filter(function (p) { if (p.e === me || seen[p.e]) return false; seen[p.e] = 1; return true; });
          items.forEach(function (q) { const e = (q.email || "").toLowerCase(); if (e && e !== me && !seen[e]) { seen[e] = 1; ppl.push({ e: e, name: q.name || e }); } });
          ppl.sort(function (a, b) { return String(a.name).localeCompare(String(b.name)); });
          const left = Math.max(0, c.thxMax - sentToday());
          ex.innerHTML = '<label class="tg-to">To <select id="tg-to" class="select-input"><option value="">Pick a teammate</option>' + ppl.map(function (p) { return '<option value="' + esc(p.e) + '"' + (p.e === toPre ? " selected" : "") + '>' + esc(p.name) + '</option>'; }).join("") + '</select></label><div class="tg-why" role="group" aria-label="Why">' + WHY.map(function (w, i) { return '<button type="button" data-tg="why" data-v="' + w[0] + '" aria-pressed="' + (i === 0) + '">' + w[1] + '</button>'; }).join("") + '</div><span class="tg-left">' + (passFrom ? "Passing it on · " : "") + left + ' of ' + c.thxMax + ' cards left today · they get +' + fmt(c.thx) + '</span>';
          ex.hidden = false;
        } else if (kind === "look") {
          const mine = window.AuraShop && AuraShop.mine ? AuraShop.mine() : { owned: [] }, its = mine.owned.map(function (id) { return AuraShop.item(id); }).filter(Boolean);
          ex.innerHTML = its.length ? '<label class="tg-to">Look <select id="tg-look" class="select-input">' + its.map(function (it) { return '<option value="' + esc(it.id) + '">' + esc(it.name) + ' · ' + esc(it.slotName) + '</option>'; }).join("") + '</select></label><span class="tg-left">Add a short note above (optional).</span>' : '<span class="tg-left">You do not own any looks yet. Visit the Shop or the Daily spin.</span>';
          ex.hidden = false;
        } else { ex.hidden = true; ex.innerHTML = ""; passFrom = ""; toPre = ""; }
      }
      function compose(kind, text) {
        if (kind === "thanks") {
          const c = cfg(), to = ($t("tg-to") || {}).value || "", why = (root.querySelector('.tg-why [aria-pressed="true"]') || { getAttribute: function () { return "help"; } }).getAttribute("data-v");
          if (!to) { toast("Pick who to thank.", "warn"); return false; } if (!text) { toast("Write a short message.", "warn"); return false; }
          if (sentToday() >= c.thxMax) { toast("You have sent " + c.thxMax + " cards today. More tomorrow.", "info"); return false; }
          const p = pres[to] || {}, q = items.find(function (x) { return (x.email || "").toLowerCase() === to; }) || {};
          return { kind: "thanks", to: to, toName: String(p.name || q.name || to).slice(0, 80), why: why, pass: passFrom || null, picture: state.user.picture || null };
        }
        if (kind === "look") { const id = ($t("tg-look") || {}).value; if (!id) { toast("Pick a look first.", "warn"); return false; } const it = AuraShop.item(id); return { kind: "moment", sub: "look", iid: id, item: it ? it.name : id, text: text || "New look", picture: state.user.picture || null }; }
        return null;
      }
      function posted(kind, doc) {
        if (kind === "thanks") { const k = today(); ls("aura.thxsent", JSON.stringify({ d: k, n: sentToday() + 1 })); if (window.AuraNotify) AuraNotify.send(doc.to, { type: "team", link: "board", text: (state.user.name || meE()) + " sent you a thank-you card" }); passFrom = ""; toPre = ""; paintExtra("thanks"); }
      }
      function pickKind(k) { const b = root.querySelector('.nh-kind[data-kind="' + k + '"]'); if (b) b.click(); }
      function thank(email) { toPre = email || ""; switchTab("guide"); const t = root.querySelector('[data-nh="board"]'); if (t) t.click(); setTimeout(function () { pickKind("thanks"); const s = $t("tg-to"); if (s && email) s.value = email; const ta = $t("nh-q"); if (ta) ta.focus(); }, 80); }

      // ---------- feed actions ----------
      async function act(what, btn, q) {
        const me = meE(), ref = db.collection("board").doc(q.id), FV = firebase.firestore.FieldValue;
        if (what === "tgrx") { const k = btn.getAttribute("data-k"), on = ((q.rx && q.rx[k]) || []).indexOf(me) >= 0, u = {}; u["rx." + k] = on ? FV.arrayRemove(me) : FV.arrayUnion(me); btn.classList.toggle("on", !on); await ref.update(u); if (!on && window.AuraNotify && q.email && q.email.toLowerCase() !== me) AuraNotify.send(q.email, { type: "team", link: "board", text: (state.user.name || me) + (k === "love" ? " loves your moment" : " cheered for you") }); return true; }
        if (what === "metoo") { btn.disabled = true; await ref.update({ mt: FV.arrayUnion(me) }); return true; }
        if (what === "pass") { passFrom = q.id; thank(""); return true; }
        if (what === "hello") { const card = btn.closest(".nh-q,.tg-post"), cm = card && card.querySelector(".tf-cm"); if (cm) { cm.hidden = false; const i = cm.querySelector("input"); if (i) { if (!i.value) i.value = "Welcome to the team, " + first(q.name) + "!"; i.focus(); } } return true; }
        if (what === "best") { const i = Number(btn.getAttribute("data-i")); await ref.update({ best: q.best === i ? FV.delete() : i }); return true; }
        if (what === "savelib") { const r = (q.replies || [])[q.best]; if (r && window.Usage) { Usage.addManual(r.text, ""); toast("Saved to My comments in the Reason library.", "success"); } return true; }
        return false;
      }

      // ---------- profile ----------
      function lookCard(f, i) { const it = window.AuraShop && AuraShop.item(f.id); if (!it) return ""; const col = TC[it.tier] || "#a78bfa"; return '<div class="tp-fav" style="--c:' + col + '"><div class="tp-pv">' + (AuraShop.look ? AuraShop.look(f.id, f.pic) : "") + '</div><b>' + esc((TIER[it.tier] || "").toUpperCase()) + '</b><strong>' + esc(it.name) + '</strong>' + (f.note ? '<span>' + esc(f.note) + '</span>' : "") + '</div>'; }
      async function prof(email) {
        email = String(email || "").toLowerCase(); if (!email) return;
        const old = $t("tg-prof"); if (old) old.remove();
        const el = document.createElement("div"); el.id = "tg-prof"; el.className = "tg-prof"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", "Profile");
        el.innerHTML = '<div class="tp-card"><p class="tg-mut" style="padding:40px">Loading…</p></div>'; document.body.appendChild(el);
        const close = function () { el.remove(); document.removeEventListener("keydown", key); };
        const key = function (e) { if (e.key === "Escape") close(); };
        document.addEventListener("keydown", key);
        let P = profCache[email]; try { const d = await db.collection("profiles").doc(email).get(); P = d.exists ? d.data() : {}; profCache[email] = P; } catch (e) { P = P || {}; }
        if (!el.isConnected) return; const me = meE(), mine = email === me, pr = pres[email] || {}, k = today();
        const name = P.name || pr.name || (items.find(function (q) { return (q.email || "").toLowerCase() === email; }) || {}).name || email, pic = P.pic || pr.pic || "";
        const eq = P.eq || {}, bg = P.bg || eq.pg || "", favs = Array.isArray(P.favs) ? P.favs.slice(0, 4) : [], love = Array.isArray(P.love) ? P.love : [], loved = love.indexOf(me) >= 0;
        const moms = items.filter(function (q) { return q.kind === "moment" && (q.email || "").toLowerCase() === email; }).slice(0, 4);
        const cards = items.filter(function (q) { return q.kind === "thanks" && (q.to || "") === email; });
        const helped = items.reduce(function (a, q) { return a + (q.replies || []).filter(function (r) { return (r.email || "").toLowerCase() === email; }).reduce(function (b, r) { return b + (r.thanks || []).length; }, 0); }, 0);
        const md = pr.mdd === k && pr.md != null ? ["feeling great", "feeling good", "feeling okay", "having a rough one"][pr.md] : "", here = pr.d === k;
        const stk = P.stk || {}, good = Array.isArray(P.good) ? P.good.slice(0, 3) : [];
        const BGC = ["linear-gradient(150deg,#138f7e,#063b34)", "linear-gradient(150deg,#6d43d9,#2a1660)", "linear-gradient(150deg,#b7791f,#5a3a0a)"];
        const MI = { level: "up", best: "up", drop: "gem", look: "shirt", hello: "hand", moon: "star" };
        const bgName = bg && AuraShop.item(bg) ? AuraShop.item(bg).name : "Night sky";
        el.innerHTML = '<div class="tp-card"><div class="tp-ban">' + (bg && AuraShop.bg ? '<div class="tp-bg">' + AuraShop.bg(bg) + '</div>' : '<div class="tp-def"><i></i></div>') + '<div class="tp-fade"></div>' +
          '<div class="tp-tl">' + (mine ? '<span class="tp-chip">' + svg("pic", 14) + 'Banner · ' + esc(bgName) + '</span><button type="button" class="tp-chip b" data-tp="edit">Edit profile</button>' : "") + '</div><button type="button" class="tp-x" data-tp="close" aria-label="Close">' + svg("x", 16) + '</button></div>' +
          '<div class="tp-head"><div class="tp-avw"><i class="tp-ring"></i><i class="tp-ring2"></i>' + avatar(pic, name, 132) + (here ? '<span class="tp-on"></span>' : "") + '</div><div class="tp-who"><h2>' + esc(name) + '</h2><div class="tp-tags">' + (eq.tt && AuraShop.item(eq.tt) ? '<span class="pk">' + esc(AuraShop.item(eq.tt).name) + '</span>' : "") + (here ? '<span class="tl">Here today' + (md ? " · " + md : "") + '</span>' : "") + (stk.kindness ? '<span>Kindness × ' + stk.kindness + '</span>' : "") + (stk.moon ? '<span>Full moon × ' + stk.moon + '</span>' : "") + '</div></div>' +
          '<div class="tp-btns">' + (mine ? "" : '<button type="button" class="tp-thx" data-tp="thanks">Say thanks</button><button type="button" class="tp-love' + (loved ? " on" : "") + '" data-tp="love"' + (loved ? " disabled" : "") + '>' + svg("heart", 15) + 'Love the look' + (love.length ? " · " + love.length : "") + '</button>') + (mine && love.length ? '<span class="tp-love on">' + svg("heart", 15) + love.length + ' love your look</span>' : "") + '</div></div>' +
          '<div class="tp-body"><div class="tp-col"><section class="tp-sec"><div class="tg-h"><h4>Favourite looks</h4><span>picked by ' + esc(first(name)) + '</span></div>' + (favs.length ? '<div class="tp-favs">' + favs.map(function (f) { return lookCard({ id: f.id, note: f.note, pic: pic }); }).join("") + '</div>' : '<p class="tg-mut">' + (mine ? "Pick up to 4 looks you love in Edit profile." : "No favourites picked yet.") + '</p>') + '</section>' +
          '<section class="tp-sec"><h4>Moments</h4>' + (moms.length ? '<div class="tp-moms">' + moms.map(function (q) { return '<div><span>' + svg(MI[q.sub] || "star", 15) + '</span><b>' + esc(q.sub === "drop" ? "Pulled " + (q.item || "a rare look") : q.sub === "look" ? "Wearing " + (q.item || "a new look") : q.sub === "hello" ? "Joined the team" : q.text || "") + '</b><em>' + esc(ago(tms(q))) + '</em></div>'; }).join("") + '</div>' : '<p class="tg-mut">Moments show up as they happen.</p>') + '</section></div>' +
          '<div class="tp-col"><section class="tp-sec gold"><div class="tg-h"><h4>Thank-you cards</h4><span>' + cards.length + ' received</span></div>' + (cards.length ? '<div class="tp-cards">' + cards.slice(0, 3).map(function (q, i) { return '<div style="background:' + BGC[i % 3] + ';--r:' + (i * 2 - 2) + 'deg"><b>' + esc((WHYL[q.why] || "Thanks").toUpperCase()) + '</b><span>"' + esc(String(q.text || "").slice(0, 60)) + '"</span><em>from ' + esc(first(q.name)) + '</em></div>'; }).join("") + '</div>' : '<p class="tg-mut">No cards yet.' + (mine ? "" : " Be the first.") + '</p>') + '</section>' +
          '<section class="tp-sec"><h4>Good at</h4><div class="tp-good">' + good.map(function (g, i) { return '<span class="g' + i + '">' + esc(g) + (i === 0 && helped ? " · helped " + helped : "") + '</span>'; }).join("") + (!good.length && helped ? '<span class="g0">Answers · helped ' + helped + '</span>' : "") + (!good.length && !helped ? '<span class="tg-mut">' + (mine ? "Add what you are good at in Edit profile." : "Not set yet.") + '</span>' : "") + '</div></section></div></div></div>';
        el.addEventListener("click", async function (e) {
          const b = e.target.closest("[data-tp]"); if (e.target === el) return close(); if (!b) return; const w = b.getAttribute("data-tp");
          if (w === "close") close();
          else if (w === "thanks") { close(); thank(email); }
          else if (w === "love") { b.disabled = true; b.classList.add("on"); try { await db.collection("profiles").doc(email).update({ love: firebase.firestore.FieldValue.arrayUnion(me) }); P.love = love.concat(me); b.innerHTML = svg("heart", 15) + "Love the look · " + P.love.length; if (window.AuraNotify) AuraNotify.send(email, { type: "team", link: "board", text: (state.user.name || me) + " loves your look" }); } catch (er) { toast("They have not opened Aura since the update. Try again later.", "info"); } }
          else if (w === "edit") { close(); editProf(P); }
        });
      }
      function editProf(P) {
        const mine = AuraShop.mine(), its = mine.owned.map(function (id) { return AuraShop.item(id); }).filter(Boolean), pgs = its.filter(function (x) { return x.slot === "pg"; });
        const favs = (Array.isArray(P.favs) ? P.favs : []).slice(0, 4); while (favs.length < 4) favs.push({ id: "", note: "" });
        const el = document.createElement("div"); el.id = "tg-prof"; el.className = "tg-prof"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", "Edit profile");
        const opt = function (v, list, none) { return '<option value="">' + none + '</option>' + list.map(function (x) { return '<option value="' + esc(x.id) + '"' + (x.id === v ? " selected" : "") + '>' + esc(x.name) + (x.slotName ? " · " + esc(x.slotName) : "") + '</option>'; }).join(""); };
        el.innerHTML = '<div class="tp-card tp-ed"><div class="tg-h"><h3>Edit profile</h3><button type="button" class="tp-x" data-tp="close" aria-label="Close">' + svg("x", 16) + '</button></div>' +
          '<label class="tp-f"><span>Banner</span><select class="select-input" id="tp-bg">' + opt(P.bg || "", pgs, "Night sky (default)") + '</select><em>Any page background you own.</em></label>' +
          '<div class="tp-f"><span>Favourite looks</span>' + favs.map(function (f, i) { return '<div class="tp-fr"><select class="select-input" data-fi="' + i + '">' + opt(f.id, its, "None") + '</select><input class="text-input" data-fn="' + i + '" maxlength="40" placeholder="Why you love it" value="' + esc(f.note || "") + '"></div>'; }).join("") + '</div>' +
          '<label class="tp-f"><span>Good at</span><input class="text-input" id="tp-good" maxlength="80" placeholder="Lidar questions, Reason library, Helping new people" value="' + esc((P.good || []).join(", ")) + '"><em>Up to 3, separated by commas.</em></label>' +
          '<div class="tp-act"><button type="button" class="btn ghost" data-tp="close">Cancel</button><button type="button" class="btn primary" data-tp="save">Save</button></div></div>';
        document.body.appendChild(el);
        el.addEventListener("click", async function (e) {
          const b = e.target.closest("[data-tp]"); if (e.target === el || (b && b.getAttribute("data-tp") === "close")) return el.remove(); if (!b) return;
          const f = []; for (let i = 0; i < 4; i++) { const id = el.querySelector('[data-fi="' + i + '"]').value; if (id) f.push({ id: id, note: el.querySelector('[data-fn="' + i + '"]').value.trim().slice(0, 40) }); }
          const good = $t("tp-good").value.split(",").map(function (s) { return s.trim().slice(0, 24); }).filter(Boolean).slice(0, 3);
          b.disabled = true;
          try { await db.collection("profiles").doc(meE()).set({ name: state.user.name || meE(), pic: state.user.picture || "", eq: mine.eq, bg: $t("tp-bg").value, favs: f, good: good, at: Date.now() }, { merge: true }); delete profCache[meE()]; el.remove(); toast("Profile saved", "success"); prof(meE()); }
          catch (er) { b.disabled = false; toast("Could not save. Publish the new Firestore rules first.", "error"); }
        });
      }

      // ---------- events ----------
      root.addEventListener("click", function (e) {
        const p = e.target.closest("[data-prof]"); if (p && root.contains(p)) { e.preventDefault(); e.stopPropagation(); prof(p.getAttribute("data-prof")); return; }
        const b = e.target.closest("[data-tg]"); if (!b) return; const w = b.getAttribute("data-tg");
        if (w === "mood") { const v = Number(b.getAttribute("data-v")); ls("aura.mood", JSON.stringify({ d: today(), m: v })); if (pres[meE()]) { pres[meE()].md = v; pres[meE()].mdd = today(); } paint(); if (window.__presBeat) window.__presBeat(true); }
        else if (w === "why") { b.parentNode.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); }); }
        else if (w === "hotg") { const i = Number(b.getAttribute("data-i")), l = (ho.items || []).map(function (x) { return Object.assign({}, x); }); if (!l[i]) return; l[i].done = !l[i].done; l[i].db = meE(); hoSave(l); }
        else if (w === "hodel") { const i = Number(b.getAttribute("data-i")), l = (ho.items || []).slice(); l.splice(i, 1); hoSave(l); }
        else if (w === "chest") chest(cfg());
      }, true);
      root.addEventListener("click", function (e) { const kd = e.target.closest(".nh-kind"); if (kd) setTimeout(function () { paintExtra(kd.dataset.kind === "thanks" || kd.dataset.kind === "look" ? kd.dataset.kind : ""); const q = $t("nh-q"); if (q) q.placeholder = { thanks: "Say what they did. Short and specific…", look: "Why do you love it? (optional)" }[kd.dataset.kind] || q.placeholder; }, 0); });
      root.addEventListener("keydown", function (e) { if (e.key === "Enter" && e.target.id === "tg-hoin") { const v = e.target.value.trim(); if (!v) return; e.preventDefault(); const l = (ho.items || []).slice(); l.push({ t: v.slice(0, 140), by: meE(), bn: first(state.user.name || meE()), done: false }); e.target.value = ""; hoSave(l); } });
      function visCheck() { const tb = $t("tab-guide"), pn = root.querySelector('[data-nh-pane="board"]'), v = !!(tb && tb.getAttribute("aria-selected") === "true" && pn && !pn.hidden && !document.hidden); if (v === vis) return; vis = v; if (v) { mount(); presOn(true); hoOn(true); syncProf(false); paint(); } else { presOn(false); hoOn(false); } }
      document.addEventListener("click", function (e) { if (e.target.closest(".tab,[data-nh]")) setTimeout(visCheck, 80); });
      document.addEventListener("visibilitychange", visCheck);
      // once after sign-in: share presence counts, make the profile, check the moon even if the feed is closed
      (function boot(n) { if (!meE() || typeof db === "undefined") { if (n < 60) setTimeout(function () { boot(n + 1); }, 2000); return; } mount(); setTimeout(function () { syncProf(false); hello(); db.collection("chatPresence").get().then(function (s) { s.docs.forEach(function (d) { pres[d.id] = d.data(); }); claimGoal(); }).catch(function () { }); visCheck(); }, 3000); })(0);
      // ---------- v5.40 photo safety: NSFWJS (MobileNetV2, about 6 MB) loads from jsDelivr only when someone attaches a photo ----------
      const NS = "https://cdn.jsdelivr.net/npm/nsfwjs@4.2.1/dist/";
      const NSF = [["models/mobilenet_v2/model.min.js", "sha384-SDNCNeYT2W5Zmp1ErBnoIg1ZPnnU10prWvyrBBQ2UurkZNvKLHLPJfszwz9SHgr2"], ["models/mobilenet_v2/group1-shard1of1.min.js", "sha384-wD1nPXVWFMmz83BpZ7oJs+RbcZu7B7IdM4sltSMKGXZWqopN+y62ohchPC2Logj8"], ["browser/nsfwjs.min.js", "sha384-X0bAq0XJRwVKAYLtjgRmKfk0w1/l9A1KDqj5PkR5UUk60UzcUv05usH2uyL5oaJq"]];
      let nsP = null;
      function loadJS(src, sri) { return new Promise(function (res, rej) { const s = document.createElement("script"); s.src = src; s.async = false; if (sri) { s.integrity = sri; s.crossOrigin = "anonymous"; } s.onload = res; s.onerror = function () { s.remove(); rej(new Error("Could not load " + src)); }; document.head.appendChild(s); }); }
      function nsfw() { if (!nsP) nsP = NSF.reduce(function (p, f) { return p.then(function () { return window.nsfwjs && f[0].indexOf("browser") >= 0 ? null : loadJS(NS + f[0], f[1]); }); }, Promise.resolve()).then(function () { return window.nsfwjs.load(); }).catch(function (e) { nsP = null; throw e; }); return nsP; }
      function warm() { if (cfg().photo !== "off" && !isAdm()) nsfw().catch(function () { }); }
      async function scan(dataUrl) {
        const c = cfg(); if (isAdm()) return { ok: true, held: false };
        if (c.photo === "off") return { ok: true, held: !!c.hold, why: c.hold ? "hold" : "" };
        try {
          const model = await Promise.race([nsfw(), new Promise(function (_, rej) { setTimeout(function () { rej(new Error("timeout")); }, 45000); })]);
          const img = new Image(); img.src = dataUrl; await img.decode();
          const pr = await model.classify(img, 5), P = {}; pr.forEach(function (x) { P[x.className] = x.probability; });
          const bad = (P.Porn || 0) + (P.Hentai || 0), sexy = P.Sexy || 0;
          if (bad >= 0.7) return { ok: false, p: P };
          const unsure = bad >= 0.25 || sexy >= 0.5;
          return { ok: true, held: unsure || !!c.hold, why: unsure ? "scan" : c.hold ? "hold" : "", p: P };
        } catch (e) { console.warn("photo scan", e); return { ok: true, held: true, why: "noscan" }; }
      }
      window.AuraTeam = { scan: scan, warm: warm, card: card, act: act, moment: moment, tasks: tasks, prof: prof, pres: pres0, items: itemsSnap, added: added, compose: compose, posted: posted, paintExtra: paintExtra, cfg: cfg, stars: stars };
    })();

