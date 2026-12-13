      // ---------- admin page ----------
      const PRE = [["theme", "Match my theme"], ["#ff5a1f", "Inferno"], ["#3da5ff", "Blue flame"], ["#9b5cff", "Violet"], ["#ffb020", "Gold"], ["#2ee59d", "Emerald"], ["#ff4fa3", "Pink"]];
      const IL = ["", "Calm", "Lively", "Intense", "Aggressive", "Insane"];
      function colorOf(v) { return v === "theme" ? themeHex() : v; }
      function fillSettings(force) {
        const box = document.getElementById("au-set"); if (!box) return;
        if (box.dataset.ready && !force) return; box.dataset.ready = "1";
        lvRender(cfg.tiers);
        const on = document.getElementById("au-on"); if (on) on.checked = cfg.enabled;
      }
      function lvC(t) { return t.color === "theme" ? themeHex() : t.color; }
      function lvRender(list) {
        const box = document.getElementById("au-set"); if (!box) return;
        const opt = function (a, v) { return a.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === v ? " selected" : "") + '>' + o[1] + '</option>'; }).join(""); };
        box.innerHTML = list.map(function (t, i) {
          const sw = PRE.map(function (p) { return '<button type="button" class="au-sw' + (t.color === p[0] ? " on" : "") + '" data-sw="' + p[0] + '" data-i="' + i + '" title="' + p[1] + '" aria-label="' + p[1] + '" style="' + (p[0] === "theme" ? "background:conic-gradient(var(--accent),#fff,var(--accent))" : "background:" + p[0]) + '"></button>'; }).join("");
          const cu = t.color !== "theme" && !PRE.some(function (p) { return p[0] === t.color; });
          return '<div class="au-lv" style="--tc:' + esc(lvC(t)) + '"><div class="au-lv-h"><span class="dot">' + (i + 1) + '</span><input class="text-input" data-k="name" data-i="' + i + '" maxlength="24" value="' + esc(t.name) + '" aria-label="Level name"><button class="btn ghost tiny" type="button" data-prev="' + i + '">Preview</button>' + (list.length > 1 ? '<button class="btn ghost tiny au-del" type="button" data-lvdel="' + i + '" title="Remove level" aria-label="Remove level"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg></button>' : "") + '</div>' +
            '<div class="au-f2"><label>Tasks in a day<input class="text-input" type="number" min="1" max="500" data-k="at" data-i="' + i + '" value="' + t.at + '"></label><label>Aura earned<input class="text-input" type="number" min="1" data-k="aura" data-i="' + i + '" value="' + t.aura + '"></label></div>' +
            '<div class="au-lab">Flame colour</div><div class="au-sws">' + sw + '<label class="au-sw au-cu' + (cu ? " on" : "") + '" title="Pick any colour"><input type="color" data-k="cpick" data-i="' + i + '" value="' + (HEX.test(t.color) ? t.color : "#ff7a1a") + '"></label></div><input type="hidden" data-k="color" data-i="' + i + '" value="' + t.color + '">' +
            '<div class="au-lab">Intensity <b data-il="' + i + '">' + t.intensity + ' · ' + IL[t.intensity] + '</b></div><input class="au-range" type="range" min="1" max="5" step="1" data-k="intensity" data-i="' + i + '" value="' + t.intensity + '" aria-label="Intensity">' +
            '<div class="au-f2"><label>Effect<select class="text-input" data-k="style" data-i="' + i + '">' + opt(LV_FX, t.style) + '</select></label><label>Emblem<select class="text-input" data-k="emblem" data-i="' + i + '">' + opt(LV_EMN, t.emblem) + '</select></label></div>' +
            '<div class="au-f2"><label>Seconds on screen<input class="text-input" type="number" min="3" max="12" data-k="secs" data-i="' + i + '" value="' + t.secs + '"></label><label>Message<input class="text-input" maxlength="60" data-k="msg" data-i="' + i + '" value="' + esc(t.msg || "") + '" placeholder="Optional"></label></div>' +
            '<div class="au-chk"><label><input type="checkbox" data-k="shake" data-i="' + i + '"' + (t.shake ? " checked" : "") + '>Screen shake</label><label><input type="checkbox" data-k="flash" data-i="' + i + '"' + (t.flash ? " checked" : "") + '>Flash</label><label><input type="checkbox" data-k="bolts" data-i="' + i + '"' + (t.bolts ? " checked" : "") + '>Lightning</label><label><input type="checkbox" data-k="rays" data-i="' + i + '"' + (t.rays ? " checked" : "") + '>Light rays</label></div></div>';
        }).join("") + (list.length < LV_MAX ? '<button type="button" class="au-add" data-lvadd><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg><b>Add level</b><span>Up to ' + LV_MAX + ' levels. Each needs more tasks than the one before.</span></button>' : "");
      }
      function readAll() { return Array.prototype.map.call(document.querySelectorAll("#au-set .au-lv"), function (_, i) { return readTier(i); }); }
      function readTier(i) {
        const q = function (k) { return document.querySelector('#au-set [data-k="' + k + '"][data-i="' + i + '"]'); };
        return { at: Number(q("at").value), aura: Number(q("aura").value), name: q("name").value, color: q("color").value, intensity: Number(q("intensity").value), secs: Number(q("secs").value), shake: q("shake").checked, flash: q("flash").checked, bolts: q("bolts").checked, style: q("style").value, emblem: q("emblem").value, msg: q("msg").value, rays: q("rays").checked };
      }
      document.addEventListener("input", function (e) {
        const r = e.target.closest && e.target.closest('#au-set [data-k="intensity"]'); if (r) { const l = document.querySelector('[data-il="' + r.dataset.i + '"]'); if (l) l.textContent = r.value + " · " + IL[r.value]; }
        const c = e.target.closest && e.target.closest('#au-set [data-k="cpick"]'); if (c) { const h = document.querySelector('#au-set [data-k="color"][data-i="' + c.dataset.i + '"]'); h.value = c.value; document.querySelectorAll('#au-set .au-sw[data-i="' + c.dataset.i + '"]').forEach(function (x) { x.classList.remove("on"); }); c.parentNode.classList.add("on"); }
      });
      document.addEventListener("click", function (e) {
        const sw = e.target.closest("#au-set .au-sw[data-sw]");
        if (sw) { const i = sw.dataset.i; document.querySelector('#au-set [data-k="color"][data-i="' + i + '"]').value = sw.dataset.sw; document.querySelectorAll('#au-set .au-sw[data-i="' + i + '"], #au-set .au-cu').forEach(function (x) { x.classList.toggle("on", x === sw); }); return; }
        const pv = e.target.closest("[data-prev]");
        if (pv) { const i = Number(pv.dataset.prev), raw = readAll(), one = norm({ tiers: [raw[i]] }).tiers[0], Ls = norm({ tiers: raw }).tiers, k = Ls.map(function (x) { return x.at; }).indexOf(one.at); show(k >= 0 ? k : i, one, false, Ls); return; }
        if (e.target.closest("[data-lvadd]")) { const raw = readAll(), lt = raw[raw.length - 1] || DT[0]; raw.push(Object.assign({}, lt, { name: "Level " + (raw.length + 1), at: Math.round(Number(lt.at) || 100) + 20, aura: Math.min(5e6, Math.round((Number(lt.aura) || 100000) * 1.5)), msg: "" })); lvRender(raw); return; }
        const dl = e.target.closest("[data-lvdel]"); if (dl) { const raw = readAll(); raw.splice(Number(dl.dataset.lvdel), 1); lvRender(raw); return; }
        if (e.target.closest("#au-save")) {
          const raw = readAll();
          if (!raw.every(function (r, k) { return !k || Number(r.at) > Number(raw[k - 1].at); })) { toast("Each level needs more tasks than the one before.", "warn"); return; }
          cfg = norm({ enabled: document.getElementById("au-on").checked, tiers: raw }); try { Store.set(CK, cfg); } catch (er) { }
          db.collection("config").doc("aura").set({ enabled: cfg.enabled, tiers: cfg.tiers, updatedAt: Date.now(), updatedBy: meE() }).then(function () { toast("Aura levels saved for everyone", "success", 2200); }).catch(function () { toast("Could not save. Add the config rule in Firestore.", "error"); });
          fillSettings(true);
        }
      });
      function renderAdmin(users) {
        const panel = document.getElementById("admin-panel-aura"); if (!panel) return;
        fillSettings(false);
        const today = tzDateKey(Date.now()), ppl = (users || []).map(function (u) { return Object.assign({}, u, { aura: Number(u.aura) || 0, cl: u.auraClaims || {} }); });
        const total = ppl.reduce(function (a, u) { return a + u.aura; }, 0), withAura = ppl.filter(function (u) { return u.aura > 0; });
        const hit = function (u, id, d) { return (u.cl[d || today] || []).indexOf(id) >= 0; };
        const hitsToday = ppl.filter(function (u) { return (u.cl[today] || []).length; }).length, maxToday = ppl.filter(function (u) { return hit(u, cfg.tiers[cfg.tiers.length - 1].id); }).length;
        const stat = function (l, v, s) { return '<div class="panel glass au-stat"><span>' + l + '</span><b>' + v + '</b><em>' + s + '</em></div>'; };
        document.getElementById("au-stats").innerHTML = stat("Total aura earned", compact(total), fmt(total)) + stat("People with aura", withAura.length, "of " + ppl.length + " users") + stat("Reached a level today", hitsToday, "people") + stat("Top level today", maxToday, cfg.tiers[cfg.tiers.length - 1].at + "+ tasks");
        const face = function (u) { return u.picture ? '<img src="' + esc(u.picture) + '" referrerpolicy="no-referrer" alt="" title="' + esc(u.name || u.email) + '">' : '<i title="' + esc(u.name || u.email) + '">' + esc(String(u.name || u.email || "?").charAt(0).toUpperCase()) + '</i>'; };
        document.getElementById("au-tiers").innerHTML = cfg.tiers.map(function (t, i) { const who = ppl.filter(function (u) { return hit(u, t.id); }); return '<div class="au-tier" style="--tc:' + esc(lvC(t)) + '"><span class="dot">' + (i + 1) + '</span><div class="nm"><b>' + esc(t.name) + '</b><span>' + t.at + ' tasks · +' + fmt(t.aura) + '</span></div><div class="au-faces">' + who.slice(0, 5).map(face).join("") + '</div><span class="ct">' + who.length + '</span></div>'; }).join("");
        const days = []; for (let i = 13; i >= 0; i--) days.push(tzDateKey(Date.now() - i * 86400000));
        const per = days.map(function (d) { return cfg.tiers.map(function (t) { return ppl.filter(function (u) { return hit(u, t.id, d); }).length; }); });
        const sum = function (a) { return a.reduce(function (x, y) { return x + y; }, 0); }, mx = Math.max.apply(null, per.map(sum).concat([1]));
        document.getElementById("au-days").innerHTML = per.map(function (a, i) { const n = sum(a); return '<div class="au-day" title="' + days[i] + ': ' + n + ' hits"><div class="bar" style="height:' + (n ? Math.max(8, n / mx * 100) : 3) + '%">' + a.map(function (v, k) { return v ? '<i style="flex:' + v + ';background:' + esc(lvC(cfg.tiers[k])) + '"></i>' : ""; }).join("") + '</div><small>' + days[i].slice(8) + '</small></div>'; }).join("");
        document.getElementById("au-key").innerHTML = cfg.tiers.map(function (t, i) { return '<span><i style="background:' + esc(lvC(t)) + '"></i>' + esc(t.name) + '</span>'; }).join("");
        const top = withAura.sort(function (a, b) { return b.aura - a.aura; }), mxA = top.length ? top[0].aura : 1;
        document.getElementById("au-people").innerHTML = top.length ? top.slice(0, 15).map(function (u) { const nm = esc(u.name || u.email); const ph = u.picture ? '<img src="' + esc(u.picture) + '" referrerpolicy="no-referrer" alt="">' : '<span class="ph">' + nm.charAt(0).toUpperCase() + '</span>'; const lv = cfg.tiers.filter(function (t) { return hit(u, t.id); }).length; return '<div class="au-p">' + ph + '<div class="nm"><div>' + nm + '<em>' + (lv ? "Level " + lv + " today" : "") + '</em></div><div class="au-bar"><i style="--w:' + Math.max(3, u.aura / mxA * 100) + '%"></i></div></div><span class="tt">' + compact(u.aura) + '</span></div>'; }).join("") : '<div class="au-empty">No aura yet. It starts when someone logs ' + cfg.tiers[0].at + ' tasks in a day.</div>';
      }
      window.AuraSys = { check: check, renderAdmin: renderAdmin, preview: function (i) { show(i, cfg.tiers[i], false); }, cfg: function () { return cfg; } };
      setTimeout(paintLife, 1500);
    })();

