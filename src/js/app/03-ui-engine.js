    // ==========================================================================
    // === SECTION 3: UI ENGINE & VISUALS ===
    // ==========================================================================
    // Themes, Palettes, Density, Background animations, Parallax.

    let prefsSyncTimer = null;
    function syncPrefsToFirebase() {
      if (!state.user || !state.user.email) return;
      clearTimeout(prefsSyncTimer);
      prefsSyncTimer = setTimeout(() => {
        db.collection("users").doc(state.user.email).set({
          uiPrefs: {
            theme: document.documentElement.getAttribute("data-theme"),
            palette: document.documentElement.getAttribute("data-palette"),
            density: document.documentElement.getAttribute("data-density"),
            style: Store.get(STORAGE_KEYS.style, "classic"),
            glass: (typeof GlassManager !== "undefined") ? GlassManager.get() : null
          }
        }, { merge: true }).catch(console.warn);
      }, 1500); // Debounce so it doesn't spam Firebase
    }

    function syncModeButtons() {
      const m = document.documentElement.getAttribute("data-theme");
      document.querySelectorAll(".mode-btn").forEach(function (b) { b.setAttribute("data-active", String(b.getAttribute("data-mode") === m)); });
    }
    const ThemeManager = {
      init() {
        const s = Store.get(STORAGE_KEYS.theme, "light");
        this.apply(s);
      },
      apply(t) {
        if (t !== "light" && t !== "dark") t = "light";
        document.documentElement.setAttribute("data-theme", t);
        Store.set(STORAGE_KEYS.theme, t);
        syncPrefsToFirebase(); // <-- ADD THIS
        syncModeButtons();
        const s = document.getElementById("theme-icon-light"),
          m = document.getElementById("theme-icon-dark");
        if (s && m) {
          s.style.display = t === "light" ? "block" : "none";
          m.style.display = t === "dark" ? "block" : "none";
        }
        if (typeof BackgroundEngine !== "undefined")
          BackgroundEngine.refreshPalette();
        if (state.tab === "dashboard") {
          requestAnimationFrame(() => renderDashboard());
        }
      },
      toggle() {
        const c =
          document.documentElement.getAttribute("data-theme") || "light";
        this.apply(c === "light" ? "dark" : "light");
      },
    };

    const PaletteManager = {
      init() {
        const s = Store.get(STORAGE_KEYS.palette, "aurora");
        this.apply(s);
      },
      apply(name) {
        if (PALETTES.indexOf(name) === -1) name = "aurora";
        document.documentElement.setAttribute("data-palette", name);
        Store.set(STORAGE_KEYS.palette, name);
        syncPrefsToFirebase(); // <-- ADD THIS
        document.querySelectorAll(".palette-tile").forEach(function (t) {
          t.setAttribute(
            "data-active",
            String(t.getAttribute("data-palette") === name),
          );
        });
        if (typeof BackgroundEngine !== "undefined")
          BackgroundEngine.refreshPalette();
        if (state.tab === "dashboard") {
          requestAnimationFrame(() => renderDashboard());
        }
      },
      get() {
        return (
          document.documentElement.getAttribute("data-palette") || "aurora"
        );
      },
    };

    // ---- Style family (Classic palettes / Glass) ----
    const GLASS_DEFAULT = { hue: 214, tint: 34, blur: 26, alpha: 46, edge: 55, radius: 18, blobs: 70, font: "poppins", preset: "smoked" };
    const GLASS_PRESETS = {
      smoked: { hue: 214, tint: 26 }, frost: { hue: 205, tint: 14, alpha: 58 }, aqua: { hue: 186, tint: 40 },
      rose: { hue: 338, tint: 44 }, emerald: { hue: 158, tint: 40 }, amber: { hue: 38, tint: 42 }
    };
    const GLASS_FONTS = {
      poppins: '"Poppins","Inter","Kantumruy Pro","Noto Sans Khmer","Segoe UI",sans-serif',
      inter: '"Inter","Inter","Kantumruy Pro","Noto Sans Khmer","Segoe UI",sans-serif',
      jakarta: '"Plus Jakarta Sans","Inter","Kantumruy Pro","Noto Sans Khmer","Segoe UI",sans-serif',
      dmsans: '"DM Sans","Inter","Kantumruy Pro","Noto Sans Khmer","Segoe UI",sans-serif',
      manrope: '"Manrope","Inter","Kantumruy Pro","Noto Sans Khmer","Segoe UI",sans-serif',
      sora: '"Sora","Inter","Kantumruy Pro","Noto Sans Khmer","Segoe UI",sans-serif',
      outfit: '"Outfit","Inter","Kantumruy Pro","Noto Sans Khmer","Segoe UI",sans-serif',
      figtree: '"Figtree","Inter","Kantumruy Pro","Noto Sans Khmer","Segoe UI",sans-serif',
      lexend: '"Lexend","Inter","Kantumruy Pro","Noto Sans Khmer","Segoe UI",sans-serif',
      grotesk: '"Space Grotesk","Inter","Kantumruy Pro","Noto Sans Khmer","Segoe UI",sans-serif',
      system: '"Segoe UI Variable","Segoe UI","Kantumruy Pro","Noto Sans Khmer",sans-serif'
    };
    const GLASS_FONT_URLS = {
      poppins: "Poppins:wght@400;500;600",
      inter: "Inter:wght@400;500;600",
      jakarta: "Plus+Jakarta+Sans:wght@400;500;600",
      dmsans: "DM+Sans:wght@400;500;600",
      manrope: "Manrope:wght@400;500;600",
      sora: "Sora:wght@400;500;600",
      outfit: "Outfit:wght@400;500;600",
      figtree: "Figtree:wght@400;500;600",
      lexend: "Lexend:wght@400;500;600",
      grotesk: "Space+Grotesk:wght@400;500;600"
    };
    const GlassManager = {
      cfg: null,
      init() {
        let c = Store.get(STORAGE_KEYS.glass, null);
        this.cfg = Object.assign({}, GLASS_DEFAULT, (c && typeof c === "object") ? c : {});
        this.applyStyle(Store.get(STORAGE_KEYS.style, "classic"), true);
        this.bind();
      },
      get() { return Object.assign({}, this.cfg); },
      clamp(k, v) {
        const R = { hue: [0, 360], tint: [0, 100], blur: [0, 44], alpha: [18, 85], edge: [0, 100], radius: [6, 30], blobs: [0, 100] }[k];
        v = Number(v); if (!isFinite(v)) v = GLASS_DEFAULT[k];
        return Math.max(R[0], Math.min(R[1], v));
      },
      loadFont(key) {
        const q = GLASS_FONT_URLS[key]; if (!q || document.getElementById("gf-" + key)) return;
        const l = document.createElement("link");
        l.id = "gf-" + key; l.rel = "stylesheet";
        l.href = "https://fonts.googleapis.com/css2?family=" + q + "&display=swap";
        document.head.appendChild(l);
      },
      paint() {
        const r = document.documentElement.style, c = this.cfg;
        r.setProperty("--gl-h", c.hue); r.setProperty("--gl-t", c.tint); r.setProperty("--gl-blur", c.blur);
        r.setProperty("--gl-a", c.alpha); r.setProperty("--gl-edge", c.edge); r.setProperty("--gl-r", c.radius);
        r.setProperty("--gl-blobs", c.blobs);
        r.setProperty("--gl-font", GLASS_FONTS[c.font] || GLASS_FONTS.poppins);
        this.loadFont(c.font);
        const self = this;
        const set = function (k, v) { const i = document.querySelector('[data-gs="' + k + '"]'); if (i) i.value = v; const o = document.querySelector('[data-out="' + k + '"]'); if (o) o.textContent = k === "hue" ? v + "°" : v; };
        ["hue", "tint", "blur", "edge", "radius", "blobs"].forEach(function (k) { set(k, c[k]); });
        set("clear", 100 - c.alpha);
        document.querySelectorAll(".gs-font-tile").forEach(function (b) { b.setAttribute("data-active", String(b.getAttribute("data-font") === c.font)); });
        document.querySelectorAll(".gs-swatch").forEach(function (b) { b.setAttribute("data-active", String(b.getAttribute("data-preset") === c.preset)); });
      },
      applyStyle(name, silent) {
        if (name !== "hud") name = "classic";
        document.documentElement.setAttribute("data-style", "classic");
        document.documentElement.toggleAttribute("data-hud", name === "hud");
        Store.set(STORAGE_KEYS.style, name);
        document.querySelectorAll(".style-tile[data-style]").forEach(function (t) { t.setAttribute("data-active", String(t.getAttribute("data-style") === name)); });
        const p = document.getElementById("grp-palette");
        if (p) p.hidden = name === "hud";
        if (!silent) {
          syncPrefsToFirebase();
          if (typeof BackgroundEngine !== "undefined") BackgroundEngine.refreshPalette();
          if (state.tab === "dashboard") requestAnimationFrame(() => renderDashboard());
        }
      },
      set(k, v, persist) {
        this.cfg[k] = (k === "font" || k === "preset") ? v : this.clamp(k, v);
        if (k !== "preset" && k !== "font") this.cfg.preset = "custom";
        this.paint();
        if (persist) { Store.set(STORAGE_KEYS.glass, this.cfg); syncPrefsToFirebase(); }
      },
      reset() { this.cfg = Object.assign({}, GLASS_DEFAULT); Store.set(STORAGE_KEYS.glass, this.cfg); this.paint(); syncPrefsToFirebase(); },
      bind() {
        const self = this;
        document.querySelectorAll(".style-tile[data-style]").forEach(function (t) {
          t.addEventListener("click", function () { self.applyStyle(t.getAttribute("data-style")); });
        });
        document.querySelectorAll("[data-gs]").forEach(function (i) {
          i.addEventListener("input", function () { const k = i.getAttribute("data-gs"); if (k === "clear") self.set("alpha", 100 - Number(i.value), false); else self.set(k, i.value, false); });
          i.addEventListener("change", function () { Store.set(STORAGE_KEYS.glass, self.cfg); syncPrefsToFirebase(); });
        });
        document.querySelectorAll(".gs-swatch").forEach(function (b) {
          b.addEventListener("click", function () {
            const pr = GLASS_PRESETS[b.getAttribute("data-preset")]; if (!pr) return;
            Object.keys(pr).forEach(function (k) { self.cfg[k] = pr[k]; });
            self.cfg.preset = b.getAttribute("data-preset"); self.paint();
            Store.set(STORAGE_KEYS.glass, self.cfg); syncPrefsToFirebase();
          });
        });
        document.querySelectorAll(".gs-font-tile").forEach(function (b) {
          b.addEventListener("click", function () { self.set("font", b.getAttribute("data-font"), true); });
        });
        const more = document.querySelector(".gs-more");
        if (more) more.addEventListener("toggle", function () { if (more.open) Object.keys(GLASS_FONT_URLS).forEach(function (k) { self.loadFont(k); }); });
        const r = document.getElementById("gs-reset");
        if (r) r.addEventListener("click", function () { self.reset(); toast("Glass reset", "success", 1400); });
        document.querySelectorAll(".mode-btn").forEach(function (b) { b.addEventListener("click", function () { ThemeManager.apply(b.getAttribute("data-mode")); }); });
        document.querySelectorAll(".ap-tab").forEach(function (b) {
          b.addEventListener("click", function () {
            const k = b.getAttribute("data-aptab");
            document.querySelectorAll(".ap-tab").forEach(function (x) { x.classList.toggle("active", x === b); });
            document.querySelectorAll(".ap-page").forEach(function (pg) { pg.hidden = pg.getAttribute("data-appage") !== k; });
          });
        });
        syncModeButtons();
        const ar = document.getElementById("appearance-reset");
        if (ar) ar.addEventListener("click", function () {
          self.reset(); self.applyStyle("classic");
          PaletteManager.apply("aurora"); DensityManager.apply("comfortable"); PerfManager.apply("auto");
          toast("Appearance reset", "success", 1600);
        });
      }
    };

    const DensityManager = {
      init() {
        const s = Store.get(STORAGE_KEYS.density, "comfortable");
        this.apply(s);
      },
      apply(name) {
        if (DENSITIES.indexOf(name) === -1) name = "comfortable";
        document.documentElement.setAttribute("data-density", name);
        Store.set(STORAGE_KEYS.density, name);
        syncPrefsToFirebase(); // <-- ADD THIS    
        document.querySelectorAll(".density-tile").forEach(function (t) {
          t.setAttribute(
            "data-active",
            String(t.getAttribute("data-density") === name),
          );
        });
      },
      toggle() {
        const cur =
          document.documentElement.getAttribute("data-density") ||
          "comfortable";
        const next = cur === "compact" ? "comfortable" : "compact";
        this.apply(next);
        toast(
          "Density: " + (next === "compact" ? "Compact" : "Comfortable"),
          "success",
          1500,
        );
      },
      get() {
        return (
          document.documentElement.getAttribute("data-density") ||
          "comfortable"
        );
      },
    };

    const PerfManager = {
      init() {
        const saved = Store.get(STORAGE_KEYS.perf, "auto");
        this.apply(saved, true);
      },
      detect() {
        try {
          const reducedMotion = window.matchMedia(
            "(prefers-reduced-motion: reduce)",
          ).matches;
          if (reducedMotion) return "off";
          const mem = navigator.deviceMemory || 8;
          const cores = navigator.hardwareConcurrency || 4;
          let hw = "full";
          if (mem <= 2 || cores <= 2) hw = "off";
          else if (mem <= 4 || cores <= 4) hw = "reduced";
          // v3.42: a level the frame-rate watchdog stepped down to stays in force (never above the hardware level)
          const rank = { off: 0, reduced: 1, full: 2 };
          const sticky = Store.get(STORAGE_KEYS.perfAuto, "");
          if (sticky && rank[sticky] !== undefined && rank[sticky] < rank[hw]) return sticky;
          return hw;
        } catch (e) {
          return "full";
        }
      },
      apply(name, silent) {
        if (PERF_LEVELS.indexOf(name) === -1) name = "auto";
        Store.set(STORAGE_KEYS.perf, name);
        const effective = name === "auto" ? this.detect() : name;
        document.documentElement.setAttribute("data-perf", effective);
        document.querySelectorAll(".perf-tile").forEach(function (t) {
          t.setAttribute(
            "data-active",
            String(t.getAttribute("data-perf") === name),
          );
        });
        if (!silent && typeof BackgroundEngine !== "undefined") {
          const bg =
            document.getElementById("ambient").getAttribute("data-bg") ||
            "orbs";
          if (effective === "off" && bg !== "orbs") BackgroundEngine.stop();
          else if (bg !== "orbs") BackgroundEngine.setStyle(bg);
        }
      },
      getSaved() {
        return Store.get(STORAGE_KEYS.perf, "auto");
      },
      getEffective() {
        return document.documentElement.getAttribute("data-perf") || "full";
      },
    };

    // v3.42 · PerfGuard: in Auto mode, watch real frame rate and step graphics down on slow PCs.
    const PerfGuard = (function () {
      let running = false, strikes = 0, lastRun = 0;
      function sample(ms, cb) {
        const gaps = [];
        let last = 0;
        const start = performance.now();
        function f(now) {
          if (document.hidden) return cb(null);
          if (last) gaps.push(now - last);
          last = now;
          if (now - start < ms) requestAnimationFrame(f);
          else cb(gaps);
        }
        requestAnimationFrame(f);
      }
      function check() {
        if (running || document.hidden) return;
        if (PerfManager.getSaved() !== "auto") return;
        const eff = PerfManager.getEffective();
        if (eff === "off") return;
        if (Date.now() - lastRun < 20000) return;
        running = true;
        lastRun = Date.now();
        sample(2500, function (gaps) {
          running = false;
          if (!gaps || gaps.length < 20) return;
          const s = gaps.slice().sort(function (a, b) { return a - b; });
          const med = s[Math.floor(s.length / 2)], p90 = s[Math.floor(s.length * 0.9)];
          if (med > 26 || p90 > 50) {
            strikes++;
            if (strikes >= 2) { strikes = 0; downgrade(eff); }
            else setTimeout(check, 21000);
          } else strikes = 0;
        });
      }
      function downgrade(eff) {
        const next = eff === "full" ? "reduced" : "off";
        Store.set(STORAGE_KEYS.perfAuto, next);
        PerfManager.apply("auto", false);
        try { toast("Switched to " + (next === "off" ? "Off" : "Reduced") + " graphics so Aura runs smoothly on this PC. You can change it in Settings > Graphics.", "info", 6000); } catch (_) {}
        if (next === "reduced") setTimeout(check, 21000);
        if (typeof renderDashboard === "function" && state && state.tab === "dashboard") { try { renderDashboard(); } catch (_) {} }
      }
      function start() {
        setTimeout(check, 5000);
        document.addEventListener("visibilitychange", function () { if (!document.hidden) setTimeout(check, 4000); });
      }
      return { start: start, check: check, reset: function () { Store.set(STORAGE_KEYS.perfAuto, ""); strikes = 0; } };
    })();


    const ParallaxEngine = (function () {
      let targetX = 0,
        targetY = 0;
      let currentX = 0,
        currentY = 0;
      let raf = null;
      let active = true;

      // Linear Interpolation for smooth lagging
      function lerp(start, end, amt) {
        return (1 - amt) * start + amt * end;
      }

      function update() {
        // 0.05 controls the lag speed (lower = more floaty)
        currentX = lerp(currentX, targetX, 0.05);
        currentY = lerp(currentY, targetY, 0.05);

        const ambient = document.getElementById("ambient");
        if (ambient) {
          // Max movement is 20px in any direction
          const moveX = currentX * 20;
          const moveY = currentY * 20;
          ambient.style.transform = `translate3d(${moveX}px, ${moveY}px, 0)`;
          if (Math.abs(targetX - currentX) < 0.001 && Math.abs(targetY - currentY) < 0.001) { raf = null; return; }
        }

        raf = requestAnimationFrame(update);
      }

      function init() {
        // Disable if the user prefers reduced motion
        if (isReducedMotion) return;

        window.addEventListener("mousemove", function (e) {
          // Disable if on performance mode 'off'
          if (PerfManager.getEffective() === "off") return;

          // Normalize mouse coordinates to -1 to 1
          targetX = (e.clientX / window.innerWidth) * 2 - 1;
          targetY = (e.clientY / window.innerHeight) * 2 - 1;
          if (!raf && !document.hidden) raf = requestAnimationFrame(update);
        });

        // Gently reset to center when the mouse leaves the window
        document.addEventListener("mouseleave", function () {
          targetX = 0;
          targetY = 0;
        });

        // Pause the loop when the tab is hidden to save battery
        document.addEventListener("visibilitychange", function () {
          if (document.hidden) {
            cancelAnimationFrame(raf);
            raf = null;
          } else if (!raf) {
            raf = requestAnimationFrame(update);
          }
        });

        // Start the loop
        raf = requestAnimationFrame(update);
      }

      return { init };
    })();

    const BackgroundEngine = (function () {
      let canvas, ctx;
      let dpr = 1,
        width = 0,
        height = 0;
      let particles = [],
        shapes = [];
      let raf = null;
      let style = "orbs";
      let accent = "#C9A27E";
      let reduced = false;
      let running = false;
      let mouseX = -1000,
        mouseY = -1000;

      function readPalette() {
        const p =
          document.documentElement.getAttribute("data-palette") || "aurora";
        accent = PALETTE_COLORS[p] || "#C9A27E";
      }
      function canRun() {
        if (reduced) return false;
        if (PerfManager.getEffective() === "off") return false;
        return true;
      }
      function resize() {
        if (!canvas) return;
        const rect = canvas.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) return;
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        width = rect.width;
        height = rect.height;
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
        if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        spawn();
      }
      function spawn() {
        const eff = PerfManager.getEffective();
        const cap = eff === "reduced" ? 80 : 150;
        const target = Math.max(
          30,
          Math.min(cap, Math.floor((width * height) / 15000)),
        );
        particles = [];
        for (let i = 0; i < target; i++) {
          particles.push({
            x: Math.random() * width,
            y: Math.random() * height,
            vx: (Math.random() - 0.5) * 0.22,
            vy: (Math.random() - 0.5) * 0.22,
            r: 0.7 + Math.random() * 1.1,
          });
        }
        shapes = [];
        for (let i = 0; i < 15; i++) {
          let pts = [];
          let sides = 3 + Math.floor(Math.random() * 3);
          let radius = 30 + Math.random() * 50;
          for (let j = 0; j < sides; j++) {
            let angle = (j / sides) * Math.PI * 2;
            pts.push({
              x: Math.cos(angle) * radius,
              y: Math.sin(angle) * radius,
            });
          }
          shapes.push({
            x: Math.random() * width,
            y: Math.random() * height,
            pts: pts,
            rot: Math.random() * Math.PI * 2,
            vx: (Math.random() - 0.5) * 0.5,
            vy: (Math.random() - 0.5) * 0.5,
            vr: (Math.random() - 0.5) * 0.01,
          });
        }
      }
      function step(t) {
        if (!ctx) return;
        ctx.clearRect(0, 0, width, height);
        ctx.strokeStyle = accent;
        ctx.fillStyle = accent;

        if (style === "points" || style === "magnet") {
          const maxDist =
            PerfManager.getEffective() === "reduced" ? 110 : 140;
          const maxDistSq = maxDist * maxDist;
          ctx.lineWidth = 0.6;
          for (let i = 0; i < particles.length; i++) {
            const a = particles[i];
            if (style === "magnet") {
              const dx = mouseX - a.x,
                dy = mouseY - a.y;
              const dist = Math.hypot(dx, dy);
              if (dist < 250) {
                a.vx += (dx / dist) * 0.1;
                a.vy += (dy / dist) * 0.1;
              }
              a.vx *= 0.92;
              a.vy *= 0.92;
            }
            for (let j = i + 1; j < particles.length; j++) {
              const b = particles[j];
              const dx = a.x - b.x,
                dy = a.y - b.y,
                d2 = dx * dx + dy * dy;
              if (d2 < maxDistSq) {
                ctx.globalAlpha = (1 - Math.sqrt(d2) / maxDist) * 0.22;
                ctx.beginPath();
                ctx.moveTo(a.x, a.y);
                ctx.lineTo(b.x, b.y);
                ctx.stroke();
              }
            }
          }
          ctx.globalAlpha = 0.55;
          for (let i = 0; i < particles.length; i++) {
            const p = particles[i];
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            ctx.fill();
            p.x += p.vx;
            p.y += p.vy;
            if (p.x < -5) p.x = width + 5;
            else if (p.x > width + 5) p.x = -5;
            if (p.y < -5) p.y = height + 5;
            else if (p.y > height + 5) p.y = -5;
          }
        } else if (style === "grid") {
          const spacing = PerfManager.getEffective() === "reduced" ? 56 : 44;
          const cols = Math.ceil(width / spacing) + 1;
          const rows = Math.ceil(height / spacing) + 1;
          const time = t * 0.001;
          for (let i = 0; i < cols; i++) {
            const x = i * spacing;
            for (let j = 0; j < rows; j++) {
              const y = j * spacing;
              const phase = x * 0.008 + y * 0.011 + time * 0.9;
              const pulse = 0.5 + 0.5 * Math.sin(phase);
              const size = 0.6 + pulse * 1.1;
              ctx.globalAlpha = 0.12 + pulse * 0.34;
              ctx.fillRect(x - size / 2, y - size / 2, size, size);
            }
          }
        }
        // Removed unused backgrounds (neural, shards, magnet)
        // Removed topo background
        else if (style === "shards") {
          for (const s of shapes) {
            s.x += s.vx;
            s.y += s.vy;
            s.rot += s.vr;
            if (s.x < -150) s.x = width + 150;
            if (s.x > width + 150) s.x = -150;
            if (s.y < -150) s.y = height + 150;
            if (s.y > height + 150) s.y = -150;
            ctx.save();
            ctx.translate(s.x, s.y);
            ctx.rotate(s.rot);
            ctx.beginPath();
            s.pts.forEach((p, i) => {
              if (i === 0) ctx.moveTo(p.x, p.y);
              else ctx.lineTo(p.x, p.y);
            });
            ctx.closePath();
            ctx.globalAlpha = 0.1;
            ctx.fill();
            ctx.globalAlpha = 0.4;
            ctx.stroke();
            ctx.restore();
          }
        }
        raf = requestAnimationFrame(step);
      }
      function start() {
        if (!canRun()) {
          running = false;
          return;
        }
        if (style === "orbs" || style === "plasma") {
          running = false;
          return;
        }
        if (running) return;
        running = true;
        resize();
        raf = requestAnimationFrame(step);
      }
      function stop() {
        if (raf) cancelAnimationFrame(raf);
        raf = null;
        running = false;
        if (ctx) ctx.clearRect(0, 0, width, height);
      }
      function setStyle(s) {
        if (BACKGROUNDS.indexOf(s) === -1) s = "orbs";
        style = s;
        const ambient = document.getElementById("ambient");
        if (ambient) ambient.setAttribute("data-bg", s);
        stop();
        if (s === "orbs" || s === "plasma") return;
        if (!canRun()) return;
        requestAnimationFrame(function () {
          requestAnimationFrame(function () {
            start();
          });
        });
      }
      function refreshPalette() {
        // Force a 1-frame delay so the browser updates the CSS attribute before we read the new color
        requestAnimationFrame(function () {
          readPalette();
          if (style !== "orbs" && style !== "plasma" && running) {
            stop();
            start();
          }
        });
      }
      function init(canvasEl) {
        canvas = canvasEl;
        if (!canvas) return;
        ctx = canvas.getContext("2d", { alpha: true });
        reduced = window.matchMedia(
          "(prefers-reduced-motion: reduce)",
        ).matches;
        let resizeTimer = null;
        window.addEventListener("resize", function () {
          clearTimeout(resizeTimer);
          resizeTimer = setTimeout(function () {
            resize();
          }, 180);
        });
        document.addEventListener("visibilitychange", function () {
          if (document.hidden) stop();
          else if (style !== "orbs" && style !== "plasma" && canRun())
            start();
        });
        window.addEventListener("mousemove", function (e) {
          mouseX = e.clientX;
          mouseY = e.clientY;
        });
        readPalette();
      }
      return { init, setStyle, refreshPalette, start, stop, resize };
    })();

