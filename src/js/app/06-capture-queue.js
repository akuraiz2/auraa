    // ==========================================================================
    // === SECTION 6: CAPTURE & QUEUE LOGIC ===
    // ==========================================================================
    // URL Parsing, Adding tasks, Render Task Cards, Copy payload, Mark Logged.

    function renderPreview() {
      const slot = el["preview-slot"];
      const p = state.preview;
      if (!p) {
        slot.innerHTML = "";
        return;
      }
      if (!p.ok) {
        slot.innerHTML =
          '<div class="preview-card glass fade-in" style="border-color:color-mix(in srgb,var(--error) 28%,transparent)"><div class="pv-main" style="grid-template-columns:1fr"><div class="pv-item"><span class="pv-label">Could not read this URL</span><span class="pv-value" style="color:var(--error)">' +
          esc(p.error) +
          "</span></div></div></div>";
        return;
      }
      const projectLabel = p.projectUnknown
        ? "Unknown project"
        : p.display || p.rawProject || "—";
      const warns = [];
      if (p.projectUnknown)
        warns.push("Unknown project — pick the exact one on the card");
      if (p.framesUnsupported)
        warns.push("Unsupported frame count — choose manually");
      if (p.framesAssumed)
        warns.push("No frame segment found — 100 Frames assumed");
      const pk = [p.taskId, p.frames, p.rawProject, projectLabel, warns[0] || ""].join("|");
      const exist = slot.firstElementChild;
      if (exist && exist.classList.contains("pv-ok") && exist.getAttribute("data-pk") === pk) {
        const u = exist.querySelector(".pv-url"), a = exist.querySelector("a");
        if (u) { u.textContent = shortUrl(p.url, 72); u.title = p.url; }
        if (a) a.href = p.url;
        return;
      }
      slot.innerHTML =
        '<div class="preview-card glass fade-in pv-ok" data-pk="' + esc(pk) + '"><div class="pv-main">' +
        '<div class="pv-item"><span class="pv-label">Task ID</span><span class="pv-value accent">' +
        esc(p.taskId) +
        "</span></div>" +
        '<div class="pv-item"><span class="pv-label">Frames</span><span class="pv-value">' +
        esc(p.frames || "—") +
        "</span></div>" +
        '<div class="pv-item"><span class="pv-label">Project</span><span class="pv-value" title="' +
        esc(p.rawProject) +
        '">' +
        esc(projectLabel) +
        "</span></div>" +
        "</div>" +
        (warns.length
          ? '<div class="pv-warn">' + esc(warns[0]) + "</div>"
          : "") +
        '<div class="pv-foot"><span class="pv-url" title="' +
        esc(p.url) +
        '">' +
        esc(shortUrl(p.url, 72)) +
        "</span>" +
        '<a class="btn tiny ghost" href="' +
        esc(p.url) +
        '" target="_blank" rel="noopener">Open</a></div></div>';
    }


    let _restVis = [];
    function paintRest() {
      const box = el["up-next"], d = el["up-next-d"], list = el["queue-rest"];
      if (!box) return;
      const n = _restVis.length;
      box.hidden = !n;
      el["up-next-n"].textContent = n + (n === 1 ? " task" : " tasks");
      if (!d._b) { d._b = 1; d.addEventListener("toggle", paintRest); }
      list.innerHTML = d.open && n ? _restVis.map(renderTaskCard).join("") : "";
      if (d.open) syncCollapsibles();
    }

    function renderQueue() {
      const q = el["queue"];
      const has = state.queue.length > 0;
      // v3.77: Prism Relay fires its focus burst when the last task leaves the queue (guarded)
      if (!has && q.childElementCount > 0) { }
      el["queue-empty"].hidden = has;
      el["queue-toolbar"].hidden = state.queue.length <= 1;
      el["queue-filterbar"].hidden = state.queue.length < 3;
      el["session-actions"].hidden = !has;

      if (has) {
        populateProjectFilter();
        renderQuickTemplates();
      } else {
        el["quick-templates"].hidden = true;
      }

      el["queue-summary"].textContent = has
        ? state.queue.length +
        (state.queue.length === 1 ? " task" : " tasks") +
        " · " +
        state.queue.filter(function (t) {
          return t.status === "Submitted";
        }).length +
        " Submitted · " +
        state.queue.filter(function (t) {
          return t.status === "Skipped";
        }).length +
        " Skipped"
        : "";

      if (!has) {
        q.innerHTML = "";
        _restVis = [];
        paintRest();
        updateSelectionUi();
        updateEmailBanner();
        return;
      }
      const visible = filteredQueue();
      if (!visible.length) {
        q.innerHTML =
          '<div class="empty-state" style="padding:24px"><p>No tasks match the current filter.</p></div>';
        _restVis = [];
      } else {
        q.innerHTML = renderTaskCard(visible[0]);
        _restVis = visible.slice(1);
      }

      paintRest();
      const firstCard = q.querySelector(".task-card");
      if (firstCard) firstCard.classList.add("is-next");

      updateSelectionUi();
      syncCollapsibles();
      updateEmailBanner();
    }

    function renderQuickTemplates() {
      const container = el["quick-templates"];
      if (!state.templates.length || !state.queue.length) {
        container.hidden = true;
        return;
      }
      container.hidden = false;

      const firstTask = state.queue[0];

      container.innerHTML = state.templates
        .map((tpl) => {
          const matches =
            firstTask &&
            (firstTask.project === tpl.project || !tpl.project) &&
            (firstTask.frames === tpl.frames || !tpl.frames) &&
            (firstTask.status === tpl.status || !tpl.status);
          const matchClass = matches ? " match" : "";
          return `<button class="tpl-chip${matchClass}" data-tpl-id="${esc(tpl.id)}" title="Apply to first task">
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>
      ${esc(tpl.name)}
    </button>`;
        })
        .join("");

      container.querySelectorAll(".tpl-chip").forEach((btn) => {
        btn.addEventListener("click", () => {
          if (!state.queue.length) return;
          applyTemplateToTask(
            state.queue[0].id,
            btn.getAttribute("data-tpl-id"),
          );
        });
      });
    }

    // ===== Phase B: learned reasons + comment snippets (synced inside config -> Drive backup) =====
    function normUsage(x) {
      const out = { r: {}, c: [], seeded: false };
      if (!x || typeof x !== "object") return out;
      out.seeded = !!x.seeded; out.dd = !!x.dd;
      if (x.r && typeof x.r === "object")
        Object.keys(x.r).slice(0, 80).forEach(function (k) {
          const v = x.r[k];
          if (v && typeof v === "object")
            out.r[k] = { n: Math.max(0, +v.n || 0), t: +v.t || 0 };
        });
      if (Array.isArray(x.c))
        x.c.slice(0, 200).forEach(function (c) {
          if (!c || typeof c.x !== "string" || !c.x.trim()) return;
          const rs = {};
          if (c.rs && typeof c.rs === "object")
            Object.keys(c.rs).forEach(function (k) { rs[k] = Math.max(0, +c.rs[k] || 0); });
          out.c.push({
            id: String(c.id || ""), x: c.x.slice(0, MAX_COMMENT), n: Math.max(0, +c.n || 0),
            t: +c.t || 0, rs: rs, p: c.p ? 1 : 0, h: c.h ? 1 : 0, u: +c.u || 0, a: c.a ? 1 : 0, au: c.au ? 1 : 0,
            m: (function () { var o = {}; if (c.m && typeof c.m === "object") Object.keys(c.m).slice(0, 40).forEach(function (k) { o[k] = c.m[k] === 1 ? 1 : 0; }); return o; })(),
            o: (function () { var o = {}; if (c.o && typeof c.o === "object") Object.keys(c.o).slice(0, 40).forEach(function (k) { var v = +c.o[k]; if (isFinite(v)) o[k] = v; }); return o; })(),
          });
        });
      return out;
    }
    const Usage = (function () {
      const KEEP = 120;
      function U() {
        const c = state.config;
        if (!c.usage || !Array.isArray(c.usage.c) || !c.usage.r) c.usage = normUsage(c.usage);
        return c.usage;
      }
      function cid(text) {
        const s = String(text).trim().toLowerCase();
        let h = 5381;
        for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
        return "c" + h.toString(36);
      }
      function keyOf(status, reason) { return status === "Skipped" ? reason || "_skip" : "_sub"; }
      function isManual(c) { return !!c.m && Object.keys(c.m).some(function (k) { return c.m[k] === 1; }); }
      function inCat(c, k) { const m = c.m && c.m[k]; return m === 1 || ((c.rs[k] || 0) > 0 && m !== 0); }
      function trim(u) {
        if (u.c.length <= KEEP) return;
        const live = u.c.filter(function (c) { return !c.h; });
        if (live.length > KEEP) {
          const evict = live.filter(function (c) { return !c.p && !isManual(c); })
            .sort(function (a, b) { return a.n - b.n || a.t - b.t; })
            .slice(0, live.length - KEEP);
          u.c = u.c.filter(function (c) { return evict.indexOf(c) === -1; });
        }
        if (u.c.length > KEEP + 40) {
          const hid = u.c.filter(function (c) { return c.h; }).sort(function (a, b) { return a.u - b.u; });
          const drop = hid.slice(0, u.c.length - (KEEP + 40));
          u.c = u.c.filter(function (c) { return drop.indexOf(c) === -1; });
        }
      }
      function add(u, reason, comment, status, when, count) {
        const now = when || Date.now(); count = count || 1;
        if (status === "Skipped" && reason) {
          const r = u.r[reason] || (u.r[reason] = { n: 0, t: 0 });
          r.n += count; r.t = Math.max(r.t, now);
        }
        const text = String(comment || "").trim().slice(0, MAX_COMMENT);
        if (!text) return;
        const id = cid(text), k = keyOf(status, reason);
        let c = u.c.find(function (x) { return x.id === id; }) || near(u, text);
        if (!c) { c = { id: id, x: text, n: 0, t: 0, rs: {}, p: 0, h: 0, u: 0, m: {} }; u.c.push(c); }
        c.n += count; c.t = Math.max(c.t, now); c.rs[k] = (c.rs[k] || 0) + count;
        if (c.m && c.m[k] === 0) { delete c.m[k]; c.u = Date.now(); }
      }
      // ---- repeats: ignore frame numbers and ranges when matching ----
      const FR = /\b(?:frames?|fr)\.?\s*[:#]?\s*\d+(?:\s*(?:-|\u2013|\u2014|to|~)\s*\d+)?/gi;
      const RANGE = /\b\d+\s*[-\u2013\u2014]\s*\d+\b(?!\s*(?:cm|mm|km|m|%))/g;
      function nkey(s) {
        const t = String(s || "").toLowerCase().replace(FR, " ").replace(RANGE, " ").replace(/(\d)\s+(cm|mm|km|m|%)/g, "$1$2")
          .replace(/[^\p{L}\p{N}%]+/gu, " ").trim();
        return t || String(s || "").trim().toLowerCase();
      }
      function clean(s) {
        const o = String(s || "").trim(); if (!FR.test(o)) { FR.lastIndex = 0; return o; } FR.lastIndex = 0;
        let t = o.replace(FR, " ").replace(RANGE, " ").replace(/\s+/g, " ").trim();
        t = t.replace(/[\s,;:\-\u2013\u2014(]+([.!?]?)$/, "$1").replace(/\s+([,.;!?])/g, "$1").trim();
        return t.length >= 6 ? t : o;
      }
      function near(u, text) {
        const k = nkey(text); if (!k) return null;
        return u.c.find(function (x) { return !x.h && nkey(x.x) === k; }) || u.c.find(function (x) { return nkey(x.x) === k; }) || null;
      }
      function dedupe() {
        const u = U(), sn = { all: 1, c: JSON.parse(JSON.stringify(u.c)) }, now = Date.now(), G = {};
        const before = u.c.filter(function (c) { return !c.h; }).length;
        u.c.forEach(function (c) { if (!c.h) (G[nkey(c.x)] = G[nkey(c.x)] || []).push(c); });
        Object.keys(G).forEach(function (k) {
          const g = G[k], best = g.slice().sort(function (a, b) { return b.n - a.n || b.t - a.t; })[0], txt = best.x;
          if (g.length < 2 && txt === best.x) return;
          const nid = cid(txt); let tg = u.c.find(function (x) { return x.id === nid; });
          if (!tg) { tg = { id: nid, x: txt, n: 0, t: 0, rs: {}, p: 0, h: 0, u: 0, a: 1, au: 1, m: {} }; u.c.push(tg); }
          else if (g.indexOf(tg) === -1) { tg.n = 0; tg.t = 0; tg.rs = {}; tg.m = {}; tg.p = 0; tg.au = 1; tg.a = 1; }
          const mine = g.indexOf(tg) !== -1;
          const stat = mine ? g.filter(function (c) { return c !== tg; }) : g;
          const all = mine ? [tg].concat(stat) : stat;
          tg.h = 0; tg.x = txt;
          stat.forEach(function (c) {
            tg.n += c.n; tg.t = Math.max(tg.t, c.t);
            Object.keys(c.rs).forEach(function (r) { tg.rs[r] = (tg.rs[r] || 0) + c.rs[r]; });
            c.h = 1; c.u = now;
          });
          all.forEach(function (c) {
            Object.keys(c.m || {}).forEach(function (r) { if (c.m[r] === 1) tg.m[r] = 1; else if (tg.m[r] === undefined) tg.m[r] = 0; });
          });
          tg.p = all.some(function (c) { return c.p; }) ? 1 : 0;
          tg.au = all.every(function (c) { return c.au; }) ? 1 : 0;
          tg.a = all.every(function (c) { return c.a; }) ? 1 : 0;
          tg.u = now;
        });
        const after = u.c.filter(function (c) { return !c.h; }).length;
        if (u.c.length) u.dd = true;
        persistConfig();
        return { n: Math.max(0, before - after), sn: sn };
      }
      function dedupeOnce() { const u = U(); if (u.dd) return null; seed(); return dedupe(); }
      function restoreAll(sn) {
        const u = U(), now = Date.now(); u.c = sn.c.map(function (c) { c.u = now; return c; }); u.dd = true; persistConfig();
      }
      function seed() {
        const u = U();
        if (u.seeded || !state.logEntries.length) return;
        state.logEntries.forEach(function (e) {
          if (!e || e.syncStatus === "Voided") return;
          add(u, e.skipExplanation, e.comment, e.status, Date.parse(e.loggedAtISO || e.startISO) || 0, 1);
        });
        u.seeded = true; trim(u); persistConfig();
      }
      function record(reason, comment, status) {
        const u = U(), was = u.seeded; seed();
        if (!was && u.seeded) return; // seeding already counted this just-logged entry
        add(u, reason, comment, status, Date.now(), 1);
        trim(u); persistConfig();
      }
      function topReasons(n) {
        seed();
        const r = U().r;
        return Object.keys(r).filter(function (k) { return SKIP_REASONS.indexOf(k) !== -1 && r[k].n > 0; })
          .sort(function (a, b) { return r[b].n - r[a].n || r[b].t - r[a].t; }).slice(0, n);
      }
      function chipsFor(t, n) {
        seed(); autoSort();
        const k = keyOf(t.status, t.skipReason);
        const live = U().c.filter(function (c) { return !c.h; });
        const rank = rankIn(k);
        const mine = live.filter(function (c) { return inCat(c, k); }).sort(rank);
        
        return mine.slice(0, n || 5);
      }
      function byId(id) { return U().c.find(function (c) { return c.id === id; }); }
      function setFlag(id, f) {
        const c = byId(id); if (!c) return;
        c[f] = c[f] ? 0 : 1; c.u = Date.now(); persistConfig();
      }
      function suggest(text, t) {
        const q = text.toLowerCase();
        if (q.length < 2) return "";
        const k = keyOf(t.status, t.skipReason);
        let best = null;
        U().c.forEach(function (c) {
          if (c.h || c.x.length <= text.length || c.x.toLowerCase().indexOf(q) !== 0) return;
          if (!best || (c.rs[k] || 0) > (best.rs[k] || 0) || ((c.rs[k] || 0) === (best.rs[k] || 0) && c.n > best.n)) best = c;
        });
        return best ? best.x : "";
      }
      function merge(a, b) {
        const x = normUsage(a), y = normUsage(b), out = { r: {}, c: [], seeded: x.seeded || y.seeded, dd: x.dd && y.dd };
        [x, y].forEach(function (src) {
          Object.keys(src.r).forEach(function (k) {
            const o = out.r[k] || (out.r[k] = { n: 0, t: 0 });
            o.n = Math.max(o.n, src.r[k].n); o.t = Math.max(o.t, src.r[k].t);
          });
          src.c.forEach(function (c) {
            const o = out.c.find(function (z) { return z.id === c.id; });
            if (!o) { out.c.push(JSON.parse(JSON.stringify(c))); return; }
            o.n = Math.max(o.n, c.n); o.t = Math.max(o.t, c.t);
            Object.keys(c.rs).forEach(function (k) { o.rs[k] = Math.max(o.rs[k] || 0, c.rs[k]); });
            if (c.u > o.u) { o.p = c.p; o.h = c.h; o.o = JSON.parse(JSON.stringify(c.o || {})); o.m = JSON.parse(JSON.stringify(c.m || {})); o.au = c.au || 0; o.a = c.a || o.a || 0; o.u = c.u; }
          });
        });
        trim(out);
        return out;
      }
      function kwFind(re) { return SKIP_REASONS.filter(function (r) { return re.test(r); })[0] || ""; }
      let KW = null;
      function kwTable() {
        if (KW) return KW;
        KW = [
          [kwFind(/not a freeway/i), /not (a )?(free|high)way|surface street|city street|no freeway|urban road/],
          [kwFind(/this is freeway/i), /freeway|highway|motorway|interstate/],
          [kwFind(/projection/i), /projection|misalign|overlay|camera (offset|shift)|not aligned/],
          [kwFind(/vertical/i), /vertical|up[ \/-]?down|z[- ]?shift|floating|sinking|above the road|below the road|height/],
          [kwFind(/horizontal/i), /horizontal|sideways|lateral|left[ \/-]?right|shift(ing|ed)? (to the )?(left|right)/],
          [kwFind(/mismatch/i), /mismatch|long[_ ]?front|long[_ ]?rear|between (the )?sensors/],
          [kwFind(/degraded/i), /degrad|sparse|weak return|noisy|low return|dropout|missing points|few points/],
          [kwFind(/rolling/i), /roll(ing|ed)?\b|tilt|bank(ed|ing)?\b/],
          [kwFind(/blurry/i), /blur|out of focus|unclear image|dirty lens|foggy/],
          [kwFind(/crater/i), /crater|pothole|sinkhole|hole in/],
          [kwFind(/distorted/i), /distort|warp|bent|skew|stretch/],
          [kwFind(/3d map issue/i), /3d map|map issue|map error|missing map|map data|map is/]
        ].filter(function (x) { return x[0]; });
        return KW;
      }
      function kwPick(text) { const t = String(text || "").toLowerCase(), tb = kwTable(); for (let i = 0; i < tb.length; i++) if (tb[i][1].test(t)) return tb[i][0]; return ""; }
      // comments that sit under no reason and were never touched by the user get filed by keyword, once
      function autoSort() {
        seed(); const u = U(); let n = 0;
        u.c.forEach(function (c) {
          if (c.h || c.a || (c.m && Object.keys(c.m).length) || catsOf(c).length) return;
          const k = kwPick(c.x); c.a = 1;
          if (k) { c.m = c.m || {}; c.m[k] = 1; c.au = 1; c.u = Date.now(); n++; }
        });
        if (n) persistConfig();
        return n;
      }
      function snap(id) { const c = byId(id); return c ? { id: id, m: JSON.parse(JSON.stringify(c.m || {})), h: c.h, p: c.p, au: c.au || 0 } : null; }
      function restore(sn) { if (!sn) return; if (sn.all) return restoreAll(sn); const c = byId(sn.id); if (!c) return; c.m = sn.m; c.h = sn.h; c.p = sn.p; c.au = sn.au; touch(c); }
      function all() { seed(); return U().c.filter(function (c) { return !c.h; }); }
      function realKey(k) { return k === "_sub" || SKIP_REASONS.indexOf(k) !== -1; }
      function catsOf(c) { return Object.keys(Object.assign({}, c.rs, c.m)).filter(function (k) { return realKey(k) && inCat(c, k); }); }
      function list(k) { return all().filter(function (c) { return inCat(c, k); }).sort(rankIn(k)); }
      // your own order wins (pinned first); comments you never ordered fall back to most used
      function rankIn(k) {
        return function (a, b) {
          const x = a.o && a.o[k], y = b.o && b.o[k], hx = x !== undefined, hy = y !== undefined;
          return (b.p - a.p) || (hx && hy ? x - y : hx ? -1 : hy ? 1 : 0) || ((b.rs[k] || 0) - (a.rs[k] || 0)) || (b.n - a.n) || (b.t - a.t);
        };
      }
      function setOrder(k, ids) {
        const now = Date.now(); ids.forEach(function (id, i) { const c = byId(id); if (!c) return; c.o = c.o || {}; c.o[k] = i; c.u = now; }); persistConfig();
      }
      function move(id, k, dir) {
        const ids = list(k).map(function (c) { return c.id; }), i = ids.indexOf(id), j = i + dir;
        if (i < 0 || j < 0 || j >= ids.length) return false;
        ids.splice(j, 0, ids.splice(i, 1)[0]); setOrder(k, ids); return true;
      }
      function moveTo(id, k, beforeId) {
        const ids = list(k).map(function (c) { return c.id; }).filter(function (x) { return x !== id; }), j = ids.indexOf(beforeId);
        if (j < 0) return false; ids.splice(j, 0, id); setOrder(k, ids); return true;
      }
      function uses(k) { const r = U().r[k]; return r ? r.n : 0; }
      function touch(c) { c.u = Date.now(); persistConfig(); }
      function assign(id, k, from) { const c = byId(id); if (!c) return; c.m = c.m || {}; c.m[k] = 1; c.au = 0; if (from && from !== k) c.m[from] = 0; touch(c); }
      function unassign(id, k) { const c = byId(id); if (!c) return; c.m = c.m || {}; c.m[k] = 0; c.au = 0; touch(c); }
      function addManual(text, k) {
        const t = String(text || "").trim().slice(0, MAX_COMMENT); if (!t) return null;
        const u = U(), id = cid(t); let c = u.c.find(function (x) { return x.id === id; }) || near(u, t);
        if (!c) { c = { id: id, x: t, n: 0, t: Date.now(), rs: {}, p: 0, h: 0, u: 0, m: {} }; u.c.push(c); }
        c.h = 0; c.m = c.m || {}; c.m[k] = 1; touch(c); return c;
      }
      function remove(id) { const c = byId(id); if (!c) return; c.h = 1; touch(c); }
      return { move: move, moveTo: moveTo, record: record, topReasons: topReasons, chipsFor: chipsFor, byId: byId, setFlag: setFlag, suggest: suggest, merge: merge, seed: seed, autoSort: autoSort, snap: snap, restore: restore, all: all, catsOf: catsOf, list: list, uses: uses, inCat: inCat, assign: assign, unassign: unassign, addManual: addManual, remove: remove, dedupe: dedupe, dedupeOnce: dedupeOnce, nkey: nkey };
    })();
    function reasonCat(r) {
      return /lidar/i.test(r) ? "lidar" : /camera/i.test(r) ? "camera" : /\bmap\b/i.test(r) ? "map" : "other";
    }
    const REASON_ALIAS = {
      "Not a freeway": "Not freeway",
      "Camera Projection Issue": "Cam projection",
      "Lidar point shifting vertically": "Lidar vertical",
      "Lidar point shifting horizontally": "Lidar horizontal",
      "Lidar Points mismatch between sensors of gt_long_front and gt_long_rear": "Lidar mismatch",
      "Degraded Lidar Return": "Degraded lidar",
      "Lidar points are rolling": "Lidar rolling",
      "Camera Blurry Issue": "Cam blurry",
      "Presence of a crater": "Crater",
      "3D Map Issue": "3D map issue",
      "Distorted 3D Map": "Distorted map",
      "This is Freeway (Urban Labeling)": "Is freeway",
    };
    function aliasLabel(l, max) {
      l = String(l);
      const a = REASON_ALIAS[l] || l;
      return a.length > max ? a.slice(0, max - 1) + "…" : a;
    }
    function shortTxt(t, n) { t = String(t); return t.length > n ? t.slice(0, n - 1) + "…" : t; }
    function applyCommentText(t, text) {
      const cur = String(t.comment || "");
      if (!cur.trim()) t.comment = text;
      else if (cur.toLowerCase().indexOf(text.toLowerCase()) === -1)
        t.comment = cur.replace(/[\s;]+$/, "") + "; " + text;
      t.comment = t.comment.slice(0, MAX_COMMENT);
      t.commentOpen = true;
      if (t.errors) delete t.errors.comment;
    }
    // Smart search: words in any order, initials ("cp"), prefix > word-start > anywhere
    function scoreOpt(txt, q) {
      q = q.trim().toLowerCase();
      if (!q) return 1;
      const lt = txt.toLowerCase(), tw = lt.split(/[^a-z0-9]+/).filter(Boolean);
      const words = q.split(/\s+/);
      let score = 0, ok = true;
      words.forEach(function (w) {
        if (lt.indexOf(w) === 0) score += 6;
        else if (tw.some(function (x) { return x.indexOf(w) === 0; })) score += 4;
        else if (lt.indexOf(w) !== -1) score += 2;
        else ok = false;
      });
      if (ok) return score;
      const ini = tw.map(function (w) { return w[0]; }).join("");
      if (words.length === 1 && q.length >= 2 && ini.indexOf(q) !== -1) return ini.indexOf(q) === 0 ? 3 : 1;
      return 0;
    }
    function hlText(txt, q) {
      const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
      if (!words.length) return esc(txt);
      const re = new RegExp("(" + words.map(function (w) { return w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }).join("|") + ")", "ig");
      return txt.split(re).map(function (part, i) { return i % 2 ? "<mark>" + esc(part) + "</mark>" : esc(part); }).join("");
    }
    function filterSelect(wrap, q) {
      const box = wrap.querySelector(".custom-select-options");
      const kids = Array.prototype.slice.call(box.children);
      kids.forEach(function (k, i) { if (k.__i === undefined) k.__i = i; });
      const opts = kids.filter(function (k) { return k.classList.contains("custom-select-option"); });
      opts.forEach(function (o) {
        const txt = o.getAttribute("data-value");
        const tgt = o.querySelector(".cs-t");
        if (tgt) tgt.innerHTML = q.trim() ? hlText(txt, q) : esc(txt);
      });
      if (!q.trim()) {
        kids.sort(function (a, b) { return a.__i - b.__i; }).forEach(function (k) { k.style.display = ""; box.appendChild(k); });
      } else {
        kids.forEach(function (k) { if (!k.classList.contains("custom-select-option")) k.style.display = "none"; });
        const scored = opts.map(function (o) { return { o: o, s: o.hasAttribute("data-top") ? 0 : scoreOpt(o.getAttribute("data-value"), q) }; });
        scored.forEach(function (x) { x.o.style.display = x.s > 0 ? "" : "none"; });
        scored.filter(function (x) { return x.s > 0; }).sort(function (a, b) { return b.s - a.s || a.o.__i - b.o.__i; })
          .forEach(function (x) { box.appendChild(x.o); });
      }
      hlFirst(wrap);
    }
    function visOpts(wrap) {
      return Array.prototype.filter.call(wrap.querySelectorAll(".custom-select-option"), function (o) { return o.style.display !== "none"; });
    }
    function hlFirst(wrap) {
      wrap.querySelectorAll(".custom-select-option.hl").forEach(function (o) { o.classList.remove("hl"); });
      const v = visOpts(wrap);
      if (v[0]) v[0].classList.add("hl");
    }
    function hlMove(wrap, d) {
      const v = visOpts(wrap); if (!v.length) return;
      let i = v.findIndex(function (o) { return o.classList.contains("hl"); });
      v.forEach(function (o) { o.classList.remove("hl"); });
      i = (i + d + v.length) % v.length;
      v[i].classList.add("hl");
      try { v[i].scrollIntoView({ block: "nearest" }); } catch (e) { }
    }
    let kbPickFocusComment = false;

    function getRecentProjects() {
      const r = state.config.recentProjects || [];
      return r
        .filter(function (p) {
          return PROJECTS.indexOf(p) !== -1;
        })
        .slice(0, 5);
    }
    function bumpRecentProject(p) {
      if (!p || PROJECTS.indexOf(p) === -1) return;
      let r = (state.config.recentProjects || []).filter(function (x) {
        return x !== p;
      });
      r.unshift(p);
      state.config.recentProjects = r.slice(0, 5);
      persistConfig();
    }
    // Removed old native select dropdown functions (replaced by custom-select)

    function renderTaskCard(t) {
      const errors = t.errors || {};
      const hasErrors = Object.keys(errors).length > 0;
      const wf =
        hasErrors && t.workflow === "queued" ? "invalid" : t.workflow;
      const wfLabel = {
        queued: "Queued",
        copied: "Copied",
        logged: "Logged",
        invalid: "Check fields",
      }[wf];
      const o = objectsValue(t);
      const objDisplay = t.objects === "" ? "" : String(t.objects);
      const isSkip = t.status === "Skipped";
      const miss = [];
      if (!t.frames) miss.push("frames");
      if (!t.project) miss.push("project");
      if (isSkip ? !t.skipReason : !o.ok) miss.push(isSkip ? "skipReason" : "objects");
      const showFP = !!t.fpOpen || !t.frames || !t.project || !!errors.frames || !!errors.project || !!t.framesAssumed || !!t.framesUnsupported || !!t.projectUnknown;
      const lbl = function (name, key) {
        const e = errors[key];
        return "<span class='mini-label lbl-row'><span>" + name + "</span>" +
          (e ? '<span class="lbl-tag bad">' + esc(e) + "</span>" : miss.indexOf(key) >= 0 ? '<span class="lbl-tag need">Needed</span>' : "") + "</span>";
      };
      const bad = function (key) { return errors[key] ? " is-bad" : miss.indexOf(key) >= 0 ? " is-need" : ""; };
      const badgeLabel = wf === "queued" ? (miss.length ? "Needs " + miss.length : "Ready") : wfLabel;
      let html = "";
      html +=
        '<article class="task-card glass' +
        (state.selected.has(t.id) ? " selected" : "") +
        (t.scanWarn ? " scan-warn" : "") +
        (t.status === "Skipped" && !t.skipReason ? " needs-reason" : " is-ready") +
        '" data-st="' + esc(t.status || "") + '" data-id="' +
        esc(t.id) +
        '">';
      html += '<div class="tc-head">';
      html +=
        '<span class="drag-handle" data-action="drag" aria-hidden="true">' +
        li("grip", 14) +
        "</span>";
      html +=
        '<input type="checkbox" data-action="select" ' +
        (state.selected.has(t.id) ? "checked" : "") +
        ' aria-label="Select task ' +
        esc(t.taskId) +
        '" />';
      html +=
        '<span class="tc-ident"><span class="tc-id">' +
        esc(t.taskId) +
        "</span>";
      html +=
        '<span class="tc-proj" title="' +
        esc(t.project || t.rawProject) +
        '">' +
        esc(t.display || t.project || "Unknown project") +
        "</span></span>";
      html +=
        '<span class="badge" data-wf="' +
        wf +
        '"' + (wf === "queued" && !miss.length ? ' data-ready="1"' : "") + '>' +
        esc(badgeLabel) +
        "</span>";
      html += '<span class="tc-actions">';
      html +=
        '<button class="icon-btn" data-action="collapse" aria-label="' +
        (t.collapsed ? "Expand" : "Collapse") +
        " task " +
        esc(t.taskId) +
        '" aria-expanded="' +
        !t.collapsed +
        '">' +
        li(t.collapsed ? "right" : "down", 14) +
        "</button>";
      html +=
        '<button class="icon-btn" data-action="toggle-menu" aria-label="More actions" aria-haspopup="true">' +
        li("more", 16) +
        "</button>";
      html +=
        '<button class="icon-btn" data-action="remove" aria-label="Remove task ' +
        esc(t.taskId) +
        '">' +
        li("x", 14) +
        "</button>";
      html += "</span>";
      html += '<div class="tc-menu" role="menu">';
      html +=
        '<button type="button" role="menuitem" data-action="move-up">' +
        li("up", 14) +
        "Move up</button>";
      html +=
        '<button type="button" role="menuitem" data-action="move-down">' +
        li("dn", 14) +
        "Move down</button>";
      html += '<div class="tc-menu-sep"></div>';
      html +=
        '<button type="button" role="menuitem" data-action="duplicate">' +
        li("copy", 14) +
        "Duplicate</button>";
      html += "</div></div>";

      html +=
        '<div class="collapsible' +
        (t.collapsed ? "" : " open") +
        '" data-collapsible="' +
        esc(t.id) +
        '">';
      html += '<div class="collapsible-inner"><div class="tc-body">';

      if (t.scanNote) html += '<div class="tc-scan-note' + (t.scanWarn ? " warn" : "") + '">' + li("copy", 12) + "<span>" + esc(t.scanNote) + "</span></div>";
      html += '<div class="tc-url-row">';
      if (t.editingUrl) {
        html +=
          '<div class="tc-url-edit"><input class="text-input" style="flex:1;min-width:0;font-size:12px" data-role="url-edit" value="' +
          esc(t.urlDraft) +
          '" aria-label="Edit task URL" />' +
          '<button class="btn tiny primary" data-action="url-save" type="button">Save</button>' +
          '<button class="btn tiny ghost" data-action="url-cancel" type="button">Cancel</button></div>';
      } else {
        html +=
          '<span class="tc-url" title="' +
          esc(t.url) +
          '">' +
          esc(shortUrl(t.url, 80)) +
          "</span>";
        html +=
          '<a class="btn tiny ghost" href="' +
          esc(t.url) +
          '" target="_blank" rel="noopener" data-action="open-task">Open</a>';
        html +=
          '<button class="btn tiny ghost" data-action="url-edit" type="button">Edit</button>';
      }
      html += "</div>";
      if (errors.url)
        html += '<div class="inline-error">' + esc(errors.url) + "</div>";

      if (showFP) {
      html += '<div class="grid-2">';
      html +=
        "<div>" + lbl("# of Frame", "frames") + "<select class='select-input" + bad("frames") + "' data-role='frames' aria-label='Frame count'>";
      html +=
        '<option value=""' +
        (t.frames ? "" : " selected") +
        " disabled>Choose…</option>";
      FRAMES.forEach(function (f) {
        html +=
          '<option value="' +
          esc(f) +
          '"' +
          (t.frames === f ? " selected" : "") +
          ">" +
          esc(f) +
          "</option>";
      });
      html += "</select>";
      if (t.framesAssumed)
        html +=
          '<div class="field-hint" style="color:var(--warning)">100 Frames assumed.</div>';
      if (t.framesUnsupported)
        html +=
          '<div class="field-hint" style="color:var(--warning)">Unsupported frame count.</div>';
      html += "</div>";
      html += "<div>" + lbl("Project", "project");
      html += '<div class="custom-select' + bad("project") + '" data-role="project">';
      html +=
        '<div class="custom-select-trigger" tabindex="0" role="button" aria-haspopup="listbox"><span class="custom-select-value">' +
        (t.project ? esc(t.project) : "Choose exact project…") +
        '</span><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m6 9 6 6 6-6"/></svg></div>';
      html += '<div class="custom-select-menu" hidden>';
      html +=
        '<input type="text" class="custom-select-search" placeholder="Search projects..." autocomplete="off">';
      html += '<div class="custom-select-options">';
      const recents = getRecentProjects();
      if (recents.length) {
        html += '<div class="custom-select-group">Recent</div>';
        recents.forEach(function (p) {
          html +=
            '<div class="custom-select-option' +
            (t.project === p ? " selected" : "") +
            '" data-value="' +
            esc(p) +
            '">' +
            esc(p) +
            "</div>";
        });
      }
      html += '<div class="custom-select-group">All projects</div>';
      PROJECTS.forEach(function (p) {
        html +=
          '<div class="custom-select-option' +
          (t.project === p ? " selected" : "") +
          '" data-value="' +
          esc(p) +
          '">' +
          esc(p) +
          "</div>";
      });
      html += "</div></div></div>";
      if (t.projectUnknown)
        html +=
          '<div class="field-hint" style="color:var(--warning)">URL project not recognised.</div>';
      html += "</div>";
      html += "</div>";
      if (t.fpOpen && t.frames && t.project) html += '<div class="tc-sum"><button class="btn ghost tiny" type="button" data-action="fp-edit">Hide</button></div>';
      } else {
        html += '<div class="tc-sum"><span class="sum-chip">' + esc(t.frames) + '</span><span class="sum-chip" title="' + esc(t.project) + '">' + esc(t.display || t.project) + '</span><span class="sum-chip dim" title="Task type">' + esc(state.config.taskType || DEFAULT_TASK_TYPE) + '</span><button class="btn ghost tiny" type="button" data-action="fp-edit">Change</button></div>';
      }

      const skipMode = t.status === "Skipped";
      if (skipMode) html += '<div class="skip-split"><div class="skip-l">';
      html += '<div class="grid-2">';
      html +=
        "<div><span class='mini-label'>Task Status</span><div class='segmented' role='group' aria-label='Task status'>";
      html +=
        '<button class="seg-btn" type="button" data-action="status" data-value="Submitted" aria-pressed="' +
        (t.status === "Submitted") +
        '">Submitted</button>';
      html +=
        '<button class="seg-btn" type="button" data-action="status" data-value="Skipped" aria-pressed="' +
        (t.status === "Skipped") +
        '">Skipped</button>';
      html += "</div></div>";
      html += "<div>";
      if (t.status === "Submitted") {
        html +=
          lbl("# of Objects", "objects") + '<div class="stepper' + bad("objects") + '">';
        html +=
          '<button class="step-btn" type="button" data-action="obj-dec" aria-label="Decrease objects" ' +
          (o.ok && o.n <= 0 ? "disabled" : "") +
          ">−</button>";
        html +=
          '<input class="text-input step-input" type="text" inputmode="numeric" autocomplete="off" data-role="objects" value="' +
          esc(objDisplay) +
          '" aria-label="Number of objects" />';
        html +=
          '<button class="step-btn" type="button" data-action="obj-inc" aria-label="Increase objects">+</button>';
        html +=
          '<button class="chip" type="button" data-action="obj-chip" data-delta="5">+5</button>';
        html +=
          '<button class="chip" type="button" data-action="obj-chip" data-delta="10">+10</button></div>';
      } else {
        html +=
          lbl("Skip reason", "skipReason");
        html += '<div class="custom-select' + bad("skipReason") + '" data-role="skipreason">';
        html +=
          '<div class="custom-select-trigger" tabindex="0" role="button" aria-haspopup="listbox"><span class="custom-select-value">' +
          (t.skipReason ? esc(t.skipReason) : "Choose a reason…") +
          '</span><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m6 9 6 6 6-6"/></svg></div>';
        html += '<div class="custom-select-menu" hidden>';
        html +=
          '<input type="text" class="custom-select-search" placeholder="Search reasons..." autocomplete="off">';
        html += '<div class="custom-select-options">';
        const topR = Usage.topReasons(5);
        if (topR.length) {
          html += '<div class="custom-select-group">Your top</div>';
          topR.forEach(function (r, i) {
            html +=
              '<div class="custom-select-option' +
              (t.skipReason === r ? " selected" : "") +
              '" data-top="1" data-rank="' + (i + 1) + '" data-value="' + esc(r) + '">' +
              '<span class="cs-key">' + (i + 1) + '</span><i class="rdot" data-c="' + reasonCat(r) + '"></i>' +
              '<span class="cs-t">' + esc(r) + "</span></div>";
          });
          html += '<div class="custom-select-group">All reasons</div>';
        }
        SKIP_REASONS.forEach(function (r) {
          html +=
            '<div class="custom-select-option' +
            (t.skipReason === r ? " selected" : "") +
            '" data-value="' + esc(r) + '">' +
            '<i class="rdot" data-c="' + reasonCat(r) + '"></i><span class="cs-t">' + esc(r) + "</span></div>";
        });
        html += "</div></div></div>";
        const chipR = topR.length ? topR : SKIP_REASONS.slice(0, 5);
        {
          html += '<div class="reason-chips" role="group" aria-label="Top reasons">';
          chipR.forEach(function (r) {
            html += '<button type="button" class="rc' + (t.skipReason === r ? " active" : "") + '" aria-pressed="' + (t.skipReason === r) + '" data-action="reason-chip" data-value="' + esc(r) + '" title="' + esc(r) + '"><i class="rdot" data-c="' + reasonCat(r) + '"></i>' + esc(shortTxt(r, 34)) + "</button>";
          });
          html += '<button type="button" class="rc" data-action="reason-more">More…</button></div>';
        }
      }
      html += "</div></div>";
      if (skipMode) html += "</div>";

      html += skipMode ? '<div class="skip-r">' : "<div>";
      const cmChips = Usage.chipsFor(t, skipMode ? 3 : 5);
      if (!t.commentOpen && !t.comment) {
        html +=
          '<button class="btn ghost tiny" type="button" data-action="comment-open">+ Add comment</button>';
        if (cmChips.length)
          html +=
            ' <button class="btn ghost tiny" type="button" data-action="cm-use" data-cid="' + esc(cmChips[0].id) + '" title="' + esc(cmChips[0].x) + '">Use: “' + esc(shortTxt(cmChips[0].x, 36)) + "”</button>";
      } else {
        html +=
          '<span class="mini-label">Comment <span style="color:var(--muted)">(optional, ' +
          MAX_COMMENT +
          " max)</span></span>";
        if (cmChips.length) {
          html += '<div class="cm-chips" role="group" aria-label="Saved comments">';
          cmChips.forEach(function (c, i) {
            html +=
              '<span class="cm-chip" data-first="' + (i === 0 ? 1 : 0) + '" data-pin="' + c.p + '">' +
              '<button type="button" class="cm-use" data-action="cm-use" data-cid="' + esc(c.id) + '" title="' + esc(c.x) + ' (Alt+Shift+' + (i + 1) + ')">' + esc(shortTxt(c.x, 48)) + "</button>" +
              '<button type="button" class="cm-mini cm-pin" data-action="cm-pin" data-cid="' + esc(c.id) + '" aria-label="Pin snippet" title="Pin">★</button>' +
              '<button type="button" class="cm-mini" data-action="cm-hide" data-cid="' + esc(c.id) + '" aria-label="Hide snippet" title="Hide">×</button></span>';
          });
          html += "</div>";
        }
        html +=
          '<textarea class="textarea-input" data-role="comment" maxlength="' +
          MAX_COMMENT +
          '" rows="2" placeholder="Optional note…" aria-label="Comment">' +
          esc(t.comment) +
          "</textarea>";
        html +=
          '<div class="field-hint" style="display:flex;justify-content:space-between;gap:8px"><span class="cm-suggest" data-role="cm-suggest"></span><span><span data-role="comment-count">' +
          (t.comment || "").length +
          "</span>/" +
          MAX_COMMENT +
          "</span></div>";
        if (errors.comment)
          html +=
            '<div class="inline-error">' + esc(errors.comment) + "</div>";
      }
      html += "</div>";
      if (skipMode) html += "</div>";

      if (t.editingTimes) {
        html += '<div class="times-row" style="gap:8px">';
        html +=
          '<span class="time-chip"><span class="t-label">Start</span><input class="text-input" type="time" data-role="start-edit" value="' +
          esc(t.startDraft || isoToTimeStr(t.startISO)) +
          '" style="width:auto;min-height:32px;font-size:13px" /></span>';
        html += '<span class="time-arrow">→</span>';
        html +=
          '<span class="time-chip"><span class="t-label">End</span><input class="text-input" type="time" data-role="end-edit" value="' +
          esc(t.endDraft || isoToTimeStr(t.endISO)) +
          '" style="width:auto;min-height:32px;font-size:13px" /></span>';
        html += '<span class="times-actions">';
        html +=
          '<button class="btn primary tiny" type="button" data-action="times-save">Save</button>';
        html +=
          '<button class="btn ghost tiny" type="button" data-action="times-now">Continue from last</button>';
        html +=
          '<button class="btn ghost tiny" type="button" data-action="times-cancel">Cancel</button>';
        html += "</span></div>";
      } else {
        html += '<div class="times-row">';
        html +=
          '<span class="time-chip"><span class="t-label">Start</span><span class="t-value" data-role="start">' +
          esc(fmtTime12(Date.parse(t.startISO || 0))) +
          "</span></span>";
        html += '<span class="time-arrow">→</span>';
        html +=
          '<span class="time-chip"><span class="t-label">End</span><span class="t-value" data-role="end">' +
          esc(fmtTime12(Date.parse(t.endISO || 0))) +
          "</span></span>";
        html += t.frozen
          ? '<span class="frozen-tag">Frozen</span>'
          : '<span class="frozen-tag" style="color:var(--muted);background:color-mix(in srgb,var(--text) 4%,transparent);border-color:var(--glass-line-soft)">Open</span>';
        html += '<span class="times-actions">';
        html +=
          '<button class="btn ghost tiny" type="button" data-action="times-edit">Edit times</button>';
        if (t.frozen)
          html +=
            '<button class="btn ghost tiny" type="button" data-action="recalc">Recalculate</button>';
        html += "</span></div>";
        if (errors.times)
          html += '<div class="inline-error">' + esc(errors.times) + "</div>";
      }

      html += '<div class="tc-primary-actions">';
      html +=
        '<button class="btn tiny" type="button" data-action="copy-bookmarklet" title="Copy the form values only">Copy</button>';
      html +=
        '<button class="btn primary tiny" type="button" data-action="copy-log" title="Copy the form values, then log this task" ' +
        (t.inflight ? "disabled" : "") +
        ">Copy &amp; Log</button>";
      html +=
        '<button class="btn tiny" type="button" data-action="mark-logged" title="Log without copying" ' +
        (t.inflight ? "disabled" : "") +
        ">" +
        (t.inflight
          ? '<span class="spinner" aria-hidden="true"></span> Saving…'
          : "Log") +
        "</button>";
      html += "</div>";

      html += '<div class="copy-panel">';
      html +=
        '<div class="copy-head"><button class="btn ghost tiny" type="button" data-action="copy-toggle" aria-expanded="' +
        t.copyOpen +
        '">' +
        (t.copyOpen ? "Hide form values" : "Show form values") +
        "</button>";
      html += '<span class="copy-head-title">Copy-assist</span></div>';
      html +=
        '<div class="collapsible' +
        (t.copyOpen ? " open" : "") +
        '" data-copy-collapsible="' +
        esc(t.id) +
        '"><div class="collapsible-inner">';
      html += '<div class="copy-actions">';
      html +=
        '<button class="btn tiny" type="button" data-action="copy-all">Copy all</button>';
      if (state.templates.length) {
        html +=
          '<select class="select-input" data-action="apply-template" aria-label="Apply template"><option value="">Apply template…</option>';
        state.templates.forEach(function (tpl) {
          html +=
            '<option value="' +
            esc(tpl.id) +
            '">' +
            esc(tpl.name) +
            "</option>";
        });
        html += "</select>";
      }
      html +=
        '<button class="btn tiny ghost" type="button" data-action="save-template">Save as template</button>';
      html +=
        '<a class="btn tiny ghost" href="' +
        FORM_URL +
        '" target="_blank" rel="noopener" data-action="open-form">Open form</a>';
      if (
        state.config.prefill.baseUrl &&
        Object.keys(state.config.prefill.ids || {}).length
      ) {
        const prefillUrl = buildPrefillUrl(t);
        if (prefillUrl)
          html +=
            '<a class="btn tiny ghost" href="' +
            esc(prefillUrl) +
            '" target="_blank" rel="noopener" data-action="open-prefill">Open prefilled</a>';
      }
      html += "</div>";
      html += '<div class="copy-rows">';
      formRows(t).forEach(function (row) {
        const cls = ["copy-row"];
        if (row.highlight) cls.push("copy-row--key");
        if (row.disabled) cls.push("copy-row--off");
        if (row.sub) cls.push("copy-sub");
        if (row.isEmptyEmail) cls.push("copy-row--empty-email");
        html += '<div class="' + cls.join(" ") + '">';
        html += '<span class="copy-label">' + esc(row.label) + "</span>";
        html +=
          '<span class="copy-value" title="' +
          esc(row.value) +
          '">' +
          esc(row.value || "—") +
          "</span>";
        const labelAttr = row.isEmptyEmail
          ? "Copy Email — click to open Settings"
          : "Copy " + row.label;
        html +=
          '<button class="btn tiny copy-btn" type="button" data-action="copy" data-copy-key="' +
          esc(row.key) +
          '"' +
          (row.disabled ? " disabled" : "") +
          ' aria-label="' +
          esc(labelAttr) +
          '">Copy</button>';
        html += "</div>";
      });
      html += "</div>";
      if (state.messages.indexOf("email-reminder") === -1) {
        html +=
          '<div class="reminder" data-role="email-reminder"><span>Tick “Record email” in the form.</span><button class="btn ghost tiny" type="button" data-action="dismiss-reminder">Got it</button></div>';
      }
      html +=
        '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">';
      html +=
        '<button class="btn ghost tiny" type="button" data-action="copy-open-form">Copy all &amp; open form</button>';
      html += "</div>";
      html += "</div></div></div>";
      html += "</div></div>";
      html += "</article>";
      return html;
    }

    function syncCollapsibles() {
      document
        .querySelectorAll("[data-collapsible]")
        .forEach(function (node) {
          const t = state.queue.find(function (x) {
            return x.id === node.getAttribute("data-collapsible");
          });
          if (t) node.classList.toggle("open", !t.collapsed);
        });
      document
        .querySelectorAll("[data-copy-collapsible]")
        .forEach(function (node) {
          const t = state.queue.find(function (x) {
            return x.id === node.getAttribute("data-copy-collapsible");
          });
          if (t) node.classList.toggle("open", !!t.copyOpen);
        });
    }
    function updateCardDerived(taskId) {
      const t = state.queue.find(function (x) {
        return x.id === taskId;
      });
      if (!t) return;
      const card = document.querySelector(
        '.task-card[data-id="' + CSS.escape(taskId) + '"]',
      );
      if (!card) return;
      const startNode = card.querySelector('[data-role="start"]');
      const endNode = card.querySelector('[data-role="end"]');
      if (startNode && t.startISO)
        startNode.textContent = fmtTime12(Date.parse(t.startISO));
      if (endNode && t.endISO)
        endNode.textContent = fmtTime12(Date.parse(t.endISO));
      const newRows = formRows(t);
      const rowNodes = card.querySelectorAll(".copy-row");
      for (let i = 0; i < newRows.length && i < rowNodes.length; i++) {
        const valueNode = rowNodes[i].querySelector(".copy-value");
        if (valueNode) {
          valueNode.textContent = newRows[i].value || "—";
          valueNode.setAttribute("title", newRows[i].value);
        }
      }
    }
    function updateSelectionUi() {
      const count = state.selected.size;
      el["selected-count"].textContent = count + " selected";
      const all = state.queue.length > 0 && count === state.queue.length;
      el["select-all"].checked = all;
      el["select-all"].indeterminate = count > 0 && !all;
      el["mark-selected"].disabled = count === 0;
    }

    // v3.77h: removed queue tasks leave a short-lived tombstone so a Drive/Restore merge can't bring them back.
    function tombGet() { const o = Store.get("sc3tf.qtomb.v1", null); return o && typeof o === "object" && !Array.isArray(o) ? o : {}; }
    function tombSet(o) { const cut = Date.now() - 45 * 864e5; Object.keys(o).forEach(function (k) { if (!(o[k] > cut)) delete o[k]; }); Store.set("sc3tf.qtomb.v1", o); }
    function tombAdd(ids) { if (!ids || !ids.length) return; const o = tombGet(), n = Date.now(); ids.forEach(function (id) { if (id) o[id] = n; }); tombSet(o); }
    function tombMerge(remote) {
      if (!remote || typeof remote !== "object" || Array.isArray(remote)) return;
      const o = tombGet(); let ch = false;
      Object.keys(remote).forEach(function (k) { if (typeof remote[k] === "number" && !(o[k] >= remote[k])) { o[k] = remote[k]; ch = true; } });
      if (ch) tombSet(o);
    }
    function persistDrafts() {
      setTimeout(function () { try { syncDriveButtons(); } catch (_) {} }, 0);
      try {
        const prev = Store.get(STORAGE_KEYS.drafts, null), cur = new Set(state.queue.map(function (t) { return t.id; }));
        if (prev && Array.isArray(prev.tasks)) tombAdd(prev.tasks.map(function (d) { return d && d.id; }).filter(function (id) { return id && !cur.has(id); }));
        const tb = tombGet(); let ch = false;
        cur.forEach(function (id) { if (tb[id]) { delete tb[id]; ch = true; } });
        if (ch) tombSet(tb);
      } catch (_) { }
      const drafts = state.queue.map(function (t) {
        return {
          id: t.id,
          url: t.url,
          scanNote: t.scanNote || "", scanWarn: !!t.scanWarn, scanDup: !!t.scanDup,
          taskId: t.taskId,
          frames: t.frames,
          framesAssumed: t.framesAssumed,
          framesUnsupported: t.framesUnsupported,
          project: t.project,
          projectUnknown: t.projectUnknown,
          rawProject: t.rawProject,
          display: t.display,
          status: t.status,
          objects: t.objects,
          skipReason: t.skipReason,
          comment: t.comment,
          commentOpen: t.commentOpen,
          startISO: t.startISO,
          endISO: t.endISO,
          frozen: t.frozen,
          workflow: t.workflow,
          collapsed: t.collapsed,
          copyOpen: t.copyOpen,
          createdAt: t.createdAt,
        };
      });
      const ok = Store.set(STORAGE_KEYS.drafts, {
        v: 3,
        tasks: drafts,
        savedAt: new Date().toISOString(),
      });
      if (!ok) setStorageIndicator("memory");
      try { if (window.AuraSync) AuraSync.queueChanged(); } catch (_) { }
      return ok;
    }
    function persistLog(only) {
      setTimeout(function () { try { syncDriveButtons(); } catch (_) {} }, 0);
      if (window.__logLoadFailed) { console.warn("Log not saved: IndexedDB load failed earlier"); return false; }
      window.__logWrite = LogDB.putAll(only && only.length ? only : state.logEntries);
      window.__logWrite.catch((e) =>
        console.warn("IDB save failed", e),
      );
      try { localStorage.setItem("sc3tf.log.sync", Date.now()); } catch (e) { } // Trigger cross-tab sync
      hasUnsavedChanges = true; // FLAG DIRTY
      try { SaveGuard.touch(); } catch (_) {}
      DriveAutoSync.schedule();
      try { if (window.AuraSync) AuraSync.logChanged(only); } catch (_) { }
    }
    function persistConfig() {
      const ok = Store.set(STORAGE_KEYS.config, state.config);
      if (!ok) setStorageIndicator("memory");
      return ok;
    }
    function loadDrafts() {
      const data = Store.get(STORAGE_KEYS.drafts, null);
      if (!data || !Array.isArray(data.tasks)) return;
      state.queue = data.tasks.map(function (d) {
        return {
          id: d.id || uid("qt"),
          url: d.url || "",
          scanNote: d.scanNote || "", scanWarn: !!d.scanWarn, scanDup: !!d.scanDup,
          taskId: d.taskId || "",
          frames: d.frames || "",
          framesAssumed: !!d.framesAssumed,
          framesUnsupported: !!d.framesUnsupported,
          project: d.project || "",
          projectUnknown: !!d.projectUnknown,
          rawProject: d.rawProject || "",
          display: d.display || "",
          status: d.status === "Skipped" ? "Skipped" : "Submitted",
          objects: d.objects === undefined ? "0" : String(d.objects),
          skipReason: d.skipReason || "",
          comment: d.comment || "",
          commentOpen: !!d.commentOpen || !!d.comment,
          startISO: d.startISO || null,
          endISO: d.endISO || null,
          frozen: !!d.frozen,
          workflow: d.workflow === "copied" ? "copied" : "queued",
          collapsed: !!d.collapsed,
          editingUrl: false,
          urlDraft: d.url || "",
          editingTimes: false,
          startDraft: "",
          endDraft: "",
          copyOpen: false,
          inflight: false,
          errors: {},
          createdAt: d.createdAt || Date.now(),
        };
      });
    }
    async function loadLog() {
      try {
        const entries = await LogDB.getAll();
        if (entries && entries.length) {
          state.logEntries = entries;
          return;
        }
      } catch (e) {
        console.warn("IDB load failed", e);
        window.__logLoadFailed = true;
      }

      // Fallback & Migration from LocalStorage
      const data = Store.get(STORAGE_KEYS.log, null);
      if (data && Array.isArray(data.entries) && data.entries.length) {
        state.logEntries = data.entries;
        Store.set(STORAGE_KEYS.log + ".bak", data); // Keep a permanent backup
        Store.remove(STORAGE_KEYS.log); // Stop reading old log
        LogDB.putAll(state.logEntries); // Copy to IndexedDB
      } else {
        state.logEntries = [];
      }
    }
    function normalizeConfig(c) {
      c = c && typeof c === "object" ? c : {};
      const p = c.prefill && typeof c.prefill === "object" ? c.prefill : {};
      return {
        userEmail: String(c.userEmail || ""),
        taskType: String(c.taskType || DEFAULT_TASK_TYPE),
        maxObjects: clampInt(c.maxObjects || DEFAULT_MAX_OBJECTS, 1, 100000),
        intervalMinutes: clampInt(c.intervalMinutes || 8, 1, 120),
        dailyGoal: clampInt(c.dailyGoal || 15, 1, 999),
        prefill: {
          baseUrl: String(p.baseUrl || ""),
          ids: p.ids && typeof p.ids === "object" ? p.ids : {},
          savedAt: p.savedAt || null,
        },
        cloudUrl: String(c.cloudUrl || ""),
        cloudPath: String(c.cloudPath || ""),
        usage: normUsage(c.usage),
        recentProjects: Array.isArray(c.recentProjects)
          ? c.recentProjects
            .filter(function (p) {
              return PROJECTS.indexOf(p) !== -1;
            })
            .slice(0, 5)
          : [],
      };
    }
    function loadConfig() {
      const data = Store.get(STORAGE_KEYS.config, null);
      if (data && typeof data === "object") {
        state.config.userEmail = data.userEmail || DEFAULT_EMAIL;
        state.config.taskType = data.taskType || DEFAULT_TASK_TYPE;
        state.config.maxObjects = clampInt(
          data.maxObjects || DEFAULT_MAX_OBJECTS,
          1,
          100000,
        );
        state.config.intervalMinutes = clampInt(
          data.intervalMinutes || 8,
          1,
          120,
        );
        state.config.dailyGoal = clampInt(data.dailyGoal || 15, 1, 999);
        state.config.prefill =
          data.prefill && typeof data.prefill === "object"
            ? {
              baseUrl: data.prefill.baseUrl || "",
              ids: data.prefill.ids || {},
              savedAt: data.prefill.savedAt || null,
            }
            : { baseUrl: "", ids: {}, savedAt: null };
        state.config.cloudUrl = String(data.cloudUrl || "");
        state.config.cloudPath = String(data.cloudPath || "");
        state.config.usage = normUsage(data.usage);
        state.config.recentProjects = Array.isArray(data.recentProjects)
          ? data.recentProjects
            .filter(function (p) {
              return PROJECTS.indexOf(p) !== -1;
            })
            .slice(0, 5)
          : [];
      }
    }
    function setStorageIndicator(mode) {
      const pill = el["storage-status"];
      if (mode === "memory") {
        warnStorageFull();
        pill.setAttribute("data-state", "memory");
        el["storage-status-text"].textContent = "Session";
        pill.title =
          "Local storage is blocked — data lives in memory for this session only.";
      } else {
        pill.setAttribute("data-state", "local");
        el["storage-status-text"].textContent = syncPillText || "Not synced";
        pill.title = syncPillText ? "Drive backup: " + syncPillText : "Drafts and logs are stored in this browser.";
      }
    }

        // --- STREAK TRACKER ---
    function calculateStreak() {
      if (!state.logEntries || !state.logEntries.length) return 0;
      
      // Get unique dates from all valid logs
      const dates = [...new Set(
        state.logEntries
          .filter(e => e.syncStatus !== "Voided" && e.currentDate)
          .map(e => e.currentDate)
      )].sort().reverse(); // Descending (newest first)
      
      if (dates.length === 0) return 0;
      
      const today = tzDateKey(Date.now());
      const yesterday = tzDateKey(Date.now() - 86400000);
      
      // If their latest log is older than yesterday, the streak is dead.
      if (dates[0] !== today && dates[0] !== yesterday) return 0;
      
      let streak = 1;
      for (let i = 0; i < dates.length - 1; i++) {
        const current = new Date(dates[i] + "T12:00:00Z");
        const prev = new Date(dates[i+1] + "T12:00:00Z");
        const diffDays = Math.round((current - prev) / (1000 * 60 * 60 * 24));
        
        if (diffDays === 1) {
          streak++;
        } else {
          break; // Chain broken
        }
      }
      return streak;
    }

    // v3.49: a stored streak only counts if it was refreshed today or yesterday
    function effStreak(x) {
      if (!x) return 0;
      const cur = Number(x.currentStreak) || 0;
      if (!cur) return 0;
      const today = tzDateKey(Date.now()), yd = tzDateKey(Date.now() - 86400000);
      if (x.streakDate) return x.streakDate === today || x.streakDate === yd ? cur : 0;
      return 0; // legacy value without a date can't be trusted; refreshes when the user opens the new version
    }
    function updateStreakUI() {
      const badge = document.getElementById("streak-badge");
      const countEl = document.getElementById("streak-count");
      if (!badge || !countEl) return;

      let streak = calculateStreak();
      // Fallback to Firestore synced streak if local is 0 (e.g., new PC)
      if (streak === 0 && state.user && effStreak(state.user)) {
        streak = effStreak(state.user);
      }
      
      if (streak > 0) {
        badge.hidden = false;
        countEl.textContent = streak;
      } else {
        badge.hidden = true;
      }
    }

        // --- GAMIFICATION ENGINE ---
    function updateDailyGoal() {
      const textEl = document.getElementById("goal-text");
      const barEl = document.getElementById("goal-bar");
      if (!textEl || !barEl) return;
      
      const targetGoal = state.config.dailyGoal || 15;
      const today = tzDateKey(Date.now());
      
      // Get valid tasks logged today, sorted by time
      const todayTasks = state.logEntries
        .filter(e => e.currentDate === today && e.syncStatus !== "Voided")
        .sort((a, b) => Date.parse(a.loggedAtISO) - Date.parse(b.loggedAtISO));
      
      const count = todayTasks.length;
      const paceEl = document.getElementById("goal-pace");
      
      textEl.textContent = `${count} / ${targetGoal} Tasks`;
      if (window.AuraSys) AuraSys.check(count, today);
      if (window.AuraTeam) { try { AuraTeam.tasks(count); } catch (e) { } }
      if (window.AuraAch) { try { AuraAch.ping(); } catch (e) { } }
      if (window.AuraNotify) {
        const prev = window.__goalPrev; window.__goalPrev = count;
        if (prev != null && count > prev) {
          if (count >= targetGoal && prev < targetGoal) { try { if (window.AuraFX) AuraFX.goal(); } catch (_) {} } if (count >= targetGoal && prev < targetGoal) AuraNotify.local("goal", "Daily goal reached. Great work today!", { key: "goal-" + today, once: true, toast: true });
          else if (targetGoal > 2 && count >= Math.ceil(targetGoal / 2) && prev < Math.ceil(targetGoal / 2)) AuraNotify.local("goal", "Halfway to your daily goal (" + count + " of " + targetGoal + ").", { key: "half-" + today, once: true, toast: true });
        }
      }
      const pct = Math.min(100, (count / targetGoal) * 100);
      
      // PACE PROJECTION LOGIC
      if (paceEl) {
        if (count === 0) {
          paceEl.textContent = "Log your first task to calculate pace.";
        } else if (count >= targetGoal) {
          paceEl.textContent = "Goal crushed! 🏆";
        } else {
          const firstTaskTime = Date.parse(todayTasks[0].loggedAtISO);
          const now = Date.now();
          const hoursElapsed = (now - firstTaskTime) / 3600000;
          
          if (hoursElapsed < 0.2) { // Less than 12 mins in, pace is volatile
            paceEl.textContent = "Gathering data for projection...";
          } else {
            const tasksPerHour = count / hoursElapsed;
            const tasksRemaining = targetGoal - count;
            const hoursRemaining = tasksRemaining / tasksPerHour;
            const finishMs = now + (hoursRemaining * 3600000);
            const finishTime = new Date(finishMs).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
            
            paceEl.textContent = `On pace to finish at ${finishTime}`;
            paceEl.style.color = "var(--success)";
          }
        }
      }
      barEl.style.width = `${pct}%`;
      
      if (count >= targetGoal) {
        barEl.style.background = "var(--success)";
        barEl.style.boxShadow = "0 0 15px var(--success)";
        textEl.style.color = "var(--success)";
        textEl.textContent = `Goal Reached! (${count})`;
      } else {
        barEl.style.background = "var(--accent)";
        barEl.style.boxShadow = "0 0 10px var(--accent)";
        textEl.style.color = "var(--accent)";
      }
    }


        function syncEmailToConfig() {
      if (state.user && state.user.email) {
        // Only update if it's different to avoid spamming Firestore/localStorage
        if (!state.config.userEmail || state.config.userEmail !== state.user.email) {
          state.config.userEmail = state.user.email;
          persistConfig();
          updateEmailBanner();
          if (el["cfg-email"]) el["cfg-email"].value = state.user.email;
          // Re-render the queue so the copy-assist panels instantly show the email
          if (state.tab === "capture") renderQueue();
        }
      }
    }

    function updateEmailBanner() {
      const dismissed = Store.get(STORAGE_KEYS.emailDismissed, false);
      const hasEmail = !!(state.config.userEmail || "").trim();
      el["email-banner"].hidden = hasEmail || dismissed;
    }
    function dismissEmailBanner() {
      Store.set(STORAGE_KEYS.emailDismissed, true);
      updateEmailBanner();
    }

    function markCopied(taskId, defer) {
      const t = state.queue.find(function (x) {
        return x.id === taskId;
      });
      if (!t) return;
      if (t.workflow === "queued") {
        t.workflow = "copied";
        t.frozen = true;
        persistDrafts();
        if (defer) {
          const cardEl = document.querySelector(
            '.task-card[data-id="' + CSS.escape(taskId) + '"]',
          );
          const bd = cardEl && cardEl.querySelector(".badge");
          if (bd) {
            bd.setAttribute("data-wf", "copied");
            bd.textContent = "Copied";
          }
          window.setTimeout(function () {
            const a = document.activeElement;
            if (
              a &&
              /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) &&
              a.closest("#queue,#queue-rest")
            )
              return;
            renderQueue();
          }, 1450);
        } else {
          renderQueue();
        }
      }
    }
    function focusUrlInput() {
      if (el["url-input"]) {
        try {
          el["url-input"].focus();
        } catch (e) { }
      }
    }
    function markLogged(taskId, opts) {
      opts = opts || {};
      return new Promise(function (resolve) {
        const idx = state.queue.findIndex(function (x) {
          return x.id === taskId;
        });
        if (idx === -1) {
          resolve(false);
          return;
        }
        const t = state.queue[idx];
        if (t.inflight) {
          resolve(false);
          return;
        }
        const errors = validateTask(t);
        t.errors = errors;
        if (Object.keys(errors).length) {
          renderQueue();
          toast("Fix the highlighted fields before logging.", "error");
          resolve(false);
          return;
        }
        t.inflight = true;
        renderQueue();
        window.setTimeout(function () {
          try {
            const existing = state.logEntries.find(function (e) {
              return e.idempotencyKey === t.id && e.syncStatus !== "Voided";
            });
            let entry;
            if (!existing) {
              const sMs = Date.parse(t.startISO),
                eMs = Date.parse(t.endISO);
              entry = {
                entryId: uid("e"),
                idempotencyKey: t.id,
                quality: "Unrated",
                taskLink: t.url,
                taskId: t.taskId,
                objects: t.status === "Skipped" ? 0 : objectsValue(t).n,
                currentDate: tzDateKey(Date.now()),
                status: t.status,
                startTime: fmtTime12(sMs),
                endTime: fmtTime12(eMs),
                comment: t.comment || "",
                skipExplanation: t.status === "Skipped" ? t.skipReason : "",
                syncStatus: "Logged manually",
                startISO: t.startISO,
                endISO: t.endISO,
                loggedAtISO: new Date().toISOString(),
                project: t.project,
                frames: t.frames,
                taskType: state.config.taskType || DEFAULT_TASK_TYPE
              };
              state.logEntries.push(entry);
              try { Usage.record(entry.skipExplanation, entry.comment, entry.status); } catch (e) { }
            } else {
              entry = existing;
            }
            const ok = persistLog(entry ? [entry] : null);
            if (!ok && !Store.available) setStorageIndicator("memory");

            // --- SEND TO FIREBASE ---
            if (state.user && state.user.email) {
              try {
                const today = tzDateKey(Date.now());
                const dailyDocId = state.user.email + "_" + today;
                const isSkip = t.status === "Skipped";

                let skipIncrement = {};
                if (isSkip && t.skipReason) {
                  skipIncrement["skipReasons." + t.skipReason.replace(/\./g, "_")] = firebase.firestore.FieldValue.increment(1);
                }
                // 1. Update Lifetime User Profile
                const userRef = db.collection("users").doc(state.user.email);
                const _td = tzDateKey(Date.now()), _yd = tzDateKey(Date.now() - 86400000);
                const _sd = state.user.streakDate, _c0 = Number(state.user.currentStreak) || 0;
                const _carry = _sd === _td ? _c0 : _sd === _yd ? _c0 + 1 : 0;
                const currentStreak = Math.max(calculateStreak(), _carry);
                state.user.currentStreak = currentStreak;
                state.user.streakDate = _td;
                userRef.set({
                  email: state.user.email,
                  name: state.user.name || state.user.email,
                  picture: state.user.picture || null,
                  lastSeen: firebase.firestore.FieldValue.serverTimestamp(),
                  currentStreak: currentStreak, // <-- Save to Firestore
                  streakDate: _td,
                  totalTasks: firebase.firestore.FieldValue.increment(1),
                  totalSubmitted: firebase.firestore.FieldValue.increment(isSkip ? 0 : 1),
                  totalSkips: firebase.firestore.FieldValue.increment(isSkip ? 1 : 0),
                  bookmarkletUses: firebase.firestore.FieldValue.increment(1),
                  ...skipIncrement
                }, { merge: true }).catch(err => console.warn("Firebase user sync failed:", err));

                // 2. Update Daily Aggregates
                const dailyRef = db.collection("dailyLogs").doc(dailyDocId);
                dailyRef.set({
                  email: state.user.email,
                  date: today,
                  tasksLogged: firebase.firestore.FieldValue.increment(1),
                  tasksSkipped: firebase.firestore.FieldValue.increment(isSkip ? 1 : 0),
                  objectsProcessed: firebase.firestore.FieldValue.increment(isSkip ? 0 : objectsValue(t).n),
                  lastActive: firebase.firestore.FieldValue.serverTimestamp()
                }, { merge: true }).catch(err => console.warn("Firebase daily sync failed:", err));

                // 3. Add to Live Activity Feed (v5.60: keep the row id so a void can mark it)
                const _aref = db.collection("activity").doc();
                if (entry) { entry.actId = _aref.id; try { persistLog(); } catch (e) { } }
                _aref.set({
                  email: state.user.email,
                  name: state.user.name || state.user.email,
                  picture: state.user.picture || null, // SAVE PFP
                  taskId: t.taskId,
                  status: t.status,
                  objects: isSkip ? 0 : objectsValue(t).n,
                  skipReason: isSkip ? t.skipReason : "",
                  project: t.project,
                  timestamp: firebase.firestore.FieldValue.serverTimestamp()
                }).catch(console.warn);

              } catch (err) {
                console.warn("Firebase error:", err);
              }
            }

            state.queue.splice(idx, 1);
            state.selected.delete(taskId);
            recalcTimes();

            if (!opts.silent && state.queue.length > 0) {
              state.queue.forEach(item => item.copyOpen = false);
              state.queue[0].copyOpen = true;
            }

            // v3.77h: drop the task from saved drafts only after the log write is on disk
            Promise.resolve(window.__logWrite).then(function () { persistDrafts(); }, function () { toast("Log write failed. Task kept in drafts.", "warn"); });
            // v5.68: remember where the Log button was; the card is gone after renderQueue.
            const fxBtn = !opts.silent ? document.querySelector('.task-card[data-id="' + CSS.escape(taskId) + '"] [data-action="mark-logged"]') : null, fxRect = fxBtn ? fxBtn.getBoundingClientRect() : null;
            renderQueue();
            renderDashboard();
            renderSessionNote();
            if (fxRect && window.AuraFX) { try { AuraFX.logged(fxRect); } catch (_) {} }
            if (!opts.silent && window.innerWidth >= 768) setTimeout(focusUrlInput, 60);

            if (!opts.silent) {
              const btn = document.querySelector('.task-card[data-id="' + CSS.escape(taskId) + '"] [data-action="mark-logged"]');
              if (btn) {
                const check = document.createElement("div");
                check.className = "float-check";
                check.style.right = "auto";
                check.style.left = "50%";
                check.style.transform = "translateX(-50%)";
                check.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--success)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>';
                btn.appendChild(check);
                setTimeout(() => { if (check.parentNode) check.parentNode.removeChild(check); }, 800);
              }

              toast("Logged manually.", "success", 5000, function () {
                state.logEntries = state.logEntries.filter(e => e.entryId !== entry.entryId);
                state.queue.splice(Math.min(idx, state.queue.length), 0, t);
                t.inflight = false;
                
                // BUG FIX: Revert Firestore stats on Undo
                if (state.user && state.user.email) {
                  const isSkip = t.status === "Skipped";
                  db.collection("users").doc(state.user.email).set({
                    totalTasks: firebase.firestore.FieldValue.increment(-1),
                    totalSubmitted: firebase.firestore.FieldValue.increment(isSkip ? 0 : -1),
                    totalSkips: firebase.firestore.FieldValue.increment(isSkip ? -1 : 0)
                  }, { merge: true }).catch(console.warn);
                }
                // v5.60: the undone log also leaves the day stats, activity feed and rewards
                try { if (window.__voidStats) window.__voidStats(entry, -1, { noCount: true }); } catch (e) { }
                try { if (window.AuraVoid) AuraVoid.settle(entry.currentDate, entry); } catch (e) { }
                
                persistLog();
                persistDrafts();
                renderQueue();
                renderDashboard();
                renderSessionNote();
                updateDailyGoal();
                updateStreakUI();
              });

              focusUrlInput();
              
              // 🎉 GAMIFICATION: Update the goal bar and streak
              updateDailyGoal();
              updateStreakUI();
            }
            resolve(true);
          } catch (err) {
            t.inflight = false;
            t.errors = { times: "Could not save. Your task was kept." };
            renderQueue();
            toast("Could not save the log entry. Your task was kept.", "error");
            resolve(false);
          }
        }, 240);
      });
    }
    async function markSelectedLogged() {
      const ids = state.queue
        .filter(function (t) {
          return state.selected.has(t.id);
        })
        .map(function (t) {
          return t.id;
        });
      if (!ids.length) {
        toast("No tasks selected.", "warn");
        return;
      }
      el["mark-selected"].disabled = true;
      let done = 0;
      for (let i = 0; i < ids.length; i++) {
        const ok = await markLogged(ids[i], { silent: true });
        if (ok) done++;
      }
      updateSelectionUi();
      if (done > 0) {
        toast(
          done + " of " + ids.length + " tasks marked logged.",
          "success",
        );
        focusUrlInput();
      } else {
        toast("No tasks were logged.", "warn");
      }
    }
    function removeTask(taskId, opts) {
      opts = opts || {};
      const idx = state.queue.findIndex(function (t) {
        return t.id === taskId;
      });
      if (idx === -1) return Promise.resolve(false);
      const t = state.queue[idx];
      const meaningful =
        (t.comment && t.comment.length) ||
        (t.status === "Skipped" && t.skipReason) ||
        (objectsValue(t).ok && objectsValue(t).n > 0);
      const doRemove = function () {
        const card = document.querySelector(
          '.task-card[data-id="' + CSS.escape(taskId) + '"]',
        );
        const finalize = function () {
          state.queue.splice(idx, 1);
          state.selected.delete(taskId);
          recalcTimes();
          persistDrafts();
          renderQueue();
          renderSessionNote();
          focusUrlInput();
          toast("Task " + t.taskId + " removed.", "info", 5000, function () {
            state.queue.splice(Math.min(idx, state.queue.length), 0, t);
            recalcTimes();
            persistDrafts();
            renderQueue();
            renderSessionNote();
          });
        };
        if (card) {
          card.classList.add("removing");
          window.setTimeout(finalize, 260);
        } else {
          finalize();
        }
      };
      if (meaningful && !opts.skipConfirm) {
        return confirmDialog({
          title: "Remove this task?",
          message: "Task " + t.taskId + " has input that will be lost.",
          confirmLabel: "Remove",
          danger: true,
        }).then(function (yes) {
          if (yes) doRemove();
          return yes;
        });
      }
      doRemove();
      return Promise.resolve(true);
    }

    function addTaskFromInput() {
      const parsed = parseTaskUrl(state.urlInput);
      if (!parsed.ok) {
        state.preview = parsed;
        renderPreview();
        el["url-error"].hidden = false;
        el["url-error"].textContent = parsed.error;
        toast(parsed.error, "error");
        return;
      }
      el["url-error"].hidden = true;
      if (queueHasTaskId(parsed.taskId)) {
        confirmDialog({
          title: "Already in the queue",
          message:
            "Task " +
            parsed.taskId +
            " is already queued. Add another copy anyway?",
          confirmLabel: "Add anyway",
        }).then(function (yes) {
          if (yes) commitTask(parsed);
        });
        return;
      }
      const isLogged = loggedTodayHasTaskId(parsed.taskId);
      commitTask(parsed, isLogged);
    }
    function commitTask(parsed, alreadyLogged) {
      const t = createTaskFromPreview(parsed);
      state.queue.unshift(t);
      recalcTimes();
      persistDrafts();
      state.urlInput = "";
      el["url-input"].value = "";
      el["url-clear"].hidden = true;
        state.preview = null;
        renderPreview();
        renderQueue();
        flashCard(t.id);
        renderSessionNote();
        focusUrlInput();

      if (alreadyLogged) {
        toast(
          "Task " + t.taskId + " added, but it was already logged today.",
          "warn",
          3500,
        );
      } else {
        toast("Task " + t.taskId + " added.", "success", 1900);
      }
    }
    function flashCard(id) {
      try {
        const c = document.querySelector('.task-card[data-id="' + CSS.escape(id) + '"]');
        if (!c) return;
        const r = c.getBoundingClientRect();
        if (r.top < 70 || r.bottom > window.innerHeight - 10) c.scrollIntoView({ block: "nearest" });
        c.classList.add("scan-flash");
        window.setTimeout(function () { c.classList.remove("scan-flash"); }, 1700);
      } catch (e) { }
    }
    function moveTask(taskId, delta) {
      const idx = state.queue.findIndex(function (t) {
        return t.id === taskId;
      });
      if (idx === -1) return;
      const next = idx + delta;
      if (next < 0 || next >= state.queue.length) return;
      const tmp = state.queue[idx];
      state.queue[idx] = state.queue[next];
      state.queue[next] = tmp;
      recalcTimes();
      persistDrafts();
      renderQueue();
    }
    function duplicateTask(taskId) {
      const t = state.queue.find(function (x) {
        return x.id === taskId;
      });
      if (!t) return;
      const copy = JSON.parse(JSON.stringify(t));
      copy.id = uid("qt");
      copy.workflow = "queued";
      copy.frozen = false;
      copy.inflight = false;
      copy.errors = {};
      copy.createdAt = Date.now();
      const idx = state.queue.findIndex(function (x) {
        return x.id === taskId;
      });
      state.queue.splice(idx + 1, 0, copy);
      recalcTimes();
      persistDrafts();
      renderQueue();
      toast("Duplicated.", "info", 3200);
    }

    function animateNumber(node, target) {
      if (isReducedMotion) {
        node.textContent = String(target);
        return;
      }
      const start = parseInt(node.textContent, 10) || 0;
      if (start === target) return;
      const duration = 500;
      const startTime = performance.now();
      function tick(now) {
        const progress = Math.min((now - startTime) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        node.textContent = String(
          Math.round(start + (target - start) * eased),
        );
        if (progress < 1) requestAnimationFrame(tick);
        else node.textContent = String(target);
      }
      requestAnimationFrame(tick);
    }

    // ===== Dashboard ranges (Today / Week / Month / All) =====
    function dkAdd(key, n) {
      const d = new Date(key + "T12:00:00Z");
      d.setUTCDate(d.getUTCDate() + n);
      return d.toISOString().slice(0, 10);
    }
    function dkFmt(key, opts) {
      return new Intl.DateTimeFormat("en-US", Object.assign({ timeZone: "UTC" }, opts)).format(new Date(key + "T12:00:00Z"));
    }
    function dashBounds() {
      const today = tzDateKey(Date.now()), r = state.dashRange || "day";
      const pad = function (n) { return String(n).padStart(2, "0"); };
      if (r === "all") return { r: r, start: "0000-00-00", end: "9999-99-99", prev: null, noun: "all time", cmp: "", short: "All time" };
      if (r === "day") {
        const d = state.dashDate || today;
        return { r: r, start: d, end: d, prev: { start: dkAdd(d, -1), end: dkAdd(d, -1) }, noun: d === today ? "today" : dkFmt(d, { month: "short", day: "numeric" }), cmp: d === today ? "yesterday" : "prev day", short: d === today ? "Today" : dkFmt(d, { month: "short", day: "numeric" }), isToday: d === today };
      }
      if (r === "week") {
        const dow = (new Date(today + "T12:00:00Z").getUTCDay() + 6) % 7;
        const start = dkAdd(today, -dow), ps = dkAdd(start, -7);
        return { r: r, start: start, end: dkAdd(start, 6), prev: { start: ps, end: dkAdd(ps, dow) }, noun: "this week", cmp: "last week", short: "This week" };
      }
      const y = parseInt(today.slice(0, 4), 10), m = parseInt(today.slice(5, 7), 10), dn = parseInt(today.slice(8), 10);
      const py = m === 1 ? y - 1 : y, pm = m === 1 ? 12 : m - 1;
      const pLen = new Date(Date.UTC(py, pm, 0)).getUTCDate();
      return {
        r: r, start: y + "-" + pad(m) + "-01", end: y + "-" + pad(m) + "-" + pad(new Date(Date.UTC(y, m, 0)).getUTCDate()),
        prev: { start: py + "-" + pad(pm) + "-01", end: py + "-" + pad(pm) + "-" + pad(Math.min(dn, pLen)) },
        noun: "this month", cmp: "last month", short: "This month",
      };
    }
    function inDashRange(e, b) { return e.currentDate >= b.start && e.currentDate <= b.end; }
    function setDashRange(r, resetDay) {
      state.dashRange = r;
      state.dashSearchMode = r === "day" ? "today" : "all";
      if (r === "day" && resetDay) state.dashDate = tzDateKey(Date.now());
      state.dashPage = 0;
      Store.set(STORAGE_KEYS.dashRange, r);
    }
    function dashRangeSlug() {
      const b = dashBounds();
      return b.r === "all" ? "all" : b.r === "day" ? b.start : b.r + "-" + b.start;
    }
    function getDashboardEntries() {
      const b = dashBounds();
      if (b.r === "day" && !state.dashDate) state.dashDate = tzDateKey(Date.now());
      const base = b.r === "all" ? state.logEntries.slice() : state.logEntries.filter(function (e) { return inDashRange(e, b); });
      return base.sort(function (a, b) {
        return Date.parse(b.loggedAtISO) - Date.parse(a.loggedAtISO);
      });
    }
    function applyDashSearch(entries) {
      const q = state.dashSearch.trim().toLowerCase();
      if (!q) return entries;
      return entries.filter(function (e) {
        return (
          (e.taskId || "").toLowerCase().includes(q) ||
          (e.project || "").toLowerCase().includes(q) ||
          (e.comment || "").toLowerCase().includes(q) ||
          (e.skipExplanation || "").toLowerCase().includes(q) ||
          (e.taskLink || "").toLowerCase().includes(q)
        );
      });
    }
    function applyDashFilter(entries) {
      const f = state.dashFilter;
      if (state.dashReason) entries = entries.filter(function (e) { return e.skipExplanation === state.dashReason; });
      if (f === "all") return entries.filter(function (e) { return e.syncStatus !== "Voided"; }); // v5.60: voided only under the Voided chip
      if (f === "Voided")
        return entries.filter(function (e) {
          return e.syncStatus === "Voided";
        });
      return entries.filter(function (e) {
        return e.status === f && e.syncStatus !== "Voided";
      });
    }

    function renderHeatmapAndRadar(filteredEntries) {
      const tooltip = document.getElementById("dash-tooltip");

      // --- Range stats (follow the Today / Week / Month / All switch) ---
      const allTasks = filteredEntries.filter(
        (e) => e.syncStatus !== "Voided",
      );
      const _rb = dashBounds();
      const _setTxt = (id, v) => { const x = document.getElementById(id); if (x) x.textContent = v; };
      _setTxt("ins-l-tasks", _rb.r === "all" ? "All-Time Tasks" : "Tasks · " + _rb.short);
      _setTxt("ins-l-hrs", _rb.r === "all" ? "Total Hours" : "Hours · " + _rb.short);
      const totalTasks = allTasks.length;

      let totalMs = 0;
      allTasks.forEach((e) => {
        const s = Date.parse(e.startISO);
        const en = Date.parse(e.endISO);
        if (isFinite(s) && isFinite(en) && en > s) totalMs += en - s;
      });
      const totalMins = Math.floor(totalMs / 60000);
      const tH = Math.floor(totalMins / 60);
      const tM = totalMins % 60;
      const totalTimeStr = (tH > 0 ? tH + "h " : "") + tM + "m";

      const projCounts = {};
      const skipCounts = {};
      allTasks.forEach((e) => {
        if (e.project)
          projCounts[e.project] = (projCounts[e.project] || 0) + 1;
        if (e.skipExplanation)
          skipCounts[e.skipExplanation] =
            (skipCounts[e.skipExplanation] || 0) + 1;
      });

      const topProj =
        Object.keys(projCounts).sort(
          (a, b) => projCounts[b] - projCounts[a],
        )[0] || "-";
      const topSkip =
        Object.keys(skipCounts).sort(
          (a, b) => skipCounts[b] - skipCounts[a],
        )[0] || "-";

      if (document.getElementById("ins-all-tasks"))
        document.getElementById("ins-all-tasks").textContent =
          totalTasks.toLocaleString();
      if (document.getElementById("ins-total-hrs"))
        document.getElementById("ins-total-hrs").textContent = totalTimeStr;
      if (document.getElementById("ins-top-proj")) {
        document.getElementById("ins-top-proj").textContent = topProj;
        document.getElementById("ins-top-proj").title = topProj;
      }
      if (document.getElementById("ins-top-skip")) {
        document.getElementById("ins-top-skip").textContent = topSkip;
        document.getElementById("ins-top-skip").title = topSkip + (topSkip !== "-" ? " — click to filter the log" : "");
        const _box = document.getElementById("ins-top-skip").parentElement;
        _box.classList.toggle("is-click", topSkip !== "-");
        _box.onclick = topSkip === "-" ? null : function () { toggleReasonFilter(topSkip); };
      }
      if (document.getElementById("ins-top-proj")) {
        const _pb = document.getElementById("ins-top-proj").parentElement;
        _pb.classList.toggle("is-click", topProj !== "-");
        _pb.onclick = topProj === "-" ? null : function () {
          state.dashSearch = topProj; state.dashPage = 0; renderDashboard();
        };
      }

      // ---------------------------------
      function showTooltip(e, text) {
        if (!tooltip) return;
        // BUG FIX: Only update DOM if text actually changes to prevent layout thrashing
        if (tooltip.textContent !== text) tooltip.textContent = text;
        if (!tooltip.classList.contains("visible")) tooltip.classList.add("visible");
        tooltip.classList.add("tip-wide");
        
        let left = e.clientX + 10;
        let top = e.clientY + 10;
        if (left + 220 > window.innerWidth) left = e.clientX - 200;
        if (top + 110 > window.innerHeight) top = e.clientY - 100;
        
        // Use transform for positioning (much faster than left/top)
        tooltip.style.transform = `translate3d(${left}px, ${top}px, 0)`;
      }
      function hideTooltip() {
        if (tooltip) tooltip.classList.remove("visible");
      }

      // 1. Render Heatmap
      const hmContainer = document.getElementById("heatmap-container");
      if (hmContainer) {
        const msDay = 86400000;
        let today = new Date();
        let dayOfWeek = today.getDay();
        let endDate = new Date(today.getTime() + (6 - dayOfWeek) * msDay);
        let startDate = new Date(endDate.getTime() - 104 * msDay);

        const todayKey = tzDateKey(Date.now());
        const mnames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
        let months = '<div class="heatmap-months" aria-hidden="true">', lastM = -1;
        for (let w = 0; w < 15; w++) {
          const wd = new Date(startDate.getTime() + w * 7 * msDay), mo = wd.getMonth();
          months += "<span>" + (mo !== lastM && (w > 0 || wd.getDate() < 22) ? mnames[mo] : "") + "</span>";
          lastM = mo;
        }
        months += "</div>";
        let html = months + '<div class="heatmap-grid">';
        const _dayCount = {};
        state.logEntries.forEach((e) => { if (e.syncStatus !== "Voided") _dayCount[e.currentDate] = (_dayCount[e.currentDate] || 0) + 1; });
        for (let i = 0; i <= 104; i++) {
          const d = new Date(startDate.getTime() + i * msDay);
          const dKey = tzDateKey(d.getTime());
          const count = _dayCount[dKey] || 0;
          const level =
            count === 0
              ? 0
              : count < 5
                ? 1
                : count < 15
                  ? 2
                  : count < 30
                    ? 3
                    : 4;
          html += `<div class="heatmap-cell${dKey === todayKey ? " is-today" : ""}${_rb.r !== "all" && dKey >= _rb.start && dKey <= _rb.end ? " is-sel" : ""}" data-level="${level}" data-date="${dKey}" data-count="${count}"></div>`;
        }
        html += "</div>";
        html += '<div class="heatmap-legend" aria-hidden="true">Less ' + [0, 1, 2, 3, 4].map(function (l) { return '<div class="heatmap-cell" data-level="' + l + '"></div>'; }).join("") + " More</div>";
        hmContainer.innerHTML = html;

        hmContainer.onmousemove = (e) => {
          const cell = e.target.closest(".heatmap-cell");
          if (cell)
            showTooltip(
              e,
              `${cell.dataset.date} · ${cell.dataset.count} task${cell.dataset.count == 1 ? "" : "s"}`,
            );
          else hideTooltip();
        };
        hmContainer.onmouseleave = hideTooltip;
        hmContainer.onclick = (e) => {
          const cell = e.target.closest(".heatmap-cell[data-date]");
          if (!cell) return;
          setDashRange("day");
          state.dashDate = cell.dataset.date;
          renderDashboard();
        };
      }

      // 2. Render Chart (v3.11: Radial / Ranked bars / Donut / Trend)
      const canvas = document.getElementById("radar-canvas");
      if (!canvas) return;
      if (!/^(polar|bars|bubbles|trend)$/.test(state.chartStyle)) state.chartStyle = "polar";
      const style = state.chartStyle;
      const ctx = canvas.getContext("2d");
      let _snap = null;
      try {
        const _pa = window._chartAnimState;
        const _noMotion = document.documentElement.getAttribute("data-perf") === "off" || (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
        if (_pa && _pa.lastStyle && _pa.lastStyle !== style && canvas.width > 0 && !_noMotion) {
          _snap = document.createElement("canvas");
          _snap.width = canvas.width; _snap.height = canvas.height;
          _snap.getContext("2d").drawImage(canvas, 0, 0);
        }
      } catch (_) {}
      const rect = canvas.parentElement.getBoundingClientRect();
      const w = rect.width || 300;
      const h = rect.height || 340;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // --- data ---
      const byReason = {};
      filteredEntries.forEach(function (e) {
        if (e.skipExplanation) byReason[e.skipExplanation] = (byReason[e.skipExplanation] || 0) + 1;
      });
      const ranked = Object.keys(byReason)
        .map(function (k) { return { label: k, count: byReason[k] }; })
        .sort(function (a, b) { return b.count - a.count || a.label.localeCompare(b.label); });
      const total = ranked.reduce(function (s, d) { return s + d.count; }, 0);
      const pct = function (n) { return total ? Math.round((n / total) * 100) : 0; };
      const plural = function (n) { return n + (n === 1 ? " task" : " tasks"); };
      const prevMap = {};
      if (_rb.prev) {
        state.logEntries.forEach(function (e) {
          if (e.syncStatus !== "Voided" && e.skipExplanation && e.currentDate >= _rb.prev.start && e.currentDate <= _rb.prev.end)
            prevMap[e.skipExplanation] = (prevMap[e.skipExplanation] || 0) + 1;
        });
      }
      const hasPrev = !!_rb.prev && Object.keys(prevMap).length > 0;

      // Stable colours for the top reasons (shared by Donut and Trend)
      const PAL = ["hsl(205,58%,62%)", "hsl(35,72%,60%)", "hsl(150,42%,55%)", "hsl(275,42%,68%)", "hsl(350,58%,66%)"];
      const OTHER_COL = "hsl(215,10%,58%)";
      const slices = ranked.slice(0, 5).map(function (d, i) { return { label: d.label, count: d.count, col: PAL[i] }; });
      const restItems = ranked.slice(5);
      if (restItems.length) slices.push({ label: "Other", count: restItems.reduce(function (s, d) { return s + d.count; }, 0), col: OTHER_COL, other: true, n: restItems.length });
      const colorOf = {};
      slices.forEach(function (s) { colorOf[s.label] = s.col; });
      restItems.forEach(function (d) { colorOf[d.label] = OTHER_COL; });

      // --- helpers ---
      function withAlpha(c, a) {
        let m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(c);
        if (m) {
          let x = m[1];
          if (x.length === 3) x = x.split("").map(function (ch) { return ch + ch; }).join("");
          const n = parseInt(x, 16);
          return "rgba(" + ((n >> 16) & 255) + "," + ((n >> 8) & 255) + "," + (n & 255) + "," + a + ")";
        }
        m = /^rgba?\(([^)]+)\)/.exec(c);
        if (m) { const p = m[1].split(/[ ,\/]+/).filter(Boolean); return "rgba(" + p[0] + "," + p[1] + "," + p[2] + "," + a + ")"; }
        m = /^hsl\((\d+),(\d+)%,(\d+)%\)/.exec(c);
        if (m) return "hsla(" + m[1] + "," + m[2] + "%," + m[3] + "%," + a + ")";
        return c;
      }
      function rr(x, y, wd, ht, r) {
        r = Math.max(0, Math.min(r, wd / 2, ht / 2));
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.arcTo(x + wd, y, x + wd, y + ht, r);
        ctx.arcTo(x + wd, y + ht, x, y + ht, r);
        ctx.arcTo(x, y + ht, x, y, r);
        ctx.arcTo(x, y, x + wd, y, r);
        ctx.closePath();
      }
      const easeOut = function (t) { return 1 - Math.pow(1 - t, 3); };
      function theme() {
        const cs = getComputedStyle(document.documentElement);
        return {
          accent: cs.getPropertyValue("--accent").trim() || "#C9A27E",
          text: cs.getPropertyValue("--text").trim() || "#ddd",
          muted: cs.getPropertyValue("--text-2").trim() || "#888",
        };
      }
      function fitText(t, maxW) {
        if (ctx.measureText(t).width <= maxW) return t;
        while (t.length > 1 && ctx.measureText(t + "…").width > maxW) t = t.slice(0, -1);
        return t + "…";
      }

      let reduce = false;
      try {
        reduce = document.documentElement.getAttribute("data-perf") === "off" || !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
      } catch (_) {}

      if (!window._chartAnimState) window._chartAnimState = { intro: 0, hover: 0, hoverKey: null, lastStyle: "", sig: "" };
      const anim = window._chartAnimState;
      const sig = style + "|" + _rb.r + "|" + ranked.map(function (d) { return d.label + ":" + d.count; }).join(",");
      if (anim.lastStyle !== style) { anim.intro = 0; anim.hover = 0; anim.hoverKey = null; }
      else if (anim.sig !== sig) anim.intro = Math.min(anim.intro, 0.35);
      anim.lastStyle = style;
      anim.sig = sig;
      if (_snap) anim.snap = { c: _snap, t: 0 };
      if (reduce) { anim.intro = 1; }
      if (window._chartRafId) cancelAnimationFrame(window._chartRafId);

      // ---------- Radial ----------
      function drawRadial(T, e, hk, hv, hits) {
        const slots = SKIP_REASONS.slice();
        ranked.forEach(function (d) { if (slots.indexOf(d.label) < 0) slots.push(d.label); });
        const n = slots.length, step = (Math.PI * 2) / n, gap = step * 0.2, sweepMax = step - gap;
        const cx = w / 2, cy = h / 2 + 2, thick = 11;
        const R = Math.max(40, Math.min(w / 2 - 92, h / 2 - 52));
        const maxC = Math.max(1, ranked.length ? ranked[0].count : 1);
        ctx.lineCap = "round";
        for (let j = 0; j < n; j++) {
          const lab = slots[j], cnt = byReason[lab] || 0;
          const a0 = -Math.PI / 2 + step * j + gap / 2;
          const isH = hk === lab, dim = hk && !isH;
          ctx.globalAlpha = 1;
          ctx.shadowBlur = 0;
          ctx.beginPath();
          ctx.arc(cx, cy, R, a0, a0 + sweepMax);
          ctx.lineWidth = thick;
          ctx.strokeStyle = withAlpha(T.muted, 0.14);
          ctx.stroke();
          if (cnt > 0) {
            const len = Math.max(thick / R, (cnt / maxC) * sweepMax) * e;
            ctx.globalAlpha = dim ? 0.3 : 1;
            ctx.lineWidth = thick + (isH ? 4 * hv : 0);
            ctx.strokeStyle = isH ? T.text : T.accent;
            ctx.shadowColor = withAlpha(T.accent, 0.55);
            ctx.shadowBlur = isH ? 14 * hv : 5;
            ctx.beginPath();
            ctx.arc(cx, cy, R, a0, a0 + len);
            ctx.stroke();
          }
          ctx.shadowBlur = 0;
          const mid = a0 + sweepMax / 2, cs = Math.cos(mid), sn = Math.sin(mid);
          const lr = R + 20;
          const lx = cx + lr * cs, ly = cy + lr * sn;
          ctx.textAlign = cs > 0.3 ? "left" : cs < -0.3 ? "right" : "center";
          ctx.textBaseline = "middle";
          ctx.globalAlpha = dim ? 0.45 : 1;
          ctx.font = (isH ? "600 " : "") + "10px Inter, sans-serif";
          ctx.fillStyle = isH ? T.text : cnt > 0 ? T.muted : withAlpha(T.muted, 0.55);
          const ty = cs > 0.3 || cs < -0.3 ? ly : sn > 0 ? ly + 4 : ly - 12;
          ctx.fillText(aliasLabel(lab, w < 420 ? 11 : 16), lx, ty);
          if (cnt > 0) {
            ctx.font = "700 10px Inter, sans-serif";
            ctx.fillStyle = T.accent;
            ctx.fillText(String(cnt), lx, ty + 12);
          }
          ctx.globalAlpha = 1;
          hits.push({ shape: "arc", cx: cx, cy: cy, r0: R - thick - 8, r1: R + 54, a0: -Math.PI / 2 + step * j, a1: -Math.PI / 2 + step * (j + 1), key: lab, text: lab + "\n" + plural(cnt) + (cnt ? " · " + pct(cnt) + "%" : ""), filter: lab });
        }
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        if (hk && byReason[hk] !== undefined) {
          ctx.fillStyle = T.text;
          ctx.font = "700 30px Outfit, Inter, sans-serif";
          ctx.fillText(String(byReason[hk]), cx, cy - 10);
          ctx.fillStyle = T.accent;
          ctx.font = "600 11px Inter, sans-serif";
          ctx.fillText(fitText(aliasLabel(hk, 22), R * 1.4), cx, cy + 14);
          ctx.fillStyle = T.muted;
          ctx.font = "10px Inter, sans-serif";
          ctx.fillText(pct(byReason[hk]) + "% of skips", cx, cy + 30);
        } else {
          ctx.fillStyle = T.text;
          ctx.font = "700 34px Outfit, Inter, sans-serif";
          ctx.fillText(String(Math.round(total * e)), cx, cy - 8);
          ctx.fillStyle = T.muted;
          ctx.font = "600 10px Inter, sans-serif";
          ctx.fillText("TOTAL SKIPS", cx, cy + 20);
        }
      }

      // ---------- Ranked bars ----------
      function drawBars(T, e, hk, hv, hits) {
        const n = ranked.length;
        const rowH = Math.max(20, Math.min(30, (h - 30) / n));
        const y0 = Math.max(8, (h - n * rowH - (hasPrev ? 14 : 0)) / 2);
        const padL = 6, labW = Math.min(124, w * 0.3), barX = padL + labW + 12;
        const barMax = Math.max(40, w - barX - 78);
        let scaleMax = ranked[0].count;
        if (hasPrev) ranked.forEach(function (d) { scaleMax = Math.max(scaleMax, prevMap[d.label] || 0); });
        const bh = Math.min(12, rowH - 10);
        ctx.textBaseline = "middle";
        ranked.forEach(function (d, i) {
          const y = y0 + i * rowH, cy = y + rowH / 2;
          const isH = hk === d.label, dim = hk && !isH;
          if (isH) { ctx.fillStyle = withAlpha(T.accent, 0.08 * hv); rr(padL - 4, y + 1, w - padL * 2 + 8, rowH - 2, 7); ctx.fill(); }
          ctx.globalAlpha = dim ? 0.45 : 1;
          ctx.textAlign = "right";
          ctx.font = (isH ? "600 " : "") + "11px Inter, sans-serif";
          ctx.fillStyle = isH ? T.text : T.muted;
          ctx.fillText(fitText(aliasLabel(d.label, 22), labW), padL + labW, cy);
          ctx.fillStyle = withAlpha(T.muted, 0.12);
          rr(barX, cy - bh / 2, barMax, bh, bh / 2);
          ctx.fill();
          const bw = Math.max(bh, (d.count / scaleMax) * barMax * Math.min(1, Math.max(0, e * 1.15 - i * 0.04)));
          const g = ctx.createLinearGradient(barX, 0, barX + bw, 0);
          g.addColorStop(0, withAlpha(T.accent, 0.55));
          g.addColorStop(1, isH ? T.text : T.accent);
          ctx.fillStyle = g;
          rr(barX, cy - bh / 2, bw, bh, bh / 2);
          ctx.fill();
          if (hasPrev && prevMap[d.label] !== undefined) {
            const px = barX + (prevMap[d.label] / scaleMax) * barMax;
            ctx.fillStyle = withAlpha(T.text, 0.55);
            ctx.fillRect(px - 1, cy - bh / 2 - 3, 2, bh + 6);
          }
          ctx.textAlign = "left";
          ctx.font = "700 11px Inter, sans-serif";
          ctx.fillStyle = isH ? T.text : T.accent;
          const cnt = String(Math.round(d.count * Math.min(1, e * 1.1)));
          ctx.fillText(cnt, barX + bw + 8, cy);
          const cw = ctx.measureText(cnt).width;
          ctx.font = "10px Inter, sans-serif";
          ctx.fillStyle = T.muted;
          ctx.fillText(pct(d.count) + "%", barX + bw + 8 + cw + 6, cy);
          ctx.globalAlpha = 1;
          const pv = prevMap[d.label] || 0;
          hits.push({ shape: "rect", x: 0, y: y, w: w, h: rowH, key: d.label, text: d.label + "\n" + plural(d.count) + " · " + pct(d.count) + "%" + (hasPrev ? "\nBefore: " + pv : ""), filter: d.label });
        });
        if (hasPrev) {
          ctx.textAlign = "right";
          ctx.font = "10px Inter, sans-serif";
          ctx.fillStyle = withAlpha(T.muted, 0.9);
          ctx.fillText("▏ " + (_rb.cmp ? "vs " + _rb.cmp : "previous period"), w - 8, y0 + n * rowH + 8);
        }
      }

      // ---------- Bubbles ----------
      function drawBubbles(T, e, hk, hv, hits) {
        const items = ranked.slice(0, 12).map(function (d) { return { label: d.label, count: d.count, col: colorOf[d.label] || OTHER_COL }; });
        const maxC = items[0].count;
        const pad = 10, W = w - pad * 2, H = h - pad * 2;
        let k = Math.sqrt((W * H * 0.5) / items.reduce(function (s, d) { return s + d.count; }, 0) / Math.PI);
        const maxR = Math.min(W, H) * 0.34;
        k = Math.min(k, maxR / Math.sqrt(maxC));
        let placed = null;
        for (let tries = 0; tries < 14; tries++) {
          placed = [];
          let ok = true;
          for (let i = 0; i < items.length && ok; i++) {
            const r = Math.max(9, Math.sqrt(items[i].count) * k);
            let spot = null;
            for (let s = 0; s < 1400 && !spot; s++) {
              const ang = s * 0.55, rad = 2.2 * Math.sqrt(s) * (r > 20 ? 3 : 2.4);
              const x = w / 2 + Math.cos(ang) * rad * 1.35, y = h / 2 + Math.sin(ang) * rad;
              if (x - r < pad || x + r > w - pad || y - r < pad || y + r > h - pad) continue;
              if (placed.every(function (q) { return Math.hypot(q.x - x, q.y - y) >= q.r + r + 5; })) spot = { x: x, y: y };
            }
            if (!spot) ok = false; else placed.push({ x: spot.x, y: spot.y, r: r, it: items[i] });
          }
          if (ok) break;
          k *= 0.9;
          placed = null;
        }
        if (!placed) return;
        placed.forEach(function (q, i) {
          const d = q.it, isH = hk === d.label, dim = hk && !isH;
          const ee = Math.min(1, Math.max(0, e * 1.4 - i * 0.07));
          const pop = 1 - Math.pow(1 - ee, 3), r = q.r * pop * (1 + (isH ? 0.07 * hv : 0));
          if (r < 1) return;
          ctx.globalAlpha = dim ? 0.35 : 1;
          const g = ctx.createRadialGradient(q.x - r * 0.35, q.y - r * 0.4, r * 0.1, q.x, q.y, r);
          g.addColorStop(0, withAlpha(d.col, 0.95));
          g.addColorStop(1, withAlpha(d.col, 0.55));
          ctx.shadowColor = withAlpha(d.col, 0.5);
          ctx.shadowBlur = isH ? 22 * hv + 6 : 10;
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(q.x, q.y, r, 0, Math.PI * 2);
          ctx.fill();
          ctx.shadowBlur = 0;
          ctx.lineWidth = 1.2;
          ctx.strokeStyle = withAlpha("#ffffff", isH ? 0.65 : 0.22);
          ctx.stroke();
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillStyle = "rgba(255,255,255,0.96)";
          if (q.r >= 34) {
            ctx.font = "700 " + Math.min(20, Math.round(q.r * 0.42)) + "px Outfit, Inter, sans-serif";
            ctx.fillText(String(d.count), q.x, q.y - 6);
            ctx.font = "600 10px Inter, sans-serif";
            ctx.fillText(fitText(aliasLabel(d.label, 18), q.r * 1.7), q.x, q.y + 12);
          } else if (q.r >= 16) {
            ctx.font = "700 12px Inter, sans-serif";
            ctx.fillText(String(d.count), q.x, q.y);
          }
          ctx.globalAlpha = 1;
          hits.push({ shape: "arc", cx: q.x, cy: q.y, r0: 0, r1: q.r + 3, a0: 0, a1: Math.PI * 2, key: d.label, text: d.label + "\n" + plural(d.count) + " · " + pct(d.count) + "%", filter: d.label });
        });
        ctx.shadowBlur = 0;
        const hs = hk ? placed.filter(function (q) { return q.it.label === hk; })[0] : null;
        ctx.textAlign = "left";
        ctx.textBaseline = "top";
        ctx.font = "600 10px Inter, sans-serif";
        ctx.fillStyle = T.muted;
        ctx.fillText(hs ? "" : plural(total).replace("task", "skip") + " · size = share", 12, 8);
      }

// ---------- Trend (stacked columns over time) ----------
      let trendCache = null;
      function buildTrend() {
        if (trendCache) return trendCache;
        const hourMode = _rb.r === "day";
        const keys = [], labels = [], tips = [];
        let weekly = false;
        const dowOf = function (k) { const p = k.split("-"); return new Date(Date.UTC(+p[0], +p[1] - 1, +p[2])).getUTCDay(); };
        if (hourMode) {
          for (let i = 0; i < 24; i++) { keys.push(i); labels.push(i % 6 === 0 ? ["12a", "6a", "12p", "6p"][i / 6] : ""); tips.push((i % 12 || 12) + (i < 12 ? " AM" : " PM")); }
        } else {
          const todayK = tzDateKey(Date.now());
          let s = _rb.start, en = _rb.end < todayK ? _rb.end : todayK;
          if (_rb.r === "all") {
            let mn = "9999-99-99";
            filteredEntries.forEach(function (x) { if (x.skipExplanation && x.currentDate < mn) mn = x.currentDate; });
            s = mn === "9999-99-99" ? todayK : mn;
            en = todayK;
          }
          const days = [];
          for (let k = s, g = 0; k <= en && g < 800; k = dkAdd(k, 1), g++) days.push(k);
          if (days.length > 70) {
            weekly = true;
            days.forEach(function (k) { const ws = dkAdd(k, -dowOf(k)); if (keys[keys.length - 1] !== ws) keys.push(ws); });
          } else days.forEach(function (k) { keys.push(k); });
          const stepL = Math.max(1, Math.ceil(keys.length / 6));
          keys.forEach(function (k, i) {
            labels.push(i % stepL === 0 ? dkFmt(k, { month: "short", day: "numeric" }) : "");
            tips.push(weekly ? "Week of " + dkFmt(k, { month: "short", day: "numeric" }) : dkFmt(k, { weekday: "short", month: "short", day: "numeric" }));
          });
        }
        const idx = {};
        keys.forEach(function (k, i) { idx[k] = i; });
        const seriesKeys = slices.map(function (s) { return s.label; });
        const data = keys.map(function () { const o = {}; seriesKeys.forEach(function (k) { o[k] = 0; }); o._t = 0; return o; });
        filteredEntries.forEach(function (x) {
          if (!x.skipExplanation) return;
          let bk;
          if (hourMode) {
            const ms = Date.parse(x.endISO || x.loggedAtISO);
            if (!isFinite(ms)) return;
            bk = parseInt(partsInTz(ms, { hour: "numeric", hour12: false }).hour, 10) % 24;
          } else bk = weekly ? dkAdd(x.currentDate, -dowOf(x.currentDate)) : x.currentDate;
          const i = idx[bk];
          if (i === undefined) return;
          const sk = colorOf[x.skipExplanation] === OTHER_COL ? "Other" : x.skipExplanation;
          if (data[i][sk] === undefined) return;
          data[i][sk]++;
          data[i]._t++;
        });
        trendCache = { hourMode: hourMode, weekly: weekly, keys: keys, labels: labels, tips: tips, data: data, seriesKeys: seriesKeys };
        return trendCache;
      }
      function drawTrend(T, e, hk, hv, hits) {
        const tr = buildTrend();
        const n = tr.keys.length;
        const padL = 30, padR = 12, padB = 22;
        ctx.textBaseline = "middle";
        ctx.textAlign = "left";
        ctx.font = "10.5px Inter, sans-serif";
        let lx = padL;
        slices.forEach(function (s) {
          const tx = s.other ? "Other" : aliasLabel(s.label, 14);
          const tw = ctx.measureText(tx).width;
          if (lx + tw + 22 > w - padR) return;
          ctx.fillStyle = s.col;
          ctx.beginPath(); ctx.arc(lx + 4, 15, 4, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = T.muted;
          ctx.fillText(tx, lx + 13, 15);
          lx += tw + 26;
        });
        const top = 34, bot = h - padB, x0 = padL, x1 = w - padR;
        let mx = 1;
        tr.data.forEach(function (d) { if (d._t > mx) mx = d._t; });
        const ymax = mx <= 4 ? 4 : Math.ceil(mx / 2) * 2;
        ctx.textAlign = "right";
        ctx.font = "10px Inter, sans-serif";
        [0, ymax / 2, ymax].forEach(function (v) {
          const y = bot - (v / ymax) * (bot - top);
          ctx.strokeStyle = withAlpha(T.muted, v === 0 ? 0.3 : 0.12);
          ctx.lineWidth = 1;
          ctx.setLineDash(v === 0 ? [] : [3, 4]);
          ctx.beginPath(); ctx.moveTo(x0, Math.round(y) + 0.5); ctx.lineTo(x1, Math.round(y) + 0.5); ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = T.muted;
          ctx.fillText(String(v), x0 - 6, y);
        });
        const xs = tr.keys.map(function (k, i) { return n === 1 ? (x0 + x1) / 2 : x0 + (i * (x1 - x0)) / (n - 1); });
        const sx = n === 1 ? [x0, x1] : xs;
        ctx.textAlign = "center";
        tr.labels.forEach(function (lb, i) { if (lb) { ctx.fillStyle = T.muted; ctx.fillText(lb, Math.min(x1 - 8, Math.max(x0 + 8, xs[i])), bot + 12); } });
        // stacked layers, bottom to top
        const keys = tr.seriesKeys, layers = [], run = tr.data.map(function () { return 0; });
        keys.forEach(function (sk) {
          const lo = run.slice();
          tr.data.forEach(function (d, i) { run[i] += d[sk] || 0; });
          layers.push({ sk: sk, lo: lo, hi: run.slice() });
        });
        const Y = function (v) { return bot - (v / ymax) * (bot - top) * e; };
        function tangents(ys) {
          const m = [], len = ys.length, dx = (x1 - x0) / Math.max(1, len - 1);
          const dl = [];
          for (let i = 0; i < len - 1; i++) dl.push((ys[i + 1] - ys[i]) / dx);
          for (let i = 0; i < len; i++) m.push(i === 0 ? dl[0] || 0 : i === len - 1 ? dl[len - 2] || 0 : dl[i - 1] * dl[i] <= 0 ? 0 : (dl[i - 1] + dl[i]) / 2);
          for (let i = 0; i < len - 1; i++) {
            if (dl[i] === 0) { m[i] = 0; m[i + 1] = 0; continue; }
            const a = m[i] / dl[i], b = m[i + 1] / dl[i], s = a * a + b * b;
            if (s > 9) { const tau = 3 / Math.sqrt(s); m[i] = tau * a * dl[i]; m[i + 1] = tau * b * dl[i]; }
          }
          return m;
        }
        function curve(vals) {
          const ys = vals.map(Y), m = tangents(ys), segs = [];
          if (n === 1) return [{ p0: [x0, ys[0]], c1: [x0, ys[0]], c2: [x1, ys[0]], p1: [x1, ys[0]] }];
          for (let i = 0; i < n - 1; i++) {
            const dx = (xs[i + 1] - xs[i]) / 3;
            segs.push({ p0: [xs[i], ys[i]], c1: [xs[i] + dx, ys[i] + m[i] * dx], c2: [xs[i + 1] - dx, ys[i + 1] - m[i + 1] * dx], p1: [xs[i + 1], ys[i + 1]] });
          }
          return segs;
        }
        layers.forEach(function (L, li) {
          if (!L.hi.some(function (v, i) { return v > L.lo[i]; })) return;
          const up = curve(L.hi), dn = curve(L.lo);
          const col = (slices.filter(function (s) { return s.label === L.sk; })[0] || {}).col || OTHER_COL;
          ctx.beginPath();
          ctx.moveTo(up[0].p0[0], up[0].p0[1]);
          up.forEach(function (s) { ctx.bezierCurveTo(s.c1[0], s.c1[1], s.c2[0], s.c2[1], s.p1[0], s.p1[1]); });
          const last = dn[dn.length - 1];
          ctx.lineTo(last.p1[0], last.p1[1]);
          for (let i = dn.length - 1; i >= 0; i--) ctx.bezierCurveTo(dn[i].c2[0], dn[i].c2[1], dn[i].c1[0], dn[i].c1[1], dn[i].p0[0], dn[i].p0[1]);
          ctx.closePath();
          const g = ctx.createLinearGradient(0, top, 0, bot);
          g.addColorStop(0, withAlpha(col, 0.92));
          g.addColorStop(1, withAlpha(col, 0.5));
          ctx.fillStyle = g;
          ctx.fill();
          ctx.beginPath();
          ctx.moveTo(up[0].p0[0], up[0].p0[1]);
          up.forEach(function (s) { ctx.bezierCurveTo(s.c1[0], s.c1[1], s.c2[0], s.c2[1], s.p1[0], s.p1[1]); });
          ctx.lineWidth = 1.4;
          ctx.strokeStyle = withAlpha("#ffffff", 0.35);
          ctx.stroke();
        });
        // crosshair
        const hi = hk && hk.charAt(0) === "b" ? parseInt(hk.slice(1), 10) : -1;
        if (hi >= 0 && hv > 0.01) {
          const cx = xs[hi];
          ctx.strokeStyle = withAlpha(T.text, 0.35 * hv);
          ctx.lineWidth = 1;
          ctx.setLineDash([3, 3]);
          ctx.beginPath(); ctx.moveTo(Math.round(cx) + 0.5, top - 4); ctx.lineTo(Math.round(cx) + 0.5, bot); ctx.stroke();
          ctx.setLineDash([]);
          layers.forEach(function (L) {
            if (L.hi[hi] <= L.lo[hi]) return;
            const col = (slices.filter(function (s) { return s.label === L.sk; })[0] || {}).col || OTHER_COL;
            ctx.fillStyle = col;
            ctx.strokeStyle = T.text;
            ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.arc(cx, Y(L.hi[hi]), 3.5 * hv, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          });
        }
        const bw = n === 1 ? x1 - x0 : (x1 - x0) / (n - 1);
        const canDrill = !tr.hourMode && !tr.weekly;
        tr.keys.forEach(function (k, i) {
          const d = tr.data[i];
          let tip = tr.tips[i] + "\n" + d._t + (d._t === 1 ? " skip" : " skips");
          keys.forEach(function (sk) { if (d[sk]) tip += "\n" + (sk === "Other" ? "Other" : aliasLabel(sk, 22)) + ": " + d[sk]; });
          hits.push({ shape: "rect", x: xs[i] - bw / 2, y: top - 4, w: bw, h: bot - top + 4, key: "b" + i, text: tip + (canDrill ? "\nClick to open this day" : ""), onClick: canDrill ? function () { setDashRange("day"); state.dashDate = k; renderDashboard(); } : null });
        });
      }

      // ---------- Frame ----------
      const MIN_PULSE = 0.015;
      function draw() {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);
        const hits = [];
        canvas._hits = hits;
        const T = theme();
        const e = easeOut(Math.min(1, anim.intro));
        ctx.shadowBlur = 0;
        ctx.globalAlpha = 1;
        if (!total) {
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          if (style === "polar" || style === "donut") {
            ctx.beginPath();
            ctx.arc(w / 2, h / 2, Math.min(70, h / 2 - 30), 0, Math.PI * 2);
            ctx.lineWidth = 12;
            ctx.strokeStyle = withAlpha(T.muted, 0.12);
            ctx.stroke();
          }
          ctx.fillStyle = T.muted;
          ctx.font = "13px Inter, sans-serif";
          ctx.fillText("No skips in this period", w / 2, h / 2);
          return;
        }
        const hk = anim.hoverKey, hv = anim.hover;
        if (style === "polar") drawRadial(T, e, hk, hv, hits);
        else if (style === "bars") drawBars(T, e, hk, hv, hits);
        else if (style === "bubbles") drawBubbles(T, e, hk, hv, hits);
        else drawTrend(T, e, hk, hv, hits);
        ctx.shadowBlur = 0;
        ctx.globalAlpha = 1;
        if (anim.snap) {
          const k = easeOut(Math.min(1, anim.snap.t));
          ctx.globalAlpha = 1 - k;
          const sc = 1 + 0.05 * k;
          ctx.drawImage(anim.snap.c, (w - w * sc) / 2, (h - h * sc) / 2, w * sc, h * sc);
          ctx.globalAlpha = 1;
        }
      }

      function loop() {
        let changed = false;
        if (anim.snap) { anim.snap.t += 0.06; changed = true; if (anim.snap.t >= 1) anim.snap = null; }
        if (anim.intro < 1) { anim.intro = reduce ? 1 : Math.min(1, anim.intro + 0.045); changed = true; }
        const target = anim.hoverKey ? 1 : 0;
        if (Math.abs(anim.hover - target) > MIN_PULSE) { anim.hover += (target - anim.hover) * (reduce ? 1 : 0.2); changed = true; }
        else if (anim.hover !== target) { anim.hover = target; changed = true; }
        if (changed) draw();
        if (changed) window._chartRafId = requestAnimationFrame(loop);
        else window._chartRafId = null;
      }
      function kick() { if (!window._chartRafId) window._chartRafId = requestAnimationFrame(loop); }

      draw();
      window._chartRafId = requestAnimationFrame(loop);

      function hitTest(mx, my) {
        const hs = canvas._hits || [];
        for (let i = hs.length - 1; i >= 0; i--) {
          const q = hs[i];
          if (q.shape === "rect") {
            if (mx >= q.x && mx <= q.x + q.w && my >= q.y && my <= q.y + q.h) return q;
          } else {
            const dx = mx - q.cx, dy = my - q.cy, d = Math.hypot(dx, dy);
            if (d < q.r0 || d > q.r1) continue;
            let rel = Math.atan2(dy, dx) - q.a0;
            while (rel < 0) rel += Math.PI * 2;
            while (rel >= Math.PI * 2) rel -= Math.PI * 2;
            if (rel <= q.a1 - q.a0) return q;
          }
        }
        return null;
      }
      canvas.onmousemove = function (ev) {
        const r = canvas.getBoundingClientRect();
        const q = hitTest(ev.clientX - r.left, ev.clientY - r.top);
        const key = q ? q.key : null;
        if (key !== anim.hoverKey) {
          anim.hoverKey = key;
          canvas.style.cursor = q && (q.filter || q.onClick) ? "pointer" : "";
          kick();
        }
        if (q) showTooltip(ev, q.text);
        else hideTooltip();
      };
      canvas.onclick = function (ev) {
        const r = canvas.getBoundingClientRect();
        const q = hitTest(ev.clientX - r.left, ev.clientY - r.top);
        if (!q) return;
        if (q.onClick) q.onClick();
        else if (q.filter) toggleReasonFilter(q.filter);
      };
      canvas.onmouseleave = function () {
        anim.hoverKey = null;
        canvas.style.cursor = "";
        hideTooltip();
        kick();
      };

      if (window._chartResizeListener) window.removeEventListener("resize", window._chartResizeListener);
      window._chartResizeListener = function () {
        if (state.tab === "dashboard") {
          clearTimeout(window._chartResizeTimeout);
          window._chartResizeTimeout = setTimeout(function () { renderDashboard(); }, 100);
        }
      };
      window.addEventListener("resize", window._chartResizeListener);
    }

