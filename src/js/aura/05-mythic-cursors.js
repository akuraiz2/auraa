      // ---- Comet Trail: one canvas, draws only while the mouse moved in the last 600 ms ----
      // v5.40 mythic cursors: Comet Trail, Neon Glitch, Void Rift. One canvas, runs only while the mouse moves or an effect plays.
      const MYTHS = [["x_comet", "Comet Trail", "Gold comet, teal tail. Click: Supernova."], ["x_glitch", "Neon Glitch", "RGB ghost arrows. Click: data burst."], ["x_void", "Void Rift", "Dark matter drifts in. Click: collapse."]];
      const MYTH_ID = MYTHS.map(function (m) { return m[0]; });
      const mythName = function (id) { const m = MYTHS.filter(function (x) { return x[0] === id; })[0]; return m ? m[1] : "Mythic cursor"; };
      function cometOn() { try { return localStorage.getItem("aura.comet") !== "0"; } catch (e) { return true; } }
      function curPick() { try { return localStorage.getItem("aura.cur") || ""; } catch (e) { return ""; } }
      function curOwned() { return MYTH_ID.filter(function (id) { return owns(id); }); }
      function curActive() { const o = curOwned(), p = curPick(); return o.indexOf(p) >= 0 ? p : (o[0] || ""); }
      const Comet = (function () {
        let cv = null, cx = null, pts = [], parts = [], fx = [], last = 0, raf = 0, on = false, dpr = 1, kind = "x_comet";
        function allowed() { const pf = document.documentElement.getAttribute("data-perf"); return on && pf !== "off" && pf !== "reduced" && !(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches); }
        function size() { if (!cv) return; dpr = Math.min(1.5, window.devicePixelRatio || 1); cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0); }
        function mk() { cv = document.createElement("canvas"); cv.className = "comet-cv"; cv.setAttribute("aria-hidden", "true"); document.body.appendChild(cv); cx = cv.getContext("2d"); size(); }
        function kick() { if (!raf) raf = requestAnimationFrame(frame); }
        // v5.73 next-level mythic cursors. One canvas, pooled glow sprites drawn once, at most 60 particles, runs only while something moves.
        const SPR = {};
        function spr(rgb, r, core) {
          const k = rgb + r + (core || ""); if (SPR[k]) return SPR[k];
          const c = document.createElement("canvas"), d = Math.ceil(r * 2); c.width = c.height = d; const g = c.getContext("2d"), gr = g.createRadialGradient(r, r, 0, r, r, r);
          gr.addColorStop(0, core || "rgba(" + rgb + ",1)"); gr.addColorStop(.25, "rgba(" + rgb + ",.55)"); gr.addColorStop(1, "rgba(" + rgb + ",0)"); g.fillStyle = gr; g.fillRect(0, 0, d, d); SPR[k] = c; return c;
        }
        function glow(rgb, x, y, r, a, core) { const c = spr(rgb, r, core); cx.globalAlpha = a; cx.drawImage(c, x - r, y - r); cx.globalAlpha = 1; }
        const MAXP = 60;
        function add(p) { if (parts.length < MAXP) parts.push(p); }
        function move(e) {
          if (!allowed()) return; if (!cv) mk();
          const now = performance.now(), x = e.clientX, y = e.clientY, pv = pts[pts.length - 1], sp = pv ? Math.hypot(x - pv.x, y - pv.y) : 0;
          pts.push({ x: x, y: y, t: now }); if (pts.length > (kind === "x_comet" ? 16 : 22)) pts.shift();
          if (kind === "x_comet") { if (sp > 4 && Math.random() < .26) add({ k: "star", x: x + (Math.random() - .5) * 14, y: y + (Math.random() - .5) * 14, l: 1, d: .028, s: 1.2 + Math.random() * 1.4, r: Math.random() * 6.28 }); if (Math.random() < .35) add({ k: "dust", x: x + (Math.random() - .5) * 6, y: y + (Math.random() - .5) * 6, vx: (Math.random() - .5) * .4, vy: (Math.random() - .5) * .4 + .1, l: 1, d: .022 + Math.random() * .012, s: .8 + Math.random() * .9, r: Math.random() * 6.28 }); }
          else if (kind === "x_glitch") { if (Math.random() < .5) add({ k: "px", x: x + (Math.random() - .5) * 26, y: y + (Math.random() - .5) * 26, l: 1, d: .035, w: 3 + Math.floor(Math.random() * 3) * 3, c: Math.floor(Math.random() * 3) }); }
          else { if (Math.random() < .7) { const a = Math.random() * 6.283, r = 26 + Math.random() * 30; add({ k: "orb", a: a, r: r, cx: x, cy: y, l: 1, d: .02, s: .9 + Math.random() * 1.4, w: .09 + Math.random() * .06 }); } }
          last = now; kick();
        }
        function click(e) {
          if (e.button || !allowed()) return; if (!cv) mk();
          const x = e.clientX, y = e.clientY; fx.push({ x: x, y: y, t: performance.now(), k: kind, rot: Math.random() * 6.283 });
          if (kind === "x_comet") for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + Math.random() * .25, v = 1.8 + Math.random() * 2.2; add({ k: "streak", x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 1, d: .03, c: i % 3 }); }
          else if (kind === "x_glitch") { }   // v5.75 Orbit dots are drawn in effects(), no extra particles
          else for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283, r = 110 + Math.random() * 50; add({ k: "orb", a: a, r: r, cx: x, cy: y, l: 1, d: .028, s: 1.2 + Math.random() * 1.6, w: .16, fast: 1 }); }
          last = performance.now(); kick();
        }
        const ARROW = [[0, 0], [0, 17], [4.5, 13], [8, 20.5], [10.5, 19.4], [7, 12], [12.5, 12]];
        function arrow(x, y, dx, col, a) { cx.strokeStyle = "rgba(" + col + "," + a.toFixed(2) + ")"; cx.lineWidth = 1.5; cx.beginPath(); ARROW.forEach(function (p, i) { const px = x + dx + p[0], py = y + p[1]; if (i) cx.lineTo(px, py); else cx.moveTo(px, py); }); cx.closePath(); cx.stroke(); }
        function trail(now) {
          const n = pts.length; if (!n) return; const h = pts[n - 1];
          if (kind === "x_glitch") {
            for (let i = 0; i < n - 1; i += 3) { const p = pts[i], k = (i + 1) / n, jit = (Math.random() < .25 ? (Math.random() - .5) * 14 : 0); arrow(p.x + jit, p.y, -3, "255,42,109", k * .7); arrow(p.x + jit, p.y, 3, "45,226,230", k * .7); }   // v5.80: original v5.73 ghost trail restored
            if (Math.random() < .3) { cx.fillStyle = "rgba(45,226,230,.55)"; cx.fillRect(h.x - 40, h.y + (Math.random() - .5) * 30, 80, 2); }
            cx.globalCompositeOperation = "lighter"; glow("45,226,230", h.x, h.y, 16, .5); cx.globalCompositeOperation = "source-over";
            arrow(h.x, h.y, -2, "255,42,109", .95); arrow(h.x, h.y, 2, "45,226,230", .95);
          } else if (kind === "x_void") {
            for (let i = 1; i < n; i++) { const p = pts[i], k = i / n; cx.fillStyle = "rgba(10,2,24," + (k * .8).toFixed(2) + ")"; cx.beginPath(); cx.arc(p.x, p.y, 2 + k * 8, 0, 6.283); cx.fill(); }
            cx.globalCompositeOperation = "lighter"; glow("155,92,255", h.x, h.y, 30, .75); cx.globalCompositeOperation = "source-over";
            cx.save(); cx.translate(h.x, h.y); cx.rotate(now / 380); cx.strokeStyle = "rgba(196,160,255,.8)"; cx.lineWidth = 1.4; cx.beginPath(); cx.ellipse(0, 0, 17, 6, 0, 0, 6.283); cx.stroke(); cx.rotate(1.2); cx.strokeStyle = "rgba(255,122,217,.45)"; cx.beginPath(); cx.ellipse(0, 0, 21, 5, 0, 0, 6.283); cx.stroke(); cx.restore();
            cx.fillStyle = "#000"; cx.beginPath(); cx.arc(h.x, h.y, 7, 0, 6.283); cx.fill(); cx.strokeStyle = "rgba(220,190,255,.9)"; cx.lineWidth = 1.2; cx.stroke();
          } else {
            // v5.76 Comet "v1 enhanced": the same slim, fast line, drawn as one smooth curve with a soft glow just behind the head,
            // a tiny rotating star at the tip and a few twinkling dust specks. Still thin (max 5 px), no big halo.
            cx.lineCap = "round"; cx.lineJoin = "round";
            // smooth colour blend along the tail: teal -> violet -> gold (no hard steps)
            const C3 = [[45, 212, 191], [139, 92, 246], [245, 185, 66]], cmix = function (k) { const t = k < .55 ? k / .55 : (k - .55) / .45, A = C3[k < .55 ? 0 : 1], B = C3[k < .55 ? 1 : 2], m = function (j) { return Math.round(A[j] + (B[j] - A[j]) * t); }; return "rgba(" + m(0) + "," + m(1) + "," + m(2) + "," + Math.min(1, .35 + k * .9).toFixed(2) + ")"; };
            const seg = function (i) { const a = pts[i - 1], b = pts[i]; return [(a.x + b.x) / 2, (a.y + b.y) / 2]; };
            for (let i = 2; i < n; i++) {
              const k = i / n, p0 = seg(i - 1), p1 = seg(i), c = pts[i - 1];
              cx.strokeStyle = cmix(k);
              cx.lineWidth = .8 + k * 4.2; cx.beginPath(); cx.moveTo(p0[0], p0[1]); cx.quadraticCurveTo(c.x, c.y, p1[0], p1[1]); cx.stroke();
            }
            cx.globalCompositeOperation = "lighter";
            for (let i = Math.max(1, n - 6); i < n; i++) { const p = pts[i], k = (i - (n - 6)) / 6; glow("245,185,66", p.x, p.y, 6 + k * 4, .18 * k); }
            glow("245,185,66", h.x, h.y, 11, .85, "rgba(255,240,205,1)");
            const sp = 3 + Math.sin(now / 90) * .8, ro = now / 260; cx.save(); cx.translate(h.x, h.y); cx.rotate(ro); cx.strokeStyle = "rgba(255,250,235,.9)"; cx.lineWidth = 1; cx.beginPath(); cx.moveTo(-sp, 0); cx.lineTo(sp, 0); cx.moveTo(0, -sp); cx.lineTo(0, sp); cx.stroke(); cx.restore();
            cx.globalCompositeOperation = "source-over";
          }
        }
        function bits() {
          const GL = ["45,226,230", "255,42,109", "245,230,99"], ST = ["255,226,150", "45,212,191", "196,160,255"];
          cx.globalCompositeOperation = "lighter";
          for (let i = parts.length - 1; i >= 0; i--) {
            const q = parts[i]; q.l -= q.d; if (q.l <= 0) { parts.splice(i, 1); continue; }
            if (q.k === "dust") { q.x += q.vx; q.y += q.vy; const tw = .5 + .5 * Math.sin(q.r + q.l * 18); cx.fillStyle = "rgba(255,236,190," + (q.l * tw).toFixed(2) + ")"; cx.fillRect(q.x, q.y, q.s * 1.4, q.s * 1.4); if (tw > .85 && q.l > .5) glow("245,185,66", q.x, q.y, 3, q.l * .6); }
            else if (q.k === "ember") { q.x += q.vx; q.y += q.vy; q.vy += .03; q.vx *= .97; glow("255,160,60", q.x, q.y, 3 + q.s * 2, q.l * .9); }
            else if (q.k === "star") { const s = q.s * (0.6 + q.l * .6) * (1 + .25 * Math.sin(q.r + q.l * 20)); cx.strokeStyle = "rgba(255,240,200," + q.l.toFixed(2) + ")"; cx.lineWidth = 1; cx.beginPath(); cx.moveTo(q.x - s * 2, q.y); cx.lineTo(q.x + s * 2, q.y); cx.moveTo(q.x, q.y - s * 2); cx.lineTo(q.x, q.y + s * 2); cx.stroke();  glow("255,226,150", q.x, q.y, 2 + s * 2.2, q.l * .55); }
            else if (q.k === "streak") { q.x += q.vx; q.y += q.vy; q.vx *= .95; q.vy *= .95; cx.strokeStyle = "rgba(" + ST[q.c] + "," + q.l.toFixed(2) + ")"; cx.lineWidth = 1.4; cx.beginPath(); cx.moveTo(q.x, q.y); cx.lineTo(q.x - q.vx * 4, q.y - q.vy * 4); cx.stroke(); }
            else if (q.k === "px") { cx.fillStyle = "rgba(" + GL[q.c] + "," + q.l.toFixed(2) + ")"; cx.fillRect(Math.round(q.x / 3) * 3, Math.round(q.y / 3) * 3, q.w, 3); }
            else if (q.k === "bit") { q.x += q.vx; q.y += q.vy; q.vx *= .93; q.vy *= .93; cx.fillStyle = "rgba(" + GL[q.c] + "," + q.l.toFixed(2) + ")"; cx.fillRect(Math.round(q.x / 4) * 4, Math.round(q.y / 4) * 4, q.w, q.w > 6 ? 2 : q.w); }
            else if (q.k === "orb") { const h = q.fast ? null : pts[pts.length - 1]; if (h) { q.cx += (h.x - q.cx) * .2; q.cy += (h.y - q.cy) * .2; } q.a += q.w * (q.fast ? 1.6 : 1); q.r *= q.fast ? .9 : .965; const x = q.cx + Math.cos(q.a) * q.r, y = q.cy + Math.sin(q.a) * q.r * .55; glow(q.fast ? "196,160,255" : "155,92,255", x, y, 2 + q.s * 2, q.l); }
          }
          cx.globalCompositeOperation = "source-over";
        }
        function effects(now) {
          for (let i = fx.length - 1; i >= 0; i--) {
            const f = fx[i], p = (now - f.t) / 900; if (p >= 1) { fx.splice(i, 1); continue; }
            cx.globalCompositeOperation = "lighter";
            if (f.k === "x_glitch") {
              // v5.80 Orbit dots+: two counter-spinning pixel rings, a soft pink/cyan split ring and a short flash. Smooth ease-out, about 0.85 s, under 70 px.
              const pp = Math.min(1, p * 1.06), ease = 1 - Math.pow(1 - pp, 3), fade = pp < .5 ? 1 : 1 - Math.pow((pp - .5) / .5, 1.4);
              const sq = function (x, y, z, col, al) { cx.fillStyle = "rgba(" + col + "," + Math.max(0, al).toFixed(3) + ")"; cx.fillRect(x - z / 2, y - z / 2, z, z); };
              if (pp < 1) {
                for (let j = 0; j < 12; j++) { const t = j / 12 * 6.283 + ease * 4.2 + f.rot, r = 7 + ease * 44; sq(f.x + Math.cos(t) * r, f.y + Math.sin(t) * r, j % 3 ? 2.5 : 3.5, j % 2 ? "45,226,230" : "255,42,109", fade); sq(f.x + Math.cos(t - .18) * (r - 4), f.y + Math.sin(t - .18) * (r - 4), 1.6, "255,255,255", fade * .35); }
                for (let j = 0; j < 8; j++) { const t = -(j / 8 * 6.283 + ease * 3) - f.rot, r = 4 + ease * 24; sq(f.x + Math.cos(t) * r, f.y + Math.sin(t) * r, 2, j % 2 ? "255,42,109" : "45,226,230", fade * .8); }
                const rr = 6 + ease * 56, ra = .45 * fade; cx.lineWidth = 1.2;
                cx.strokeStyle = "rgba(255,42,109," + ra.toFixed(3) + ")"; cx.beginPath(); cx.arc(f.x - 1.5, f.y, rr, 0, 6.283); cx.stroke();
                cx.strokeStyle = "rgba(45,226,230," + ra.toFixed(3) + ")"; cx.beginPath(); cx.arc(f.x + 1.5, f.y, rr, 0, 6.283); cx.stroke();
              }
              if (pp < .35) { const k = 1 - pp / .35; sq(f.x, f.y, 3 + 3 * k, "255,255,255", k); glow("45,226,230", f.x, f.y, 14 + 8 * (1 - k), .5 * k); }
            } else if (f.k === "x_void") {
              if (p < .45) { const r = 14 * Math.sin(p / .45 * 3.1416); glow("155,92,255", f.x, f.y, 60, .7); cx.globalCompositeOperation = "source-over"; cx.fillStyle = "#000"; cx.beginPath(); cx.arc(f.x, f.y, r + 2, 0, 6.283); cx.fill(); cx.globalCompositeOperation = "lighter"; }
              else { const k = (p - .45) / .55; cx.strokeStyle = "rgba(196,160,255," + (1 - k).toFixed(2) + ")"; cx.lineWidth = 3 * (1 - k) + .5; cx.beginPath(); cx.arc(f.x, f.y, 10 + k * 170, 0, 6.283); cx.stroke(); cx.strokeStyle = "rgba(255,122,217," + (.6 * (1 - k)).toFixed(2) + ")"; cx.beginPath(); cx.arc(f.x, f.y, 6 + k * 110, 0, 6.283); cx.stroke(); glow("139,92,246", f.x, f.y, 70, (1 - k) * .6); }
            } else {
              // v5.76 v1-style click, polished: small flash, thin gold ring, faint teal ring, short sparks (no long rays)
              if (p < .35) glow("255,236,190", f.x, f.y, 26 * (1 - p / .35) + 6, 1 - p / .35, "rgba(255,255,255,1)");
              const e = 1 - Math.pow(1 - p, 2.2);
              cx.strokeStyle = "rgba(245,185,66," + (1 - p).toFixed(2) + ")"; cx.lineWidth = 2 * (1 - p) + .6; cx.beginPath(); cx.arc(f.x, f.y, 8 + e * 62, 0, 6.283); cx.stroke();
              cx.strokeStyle = "rgba(45,212,191," + (.55 * (1 - p)).toFixed(2) + ")"; cx.lineWidth = 1; cx.beginPath(); cx.arc(f.x, f.y, 5 + e * 38, 0, 6.283); cx.stroke();
            }
            cx.globalCompositeOperation = "source-over";
          }
        }
        function frame(now) {
          raf = 0; if (!cx) return; cx.clearRect(0, 0, innerWidth, innerHeight);
          pts = pts.filter(function (p) { return now - p.t < (kind === "x_comet" ? 420 : 460); });
          trail(now); bits(); effects(now);
          if (now - last < 900 || parts.length || pts.length || fx.length) raf = requestAnimationFrame(frame); else cx.clearRect(0, 0, innerWidth, innerHeight);
        }
        function set(v, k) { on = !!v; if (k) kind = k; if (!on && cx) { pts = []; parts = []; fx = []; cx.clearRect(0, 0, innerWidth, innerHeight); } }
        window.addEventListener("mousemove", move, { passive: true });
        window.addEventListener("pointerdown", click, { passive: true });
        window.addEventListener("resize", function () { if (cv) size(); });
        document.addEventListener("visibilitychange", function () { if (document.hidden && raf) { cancelAnimationFrame(raf); raf = 0; pts = []; parts = []; fx = []; if (cx) cx.clearRect(0, 0, innerWidth, innerHeight); } });
        return { set: set };
      })();
      let cometTryT = 0;
      function cometTry(id) {
        id = MYTH_ID.indexOf(id) >= 0 ? id : "x_comet";
        const pf = document.documentElement.getAttribute("data-perf"); if (pf === "off" || pf === "reduced") { toast("Mythic cursors need Full graphics. Change it in Settings > Effects.", "info", 4200); return; }
        clearTimeout(cometTryT); Comet.set(true, id); toast("Move your mouse and click. " + mythName(id) + " for 15 seconds.", "info", 2800);
        cometTryT = setTimeout(function () { cometTryT = 0; cometSync(); }, 15000);
      }
      function cometSync() { if (cometTryT) return; const act = curActive(), own = !!act && (!window.AuraApp || AuraApp.feat("comet")); try { localStorage.setItem("aura.comet.own", own ? "1" : "0"); } catch (e) { } Comet.set(own && cometOn(), act || "x_comet"); }
      function curUse(id) { try { if (id) { localStorage.setItem("aura.cur", id); localStorage.setItem("aura.comet", "1"); } else localStorage.setItem("aura.comet", "0"); } catch (e) { } cometSync(); }
      setTimeout(cometSync, 1500);
      window.__curUse = curUse;

