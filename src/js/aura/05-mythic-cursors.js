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
          pts.push({ x: x, y: y, t: now }); if (pts.length > 22) pts.shift();
          if (kind === "x_comet") { if (Math.random() < .55) add({ k: "ember", x: x, y: y, vx: (Math.random() - .5) * .8 - (pv ? (x - pv.x) * .04 : 0), vy: (Math.random() - .5) * .8 - (pv ? (y - pv.y) * .04 : 0), l: 1, d: .022 + Math.random() * .02, s: 1 + Math.random() * 1.6 }); if (sp > 14 && Math.random() < .3) add({ k: "star", x: x + (Math.random() - .5) * 18, y: y + (Math.random() - .5) * 18, l: 1, d: .018, s: 2 + Math.random() * 2.5, r: Math.random() * 3 }); }
          else if (kind === "x_glitch") { if (Math.random() < .5) add({ k: "px", x: x + (Math.random() - .5) * 26, y: y + (Math.random() - .5) * 26, l: 1, d: .035, w: 3 + Math.floor(Math.random() * 3) * 3, c: Math.floor(Math.random() * 3) }); }
          else { if (Math.random() < .7) { const a = Math.random() * 6.283, r = 26 + Math.random() * 30; add({ k: "orb", a: a, r: r, cx: x, cy: y, l: 1, d: .02, s: .9 + Math.random() * 1.4, w: .09 + Math.random() * .06 }); } }
          last = now; kick();
        }
        function click(e) {
          if (e.button || !allowed()) return; if (!cv) mk();
          const x = e.clientX, y = e.clientY; fx.push({ x: x, y: y, t: performance.now(), k: kind, rot: Math.random() * 6.283 });
          if (kind === "x_comet") for (let i = 0; i < 22; i++) { const a = i / 22 * 6.283 + Math.random() * .2, v = 2.5 + Math.random() * 4; add({ k: "streak", x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 1, d: .024, c: i % 3 }); }
          else if (kind === "x_glitch") for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + .39, v = 1.6 + (i % 2) * .9; add({ k: "bit", x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 1, d: .045, c: i % 2, w: 3 }); }   // v5.74: small, crisp pixel pop
          else for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283, r = 110 + Math.random() * 50; add({ k: "orb", a: a, r: r, cx: x, cy: y, l: 1, d: .028, s: 1.2 + Math.random() * 1.6, w: .16, fast: 1 }); }
          last = performance.now(); kick();
        }
        const ARROW = [[0, 0], [0, 17], [4.5, 13], [8, 20.5], [10.5, 19.4], [7, 12], [12.5, 12]];
        function arrow(x, y, dx, col, a) { cx.strokeStyle = "rgba(" + col + "," + a.toFixed(2) + ")"; cx.lineWidth = 1.5; cx.beginPath(); ARROW.forEach(function (p, i) { const px = x + dx + p[0], py = y + p[1]; if (i) cx.lineTo(px, py); else cx.moveTo(px, py); }); cx.closePath(); cx.stroke(); }
        function trail(now) {
          const n = pts.length; if (!n) return; const h = pts[n - 1];
          if (kind === "x_glitch") {
            for (let i = 0; i < n - 1; i += 3) { const p = pts[i], k = (i + 1) / n, jit = (Math.random() < .25 ? (Math.random() - .5) * 14 : 0); arrow(p.x + jit, p.y, -3, "255,42,109", k * .7); arrow(p.x + jit, p.y, 3, "45,226,230", k * .7); }
            if (Math.random() < .3) { cx.fillStyle = "rgba(45,226,230,.55)"; cx.fillRect(h.x - 40, h.y + (Math.random() - .5) * 30, 80, 2); }
            cx.globalCompositeOperation = "lighter"; glow("45,226,230", h.x, h.y, 16, .5); cx.globalCompositeOperation = "source-over";
            arrow(h.x, h.y, -2, "255,42,109", .95); arrow(h.x, h.y, 2, "45,226,230", .95);
          } else if (kind === "x_void") {
            for (let i = 1; i < n; i++) { const p = pts[i], k = i / n; cx.fillStyle = "rgba(10,2,24," + (k * .8).toFixed(2) + ")"; cx.beginPath(); cx.arc(p.x, p.y, 2 + k * 8, 0, 6.283); cx.fill(); }
            cx.globalCompositeOperation = "lighter"; glow("155,92,255", h.x, h.y, 30, .75); cx.globalCompositeOperation = "source-over";
            cx.save(); cx.translate(h.x, h.y); cx.rotate(now / 380); cx.strokeStyle = "rgba(196,160,255,.8)"; cx.lineWidth = 1.4; cx.beginPath(); cx.ellipse(0, 0, 17, 6, 0, 0, 6.283); cx.stroke(); cx.rotate(1.2); cx.strokeStyle = "rgba(255,122,217,.45)"; cx.beginPath(); cx.ellipse(0, 0, 21, 5, 0, 0, 6.283); cx.stroke(); cx.restore();
            cx.fillStyle = "#000"; cx.beginPath(); cx.arc(h.x, h.y, 7, 0, 6.283); cx.fill(); cx.strokeStyle = "rgba(220,190,255,.9)"; cx.lineWidth = 1.2; cx.stroke();
          } else {
            cx.lineCap = "round"; cx.globalCompositeOperation = "lighter";
            for (let pass = 0; pass < 2; pass++) for (let i = 1; i < n; i++) {
              const a = pts[i - 1], b = pts[i], k = i / n, col = k < .45 ? "45,212,191" : k < .8 ? "139,92,246" : "245,185,66";
              cx.strokeStyle = "rgba(" + col + "," + (pass ? k * .95 : k * .25).toFixed(2) + ")"; cx.lineWidth = pass ? 1 + k * 6 : 4 + k * 16;
              cx.beginPath(); cx.moveTo(a.x, a.y); cx.lineTo(b.x, b.y); cx.stroke();
            }
            glow("245,185,66", h.x, h.y, 26, .9, "rgba(255,250,235,1)"); glow("255,214,120", h.x, h.y, 9, 1, "rgba(255,255,255,1)");
            cx.globalCompositeOperation = "source-over";
          }
        }
        function bits() {
          const GL = ["45,226,230", "255,42,109", "245,230,99"], ST = ["255,226,150", "45,212,191", "196,160,255"];
          cx.globalCompositeOperation = "lighter";
          for (let i = parts.length - 1; i >= 0; i--) {
            const q = parts[i]; q.l -= q.d; if (q.l <= 0) { parts.splice(i, 1); continue; }
            if (q.k === "ember") { q.x += q.vx; q.y += q.vy; q.vy += .03; q.vx *= .97; glow("255,160,60", q.x, q.y, 3 + q.s * 2, q.l * .9); }
            else if (q.k === "star") { const s = q.s * (0.6 + q.l * .6) * (1 + .25 * Math.sin(q.r + q.l * 20)); cx.strokeStyle = "rgba(255,240,200," + q.l.toFixed(2) + ")"; cx.lineWidth = 1; cx.beginPath(); cx.moveTo(q.x - s * 2, q.y); cx.lineTo(q.x + s * 2, q.y); cx.moveTo(q.x, q.y - s * 2); cx.lineTo(q.x, q.y + s * 2); cx.stroke(); }
            else if (q.k === "streak") { q.x += q.vx; q.y += q.vy; q.vx *= .95; q.vy *= .95; cx.strokeStyle = "rgba(" + ST[q.c] + "," + q.l.toFixed(2) + ")"; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(q.x, q.y); cx.lineTo(q.x - q.vx * 6, q.y - q.vy * 6); cx.stroke(); }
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
              // v5.74 pixel bloom: a tiny RGB-split square snaps open in steps, one short scan flick, a white pixel core. ~40 px, 0.45 s.
              const pp = Math.min(1, p * 1.3), st = Math.ceil(pp * 6) / 6, s2 = 6 + st * 30, a = (1 - pp);
              if (pp < 1) {
                // v5.75 pixel circle: a ring of square pixels, red/blue split, with a smaller white ring inside
                const ring = function (r, dx, col, al, px) { const n = Math.max(8, Math.round(r * 0.9)); cx.fillStyle = "rgba(" + col + "," + al.toFixed(2) + ")"; for (let j = 0; j < n; j++) { const t = j / n * 6.2832; cx.fillRect(Math.round((f.x + dx + Math.cos(t) * r) / 2) * 2 - px / 2, Math.round((f.y + Math.sin(t) * r) / 2) * 2 - px / 2, px, px); } };
                const r2 = 4 + st * 16;
                ring(r2, -1.5, "255,42,109", a * .85, 2); ring(r2, 1.5, "45,226,230", a * .85, 2);
                if (r2 > 8) ring(r2 * .5, 0, "255,255,255", a * .7, 2);
                if (pp < .35) { cx.fillStyle = "rgba(255,255,255," + (1 - pp / .35).toFixed(2) + ")"; cx.fillRect(f.x - 2, f.y - 2, 4, 4); glow("45,226,230", f.x, f.y, 18, .6 * (1 - pp / .35)); }
                if (pp > .15 && pp < .5) { const yy = Math.round(f.y + (pp < .3 ? -6 : 5)); cx.fillStyle = "rgba(45,226,230," + (.7 * a).toFixed(2) + ")"; cx.fillRect(f.x - 26, yy, 52, 1); cx.fillStyle = "rgba(255,42,109," + (.5 * a).toFixed(2) + ")"; cx.fillRect(f.x - 18 + 3, yy + 2, 36, 1); }
              }
            } else if (f.k === "x_void") {
              if (p < .45) { const r = 14 * Math.sin(p / .45 * 3.1416); glow("155,92,255", f.x, f.y, 60, .7); cx.globalCompositeOperation = "source-over"; cx.fillStyle = "#000"; cx.beginPath(); cx.arc(f.x, f.y, r + 2, 0, 6.283); cx.fill(); cx.globalCompositeOperation = "lighter"; }
              else { const k = (p - .45) / .55; cx.strokeStyle = "rgba(196,160,255," + (1 - k).toFixed(2) + ")"; cx.lineWidth = 3 * (1 - k) + .5; cx.beginPath(); cx.arc(f.x, f.y, 10 + k * 170, 0, 6.283); cx.stroke(); cx.strokeStyle = "rgba(255,122,217," + (.6 * (1 - k)).toFixed(2) + ")"; cx.beginPath(); cx.arc(f.x, f.y, 6 + k * 110, 0, 6.283); cx.stroke(); glow("139,92,246", f.x, f.y, 70, (1 - k) * .6); }
            } else {
              if (p < .3) glow("255,236,190", f.x, f.y, 70, (1 - p / .3), "rgba(255,255,255,1)");
              cx.strokeStyle = "rgba(245,185,66," + (1 - p).toFixed(2) + ")"; cx.lineWidth = 3 * (1 - p) + .5; cx.beginPath(); cx.arc(f.x, f.y, 10 + p * 150, 0, 6.283); cx.stroke();
              cx.strokeStyle = "rgba(45,212,191," + (.7 * (1 - p)).toFixed(2) + ")"; cx.lineWidth = 1.5; cx.beginPath(); cx.arc(f.x, f.y, 6 + p * 95, 0, 6.283); cx.stroke();
              if (p < .55) { const k = 1 - p / .55; cx.save(); cx.translate(f.x, f.y); cx.rotate(f.rot + p * .6); for (let r = 0; r < 4; r++) { cx.rotate(1.5708); const g = cx.createLinearGradient(0, 0, 0, -130); g.addColorStop(0, "rgba(255,240,200," + (.8 * k).toFixed(2) + ")"); g.addColorStop(1, "rgba(255,240,200,0)"); cx.fillStyle = g; cx.beginPath(); cx.moveTo(-3, 0); cx.lineTo(0, -130 * (0.5 + p)); cx.lineTo(3, 0); cx.fill(); } cx.restore(); }
            }
            cx.globalCompositeOperation = "source-over";
          }
        }
        function frame(now) {
          raf = 0; if (!cx) return; cx.clearRect(0, 0, innerWidth, innerHeight);
          pts = pts.filter(function (p) { return now - p.t < 460; });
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

