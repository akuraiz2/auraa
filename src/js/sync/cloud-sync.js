    // =====================================================================
    // v5.50 CLOUD SYNC: the queue and the last 60 days of the work log live in Firebase Realtime Database
    // (free Spark plan), so every PC signed in to the same account sees the same tasks without saving.
    //   /u/{uid}/q/t/{taskId}      one task each (view-only fields like "collapsed" stay on the PC)
    //   /u/{uid}/q/del/{taskId}    removal time, kept 3 days so an offline PC can't push a removed task back
    //   /u/{uid}/l/{yyyy-mm-dd}/{entryId}   work log entries
    // Every change is a 3-way merge against "base": the last version this PC knows the cloud had.
    //   only this PC changed it -> send it; only the cloud changed it -> take it; both -> removal wins,
    //   otherwise this PC wins. Base is saved per PC, so offline edits and reloads are not lost.
    // Drive stays as a daily backup and is never merged back into the queue while this is on.
    // Admin kill switch: Control Center > Features > Cloud task sync = Off brings back local + Drive only.
    // =====================================================================
    const AuraSync = (function () {
      const DB_URL = "https://aura-2323z-default-rtdb.asia-southeast1.firebasedatabase.app";
      const SDK = "https://www.gstatic.com/firebasejs/10.8.0/firebase-database-compat.js";
      const LOG_DAYS = 60, DEL_KEEP = 3 * 864e5, VIEW = { collapsed: 1, copyOpen: 1, commentOpen: 1 };
      let rdb = null, uid = "", root = null, qRef = null, dayRef = null, dayKey = "", connRef = null;
      let on = false, connected = false, sdkP = null, cloudQ = null, waitFocus = false, flushT = 0, logT = 0, logFull = false;
      const inflight = {}, linflight = {};
      let pending = 0;

      const enabled = function () { try { return !(window.AuraApp && AuraApp.feat && !AuraApp.feat("cloudq")); } catch (e) { return true; } };
      const key = function (n) { return "aura.sync." + n + "." + uid; };
      const safe = function (k) { return String(k).replace(/[.#$\[\]\/]/g, "_"); };
      // Canonical form: what the cloud would store (no null/empty values, sorted keys) so equal data compares equal.
      function canon(v) {
        if (Array.isArray(v)) { const a = v.map(canon).filter(function (x) { return x !== undefined; }); return a.length ? a : undefined; }
        if (v && typeof v === "object") { const o = {}; Object.keys(v).sort().forEach(function (k) { const c = canon(v[k]); if (c !== undefined) o[k] = c; }); return Object.keys(o).length ? o : undefined; }
        if (v === null || v === undefined || (typeof v === "number" && !isFinite(v))) return undefined;
        return v;
      }
      const str = function (v) { return JSON.stringify(canon(v)) || ""; };
      function hash(s) { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36) + "." + s.length; }
      function taskOut(d, i) { const o = {}; Object.keys(d).forEach(function (k) { if (!VIEW[k]) o[k] = d[k]; }); o.o = i; return canon(o); }
      function load(n) { try { return JSON.parse(localStorage.getItem(key(n)) || "{}") || {}; } catch (e) { return {}; } }
      function save(n, v) { try { localStorage.setItem(key(n), JSON.stringify(v)); } catch (e) { } }
      function localDrafts() { const d = Store.get(STORAGE_KEYS.drafts, null); return d && Array.isArray(d.tasks) ? d.tasks : []; }
      function doneIds() { const s = new Set(); (state.logEntries || []).forEach(function (e) { if (e && e.syncStatus !== "Voided" && e.idempotencyKey) s.add(e.idempotencyKey); }); return s; }

      // ---------- header pill ----------
      function pill() {
        if (!on) return;
        const p = document.getElementById("storage-status"), t = document.getElementById("storage-status-text"); if (!p || !t) return;
        const connected2 = connected && navigator.onLine !== false;
        const txt = !connected2 ? "Offline · saved here" : pending ? "Syncing…" : "Synced live";
        p.setAttribute("data-sync", !connected2 ? "paused" : pending ? "busy" : "ok"); t.textContent = txt;
        p.title = !connected2 ? "No connection. Your changes are kept on this PC and sync when you are back online." : "Your queue and log sync to every PC you sign in on.";
      }

      // ---------- queue ----------
      function mergeQueue(base, local, cloudT, cloudDel) {
        const L = {}, out = [], push = {}, done = doneIds();
        local.forEach(function (d, i) { if (d && d.id) L[d.id] = { d: d, s: str(taskOut(d, i)), i: i }; });
        const ids = new Set(Object.keys(L).concat(Object.keys(cloudT), Object.keys(base)));
        ids.forEach(function (id) {
          const b = base[id], l = L[id], c = cloudT[id], cs = c ? str(c) : undefined;
          const lch = (l ? l.s : undefined) !== b;
          if (!lch) {                                      // this PC did not touch it: the cloud decides
            if (c && !done.has(id)) out.push({ d: fromCloud(c, l && l.d), o: c.o, cs: cs });
            else if (c) push[id] = null;                   // logged on this PC already
            return;
          }
          if (!l) { if (c) push[id] = null; return; }      // removed here: removal wins
          if (cloudDel[id] || done.has(id)) { if (c) push[id] = null; return; } // removed or logged elsewhere
          out.push({ d: l.d, o: l.i, s: l.s, mine: 1 });
          if (cs !== l.s) push[id] = taskOut(l.d, l.i);
        });
        out.sort(function (a, b) { return (a.o - b.o) || (b.mine ? 1 : 0) - (a.mine ? 1 : 0) || String(b.d.createdAt || "").localeCompare(String(a.d.createdAt || "")); });
        return { list: out, push: push };
      }
      function fromCloud(c, prev) { const d = {}; Object.keys(c).forEach(function (k) { if (k !== "o") d[k] = c[k]; }); if (prev) Object.keys(VIEW).forEach(function (k) { if (prev[k] !== undefined) d[k] = prev[k]; }); return d; }
      function typingInQueue() { // the newest task's card (preview-slot) and the queue list
        const a = document.activeElement; if (!a || !/INPUT|TEXTAREA|SELECT/.test(a.tagName) && !a.isContentEditable) return false;
        return ["queue", "preview-slot"].some(function (id) { const n = document.getElementById(id); return n && n.contains(a); });
      }

      function syncQueue() {
        if (!on || !cloudQ) return;
        const base = load("qb"), local = localDrafts(), t = cloudQ.t || {}, del = cloudQ.del || {};
        const r = mergeQueue(base, local, t, del), nb = {};
        // base = what the cloud has. Tasks being sent keep their old base until the cloud confirms them (send()).
        r.list.forEach(function (x) {
          const id = x.d.id;
          if (!x.mine) nb[id] = x.cs;
          else if (!(id in r.push) && t[id]) nb[id] = x.s;          // cloud already equals this PC
          else if (base[id] !== undefined) nb[id] = base[id];
        });
        Object.keys(r.push).forEach(function (id) { if (r.push[id] === null && base[id] !== undefined) nb[id] = base[id]; });
        const next = r.list.map(function (x) { return x.d; });
        const same = next.length === local.length && next.every(function (d, i) { return d.id === local[i].id && str(taskOut(d, i)) === str(taskOut(local[i], i)); });
        // While someone types in a task card, cloud changes wait (and base must wait with them,
        // or the waiting tasks would look like they were removed on this PC).
        if (!same && typingInQueue()) { defer(); send(r.push); return; }
        save("qb", nb);
        if (!same) apply(next, local);
        send(r.push);
      }
      function defer() {
        if (waitFocus) return; waitFocus = true;
        document.addEventListener("focusout", function f() { setTimeout(function () { if (typingInQueue()) return; document.removeEventListener("focusout", f, true); waitFocus = false; syncQueue(); }, 50); }, true);
      }
      function apply(next, local) {
        const gone = local.map(function (d) { return d.id; }).filter(function (id) { return !next.some(function (d) { return d.id === id; }); });
        Store.set(STORAGE_KEYS.drafts, { v: 3, tasks: next, savedAt: new Date().toISOString() });
        try { if (gone.length) tombAdd(gone); } catch (e) { }
        try { loadDrafts(); renderQueue(); renderSessionNote(); } catch (e) { console.warn("sync render", e); }
      }
      function send(push) {
        const ids = Object.keys(push).filter(function (id) { const s = push[id] === null ? "-" : str(push[id]); if (inflight[id] === s) return false; inflight[id] = s; return true; });
        if (!ids.length) return;
        const up = {}, now = Date.now();
        ids.forEach(function (id) { up["t/" + safe(id)] = push[id]; if (push[id] === null) up["del/" + safe(id)] = now; else up["del/" + safe(id)] = null; });
        pending++; pill();
        qRef.update(up).then(function () {
          const b = load("qb");
          ids.forEach(function (id) { if (push[id] === null) delete b[id]; else b[id] = str(push[id]); if (inflight[id] === (push[id] === null ? "-" : str(push[id]))) delete inflight[id]; });
          save("qb", b);
        }, function (e) { ids.forEach(function (id) { delete inflight[id]; }); console.warn("Cloud sync write failed", e); })
          .then(function () { pending = Math.max(0, pending - 1); pill(); clearTimeout(flushT); flushT = setTimeout(syncQueue, 50); }); // re-check against the newest cloud copy
      }
      function pruneDel() {
        const del = (cloudQ && cloudQ.del) || {}, up = {}, cut = Date.now() - DEL_KEEP;
        Object.keys(del).forEach(function (id) { if (!(del[id] > cut)) up["del/" + id] = null; });
        if (Object.keys(up).length) qRef.update(up).catch(function () { });
      }

      // ---------- work log (last 60 days) ----------
      const dayOf = function (e) { return e.currentDate || tzDateKey(Date.parse(e.submittedAtISO || e.loggedAtISO || e.endISO || "") || Date.now()); };
      const cutoff = function () { return tzDateKey(Date.now() - LOG_DAYS * 864e5); };
      function logIn(entries) { // merge cloud entries into this PC's log (base says which ones we removed on purpose)
        const lb = load("lb"), have = new Map((state.logEntries || []).map(function (e) { return [e.entryId, e]; }));
        const add = [], kill = {};
        entries.forEach(function (c) {
          if (!c || !c.entryId) return;
          const l = have.get(c.entryId);
          if (!l) { if (lb[c.entryId] !== undefined) kill[dayOf(c) + "/" + safe(c.entryId)] = null; else add.push(c); return; }
          const ls = hash(str(l)), cs = hash(str(c));
          if (ls !== cs && ls === lb[c.entryId]) add.push(c);   // only the cloud changed it (a void or edit on another PC)
        });
        if (Object.keys(kill).length) root.child("l").update(kill).catch(function () { });
        if (!add.length) return false;
        const merged = mergeLogs(state.logEntries, add), byId = new Map(add.map(function (e) { return [e.entryId, e]; }));
        state.logEntries = merged.map(function (e) { const c = byId.get(e.entryId); return c && have.has(e.entryId) ? c : e; });
        LogDB.putAll(state.logEntries).catch(function (e) { console.warn("IDB save failed", e); });
        add.forEach(function (c) { lb[c.entryId] = hash(str(c)); }); save("lb", lb);
        try { renderDashboard(); renderSessionNote(); updateDailyGoal(); updateStreakUI(); } catch (e) { }
        return true;
      }
      function logOut(only) { // send entries that changed on this PC since the cloud last had them
        if (!on || !root) return;
        const lb = load("lb"), cut = cutoff(), up = {}, sent = {};
        const list = only && only.length ? only : (state.logEntries || []);
        list.forEach(function (e) {
          if (!e || !e.entryId || dayOf(e) < cut) return;
          const h = hash(str(e)); if (lb[e.entryId] === h || linflight[e.entryId] === h) return;
          up[dayOf(e) + "/" + safe(e.entryId)] = canon(JSON.parse(JSON.stringify(e))); sent[e.entryId] = h; linflight[e.entryId] = h;
        });
        if (!only) { // full pass: entries removed on this PC since the last sync (undo, delete)
          const have = new Set((state.logEntries || []).map(function (e) { return e.entryId; })), days = load("ld");
          Object.keys(lb).forEach(function (id) { if (!have.has(id)) { if (days[id]) up[days[id] + "/" + safe(id)] = null; sent[id] = null; } });
        }
        const keys = Object.keys(up); if (!keys.length) return;
        pending++; pill();
        root.child("l").update(up).then(function () {
          const b = load("lb"), d = load("ld");
          Object.keys(sent).forEach(function (id) { if (sent[id] === null) { delete b[id]; delete d[id]; } else { b[id] = sent[id]; const e = (state.logEntries || []).find(function (x) { return x.entryId === id; }); if (e) d[id] = dayOf(e); } if (linflight[id] === sent[id]) delete linflight[id]; });
          const cut2 = cutoff(); Object.keys(d).forEach(function (id) { if (d[id] < cut2) { delete d[id]; delete b[id]; } });
          save("lb", b); save("ld", d);
        }, function (e) { Object.keys(sent).forEach(function (id) { delete linflight[id]; }); console.warn("Cloud log write failed", e); })
          .then(function () { pending = Math.max(0, pending - 1); pill(); });
      }
      function pullLog() {
        const cut = cutoff();
        return root.child("l").orderByKey().startAt(cut).once("value").then(function (s) {
          const v = s.val() || {}, all = [];
          Object.keys(v).forEach(function (day) { Object.keys(v[day] || {}).forEach(function (id) { all.push(v[day][id]); }); });
          logIn(all); logOut();
          // old days leave the cloud (this PC keeps its full history locally)
          root.child("l").orderByKey().endBefore(cut).limitToFirst(5).once("value").then(function (o) { const up = {}; Object.keys(o.val() || {}).forEach(function (d) { up[d] = null; }); if (Object.keys(up).length) root.child("l").update(up); }).catch(function () { });
        });
      }
      function watchToday() {
        const k = tzDateKey(Date.now()); if (dayRef && dayKey === k) return;
        if (dayRef) dayRef.off("value"); dayKey = k; dayRef = root.child("l/" + k);
        dayRef.on("value", function (s) { const v = s.val() || {}; logIn(Object.keys(v).map(function (id) { return v[id]; })); });
      }

      // ---------- start / stop ----------
      function loadSdk() {
        if (firebase.database) return Promise.resolve();
        if (!sdkP) sdkP = new Promise(function (res, rej) { const s = document.createElement("script"); s.src = SDK; s.onload = res; s.onerror = function () { sdkP = null; rej(new Error("Realtime Database SDK did not load")); }; document.head.appendChild(s); });
        return sdkP;
      }
      async function start() {
        if (on || !state.user || !enabled()) return;
        const u = firebase.auth().currentUser; if (!u || !u.uid) return;
        try { await loadSdk(); } catch (e) { console.warn(e.message); return; }
        if (on || !state.user) return;
        uid = u.uid; rdb = firebase.app().database(DB_URL); root = rdb.ref("u/" + uid); qRef = root.child("q");
        on = true;
        connRef = rdb.ref(".info/connected");
        connRef.on("value", function (s) { connected = !!s.val(); pill(); if (connected) watchToday(); });
        qRef.on("value", function (s) {
          const first = !cloudQ; cloudQ = s.val() || {};
          syncQueue();
          if (first) { pruneDel(); pullLog().catch(function (e) { console.warn("Cloud log pull failed", e); }); }
        }, function (e) { console.warn("Cloud sync read failed", e); stop(); });
        window.addEventListener("online", pill); window.addEventListener("offline", pill);
        pill();
      }
      function stop() {
        if (!on) return;
        try { qRef.off("value"); if (dayRef) dayRef.off("value"); if (connRef) connRef.off("value"); } catch (e) { }
        on = false; cloudQ = null; dayRef = null; dayKey = "";
        try { syncPill("", ""); setStorageIndicator("local"); } catch (e) { }
      }
      return {
        start: start, stop: stop,
        check: function () { if (enabled()) start(); else stop(); },
        owns: function () { return on; },               // true = the cloud owns the queue (Drive must not merge it)
        queueChanged: function () { if (!on || !cloudQ) return; clearTimeout(flushT); flushT = setTimeout(syncQueue, 250); },
        logChanged: function (only) { if (!on) return; if (!only || !only.length) logFull = true; clearTimeout(logT); logT = setTimeout(function () { const full = logFull; logFull = false; logOut(full ? null : only); }, 600); },
        status: function () { return { on: on, connected: connected, pending: pending, uid: uid }; }
      };
    })();
    window.AuraSync = AuraSync;
