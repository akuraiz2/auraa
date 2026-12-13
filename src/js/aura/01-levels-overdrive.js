    // =====================================================================
    // AURA  (daily levels, big celebration moment, lifetime total in users/{email}, admin page)
    // =====================================================================
    (function () {
      const K = "sc3tf.aura.v1", CK = "sc3tf.aura.cfg";
      const DT = [
        { id: "t1", at: 40, aura: 100000, name: "Aura Rising", color: "#3da5ff", intensity: 2, secs: 5, shake: false, flash: false, bolts: false, style: "flame", emblem: "flame", rays: false, msg: "You are warming up." },
        { id: "t2", at: 80, aura: 500000, name: "Aura Surge", color: "#9b5cff", intensity: 4, secs: 7, shake: true, flash: true, bolts: false, style: "storm", emblem: "bolt", rays: true, msg: "Nothing can stop you now." },
        { id: "t3", at: 100, aura: 1000000, name: "MAX AURA", color: "#ffb020", intensity: 5, secs: 9, shake: true, flash: true, bolts: true, style: "gold", emblem: "crown", rays: true, msg: "Legend status. Take a bow." }
      ];
      const DEF = { enabled: true, tiers: DT };
      const LV_MAX = 8;
      const LV_FX = [["flame", "Flames"], ["storm", "Storm"], ["gold", "Gold rain"], ["galaxy", "Galaxy"], ["petal", "Petals"]];
      const LV_EM = { flame: '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.07-2.14-.22-4.05 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.15.43-2.29 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>', bolt: '<path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/>', star: '<path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z"/>', crown: '<path d="m2 5 4 11h12l4-11-6 6-4-7-4 7z"/><path d="M6 20h12"/>', gem: '<path d="M6 3h12l4 6-10 13L2 9z"/><path d="M11 3 8 9l4 13 4-13-3-6"/><path d="M2 9h20"/>', rocket: '<path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/><path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/><path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0"/><path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5"/>', trophy: '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2z"/>' };
      const LV_EMN = [["flame", "Flame"], ["bolt", "Bolt"], ["star", "Star"], ["crown", "Crown"], ["gem", "Gem"], ["rocket", "Rocket"], ["trophy", "Trophy"]];
      const TC = ["#8fc7ff", "#a78bfa", "#f5b942"];
      const HEX = /^#[0-9a-fA-F]{6}$/;
      function norm(c) {
        const out = { enabled: !(c && c.enabled === false), tiers: [] };
        const src = c && Array.isArray(c.tiers) && c.tiers.length >= 1 ? c.tiers.slice(0, LV_MAX) : DT;
        src.forEach(function (t, i) {
          const d = DT[Math.min(i, DT.length - 1)];
          out.tiers.push({ id: "t" + (i + 1), at: Math.max(1, Math.min(500, Math.round(Number(t.at)) || d.at)), aura: Math.max(1, Math.min(5e6, Math.round(Number(t.aura)) || d.aura)), name: String(t.name || d.name).slice(0, 24),
            color: t.color === "theme" || HEX.test(t.color || "") ? t.color : d.color, intensity: Math.max(1, Math.min(5, Math.round(Number(t.intensity)) || d.intensity)), secs: Math.max(3, Math.min(12, Math.round(Number(t.secs)) || d.secs)),
            shake: t.shake == null ? d.shake : !!t.shake, flash: t.flash == null ? d.flash : !!t.flash, bolts: t.bolts == null ? d.bolts : !!t.bolts,
            style: LV_FX.some(function (x) { return x[0] === t.style; }) ? t.style : d.style, emblem: LV_EM[t.emblem] ? t.emblem : d.emblem, rays: t.rays == null ? d.rays : !!t.rays, msg: String(t.msg == null ? d.msg : t.msg).slice(0, 60) });
        });
        out.tiers.sort(function (a, b) { return a.at - b.at; }).forEach(function (t, i) { t.id = "t" + (i + 1); });
        return out;
      }
      let cfg = norm(Store.get(CK, null));
      window.AuraTiers = function () { return cfg.tiers; };
      let st = Store.get(K, null) || {}; st.total = Number(st.total) || 0; st.claims = st.claims || {}; st.spent = Number(st.spent) || 0; st.owned = Array.isArray(st.owned) ? st.owned : []; st.ring = st.ring || "hanko"; st.eq = st.eq && typeof st.eq === "object" ? st.eq : {};
      const saveSt = function () { try { Store.set(K, st); } catch (e) { } };
      const meE = function () { return state.user && state.user.email ? state.user.email.toLowerCase() : ""; };
      const fmt = function (n) { return Number(n || 0).toLocaleString("en-US"); };
      const compact = function (n) { n = Number(n || 0); if (n >= 1e9) return (n / 1e9).toFixed(1).replace(/\.0$/, "") + "B"; if (n >= 1e6) return (n / 1e6).toFixed(1).replace(/\.0$/, "") + "M"; if (n >= 1e3) return (n / 1e3).toFixed(n >= 1e5 ? 0 : 1).replace(/\.0$/, "") + "K"; return String(n); };
      const calm = function () { const p = document.documentElement.getAttribute("data-perf"); return p === "off" || p === "reduced" || (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches); };
      let prevCount = null, shown = false;

      function pushRemote(t, date) {
        const m = meE(); if (!m || typeof db === "undefined") return;
        const ref = db.collection("users").doc(m);
        db.runTransaction(function (tx) {
          return tx.get(ref).then(function (snap) {
            const d = snap.exists ? snap.data() : {}, cl = Object.assign({}, d.auraClaims || {}), arr = (cl[date] || []).slice();
            if (arr.indexOf(t.id) >= 0) return { ok: false, total: Number(d.aura) || 0 };
            arr.push(t.id); cl[date] = arr;
            Object.keys(cl).sort().slice(0, -14).forEach(function (k) { delete cl[k]; });
            const total = (Number(d.aura) || 0) + t.aura;
            if (snap.exists) tx.update(ref, { aura: total, auraClaims: cl, auraAt: Date.now() }); else tx.set(ref, { email: m, aura: total, auraClaims: cl, auraAt: Date.now() }, { merge: true });
            return { ok: true, total: total };
          });
        }).then(function (r) { if (r && r.total) { st.total = Math.max(r.total, 0); if (!r.ok) { /* already claimed on another PC */ } saveSt(); paintLife(); } }).catch(function (e) { console.warn("aura sync", e); });
      }
      function check(count, today) {
        if (!cfg.enabled || !state.user) { prevCount = count; return; }
        const done = st.claims[today] || [];
        const crossed = cfg.tiers.filter(function (t) { return count >= t.at && done.indexOf(t.id) < 0; });
        const prev = prevCount; prevCount = count;
        if (!crossed.length) return;
        crossed.forEach(function (t) { done.push(t.id); st.total += t.aura; pushRemote(t, today); });
        st.claims[today] = done; Object.keys(st.claims).sort().slice(0, -14).forEach(function (k) { delete st.claims[k]; }); saveSt(); paintLife();
        if (prev != null && count > prev) { const top = crossed[crossed.length - 1]; show(cfg.tiers.indexOf(top), top, true); if (window.AuraTeam) { try { AuraTeam.moment("level", { key: top.id, text: "reached " + top.name + "." }); } catch (e) { } } }
      }
      const mix = function (hex, w) { const n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255, f = function (c) { return Math.round(c + (255 - c) * w); }; return "rgb(" + f(r) + "," + f(g) + "," + f(b) + ")"; };
      const rgbOf = function (hex) { const n = parseInt(hex.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
      function themeHex() { const v = (getComputedStyle(document.documentElement).getPropertyValue("--accent") || "").trim(); if (HEX.test(v)) return v; const m = v.match(/\d+/g); if (m && m.length >= 3) return "#" + [0, 1, 2].map(function (i) { return ("0" + Number(m[i]).toString(16)).slice(-2); }).join(""); return "#ff7a1a"; }
      function makeSprite(hex) {
        const c = document.createElement("canvas"); c.width = c.height = 128; const x = c.getContext("2d"), [r, g, b] = rgbOf(hex), g2 = x.createRadialGradient(64, 64, 0, 64, 64, 64);
        g2.addColorStop(0, "rgba(255,255,255,.95)"); g2.addColorStop(.18, mix(hex, .72).replace("rgb", "rgba").replace(")", ",.85)")); g2.addColorStop(.5, "rgba(" + r + "," + g + "," + b + ",.5)"); g2.addColorStop(1, "rgba(" + (r >> 2) + "," + (g >> 2) + "," + (b >> 2) + ",0)");
        x.fillStyle = g2; x.fillRect(0, 0, 128, 128); return c;
      }
      function altSprite(kind, hex) {
        const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d");
        if (kind === "coin") { const g = x.createRadialGradient(24, 22, 2, 32, 32, 30); g.addColorStop(0, "#fff6cf"); g.addColorStop(.35, "#ffd35a"); g.addColorStop(.8, "#c98a12"); g.addColorStop(1, "#7a4f06"); x.fillStyle = g; x.beginPath(); x.arc(32, 32, 28, 0, 6.283); x.fill(); x.strokeStyle = "rgba(255,240,190,.9)"; x.lineWidth = 3; x.beginPath(); x.arc(32, 32, 20, 0, 6.283); x.stroke(); x.fillStyle = "rgba(120,80,6,.55)"; x.font = "bold 26px Outfit, sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText("A", 32, 34); }
        else if (kind === "petal") { const g = x.createLinearGradient(8, 8, 56, 56); g.addColorStop(0, mix(hex, .82)); g.addColorStop(1, hex); x.fillStyle = g; x.beginPath(); x.moveTo(32, 4); x.bezierCurveTo(60, 18, 52, 52, 32, 60); x.bezierCurveTo(12, 52, 4, 18, 32, 4); x.fill(); x.strokeStyle = "rgba(255,255,255,.45)"; x.lineWidth = 1.5; x.beginPath(); x.moveTo(32, 10); x.lineTo(32, 54); x.stroke(); }
        else { const g = x.createRadialGradient(32, 32, 0, 32, 32, 30); g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(.15, mix(hex, .6)); g.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = g; x.fillRect(0, 0, 64, 64); x.fillStyle = "#fff"; x.beginPath(); x.moveTo(32, 2); x.lineTo(35, 29); x.lineTo(62, 32); x.lineTo(35, 35); x.lineTo(32, 62); x.lineTo(29, 35); x.lineTo(2, 32); x.lineTo(29, 29); x.closePath(); x.fill(); }
        return c;
      }
      function flames(cv, o) {
        const ctx = cv.getContext("2d"), dpr = Math.min(window.devicePixelRatio || 1, 1.5); let W = innerWidth, H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.scale(dpr, dpr);
        const spr = makeSprite(o.hex), I = o.intensity, P = [], B = [], RN = []; const born = performance.now(); let last = born, raf = 0, acc = 0, accA = 0, accS = 0, accR = 0, accO = 0, boltT = 0.4, alive = true, emitting = true;
        const MD = o.mode || "flame", fall = MD === "gold" || MD === "petal", orbit = MD === "galaxy", spr2 = MD === "gold" ? altSprite("coin", o.hex) : MD === "petal" ? altSprite("petal", o.hex) : orbit ? altSprite("star", o.hex) : null;
        const cap = 90 + I * 38;
        function add(x, y, vx, vy, size, life, ember, k) { if (P.length < cap * (ember || k ? 1.6 : 1)) P.push({ x: x, y: y, vx: vx, vy: vy, s: size, l: life, a: 0, sd: Math.random() * 6, e: ember, k: k || 0 }); }
        function bolt() { const ax = Math.random() * W, pts = [[ax, 0]]; let x = ax, y = 0; const ty = H * (0.35 + Math.random() * 0.25), tx = W / 2 + (Math.random() - .5) * 380; while (y < ty) { y += 30 + Math.random() * 50; x += (tx - x) * 0.18 + (Math.random() - .5) * 90; pts.push([x, y]); } B.push({ p: pts, t: 0.16 }); }
        function frame(now) {
          if (!alive) return; const dt = Math.min(0.05, (now - last) / 1000); last = now;
          if (document.hidden) { raf = requestAnimationFrame(frame); return; }
          ctx.clearRect(0, 0, W, H); ctx.globalCompositeOperation = "lighter";
          const ramp = Math.min(1, (now - born) / 1000), rk = ramp * ramp * (3 - 2 * ramp);
          if (emitting) {
            if (fall) { acc += dt * rk * (9 + I * 8); while (acc > 1) { acc--; add(Math.random() * W, -30, (Math.random() - .5) * 70, 110 + Math.random() * 170, (MD === "gold" ? 16 : 18) + Math.random() * (10 + I * 3), 3 + Math.random() * 1.5, false, 1); } accS += dt * rk * (8 + I * 6); while (accS > 1) { accS--; add(Math.random() * W, H + 20, (Math.random() - .5) * 30, -(160 + Math.random() * 200), 50 + Math.random() * 70, 1.1 + Math.random()); } }
            else { acc += dt * rk * ((orbit ? 8 : 22) + I * (orbit ? 8 : 20)); while (acc > 1) { acc--; add(Math.random() * W, H + 20, (Math.random() - .5) * 40, -(240 + Math.random() * 260) * (0.75 + I * 0.16), (80 + Math.random() * 110) * (0.7 + I * 0.13), 1.1 + Math.random() * 1.1); } }
            if (MD === "storm") { accR += dt * rk * (70 + I * 40); while (accR > 1) { accR--; if (RN.length < 160) RN.push({ x: Math.random() * W * 1.3, y: -30 - Math.random() * 60, v: 900 + Math.random() * 500, l: 18 + Math.random() * 26 }); } }
            if (orbit) { const av0 = document.querySelector("#aura-fx .od-av"); if (av0) { const r0 = av0.getBoundingClientRect(); accO += dt * rk * (26 + I * 14); while (accO > 1) { accO--; if (P.length < cap * 1.6) P.push({ o: 1, cx: r0.left + r0.width / 2, cy: r0.top + r0.height / 2, ang: Math.random() * 6.283, rad: 120 + Math.random() * (220 + I * 40), w: (0.9 + Math.random() * 1.4) * (Math.random() < .5 ? 1 : -1), s: 10 + Math.random() * 16, l: 2 + Math.random() * 1.6, a: 0, sd: Math.random() * 6, k: 1, x: 0, y: 0 }); } } }
            if (I >= 5) { accS += dt * rk * 40; while (accS > 1) { accS--; const sd = Math.random() < .5 ? -10 : W + 10; add(sd, H * (0.35 + Math.random() * 0.65), (sd < 0 ? 1 : -1) * Math.random() * 50, -(160 + Math.random() * 240), 70 + Math.random() * 80, 0.9 + Math.random()); } }
            const av = document.querySelector("#aura-fx .od-av");
            if (av) { const r = av.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, rad = r.width * 0.55; accA += dt * rk * (18 + I * 16); while (accA > 1) { accA--; const a = Math.random() * Math.PI * 2; add(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad * 0.9, Math.cos(a) * 30, -(120 + Math.random() * 190) * (0.8 + I * 0.1), 34 + Math.random() * 46, 0.7 + Math.random() * 0.7); } }
            if (I >= 3 && Math.random() < dt * (6 + I * 4)) add(Math.random() * W, H, (Math.random() - .5) * 120, -(380 + Math.random() * 380), 6 + Math.random() * 7, 1.2 + Math.random() * 1.2, true);
          }
          for (let i = P.length - 1; i >= 0; i--) {
            const p = P[i]; p.a += dt; if (p.a >= p.l) { P.splice(i, 1); continue; }
            const k = p.a / p.l;
            if (p.o) { p.ang += p.w * dt * (1.6 - k); p.rad *= 1 - 0.22 * dt; p.x = p.cx + Math.cos(p.ang) * p.rad; p.y = p.cy + Math.sin(p.ang) * p.rad * 0.5; }
            else { p.x += (p.vx + Math.sin(p.a * 7 + p.sd) * 34) * dt; p.y += p.vy * dt; }
            if (p.k) continue;
            const al = Math.pow(1 - k, 1.25) * (p.e ? 1 : 0.9), sz = p.s * (p.e ? 1 : (1 - k * 0.55));
            ctx.globalAlpha = Math.min(1, al); ctx.drawImage(spr, p.x - sz / 2, p.y - sz / 2, sz, sz);
          }
          if (spr2) { ctx.globalCompositeOperation = orbit ? "lighter" : "source-over"; for (let i = 0; i < P.length; i++) { const p = P[i]; if (!p.k) continue; const k = p.a / p.l, al = k < 0.75 ? Math.min(1, p.a * 4) : (1 - k) / 0.25, sz = p.s; ctx.globalAlpha = Math.max(0, al); ctx.save(); ctx.translate(p.x, p.y); if (MD === "gold") ctx.scale(Math.max(0.14, Math.abs(Math.cos(p.a * 5 + p.sd))), 1); else ctx.rotate(p.a * (orbit ? 3 : 2.2) + p.sd); ctx.drawImage(spr2, -sz / 2, -sz / 2, sz, sz); ctx.restore(); } ctx.globalCompositeOperation = "lighter"; }
          if (RN.length) { ctx.strokeStyle = mix(o.hex, .75); ctx.lineWidth = 1.3; ctx.globalAlpha = 0.55; ctx.beginPath(); for (let i = RN.length - 1; i >= 0; i--) { const r = RN[i]; r.y += r.v * dt; r.x -= r.v * 0.22 * dt; if (r.y > H + 40) { RN.splice(i, 1); continue; } ctx.moveTo(r.x, r.y); ctx.lineTo(r.x + r.l * 0.22, r.y - r.l); } ctx.stroke(); }
          if ((o.bolts || MD === "storm") && emitting) { boltT -= dt; if (boltT <= 0) { boltT = 0.35 + Math.random() * 0.7; bolt(); bolt(); } }
          for (let i = B.length - 1; i >= 0; i--) { const b = B[i]; b.t -= dt; if (b.t <= 0) { B.splice(i, 1); continue; } ctx.globalAlpha = Math.min(1, b.t * 9); ctx.strokeStyle = mix(o.hex, .85); ctx.shadowColor = o.hex; ctx.shadowBlur = 18; ctx.lineWidth = 2.5; ctx.beginPath(); b.p.forEach(function (q, j) { if (j) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); }); ctx.stroke(); ctx.shadowBlur = 0; }
          ctx.globalAlpha = 1; raf = requestAnimationFrame(frame);
        }
        function burst() {
          const av = document.querySelector("#aura-fx .od-av"); if (!av) return; const r = av.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, N = 40 + I * 22;
          for (let i = 0; i < N; i++) { const a = Math.random() * Math.PI * 2, sp = 260 + Math.random() * 620; P.push({ x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 80, s: 16 + Math.random() * 38, l: 0.7 + Math.random() * 0.8, a: 0, sd: Math.random() * 6, e: i % 3 === 0 }); }
          for (let k = 0; k < 3; k++) bolt();
        }
        raf = requestAnimationFrame(frame);
        return { burst: burst, stopEmit: function () { emitting = false; }, stop: function () { alive = false; cancelAnimationFrame(raf); } };
      }
      // v5.40 "Overdrive" level-up moment. Same admin options: colour, intensity, seconds, shake, flash, lightning, rays, effect style, emblem, message.
      function show(idx, t, real, list) {
        const old = document.getElementById("aura-fx"); if (old) old.remove();
        const L = list || cfg.tiers, N = L.length, n = idx + 1, top = n >= N, nx = top ? null : L[idx + 1], u = state.user || {}, el = document.createElement("div"), I = t.intensity || 3, hex = t.color === "theme" ? themeHex() : (HEX.test(t.color || "") ? t.color : "#ff7a1a");
        const still = calm();
        el.id = "aura-fx"; el.className = "od i" + I + " st-" + (t.style || "flame") + (top ? " top" : "") + (still ? " still" : ""); el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "Aura awarded");
        el.style.setProperty("--c1", hex); el.style.setProperty("--c2", mix(hex, .55)); el.style.setProperty("--secs", (t.secs || 5) + "s");
        const face = u.picture ? '<img src="' + esc(u.picture) + '" referrerpolicy="no-referrer" alt="" />' : '<span>' + esc(String(u.name || u.email || "A").trim().charAt(0).toUpperCase()) + '</span>';
        const who = esc(String(u.name || (u.email || "").split("@")[0] || "You").split(" ")[0]);
        const now = new Date(), hm = ("0" + now.getHours()).slice(-2) + ":" + ("0" + now.getMinutes()).slice(-2);
        const name = esc(t.name || "");
        const fill = top ? 20 : Math.max(1, Math.min(19, Math.round(t.at / nx.at * 20)));
        let segs = ""; for (let k = 0; k < 20; k++) segs += '<i class="' + (k < fill ? "on" : "") + '" style="--k:' + k + '"></i>';
        const nxt = top ? '<div class="od-next"><div class="od-nl"><span>TOP LEVEL TODAY</span><span class="cy">ALL CLEAR</span></div><div class="od-segs">' + segs + '</div></div>'
          : '<div class="od-next"><div class="od-nl"><span>NEXT: ' + esc(nx.name).toUpperCase() + '</span><span class="cy">' + Math.max(0, nx.at - t.at) + ' TASKS TO GO</span></div><div class="od-segs">' + segs + '</div></div>';
        el.innerHTML = '<div class="od-grid"></div>' + (still ? "" : '<canvas class="afx-fire"></canvas>') + (!still && t.rays ? '<div class="afx-rays"></div>' : "") + (!still && t.flash ? '<div class="od-flash"></div>' : "") +
          '<div class="od-wrap' + (!still && t.shake ? " shk" : "") + '">' +
          '<div class="od-top"><svg viewBox="0 0 24 24" aria-hidden="true">' + (LV_EM[t.emblem] || LV_EM.flame) + '</svg><b>' + (top ? "MAX LEVEL" : "LEVEL " + n + " / " + N) + ' UNLOCKED</b><i></i><span>' + t.at + ' TASKS · ' + hm + '</span></div>' +
          '<div class="od-mid"><i class="od-band"></i><i class="od-hair"></i><i class="od-cyan"></i><div class="od-title"><span>' + name + '</span><span class="od-stroke" aria-hidden="true">' + name + '</span></div></div>' +
          '<div class="od-bot"><div class="od-left"><div class="od-num"><b>+0</b><em>AURA</em></div>' + (t.msg ? '<div class="od-msg">' + esc(t.msg) + '</div>' : "") + nxt + '</div>' +
          '<div class="od-me"><svg viewBox="0 0 200 200" aria-hidden="true"><polygon points="100,6 182,53 182,147 100,194 18,147 18,53"/><polygon class="in" points="100,22 168,61 168,139 100,178 32,139 32,61"/></svg><div class="od-av">' + face + '</div><b>' + who.toUpperCase() + '</b></div></div>' +
          '<div class="od-foot"><span>Lifetime ' + fmt(st.total) + '</span><span>' + (real ? "Click anywhere to continue" : "Preview · nothing was awarded") + '</span></div></div>';
        document.body.appendChild(el);
        const fx = still ? null : flames(el.querySelector(".afx-fire"), { hex: hex, intensity: I, bolts: !!t.bolts, mode: t.style || "flame" });
        const b = el.querySelector(".od-num b"), to = t.aura, dur = still ? 0 : 1100 + I * 120, t0 = performance.now() + 1000, numEl = el.querySelector(".od-num"), wrap = el.querySelector(".od-wrap");
        const land = function () { numEl.classList.add("hit"); el.classList.add("landed"); if (fx && t.shake) { fx.burst(); wrap.classList.add("slam"); if (t.flash) { const f = document.createElement("div"); f.className = "od-flash late"; el.appendChild(f); } } };
        if (!dur) { b.textContent = "+" + fmt(to); land(); } else (function tick(now) { if (!el.isConnected) return; const p = Math.max(0, Math.min(1, (now - t0) / dur)), e = 1 - Math.pow(1 - p, 5); b.textContent = "+" + fmt(Math.round(to * e)); if (p < 1) requestAnimationFrame(tick); else land(); })(performance.now());
        const secs = (t.secs || 5) * 1000 + 800;
        const close = function () { if (!el.isConnected) return; if (fx) fx.stopEmit(); el.classList.add("out"); setTimeout(function () { if (fx) fx.stop(); el.remove(); }, 420); document.removeEventListener("keydown", key); };
        const key = function (e) { if (e.key === "Escape" || e.key === "Enter") close(); };
        el.addEventListener("click", close); document.addEventListener("keydown", key);
        setTimeout(function () { if (fx && el.isConnected) fx.stopEmit(); }, Math.max(1000, secs - 700)); setTimeout(close, secs);
      }
      // lifetime line in the profile menu
      function paintLife() {
        const pop = document.getElementById("profile-popover"); if (!pop) return;
        let l = document.getElementById("aura-life");
        if (!l) { l = document.createElement("div"); l.id = "aura-life"; l.style.cssText = "display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;border-radius:12px;border:1px solid var(--glass-line-soft);background:color-mix(in srgb,var(--accent) 8%,transparent);font-size:12.5px"; pop.insertBefore(l, pop.firstChild); }
        l.innerHTML = '<span style="color:var(--text-2)">Lifetime aura</span><b style="font-variant-numeric:tabular-nums">' + fmt(st.total) + '</b>';
        let ib = document.getElementById("aura-inv-btn");
        if (!ib) { ib = document.createElement("button"); ib.id = "aura-inv-btn"; ib.type = "button"; ib.className = "aura-inv-btn"; l.insertAdjacentElement("afterend", ib); }
        ib.innerHTML = '<span>Aura Inventory</span><b>' + fmt(Math.max(0, st.total - (st.spent || 0))) + ' available</b>';
      }
