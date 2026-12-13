    // =====================================================================
    // CROSS-PC SAFETY  (Phase 1: new-PC guard, Phase 2: merge hardening)
    // =====================================================================
    const RESTORE_FLAG = "sc3tf.restoreDone";
    const DRIVE_PREV_NAME = "sc3_backup.prev.json";
    const PREV_REFRESH_MS = 60 * 60 * 1000; // refresh the "previous backup" copy at most hourly
    let restoreArmed = false;
    // v3.77g: while set, cloud saves never merge Drive drafts back into the
    // queue. Only the FAB "Clear saved queue" sets it, so its wipe also wipes
    // the backup copy instead of resurrecting it mid-save.
    let queuePurgeMode = false;

    function isRestoreDone() {
      return !!(state.user && state.user.email &&
        Store.get(RESTORE_FLAG, null) === state.user.email.toLowerCase());
    }
    function updateRestoreGuardUI() {
      const locked = !!(state.user && state.user.email) && !isRestoreDone();
      document.body.classList.toggle("restore-guard", locked);
      const tip = locked ? "Restore from Drive first" : "";
      document.querySelectorAll('.fab-action-btn[onclick^="triggerQuickCloudSave"], #cfg-cloud-save')
        .forEach(function (b) {
          if (locked) { b.dataset.guardTitle = b.title || ""; b.title = tip; b.setAttribute("aria-disabled", "true"); }
          else { if (b.dataset.guardTitle !== undefined) b.title = b.dataset.guardTitle; b.removeAttribute("aria-disabled"); }
        });
    }
    function markRestoreDone() {
      if (state.user && state.user.email) Store.set(RESTORE_FLAG, state.user.email.toLowerCase());
      updateRestoreGuardUI();
    }
    // Called after sign-in / session resume. Locks Save until a restore has run,
    // then restores on the user's first click (browsers block Drive popups without a click).
    function armRestoreGuard() {
      updateRestoreGuardUI();
      if (isRestoreDone() || restoreArmed) return;
      restoreArmed = true;
      cloudStatus("Click anywhere to restore your Drive backup before saving.");
      document.addEventListener("pointerdown", function () {
        restoreArmed = false;
        if (isRestoreDone() || driveRestoring || !state.user) return;
        cloudRestore(true);
      }, { once: true, capture: true });
    }

    // --- merge helpers (symmetrical: same rules for Save and Restore) ---
    function voidEventTime(e) {
      return Math.max(Date.parse(e.voidedAtISO || "") || 0, Date.parse(e.unvoidedAtISO || "") || 0);
    }
    // Same entry on two PCs: the most recent void/un-void wins; a legacy
    // void with no timestamp on the other side still wins over an untouched copy.
    function pickEntry(localE, remoteE) {
      const lv = localE.syncStatus === "Voided", rv = remoteE.syncStatus === "Voided";
      if (lv === rv) return localE;
      const lt = voidEventTime(localE), rt = voidEventTime(remoteE);
      if (lt === rt) return lv ? localE : remoteE; // tie -> Voided wins
      return lt > rt ? localE : remoteE;
    }
    // Merge two logs.
    //  1) Entries are matched by entryId only (void-aware via pickEntry).
    //  2) Cross-PC duplicates: when PC1 and PC2 each logged the same queue task, they hold two
    //     LIVE entries with the same idempotencyKey and different entryIds. Only then is one
    //     dropped (the same one on both PCs: the smaller entryId, so they converge).
    //  A voided entry and its re-logged replacement share the key too, but one is voided, so
    //  they are never treated as duplicates. (That mix-up used to make the count fall by a few
    //  after a restore until a refresh, and silently dropped entries from the Drive copy.)
    function mergeLogs(localArr, remoteArr) {
      const byId = new Map(), out = [], lIds = new Set(), rIds = new Set();
      (localArr || []).forEach(function (e) { if (e && e.entryId) lIds.add(e.entryId); });
      (remoteArr || []).forEach(function (e) { if (e && e.entryId) rIds.add(e.entryId); });
      function add(e, isLocal) {
        if (!e) return;
        if (!e.entryId) { out.push(e); return; }
        const hit = byId.get(e.entryId);
        if (hit) {
          const picked = isLocal ? pickEntry(e, hit) : pickEntry(hit, e);
          const i = out.indexOf(hit);
          if (i >= 0) out[i] = picked;
          byId.set(e.entryId, picked);
          return;
        }
        out.push(e);
        byId.set(e.entryId, e);
      }
      (localArr || []).forEach(function (e) { add(e, true); });   // keep local order
      (remoteArr || []).forEach(function (e) { add(e, false); }); // then append what only the cloud has
      const groups = new Map();
      out.forEach(function (e) {
        if (e.entryId && e.idempotencyKey && e.syncStatus !== "Voided") {
          const g = groups.get(e.idempotencyKey) || []; g.push(e); groups.set(e.idempotencyKey, g);
        }
      });
      const drop = new Set();
      groups.forEach(function (g) {
        if (g.length < 2) return;
        const lo = g.filter(function (e) { return lIds.has(e.entryId) && !rIds.has(e.entryId); });
        const ro = g.filter(function (e) { return rIds.has(e.entryId) && !lIds.has(e.entryId); });
        if (!lo.length || !ro.length) return;
        const keep = lo.concat(ro).sort(function (a, b) { return a.entryId < b.entryId ? -1 : 1; })[0];
        (lIds.has(keep.entryId) ? ro : lo).forEach(function (e) { drop.add(e); });
      });
      return drop.size ? out.filter(function (e) { return !drop.has(e); }) : out;
    }
    // Union of two queues, minus anything already logged (prevents "zombie" tasks).
    const STALE_MS = 30 * 36e5;
    function taskAge(t) { const ts = parseInt(String((t && t.id) || "").split("_")[1], 36); return ts > 1e12 ? Date.now() - ts : 0; }
    let stalePrompted = false;
    function staleQueuePrompt() {
      if (stalePrompted || !state.queue || !state.queue.length) return;
      const old = state.queue.filter(function (t) { return taskAge(t) > STALE_MS; });
      if (!old.length) return;
      stalePrompted = true;
      confirmDialog({ title: "Remove old tasks?", message: old.length + (old.length === 1 ? " task is" : " tasks are") + " from an earlier day. Remove " + (old.length === 1 ? "it" : "them") + " from your queue?", confirmLabel: "Remove old tasks" }).then(function (yes) {
        if (!yes) return;
        const ids = new Set(old.map(function (t) { return t.id; })), snap = state.queue.slice();
        state.queue = state.queue.filter(function (t) { return !ids.has(t.id); });
        recalcTimes(); persistDrafts(); renderQueue(); renderSessionNote();
        if (typeof DriveAutoSync !== "undefined") DriveAutoSync.schedule();
        toast(old.length + " old " + (old.length === 1 ? "task" : "tasks") + " removed.", "info", 6000, function () { state.queue = snap; recalcTimes(); persistDrafts(); renderQueue(); renderSessionNote(); });
      });
    }
    window.addEventListener("load", function () { setTimeout(staleQueuePrompt, 4500); });
    function mergeDrafts(localQ, remoteQ, mergedLog) {
      const done = new Set();
      (mergedLog || []).forEach(function (e) {
        if (e.syncStatus !== "Voided" && e.idempotencyKey) done.add(e.idempotencyKey);
      });
      const map = new Map();
      (localQ || []).forEach(function (t) { if (t && t.id) map.set(t.id, t); });
      const tb = tombGet();
      const stale = [], now = Date.now();
      (remoteQ || []).forEach(function (t) {
        if (!t || !t.id || map.has(t.id) || tb[t.id]) return;
        const ts = parseInt(String(t.id).split("_")[1], 36);
        if (ts > 1e12 && now - ts > STALE_MS) { stale.push(t.id); return; }
        map.set(t.id, t);
      });
      if (stale.length) tombAdd(stale);
      return Array.from(map.values()).filter(function (t) { return !done.has(t.id); });
    }
    function mergeTemplates(localT, remoteT) {
      const map = new Map();
      (localT || []).forEach(function (t) { if (t && t.id) map.set(t.id, t); });
      (remoteT || []).forEach(function (t) { if (t && t.id && !map.has(t.id)) map.set(t.id, t); });
      return Array.from(map.values());
    }

    // Every copy of the backup file (newest first). THROWS on any API error, so a hiccup is
    // never mistaken for "no backup exists" (which would unlock Save and overwrite the real one).
    async function driveFindBackups(token) {
      const q = encodeURIComponent("name = '" + DRIVE_FILE_NAME + "' and trashed = false");
      const data = await driveJson("https://www.googleapis.com/drive/v3/files?q=" + q + "&orderBy=modifiedTime%20desc&pageSize=10&fields=files(id,name,modifiedTime)", token, "Could not look up your Drive backup");
      return (data && data.files) || [];
    }
    async function driveJson(url, token, what) {
      const res = await fetch(url, { headers: { Authorization: "Bearer " + token } });
      if (res.status === 401) { driveAccessToken = null; driveTokenExpiry = 0; }
      if (!res.ok) throw new Error(what + " (" + res.status + ")");
      return res.json();
    }
    // Pull the current Drive backup into local state. THROWS if it can't be read,
    // so a failed merge can never turn into a blind overwrite.
    async function mergeFromRemote(token, file, silent) {
      let remoteData;
      try {
        remoteData = await driveJson("https://www.googleapis.com/drive/v3/files/" + file.id + "?alt=media", token, "Could not read your Drive backup");
      } catch (e) {
        throw new Error(e.message + ". Save stopped to protect your backup.");
      }
      if (!remoteData || remoteData._sc3fullbackup !== true) {
        throw new Error("Drive backup is unreadable or not an Aura backup. Save stopped to protect it.");
      }
      let changed = false;
      if (Array.isArray(remoteData.log)) {
        const merged = mergeLogs(state.logEntries, remoteData.log);
        const localMap = new Map(state.logEntries.map(function (e) { return [e.entryId, e]; }));
        if (merged.length !== state.logEntries.length || merged.some(function (e) { return localMap.get(e.entryId) !== e; })) {
          state.logEntries = merged;
          await LogDB.putAll(state.logEntries);
          changed = true;
        }
      }
      tombMerge(remoteData.queueTomb);
      if (!queuePurgeMode && !(window.AuraSync && AuraSync.owns()) && Array.isArray(remoteData.drafts)) {
        const q = mergeDrafts(state.queue, remoteData.drafts, state.logEntries);
        if (q.length !== state.queue.length || q.some(function (t, i) { return state.queue[i] !== t; })) {
          state.queue = q;
          Store.set(STORAGE_KEYS.drafts, { v: 3, tasks: state.queue, savedAt: new Date().toISOString() });
          changed = true;
        }
      }
      if (remoteData.config && remoteData.config.usage) {
        state.config.usage = Usage.merge(state.config.usage, remoteData.config.usage);
        persistConfig();
      }
      if (Array.isArray(remoteData.templates)) {
        const t = mergeTemplates(state.templates, remoteData.templates);
        if (t.length !== (state.templates || []).length) {
          state.templates = t;
          persistTemplates();
          changed = true;
        }
      }
      if (changed) {
        recalcTimes(); renderQueue(); renderDashboard(); renderTemplatesUi();
        if (!silent) toast("Merged newer data from your other PC.", "info", 3000);
      }
      return changed;
    }
    // Keep a copy of the previous backup (refreshed at most hourly) so a bad save is recoverable.
    async function snapshotPrevBackup(token, folderId, file) {
      try {
        const q = encodeURIComponent("name = '" + DRIVE_PREV_NAME + "' and '" + folderId + "' in parents and trashed = false");
        const prev = await driveJson("https://www.googleapis.com/drive/v3/files?q=" + q + "&fields=files(id,modifiedTime)", token, "prev lookup");
        const old = prev.files && prev.files[0];
        if (old && Date.now() - Date.parse(old.modifiedTime) < PREV_REFRESH_MS) return;
        const cp = await fetch("https://www.googleapis.com/drive/v3/files/" + file.id + "/copy", {
          method: "POST",
          headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
          body: JSON.stringify({ name: DRIVE_PREV_NAME, parents: [folderId] })
        });
        if (cp.ok && old) {
          await fetch("https://www.googleapis.com/drive/v3/files/" + old.id, { method: "DELETE", headers: { Authorization: "Bearer " + token } });
        }
      } catch (e) { console.warn("Prev-backup snapshot skipped:", e); }
    }

    // One safety copy per day, newest 7 kept (sc3_backup.daily.YYYY-MM-DD.json).
    async function snapshotDaily(token, folderId, file) {
      try {
        const prefix = "sc3_backup.daily.";
        const today = new Date().toISOString().slice(0, 10);
        const name = prefix + today + ".json";
        const q = encodeURIComponent("name contains '" + prefix + "' and '" + folderId + "' in parents and trashed = false");
        const list = await driveJson("https://www.googleapis.com/drive/v3/files?q=" + q + "&pageSize=50&fields=files(id,name)", token, "daily lookup");
        const files = (list.files || []).filter(function (f) { return f.name.indexOf(prefix) === 0; });
        if (!files.some(function (f) { return f.name === name; })) {
          const cp = await fetch("https://www.googleapis.com/drive/v3/files/" + file.id + "/copy", {
            method: "POST",
            headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
            body: JSON.stringify({ name: name, parents: [folderId] })
          });
          if (!cp.ok) return;
          files.push({ id: "new", name: name });
        }
        files.sort(function (a, b) { return a.name < b.name ? 1 : -1; });
        const old = files.slice(7).filter(function (f) { return f.id !== "new"; });
        for (let i = 0; i < old.length; i++) {
          await fetch("https://www.googleapis.com/drive/v3/files/" + old[i].id, { method: "DELETE", headers: { Authorization: "Bearer " + token } });
        }
      } catch (e) { console.warn("Daily snapshot skipped:", e); }
    }

    // ===== SaveGuard (v3.47): escalating "you have unsaved work" signals on the backup pill =====
    const SaveGuard = (function () {
      const KEY = "sc3tf.unsaved.v1";
      let st = { n: 0, since: 0 }, level = 0, snoozeUntil = 0, bubbleLevel = 0, retry = null;
      try { const s = Store.get(KEY, null); if (s && typeof s.n === "number") st = s; } catch (_) {}
      function save() { try { Store.set(KEY, st); } catch (_) {} }
      function mins() { return st.since ? (Date.now() - st.since) / 60000 : 0; }
      function levelNow() {
        if (!(state.user && state.user.email) || st.n <= 0) return 0;
        const m = mins();
        if (st.n >= 20 || m >= 90) return 3;
        if (st.n >= 10 || m >= 45) return 2;
        if (st.n >= 5 || m >= 20) return 1;
        return 0;
      }
      function ago() {
        const ls = Store.get("sc3tf.cloudLastSaved", null), ms = ls ? Date.parse(ls) : 0;
        if (!ms) return "You haven't backed up yet";
        const m = Math.round((Date.now() - ms) / 60000);
        return "Last backup " + (m < 1 ? "just now" : m < 60 ? m + " min ago" : Math.floor(m / 60) + " h ago");
      }
      function busy() {
        const a = document.activeElement;
        return !!(a && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable));
      }
      function hideBubble() { const b = document.getElementById("save-bubble"); if (b) b.remove(); document.body.classList.remove("sb-on"); }
      function showBubble() {
        if (document.getElementById("save-bubble") || document.hidden) return;
        const pill = document.getElementById("storage-status");
        if (!pill) return;
        if (busy()) { clearTimeout(retry); retry = setTimeout(evaluate, 20000); return; }
        const b = document.createElement("div");
        b.id = "save-bubble";
        b.setAttribute("role", "alertdialog");
        b.setAttribute("data-level", String(level));
        b.innerHTML =
          '<div class="sb-title">' + st.n + " change" + (st.n === 1 ? "" : "s") + " not backed up</div>" +
          '<div class="sb-sub">' + esc(ago()) + ". Save to Drive so nothing is lost.</div>" +
          '<div class="sb-actions"><button type="button" class="btn ghost tiny" data-sb="later">Later</button><button type="button" class="btn primary tiny" data-sb="save">Save now</button></div>';
        document.body.appendChild(b); document.body.classList.add("sb-on");
        const r = pill.getBoundingClientRect();
        b.style.top = r.bottom + 10 + "px";
        b.style.right = Math.max(12, window.innerWidth - r.right) + "px";
        bubbleLevel = level;
        b.addEventListener("click", function (e) {
          const a = e.target.closest("[data-sb]");
          if (!a) return;
          if (a.getAttribute("data-sb") === "later") { snoozeUntil = Date.now() + (level >= 3 ? 15 : 30) * 60000; hideBubble(); }
          else {
            a.disabled = true; a.textContent = "Saving…";
            Promise.resolve(cloudSave(false)).finally(function () { evaluate(); });
          }
        });
      }
      function evaluate() {
        clearTimeout(retry);
        const pill = document.getElementById("storage-status");
        level = levelNow();
        if (pill) {
          pill.setAttribute("data-save-level", String(level));
          let badge = pill.querySelector(".save-badge");
          if (level >= 1) {
            if (!badge) { badge = document.createElement("span"); badge.className = "save-badge"; pill.appendChild(badge); }
            badge.textContent = st.n > 99 ? "99+" : String(st.n);
            const tx = document.getElementById("storage-status-text");
            if (tx && pill.getAttribute("data-sync") !== "busy") tx.textContent = "Not backed up";
            pill.title = st.n + " change" + (st.n === 1 ? "" : "s") + " not backed up. " + ago() + ". Click to save.";
          } else if (badge) badge.remove();
        }
        const live = document.getElementById("save-bubble");
        if (live) {
          const tt = live.querySelector(".sb-title"), ss = live.querySelector(".sb-sub");
          if (tt) tt.textContent = st.n + " change" + (st.n === 1 ? "" : "s") + " not backed up";
          if (ss) ss.textContent = ago() + ". Save to Drive so nothing is lost.";
          live.setAttribute("data-level", String(level));
        }
        if (level === 0) { const tx0 = document.getElementById("storage-status-text"); if (tx0 && tx0.textContent === "Not backed up") tx0.textContent = "Synced"; }
        if (level >= 2) {
          if (bubbleLevel < level) snoozeUntil = 0;
          if (Date.now() >= snoozeUntil) showBubble();
        } else { hideBubble(); bubbleLevel = 0; }
      }
      function touch() {
        if (!st.since) st.since = Date.now();
        st.n++;
        save();
        evaluate();
      }
      function reset() {
        st = { n: 0, since: 0 };
        save();
        snoozeUntil = 0; bubbleLevel = 0;
        hideBubble();
        evaluate();
        const pill = document.getElementById("storage-status");
        if (pill) { pill.classList.add("save-ok-flash"); setTimeout(function () { pill.classList.remove("save-ok-flash"); }, 1400); }
      }
      setInterval(evaluate, 30000);
      document.addEventListener("visibilitychange", function () { if (!document.hidden) setTimeout(evaluate, 800); });
      setTimeout(evaluate, 3000);
      return { touch: touch, reset: reset, evaluate: evaluate, get: function () { return { n: st.n, level: level }; } };
    })();

    // Grey out every "Save to Drive" control until there is something worth saving
    function syncDriveButtons() {
      const empty = !state.logEntries.length && !state.queue.length;
      const tip = empty ? "Nothing to back up yet" : "";
      ["header-drive-save", "cfg-cloud-save"].forEach(function (id) {
        const b = document.getElementById(id);
        if (!b) return;
        b.disabled = empty;
        b.classList.toggle("is-disabled", empty);
        if (empty) { b.setAttribute("data-prev-title", b.title || ""); b.title = tip; }
        else if (b.hasAttribute("data-prev-title")) { b.title = b.getAttribute("data-prev-title"); b.removeAttribute("data-prev-title"); }
      });
      document.querySelectorAll('.fab-sub-buttons [onclick*="triggerQuickCloudSave"]').forEach(function (b) {
        b.classList.toggle("is-disabled", empty);
        b.setAttribute("aria-disabled", String(empty));
      });
    }

    async function cloudSave(silent = false, fromGesture = false) {
      if (driveRestoring) {
        if (!silent) toast("A restore is running. Please wait a moment.", "warn");
        return;
      }
      // PHASE 1 GUARD: never save from a PC that has not restored yet
      if (state.user && state.user.email && !isRestoreDone()) {
        if (silent) { cloudStatus("Auto-save paused: restore from Drive first."); armRestoreGuard(); return; }
        toast("Restore from Drive first so nothing gets overwritten. Restoring now\u2026", "warn", 4000);
        return cloudRestore(false);
      }
      if (!queuePurgeMode && !state.logEntries.length && !state.queue.length) {
        if (!silent) toast("Nothing to back up yet. Your Drive backup was left untouched.", "info", 3500);
        return;
      }
      if (!state.user || !state.user.email) {
        if (!silent) toast("Please sign in first.", "warn");
        return;
      }

      const performSave = async (token) => {
        let saveOk = false;
        try {
          if (!silent) cloudStatus("Connecting to Google Drive...");
          const folderId = await getOrCreateDriveFolder(token);

          // Find the newest backup (and any stray copies). Errors abort the save.
          const found = await driveFindBackups(token);
          const existingFile = found[0];
          for (const extra of found.slice(1)) {
            try { await mergeFromRemote(token, extra, true); } catch (e) { console.warn("Older backup copy skipped:", e); }
          }

          // PHASE 2: merge the cloud copy first. If it can't be read, abort (no blind overwrite).
          // After merging, re-check Drive: if another PC saved meanwhile, merge again.
          if (existingFile) {
            let tries = 0;
            for (;;) {
              await mergeFromRemote(token, existingFile, silent);
              const meta = await driveJson("https://www.googleapis.com/drive/v3/files/" + existingFile.id + "?fields=modifiedTime", token, "Drive check failed");
              if (meta.modifiedTime === existingFile.modifiedTime) break;
              existingFile.modifiedTime = meta.modifiedTime;
              if (++tries >= 3) throw new Error("Drive backup keeps changing. Try again in a moment.");
            }
          }

          if (silent && existingFile && existingFile.modifiedTime) {
            const lastStr = Store.get("sc3tf.cloudLastSaved", null);
            const lastMine = lastStr ? Date.parse(lastStr) : 0;
            if (!lastMine || Date.parse(existingFile.modifiedTime) - lastMine > 5 * 60 * 1000) {
              cloudStatus("Auto-save paused: Drive has a newer backup. Use Restore, or Save to Drive to overwrite.");
              return;
            }
          }

          const payload = JSON.stringify({
            _sc3fullbackup: true,
            version: 1,
            savedAt: new Date().toISOString(),
            config: state.config,
            drafts: state.queue,
            queueTomb: tombGet(),
            log: state.logEntries,
            templates: state.templates
          });

          const metadata = {
            name: DRIVE_FILE_NAME,
            mimeType: "application/json"
          };

          // Parents must be set BEFORE building FormData — append() snapshots
          // the JSON immediately, later mutations to `metadata` are ignored.
          if (!existingFile) {
            metadata.parents = [folderId];
          }

          const form = new FormData();
          form.append("metadata", new Blob([JSON.stringify(metadata)], { type: "application/json" }));
          form.append("file", new Blob([payload], { type: "application/json" }));

          let uploadUrl = "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart";
          let uploadMethod = "POST";

          if (existingFile) {
            uploadUrl = `https://www.googleapis.com/upload/drive/v3/files/${existingFile.id}?uploadType=multipart`;
            uploadMethod = "PATCH";
          }

          if (existingFile) await snapshotPrevBackup(token, folderId, existingFile);
          if (existingFile) await snapshotDaily(token, folderId, existingFile);

          const uploadRes = await fetch(uploadUrl, {
            method: uploadMethod,
            headers: { Authorization: `Bearer ${token}` },
            body: form
          });

          if (uploadRes.status === 401) { driveAccessToken = null; driveTokenExpiry = 0; }
          if (!uploadRes.ok) throw new Error("Upload failed (" + uploadRes.status + ")");

          const timeStr = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
          Store.set("sc3tf.cloudLastSaved", new Date().toISOString());
          hasUnsavedChanges = false; // FLAG CLEAN
          try { SaveGuard.reset(); } catch (_) {}
          refreshProfilePhoto(token);
          cloudStatus(`Synced to AURA-Backup at ${timeStr}`);
          saveOk = true;
          if (!silent) {
            // Unique glowing success toast
            const toastNode = document.createElement("div");
            toastNode.className = "toast success";
            toastNode.style.boxShadow = "0 0 20px color-mix(in srgb, var(--success) 30%, transparent)";
            toastNode.style.border = "1px solid color-mix(in srgb, var(--success) 50%, transparent)";
            toastNode.innerHTML = `
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--success)" stroke-width="2" style="margin-top:-2px;">
                <path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/>
                <path d="m9 12 3 3 3-3"/><path d="M12 16V9"/>
              </svg>
              <div style="display:flex; flex-direction:column;">
                <span style="font-weight:700; color:var(--success); font-size:13px;">Cloud Backup Secured</span>
                <span style="font-size:11px; color:var(--text-2);">Synced to AURA-Backup at ${timeStr}</span>
              </div>
            `;
            el["toast-stack"].appendChild(toastNode);
            setTimeout(() => {
              toastNode.classList.add("out");
              setTimeout(() => { if (toastNode.parentNode) toastNode.parentNode.removeChild(toastNode); }, 300);
            }, 4000);
          }
        } catch (err) {
          console.warn("Cloud save error:", err);
          cloudStatus("Last save failed: " + err.message);
          if (!silent) {
            cloudStatus("Failed: " + err.message);
            toast("Failed to save to Drive.", "error");
          }
        }
        return saveOk;
      };

      if (driveSaving) {
        // If a save is already running, wait for it to finish so the button unsticks
        return new Promise(resolve => {
          const check = setInterval(() => {
            if (!driveSaving) {
              clearInterval(check);
              resolve();
            }
          }, 500);
        });
      }
      
      driveSaving = true;
      return requestDriveToken(!silent || fromGesture)
        .then(performSave)
        .catch(function (err) {
          console.warn("Drive auth failed:", err);
          if (silent) {
            cloudStatus("Auto-save paused. Click anywhere to re-authorize.");
            DriveAutoSync.awaitGesture();
          } else {
            cloudStatus("Authorization failed.");
            toast("Drive authorization canceled or failed.", "error");
          }
        })
        .finally(function () { driveSaving = false; });
    }

    const DriveAutoSync = (function () {
      const PREF = "sc3tf.driveAutoSave";
      const EVERY_MS = 10 * 60 * 1000;
      let timer = null, debounce = null, waiting = false;
      function enabled() { return Store.get(PREF, false) === true; }
      function run() {
        debounce = null;
        if (!enabled() || !state.user || !state.user.email) return;
        if (driveRestoring) return; // BUG FIX: Wait for restore to finish
        cloudSave(true);
      }
      function schedule() { // called on every log write; debounced so bulk marking = 1 upload
        if (!enabled()) return;
        clearTimeout(debounce);
        debounce = setTimeout(run, 4000);
      }
      function start() {
        clearInterval(timer);
        timer = enabled() ? setInterval(run, EVERY_MS) : null;
      }
      function stop() {
        clearInterval(timer); timer = null;
        clearTimeout(debounce); debounce = null;
      }
      function setEnabled(on) {
        Store.set(PREF, !!on);
        if (on) { start(); cloudSave(false); }
        else { stop(); cloudStatus("Auto-save is off."); }
      }
      function awaitGesture() { // silent renewal failed; renew on the user's next click
        if (waiting) return;
        waiting = true;
        document.addEventListener("pointerdown", function () {
          waiting = false;
          cloudSave(true, true);
        }, { once: true, capture: true });
      }
      return { enabled, schedule, start, stop, setEnabled, awaitGesture };
    })();

    async function cloudRestore(silent = false) {
      if (!state.user || !state.user.email) {
        if (!silent) toast("Please sign in first.", "warn");
        return;
      }
      
      if (driveRestoring || driveSaving) {
        if (!silent) toast("Cloud sync is already in progress. Please wait.", "warn");
        return;
      }

      driveRestoring = true; // BUG FIX: Lock the auto-saver
      if (silent) showRestoreOverlay();

      const performRestore = async (token) => {
        try {
          cloudStatus("Searching AURA-Backup folder...");
          const folderId = await getOrCreateDriveFolder(token);

          const files = await driveFindBackups(token);
          const file = files[0];

          if (!file) {
            cloudStatus("No backup found in Drive.");
            toast("No backup found in AURA-Backup folder.", "warn");
            markRestoreDone(); // the lookup SUCCEEDED and found nothing: nothing in the cloud to protect
            return;
          }

          // Newest copy must read cleanly; older stray copies are merged in when readable.
          const parsedList = [];
          for (let fi = 0; fi < files.length; fi++) {
            try {
              const j = await driveJson("https://www.googleapis.com/drive/v3/files/" + files[fi].id + "?alt=media", token, "Could not read your Drive backup");
              if (j && j._sc3fullbackup === true) parsedList.push(j);
              else if (fi === 0) throw new Error("Not a valid Aura backup payload.");
            } catch (e) { if (fi === 0) throw e; console.warn("Older backup copy skipped:", e); }
          }
          const parsed = parsedList[0];
          if (parsedList.length > 1) {
            parsed.log = parsedList.reduce(function (acc, p) { return mergeLogs(acc, p.log || []); }, []);
            parsed.drafts = parsedList.reduce(function (acc, p) { return mergeTemplates(acc, p.drafts || []); }, []);
            parsed.templates = parsedList.reduce(function (acc, p) { return mergeTemplates(acc, p.templates || []); }, []);
          }
          const wasFreshPc = !isRestoreDone();
          const logsBefore = state.logEntries.length;

          const localLogs = state.logEntries.length;
          const localQueue = state.queue.length;
          const cloudLogs = parsed.log ? parsed.log.length : 0;

          let yes = true;
          if (!silent) {
            yes = await confirmDialog({
              title: "Merge & Restore from Drive?",
              message: `Cloud backup has ${cloudLogs} tasks. You currently have ${localLogs} tasks locally.\n\nClick "Merge" to keep BOTH. (Nothing will be deleted).`,
              confirmLabel: "Merge Safely",
              danger: false
            });
          }
          if (!yes) { cloudStatus(""); return; }

          if (parsed.config && typeof parsed.config === 'object') {
            if (wasFreshPc) {
              // brand-new PC: take the cloud settings
              const _lu = state.config.usage; state.config = normalizeConfig(parsed.config); state.config.usage = Usage.merge(_lu, state.config.usage);
            } else {
              // established PC: this PC's settings win; the cloud only fills blanks
              const r = normalizeConfig(parsed.config), L = state.config;
              ["userEmail", "cloudUrl", "cloudPath"].forEach(function (k) { if (!L[k] && r[k]) L[k] = r[k]; });
              if (!(L.prefill && L.prefill.baseUrl) && r.prefill && r.prefill.baseUrl) L.prefill = r.prefill;
              if (!Array.isArray(L.recentProjects) || !L.recentProjects.length) L.recentProjects = r.recentProjects;
              L.usage = Usage.merge(L.usage, r.usage);
            }
            persistConfig();
          }
          
          // Same merge rules as Save (void-aware, no zombie queue tasks)
          if (Array.isArray(parsed.log)) {
            state.logEntries = mergeLogs(state.logEntries, parsed.log);
            persistLog();
          }
          tombMerge(parsed.queueTomb);
          if (Array.isArray(parsed.drafts)) {
            const mergedQueue = mergeDrafts(state.queue, parsed.drafts, state.logEntries);
            Store.set(STORAGE_KEYS.drafts, { v: 3, tasks: mergedQueue, savedAt: new Date().toISOString() });
            loadDrafts();
          }
          if (Array.isArray(parsed.templates)) {
            state.templates = mergeTemplates(state.templates, parsed.templates);
            persistTemplates();
          }

          recalcTimes();
          persistDrafts();
          renderQueue();
          renderDashboard();
          renderSessionNote();
          renderTemplatesUi();

          markRestoreDone();
          const added = state.logEntries.length - logsBefore;
          try { SaveGuard.reset(); } catch (_) {}
          cloudStatus("Restored successfully from Drive.");
          toast("Restored from Google Drive" + (added > 0 ? " (+" + added + " task" + (added === 1 ? "" : "s") + " added)" : " (already up to date)") + ".", "success");
        } catch (err) {
          console.warn("Drive restore failed:", err);
          cloudStatus("Restore failed: " + err.message);
          if (!silent) toast("Drive restore failed: " + err.message, "error");
        } finally {
          driveRestoring = false; // BUG FIX: Unlock the auto-saver when done
          if (silent) hideRestoreOverlay(); // Turn off the loading screen
        }
      };

      // If sign-in is cancelled or fails, UNLOCK everything (it used to stay locked until a refresh)
      requestDriveToken(true).then(performRestore).catch(function (err) {
        console.warn("Drive auth failed:", err);
        toast("Drive authorization canceled or failed.", "error");
        cloudStatus("Authorization failed.");
        driveRestoring = false;
        if (silent) hideRestoreOverlay();
      });
    }
    function openSettings() {
      el["scrim"].classList.add("open");
      el["settings-drawer"].classList.add("open");
      el["settings-drawer"].setAttribute("aria-hidden", "false");
      el["cfg-email"].value = state.config.userEmail || "";
      el["cfg-tasktype"].value = state.config.taskType;
      el["cfg-maxobj"].value = String(state.config.maxObjects);
      el["cfg-interval"].value = String(state.config.intervalMinutes);
      if (el["cfg-goal"]) el["cfg-goal"].value = String(state.config.dailyGoal);
      if (el["cfg-cloud-url"])
        el["cfg-cloud-url"].value = state.config.cloudUrl || "";
      if (el["cfg-cloud-path"])
        el["cfg-cloud-path"].value = state.config.cloudPath || "";
      if (el["cfg-drive-autosave"]) el["cfg-drive-autosave"].checked = DriveAutoSync.enabled();
      const lastSaved = Store.get("sc3tf.cloudLastSaved", null);
      if (el["cloud-status"])
        el["cloud-status"].textContent = lastSaved
          ? "Last cloud save: " + new Date(lastSaved).toLocaleString()
          : "";
      renderPrefillStatus();
      renderTemplatesUi();
      renderCatalogUI();
      FormSync.renderStatus();
      const currentP = PaletteManager.get();
      document.querySelectorAll(".palette-tile").forEach(function (t) {
        t.setAttribute(
          "data-active",
          String(t.getAttribute("data-palette") === currentP),
        );
      });
      const currentB = el["ambient"].getAttribute("data-bg") || "orbs";
      document.querySelectorAll(".bg-tile").forEach(function (t) {
        t.setAttribute(
          "data-active",
          String(t.getAttribute("data-bg") === currentB),
        );
      });
      const currentD = DensityManager.get();
      document.querySelectorAll(".density-tile").forEach(function (t) {
        t.setAttribute(
          "data-active",
          String(t.getAttribute("data-density") === currentD),
        );
      });
      const currentPerf = PerfManager.getSaved();
      document.querySelectorAll(".perf-tile").forEach(function (t) {
        t.setAttribute(
          "data-active",
          String(t.getAttribute("data-perf") === currentPerf),
        );
      });
    }
    function openSettingsAndFocusEmail() {
      openSettings();
      window.setTimeout(function () {
        try {
          el["cfg-email"].focus();
          el["cfg-email"].select();
        } catch (e) { }
      }, 260);
    }
    function closeSettings() {
      el["scrim"].classList.remove("open");
      el["settings-drawer"].classList.remove("open");
      el["settings-drawer"].setAttribute("aria-hidden", "true");
      try {
        el["settings-btn"].focus();
      } catch (e) { }
    }
    function renderPrefillStatus() {
      const p = state.config.prefill;
      const list = el["prefill-list"];
      if (!p.baseUrl || !Object.keys(p.ids || {}).length) {
        list.innerHTML =
          '<div class="prefill-item miss"><span class="dot"></span>No prefill configured.</div>';
        el["cfg-prefill-link"].value = "";
        return;
      }
      const expected = Object.keys(PREFILL_LABELS);
      list.innerHTML = expected
        .map(function (key) {
          const has = !!p.ids[key];
          return (
            '<div class="prefill-item ' +
            (has ? "ok" : "miss") +
            '"><span class="dot"></span>' +
            esc(PREFILL_LABELS[key]) +
            (has ? "" : " — missing") +
            "</div>"
          );
        })
        .join("");
    }
    function renderCatalogUI() {
      const pl = document.getElementById("cfg-catalog-proj-list");
      const sl = document.getElementById("cfg-catalog-skip-list");
      const pc = document.getElementById("cfg-catalog-proj-count");
      const sc = document.getElementById("cfg-catalog-skip-count");
      if (pc) pc.textContent = String(PROJECTS.length);
      if (sc) sc.textContent = String(SKIP_REASONS.length);
      if (pl) {
        const projs = PROJECTS.slice().sort();
        pl.innerHTML = projs.length
          ? projs
            .map(function (p) {
              return (
                '<div class="prefill-item ok" style="justify-content:space-between;gap:8px"><span style="display:flex;align-items:center;gap:8px;min-width:0;overflow:hidden"><input type="checkbox" data-catalog-check="project" data-name="' +
                esc(p) +
                '" style="margin:0; min-width:16px; width:16px; height:16px; cursor:pointer" /><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="' +
                esc(p) +
                '">' +
                esc(p) +
                '</span></span><button class="btn ghost tiny danger-text" type="button" data-catalog-remove="project" data-name="' +
                esc(p) +
                '" style="min-height:22px;padding:2px 6px;flex:0 0 auto">Remove</button></div>'
              );
            })
            .join("")
          : '<div class="prefill-item miss"><span class="dot"></span>No projects in catalog.</div>';
      }
      if (sl) {
        const skips = SKIP_REASONS.slice().sort();
        sl.innerHTML = skips.length
          ? skips
            .map(function (s) {
              return (
                '<div class="prefill-item ok" style="justify-content:space-between;gap:8px"><span style="display:flex;align-items:center;gap:8px;min-width:0;overflow:hidden"><input type="checkbox" data-catalog-check="skip" data-name="' +
                esc(s) +
                '" style="margin:0; min-width:16px; width:16px; height:16px; cursor:pointer" /><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="' +
                esc(s) +
                '">' +
                esc(s) +
                '</span></span><button class="btn ghost tiny danger-text" type="button" data-catalog-remove="skip" data-name="' +
                esc(s) +
                '" style="min-height:22px;padding:2px 6px;flex:0 0 auto">Remove</button></div>'
              );
            })
            .join("")
          : '<div class="prefill-item miss"><span class="dot"></span>No skip reasons in catalog.</div>';
      }
      const pAll = document.getElementById("cfg-catalog-proj-all"),
        sAll = document.getElementById("cfg-catalog-skip-all");
      if (pAll) pAll.checked = false;
      if (sAll) sAll.checked = false;
      updateBulkDelState();
    }
    function updateBulkDelState() {
      const pl = document.getElementById("cfg-catalog-proj-list"),
        sl = document.getElementById("cfg-catalog-skip-list");
      const pDel = document.getElementById("cfg-catalog-proj-bulk-del"),
        sDel = document.getElementById("cfg-catalog-skip-bulk-del");
      if (pl && pDel)
        pDel.disabled =
          pl.querySelectorAll("input[data-catalog-check]:checked").length ===
          0;
      if (sl && sDel)
        sDel.disabled =
          sl.querySelectorAll("input[data-catalog-check]:checked").length ===
          0;
    }

    function savePrefill() {
      const result = parsePrefillLink(el["cfg-prefill-link"].value);
      if (!result.ok) {
        toast(result.error, "error", 5200);
        return;
      }
      state.config.prefill = {
        baseUrl: result.baseUrl,
        ids: result.ids,
        savedAt: new Date().toISOString(),
      };
      persistConfig();
      renderPrefillStatus();
      renderQueue();
      toast("Prefill saved.", "success", 4200);
    }
    function buildSettingsJson() {
      const data = {
        version: 1,
        exportedAt: new Date().toISOString(),
        config: state.config,
        palette: PaletteManager.get(),
        theme: document.documentElement.getAttribute("data-theme") || "light",
        density: DensityManager.get(),
        perf: PerfManager.getSaved(),
        background: el["ambient"].getAttribute("data-bg") || "orbs",
        templates: state.templates,
        dashView: state.dashView,
      };
      return JSON.stringify(data, null, 2);
    }
    function exportSettings() {
      try {
        const json = buildSettingsJson();
        const blob = new Blob([json], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "sc3-taskflow-settings.json";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        toast("Settings exported.", "success");
      } catch (err) {
        toast("Export failed: " + err.message, "error");
      }
    }
    async function copySettings() {
      const json = buildSettingsJson();
      const ok = await copyText(json);
      if (ok) toast("Settings copied to clipboard.", "success");
      else toast("Copy failed.", "error");
    }
    function importSettingsText(text) {
      try {
        const data = JSON.parse(text || "{}");
        if (data && typeof data === "object") {
          if (data.config && typeof data.config === "object") {
            state.config.userEmail = data.config.userEmail || "";
            state.config.taskType = data.config.taskType || DEFAULT_TASK_TYPE;
            state.config.maxObjects = clampInt(
              data.config.maxObjects || DEFAULT_MAX_OBJECTS,
              1,
              100000,
            );
            state.config.intervalMinutes = clampInt(
              data.config.intervalMinutes || 8,
              1,
              120,
            );
            state.config.prefill =
              data.config.prefill && typeof data.config.prefill === "object"
                ? {
                  baseUrl: data.config.prefill.baseUrl || "",
                  ids: data.config.prefill.ids || {},
                  savedAt: data.config.prefill.savedAt || null,
                }
                : { baseUrl: "", ids: {}, savedAt: null };
            state.config.recentProjects = Array.isArray(
              data.config.recentProjects,
            )
              ? data.config.recentProjects
                .filter(function (p) {
                  return PROJECTS.indexOf(p) !== -1;
                })
                .slice(0, 5)
              : [];
            persistConfig();
          }
          if (data.palette) PaletteManager.apply(data.palette);
          if (data.theme) ThemeManager.apply(data.theme);
          if (data.density) DensityManager.apply(data.density);
          if (data.perf) PerfManager.apply(data.perf);
          if (data.background) {
            Store.set(STORAGE_KEYS.background, data.background);
            el["ambient"].setAttribute("data-bg", data.background);
            BackgroundEngine.setStyle(data.background);
          }
          if (Array.isArray(data.templates)) {
            state.templates = data.templates;
            persistTemplates();
            renderTemplatesUi();
          }
          if (data.dashView && DASH_VIEWS.indexOf(data.dashView) !== -1) {
            state.dashView = data.dashView;
            Store.set(STORAGE_KEYS.dashView, data.dashView);
            syncViewSwitcher();
          }
          el["cfg-email"].value = state.config.userEmail || "";
          el["cfg-tasktype"].value = state.config.taskType;
          el["cfg-maxobj"].value = String(state.config.maxObjects);
          el["cfg-interval"].value = String(state.config.intervalMinutes);
          renderPrefillStatus();
          renderQueue();
          updateEmailBanner();
          renderDashboard();
          toast("Settings imported.", "success", 2600);
        } else {
          toast("Invalid settings file.", "error");
        }
      } catch (err) {
        toast("Could not read settings: " + err.message, "error");
      }
    }
    function importSettingsFile(file) {
      const reader = new FileReader();
      reader.onload = function () {
        importSettingsText(String(reader.result || "{}"));
      };
      reader.onerror = function () {
        toast("Could not read file.", "error");
      };
      reader.readAsText(file);
    }
    function openPasteSettingsModal() {
      const root = el["modal-root"];
      root.hidden = false;
      root.innerHTML =
        '<div class="modal-overlay" data-overlay><div class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title" style="width:min(520px,100%)">' +
        '<h2 class="modal-title" id="modal-title">Paste Settings JSON</h2>' +
        '<p class="modal-msg">Paste the JSON copied from another machine.</p>' +
        '<textarea class="textarea-input" id="paste-settings-area" rows="8" placeholder="{ ... }" style="margin-bottom:18px;font-family:ui-monospace,monospace;font-size:12px"></textarea>' +
        '<div class="modal-actions">' +
        '<button class="btn ghost" type="button" data-cancel>Cancel</button>' +
        '<button class="btn primary" type="button" data-confirm>Load Settings</button>' +
        "</div>" +
        "</div></div>";
      const overlay = root.querySelector("[data-overlay]");
      const input = root.querySelector("#paste-settings-area");
      function finish() {
        document.removeEventListener("keydown", onKey);
        root.hidden = true;
        root.innerHTML = "";
      }
      function onKey(e) {
        if (e.key === "Escape") finish();
      }
      document.addEventListener("keydown", onKey);
      root.querySelector("[data-cancel]").addEventListener("click", finish);
      overlay.addEventListener("click", function (e) {
        if (e.target === overlay) finish();
      });
      root
        .querySelector("[data-confirm]")
        .addEventListener("click", function () {
          const text = input.value.trim();
          if (!text) return;
          importSettingsText(text);
          finish();
        });
      window.setTimeout(function () {
        try {
          input.focus();
        } catch (e) { }
      }, 50);
    }

    async function backupEverything() {
      const payload = {
        _sc3fullbackup: true,
        version: 1,
        config: state.config,
        drafts: state.queue,
        queueTomb: tombGet(),
        log: state.logEntries,
        templates: state.templates,
      };
      const json = JSON.stringify(payload);
      const ok = await copyText(json);
      if (ok) {
        Store.set("sc3tf.lastBackup", Date.now());
        toast("Full backup copied to clipboard.", "success", 4000);
      } else toast("Backup failed.", "error");
    }

    function openRestoreFullModal() {
      const root = el["modal-root"];
      root.hidden = false;
      root.innerHTML =
        '<div class="modal-overlay" data-overlay><div class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title" style="width:min(520px,100%)">' +
        '<h2 class="modal-title" id="modal-title">Restore Full Backup</h2>' +
        '<p class="modal-msg" style="color:var(--warning)">Warning: This will completely replace your current Queue, Log, Settings, and Templates.</p>' +
        '<textarea class="textarea-input" id="restore-full-area" rows="8" placeholder="{ ... }" style="margin-bottom:18px;font-family:ui-monospace,monospace;font-size:12px"></textarea>' +
        '<div class="modal-actions">' +
        '<button class="btn ghost" type="button" data-cancel>Cancel</button>' +
        '<button class="btn danger" type="button" data-confirm>Restore Everything</button>' +
        "</div>" +
        "</div></div>";
      const overlay = root.querySelector("[data-overlay]");
      const input = root.querySelector("#restore-full-area");
      function finish() {
        document.removeEventListener("keydown", onKey);
        root.hidden = true;
        root.innerHTML = "";
      }
      function onKey(e) {
        if (e.key === "Escape") finish();
      }
      document.addEventListener("keydown", onKey);
      root.querySelector("[data-cancel]").addEventListener("click", finish);
      overlay.addEventListener("click", function (e) {
        if (e.target === overlay) finish();
      });
      root
        .querySelector("[data-confirm]")
        .addEventListener("click", function () {
          const text = input.value.trim();
          if (!text) return;
          try {
            const data = JSON.parse(text);
            if (!data._sc3fullbackup)
              throw new Error("Not a full backup file.");

            if (data.config && typeof data.config === "object") {
              state.config = normalizeConfig(data.config);
              persistConfig();
            }
            if (Array.isArray(data.drafts)) {
              Store.set(STORAGE_KEYS.drafts, {
                v: 3,
                tasks: data.drafts,
                savedAt: new Date().toISOString(),
              });
              loadDrafts();
            }
            if (Array.isArray(data.log)) {
              state.logEntries = data.log.filter(function (e) {
                return (
                  e && typeof e === "object" && e.taskId && e.currentDate
                );
              });
              persistLog();
            }
            if (Array.isArray(data.templates)) {
              state.templates = data.templates.filter(function (x) {
                return x && x.id && x.name;
              });
              persistTemplates();
            }

            recalcTimes();
            persistDrafts();
            renderQueue();
            renderDashboard();
            renderSessionNote();
            renderTemplatesUi();

            toast("Full backup restored successfully.", "success");
            finish();
          } catch (err) {
            toast("Could not restore: " + err.message, "error");
          }
        });
      window.setTimeout(function () {
        try {
          input.focus();
        } catch (e) { }
      }, 50);
    }

    function getTargetTask() {
      const focusedCard =
        document.activeElement &&
        document.activeElement.closest &&
        document.activeElement.closest(".task-card");
      if (focusedCard) {
        const id = focusedCard.getAttribute("data-id");
        const t = state.queue.find(function (x) {
          return x.id === id;
        });
        if (t) return t;
      }
      return state.queue[0] || null;
    }
    async function shortcutCopyForForm() {
      const t = getTargetTask();
      if (!t) {
        toast("No queued task to copy.", "warn");
        return;
      }
      const ok = await copyText(JSON.stringify(buildBookmarkletPayload(t)));
      if (ok) {
        markCopied(t.id);
        toast(
          "Copied form payload for task " + t.taskId + ".",
          "success",
          2600,
        );
      } else {
        toast("Copy failed.", "error");
      }
    }
    function shortcutCopyLog() {
      const t = getTargetTask(); if (!t) { toast("No queued task to log.", "warn"); return; }
      const b = document.querySelector('#queue .task-card[data-id="' + CSS.escape(t.id) + '"] [data-action="copy-log"]');
      if (b) b.click(); else toast("Open Capture to use Copy & Log.", "info", 2400);
    }
    function shortcutRecopyLast() {
      const last = (state.logEntries || []).filter(function (x) { return x && x.syncStatus !== "Voided"; }).sort(function (a, b) { return (Date.parse(b.loggedAtISO) || 0) - (Date.parse(a.loggedAtISO) || 0); })[0];
      if (!last) { toast("Nothing logged yet.", "info", 2400); return; }
      copyEntryForFill(last.entryId);
    }
    async function shortcutMarkLogged() {
      const t = getTargetTask();
      if (!t) {
        toast("No queued task to log.", "warn");
        return;
      }
      await markLogged(t.id);
    }
    function switchTab(tab) {
      const btn = document.querySelector('.tab[data-tab="' + tab + '"]');
      if (btn) btn.click();
    }
    function handleKeydown(e) {
      const tag =
        (document.activeElement && document.activeElement.tagName) || "";
      const isTyping =
        tag === "INPUT" ||
        tag === "TEXTAREA" ||
        document.activeElement.isContentEditable;
      if (e.key === "Escape") {
        if (!el["palette-root"].hidden) {
          closePalette();
          e.preventDefault();
          return;
        }
        if (el["modal-root"] && !el["modal-root"].hidden) return;
        if (el["edit-modal-root"] && !el["edit-modal-root"].hidden) return;
        if (
          el["settings-drawer"] &&
          el["settings-drawer"].classList.contains("open")
        ) {
          closeSettings();
          e.preventDefault();
          return;
        }
        dismissAllToasts();
        closeAllMenus();
        closeStatusPopover();
        return;
      }
      if (
        (e.ctrlKey || e.metaKey) &&
        !e.shiftKey &&
        !e.altKey &&
        (e.key === "k" || e.key === "K")
      ) {
        e.preventDefault();
        if (el["palette-root"].hidden) openPalette();
        else closePalette();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter" && !isTyping) {
        e.preventDefault();
        focusUrlInput();
        return;
      }
      if (e.altKey && !e.ctrlKey && !e.metaKey) {
        if (e.code === "Digit1") {
          e.preventDefault();
          switchTab("capture");
          return;
        }
        if (e.code === "Digit2") {
          e.preventDefault();
          switchTab("dashboard");
          return;
        }
        if (e.code === "Digit3") {
          e.preventDefault();
          switchTab("guide");
          return;
        }
        if (e.code === "Digit4") {
          e.preventDefault();
          const adm = document.getElementById("tab-admin");
          if (adm && !adm.hidden) switchTab("admin");
          return;
        }
        if (e.code === "KeyA") {
          e.preventDefault();
          const adminTab = document.getElementById("tab-admin");
          if (adminTab && !adminTab.hidden) {
            switchTab("admin");
          } else {
            void 0;
          }
          return;
        }
        if (e.code === "KeyC") {
          e.preventDefault();
          shortcutCopyForForm();
          return;
        }
        if (e.code === "KeyX") {
          e.preventDefault();
          shortcutMarkLogged();
          return;
        }
        if (e.code === "KeyL") { e.preventDefault(); shortcutCopyLog(); return; }
        if (e.code === "KeyR") { e.preventDefault(); shortcutRecopyLast(); return; }
        if (e.code === "KeyS") {
          e.preventDefault();
          openSettings();
          return;
        }
        if (e.code === "KeyT") {
          e.preventDefault();
          ThemeManager.toggle();
          return;
        }
        if (e.code === "KeyD") {
          e.preventDefault();
          DensityManager.toggle();
          return;
        }
        return;
      }
    }

    let paletteCommands = [];
    let paletteActiveIdx = 0;
    let paletteFiltered = [];
    function registerPaletteCommands() {
      paletteCommands = [
        {
          group: "Navigation",
          label: "Go to Capture",
          hint: "Alt+1",
          icon: '<path d="M21 15V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h9"/>',
          run: function () {
            switchTab("capture");
          },
        },
        {
          group: "Navigation",
          label: "Go to Dashboard",
          hint: "Alt+2",
          icon: '<path d="M3 3v18h18"/><path d="M18 17V9M13 17V5M8 17v-3"/>',
          run: function () {
            switchTab("dashboard");
          },
        },
        {
          group: "Navigation",
          label: "Go to Team Feed",
          hint: "Alt+3",
          icon: '<path d="M3 3v18h18"/><path d="M12 3v18"/><path d="M3 12h18"/>',
          run: function () {
            switchTab("guide");
          },
        },
        {
          group: "Capture", label: "Copy & Log current task", hint: "Alt+L",
          icon: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
          run: function () { switchTab("capture"); setTimeout(shortcutCopyLog, 60); },
        },
        {
          group: "Capture", label: "Copy current task for the form", hint: "Alt+C",
          icon: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
          run: function () { shortcutCopyForForm(); },
        },
        {
          group: "Capture", label: "Log current task", hint: "Alt+X",
          icon: '<path d="M20 6 9 17l-5-5"/>',
          run: function () { shortcutMarkLogged(); },
        },
        {
          group: "Capture", label: "Re-copy last logged task", hint: "Alt+R",
          icon: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
          run: function () { shortcutRecopyLast(); },
        },
        { group: "Aura", label: "Open the shop", icon: '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><path d="M3 6h18M16 10a4 4 0 0 1-8 0"/>', run: function () { if (window.AuraShop) AuraShop.go("ring"); } },
        { group: "Aura", label: "Daily spin", icon: '<circle cx="12" cy="12" r="9"/><path d="M12 3v9l6.4 6.4"/>', run: function () { if (window.AuraShop) AuraShop.go("spin"); } },
        { group: "Aura", label: "Achievements", icon: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>', run: function () { if (window.AuraShop) AuraShop.go("ach"); } },
        { group: "Aura", label: "Play Reason match", icon: '<rect x="3" y="3" width="7" height="9"/><rect x="14" y="3" width="7" height="9"/><rect x="3" y="15" width="7" height="6"/><rect x="14" y="15" width="7" height="6"/>', run: function () { if (window.AuraShop) AuraShop.go("game"); } },
        { group: "Aura", label: "Loadouts", icon: '<path d="M4 6h16M4 12h16M4 18h10"/>', run: function () { if (window.AuraShop) AuraShop.go("load"); } },
        {
          group: "Navigation",
          label: "Focus URL input",
          icon: '<path d="M3 12h18M3 6h18M3 18h12"/>',
          run: function () {
            focusUrlInput();
          },
        },
        {
          group: "Dashboard",
          label: "Switch to Table view",
          icon: '<line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/>',
          run: function () {
            setDashView("table");
          },
        },
        {
          group: "Dashboard",
          label: "Switch to Cards view",
          icon: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
          run: function () {
            setDashView("cards");
          },
        },
        {
          group: "Dashboard",
          label: "Switch to Compact view",
          icon: '<line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/><line x1="3" y1="14" x2="21" y2="14"/><line x1="3" y1="18" x2="21" y2="18"/>',
          run: function () {
            setDashView("compact");
          },
        },
        {
          group: "Dashboard",
          label: "Switch to Timeline view",
          icon: '<circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 14"/>',
          run: function () {
            setDashView("timeline");
          },
        },
        {
          group: "Theme",
          label: "Toggle light/dark mode",
          hint: "Alt+T",
          icon: '<circle cx="12" cy="12" r="5"/>',
          run: function () {
            ThemeManager.toggle();
          },
        },
        {
          group: "Theme",
          label: "Toggle density",
          hint: "Alt+D",
          icon: '<rect x="3" y="3" width="18" height="18" rx="2"/>',
          run: function () {
            DensityManager.toggle();
          },
        },
        {
          group: "Theme",
          label: "Open Settings",
          hint: "Alt+S",
          icon: '<circle cx="12" cy="12" r="3"/>',
          run: function () {
            openSettings();
          },
        },
        {
          group: "Task",
          label: "Copy for form (top queued task)",
          hint: "Alt+C",
          icon: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>',
          run: function () {
            shortcutCopyForForm();
          },
        },
        {
          group: "Task",
          label: "Mark top queued task logged",
          hint: "Alt+L",
          icon: '<path d="M20 6 9 17l-5-5"/>',
          run: function () {
            shortcutMarkLogged();
          },
        },
        {
          group: "Task",
          label: "Mark selected tasks logged",
          icon: '<path d="M20 6 9 17l-5-5"/>',
          run: function () {
            markSelectedLogged();
          },
        },
        {
          group: "Task",
          label: "Reset queue to now",
          icon: '<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>',
          run: function () {
            el["session-recalc-now"].click();
          },
        },
        {
          group: "Task",
          label: "Clear the queue",
          icon: '<path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
          run: function () {
            el["clear-queue"].click();
          },
        },
        {
          group: "Data",
          label: "Copy visible log for Spreadsheet",
          icon: '<path d="M9 9h12v12H9z"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>',
          run: function () {
            copyLogForSheet();
          },
        },
        {
          group: "Data",
          label: "Export visible log as CSV (Download)",
          icon: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/>',
          run: function () {
            exportLogCsv();
          },
        },
        {
          group: "Data",
          label: "Export settings JSON (Download)",
          icon: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/>',
          run: function () {
            exportSettings();
          },
        },
        {
          group: "Data",
          label: "Export settings JSON (Copy)",
          icon: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>',
          run: function () {
            copySettings();
          },
        },
        {
          group: "Help",
          label: "Open the real form",
          icon: '<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>',
          run: function () {
            window.open(FORM_URL, "_blank", "noopener");
          },
        },
      ];
    }
    function renderPalette(query) {
      const q = String(query || "")
        .trim()
        .toLowerCase();
      paletteFiltered = paletteCommands.filter(function (cmd) {
        if (!q) return true;
        return (
          cmd.label.toLowerCase().includes(q) ||
          (cmd.group || "").toLowerCase().includes(q)
        );
      });
      if (paletteActiveIdx >= paletteFiltered.length) paletteActiveIdx = 0;
      const root = el["palette-root"];
      let html = "";
      if (!paletteFiltered.length) {
        html = '<div class="palette-empty">No matching commands.</div>';
      } else {
        let lastGroup = null;
        paletteFiltered.forEach(function (cmd, i) {
          if (cmd.group !== lastGroup) {
            html +=
              '<div class="palette-group-label">' + esc(cmd.group) + "</div>";
            lastGroup = cmd.group;
          }
          const active = i === paletteActiveIdx ? " active" : "";
          html +=
            '<div class="palette-item' +
            active +
            '" data-idx="' +
            i +
            '" role="option">' +
            '<svg class="palette-item-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
            cmd.icon +
            "</svg>" +
            '<span class="palette-item-label">' +
            esc(cmd.label) +
            "</span>" +
            (cmd.hint
              ? '<span class="palette-item-hint">' + esc(cmd.hint) + "</span>"
              : "") +
            "</div>";
        });
      }
      const list = root.querySelector(".palette-list");
      if (list) list.innerHTML = html;
    }
    function updatePaletteActive() {
      const root = el["palette-root"];
      const items = root.querySelectorAll(".palette-item");
      items.forEach(function (node, i) {
        node.classList.toggle("active", i === paletteActiveIdx);
        if (i === paletteActiveIdx) node.scrollIntoView({ block: "nearest" });
      });
    }
    function runPaletteCommand(i) {
      const cmd = paletteFiltered[i];
      if (!cmd) return;
      closePalette();
      try {
        cmd.run();
      } catch (err) {
        console.error("[SC3] palette command failed:", err);
      }
    }
    function openPalette() {
      const root = el["palette-root"];
      root.hidden = false;
      root.innerHTML =
        '<div class="palette-overlay" data-palette-overlay>' +
        '<div class="palette" role="dialog" aria-modal="true" aria-label="Command palette">' +
        '<div class="palette-input-wrap">' +
        '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>' +
        '<input class="palette-input" type="text" placeholder="Type a command…" autocomplete="off" spellcheck="false" aria-label="Search commands" />' +
        "<kbd>Esc</kbd>" +
        "</div>" +
        '<div class="palette-list"></div>' +
        "</div>" +
        "</div>";
      paletteActiveIdx = 0;
      renderPalette("");
      const overlay = root.querySelector("[data-palette-overlay]");
      const input = root.querySelector(".palette-input");
      const list = root.querySelector(".palette-list");
      overlay.addEventListener("click", function (e) {
        if (e.target === overlay) closePalette();
      });
      input.addEventListener("input", function () {
        paletteActiveIdx = 0;
        renderPalette(input.value);
      });
      input.addEventListener("keydown", function (e) {
        if (e.key === "ArrowDown") {
          e.preventDefault();
          paletteActiveIdx = Math.min(
            paletteActiveIdx + 1,
            paletteFiltered.length - 1,
          );
          updatePaletteActive();
        } else if (e.key === "ArrowUp") {
          e.preventDefault();
          paletteActiveIdx = Math.max(paletteActiveIdx - 1, 0);
          updatePaletteActive();
        } else if (e.key === "Enter") {
          e.preventDefault();
          runPaletteCommand(paletteActiveIdx);
        } else if (e.key === "Tab") {
          e.preventDefault();
        }
      });
      list.addEventListener("click", function (e) {
        const item = e.target.closest(".palette-item");
        if (!item) return;
        runPaletteCommand(parseInt(item.getAttribute("data-idx"), 10));
      });
      window.setTimeout(function () {
        try {
          input.focus();
        } catch (e) { }
      }, 30);
    }
    function closePalette() {
      const root = el["palette-root"];
      root.hidden = true;
      root.innerHTML = "";
    }
    function closeAllMenus() {
      document.querySelectorAll(".tc-menu.open").forEach(function (m) {
        m.classList.remove("open");
        const card = m.closest(".task-card");
        if (card) card.classList.remove("menu-open");
      });
    }
    function closeStatusPopover() {
      const existing = document.querySelector(".status-popover:not(#profile-popover)");
      if (existing && existing.parentNode)
        existing.parentNode.removeChild(existing);
    }
    function openStatusPopover() {
      closeStatusPopover();
      const parent = el["storage-status"].parentNode;
      const isMemory =
        el["storage-status"].getAttribute("data-state") === "memory";
      const lastSave = Store.get(STORAGE_KEYS.drafts, null);
      const savedAt =
        lastSave && lastSave.savedAt ? new Date(lastSave.savedAt) : null;
      const ago = savedAt
        ? Math.max(0, Math.round((Date.now() - savedAt.getTime()) / 60000))
        : null;
      const pop = document.createElement("div");
      pop.className = "status-popover";
      pop.innerHTML =
        "<strong>" +
        (isMemory ? "Session only" : "Local storage") +
        "</strong>" +
        (isMemory
          ? "Data lives in memory for this session only. Close the tab and it&rsquo;s gone."
          : "Drafts, settings, templates and log entries are stored in this browser. Nothing is sent anywhere.") +
        (ago !== null
          ? '<div style="margin-top:8px;color:var(--muted)">Last saved: ' +
          (ago < 1 ? "just now" : ago + "m ago") +
          "</div>"
          : "") +
        '<div style="margin-top:8px;color:var(--muted)">Performance: ' +
        PerfManager.getEffective() +
        "</div>" +
        '<div style="margin-top:4px;color:var(--muted)">Log: IndexedDB · Settings: LocalStorage</div>';
      parent.appendChild(pop);
      window.setTimeout(function () {
        document.addEventListener("click", onOutside);
      }, 0);
      function onOutside(ev) {
        if (
          ev.target.closest(".status-popover") ||
          ev.target.closest("#storage-status")
        )
          return;
        document.removeEventListener("click", onOutside);
        closeStatusPopover();
      }
    }

