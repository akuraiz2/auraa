      // ===== v3.98 Daily Spin (unlocked by work, capped per day) + Comet Trail =====
      const COMET = "x_comet";
      const W_TIERS = [["com", "Common", 60], ["unc", "Uncommon", 25], ["rar", "Rare", 10], ["epi", "Epic", 4], ["leg", "Legendary", 0.9], ["myt", "Mythic", 0.1]];
      const W_SEG = ["com", "unc", "com", "rar", "com", "unc", "epi", "com", "unc", "leg", "com", "myt"];
      const W_LBL = { com: "Common", unc: "Uncommon", rar: "Rare", epi: "Epic", leg: "Legendary", myt: "Mythic" };
      const W_DUPE = { com: 5000, unc: 25000, rar: 75000, epi: 150000, leg: 500000, myt: 1000000 };
      const SPIN_LEG = [
        { id: "l_halo", name: "Golden Halo", slot: "ring", price: 0, spinOnly: true },
        { id: "l_storm", name: "Storm Crown", slot: "ring", price: 0, spinOnly: true },
        { id: "l_prism", name: "Prism Orbit", slot: "ring", price: 0, spinOnly: true },
        { id: "l_ember", name: "Ember Name", slot: "nm", price: 0, spinOnly: true },
        { id: "l_aurora", name: "Aurora Page", slot: "pg", price: 0, spinOnly: true },
        { id: "l_crown", name: "Crown Badge", slot: "bd", price: 0, spinOnly: true }
      ];
      const W_PAID = [25000, 40000, 60000]; let W_PAID_MORE = 60000, W_PITY_L = 60, W_PITY_M = 300, W_PER = 15, W_MAXF = 50;
      // v5.10 the Control Center can change every number below (config/app.eco); same defaults when it is empty
      function ecoSync() {
        const E = window.AuraApp && AuraApp.eco ? AuraApp.eco() : null; if (!E) return;
        (E.odds || []).forEach(function (o, i) { if (W_TIERS[i] && isFinite(o)) W_TIERS[i][2] = Number(o); });
        (E.paid || []).forEach(function (x, i) { if (i < 3 && isFinite(x)) W_PAID[i] = Number(x); });
        W_PAID_MORE = isFinite(E.paidMore) && Number(E.paidMore) >= 0 ? Number(E.paidMore) : 60000;
        W_PITY_L = E.pityL || 60; W_PITY_M = E.pityM || 300; W_PER = E.perTasks || 15; W_MAXF = Math.min(50, E.maxFree || 50);
        (E.gameMult || []).forEach(function (x, i) { if (i < 3 && isFinite(x)) RM_MULT[i] = Number(x); });
        RM_MAX = E.gameMax || 3000;
        const G = E.game || {}, cl = function (v, a, b, d) { v = Math.round(Number(v)); return isFinite(v) && v >= a ? Math.min(b, v) : d; };
        let busy = false; try { busy = !!(rm && !rm.over); } catch (e) { }
        if (!busy) { RM_MS = cl(G.secs, 20, 180, 60) * 1000; RM_N = cl(G.pairs, 3, 10, 6); }
        RM_PLAYS = cl(G.plays, 0, 5, 3); RM_HINT = !!G.hint; RM_EASY = !!G.easy; RM_PEN = cl(G.pen, 0, 10, 0) * 1000;
      }
      let wS = null, wSpin = false, wRot = 0, wLast = null, wLoad = false, wJust = false, wMotion = null, wMotionSeq = 0, wWinIndex = -1, wReelWinIndex = -1, wPaidBalance = null;
      const wMotionMode = function () { const p = document.documentElement.getAttribute("data-perf"); return p === "off" || p === "reduced" || (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) ? "still" : p === "full" ? "full" : "reduced" };
      function wMotionPlan() {
        let last = [], plan = null;
        try { const x = JSON.parse(localStorage.getItem("aura.spinmotion") || "{}"); last = Array.isArray(x.plans) ? x.plans : []; } catch (e) {}
        for (let n = 0; n < 12; n++) {
          plan = { turns: 6 + Math.floor(Math.random() * 3), duration: 5.6 + Math.random() * 1.4, k: 0 };
          plan.key = [plan.turns, plan.duration.toFixed(3), plan.k.toFixed(3)].join("/");
          if (!last.length || last[last.length - 1] !== plan.key) break;
        }
        last.push(plan.key);
        try { localStorage.setItem("aura.spinmotion", JSON.stringify({ plans: last.slice(-4) })); } catch (e) {}
        return plan;
      }
      // Cubic-bezier timing function, same maths as CSS (x(t) solved by Newton, then bisection).
      function wBezier(x1, y1, x2, y2) {
        const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx, cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
        const X = function (t) { return ((ax * t + bx) * t + cx) * t; }, Y = function (t) { return ((ay * t + by) * t + cy) * t; }, dX = function (t) { return (3 * ax * t + 2 * bx) * t + cx; };
        return function (x) {
          if (x <= 0) return 0; if (x >= 1) return 1;
          let t = x;
          for (let i = 0; i < 8; i++) { const e = X(t) - x, d = dX(t); if (Math.abs(e) < 1e-6) return Y(t); if (Math.abs(d) < 1e-6) break; t -= e / d; }
          let lo = 0, hi = 1; t = x;
          for (let i = 0; i < 30; i++) { const v = X(t); if (Math.abs(v - x) < 1e-6) break; if (v < x) lo = t; else hi = t; t = (lo + hi) / 2; }
          return Y(t);
        };
      }
      function wTween(el, from, to, ms, done, kind, plan, onFrame) {
        if (wMotion && wMotion.raf) cancelAnimationFrame(wMotion.raf); if (wMotion && wMotion.bk) clearTimeout(wMotion.bk);
        const mode = wMotionMode(), still = mode === "still", seq = ++wMotionSeq;
        const apply = function (value) { el.style.transform = kind === "x" ? "translate3d(" + value + "px,0,0)" : "translateZ(0) rotate(" + value + "deg)"; };
        if (still) {
          let fin0 = false; const started = performance.now(), fin = function () { if (fin0 || seq !== wMotionSeq) return; fin0 = true; if (wMotion && wMotion.bk) clearTimeout(wMotion.bk); apply(to); wMotion = null; done(); }, tickStill = function (now) {
            if (seq !== wMotionSeq || fin0) return;
            const p = Math.min(1, (now - started) / 1200); apply(from + (to - from) * p);
            if (p < 1) wMotion.raf = requestAnimationFrame(tickStill); else fin();
          };
          wMotion = { raf: requestAnimationFrame(tickStill), el: el, to: to, done: done, seq: seq, kind: kind, finish: fin, endAt: started + 1200, bk: setTimeout(fin, 1450) }; return;
        }
        // The v5.61 feel (CSS cubic-bezier) as one JS curve, with a longer tail:
        // fast start, smooth continuous slowdown, a long crawl at the end, no stop-and-go.
        // v6.01: never pauses in a background tab. A timer finishes the spin on time even when animation frames stop.
        const motion = plan || wMotionPlan(), total = motion.duration, started = performance.now();
        const ease = kind === "x" ? wBezier(.06, .8, .04, 1) : wBezier(.1, .78, .03, 1);
        let fin = false, prev = from;
        const finish = function () { if (fin || seq !== wMotionSeq) return; fin = true; if (wMotion && wMotion.bk) clearTimeout(wMotion.bk); apply(to); try { if (onFrame) onFrame(to, 0, 1); } catch (e) { } wMotion = null; done(); };
        const tick = function (now) {
          if (seq !== wMotionSeq || fin) return;
          const u = Math.max(0, Math.min(1, (now - started) / 1000 / total)), v = from + (to - from) * ease(u);
          apply(v); try { if (onFrame) onFrame(v, v - prev, u); } catch (e) { } prev = v;
          if (u < 1) wMotion.raf = requestAnimationFrame(tick); else finish();
        };
        wMotion = { raf: requestAnimationFrame(tick), el: el, to: to, done: done, seq: seq, kind: kind, finish: finish, endAt: started + total * 1000, bk: setTimeout(finish, total * 1000 + 250) };
      }
      document.addEventListener("visibilitychange", function () { if (!document.hidden && wMotion && wMotion.finish && performance.now() >= wMotion.endAt) wMotion.finish(); });
      // v6.01 feel: speed blur, a pointer kick at every boundary, a hard landing. Pure visuals.
      function wFeel(stageEl, step) { let last = null; return function (v, dv, u) { if (!stageEl) return; const spd = Math.min(1, Math.abs(dv) / (Math.abs(step) * .9)); stageEl.style.setProperty("--spd", spd.toFixed(3)); const b = Math.floor(v / step); if (last !== null && b !== last) { stageEl.classList.remove("wk"); void stageEl.offsetWidth; stageEl.classList.add("wk"); } last = b; stageEl.classList.toggle("wcrawl", u > .82 && u < 1); }; }
      function wLand(tier) { const wh = document.querySelector(".wh"); if (!wh) return; wh.classList.remove("wland"); void wh.offsetWidth; wh.setAttribute("data-land", tier || "com"); wh.classList.add("wland"); setTimeout(function () { wh.classList.remove("wland"); }, 900); }
      function wMarkWinner() {
        const mark = function () {
          const stage = document.querySelector(".wh-stage"), path = stage && stage.querySelector('.wn-disc path[data-wseg="' + wWinIndex + '"]');
          if (path) { const r = path.getBoundingClientRect(), c = stage.getBoundingClientRect(); path.classList.add("wn-hit"); path.style.setProperty("--hit-x", (r.left - c.left).toFixed(2) + "px"); path.style.setProperty("--hit-y", (r.top - c.top).toFixed(2) + "px"); path.style.setProperty("--hit-w", r.width.toFixed(2) + "px"); path.style.setProperty("--hit-h", r.height.toFixed(2) + "px"); }
          const card = document.querySelector('.wr-card[data-wcard="' + wReelWinIndex + '"]');
          if (card) { const r = card.getBoundingClientRect(), c = card.closest(".wr").getBoundingClientRect(); card.classList.add("win"); card.style.setProperty("--hit-x", (r.left - c.left).toFixed(2) + "px"); card.style.setProperty("--hit-y", (r.top - c.top).toFixed(2) + "px"); card.style.setProperty("--hit-w", r.width.toFixed(2) + "px"); card.style.setProperty("--hit-h", r.height.toFixed(2) + "px"); }
        };
        mark(); window.requestAnimationFrame(mark); if (document.fonts && document.fonts.ready) document.fonts.ready.then(mark).catch(function () {});
      }
      window.addEventListener("resize", function () { if (!wSpin && wJust) wMarkWinner(); });
      function wSpinKey() { return "aura.spin.pending." + meE(); }
      function wPrizeText(r) { return r && r.dupe ? "Duplicate → " + fmt(r.dupe) + " aura" : r && r.item ? r.item.name : r ? fmt(r.pts) + " aura" : ""; }
      function wPaidText() { return wPaidBalance ? '<span class="wh-paid-ledger">Spent ' + fmt(wPaidBalance.cost) + ', won ' + fmt(wPaidBalance.won) + ', net ' + fmt(wPaidBalance.won - wPaidBalance.cost) + ' Aura</span>' : ""; }
      function wRestorePending() {
        try { const p = JSON.parse(localStorage.getItem(wSpinKey()) || "null"), seen = localStorage.getItem(wSpinKey() + ".seen"); if (p && String(p.at) !== String(seen) && p.res) { wLast = p.res; wJust = true; toast("Your last spin: " + wPrizeText(p.res), "info", 5000); localStorage.setItem(wSpinKey() + ".seen", String(p.at)); } } catch (e) {}
      }
      // v5.69: show a spin that was cut off by a reload or a closed tab as soon as the app opens, not only on the spin page.
      (function () { let n = 0; const t = setInterval(function () { if (++n > 40) return clearInterval(t); if (!meE()) return; clearInterval(t); setTimeout(function () { if (!wJust) wRestorePending(); }, 1500); }, 500); })();
      function wMarkSeen() { try { const p = JSON.parse(localStorage.getItem(wSpinKey()) || "null"); if (p && p.at) localStorage.setItem(wSpinKey() + ".seen", String(p.at)); } catch (e) {} }
      // v5.73 game day follows the server clock, so changing the PC date does not reset free spins, games or the daily word
      let wSkew = 0;
      (function () { try { fetch(location.pathname + "?clock=" + Date.now(), { method: "HEAD", cache: "no-store" }).then(function (r) { const d = Date.parse(r.headers.get("date") || ""); if (isFinite(d) && Math.abs(d - Date.now()) > 120000) wSkew = d - Date.now(); }).catch(function () { }); } catch (e) { } })();
      window.AuraClock = { now: function () { return Date.now() + wSkew; }, skew: function () { return wSkew; } };
      function wDay() { return tzDateKey(Date.now() + wSkew); }
      function wTasksToday() { const k = wDay(); return (state.logEntries || []).filter(function (e) { return e && e.syncStatus !== "Voided" && tzDateKey(Date.parse(e.loggedAtISO || e.startISO) || 0) === k; }).length; }
      function wNorm(x) { x = x || {}; const today = wDay(); const o = { day: x.day || today, used: +x.used || 0, paid: +x.paid || 0, pL: +x.pL || 0, pM: +x.pM || 0, total: +x.total || 0, hist: Array.isArray(x.hist) ? x.hist.slice(0, 30) : [] }; if (o.day !== today) { o.day = today; o.used = 0; o.paid = 0; } return o; }
      function wAvail(x) { ecoSync(); const v = wNorm(x || wS), n = wTasksToday(), earned = n > 0 ? 1 + Math.min(W_MAXF - 1, Math.floor(n / W_PER)) : 0; return { tasks: n, earned: earned, free: Math.max(0, earned - v.used), paidUsed: v.paid, nextPrice: v.paid < W_PAID.length ? W_PAID[v.paid] : W_PAID_MORE, unlimited: v.paid >= W_PAID.length, toBonus: n > 0 && earned < W_MAXF ? W_PER - (n % W_PER) : 0, v: v }; }
      function wLoadState() {
        const m = meE(); if (!m || typeof db === "undefined" || wLoad) return; wLoad = true;
        db.collection("spins").doc(m).get().then(function (d) { wS = wNorm(d.exists ? d.data() : null); wRestorePending(); }).catch(function () { wS = wNorm(null); }).then(function () { wLoad = false; if (window.__invDraw) window.__invDraw(); });
      }
      function wPool(owned, min, max, slots) { return ITEMS.filter(function (x) { return x.id !== "hanko" && x.slot !== "cursor" && (Number(x.price) || 0) > min && (Number(x.price) || 0) <= max && (!slots || slots.indexOf(x.slot) >= 0); }); }
      function wItemPool(owned, list) { return list.filter(function (x) { return owned.indexOf(x.id) < 0 && offList().indexOf(x.id) < 0; }); }
      // v5.69: the real items (with looks) once the shop registered them; the plain list is the fallback.
      function wSpinLeg() { return SPIN_LEG.map(function (x) { return BY[x.id] || x; }).filter(function (x) { return x.spinOnly; }); }
      function wPick(a) { return a[Math.floor(Math.random() * a.length)]; }
      function wPts(lo, hi) { return Math.round((lo + Math.random() * (hi - lo)) / 500) * 500; }
      function wRoll(v, owned) {
        let tier, r = Math.random() * 100, acc = 0;
        if (v.pM + 1 >= W_PITY_M) tier = "myt"; else if (v.pL + 1 >= W_PITY_L) tier = "leg";
        else for (let i = 0; i < W_TIERS.length; i++) { acc += W_TIERS[i][2]; if (r < acc) { tier = W_TIERS[i][0]; break; } }
        tier = tier || "com";
        let item = null, pts = 0;
        if (tier === "com") pts = wPts(2000, 8000);
        else if (tier === "unc") { const all = wPool(owned, 59999, 119999, ["nm", "bd", "tt", "bub"]), c = wItemPool(owned, all); if (c.length && Math.random() < 0.3) item = wPick(c); else if (!c.length && all.length && Math.random() < 0.3) item = wPick(all); else pts = wPts(10000, 25000); }
        else if (tier === "rar") pts = wPts(40000, 80000);
        else if (tier === "epi") { const all = wPool(owned, 299999, 599999, ["ring", "deco"]), c = wItemPool(owned, all); if (c.length && Math.random() < 0.5) item = wPick(c); else if (!c.length && all.length && Math.random() < 0.5) item = wPick(all); else pts = 150000; }
        else if (tier === "leg") {
          const legs = wSpinLeg(), exclusive = wItemPool(owned, legs), exclusiveAll = legs, shopAll = wPool(owned, 599999, Infinity, ["ring", "pg", "deco"]), shop = wItemPool(owned, shopAll);
          if (exclusive.length && Math.random() < 0.8) item = wPick(exclusive);
          else if (shop.length) item = wPick(shop);
          else if (exclusive.length) item = wPick(exclusive);
          else if (shopAll.length) item = wPick(shopAll);
          else if (exclusiveAll.length) item = wPick(exclusiveAll);
          else pts = W_DUPE.leg;
        }
        else { const fm = MYTH_ID.filter(function (id) { return owned.indexOf(id) < 0; }); if (fm.length) { const id = wPick(fm); item = { id: id, name: mythName(id), price: 0, slot: "cursor" }; } else pts = W_DUPE.myt; }
        return { tier: tier, item: item, pts: pts, dupe: item && owned.indexOf(item.id) >= 0 ? W_DUPE[tier] : 0 };
      }
      function wSpinNow(paid, opts) {
        const batch = !!(opts && opts.batch), m = meE(); if (!m || typeof db === "undefined" || (wSpin && !batch)) return Promise.resolve(null);
        const a = wAvail();
        if (!paid && a.free <= 0) { if (!batch) toast(a.tasks ? "No free spins left today." : "Log your first task to unlock today's spin.", "info", 3000); return Promise.resolve(null); }
        if (paid && (!a.nextPrice || balance() < a.nextPrice)) { if (!batch) toast(a.nextPrice ? "You need " + fmt(a.nextPrice - balance()) + " more aura." : "No more spins today. Come back tomorrow.", "info", 3000); return Promise.resolve(null); }
        wSpin = true; wLast = null;
        const uref = db.collection("users").doc(m), sref = db.collection("spins").doc(m);
        return db.runTransaction(function (tx) {
          return Promise.all([tx.get(uref), tx.get(sref)]).then(function (gs) {
            const d = gs[0].exists ? gs[0].data() : {}, v = wNorm(gs[1].exists ? gs[1].data() : null), av = wAvail(v);
            const total = Number(d.aura) || 0, spent = Number(d.auraSpent) || 0, owned = Array.isArray(d.auraOwned) ? d.auraOwned.slice() : [];
            const cost = paid ? (v.paid < W_PAID.length ? W_PAID[v.paid] : W_PAID_MORE) : 0;
            if ((!paid && av.free <= 0) || cost < 0 || total - spent < cost) return { ok: false };
            const res = wRoll(v, owned), upd = {}, won = Number(res.dupe || res.pts || 0);
            if (res.pts) upd.aura = total + res.pts;
            if (cost) upd.auraSpent = spent + cost;
            if (res.item && owned.indexOf(res.item.id) < 0) { owned.push(res.item.id); upd.auraOwned = owned; const pd = Object.assign({}, d.auraPaid || {}); pd[res.item.id] = Math.round((Number(res.item.price) || 0) * 0.8); upd.auraPaid = pd; }
            if (res.dupe) upd.aura = total + res.dupe;
            const nv = Object.assign({}, v, { total: v.total + 1, pL: res.tier === "leg" || res.tier === "myt" ? 0 : v.pL + 1, pM: res.tier === "myt" ? 0 : v.pM + 1 });
            if (paid) nv.paid = v.paid + 1; else nv.used = v.used + 1;
            nv.hist = [{ at: Date.now(), t: res.tier, x: res.dupe ? "Duplicate → " + fmt(res.dupe) + " aura" : res.item ? res.item.name : fmt(res.pts) + " aura", dupe: res.dupe || 0, cost: cost }].concat(v.hist).slice(0, 30);
            if (Object.keys(upd).length) tx.set(uref, upd, { merge: true });
            tx.set(sref, nv);
            return { ok: true, res: res, nv: nv, upd: upd, cost: cost, won: won, total: total, spentBefore: spent, balanceBefore: total - spent, balanceAfter: (total + won) - (spent + cost) };
          });
        }).then(function (r) {
          if (!r || !r.ok) { if (batch) return null; wSpin = false; toast("That spin is not available. Try again.", "warn", 3000); if (window.__invDraw) window.__invDraw(); return null; }
          wS = r.nv; wPaidBalance = paid && r.cost ? { cost: r.cost, won: r.won, before: r.balanceBefore, after: r.balanceAfter } : null;
          if (paid && r.cost) { st.total = r.total; st.spent = r.spentBefore + r.cost; saveSt(); try { paintNav(); } catch (_) {} setTimeout(function () { st.total = r.total + r.won; saveSt(); try { paintNav(); } catch (_) {} }, 180); }
          else { if (r.upd.aura != null) st.total = r.upd.aura; if (r.upd.auraSpent != null) st.spent = r.upd.auraSpent; }
          if (r.upd.auraOwned) st.owned = r.upd.auraOwned; saveSt(); syncSelf();
          try { db.collection("spinLog").add({ by: m, at: firebase.firestore.FieldValue.serverTimestamp(), tier: r.res.tier, prize: r.res.dupe ? "Duplicate → " + r.res.dupe + " Aura" : r.res.item ? r.res.item.name : "+" + r.res.pts + " Aura", cost: paid ? (r.nv.paid > 3 ? W_PAID_MORE : W_PAID[r.nv.paid - 1]) : 0, dupe: r.res.dupe || 0, pL: r.nv.pL, pM: r.nv.pM }).catch(function () { }); } catch (_) { }
          wLast = r.res; if (batch) return r; try { localStorage.setItem(wSpinKey(), JSON.stringify({ at: Date.now(), res: r.res })); } catch (_) {} wAnimate(r.res.tier); return r;
        }).catch(function (e) { console.warn("spin", e); if (batch) return null; wSpin = false; toast("Could not spin. Check your connection.", "error", 3000); if (window.__invDraw) window.__invDraw(); return null; });
      }
      // v6.01 Spin x10: ten real spins in a row (free first, then paid, each one its own checked write), then ten CS-style reels.
      function wTenCost() { const a = wAvail(); let free = a.free, n = a.v.paid, cost = 0; for (let i = 0; i < 10; i++) { if (free > 0) free--; else { cost += n < W_PAID.length ? W_PAID[n] : W_PAID_MORE; n++; } } return cost; }
      let wTenArm = 0;
      function wSpinTen(btn) {
        if (wSpin) return; const cost = wTenCost();
        if (cost > balance()) { toast("Spin x10 needs " + fmt(cost) + " aura. You have " + fmt(balance()) + ".", "info", 3500); return; }
        if (cost > 0 && Date.now() - wTenArm > 4000) { wTenArm = Date.now(); if (btn) { btn.classList.add("arm"); btn.firstChild.textContent = "Confirm x10"; setTimeout(function () { if (btn.isConnected) { btn.classList.remove("arm"); btn.firstChild.textContent = "Spin x10"; } }, 4000); } return; }
        wTenArm = 0; wSpin = true; if (window.__invDraw) window.__invDraw();
        const out = []; let chain = Promise.resolve(), stop = false;
        for (let i = 0; i < 10; i++) chain = chain.then(function () { if (stop) return; const a = wAvail(); return wSpinNow(a.free <= 0, { batch: 1 }).then(function (r) { if (r && r.res) out.push(r.res); else stop = true; }); });
        chain.catch(function () { }).then(function () { wSpin = false; if (out.length) { wLast = out[out.length - 1]; try { localStorage.setItem(wSpinKey(), JSON.stringify({ at: Date.now(), res: wLast })); } catch (_) {} } wTenShow(out); });
      }
      // v6.12: every landing reacts by rarity. Epic sparks, Legendary gold beams + shake, Mythic slow-mo, prism flash, big shake.
      function wTenHit(ov, row, tier) {
        const box = ov.querySelector(".wx-box"), lowfx = matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches, r = row.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        row.setAttribute("data-hit", tier); row.classList.remove("hit"); void row.offsetWidth; row.classList.add("hit");
        const shake = { rar: 0, epi: 4, leg: 9, myt: 16 }[tier] || 0;
        if (shake && box && !lowfx) { box.style.setProperty("--wxs", shake + "px"); box.classList.remove("wx-shake"); void box.offsetWidth; box.classList.add("wx-shake"); }
        if (tier === "leg" || tier === "myt") { const f = document.createElement("i"); f.className = "wx-flash t-" + tier; ov.appendChild(f); setTimeout(function () { f.remove(); }, 1200);
          const st = document.createElement("b"); st.className = "wx-stamp t-" + tier; st.textContent = tier === "myt" ? "MYTHIC" : "LEGENDARY"; row.appendChild(st); }
        if (tier === "myt") { ov.classList.add("wx-slow"); setTimeout(function () { ov.classList.remove("wx-slow"); }, 1400); const rays = document.createElement("i"); rays.className = "wx-rays"; rays.style.left = cx + "px"; rays.style.top = cy + "px"; ov.appendChild(rays); setTimeout(function () { rays.remove(); }, 2200); }
        const n = { rar: 6, epi: 14, leg: 22, myt: 34 }[tier] || 0;
        if (!lowfx) for (let k = 0; k < n; k++) { const p = document.createElement("i"), a = Math.random() * Math.PI * 2, d = 40 + Math.random() * (tier === "myt" ? 220 : tier === "leg" ? 150 : 90); p.className = "wx-p t-" + tier; p.style.left = cx + "px"; p.style.top = cy + "px"; p.style.setProperty("--dx", Math.cos(a) * d + "px"); p.style.setProperty("--dy", Math.sin(a) * d + "px"); p.style.animationDelay = (Math.random() * 120) + "ms"; ov.appendChild(p); setTimeout(function () { p.remove(); }, 1300); }
        try { if (navigator.vibrate && (tier === "leg" || tier === "myt")) navigator.vibrate(tier === "myt" ? [40, 40, 90] : 50); } catch (e) { }
      }
      function wTenShow(res) {
        const rank = { com: 0, unc: 1, rar: 2, epi: 3, leg: 4, myt: 5 }, lbl = function (t) { return (W_TIERS.filter(function (x) { return x[0] === t; })[0] || ["", ""])[1]; };
        if (!res.length) { toast("No spins went through. Nothing was charged.", "warn", 3500); if (window.__invDraw) window.__invDraw(); return; }
        let best = 0; res.forEach(function (r, i) { if (rank[r.tier] > rank[res[best].tier]) best = i; });
        const name = function (r) { return r.dupe ? "Dupe → " + compact(r.dupe) : r.item ? r.item.name : "+" + compact(r.pts); };
        const ov = document.createElement("div"); ov.className = "wx"; ov.setAttribute("data-wx", "");
        ov.innerHTML = '<div class="wx-box"><header><span class="sp-eyebrow">Spin x10</span><b>' + res.length + ' spins</b><button type="button" class="sp-btn" data-wx-skip>Skip</button></header><div class="wx-rows">' + res.map(function (r, i) {
          const fill = reelFill(26), at = 20; fill.splice(at, 0, [r.tier, name(r)]);
          return '<div class="wx-row" data-i="' + i + '"><i class="wx-mark"></i><div class="wx-strip" data-at="' + at + '">' + fill.map(function (c) { return '<div class="wx-c t-' + c[0] + '"><i></i><span>' + esc(String(c[1])) + '</span></div>'; }).join("") + '</div></div>';
        }).join("") + '</div><footer data-wx-sum hidden></footer></div>';
        document.body.appendChild(ov);
        const rows = ov.querySelectorAll(".wx-row"); let left = rows.length, ended = false;
        const end = function () {
          if (ended) return; ended = true;
          rows.forEach(function (row) { const st = row.querySelector(".wx-strip"); st.style.transition = "none"; if (st.dataset.x) st.style.transform = "translate3d(" + st.dataset.x + "px,0,0)"; row.classList.add("on"); });
          const tot = res.reduce(function (a, r) { return a + (Number(r.dupe) || Number(r.pts) || 0); }, 0), items = res.filter(function (r) { return r.item && !r.dupe; });
          const sum = ov.querySelector("[data-wx-sum]"); sum.hidden = false; ov.querySelector("[data-wx-skip]").hidden = true;
          sum.innerHTML = '<div class="wx-best t-' + res[best].tier + '"><span>Best pull · ' + lbl(res[best].tier) + '</span><b>' + esc(name(res[best])) + '</b></div><div class="wx-tot"><span>Aura won</span><b>+' + fmt(tot) + '</b></div><div class="wx-tot"><span>New items</span><b>' + items.length + '</b></div><button type="button" class="sp-btn pri" data-wx-close>Done</button>';
          ov.classList.add("done", "t-" + res[best].tier); rows[best].classList.add("best");
          if (rank[res[best].tier] >= 3) { try { if (window.AuraFX && AuraFX.reveal) AuraFX.reveal({ tier: res[best].tier, label: lbl(res[best].tier), name: name(res[best]), sub: "Best of your 10 spins", icon: res[best].item ? "item" : "pts", kind: res[best].item ? "Item" : "Aura" }); } catch (e) { } }
        };
        requestAnimationFrame(function () { rows.forEach(function (row, i) {
          const st = row.querySelector(".wx-strip"), at = Number(st.dataset.at), cw = 104, w = row.clientWidth || 600, edge = Math.random() < .6, off = edge ? (Math.random() < .5 ? -1 : 1) * (36 + Math.random() * 10) : (Math.random() * 2 - 1) * 30;
          const tr = res[i].tier, big = tr === "leg" || tr === "myt", x = Math.round(w / 2 - (at * cw + 48 + off)), dur = 2600 + i * 260 + Math.random() * 300 + (tr === "myt" ? 1600 : big ? 900 : 0); st.dataset.x = x; if (big) setTimeout(function () { row.classList.add("wx-tease", "t-" + tr); }, Math.max(0, dur - 1400));
          st.style.transition = "transform " + dur + "ms cubic-bezier(.06,.8,.04,1)"; st.style.transform = "translate3d(" + x + "px,0,0)";
          setTimeout(function () { row.classList.add("on"); row.classList.remove("wx-tease"); try { wTenHit(ov, row, res[i].tier); } catch (eH) { } if (!--left) setTimeout(end, rank[res[best].tier] >= 4 ? 900 : 350); }, dur);
        }); });
        setTimeout(end, 12000);
        ov.addEventListener("click", function (e) { if (e.target.closest("[data-wx-skip]")) end(); if (e.target.closest("[data-wx-close]")) { ov.remove(); if (window.__invDraw) window.__invDraw(); } });
      }
      document.addEventListener("click", function (e) { const b = e.target.closest && e.target.closest("[data-spin10]"); if (b && !b.disabled) { e.preventDefault(); wSpinTen(b); } });
      if (navigator.webdriver) window.__auraSpinTen = { cost: function () { return wTenCost(); }, show: function (r) { wTenShow(r); }, go: function () { wTenArm = Date.now(); wSpinTen(null); } };
      function wAnimate(tier) {
        const disc = document.querySelector(".wh-disc"), idx = W_SEG.map(function (t, i) { return t === tier ? i : -1; }).filter(function (i) { return i >= 0; });
        const i = wPick(idx), cur = ((wRot % 360) + 360) % 360, motion = wMotionPlan();
        wWinIndex = i;
        const margin = 3, landing = i * 30 + margin + Math.random() * (30 - margin * 2), finalTarget = (360 - landing + 360) % 360;
        const turns = motion.turns, advance = (finalTarget - cur + 360) % 360;
        wRot += 360 * turns + advance;
        const calmNow = calm();
        const fxB = window.AuraFX ? AuraFX.snap() : null; const done = function () { wSpin = false; wJust = !calmNow; if (window.__invDraw) window.__invDraw(); wMarkWinner(); wMarkSeen(); try { if (window.AuraFX && wLast) { AuraFX.roll(fxB); const tr = wLast.tier, lb = (W_TIERS.filter(function (x) { return x[0] === tr; })[0] || ["", ""])[1]; const bal = document.querySelector(".hc-bal > b"), at = document.querySelector(".wh-stage, .wr");
              if (wLast.dupe) AuraFX.card({ tier: tr, label: lb, name: wLast.item ? wLast.item.name : lb, sub: "+" + fmt(wLast.dupe) + " aura", dupe: true, at: at, to: bal });
              else if (tr === "com" || tr === "unc" || tr === "rar") AuraFX.card({ tier: tr, label: lb, name: wLast.item ? wLast.item.name : "+" + fmt(wLast.pts) + " aura", sub: wLast.item ? "Added to your items" : "Added to your balance", at: at, ribbon: "" });
              else if (tr === "epi" || tr === "leg" || tr === "myt") AuraFX.reveal({ ribbon: wLast.item && wLast.item.spinOnly ? "SPIN EXCLUSIVE" : "", tier: tr, label: lb, name: wLast.item ? wLast.item.name : "+" + fmt(wLast.pts) + " aura", sub: wLast.item ? (MYTH_ID.indexOf(wLast.item.id) >= 0 ? "Mythic cursor. Move and click to see it." : "Added to your items. Equip it in the shop.") : "Added to your balance.", icon: wLast.item ? ({ x_comet: "comet", x_glitch: "glitch", x_void: "void" }[wLast.item.id] || "item") : "pts", kind: wLast.item ? (MYTH_ID.indexOf(wLast.item.id) >= 0 ? "Cursor" : ({ ring: "Ring", deco: "Navbar", pg: "Background", bub: "Bubble", nm: "Name", bd: "Badge", tt: "Title" }[wLast.item.slot] || "Item")) : "Aura", act: wLast.item && MYTH_ID.indexOf(wLast.item.id) >= 0 ? { label: "Turn it on", fn: (function (id) { return function () { curUse(id); }; })(wLast.item.id) } : null }); } } catch (_) {} if (wLast && wLast.item && (wLast.tier === "epi" || wLast.tier === "leg" || wLast.tier === "myt") && window.AuraTeam) try { AuraTeam.moment("drop", { tier: wLast.tier, item: wLast.item.name, iid: wLast.item.id }); } catch (e) { } if (wLast && (wLast.tier === "leg" || wLast.tier === "myt")) try { AuraNotify.local("shop", "You won " + (wLast.item ? wLast.item.name : fmt(wLast.pts) + " aura") + " from the daily spin."); } catch (e) { } };
        if (spinView() === "reel") { reelGo(done, motion); return; }
        if (!disc) { done(); return; }
        const ow = document.querySelector(".wn-win"); if (ow) ow.remove(); try { const wh = disc.closest(".wh"); if (wh) wh.classList.add("spinning"); } catch (_) {}
        let fired = false; const fin = function () { if (fired) return; fired = true; done(); };
        wTween(disc, wRot - 360 * turns - advance, wRot, 4600, function () { wLand(tier); fin(); }, "a", motion, wFeel(document.querySelector(".wh-stage"), 30));
      }
      // v5.40 neon ring wheel (A) + prize reel (C). Pick with the Wheel / Reel switch; admin sets the default (config/app.eco.spinView).
      const W_TC = { com: "#8f95ad", unc: "#2dd4bf", rar: "#4fa8ff", epi: "#b07cff", leg: "#f5b942", myt: "#ff6bd6" };
      let wReel = null, wReelX = 0, wReelOn = false;
      function spinView() { let v = ""; try { v = localStorage.getItem("aura.spinview") || ""; } catch (e) { } if (v !== "wheel" && v !== "reel") { const E = window.AuraApp && AuraApp.eco ? AuraApp.eco() : null; v = E && E.spinView === "reel" ? "reel" : "wheel"; } return v; }
      function wheelSvg() {
        const P = function (a, r) { return (r * Math.cos(a)).toFixed(2) + " " + (r * Math.sin(a)).toFixed(2); };
        let g = "";
        W_SEG.forEach(function (t, i) {
          const a0 = (i * 30 - 90 + 1.4) * Math.PI / 180, a1 = ((i + 1) * 30 - 90 - 1.4) * Math.PI / 180, R = 96, r = 30;
          const fill = t === "myt" ? "rgba(255,107,214,.2)" : t === "leg" ? "rgba(245,185,66,.17)" : t === "epi" ? "rgba(176,124,255,.13)" : "rgba(255,255,255,.035)";
          g += '<path data-wseg="' + i + '" d="M' + P(a0, r) + 'L' + P(a0, R) + 'A' + R + ' ' + R + ' 0 0 1 ' + P(a1, R) + 'L' + P(a1, r) + 'A' + r + ' ' + r + ' 0 0 0 ' + P(a0, r) + 'Z" fill="' + fill + '" stroke="' + W_TC[t] + '" stroke-opacity=".75" stroke-width=".7"/>' +
            '<path d="M' + P(a0 + .03, 91) + 'A91 91 0 0 1 ' + P(a1 - .03, 91) + '" fill="none" stroke="' + W_TC[t] + '" stroke-width="2.6" stroke-linecap="round" filter="url(#wnGl)"/>' +
            '<text transform="rotate(' + (i * 30 + 15) + ') translate(0 -63) rotate(90)" text-anchor="middle" dominant-baseline="middle" fill="' + W_TC[t] + '">' + W_LBL[t].toUpperCase() + '</text>';
        });
        return '<svg viewBox="-100 -100 200 200" aria-hidden="true"><defs><filter id="wnGl" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>' + g + '<circle r="29" fill="none" stroke="rgba(255,255,255,.12)"/></svg>';
      }
      function neonHTML(a) {
        let tk = ""; for (let k = 0; k < 72; k++) { const an = k * 5 * Math.PI / 180, r1 = 101, r2 = k % 6 ? 104 : 108; tk += '<line x1="' + (r1 * Math.sin(an)).toFixed(1) + '" y1="' + (-r1 * Math.cos(an)).toFixed(1) + '" x2="' + (r2 * Math.sin(an)).toFixed(1) + '" y2="' + (-r2 * Math.cos(an)).toFixed(1) + '" stroke-opacity="' + (k % 6 ? .3 : .85) + '"/>'; }
        const win = "";
        return '<div class="wn-bg"></div><svg class="wn-static" viewBox="-112 -112 224 224" aria-hidden="true">' + tk + '<circle class="wn-orbit" r="110"/><circle class="wn-orbit2" r="98.5"/></svg>' +
          '<div class="wh-disc wn-disc" style="transform:rotate(' + wRot + 'deg)">' + wheelSvg() + '</div>' + win +
          '<div class="wn-hub"><svg viewBox="0 0 100 100" aria-hidden="true"><polygon points="50,4 90,27 90,73 50,96 10,73 10,27"/></svg><b>SPIN</b><span>' + (a.free > 0 ? a.free + " FREE" : a.nextPrice ? compact(a.nextPrice) : "DONE") + '</span></div>' +
          '<div class="wn-ptr"><svg viewBox="0 0 40 50" aria-hidden="true"><path d="M20 48 2 6 20 16 38 6Z" fill="var(--accent)"/><path d="M20 38 10 12 20 18 30 12Z" fill="#fff"/></svg></div>';
      }
      // v5.69: the reel shows only prizes you can really win now, at the real odds (eco.odds), from the same pools as the roll.
      function reelName(t) {
        const owned = st.owned || [];
        if (t === "myt") { const fm = MYTH_ID.filter(function (id) { return owned.indexOf(id) < 0; }); return fm.length ? mythName(wPick(fm)) : "+" + fmt(W_DUPE.myt); }
        if (t === "leg") { const ex = wItemPool(owned, wSpinLeg()), sh = wItemPool(owned, wPool(owned, 599999, Infinity, ["ring", "pg", "deco"])); const c = ex.length && Math.random() < .8 ? ex : sh.length ? sh : ex; return c.length ? wPick(c).name : "+" + fmt(W_DUPE.leg); }
        if (t === "epi") { const c = wItemPool(owned, wPool(owned, 299999, 599999, ["ring", "deco"])); return c.length && Math.random() < .5 ? wPick(c).name : "+150,000"; }
        if (t === "unc") { const c = wItemPool(owned, wPool(owned, 59999, 119999, ["nm", "bd", "tt", "bub"])); if (c.length && Math.random() < .3) return wPick(c).name; return "+" + fmt(wPts(10000, 25000)); }
        if (t === "rar") return "+" + fmt(wPts(40000, 80000));
        return "+" + fmt(wPts(2000, 8000));
      }
      function reelFill(n) { const out = []; for (let i = 0; i < n; i++) { let r = Math.random() * 100, t = "com"; for (let j = 0; j < W_TIERS.length; j++) { r -= W_TIERS[j][2]; if (r < 0) { t = W_TIERS[j][0]; break; } } out.push([t, reelName(t)]); } return out; }
      if (navigator.webdriver) window.__auraSpinProbe = { reelFill: function (n) { return reelFill(n); }, roll: function (owned) { return wRoll({ pL: 0, pM: 0 }, owned || []); }, items: function () { const o = {}; ITEMS.forEach(function (x) { const v = { id: x.id, tier: AuraRarity.fromItem(x).id, spinOnly: !!x.spinOnly }; if (!o[x.name]) o[x.name] = v; (o[x.name].all = o[x.name].all || []).push(v); }); MYTH_ID.forEach(function (id) { o[mythName(id)] = { id: id, tier: "myt" }; }); return o; } };
      function reelCard(c, i) { return '<div class="wr-card t-' + c[0] + '" data-wcard="' + i + '"><i class="wr-orb"></i><span>' + (W_TIERS.filter(function (x) { return x[0] === c[0]; })[0] || ["", ""])[1] + '</span><b>' + esc(c[1]) + '</b></div>'; }
      function reelHTML() {
        if (!wReel) wReel = reelFill(14);
        return '<div class="wr"><div class="wr-strip' + (wReelOn ? " go" : "") + '" style="transform:translateX(' + wReelX + 'px)">' + wReel.map(reelCard).join("") + '</div><i class="wr-mark"></i><i class="wr-cap"></i><i class="wr-cap b"></i></div>';
      }
      function reelGo(done, motion) {
        const strip = document.querySelector(".wr-strip"), box = document.querySelector(".wr"); if (!strip || !box || !wLast) { done(); return; }
        const oh = box.querySelector(".wr-hit"); if (oh) oh.remove();
        const plan = motion || wMotionPlan(), N = 4 + plan.turns * 5; wReel = reelFill(N).concat([[wLast.tier, wLast.item ? wLast.item.name : "+" + fmt(wLast.pts)]]).concat(reelFill(5));
        wReelWinIndex = N;
        strip.classList.remove("go"); strip.style.transform = "translateX(0px)"; strip.innerHTML = wReel.map(reelCard).join("");
        const edge = Math.random() < .6, off = edge ? (Math.random() < .5 ? -1 : 1) * (52 + Math.random() * 18) : (Math.random() * 2 - 1) * 45;
        wReelX = Math.round(box.clientWidth / 2 - (N * 162 + 75 + off)); wReelOn = true;
        const wh = box.closest(".wh"); if (wh) wh.classList.add("spinning");
        let fired = false; const fin = function () { if (fired) return; fired = true; wReelOn = false; done(); };
        wTween(strip, 0, wReelX, 5200, function () { wLand(wLast && wLast.tier); fin(); }, "x", motion, wFeel(box, -162));
      }
      function wheelHTML(spi) {
        if (!wS && !wLoad) wLoadState();
        const a = wAvail(), v = a.v, ownC = (st.owned || []).indexOf(COMET) >= 0, trailOn = cometOn();
        const res = wLast && !wSpin ? '<div class="wh-res t-' + wLast.tier + '"><span class="sp-eyebrow">' + (W_TIERS.filter(function (x) { return x[0] === wLast.tier; })[0] || ["", ""])[1] + '</span><b>' + (wLast.dupe ? "Duplicate → " + fmt(wLast.dupe) + " aura" : wLast.item ? esc(wLast.item.name) : "+" + fmt(wLast.pts) + " aura") + '</b>' + wPaidText() + '<span>' + (wLast.dupe ? "Converted back to Aura. Nothing was lost." : wLast.item ? (MYTH_ID.indexOf(wLast.item.id) >= 0 ? "A mythic cursor is yours." : "Added to your items. Equip it in the shop.") : "Added to your balance.") + '</span></div>' : "";
        const btn = a.free > 0 ? '<button type="button" class="sp-btn pri wh-go" data-spin="free"' + (wSpin ? " disabled" : "") + '>Spin now<span>' + a.free + ' free</span></button>'
          : '<button type="button" class="sp-btn wh-go" data-spin="paid"' + (wSpin || balance() < a.nextPrice ? " disabled" : "") + '>' + (a.unlimited ? "Spin with Aura" : "Spin for " + compact(a.nextPrice)) + '<span>' + compact(a.nextPrice) + ' · no daily cap</span></button>';
        const ten = '<button type="button" class="sp-btn wh-ten" data-spin10' + (wSpin ? " disabled" : "") + '>Spin x10<span>' + (function () { const c = wTenCost(); return c ? compact(c) : "free"; }()) + '</span></button>';
        const why = !a.tasks ? "Log your first task today to unlock a free spin." : a.free > 0 ? "Free spins today: " + a.free + "." : a.toBonus ? "Log " + a.toBonus + " more tasks for a bonus spin." : "All free spins used. Back tomorrow.";
        const view = spinView(), isReel = view === "reel", stage = isReel ? reelHTML() : neonHTML(a); wJust = false;
        return '<div class="wh wn' + (isReel ? " is-reel" : "") + '"><div class="wh-stage">' + stage + '</div>' +
          '<div class="wh-side"><div class="wn-top"><span class="sp-eyebrow">Daily spin</span><div class="wn-mode" role="group" aria-label="Spin style">' + [["wheel", "Wheel"], ["reel", "Reel"]].map(function (m) { return '<button type="button" data-wmode="' + m[0] + '" class="' + (view === m[0] ? "on" : "") + '" aria-pressed="' + (view === m[0]) + '">' + m[1] + '</button>'; }).join("") + '</div></div><h2>Spin for aura and rare looks</h2><p class="wh-why">' + why + '</p><div class="wh-btns">' + btn + ten + '</div>' + res +
          '<div class="wh-stats"><div><span>Tasks today</span><b>' + a.tasks + '</b></div><div><span>Spins earned</span><b>' + a.earned + ' / ' + W_MAXF + '</b></div><div><span>Paid spins</span><b>' + v.paid + '</b></div></div>' +
          '<div class="wh-pity"><div><span>Legendary guaranteed in</span><b>' + Math.max(1, W_PITY_L - v.pL) + ' spins</b></div><span class="sp-track"><i style="width:' + Math.round(v.pL / W_PITY_L * 100) + '%"></i></span>' +
          '<div><span>Mythic guaranteed in</span><b>' + Math.max(1, W_PITY_M - v.pM) + ' spins</b></div><span class="sp-track myt"><i style="width:' + Math.round(v.pM / W_PITY_M * 100) + '%"></i></span></div>' +
          '<div class="wh-myths"><span class="sp-eyebrow">Mythic cursors</span>' + MYTHS.map(function (m) { const own = owns(m[0]), on = own && cometOn() && curActive() === m[0]; return '<div class="wm-row"><span class="wm-pv k-' + m[0] + '"></span><div><b>' + m[1] + '</b><span>' + m[2] + '</span></div><span class="wh-cact">' + (own ? '<button type="button" class="sp-btn' + (on ? " pri" : "") + '" data-cur="' + (on ? "" : m[0]) + '">' + (on ? "On" : "Use") + '</button>' : '<button type="button" class="sp-btn" data-comet-try="' + m[0] + '">Try 15 s</button><span class="sp-tier wh-unb">Unbuyable</span>') + '</span></div>'; }).join("") + (function () { const S = window.__stormcaller, need = S ? S.need() : 25, have = S ? Math.min(need, S.wins()) : 0, own = ownCur("x_storm"), on = own && cometOn() && curActive() === "x_storm"; return '<div class="wm-row wm-earned"><span class="wm-pv k-x_storm"></span><div><b>Stormcaller Hammer</b><span>' + (own ? "Click: lightning strikes where you click." : "Earn it: win " + need + " Storm Titan raids · " + have + " / " + need) + '</span>' + (own ? "" : '<i class="wm-prog"><em style="width:' + Math.round(100 * have / need) + '%"></em></i>') + '</div><span class="wh-cact">' + (own ? '<button type="button" class="sp-btn' + (on ? " pri" : "") + '" data-cur="' + (on ? "" : "x_storm") + '">' + (on ? "On" : "Use") + '</button>' : '<button type="button" class="sp-btn" data-comet-try="x_storm">Try 15 s</button><span class="sp-tier wh-unb">Earned only</span>') + '</span></div>'; })() + '</div>' +
          '</div></div>' +
          '<div class="wh-rates"><h3>Drop rates</h3><div class="wh-rgrid">' + W_TIERS.map(function (t) { return '<div class="t-' + t[0] + '"><i></i><b>' + t[1] + '</b><span>' + t[2] + '%</span><em>' + ({ com: "2K to 8K aura", unc: "10K to 25K aura or an Uncommon shop look", rar: "40K to 80K aura", epi: "150K aura or a shop Epic", leg: "80% spin-exclusive Legendary, 20% shop item", myt: "A Mythic cursor you don't own" })[t[0]] + '</em></div>'; }).join("") + '</div>' +
          '<p class="sp-foot-note">Items you already own can return as a visible duplicate payout. Free spins: 1 after your first task, +1 for every ' + W_PER + ' tasks (max ' + W_MAXF + ' a day). Paid spins: first ' + W_PAID.map(compact).join(', ') + ', then ' + compact(W_PAID_MORE) + ' each with no daily cap.</p>' +
          (v.hist.length ? '<div class="wh-hist"><h3>Your last spins</h3>' + v.hist.slice(0, 6).map(function (h) { return '<div class="t-' + h.t + '"><i></i><span>' + esc(h.x) + '</span><em>' + new Date(h.at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) + '</em></div>'; }).join("") + '</div>' : "") + '</div>';
      }
