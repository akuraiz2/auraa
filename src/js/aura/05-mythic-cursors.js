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
        function move(e) {
          if (!allowed()) return; if (!cv) mk();
          const now = performance.now(); pts.push({ x: e.clientX, y: e.clientY, t: now }); if (pts.length > 16) pts.shift();
          if (parts.length < 28 && Math.random() < (kind === "x_void" ? .6 : .35)) parts.push(kind === "x_void" ? { x: e.clientX + (Math.random() - .5) * 60, y: e.clientY + (Math.random() - .5) * 60, tx: e.clientX, ty: e.clientY, l: 1, k: 1 } : { x: e.clientX, y: e.clientY, vx: (Math.random() - .5) * .6, vy: (Math.random() - .5) * .6 + .2, l: 1, k: 0 });
          last = now; kick();
        }
        function click(e) {
          if (e.button || !allowed()) return; if (!cv) mk();
          const x = e.clientX, y = e.clientY, n = kind === "x_glitch" ? 16 : kind === "x_void" ? 18 : 12;
          fx.push({ x: x, y: y, t: performance.now(), k: kind });
          for (let i = 0; i < n; i++) {
            const a = i / n * 6.283 + Math.random() * .3, sp = 2.2 + Math.random() * 2.6;
            if (kind === "x_void") parts.push({ x: x + Math.cos(a) * 90, y: y + Math.sin(a) * 90, tx: x, ty: y, l: 1, k: 1, fast: 1 });
            else parts.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, l: 1, k: kind === "x_glitch" ? 3 : 4, c: i % 3 });
          }
          last = performance.now(); kick();
        }
        function trail(now) {
          const n = pts.length;
          if (kind === "x_glitch") {
            for (let i = 0; i < n; i += 2) {
              const p = pts[i], k = (i + 1) / n, s = 4 + k * 7;
              [["rgba(255,42,109,", 2], ["rgba(45,226,230,", -2]].forEach(function (c) {
                cx.strokeStyle = c[0] + (k * .9).toFixed(2) + ")"; cx.lineWidth = 2; cx.beginPath();
                cx.moveTo(p.x + c[1] - s, p.y + s); cx.lineTo(p.x + c[1], p.y); cx.lineTo(p.x + c[1] + s, p.y + s); cx.stroke();
              });
            }
          } else if (kind === "x_void") {
            for (let i = 1; i < n; i++) { const p = pts[i], k = i / n; cx.fillStyle = "rgba(14,4,30," + (k * .85).toFixed(2) + ")"; cx.strokeStyle = "rgba(155,92,255," + (k * .8).toFixed(2) + ")"; cx.lineWidth = 1.2; cx.beginPath(); cx.arc(p.x, p.y, 2 + k * 7, 0, 6.283); cx.fill(); cx.stroke(); }
          } else {
            for (let i = 1; i < n; i++) {
              const a = pts[i - 1], b = pts[i], k = i / n;
              cx.strokeStyle = k < .5 ? "rgba(45,212,191," + (k * 1.4).toFixed(2) + ")" : k < .85 ? "rgba(139,92,246," + (k * .9).toFixed(2) + ")" : "rgba(245,185,66," + (k * .95).toFixed(2) + ")";
              cx.lineWidth = 1 + k * 5; cx.lineCap = "round"; cx.beginPath(); cx.moveTo(a.x, a.y);
              const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2; cx.quadraticCurveTo(a.x, a.y, mx, my); cx.lineTo(b.x, b.y); cx.stroke();
            }
          }
          if (n) { const h = pts[n - 1], col = kind === "x_glitch" ? "45,226,230" : kind === "x_void" ? "155,92,255" : "245,185,66", g = cx.createRadialGradient(h.x, h.y, 0, h.x, h.y, 11); g.addColorStop(0, kind === "x_void" ? "rgba(0,0,0,.95)" : "rgba(255,236,190,.9)"); g.addColorStop(1, "rgba(" + col + ",0)"); cx.fillStyle = g; cx.beginPath(); cx.arc(h.x, h.y, 11, 0, 6.283); cx.fill(); }
        }
        function effects(now) {
          for (let i = fx.length - 1; i >= 0; i--) {
            const f = fx[i], p = (now - f.t) / 650; if (p >= 1) { fx.splice(i, 1); continue; }
            if (f.k === "x_glitch") {
              const s = 16 + p * 90, q = Math.floor(p * 6) / 6; cx.strokeStyle = "rgba(45,226,230," + (1 - p).toFixed(2) + ")"; cx.lineWidth = 1.5;
              cx.save(); cx.translate(f.x, f.y); cx.rotate(q * .5); cx.strokeRect(-s / 2, -s / 2, s, s * .35); cx.strokeRect(-s / 2, s * .15, s, s * .35); cx.restore();
              cx.fillStyle = "rgba(255,42,109," + (.6 * (1 - p)).toFixed(2) + ")"; cx.fillRect(f.x - 70, f.y - 1 + (q - .5) * 40, 140, 2);
            } else if (f.k === "x_void") {
              const r = p < .5 ? 80 * (1 - p * 2) + 6 : 6 + 140 * (p - .5) * 2;
              cx.strokeStyle = "rgba(155,92,255," + (p < .5 ? .9 : (1 - p) * 1.8).toFixed(2) + ")"; cx.lineWidth = p < .5 ? 3 : 2; cx.beginPath(); cx.arc(f.x, f.y, r, 0, 6.283); cx.stroke();
              if (p < .6) { cx.fillStyle = "#000"; cx.shadowColor = "#9b5cff"; cx.shadowBlur = 24; cx.beginPath(); cx.arc(f.x, f.y, 9 * Math.sin(p / .6 * 3.14), 0, 6.283); cx.fill(); cx.shadowBlur = 0; }
            } else {
              cx.strokeStyle = "rgba(245,185,66," + (1 - p).toFixed(2) + ")"; cx.lineWidth = 2.5; cx.beginPath(); cx.arc(f.x, f.y, 8 + p * 110, 0, 6.283); cx.stroke();
              if (p < .45) { const r = 30 * (1 - p / .45), g = cx.createRadialGradient(f.x, f.y, 0, f.x, f.y, r + 1); g.addColorStop(0, "rgba(255,255,255,.95)"); g.addColorStop(.4, "rgba(255,214,120,.8)"); g.addColorStop(1, "rgba(245,185,66,0)"); cx.fillStyle = g; cx.beginPath(); cx.arc(f.x, f.y, r + 1, 0, 6.283); cx.fill(); }
            }
          }
        }
        function bits() {
          const GL = ["45,226,230", "255,42,109", "245,230,99"];
          for (let i = parts.length - 1; i >= 0; i--) {
            const q = parts[i];
            if (q.k === 1) { q.x += (q.tx - q.x) * (q.fast ? .16 : .05); q.y += (q.ty - q.y) * (q.fast ? .16 : .05); q.l -= q.fast ? .05 : .025; }
            else { q.x += q.vx; q.y += q.vy; q.vx *= .96; q.vy *= .96; q.l -= q.k === 0 ? .03 : .028; }
            if (q.l <= 0) { parts.splice(i, 1); continue; }
            if (q.k === 0) { cx.fillStyle = "rgba(255,255,255," + (q.l * .8).toFixed(2) + ")"; cx.fillRect(q.x, q.y, 1.6, 1.6); }
            else if (q.k === 1) { cx.fillStyle = "rgba(155,92,255," + (q.l * .9).toFixed(2) + ")"; cx.beginPath(); cx.arc(q.x, q.y, 1.4 + q.l * 1.6, 0, 6.283); cx.fill(); }
            else if (q.k === 3) { cx.fillStyle = "rgba(" + GL[q.c] + "," + q.l.toFixed(2) + ")"; cx.fillRect(Math.round(q.x / 3) * 3, Math.round(q.y / 3) * 3, 4 + q.c * 2, 3); }
            else { cx.strokeStyle = "rgba(255,226,150," + q.l.toFixed(2) + ")"; cx.lineWidth = 1.6; cx.beginPath(); cx.moveTo(q.x, q.y); cx.lineTo(q.x - q.vx * 4, q.y - q.vy * 4); cx.stroke(); }
          }
        }
        function frame(now) {
          raf = 0; if (!cx) return; cx.clearRect(0, 0, innerWidth, innerHeight);
          pts = pts.filter(function (p) { return now - p.t < 420; });
          trail(now); bits(); effects(now);
          if (now - last < 700 || parts.length || pts.length || fx.length) raf = requestAnimationFrame(frame); else cx.clearRect(0, 0, innerWidth, innerHeight);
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

