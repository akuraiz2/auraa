      // ===== v4.02 Loadouts: 3 saved looks, worn in one click. Saved per user (doc field auraLoad) and in this browser. =====
      const LO_NAMES = ["Work", "Chill", "Showcase"], LO_SLOTS = [["ring", "Ring"], ["deco", "Navbar"], ["pg", "Page"], ["bub", "Bubble"], ["nm", "Name"], ["bd", "Badge"], ["tt", "Title"]];
      function loGet() { const a = Array.isArray(st.load) ? st.load : []; return LO_NAMES.map(function (n, i) { const x = a[i] && typeof a[i] === "object" ? a[i] : null; return x && x.ring ? x : null; }); }
      function loNow() { const o = { ring: st.ring || "hanko" }; LO_SLOTS.forEach(function (s0) { if (s0[0] !== "ring" && st.eq && st.eq[s0[0]]) o[s0[0]] = st.eq[s0[0]]; }); return o; }
      function loSame(a, b) { return !!a && !!b && LO_SLOTS.every(function (s0) { return (a[s0[0]] || "") === (b[s0[0]] || ""); }); }
      function loSave(i) {
        const a = loGet().map(function (x) { return x || {}; }); a[i] = loNow(); st.load = a; saveSt();
        try { writeUser({ auraLoad: a }); } catch (e) { }
        toast(LO_NAMES[i] + " look saved.", "success", 1800); if (window.__invDraw) window.__invDraw();
      }
      function loWear(i) {
        const x = loGet()[i]; if (!x) return;
        const ring = x.ring && (x.ring === "hanko" || realOwn(x.ring)) ? x.ring : "hanko", eq = {}, miss = [];
        LO_SLOTS.forEach(function (s0) { const id = x[s0[0]]; if (s0[0] === "ring" || !id) return; if (realOwn(id)) eq[s0[0]] = id; else miss.push(id); });
        st.ring = ring; st.eq = eq; saveSt(); syncSelf(); sweep(); try { paintNav(); } catch (e) { }
        writeUser({ auraRing: ring, auraEq: cleanEq() }); queueLookSync();
        toast("Wearing your " + LO_NAMES[i] + " look." + (miss.length ? " " + miss.length + " item(s) you no longer own were skipped." : ""), "success", 2600);
        if (window.__invDraw) window.__invDraw();
      }
      function loHTML() {
        const L = loGet(), now = loNow();
        const row = function (o) { return '<ul class="lo-list">' + LO_SLOTS.map(function (s0) { const id = o && o[s0[0]], it = id ? BY[id] : null; return '<li><span>' + s0[1] + '</span><b>' + (it ? esc(it.name) : id === "hanko" ? "Hanko" : "None") + '</b></li>'; }).join("") + '</ul>'; };
        return '<div class="lo"><div class="lo-now"><span class="hc-k">Wearing now</span>' + row(now) + '</div><div class="lo-grid">' + L.map(function (x, i) {
          const on = loSame(x, now);
          return '<article class="lo-card' + (on ? " on" : "") + '"><header><b>' + LO_NAMES[i] + '</b>' + (on ? '<span class="lo-tag">Wearing</span>' : x ? "" : '<span class="lo-tag off">Empty</span>') + '</header>' + (x ? row(x) : '<p class="lo-empty">Equip the items you like, then save them here.</p>') +
            '<footer><button type="button" class="hc-btn" data-losave="' + i + '">' + (x ? "Replace with current" : "Save current look") + '</button>' + (x && !on ? '<button type="button" class="hc-btn go" data-lowear="' + i + '">Wear</button>' : "") + '</footer></article>';
        }).join("") + '</div><p class="hc-promise">Switch your whole look in one click. Saved to your account, so it follows you to other PCs.</p></div>';
      }

