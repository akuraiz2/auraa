    // ==========================================================================
    // === SECTION 9: EVENT LISTENERS & BINDINGS ===
    // ==========================================================================
    // All safeBind() calls, Tab switching, Modals, Keyboard shortcuts.



    function bindEvents() {

      // Admin Time Filters
      document.querySelectorAll("[data-time-filter]").forEach(btn => {
        btn.addEventListener("click", () => {
          document.querySelectorAll("[data-time-filter]").forEach(b => b.setAttribute("aria-pressed", "false"));
          btn.setAttribute("aria-pressed", "true");
          adminTimeFilter = btn.getAttribute("data-time-filter");
          fetchAdminFilteredData();
        });
      });

      const profilePill = document.getElementById("profile-pill");
      const profilePopover = document.getElementById("profile-popover");
      if (profilePill && profilePopover) {
        profilePill.addEventListener("click", (e) => {
          e.stopPropagation();
          profilePopover.hidden = !profilePopover.hidden;
        });
        document.addEventListener("click", (e) => {
          if (!profilePopover.hidden && !e.target.closest("#profile-popover") && !e.target.closest("#profile-pill")) {
            profilePopover.hidden = true;
          }
        });
      }

      const authOverlay = document.getElementById("login-overlay");
      const authCard = document.getElementById("login-card");
      if (authOverlay && authCard) {
        authOverlay.addEventListener("mousemove", (e) => {
          if (!authOverlay.classList.contains("open")) return;
          const rect = authCard.getBoundingClientRect();
          const x = e.clientX - rect.left - rect.width / 2;
          const y = e.clientY - rect.top - rect.height / 2;
          authCard.style.transform = `translateY(0) scale(1) rotateX(${(y / rect.height) * -8}deg) rotateY(${(x / rect.width) * 8}deg)`;
        });
        authOverlay.addEventListener("mouseleave", () => {
          authCard.style.transform = `translateY(0) scale(1) rotateX(0) rotateY(0)`;
        });
      }

      document.querySelectorAll(".palette-tile").forEach(function (tile) {
        tile.addEventListener("click", function () {
          const name = tile.getAttribute("data-palette");
          PaletteManager.apply(name);
          toast(
            "Palette: " + ((document.querySelector('.palette-tile[data-palette="' + name + '"]') || {}).getAttribute ? document.querySelector('.palette-tile[data-palette="' + name + '"]').getAttribute("aria-label") : name.charAt(0).toUpperCase() + name.slice(1)),
            "success",
            1600,
          );
        });
      });
      document.querySelectorAll(".bg-tile").forEach(function (tile) {
        tile.addEventListener("click", function () {
          const bg = tile.getAttribute("data-bg");
          document.querySelectorAll(".bg-tile").forEach(function (t) {
            t.setAttribute(
              "data-active",
              String(t.getAttribute("data-bg") === bg),
            );
          });
          Store.set(STORAGE_KEYS.background, bg);
          BackgroundEngine.setStyle(bg);
          toast(
            "Background: " + tile.querySelector(".bg-name").textContent,
            "success",
            1600,
          );
        });
      });
      document.querySelectorAll(".density-tile").forEach(function (tile) {
        tile.addEventListener("click", function () {
          const d = tile.getAttribute("data-density");
          DensityManager.apply(d);
          toast(
            "Density: " + (d === "compact" ? "Compact" : "Comfortable"),
            "success",
            1600,
          );
        });
      });
      document.querySelectorAll(".perf-tile").forEach(function (tile) {
        tile.addEventListener("click", function () {
          const p = tile.getAttribute("data-perf");
          if (p === "auto") PerfGuard.reset();
          PerfManager.apply(p);
          if (p === "auto") PerfGuard.check();
          const eff = PerfManager.getEffective();
          toast(
            "Performance: " +
            (p === "auto"
              ? "Auto (" + eff + ")"
              : p.charAt(0).toUpperCase() + p.slice(1)),
            "success",
            1800,
          );
        });
      });
      document.querySelectorAll(".view-btn").forEach(function (btn) {
        btn.addEventListener("click", function () {
          setDashView(btn.getAttribute("data-view"));
        });
      });

      safeBind(el["settings-btn"], "click", openSettings);
      document.querySelectorAll(".settings-nav-btn").forEach(function (btn) {
        btn.addEventListener("click", function () {
          document
            .querySelectorAll(".settings-nav-btn")
            .forEach(function (b) {
              b.classList.remove("active");
            });
          document.querySelectorAll(".settings-panel").forEach(function (p) {
            p.classList.remove("active");
          });
          btn.classList.add("active");
          const tabId = btn.getAttribute("data-settings-tab");
          const panel = document.querySelector(
            '.settings-panel[data-settings-panel="' + tabId + '"]',
          );
          if (panel) panel.classList.add("active");
        });
      });
      safeBind(el["settings-close"], "click", closeSettings);
      safeBind(el["scrim"], "click", closeSettings);
      safeBind(el["storage-status"], "click", openStatusPopover);

      let emailSaveTimer = null;
      safeBind(el["cfg-email"], "input", function () {
        const v = el["cfg-email"].value.trim();
        state.config.userEmail = v;
        if (emailSaveTimer) clearTimeout(emailSaveTimer);
        emailSaveTimer = setTimeout(function () {
          persistConfig();
          updateEmailBanner();
          document
            .querySelectorAll(".task-card .copy-row")
            .forEach(function (row) {
              const label = row.querySelector(".copy-label");
              if (label && label.textContent === "Email") {
                const valueNode = row.querySelector(".copy-value");
                const isEmpty = !v;
                row.classList.toggle("copy-row--empty-email", isEmpty);
                if (valueNode) {
                  valueNode.textContent = isEmpty
                    ? "Not set — click to open Settings"
                    : v;
                  valueNode.setAttribute("title", isEmpty ? "" : v);
                }
              }
            });
        }, 400);
      });
      safeBind(el["cfg-email"], "change", function () {
        if (emailSaveTimer) {
          clearTimeout(emailSaveTimer);
          emailSaveTimer = null;
        }
        state.config.userEmail = el["cfg-email"].value.trim();
        persistConfig();
        updateEmailBanner();
        renderQueue();
      });
      safeBind(el["email-banner-btn"], "click", openSettingsAndFocusEmail);
      safeBind(el["email-banner-dismiss"], "click", dismissEmailBanner);

      safeBind(el["cfg-tasktype"], "change", function () {
        const v = el["cfg-tasktype"].value.trim();
        state.config.taskType = v || DEFAULT_TASK_TYPE;
        el["cfg-tasktype"].value = state.config.taskType;
        persistConfig();
        renderQueue();
        toast("Task Type updated.", "success", 1800);
      });
      safeBind(el["cfg-maxobj"], "change", function () {
        state.config.maxObjects = clampInt(el["cfg-maxobj"].value, 1, 100000);
        el["cfg-maxobj"].value = String(state.config.maxObjects);
        persistConfig();
        renderQueue();
      });
      safeBind(el["cfg-interval"], "change", function () {
        state.config.intervalMinutes = clampInt(el["cfg-interval"].value, 1, 120);
        el["cfg-interval"].value = String(state.config.intervalMinutes);
        persistConfig();
        recalcTimes();
        persistDrafts();
        renderQueue();
        renderSessionNote();
        toast("Interval set to " + state.config.intervalMinutes + " minutes. Queue recalculated.", "success", 2200);
      });

      safeBind(el["cfg-goal"], "change", function () {
        state.config.dailyGoal = clampInt(el["cfg-goal"].value, 1, 999);
        el["cfg-goal"].value = String(state.config.dailyGoal);
        persistConfig();
        updateDailyGoal();
        toast("Daily goal updated to " + state.config.dailyGoal + " tasks.", "success", 2000);
      });
      safeBind(el["session-recalc-now"], "click", function () {
        if (!state.queue.length) {
          toast("Queue is empty.", "warn");
          return;
        }
        const intervalMs = state.config.intervalMinutes * 60 * 1000;
        const now = Date.now();
        let cursor = now - intervalMs;
        let rebased = 0;
        for (let i = 0; i < state.queue.length; i++) {
          const t = state.queue[i];
          if (t.frozen) continue;
          t.startISO = new Date(cursor).toISOString();
          t.endISO = new Date(cursor + intervalMs).toISOString();
          cursor += intervalMs;
          rebased++;
        }
        if (!rebased) {
          toast(
            "Every queued task is frozen. Use 'Recalculate' on a task first.",
            "warn",
            4000,
          );
          return;
        }
        persistDrafts();
        renderQueue();
        renderSessionNote();
        toast(
          "Queue rebased — first task ends at the current time.",
          "success",
          2600,
        );
      });
      safeBind(
        document.getElementById("cfg-sync-open"),
        "click",
        openSyncModal,
      );
      safeBind(el["cfg-prefill-save"], "click", savePrefill);
      safeBind(el["cfg-prefill-clear"], "click", function () {
        state.config.prefill = { baseUrl: "", ids: {}, savedAt: null };
        persistConfig();
        renderPrefillStatus();
        renderQueue();
        toast("Prefill removed.", "info");
      });
      safeBind(el["cfg-export-settings"], "click", exportSettings);
      safeBind(el["cfg-copy-settings"], "click", copySettings);
      safeBind(el["cfg-import-settings"], "click", function () {
        el["cfg-import-file"].click();
      });
      safeBind(el["cfg-import-file"], "change", function (e) {
        const file = e.target.files && e.target.files[0];
        if (file) importSettingsFile(file);
        e.target.value = "";
      });
      safeBind(el["cfg-paste-settings"], "click", openPasteSettingsModal);
      safeBind(el["cfg-backup-all"], "click", backupEverything);
      safeBind(el["cfg-restore-all"], "click", openRestoreFullModal);
      safeBind(el["cfg-cloud-save"], "click", function () { cloudSave(false); });
      safeBind(el["cfg-cloud-restore"], "click", cloudRestore);
      safeBind(el["cfg-drive-autosave"], "change", function (e) {
        DriveAutoSync.setEnabled(e.target.checked);
      });
      safeBind(
        document.getElementById("cfg-folder-save"),
        "click",
        FolderSync.saveToFolder,
      );
      safeBind(
        document.getElementById("cfg-folder-restore"),
        "click",
        FolderSync.loadFromFolder,
      );
      safeBind(
        document.getElementById("cfg-folder-unlink"),
        "click",
        FolderSync.unlink,
      );

      safeBind(el["cfg-restore-log"], "click", async function () {
        const data = Store.get(STORAGE_KEYS.log + ".bak", null);
        if (!data || !Array.isArray(data.entries) || !data.entries.length) {
          toast("No backup found.", "warn");
          return;
        }
        const yes = await confirmDialog({
          title: "Restore log from backup?",
          message:
            "This will replace your current IndexedDB log with the backup saved in localStorage.",
          confirmLabel: "Restore log",
          danger: true,
        });
        if (!yes) return;
        state.logEntries = data.entries;
        await LogDB.putAll(state.logEntries);
        renderDashboard();
        renderSessionNote();
        toast("Log restored from backup.", "success");
      });

      safeBind(el["cfg-clear-drafts"], "click", async function () {
        const yes = await confirmDialog({
          title: "Clear queue drafts?",
          message: "The saved queue in this browser will be erased.",
          confirmLabel: "Clear drafts",
          danger: true,
        });
        if (!yes) return;
        tombAdd(state.queue.map(function (t) { return t.id; }));
        state.queue = [];
        state.selected.clear();
        Store.remove(STORAGE_KEYS.drafts);
        renderQueue();
        renderSessionNote();
        toast("Drafts cleared.", "info");
      });
      safeBind(el["cfg-clear-all"], "click", async function () {
        const yes = await confirmDialog({
          title: "Erase all local data?",
          message:
            "Queue, log, templates, and settings will be removed. Cannot be undone. Are you really sure?",
          confirmLabel: "Erase everything",
          danger: true,
        });
        if (!yes) return;
        [
          STORAGE_KEYS.drafts,
          STORAGE_KEYS.log,
          STORAGE_KEYS.config,
          STORAGE_KEYS.templates,
          STORAGE_KEYS.welcomed,
          STORAGE_KEYS.emailDismissed,
        ].forEach(function (k) {
          Store.remove(k);
        });
        await LogDB.replaceAll([]); // BUG FIX: Clear IDB
        state.queue = [];
        state.selected.clear();
        state.logEntries = [];
        state.templates = [];
        const _savedCloudUrl = state.config.cloudUrl || "";
        const _savedCloudPath = state.config.cloudPath || "";
        state.config = {
          userEmail: DEFAULT_EMAIL,
          taskType: DEFAULT_TASK_TYPE,
          maxObjects: DEFAULT_MAX_OBJECTS,
          intervalMinutes: 8,
          prefill: { baseUrl: "", ids: {}, savedAt: null },
          cloudUrl: _savedCloudUrl,
          cloudPath: _savedCloudPath,
          recentProjects: [],
        };
        el["cfg-tasktype"].value = state.config.taskType;
        el["cfg-email"].value = "";
        el["cfg-maxobj"].value = String(state.config.maxObjects);
        el["cfg-interval"].value = String(state.config.intervalMinutes);
        renderPrefillStatus();
        renderTemplatesUi();
        renderQueue();
        renderDashboard();
        renderSessionNote();
        updateEmailBanner();
        toast("All local data erased.", "info");
      });

      const clearBtn = document.getElementById("admin-clear-user-filter");
      if (clearBtn) {
        clearBtn.addEventListener("click", () => {
          setTimeout(function () { _liveSeen = null; renderLiveActivity(); }, 0);
          state.selectedUser = null;
          clearBtn.style.display = "none";
          renderAdminTable();
          updateAdminStats();
          const feedSubmits = document.getElementById("feed-submits");
          const feedSkips = document.getElementById("feed-skips");
          if (feedSubmits && feedSkips && window.recentActivityData) {
            feedSubmits.innerHTML = ""; feedSkips.innerHTML = "";
            [...window.recentActivityData].reverse().forEach(d => {
              const html = renderActivityItem(d);
              if (d.status === "Skipped") feedSkips.insertAdjacentHTML("afterbegin", html);
              else feedSubmits.insertAdjacentHTML("afterbegin", html);
            });
          }
        });
      }

      // Admin Inner Tabs
      document.querySelectorAll(".admin-nav-btn").forEach(function (btn) {
        btn.addEventListener("click", function () {
          document
            .querySelectorAll(".admin-nav-btn")
            .forEach((b) => b.classList.remove("active"));
          btn.classList.add("active");

          // Use the new CSS classes for smooth transitions
          document
            .querySelectorAll(".admin-panel")
            .forEach((p) => p.classList.remove("active"));

          const targetId = "admin-panel-" + btn.getAttribute("data-admin-tab");
          const target = document.getElementById(targetId);
          if (target) target.classList.add("active");
        });
      });

      // document.querySelectorAll(".tab").forEach(function(btn){
      //   btn.addEventListener("click", function(){
      //     const tab = btn.getAttribute("data-tab"); state.tab = tab;
      //     document.querySelectorAll(".tab").forEach(function(b){ b.setAttribute("aria-selected", String(b === btn)); });
      //     document.getElementById("view-capture").classList.toggle("active", tab === "capture");
      //     document.getElementById("view-dashboard").classList.toggle("active", tab === "dashboard");
      //           document.getElementById("view-studio").classList.toggle("active", tab === "studio");
      //     if(tab === "dashboard") renderDashboard();
      //     if(tab === "studio") renderStudio();
      //           if(tab === "admin") {
      //       loadAdminData();
      //     }
      //   });
      // });
      safeBind(el["theme-toggle"], "click", function () {
        ThemeManager.toggle();
      });

      safeBind(el["url-input"], "input", function () {
        state.urlInput = el["url-input"].value;
        el["url-clear"].hidden = state.urlInput.length === 0;
        el["url-error"].hidden = true;
        const trimmed = state.urlInput.trim();
        if (!trimmed) {
          state.preview = null;
          renderPreview();
          return;
        }
        if (/\/id\/\d+/.test(trimmed)) state.preview = parseTaskUrl(trimmed);
        else state.preview = null;
        renderPreview();
      });
      safeBind(el["url-input"], "keydown", function (e) {
        if (e.key === "Enter") {
          e.preventDefault();
          addTaskFromInput();
        }
      });
      safeBind(el["url-input"], "paste", function () {
        window.setTimeout(function () {
          state.urlInput = el["url-input"].value;
          el["url-clear"].hidden = state.urlInput.length === 0;
          if (/\/id\/\d+/.test(state.urlInput)) {
            state.preview = parseTaskUrl(state.urlInput);
            renderPreview();
          }
        }, 0);
      });
      const handleManualPaste = async () => {
        try {
          const text = (await navigator.clipboard.readText()).trim();
          if (text.indexOf("__aurascan") !== -1) {
            el["url-input"].dispatchEvent(new CustomEvent("aurascan", { detail: text }));
            return;
          }
          if (text) {
            el["url-input"].value = text;
            state.urlInput = text;
            el["url-input"].dispatchEvent(
              new Event("input", { bubbles: true }),
            );
            el["url-clear"].hidden = false;
          }
        } catch (e) {
          toast("Clipboard access denied. Please paste manually.", "warn");
        }
      };
      safeBind(
        document.getElementById("url-paste"),
        "click",
        handleManualPaste,
      );
      safeBind(
        document.getElementById("empty-paste-btn"),
        "click",
        handleManualPaste,
      );
      safeBind(el["url-clear"], "click", function () {
        el["url-input"].value = "";
        state.urlInput = "";
        state.preview = null;
        el["url-clear"].hidden = true;
        el["url-error"].hidden = true;
        renderPreview();
        el["url-input"].focus();
      });
      safeBind(el["add-task"], "click", addTaskFromInput);

      safeBind(el["filter-query"], "input", function (e) {
        state.filter.query = e.target.value;
        renderQueue();
      });
      safeBind(el["filter-status"], "change", function (e) {
        state.filter.status = e.target.value;
        renderQueue();
      });
      safeBind(el["filter-project"], "change", function (e) {
        state.filter.project = e.target.value;
        renderQueue();
      });

      safeBind(el["select-all"], "change", function () {
        if (el["select-all"].checked)
          state.queue.forEach(function (t) {
            state.selected.add(t.id);
          });
        else state.selected.clear();
        renderQueue();
      });
      safeBind(el["deselect-all"], "click", function () {
        state.selected.clear();
        renderQueue();
      });
      safeBind(el["mark-selected"], "click", markSelectedLogged);
      safeBind(el["clear-queue"], "click", function () {
        if (!state.queue.length) return;
        const snapshot = state.queue.slice();
        confirmDialog({
          title: "Clear the queue?",
          message: "All " + state.queue.length + " tasks will be removed.",
          confirmLabel: "Clear queue",
          danger: true,
        }).then(function (yes) {
          if (!yes) return;
          state.queue = [];
          state.selected.clear();
          persistDrafts();
          renderQueue();
          renderSessionNote();
          focusUrlInput();
          
          // BUG FIX: Trigger Drive auto-save so cleared queue syncs to cloud
          if (typeof DriveAutoSync !== 'undefined') DriveAutoSync.schedule();

          toast("Queue cleared on this PC. Your Drive backup updates in a moment.", "info", 5000, function () {
            state.queue = snapshot;
            recalcTimes();
            persistDrafts();
            renderQueue();
            renderSessionNote();
          });
        });
      });

      safeBind(el["queue"], "click", async function (e) {
        const cstTrigger = e.target.closest(".custom-select-trigger");
        if (cstTrigger) {
          const wrap = cstTrigger.closest(".custom-select");
          const wasOpen = wrap.classList.contains("open");
          document.querySelectorAll(".custom-select.open").forEach((el) => {
            el.classList.remove("open");
            el.querySelector(".custom-select-menu").hidden = true;
          });
          if (!wasOpen) {
            wrap.classList.add("open");
            const menu = wrap.querySelector(".custom-select-menu");
            menu.hidden = false;
            const search = menu.querySelector(".custom-select-search");
            if (search) {
              search.value = "";
              search.dispatchEvent(new Event("input", { bubbles: true }));
              hlFirst(wrap);
              setTimeout(() => { if (document.activeElement !== search) search.focus(); }, 10);
            }
          }
          return;
        }

        const cstOption = e.target.closest(".custom-select-option");
        if (cstOption) {
          const wrap = cstOption.closest(".custom-select");
          const role = wrap.getAttribute("data-role");
          const val = cstOption.getAttribute("data-value");
          const card = wrap.closest(".task-card");
          const id = card.getAttribute("data-id");
          const t = state.queue.find((x) => x.id === id);
          if (t && val) {
            if (role === "project") {
              t.project = val;
              t.projectUnknown = false;
              delete t.errors.project;
              bumpRecentProject(t.project);
            } else if (role === "skipreason") {
              t.skipReason = val;
              delete t.errors.skipReason;
            }
            persistDrafts();
            const _focusCm = kbPickFocusComment && role === "skipreason";
            kbPickFocusComment = false;
            if (_focusCm) t.commentOpen = true;
            renderQueue();
            if (_focusCm) {
              const ta = document.querySelector('.task-card[data-id="' + CSS.escape(t.id) + '"] [data-role="comment"]');
              if (ta) ta.focus();
            }
          }
          return;
        }
        if (
          e.target.closest(".copy-row--empty-email") &&
          !e.target.closest("button")
        ) {
          openSettingsAndFocusEmail();
          return;
        }
        const target = e.target.closest("[data-action]");
        if (!target) return;
        const action = target.getAttribute("data-action");
        const card = target.closest(".task-card");
        const taskId = card ? card.getAttribute("data-id") : null;
        const t = taskId
          ? state.queue.find(function (x) {
            return x.id === taskId;
          })
          : null;
        if (action !== "toggle-menu") {
          closeAllMenus();
        }
        if (action === "dismiss-reminder") {
          state.messages.push("email-reminder");
          renderQueue();
          return;
        }
        if (!t) return;
        switch (action) {
          case "select":
            return;
          case "toggle-menu": {
            const menu = card.querySelector(".tc-menu");
            if (!menu) return;
            const wasOpen = menu.classList.contains("open");
            closeAllMenus();
            if (!wasOpen) {
              menu.classList.add("open");
              card.classList.add("menu-open");
            }
            return;
          }
          case "collapse": {
            t.collapsed = !t.collapsed;
            persistDrafts();
            const node = card.querySelector(
              '[data-collapsible="' + CSS.escape(t.id) + '"]',
            );
            if (node) node.classList.toggle("open", !t.collapsed);
            target.setAttribute("aria-expanded", String(!t.collapsed));
            target.innerHTML = li(t.collapsed ? "right" : "down", 14);
            return;
          }
          case "copy-toggle": {
            t.copyOpen = !t.copyOpen;
            persistDrafts();
            const node = card.querySelector(
              '[data-copy-collapsible="' + CSS.escape(t.id) + '"]',
            );
            if (node) node.classList.toggle("open", t.copyOpen);
            target.setAttribute("aria-expanded", String(t.copyOpen));
            target.textContent = t.copyOpen
              ? "Hide form values"
              : "Show form values";
            return;
          }
          case "move-up":
            moveTask(taskId, -1);
            return;
          case "move-down":
            moveTask(taskId, 1);
            return;
          case "duplicate":
            duplicateTask(taskId);
            return;
          case "remove":
            removeTask(taskId);
            return;
          case "status": {
            const value = target.getAttribute("data-value");
            if (t.status === value) return;
            t.status = value;
            renderQueue();
            return;
          }
          case "obj-dec": {
            const o = objectsValue(t);
            const base = o.ok ? o.n : 0;
            t.objects = String(Math.max(0, base - 1));
            delete t.errors.objects;
            persistDrafts();
            renderQueue();
            return;
          }
          case "obj-inc": {
            const o = objectsValue(t);
            const base = o.ok ? o.n : 0;
            t.objects = String(Math.min(state.config.maxObjects, base + 1));
            delete t.errors.objects;
            persistDrafts();
            renderQueue();
            return;
          }
          case "obj-chip": {
            const delta =
              parseInt(target.getAttribute("data-delta"), 10) || 0;
            const o = objectsValue(t);
            const base = o.ok ? o.n : 0;
            t.objects = String(
              Math.min(state.config.maxObjects, base + delta),
            );
            delete t.errors.objects;
            persistDrafts();
            renderQueue();
            return;
          }
          case "reason-chip": {
            const v = target.getAttribute("data-value");
            if (v) { t.skipReason = v; delete t.errors.skipReason; persistDrafts(); renderQueue(); }
            return;
          }
          case "fp-edit": {
            t.fpOpen = !t.fpOpen;
            renderQueue();
            return;
          }
          case "reason-more": {
            const tr = card.querySelector('[data-role="skipreason"] .custom-select-trigger');
            if (tr) tr.click();
            return;
          }
          case "cm-use": {
            const c = Usage.byId(target.getAttribute("data-cid"));
            if (!c) return;
            applyCommentText(t, c.x);
            persistDrafts();
            renderQueue();
            const ta2 = document.querySelector('.task-card[data-id="' + CSS.escape(t.id) + '"] [data-role="comment"]');
            if (ta2) { ta2.focus(); try { ta2.setSelectionRange(ta2.value.length, ta2.value.length); } catch (er) { } }
            return;
          }
          case "cm-pin":
          case "cm-hide": {
            Usage.setFlag(target.getAttribute("data-cid"), action === "cm-pin" ? "p" : "h");
            renderQueue();
            return;
          }
          case "comment-open": {
            t.commentOpen = true;
            renderQueue();
            const ta = document.querySelector(
              '.task-card[data-id="' +
              CSS.escape(t.id) +
              '"] [data-role="comment"]',
            );
            if (ta) ta.focus();
            return;
          }
          case "url-edit": {
            t.editingUrl = true;
            t.urlDraft = t.url;
            renderQueue();
            const ui = document.querySelector(
              '.task-card[data-id="' +
              CSS.escape(t.id) +
              '"] [data-role="url-edit"]',
            );
            if (ui) {
              try {
                ui.focus();
                ui.select();
              } catch (err) { }
            }
            return;
          }
          case "url-cancel": {
            t.editingUrl = false;
            t.urlDraft = "";
            renderQueue();
            return;
          }
          case "url-save": {
            const p = parseTaskUrl(t.urlDraft);
            if (!p.ok) {
              toast(p.error, "error");
              return;
            }
            t.url = p.url;
            t.taskId = p.taskId;
            if (p.rawProject) {
              t.rawProject = p.rawProject;
              t.display = p.display;
              if (p.project) {
                t.project = p.project;
                t.projectUnknown = false;
              } else {
                t.projectUnknown = true;
              }
            }
            if (p.frames && !p.framesAssumed && !p.framesUnsupported) {
              t.frames = p.frames;
              t.framesAssumed = false;
            }
            t.editingUrl = false;
            t.urlDraft = "";
            t.errors = {};
            persistDrafts();
            renderQueue();
            toast("Task link updated.", "success", 1800);
            return;
          }
          case "recalc": {
            t.frozen = false;
            recalcTimes();
            persistDrafts();
            renderQueue();
            renderSessionNote();
            toast("Times recalculated.", "info");
            return;
          }
          case "times-edit": {
            t.editingTimes = true;
            t.startDraft = isoToTimeStr(t.startISO);
            t.endDraft = isoToTimeStr(t.endISO);
            renderQueue();
            const firstInput = document.querySelector(
              '.task-card[data-id="' +
              CSS.escape(t.id) +
              '"] [data-role="start-edit"]',
            );
            if (firstInput) {
              try {
                firstInput.focus();
              } catch (err) { }
            }
            return;
          }
          case "times-cancel": {
            t.editingTimes = false;
            t.startDraft = "";
            t.endDraft = "";
            renderQueue();
            return;
          }
          case "times-now": {
            const intervalMs = state.config.intervalMinutes * 60 * 1000;
            const idxNow = state.queue.findIndex(function (x) {
              return x.id === t.id;
            });
            let startMs = null;
            if (idxNow > 0) {
              const prev = state.queue[idxNow - 1];
              if (prev.endISO) {
                const ms = Date.parse(prev.endISO);
                if (isFinite(ms)) startMs = ms;
              }
            }
            if (startMs === null) {
              const anchor = getAnchorEndMs();
              if (anchor !== null) startMs = anchor;
            }
            if (startMs === null) startMs = Date.now() - intervalMs;
            const endMs = Date.now();
            const cardNow = document.querySelector(
              '.task-card[data-id="' + CSS.escape(t.id) + '"]',
            );
            const sNow = cardNow
              ? cardNow.querySelector('[data-role="start-edit"]')
              : null;
            const eNow = cardNow
              ? cardNow.querySelector('[data-role="end-edit"]')
              : null;
            if (sNow)
              sNow.value = isoToTimeStr(new Date(startMs).toISOString());
            if (eNow)
              eNow.value = isoToTimeStr(new Date(endMs).toISOString());
            return;
          }
          case "times-save": {
            const cardSave = document.querySelector(
              '.task-card[data-id="' + CSS.escape(t.id) + '"]',
            );
            const sInput = cardSave
              ? cardSave.querySelector('[data-role="start-edit"]')
              : null;
            const eInput = cardSave
              ? cardSave.querySelector('[data-role="end-edit"]')
              : null;
            const newStartISO = timeStrToISO(sInput ? sInput.value : "");
            const newEndISO = timeStrToISO(eInput ? eInput.value : "");
            if (!newStartISO || !newEndISO) {
              toast("Both start and end times are required.", "error");
              return;
            }
            if (Date.parse(newEndISO) <= Date.parse(newStartISO)) {
              toast("End time must be after start time.", "error");
              return;
            }
            t.startISO = newStartISO;
            t.endISO = newEndISO;
            t.frozen = true;
            t.editingTimes = false;
            t.startDraft = "";
            t.endDraft = "";
            delete t.errors.times;
            recalcTimes();
            persistDrafts();
            renderQueue();
            renderSessionNote();
            toast("Times saved for task " + t.taskId + ".", "success", 1800);
            return;
          }
          case "copy": {
            const key = target.getAttribute("data-copy-key");
            if (key === "email" && !(state.config.userEmail || "").trim()) {
              openSettingsAndFocusEmail();
              return;
            }
            const row = formRows(t).find(function (r) {
              return r.key === key;
            });
            if (!row || row.disabled) return;
            await copyWithFeedback(target, row.value, t.id);
            updateCardDerived(t.id);
            return;
          }
          case "copy-bookmarklet": {
            await copyWithFeedback(
              target,
              JSON.stringify(buildBookmarkletPayload(t)),
              t.id,
            );
            toast(
              "Copied. Click AuraFill on the form.",
              "info",
              4200,
            );
            return;
          }
          case "copy-all": {
            await copyWithFeedback(target, copyAllText(t), t.id);
            return;
          }
          case "save-template": {
            saveTemplateFromTask(t);
            return;
          }
          case "open-form":
          case "open-prefill":
          case "open-task": {
            markCopied(t.id);
            return;
          }
          case "copy-open-form": {
            const ok = await copyWithFeedback(target, copyAllText(t), t.id);
            if (ok) window.open(FORM_URL, "_blank", "noopener");
            return;
          }
          case "copy-log": {
              if (t.scanDup && !(await confirmDialog({ title: "Log this task again?", message: "Task " + t.taskId + " was already logged today.", confirmLabel: "Log again" }))) return;
            const okCopy = await copyWithFeedback(
              target,
              JSON.stringify(buildBookmarkletPayload(t)),
              t.id,
            );
            if (okCopy === false) return;
            await markLogged(t.id);
            return;
          }
          case "mark-logged": {
              if (t.scanDup && !(await confirmDialog({ title: "Log this task again?", message: "Task " + t.taskId + " was already logged today.", confirmLabel: "Log again" }))) return;
              await markLogged(t.id);
            return;
          }
          default:
            return;
        }
      });

      safeBind(el["queue"], "change", function (e) {
        const box = e.target.closest('input[data-action="select"]');
        if (box) {
          const card = box.closest(".task-card");
          const id = card.getAttribute("data-id");
          if (box.checked) state.selected.add(id);
          else state.selected.delete(id);
          card.classList.toggle("selected", box.checked);
          updateSelectionUi();
          return;
        }
        const tplSel = e.target.closest('[data-action="apply-template"]');
        if (tplSel && tplSel.value) {
          const card = tplSel.closest(".task-card");
          const id = card ? card.getAttribute("data-id") : null;
          if (id) applyTemplateToTask(id, tplSel.value);
          return;
        }
        const card = e.target.closest(".task-card");
        if (!card) return;
        const id = card.getAttribute("data-id");
        const t = state.queue.find(function (x) {
          return x.id === id;
        });
        if (!t) return;
        const role = e.target.getAttribute("data-role");
        if (role === "frames") {
          t.frames = e.target.value;
          t.framesAssumed = false;
          t.framesUnsupported = false;
          delete t.errors.frames;
          persistDrafts();
          updateCardDerived(id);
        }
      });

      safeBind(el["queue"], "keydown", function (e) {
        const search = e.target.closest ? e.target.closest(".custom-select-search") : null;
        if (search) {
          const wrap = search.closest(".custom-select");
          const role = wrap.getAttribute("data-role");
          const k = e.key;
          if (k === "ArrowDown" || k === "ArrowUp") { e.preventDefault(); hlMove(wrap, k === "ArrowDown" ? 1 : -1); return; }
          if (k === "Enter" || (k === "Tab" && !e.shiftKey)) {
            const opt = wrap.querySelector(".custom-select-option.hl") || visOpts(wrap)[0];
            if (opt) { e.preventDefault(); e.stopPropagation(); kbPickFocusComment = role === "skipreason"; opt.click(); }
            return;
          }
          if (k === "Escape") {
            e.preventDefault(); e.stopPropagation();
            const tr = wrap.querySelector(".custom-select-trigger");
            wrap.classList.remove("open"); wrap.querySelector(".custom-select-menu").hidden = true;
            if (tr) tr.focus();
            return;
          }
          if (role === "skipreason" && !search.value && /^[1-5]$/.test(k) && !e.ctrlKey && !e.metaKey && !e.altKey) {
            const opt = wrap.querySelector('.custom-select-option[data-rank="' + k + '"]');
            if (opt) { e.preventDefault(); kbPickFocusComment = true; opt.click(); }
          }
          return;
        }
        const trg = e.target.closest ? e.target.closest(".custom-select-trigger") : null;
        if (trg) {
          const wrap = trg.closest(".custom-select");
          if (wrap.classList.contains("open")) return;
          if (e.key === "Enter" || e.key === " " || e.key === "ArrowDown") { e.preventDefault(); trg.click(); return; }
          if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
            e.preventDefault(); trg.click();
            const sr = wrap.querySelector(".custom-select-search");
            if (sr) { sr.focus(); sr.value = e.key; sr.dispatchEvent(new Event("input", { bubbles: true })); }
          }
          return;
        }
        if (e.target.getAttribute && e.target.getAttribute("data-role") === "comment") {
          const card = e.target.closest(".task-card"); if (!card) return;
          const t = state.queue.find(function (x) { return x.id === card.getAttribute("data-id"); });
          if (!t) return;
          const sg = card.querySelector('[data-role="cm-suggest"]');
          if (e.key === "Tab" && !e.shiftKey && sg && sg.dataset.sg && e.target.selectionStart === e.target.value.length) {
            e.preventDefault();
            e.target.value = sg.dataset.sg.slice(0, MAX_COMMENT);
            e.target.dispatchEvent(new Event("input", { bubbles: true }));
            return;
          }
          if (e.key === "Escape" && sg && sg.dataset.sg) { sg.dataset.sg = ""; sg.innerHTML = ""; e.stopPropagation(); return; }
          if (e.altKey && e.shiftKey && /^Digit[1-5]$/.test(e.code)) {
            e.stopPropagation();
            const c = Usage.chipsFor(t, 5)[+e.code.slice(5) - 1];
            if (c) {
              e.preventDefault();
              applyCommentText(t, c.x);
              persistDrafts(); renderQueue();
              const ta = document.querySelector('.task-card[data-id="' + CSS.escape(t.id) + '"] [data-role="comment"]');
              if (ta) { ta.focus(); try { ta.setSelectionRange(ta.value.length, ta.value.length); } catch (er) { } }
            }
          }
        }
      });

      safeBind(el["queue"], "input", function (e) {
        const card = e.target.closest(".task-card");
        if (!card) return;
        const id = card.getAttribute("data-id");
        const t = state.queue.find(function (x) {
          return x.id === id;
        });
        if (!t) return;
        const role = e.target.getAttribute("data-role");
        if (role === "objects") {
          const cleaned = e.target.value.replace(/[^\d]/g, "").slice(0, 6);
          if (cleaned !== e.target.value) {
            const pos = e.target.selectionStart;
            e.target.value = cleaned;
            try {
              e.target.setSelectionRange(pos - 1, pos - 1);
            } catch (err) { }
          }
          t.objects = cleaned;
          delete t.errors.objects;
          updateCardDerived(id);
          persistDrafts();
          return;
        }
        if (role === "comment") {
          t.comment = e.target.value.slice(0, MAX_COMMENT);
          const counter = card.querySelector('[data-role="comment-count"]');
          if (counter) counter.textContent = String(t.comment.length);
          const sg = card.querySelector('[data-role="cm-suggest"]');
          if (sg) {
            const ss = Usage.suggest(t.comment, t);
            sg.dataset.sg = ss;
            sg.innerHTML = ss ? "<kbd>Tab</kbd> " + esc(shortTxt(ss, 70)) : "";
          }
          delete t.errors.comment;
          updateCardDerived(id);
          persistDrafts();
          return;
        }
        if (e.target.classList.contains("custom-select-search")) {
          filterSelect(e.target.closest(".custom-select"), e.target.value);
          return;
        }
        if (role === "url-edit") {
          t.urlDraft = e.target.value;
          return;
        }
        if (role === "start-edit") {
          t.startDraft = e.target.value;
          return;
        }
        if (role === "end-edit") {
          t.endDraft = e.target.value;
          return;
        }
      });

      safeBind(el["queue"], "keydown", function (e) {
        if (e.key !== "Enter") return;
        const input = e.target.closest('[data-role="url-edit"]');
        if (!input) return;
        e.preventDefault();
        const card = input.closest(".task-card");
        const saveBtn = card.querySelector('[data-action="url-save"]');
        if (saveBtn) saveBtn.click();
      });

      let dragId = null;
      safeBind(el["queue"], "mousedown", function (e) {
        const handle = e.target.closest('[data-action="drag"]');
        if (!handle) return;
        const card = handle.closest(".task-card");
        if (card) card.setAttribute("draggable", "true");
      });
      document.addEventListener("mouseup", function () {
        document
          .querySelectorAll('.task-card[draggable="true"]')
          .forEach(function (c) {
            c.setAttribute("draggable", "false");
          });
      });
      safeBind(el["queue"], "dragstart", function (e) {
        const card = e.target.closest(".task-card");
        if (!card || card.getAttribute("draggable") !== "true") {
          e.preventDefault();
          return;
        }
        dragId = card.getAttribute("data-id");
        card.classList.add("dragging");
        try {
          e.dataTransfer.effectAllowed = "move";
          e.dataTransfer.setData("text/plain", dragId);
        } catch (err) { }
      });
      safeBind(el["queue"], "dragover", function (e) {
        if (!dragId) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = "move";
      });
      safeBind(el["queue"], "drop", function (e) {
        if (!dragId) return;
        e.preventDefault();
        const card = e.target.closest(".task-card");
        if (!card) return;
        const overId = card.getAttribute("data-id");
        if (overId === dragId) return;
        const from = state.queue.findIndex(function (t) {
          return t.id === dragId;
        });
        const to = state.queue.findIndex(function (t) {
          return t.id === overId;
        });
        if (from === -1 || to === -1) return;
        const moved = state.queue.splice(from, 1)[0];
        state.queue.splice(to, 0, moved);
        recalcTimes();
        persistDrafts();
        renderQueue();
      });
      safeBind(el["queue"], "dragend", function () {
        dragId = null;
        document
          .querySelectorAll(".task-card.dragging")
          .forEach(function (c) {
            c.classList.remove("dragging");
            c.setAttribute("draggable", "false");
          });
      });

      safeBind(el["dash-content"], "click", function (e) {
        const btn = e.target.closest("[data-action]");
        if (!btn) return;
        const action = btn.getAttribute("data-action");
        const entryId = btn.getAttribute("data-entry");
        if (action === "edit") openEditModal(entryId);
        else if (action === "copy-fill") copyEntryForFill(entryId);
        else if (action === "open-link") { const en = state.logEntries.find(function (x) { return x.entryId === entryId; }); if (en && /^https?:\/\//i.test(en.taskLink || "")) window.open(en.taskLink, "_blank", "noopener"); }
        else if (action === "void") voidEntry(entryId);
        else if (action === "edit-comment") startInlineComment(btn, entryId);
        else if (action === "edit-reason") openReasonPopover(btn, entryId);
        else if (action === "search-all") { state.dashSearchMode = "all"; setDashRange("all"); renderDashboard(); }
      });
      safeBind(document.getElementById("dash-pager"), "click", function (e) {
        const b = e.target.closest("[data-page]");
        if (!b || b.disabled) return;
        state.dashPage = parseInt(b.getAttribute("data-page"), 10) || 0;
        renderDashboard();
        if (el["dash-chips"]) el["dash-chips"].scrollIntoView({ block: "start", behavior: "smooth" });
      });
      safeBind(document.getElementById("dash-pager"), "change", function (e) {
        if (e.target.id !== "dash-page-size") return;
        state.dashPageSize = parseInt(e.target.value, 10) || 25;
        Store.set(STORAGE_KEYS.dashPageSize, String(state.dashPageSize));
        state.dashPage = 0;
        renderDashboard();
      });
      safeBind(el["dash-chips"], "click", function (e) {
        if (e.target.closest("[data-reason-clear]")) { state.dashReason = null; renderDashboard(); return; }
        if (e.target.closest("[data-clear-all]")) {
          state.dashReason = null; state.dashFilter = "all"; state.dashSearch = "";
          Store.set(STORAGE_KEYS.dashFilter, "all"); renderDashboard(); return;
        }
        const chip = e.target.closest("[data-chip]");
        if (!chip) return;
        state.dashFilter = chip.getAttribute("data-chip");
        Store.set(STORAGE_KEYS.dashFilter, state.dashFilter);
        renderDashboard();
      });
      safeBind(el["dash-prev"], "click", function () {
        changeDashDate(-1);
      });
      safeBind(el["dash-next"], "click", function () {
        changeDashDate(1);
      });

      let calendarDate = new Date();
      window.changeCalMonth = function (delta, e) {
        if (e) e.stopPropagation();
        calendarDate.setMonth(calendarDate.getMonth() + delta);
        renderCalendar();
      };
      window.selectCalDate = function (dStr, e) {
        if (e) e.stopPropagation();
        state.dashDate = dStr;
        if (state.dashRange !== "day") setDashRange("day");
        document.getElementById("custom-calendar-popover").hidden = true;
        renderDashboard();
      };
      function renderCalendar() {
        const pop = document.getElementById("custom-calendar-popover");
        if (!pop) return;
        const year = calendarDate.getFullYear();
        const month = calendarDate.getMonth();
        const monthNames = [
          "January",
          "February",
          "March",
          "April",
          "May",
          "June",
          "July",
          "August",
          "September",
          "October",
          "November",
          "December",
        ];
        const firstDay = new Date(year, month, 1).getDay();
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        const todayStr = tzDateKey(Date.now());
        const selectedStr = state.dashDate;

        let html =
          '<div class="cal-header">' +
          '<button class="icon-btn" type="button" onclick="changeCalMonth(-1, event)"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m15 18-6-6 6-6"/></svg></button>' +
          '<span style="font-weight:600;font-size:13px">' +
          monthNames[month] +
          " " +
          year +
          "</span>" +
          '<button class="icon-btn" type="button" onclick="changeCalMonth(1, event)"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m9 18 6-6-6-6"/></svg></button>' +
          '</div><div class="cal-grid">' +
          '<div class="cal-day-label">Su</div><div class="cal-day-label">Mo</div><div class="cal-day-label">Tu</div><div class="cal-day-label">We</div><div class="cal-day-label">Th</div><div class="cal-day-label">Fr</div><div class="cal-day-label">Sa</div>';

        for (let i = 0; i < firstDay; i++)
          html += '<div class="cal-day empty"></div>';
        for (let d = 1; d <= daysInMonth; d++) {
          const dStr = tzDateKey(new Date(year, month, d, 12).getTime());
          let cls = "cal-day";
          if (dStr === selectedStr) cls += " active";
          if (dStr === todayStr) cls += " today";
          html +=
            '<div class="' +
            cls +
            '" onclick="selectCalDate(\'' +
            dStr +
            "', event)\">" +
            d +
            "</div>";
        }
        html +=
          '</div><div style="margin-top:12px; display:flex; justify-content:center;">' +
          '<button class="btn ghost tiny" type="button" onclick="selectCalDate(\'' +
          todayStr +
          "', event)\">Today</button></div>";
        pop.innerHTML = html;
      }

      safeBind(el["dash-date-trigger"], "click", function (e) {
        e.stopPropagation();
        if (el["dash-date-nav"].getAttribute("data-disabled") === "true")
          return;
        const pop = document.getElementById("custom-calendar-popover");
        if (!pop.hidden) {
          pop.hidden = true;
        } else {
          const baseDate = new Date(
            (state.dashDate || tzDateKey(Date.now())) + "T12:00:00Z",
          );
          calendarDate = new Date(
            baseDate.getFullYear(),
            baseDate.getMonth(),
            1,
          );
          pop.hidden = false;
          renderCalendar();
        }
      });

      const calPop = document.getElementById("custom-calendar-popover");
      if (calPop) {
        safeBind(calPop, "click", function (e) {
          e.stopPropagation(); // Prevents the document click from closing it
        });
      }

      document.addEventListener("click", function (e) {
        const pop = document.getElementById("custom-calendar-popover");
        if (
          pop &&
          !pop.hidden &&
          !e.target.closest("#custom-calendar-popover") &&
          !e.target.closest("#dash-date-trigger")
        ) {
          pop.hidden = true;
        }
      });
      safeBind(el["dash-export"], "click", exportLogCsv);
      safeBind(el["dash-copy-sheet"], "click", copyLogForSheet);

      let searchTimer = null;
      safeBind(el["dash-search-input"], "input", function (e) {
        state.dashSearch = e.target.value;
        if (searchTimer) clearTimeout(searchTimer);
        searchTimer = setTimeout(function () {
          renderDashboard();
        }, 120);
      });
      safeBind(el["dash-search-input"], "keydown", function (e) {
        if (e.key === "Escape") {
          e.preventDefault();
          el["dash-search-input"].value = "";
          state.dashSearch = "";
          renderDashboard();
        }
      });
      safeBind(el["dash-search-clear"], "click", function () {
        el["dash-search-input"].value = "";
        state.dashSearch = "";
        renderDashboard();
        try {
          el["dash-search-input"].focus();
        } catch (err) { }
      });

      document.querySelectorAll("[data-chart-style]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          state.chartStyle = btn.getAttribute("data-chart-style");
          document
            .querySelectorAll("[data-chart-style]")
            .forEach((b) =>
              b.setAttribute("aria-pressed", String(b === btn)),
            );
          renderDashboard();
        });
      });

      document.querySelectorAll("[data-range]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          const r = btn.getAttribute("data-range");
          setDashRange(r, true);
          renderDashboard();
        });
      });

      document.addEventListener("keydown", handleKeydown);
      document.addEventListener("click", function (e) {
        if (e.target.closest(".custom-select, [data-action='reason-more']")) return;
        document.querySelectorAll(".custom-select.open").forEach((el) => {
          el.classList.remove("open");
          el.querySelector(".custom-select-menu").hidden = true;
        });
        closeAllMenus();
      });

      if (!isReducedMotion) {
        document.addEventListener("click", function (e) {
          const btn = e.target.closest(".btn, .chip, .step-btn, .seg-btn");
          if (!btn || btn.disabled) return;
          if (btn.classList.contains("ripple-active")) return;
          btn.classList.add("ripple-active");
          const ripple = document.createElement("span");
          ripple.className = "ripple";
          const rect = btn.getBoundingClientRect();
          ripple.style.left = e.clientX - rect.left - 100 + "px";
          ripple.style.top = e.clientY - rect.top - 100 + "px";
          btn.appendChild(ripple);
          setTimeout(function () {
            if (ripple.parentNode) ripple.parentNode.removeChild(ripple);
            btn.classList.remove("ripple-active");
          }, 620);
        });
      }

      // Aura Scanner handoff (v3.70)
      const SCAN_AUTO_KEY = "sc3tf.scanAuto";
      const SCAN_SEEN_KEY = "sc3tf.scanSeen";
      const SCAN_WORDS = { vertical: /vertical/i, horizontal: /horizontal/i, roll: /roll/i };
      let lastScanText = "";
      function readScan(text) {
        if (!text || text.charAt(0) !== "{" || text.indexOf("__aurascan") === -1 || text.length > 20000) return null;
        try {
          const d = JSON.parse(text);
          if (!d || d.__aurascan !== 1 || !Array.isArray(d.tasks)) return null;
          const arr = d.tasks.slice(-5);
          arr.sentAt = d.sentAt;
          return arr;
        } catch (e) { return null; }
      }
      // Scanner 3.1+ sends the decision made on Gulp. Older Scanners send no status.
      function scanDecided(s) { return s.status === "Skipped" || s.status === "Submitted"; }
      function applyScanDecision(t, s) {
        t.status = s.status;
        const skip = s.status === "Skipped";
        t.skipReason = skip && SKIP_REASONS.indexOf(s.reason) !== -1 ? s.reason : "";
        t.comment = skip ? String(s.comment || "").slice(0, 500) : "";
        t.commentOpen = !!t.comment;
        if (t.errors) { delete t.errors.skipReason; delete t.errors.comment; }
      }
      function applyScan(tasks, manual) {
        const age = Date.now() - Number(tasks.sentAt);
        if (!(age < 600000)) {
          tasks.stale = true;
          if (manual || age < 3600000) toast((age > 0 && isFinite(age) ? "Scanner data is " + (age < 3600000 ? Math.round(age / 60000) + " min" : Math.round(age / 3600000) + " h") + " old. " : "Scanner data is old. ") + "Press Send to Aura again.", "info", 5000);
          return false;
        }
        const auto = Store.get(SCAN_AUTO_KEY, true) !== false;
        const added = [];
        let fallback = null;
        let touched = false;
        tasks.forEach(function (s) {
          if (!s || typeof s.link !== "string") return;
          const p = parseTaskUrl(s.link);
          if (!p.ok || p.taskId !== String(s.taskId)) return;
          touched = true;
          const exist = state.queue.find(function (q) { return q.taskId === p.taskId; });
          if (exist) {
            if (auto && scanDecided(s)) {
              applyScanDecision(exist, s);
              persistDrafts();
              renderQueue();
              toast("Task " + p.taskId + " updated from Scanner.", "success");
              return;
            }
            const card = document.querySelector('.task-card[data-id="' + CSS.escape(exist.id) + '"]');
            if (card) {
              card.scrollIntoView({ block: "center", behavior: "smooth" });
              card.classList.add("scan-flash");
              window.setTimeout(function () { card.classList.remove("scan-flash"); }, 1800);
            }
            toast("Task " + p.taskId + " is already in the queue.", "warn");
            return;
          }
          if (!auto) { fallback = p; return; }
          const dup = loggedTodayHasTaskId(p.taskId);
          const unsure = !!s.unsure || s.verdict === "unknown";
          const t = createTaskFromPreview(p);
          let note = "";
          if (scanDecided(s)) {
            applyScanDecision(t, s);
            note = t.status === "Skipped" ? (t.skipReason || "pick a skip reason") : "marked OK";
          } else if (s.verdict === "fail" && !unsure) {
            const fails = (Array.isArray(s.fails) ? s.fails : []).filter(function (f) { return f && SCAN_WORDS.hasOwnProperty(f.category); });
            const first = ["vertical", "horizontal", "roll"].filter(function (c) { return fails.some(function (f) { return f.category === c; }); })[0];
            if (first) {
              t.status = "Skipped";
              t.skipReason = SKIP_REASONS.find(function (r) { return /lidar/i.test(r) && SCAN_WORDS[first].test(r); }) || "";
              t.comment = String(s.comment || "").slice(0, 500);
              t.commentOpen = !!t.comment;
              note = fails.map(function (f) { return f.category + " " + (Number(f.cm) || 0).toFixed(1) + " cm"; }).join(" · ");
            }
          }
          if (!note) note = unsure ? "frame count unsure, check it" : s.verdict === "warn" ? "check: minor shift" : "no failed shift";
          t.scanNote = (dup ? "Already logged today · " : "") + "From Scanner · " + note;
          t.scanWarn = dup || unsure;
          t.scanDup = dup;
          state.queue.unshift(t);
          added.push(t);
        });
        if (added.length) {
          recalcTimes();
          persistDrafts();
          renderQueue();
          renderSessionNote();
          flashCard(added[added.length - 1].id);
          const t0 = added[0];
          const warn = added.some(function (t) { return t.scanWarn; });
          toast("Task " + t0.taskId + " added" + (t0.status === "Skipped" ? " as Skipped" : "") + (t0.scanDup ? " (already logged today)" : "") + ".", warn ? "warn" : "success", 8000, function () {
            state.queue = state.queue.filter(function (t) { return added.indexOf(t) === -1; });
            added.forEach(function (t) { state.selected.delete(t.id); });
            recalcTimes();
            persistDrafts();
            renderQueue();
            renderSessionNote();
          });
        }
        const input = document.getElementById("url-input");
        if (fallback && input && !input.value.trim()) {
          input.value = fallback.url;
          state.urlInput = fallback.url;
          input.dispatchEvent(new Event("input", { bubbles: true }));
          toast("Task " + fallback.taskId + " is in the link box. Check it, then add.", "info", 3500);
        }
        return touched;
      }
      async function checkScanClipboard() {
        if (location.protocol === "file:" || document.hidden || !state.user) return;
        try {
          if (!navigator.clipboard || !navigator.clipboard.readText) return;
          const text = (await navigator.clipboard.readText()).trim();
          if (text === lastScanText || !state.user) return;
          const tasks = readScan(text);
          if (!tasks) return;
          lastScanText = text;
          applyScan(tasks);
        } catch (e) { /* clipboard blocked or page not focused */ }
      }
      function scheduleScanCheck() { window.setTimeout(checkScanClipboard, 150); }
      window.addEventListener("focus", scheduleScanCheck);
      document.addEventListener("visibilitychange", scheduleScanCheck);
      window.setTimeout(checkScanClipboard, 4000);
      window.addEventListener("paste", function (e) {
        const text = ((e.clipboardData && e.clipboardData.getData("text")) || "").trim();
        const tasks = readScan(text);
        if (!tasks || !state.user) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        if (!applyScan(tasks, true) && !tasks.stale) toast("Could not use that Scanner data.", "info");
      }, true);
      const scanInput = document.getElementById("url-input");
      if (scanInput) scanInput.addEventListener("aurascan", function (e) {
        const tasks = readScan(e.detail);
        if (!tasks || !state.user) toast("Could not read that Scanner data.", "warn");
        else if (!applyScan(tasks, true) && !tasks.stale) toast("Could not use that Scanner data.", "info");
      });
      const scanBox = document.getElementById("cfg-scan-auto");
      if (scanBox) {
        scanBox.checked = Store.get(SCAN_AUTO_KEY, true) !== false;
        scanBox.addEventListener("change", function () { Store.set(SCAN_AUTO_KEY, scanBox.checked); });
      }

      // Smart Clipboard Auto-Detect on Tab Focus
      let lastClipboardText = "";
      window.addEventListener("focus", async () => {
        // 1. If running locally (file://), disable auto-detect to prevent Chrome spam
        if (location.protocol === "file:") return;

        const input = document.getElementById("url-input");
        // Only run if the input is empty and we aren't currently focused on it
        if (
          !input ||
          input.value.trim() !== "" ||
          document.activeElement === input
        )
          return;

        try {
          if (!navigator.clipboard || !navigator.clipboard.readText) return;
          const text = (await navigator.clipboard.readText()).trim();

          // If it's the same text we already tried, don't spam
          if (text === lastClipboardText || !text) return;
          lastClipboardText = text;

          const p = parseTaskUrl(text);
          if (
            p.ok &&
            !queueHasTaskId(p.taskId) &&
            !loggedTodayHasTaskId(p.taskId)
          ) {
            input.value = text;
            state.urlInput = text;
            // Trigger the input event to generate the preview card
            input.dispatchEvent(new Event("input", { bubbles: true }));
            toast(
              "Clipboard detected: Task " + p.taskId + " ready.",
              "info",
              2500,
            );
          }
        } catch (err) {
          // Silently fail if browser blocks clipboard read (e.g., not focused, permissions)
        }
      });

      // Magnetic Primary Buttons
      document.addEventListener("pointermove", function (e) {
        const btn = e.target.closest(".btn.primary");

        // Reset any buttons that are no longer being hovered
        document.querySelectorAll(".btn.primary").forEach(function (b) {
          if (b !== btn && b.style.transform) {
            b.style.transform = "";
            b.style.transition =
              "transform 0.5s cubic-bezier(0.34, 1.56, 0.64, 1)"; // Spring bounce back
          }
        });

        if (!btn) return;

        const rect = btn.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const dx = e.clientX - cx;
        const dy = e.clientY - cy;

        // Calculate distance from center
        const dist = Math.sqrt(dx * dx + dy * dy);

        // Trigger radius of 80px
        if (dist < 80) {
          // Pull strength (max 6px movement)
          const tx = Math.max(-6, Math.min(6, dx * 0.3));
          const ty = Math.max(-6, Math.min(6, dy * 0.3));

          // Slight rotation and scale for extra juice
          const rot = Math.max(-2, Math.min(2, dx * 0.05));

          btn.style.transform = `translate(${tx}px, ${ty}px) rotate(${rot}deg) scale(1.02)`;
          btn.style.transition = "transform 0.1s ease-out"; // Fast tracking
        } else {
          if (btn.style.transform) {
            btn.style.transform = "";
            btn.style.transition =
              "transform 0.5s cubic-bezier(0.34, 1.56, 0.64, 1)";
          }
        }
      });

      // Reset magnetic buttons when mouse leaves the window entirely
      document.addEventListener("mouseleave", function () {
        document.querySelectorAll(".btn.primary").forEach(function (b) {
          if (b.style.transform) {
            b.style.transform = "";
            b.style.transition =
              "transform 0.5s cubic-bezier(0.34, 1.56, 0.64, 1)";
          }
        });
      });

      // Warn user if they try to close the tab or browser with unsaved changes
      window.addEventListener("beforeunload", function (e) {
        if (hasUnsavedChanges || state.queue.length > 0) {
          e.preventDefault();
          e.returnValue = "You have unsaved tasks. Please save to Google Drive before leaving.";
          return e.returnValue;
        }
      });

      console.log("[SC3] All bindings attached. Built by rksaa.");
    }

    // 3D Airlock Tilt Physics
    const authOverlay = document.getElementById("login-overlay");
    const authCard = document.getElementById("login-card");
    if (authOverlay && authCard) {
      authOverlay.addEventListener("mousemove", (e) => {
        if (!authOverlay.classList.contains("open")) return;
        const rect = authCard.getBoundingClientRect();
        const x = e.clientX - rect.left - rect.width / 2;
        const y = e.clientY - rect.top - rect.height / 2;
        authCard.style.transform = `translateY(0) scale(1) rotateX(${(y / rect.height) * -8}deg) rotateY(${(x / rect.width) * 8}deg)`;
      });
      authOverlay.addEventListener("mouseleave", () => {
        authCard.style.transform = `translateY(0) scale(1) rotateX(0) rotateY(0)`;
      });
    }

    function renderAll() {
      renderPreview();
      renderQueue();
      renderSessionNote();
    }

    // ===== First-run tour (v3.44): spotlight steps, shown once, replayable from Settings =====
    const AuraTour = (function () {
      const KEY = "sc3tf.tourDone";
      const STEPS = [
        { sel: "#tab-capture", title: "Capture", text: "This is where you work. Paste a task, fill the details and log it." },
        { sel: "#tab-dashboard", title: "Dashboard", text: "Your day at a glance: charts, your log history, and a History button to undo a mistake." },
        { sel: "#tab-guide", title: "Team Feed", text: "Share updates, photos and tips with the team. Comments reach you here." },
        { sel: "#bell-btn", title: "Notifications", text: "Replies, thanks and team announcements show up in the bell." },
        { sel: "#profile-pill", title: "Your profile", text: "Your Aura, light or dark mode, feedback and Help live here. Earn Aura by finishing tasks." },
        { sel: "#help-btn", title: "Need help?", text: "Press ? any time for help, or replay this tour from Settings." },
      ];
      let ov = null, idx = 0, steps = [], onKey = null;
      function visible(el) { if (!el) return false; const r = el.getBoundingClientRect(); return r.width > 4 && r.height > 4 && getComputedStyle(el).visibility !== "hidden"; }
      function close(done) {
        if (onKey) document.removeEventListener("keydown", onKey, true);
        window.removeEventListener("resize", place);
        if (ov) { ov.remove(); ov = null; }
        if (done) { try { Store.set(KEY, true); } catch (_) {} }
      }
      function place() {
        if (!ov) return;
        const s = steps[idx], el = document.querySelector(s.sel);
        if (!visible(el)) return;
        const r = el.getBoundingClientRect(), pad = 6;
        const ring = ov.querySelector(".tour-ring"), card = ov.querySelector(".tour-card");
        ring.style.cssText = "left:" + (r.left - pad) + "px;top:" + (r.top - pad) + "px;width:" + (r.width + pad * 2) + "px;height:" + (r.height + pad * 2) + "px";
        const cw = card.offsetWidth, ch = card.offsetHeight;
        let left = Math.min(Math.max(12, r.left + r.width / 2 - cw / 2), window.innerWidth - cw - 12);
        let top = r.bottom + pad + 14;
        if (top + ch > window.innerHeight - 12) top = Math.max(12, r.top - ch - pad - 14);
        card.style.left = left + "px";
        card.style.top = top + "px";
      }
      function render() {
        const s = steps[idx], last = idx === steps.length - 1;
        const el = document.querySelector(s.sel);
        if (el && el.scrollIntoView) el.scrollIntoView({ block: "nearest", inline: "nearest" });
        ov.querySelector(".tour-card").innerHTML =
          '<div class="tour-step">Step ' + (idx + 1) + " of " + steps.length + '</div><h4>' + esc(s.title) + "</h4><p>" + esc(s.text) + "</p>" +
          '<div class="tour-dots">' + steps.map(function (_, i) { return '<i class="' + (i === idx ? "on" : "") + '"></i>'; }).join("") + "</div>" +
          '<div class="tour-actions"><button type="button" class="btn ghost tiny" data-tour="skip">' + (last ? "Close" : "Skip tour") + "</button><span>" +
          (idx > 0 ? '<button type="button" class="btn ghost tiny" data-tour="back">Back</button> ' : "") +
          '<button type="button" class="btn primary tiny" data-tour="next">' + (last ? "Done" : "Next") + "</button></span></div>";
        requestAnimationFrame(place);
      }
      function start(force) {
        if (ov) return;
        steps = STEPS.filter(function (s) { return visible(document.querySelector(s.sel)); });
        if (steps.length < 3) { if (force) toast("Sign in first, then start the tour.", "info", 3000); return; }
        idx = 0;
        ov = document.createElement("div");
        ov.className = "tour-ov";
        ov.setAttribute("role", "dialog");
        ov.setAttribute("aria-label", "Quick tour");
        ov.innerHTML = '<div class="tour-ring"></div><div class="tour-card"></div>';
        document.body.appendChild(ov);
        ov.addEventListener("click", function (e) {
          const b = e.target.closest("[data-tour]");
          if (!b) return;
          const a = b.getAttribute("data-tour");
          if (a === "skip") close(true);
          else if (a === "back") { idx = Math.max(0, idx - 1); render(); }
          else if (idx >= steps.length - 1) close(true);
          else { idx++; render(); }
        });
        onKey = function (e) {
          if (e.key === "Escape") { e.preventDefault(); close(true); }
          else if (e.key === "ArrowRight" || e.key === "Enter") { e.preventDefault(); if (idx >= steps.length - 1) close(true); else { idx++; render(); } }
          else if (e.key === "ArrowLeft") { e.preventDefault(); idx = Math.max(0, idx - 1); render(); }
        };
        document.addEventListener("keydown", onKey, true);
        window.addEventListener("resize", place);
        render();
      }
      function maybeAuto() { if (!window.AuraGuide || !window.AuraGuide.done()) return; if (!Store.get(KEY, false)) setTimeout(function () { if (!document.querySelector("#restore-overlay:not([hidden])")) start(false); }, 1800); }
      document.addEventListener("click", function (e) { if (e.target.closest && e.target.closest("#replay-tour")) { const s = document.getElementById("settings-modal"); try { closeSettings(); } catch (_) {} setTimeout(function () { start(true); }, 350); } });
      return { start: start, maybeAuto: maybeAuto };
    })();

    // ===== Feedback (v3.49): users send, the owner reads it in the Admin > Feedback tab =====
    const Feedback = (function () {
      const KINDS = [["idea", "Idea"], ["bug", "Something broke"], ["praise", "Love it"], ["other", "Other"]];
      const KL = { idea: "Idea", bug: "Bug", praise: "Praise", other: "Other" };
      let lastSend = 0, filter = "all", items = [], started = false;
      const me = function () { return state.user && state.user.email ? state.user.email.toLowerCase() : ""; };
      const isOwner = function () { return !!me() && ADMIN_EMAILS.map(function (e) { return e.toLowerCase(); }).indexOf(me()) >= 0; };
      function ver() { const m = document.body.textContent.match(/AURA v(\d+\.\d+)/); return m ? m[1] : ""; }
      function ago(ms) { const m = Math.round((Date.now() - ms) / 60000); return m < 1 ? "just now" : m < 60 ? m + " min ago" : m < 1440 ? Math.floor(m / 60) + " h ago" : Math.floor(m / 1440) + " d ago"; }
      function open() {
        if (!state.user) { toast("Sign in to send feedback.", "info", 3000); return; }
        const root = el["modal-root"]; if (!root) return;
        let kind = "idea";
        root.hidden = false;
        root.innerHTML = '<div class="modal-overlay" data-overlay><div class="modal fb-modal" role="dialog" aria-modal="true" aria-labelledby="fb-title">' +
          '<h2 class="modal-title" id="fb-title">Send feedback</h2><p class="fb-sub">Tell me what to improve, what broke, or what you love. I read every message.</p>' +
          '<div class="fb-kinds">' + KINDS.map(function (k, i) { return '<button type="button" class="fb-kind' + (i === 0 ? " on" : "") + '" data-k="' + k[0] + '">' + k[1] + "</button>"; }).join("") + "</div>" +
          '<textarea id="fb-text" class="fb-text" maxlength="600" rows="5" placeholder="Write here…"></textarea><div class="fb-count"><span id="fb-n">0</span>/600</div>' +
          '<div class="modal-actions"><button class="btn ghost" type="button" data-close>Cancel</button><button class="btn primary" type="button" id="fb-send" disabled>Send</button></div></div></div>';
        function close() { document.removeEventListener("keydown", onKey); root.hidden = true; root.innerHTML = ""; }
        function onKey(e) { if (e.key === "Escape") close(); }
        document.addEventListener("keydown", onKey);
        const ta = root.querySelector("#fb-text"), send = root.querySelector("#fb-send");
        setTimeout(function () { ta.focus(); }, 60);
        ta.addEventListener("input", function () { root.querySelector("#fb-n").textContent = ta.value.length; send.disabled = ta.value.trim().length < 5; });
        root.querySelector("[data-overlay]").addEventListener("click", function (e) {
          if (e.target.hasAttribute("data-overlay")) return close();
          const k = e.target.closest("[data-k]");
          if (k) { kind = k.getAttribute("data-k"); root.querySelectorAll(".fb-kind").forEach(function (b) { b.classList.toggle("on", b === k); }); }
        });
        root.querySelector("[data-close]").addEventListener("click", close);
        send.addEventListener("click", function () {
          const text = ta.value.trim();
          if (text.length < 5) return;
          if (Date.now() - lastSend < 15000) { toast("Please wait a few seconds before sending another.", "info", 3000); return; }
          send.disabled = true; send.textContent = "Sending…";
          db.collection("feedback").add({ email: me(), name: state.user.name || me(), kind: kind, text: text, version: ver(), tab: state.tab || "", status: "new", createdAt: firebase.firestore.FieldValue.serverTimestamp() })
            .then(function () { lastSend = Date.now(); close(); toast("Thank you! Your feedback was sent.", "success", 3500); })
            .catch(function (err) { console.warn("feedback", err); send.disabled = false; send.textContent = "Send"; toast("Couldn't send right now. Please try again in a moment.", "error", 4000); });
        });
      }
      function render() {
        const box = document.getElementById("fb-list"); if (!box) return;
        const list = items.filter(function (x) { return filter === "all" || (x.status || "new") === filter; });
        const nNew = items.filter(function (x) { return (x.status || "new") === "new"; }).length;
        const bd = document.getElementById("fb-badge"); if (bd) { bd.textContent = nNew; bd.hidden = !nNew; }
        box.innerHTML = list.length ? list.map(function (x) {
          const done = (x.status || "new") === "done", t = x.createdAt && x.createdAt.toMillis ? x.createdAt.toMillis() : Date.now();
          return '<article class="fb-item' + (done ? " done" : "") + '" data-id="' + esc(x.id) + '"><div class="fb-top"><span class="fb-chip k-' + esc(x.kind || "other") + '">' + esc(KL[x.kind] || "Other") + '</span>' +
            (done ? '<span class="fb-chip ok">Done</span>' : '<span class="fb-chip new">New</span>') + '<span class="fb-time">' + ago(t) + '</span></div>' +
            '<p class="fb-body">' + esc(x.text || "") + '</p><div class="fb-meta">' + esc(x.name || x.email || "") + " · " + esc(x.email || "") + (x.version ? " · v" + esc(x.version) : "") + '</div>' +
            '<div class="fb-act"><button type="button" class="btn ghost tiny" data-fa="' + (done ? "reopen" : "done") + '">' + (done ? "Reopen" : "Mark done") + '</button><button type="button" class="btn ghost tiny danger" data-fa="del">Delete</button></div></article>';
        }).join("") : '<p class="nh-muted">Nothing here yet.</p>';
      }
      function listen() {
        if (started || !isOwner() || typeof db === "undefined") return;
        started = true;
        db.collection("feedback").orderBy("createdAt", "desc").limit(100).onSnapshot(function (snap) {
          items = []; snap.forEach(function (d) { items.push(Object.assign({ id: d.id }, d.data())); }); render();
        }, function (e) { started = false; console.warn("feedback listen", e); });
      }
      document.addEventListener("click", function (e) {
        if (e.target.closest("#feedback-btn")) return open();
        const f = e.target.closest("[data-fb]");
        if (f) { filter = f.getAttribute("data-fb"); document.querySelectorAll("#fb-filters button").forEach(function (b) { b.classList.toggle("active", b === f); }); return render(); }
        const a = e.target.closest("[data-fa]");
        if (a && isOwner()) {
          const id = a.closest(".fb-item").getAttribute("data-id"), act = a.getAttribute("data-fa"), ref = db.collection("feedback").doc(id);
          if (act === "del") { if (window.confirm("Delete this feedback?")) ref.delete().catch(console.warn); }
          else ref.update({ status: act === "done" ? "done" : "new" }).catch(console.warn);
        }
      });
      setInterval(listen, 3000);
      return { open: open };
    })();

    function maybeWelcome() {
      AuraTour.maybeAuto();
      if (Store.get(STORAGE_KEYS.welcomed, false)) return;
      Store.set(STORAGE_KEYS.welcomed, true);
      if (!Store.get("sc3tf.tourDone", false)) return;
      window.setTimeout(function () {
        toast(
          "Welcome! Open Settings to add your email, explore palettes. Ctrl+K for the command palette.",
          "info",
          7500,
        );
      }, 900);
    }

    function setupBookmarklet() {
      const copyBtn = document.getElementById("cfg-bm-copy");
      if (copyBtn && typeof SC3_FILL_BOOKMARKLET !== "undefined") {
        copyBtn.addEventListener("click", async function () {
          const ok = await copyText(SC3_FILL_BOOKMARKLET);
          toast(
            ok
              ? "SC3 Fill code copied. Paste it into a new bookmark."
              : "Copy failed.",
            ok ? "success" : "error",
            4000,
          );
        });
      }

      const scanCopy = document.getElementById("cfg-scan-copy");
      if (scanCopy && typeof SC3_SCAN_BOOKMARKLET !== "undefined") {
        scanCopy.addEventListener("click", async function () {
          const ok = await copyText(SC3_SCAN_BOOKMARKLET);
          toast(
            ok
              ? "SC3 Scan code copied. Paste it into a new bookmark."
              : "Copy failed.",
            ok ? "success" : "error",
            4000,
          );
        });
      }

      const skipCopy = document.getElementById("cfg-autoskip-copy");
      if (skipCopy && typeof SC3_AUTO_SKIP_BOOKMARKLET !== "undefined") {
        skipCopy.addEventListener("click", async function () {
          const ok = await copyText(SC3_AUTO_SKIP_BOOKMARKLET);
          toast(
            ok
              ? "Auto-Skip code copied. Paste it into a new bookmark."
              : "Copy failed.",
            ok ? "success" : "error",
            4000,
          );
        });
      }

      const gulpFillCopy = document.getElementById("cfg-gulpfill-copy");
      if (gulpFillCopy && typeof SC3_GULP_FILL_BOOKMARKLET !== "undefined") {
        gulpFillCopy.addEventListener("click", async function () {
          const ok = await copyText(SC3_GULP_FILL_BOOKMARKLET);
          toast(
            ok
              ? "Gulp Fill code copied. Paste it into a new bookmark."
              : "Copy failed.",
            ok ? "success" : "error",
            4000,
          );
        });
      }
    }

    function backupReminder() {
      try {
        if (navigator.storage && navigator.storage.persist)
          navigator.storage.persist();
      } catch (e) { }
      if (!state.logEntries.length) return;
      if (
        Date.now() - Store.get("sc3tf.lastBackup", 0) <
        7 * 24 * 3600 * 1000
      )
        return;
      window.setTimeout(function () {
        toast(
          "Back up your log: Settings > Backup Everything (Copy).",
          "warn",
          8000,
        );
      }, 2800);
    }
    function registerSw() {
      if (
        "serviceWorker" in navigator &&
        /^https?:$/.test(location.protocol)
      ) {
        const had = !!navigator.serviceWorker.controller;
        navigator.serviceWorker.addEventListener("controllerchange", function () {
          if (!had || sessionStorage.getItem("aura.swr") === "1") return;
          const a = document.activeElement, busy = a && /^(INPUT|TEXTAREA)$/.test(a.tagName) && String(a.value || "").length > 0;
          if (busy) { toast("New version ready. Reload to update.", "info", 12000); return; }
          sessionStorage.setItem("aura.swr", "1"); location.reload();
        });
        navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).then(function (reg) {
          setTimeout(function () { sessionStorage.removeItem("aura.swr"); }, 8000);
          try { reg.update(); } catch (e) { }
          document.addEventListener("visibilitychange", function () { if (!document.hidden) { try { reg.update(); } catch (e) { } } });
          reg.addEventListener("updatefound", function () {
            const nw = reg.installing;
            if (!nw) return;
            nw.addEventListener("statechange", function () {
              if (nw.state === "installed" && navigator.serviceWorker.controller)
                toast("Updating to the new version...", "info", 3000);
            });
          });
        }).catch(function () { });
      }
    }
    async function init() {
      Catalog.load();
      ThemeManager.init();
      PaletteManager.init();
      DensityManager.init();
      PerfManager.init();
      PerfGuard.start();
      GlassManager.init();
      cacheDom();
      loadConfig();
      loadDrafts();
      await loadLog();
      loadTemplates();
      state.dashDate = tzDateKey(Date.now());
      state.dashView = Store.get(STORAGE_KEYS.dashView, "table");
      if (DASH_VIEWS.indexOf(state.dashView) === -1) state.dashView = "table";
      state.dashRange = Store.get(STORAGE_KEYS.dashRange, "day");
      if (["day", "week", "month", "all"].indexOf(state.dashRange) === -1) state.dashRange = "day";
      state.dashSearchMode = state.dashRange === "day" ? "today" : "all";
      state.dashPageSize = parseInt(Store.get(STORAGE_KEYS.dashPageSize, "25"), 10);
      if ([25, 50, 100].indexOf(state.dashPageSize) === -1) state.dashPageSize = 25;
      state.dashFilter = Store.get(STORAGE_KEYS.dashFilter, "all");
      if (
        ["all", "Submitted", "Skipped", "Voided"].indexOf(
          state.dashFilter,
        ) === -1
      )
        state.dashFilter = "all";

      if (!Store.available) setStorageIndicator("memory");
      else setStorageIndicator("local");
      el["cfg-email"].value = state.config.userEmail || "";
      el["cfg-tasktype"].value = state.config.taskType;
      el["cfg-maxobj"].value = String(state.config.maxObjects);
      el["cfg-interval"].value = String(state.config.intervalMinutes);
      el["storage-note"].innerHTML = Store.available
        ? "Drafts, settings, templates, and log live in this browser's <code>localStorage</code>. Nothing is sent anywhere."
        : "This browser blocked local storage. Data lives in memory only.";
      recalcTimes();
      persistDrafts();

      BackgroundEngine.init(el["amb-canvas"]);
      ParallaxEngine.init();
      const savedBg = Store.get(STORAGE_KEYS.background, "orbs");
      el["ambient"].setAttribute("data-bg", savedBg);
      document.querySelectorAll(".bg-tile").forEach(function (t) {
        t.setAttribute(
          "data-active",
          String(t.getAttribute("data-bg") === savedBg),
        );
      });
      BackgroundEngine.setStyle(savedBg);

      FolderSync.init();
      SessionTracker.start();
      registerPaletteCommands();
      syncViewSwitcher();
      bindEvents();
      renderAll();
      renderDashboard();
      updateDailyGoal();
      updateStreakUI();
      renderPrefillStatus();
      renderTemplatesUi();
      renderCatalogUI();
      updateEmailBanner();

      if (state.queue.length) toast(state.queue.length + " queued task" + (state.queue.length === 1 ? "" : "s") + " restored.", "info", 2400);
      maybeWelcome();
      setupBookmarklet(); backupReminder(); registerSw();
      DriveAutoSync.start();

      // Wire up Login Buttons
      const loginCloseBtn = document.getElementById("login-close");
      if (loginCloseBtn) {
        loginCloseBtn.addEventListener("click", () => {
          document.getElementById("login-overlay").classList.remove("open");
        });
      }
      const headerLoginBtn = document.getElementById("header-login-btn");
      if (headerLoginBtn) {
        headerLoginBtn.addEventListener("click", () => {
          document.getElementById("login-overlay").classList.add("open");
        });
      }

      // Session Persistence: Auto-restore on page reload
      const savedSession = Store.get("sc3tf.session.v1", null);
      if (savedSession && savedSession.email) {
        state.user = savedSession;
        const emailLower = savedSession.email.toLowerCase();
        const isAdmin = ADMIN_EMAILS.map(e => e.toLowerCase()).includes(emailLower);

      updateProfileUI(state.user);
      syncEmailToConfig();

        const adminTab = document.getElementById("tab-admin");
        if (adminTab) adminTab.hidden = !isAdmin;
        document.getElementById("login-overlay").classList.remove("open");
        if (headerLoginBtn) headerLoginBtn.style.display = "none"; // Hide login button if signed in
      }

      // Resume a sign-in that was interrupted by "erase and switch account" + reload
      try {
        const pendingCred = sessionStorage.getItem("sc3tf.pendingCred");
        if (pendingCred) {
          sessionStorage.removeItem("sc3tf.pendingCred");
          const ready = firebase.auth().authStateReady ? firebase.auth().authStateReady() : Promise.resolve();
          Promise.resolve(ready).then(function () {
            setTimeout(function () { handleCredentialResponse({ credential: pendingCred }); }, 300);
          });
        }
      } catch (e) { console.warn("Pending sign-in resume skipped", e); }

      // Native Firebase Auth state listener
      firebase.auth().onAuthStateChanged(async (fbUser) => {
        if (!fbUser) {
          try { AuraSync.stop(); } catch (e) { }
          if (state.user) { // UI says signed in, Firebase says no: force a clean re-login
            state.user = null;
            Store.remove("sc3tf.session.v1");
            const p = document.getElementById("profile-pill"); if (p) p.hidden = true;
            const t = document.getElementById("tab-admin"); if (t) t.hidden = true;
            const ov = document.getElementById("login-overlay"); if (ov) ov.classList.add("open");
          }
          return;
        }
        if (fbUser && fbUser.email) {
          const emailLower = fbUser.email.toLowerCase();
          const isAdmin = ADMIN_EMAILS.map(e => e.toLowerCase()).includes(emailLower);
          const isAllowedDomain = emailLower.endsWith(REQUIRED_DOMAIN.toLowerCase()) || isAdmin;

          if (!isAllowedDomain) {
            firebase.auth().signOut();
            return;
          }

          if (!(await ensureOwner(emailLower))) return;

          // Preserve the GIS picture if Firebase Auth doesn't have it
          const currentPic = (state.user && state.user.picture) ? state.user.picture : null;

          state.user = {
            email: emailLower,
            name: fbUser.displayName || emailLower,
            given_name: (fbUser.displayName || emailLower).split(" ")[0],
            picture: fbUser.photoURL || currentPic || null
          };

          Store.set("sc3tf.session.v1", state.user);
          
          // 1. Lock Save until a restore has run (restores on the first click)
          armRestoreGuard();
          // v5.50: the queue and recent log sync through Realtime Database
          try { AuraSync.start(); } catch (e) { console.warn("Cloud sync start failed", e); }

          // 2. Update Profile in Firestore & populate streak
          const userRef = db.collection("users").doc(emailLower);
          userRef.get().then(snap => {
            const data = snap.exists ? snap.data() : {};
            const updates = {
              email: emailLower,
              name: state.user.name,
              picture: state.user.picture || null,
              lastSeen: firebase.firestore.FieldValue.serverTimestamp()
            };
            if (!data.firstSeen) {
              updates.firstSeen = firebase.firestore.FieldValue.serverTimestamp();
            }
            userRef.set(updates, { merge: true });
            
            // BUG FIX: Populate streak for UI
            if (data.currentStreak) {
              state.user.currentStreak = data.currentStreak; state.user.streakDate = data.streakDate || null;
              updateStreakUI();
            }
          }).catch(console.warn);

          // 3. Update UI
          updateProfileUI(state.user);
          syncEmailToConfig();

          const adminTab = document.getElementById("tab-admin");
          if (adminTab) adminTab.hidden = !isAdmin;
          document.getElementById("login-overlay").classList.remove("open");
        }
      });
    }



    let _lastStorageWarn = 0;
    function warnStorageFull() {
      if (Date.now() - _lastStorageWarn < 60000) return;
      _lastStorageWarn = Date.now();
      toast(
        "Browser storage is full or blocked. New changes will be lost on reload. Use Settings > Backup Everything now.",
        "error",
        9000,
      );
    }

    // storageUsageKB() removed (unused since Phase 5)

    window.addEventListener("storage", function (e) {
      if (e.key !== "sc3tf.log.sync") return;
      loadLog().then(() => {
        recalcTimes();
        renderQueue();
        renderDashboard();
        renderSessionNote();
        toast("Log updated from another tab.", "info", 3000);
      });
    });

    async function copyShiftSummary() {
      const day =
        state.dashSearchMode === "all"
          ? tzDateKey(Date.now())
          : state.dashDate;
      const es = state.logEntries.filter(function (e) {
        return e.currentDate === day && e.syncStatus !== "Voided";
      });
      if (!es.length) {
        toast("No entries on this date.", "warn");
        return;
      }
      const sub = es.filter(function (e) {
        return e.status === "Submitted";
      });
      const skp = es.filter(function (e) {
        return e.status === "Skipped";
      });
      const objs = sub.reduce(function (s, e) {
        return s + (Number(e.objects) || 0);
      }, 0);
      let mins = 0;
      const starts = [],
        ends = [];
      es.forEach(function (e) {
        const a = Date.parse(e.startISO),
          b = Date.parse(e.endISO);
        if (isFinite(a) && isFinite(b) && b > a) {
          mins += (b - a) / 60000;
          starts.push(a);
          ends.push(b);
        }
      });
      const tot = Math.round(mins);
      const reasons = {};
      skp.forEach(function (e) {
        reasons[e.skipExplanation] = (reasons[e.skipExplanation] || 0) + 1;
      });
      const lines = [
        "Shift summary - " + tzDateShort(day),
        "Tasks: " +
        es.length +
        " (Submitted " +
        sub.length +
        ", Skipped " +
        skp.length +
        ")",
        "Objects (submitted): " + objs,
        "Task time: " +
        Math.floor(tot / 60) +
        "h " +
        (tot % 60) +
        "m" +
        (starts.length
          ? " (" +
          fmtTime12(Math.min.apply(null, starts)) +
          " to " +
          fmtTime12(Math.max.apply(null, ends)) +
          ")"
          : ""),
      ];
      Object.keys(reasons).forEach(function (r) {
        lines.push("Skipped - " + r + ": " + reasons[r]);
      });
      const ok = await copyText(lines.join("\n"));
      toast(
        ok ? "Shift summary copied." : "Copy failed.",
        ok ? "success" : "error",
        2200,
      );
    }

    async function archiveOldEntries() {
      const cutoff = tzDateKey(Date.now() - 60 * 86400000);
      const old = state.logEntries.filter(function (e) {
        return e.currentDate < cutoff;
      });
      if (!old.length) {
        toast("Nothing older than 60 days.", "info");
        return;
      }
      const head = [
        "Date",
        "Task ID",
        "Task Link",
        "Status",
        "Start Time",
        "End Time",
        "Objects",
        "Project",
        "Frames",
        "Skip Reason",
        "Comment",
        "Log State",
      ];
      const rows = old.map(function (e) {
        return [
          e.currentDate,
          e.taskId,
          e.taskLink || "",
          e.status,
          e.startTime,
          e.endTime,
          e.objects,
          e.project || "",
          e.frames || "",
          e.skipExplanation || "",
          e.comment || "",
          e.syncStatus,
        ];
      });
      const tsv = [head]
        .concat(rows)
        .map(function (r) {
          return r
            .map(function (c) {
              const s = String(c === null || c === undefined ? "" : c);
              return /[\t\n"]/.test(s)
                ? '"' + s.replace(/"/g, '""') + '"'
                : s;
            })
            .join("\t");
        })
        .join("\n");
      const yes = await confirmDialog({
        title: "Archive old entries?",
        message:
          old.length +
          " entries older than 60 days will be copied to your clipboard (paste them into a Google Sheet), then removed from this app. Paste them somewhere safe right after.",
        confirmLabel: "Copy & remove",
        danger: true,
      });
      if (!yes) return;
      if (!(await copyText(tsv))) {
        toast("Copy failed. Nothing was removed.", "error");
        return;
      }
      state.logEntries = state.logEntries.filter(function (e) {
        return e.currentDate >= cutoff;
      });
      await LogDB.replaceAll(state.logEntries); // BUG FIX: Clear IDB
      renderDashboard();
      renderSessionNote();
      toast(
        old.length +
        " entries copied and removed. Paste them into your Sheet now.",
        "success",
        8000,
      );
    }

    // --- V2: GOOGLE AUTHENTICATION ---
    const CLIENT_ID =
      "689793029971-b0nsk9g7p1f5i51guuaaf7jdor13kre1.apps.googleusercontent.com";
    const ADMIN_EMAILS = [
      "reaksaheng555@gmail.com",
      "reaksa.heng@digitaldividedata.com",
    ];
    const REQUIRED_DOMAIN = "@digitaldividedata.com";


    function initGoogleAuth() {
      google.accounts.id.initialize({
        client_id: CLIENT_ID,
        callback: handleCredentialResponse,
      });

      google.accounts.id.renderButton(
        document.getElementById("google-signin-container"),
        { theme: "filled_black", size: "large", shape: "pill", width: 300 }
      );
    }

    async function handleCredentialResponse(response) {
      const payload = (function (jwt) {
        const b64 = jwt.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
        const bin = atob(b64 + "=".repeat((4 - (b64.length % 4)) % 4));
        const pct = Array.from(bin, function (c) { return "%" + c.charCodeAt(0).toString(16).padStart(2, "0"); }).join("");
        return JSON.parse(decodeURIComponent(pct));
      })(response.credential);
      const emailLower = (payload.email || "").toLowerCase();
      const isAdmin = ADMIN_EMAILS.map(e => e.toLowerCase()).includes(emailLower);
      const isAllowedDomain = emailLower.endsWith(REQUIRED_DOMAIN.toLowerCase()) || isAdmin;

      const card = document.getElementById("login-card");
      const err = document.getElementById("login-error");
      const well = document.getElementById("auth-well");
      const transit = document.getElementById("login-transit");
      const transitLabel = document.getElementById("transit-label");

      if (!isAllowedDomain) {
        if (card) {
          card.classList.add("auth-shake");
          card.style.borderColor = "var(--error)";
          setTimeout(() => card.classList.remove("auth-shake"), 400);
        }
        if (err) {
          err.style.display = "block";
          err.textContent = "AUTH_ERR_403: IDENTIFIER REJECTED.";
        }
        return;
      }

      // Different account than the one this browser's data belongs to?
      // Resolve that FIRST (erase+reload, or sign out) so the previous account's
      // local data can never be merged or auto-saved into the new account's Drive.
      // If ensureOwner erases + reloads, the page resumes this sign-in by itself
      // (no second login). The stash is removed as soon as it is used or declined.
      try { sessionStorage.setItem("sc3tf.pendingCred", response.credential); } catch (e) {}
      if (!(await ensureOwner(emailLower))) return;
      try { sessionStorage.removeItem("sc3tf.pendingCred"); } catch (e) {}

      state.user = {
        email: emailLower,
        name: payload.name,
        given_name: payload.given_name,
        picture: payload.picture
      };

      // 1. Save session to local storage for refresh persistence
      Store.set("sc3tf.session.v1", state.user);

      // 2. Bridge Google token to Firebase Native Auth
      const googleCredential = firebase.auth.GoogleAuthProvider.credential(response.credential);
      firebase.auth().signInWithCredential(googleCredential).catch(e => {
        console.warn("Firebase Auth bridge warning:", e);
        toast("Cloud sync unavailable. Sign out and back in.", "warn", 6000);
      });

      // 3. Trigger Hardware Airlock Scanning Animation
      if (well && transit) {
        well.hidden = true;
        transit.hidden = false;
        if (err) err.style.display = "none";
        if (card) card.style.borderColor = "var(--success)";
        if (transitLabel) transitLabel.textContent = `SESSION SECURED // WELCOME ${(payload.given_name || payload.name).toUpperCase()}`;
      }

      // 4. Auto-Restore on First Login
      armRestoreGuard(); // locks Save until a restore has run; restores on first click

      // 5. Update Profile in Firestore
      const userRef = db.collection("users").doc(emailLower);
      userRef.get().then(snap => {
        // Always ensure email, name, and firstSeen exist, even if the timer beat us to it
        userRef.set({
          email: emailLower,
          name: payload.name,
          picture: payload.picture || null, // SAVE PFP
          firstSeen: snap.exists && snap.data().firstSeen ? snap.data().firstSeen : firebase.firestore.FieldValue.serverTimestamp(),
          lastSeen: firebase.firestore.FieldValue.serverTimestamp()
        }, { merge: true });
      }).catch(console.warn);

      // 5. Smooth Transition into App
      setTimeout(() => {
        document.getElementById("login-overlay").classList.remove("open");
          updateProfileUI(state.user);
          
        const headerLoginBtn = document.getElementById("header-login-btn");
        if (headerLoginBtn) headerLoginBtn.style.display = "none"; // Hide login button on success
        
        updateProfileUI(state.user);
        syncEmailToConfig();
        const adminTab = document.getElementById("tab-admin");
        if (adminTab) adminTab.hidden = !isAdmin;

        setTimeout(() => {
          if (well) well.hidden = false;
          if (transit) transit.hidden = true;
          if (card) card.style.borderColor = "var(--glass-line)";
        }, 500);
      }, 1200);
    }
    async function wipeLocalData() {
      try { await LogDB.replaceAll([]); } catch (e) { console.warn("wipe IDB failed", e); }
      [
        STORAGE_KEYS.drafts,
        STORAGE_KEYS.log,
        STORAGE_KEYS.log + ".bak",
        STORAGE_KEYS.config,
        STORAGE_KEYS.templates,
        STORAGE_KEYS.emailDismissed,
        "sc3tf.notes.v1",
        "sc3tf.cloudLastSaved",
        "sc3tf.lastBackup",
        "sc3tf.restoreDone"
      ].forEach(function (k) { Store.remove(k); });
      state.queue = [];
      state.logEntries = [];
      state.templates = [];
    }

    async function ensureOwner(email) {
      const OWNER_KEY = "sc3tf.owner.v1";
      const owner = Store.get(OWNER_KEY, null);
      if (!owner) { Store.set(OWNER_KEY, email); return true; }
      if (owner === email) return true;
      DriveAutoSync.stop();
      // The login card must not cover the question (it used to hide this dialog)
      const loginOv = document.getElementById("login-overlay");
      if (loginOv) loginOv.classList.remove("open");
      const yes = await confirmDialog({
        title: "Different account detected",
        message: "This browser holds data for " + owner + ". Signing in as " + email + " will ERASE that local data on this device (it is safe only if it was backed up to Drive). Continue?",
        confirmLabel: "Erase and switch",
        danger: true
      });
      if (!yes) {
        try { sessionStorage.removeItem("sc3tf.pendingCred"); } catch (e) {}
        handleSignOut();
        if (loginOv) loginOv.classList.add("open"); // back to the login card
        return false;
      }
      await wipeLocalData();
      Store.set(OWNER_KEY, email);
      location.reload();
      return false;
    }

    async function handleSignOut() {
      if (hasUnsavedChanges || state.queue.length > 0) {
        showLeaveModal(async () => {
          google.accounts.id.disableAutoSelect();
          firebase.auth().signOut().catch(console.warn);
          state.user = null;
          Store.remove("sc3tf.session.v1");
          driveAccessToken = null; driveTokenExpiry = 0;
          updateProfileUI(null); updateRestoreGuardUI(); // brings the Sign In button back
          document.getElementById("profile-pill").hidden = true;
          const adminTab = document.getElementById("tab-admin");
          if (adminTab) adminTab.hidden = true;
          document.getElementById("login-error").style.display = "none";
          switchTab("capture");
          if (typeof adminUsersUnsubscribe === "function" && adminUsersUnsubscribe) { adminUsersUnsubscribe(); adminUsersUnsubscribe = null; }
          if (typeof adminActivityUnsubscribe === "function" && adminActivityUnsubscribe) { adminActivityUnsubscribe(); adminActivityUnsubscribe = null; }
          toast("Signed out.", "info");
        });
        return;
      }

      google.accounts.id.disableAutoSelect();
      firebase.auth().signOut().catch(console.warn);
      state.user = null;
      Store.remove("sc3tf.session.v1");
      driveAccessToken = null; driveTokenExpiry = 0;
      updateProfileUI(null); updateRestoreGuardUI(); // brings the Sign In button back

      document.getElementById("profile-pill").hidden = true;
      const adminTab = document.getElementById("tab-admin");
      if (adminTab) adminTab.hidden = true;
      document.getElementById("login-error").style.display = "none";
      switchTab("capture");

      if (typeof adminUsersUnsubscribe === "function" && adminUsersUnsubscribe) {
        adminUsersUnsubscribe();
        adminUsersUnsubscribe = null;
      }
      if (typeof adminActivityUnsubscribe === "function" && adminActivityUnsubscribe) {
        adminActivityUnsubscribe();
        adminActivityUnsubscribe = null;
      }

      toast("Signed out.", "info");
    }

    function updateProfileUI(user) {
      const pill = document.getElementById("profile-pill");
      const headerLoginBtn = document.getElementById("header-login-btn");
      if (!pill) return;

      if (!user) {
        pill.hidden = true;
        if (headerLoginBtn) headerLoginBtn.style.display = "inline-flex";
        return;
      }

      pill.hidden = false;
      if (headerLoginBtn) headerLoginBtn.style.display = "none";
      
      // Get First Name
      const firstName = user.given_name || (user.name ? user.name.split(' ')[0] : user.email.split('@')[0]);
      document.getElementById("profile-email").textContent = firstName;
      
      const img = document.getElementById("profile-avatar-img");
      const fallback = document.getElementById("profile-avatar");
      
      // Update Pill Avatar
      if (user.picture) {
        img.src = user.picture;
        img.style.display = "block";
        fallback.style.display = "none";
      } else {
        img.style.display = "none";
        fallback.style.display = "grid";
        fallback.textContent = firstName.charAt(0).toUpperCase();
      }

      // Update Popover Avatar & Text
      const popImg = document.getElementById("popover-avatar-img");
      const popFallback = document.getElementById("popover-avatar-fallback");
      const popName = document.getElementById("popover-name");
      const popEmail = document.getElementById("popover-email");

      if (user.picture) {
        popImg.src = user.picture;
        popImg.style.display = "block";
        popFallback.style.display = "none";
      } else {
        popImg.style.display = "none";
        popFallback.style.display = "grid";
        popFallback.textContent = firstName.charAt(0).toUpperCase();
      }
      
      popName.textContent = user.name || firstName;
      popEmail.textContent = user.email;

      // Sync the auto-save checkbox if it exists
      const popAutoSave = document.getElementById("popover-drive-autosave");
      if (popAutoSave) {
        popAutoSave.checked = DriveAutoSync.enabled();
      }

      updateFabAutoSaveState();
    }

      // Sync the auto-save checkbox if it exists
      const popAutoSave = document.getElementById("popover-drive-autosave");
      if (popAutoSave) {
        popAutoSave.checked = DriveAutoSync.enabled();
      }

        // --- QUICK CLOUD SAVE LOGIC ---
    const headerDriveSave = document.getElementById("header-drive-save");
    if (headerDriveSave) {
      headerDriveSave.addEventListener("click", function() {
        if (!state.user || !state.user.email) {
          toast("Please sign in first to use cloud backup.", "warn");
          return;
        }
        
        // Spin the icon
        const svg = this.querySelector("svg");
        svg.style.transition = "transform 1s ease";
        svg.style.transform = "rotate(360deg)";
        setTimeout(() => { svg.style.transform = "rotate(0deg)"; svg.style.transition = "none"; }, 1000);
        
        // Trigger save
        cloudSave(false);
      });
    }

    setTimeout(function () { try { syncDriveButtons(); } catch (_) {} }, 600);
    function showRestoreOverlay() {
      const overlay = document.getElementById("restore-overlay");
      if (overlay) overlay.hidden = false;
    }

    function hideRestoreOverlay() {
      const overlay = document.getElementById("restore-overlay");
      if (overlay) overlay.hidden = true;
    }

    // --- FLOATING SPEED DIAL LOGIC ---
    window.toggleFabMenu = function() {
      const mainBtn = document.getElementById("fab-main");
      const subBtns = document.querySelector(".fab-sub-buttons");
      mainBtn.classList.toggle("open");
      subBtns.classList.toggle("open");
    };

    window.triggerQuickCloudSave = function(btn) {
      if (!state.logEntries.length && !state.queue.length) { toast("Nothing to back up yet. Your Drive backup was left untouched.", "info", 3500); return; }
      if (!state.user || !state.user.email) {
        toast("Please sign in first to use cloud backup.", "warn");
        return;
      }
      if (btn.classList.contains("processing")) return;

      btn.classList.add("processing");
      const originalSvg = btn.innerHTML;
      btn.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>`;
      
      toast("Backing up to Google Drive...", "info", 2000);
      
      cloudSave(false).finally(() => {
        btn.classList.remove("processing");
        btn.innerHTML = originalSvg;
        toggleFabMenu(); // Close menu after saving
      });
    };

    window.triggerQuickCloudRestore = function(btn) {
      if (!state.user || !state.user.email) {
        toast("Please sign in first to use cloud restore.", "warn");
        return;
      }
      if (btn.classList.contains("processing")) return;

      btn.classList.add("processing");
      const originalSvg = btn.innerHTML;
      btn.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>`;
      
      cloudRestore(false).finally(() => {
        btn.classList.remove("processing");
        btn.innerHTML = originalSvg;
        toggleFabMenu(); // Close menu after restore
      });
    };

    window.toggleFabAutoSave = function(btn) {
      const isEnabled = DriveAutoSync.enabled();
      DriveAutoSync.setEnabled(!isEnabled);
      
      if (el["cfg-drive-autosave"]) el["cfg-drive-autosave"].checked = !isEnabled;
      if (document.getElementById("popover-drive-autosave")) document.getElementById("popover-drive-autosave").checked = !isEnabled;
      
      updateFabAutoSaveState();
      toast(!isEnabled ? "Background auto-save enabled." : "Auto-save disabled.", "info", 3000);
    };

    function updateFabAutoSaveState() {
      const btn = document.getElementById("fab-autosave-toggle");
      if (!btn) return;
      const isEnabled = DriveAutoSync.enabled();
      const tooltip = btn.querySelector(".fab-tooltip");
      
      if (isEnabled) {
        btn.classList.add("active");
        if (tooltip) tooltip.textContent = "Auto-Save: ON";
      } else {
        btn.classList.remove("active");
        if (tooltip) tooltip.textContent = "Auto-Save: OFF";
      }
    }

    // v3.77g: FAB "Clear saved queue" - one confirmed action wipes the queue
    // from this browser AND the Drive backup, so tasks the user removed can
    // never merge back into the Capture queue on a later save / restore.
    window.clearSavedQueue = function (btn) {
      if (!state.user || !state.user.email) {
        toast("Please sign in first to clear your saved queue.", "warn");
        return;
      }
      if (!isRestoreDone()) {
        toast("Restore from Drive first, then clear your saved queue.", "warn");
        return;
      }
      if (btn.classList.contains("processing")) return;
      (async function () {
        const yes = await confirmDialog({
          title: "Clear your saved queue?",
          message: "Every task still waiting in your queue will be erased from this browser and your Drive backup. Your log, templates and settings are not touched. This cannot be undone.",
          confirmLabel: "Clear my queue",
          danger: true,
        });
        if (!yes) return;
        const closeFab = function () {
          const mainBtn = document.getElementById("fab-main");
          if (mainBtn && mainBtn.classList.contains("open")) toggleFabMenu();
        };
        closeFab();
        btn.classList.add("processing");
        const originalSvg = btn.innerHTML;
        btn.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>`;
        toast("Clearing your saved queue...", "info", 2000);
        let uploaded = false;
        const wipeLocal = function () {
          tombAdd(state.queue.map(function (t) { return t.id; }));
          state.queue = [];
          state.selected.clear();
          Store.remove(STORAGE_KEYS.drafts);
          renderQueue();
          renderSessionNote();
        };
        wipeLocal();
        // A save / restore already uploading holds the pre-clear queue and
        // would merge the old backup back; wait it out, then re-wipe.
        const waitIdle = function () {
          if (!driveSaving && !driveRestoring) return Promise.resolve();
          return new Promise(function (resolve) {
            const iv = setInterval(function () {
              if (!driveSaving && !driveRestoring) { clearInterval(iv); resolve(); }
            }, 200);
          });
        };
        waitIdle().then(function () {
          wipeLocal();
          queuePurgeMode = true;
          return cloudSave(false).then(function (r) { uploaded = r === true; });
        }).finally(function () {
          queuePurgeMode = false;
          btn.classList.remove("processing");
          btn.innerHTML = originalSvg;
          closeFab();
          const saved = uploaded;
          toast(saved
            ? "Saved queue cleared everywhere - this browser and your Drive backup."
            : "Cleared this browser's queue, but the Drive backup could not be updated. Check your connection and try again.",
            saved ? "success" : "warn", 4500);
        });
      })();
    };

    // Sync Auto-save toggle in popover
    const popoverAutoSave = document.getElementById("popover-drive-autosave");
    if (popoverAutoSave) {
      // Set initial state when clicking profile pill
      document.getElementById("profile-pill").addEventListener("click", function() {
        popoverAutoSave.checked = DriveAutoSync.enabled();
      });
      
      popoverAutoSave.addEventListener("change", function(e) {
        DriveAutoSync.setEnabled(e.target.checked);
        if (el["cfg-drive-autosave"]) el["cfg-drive-autosave"].checked = e.target.checked;
        toast(e.target.checked ? "Background auto-save enabled." : "Auto-save disabled.", "info", 3000);
      });
    }

    // CUSTOM LEAVE MODAL LOGIC
    let pendingLeaveAction = null;

    window.showLeaveModal = function(callback) {
      pendingLeaveAction = callback;
      document.getElementById("aura-leave-modal").hidden = false;
    };

    window.forceLeave = function() {
      document.getElementById("aura-leave-modal").hidden = true;
      if (typeof pendingLeaveAction === "function") {
        pendingLeaveAction();
      }
      pendingLeaveAction = null;
    };

      window.openTipModal = function() {
       const popover = document.getElementById('profile-popover');
       if (popover) popover.hidden = true;
       const modal = document.getElementById('tip-modal');
       if (modal) modal.hidden = false;
    }
    
    window.closeTipModal = function() {
       const modal = document.getElementById('tip-modal');
       if (modal) modal.hidden = true;
    }

    function checkAuth() {

      // 1. If in-memory state is already populated, session is active
      if (state.user && state.user.email) {
        return true;
      }

      // 2. Check local persistence if state.user hasn't hydrated yet
      const savedSession = Store.get("sc3tf.session.v1", null);
      if (savedSession && savedSession.email) {
        state.user = savedSession;
        
        // BUG FIX: Force-sync profile and ensure firstSeen exists
        const userRef = db.collection("users").doc(state.user.email);
        userRef.get().then(snap => {
          const data = snap.exists ? snap.data() : {};
          const updates = {
            email: state.user.email,
            name: state.user.name || state.user.email,
            picture: state.user.picture || null,
            lastSeen: firebase.firestore.FieldValue.serverTimestamp()
          };
          if (!data.firstSeen) {
            updates.firstSeen = firebase.firestore.FieldValue.serverTimestamp();
          }
          userRef.set(updates, { merge: true });

          // BUG FIX: Populate streak for UI
          if (data.currentStreak) {
            state.user.currentStreak = data.currentStreak; state.user.streakDate = data.streakDate || null;
            updateStreakUI();
          }
        }).catch(console.warn);

        const emailLower = savedSession.email.toLowerCase();
        const isAdmin = ADMIN_EMAILS.map(e => e.toLowerCase()).includes(emailLower);

        const pill = document.getElementById("profile-pill");
        if (pill) pill.hidden = false;
        
        syncEmailToConfig();
        armRestoreGuard();
        return true;
      }

      // 3. Neither exists — user genuinely needs to log in
      const overlay = document.getElementById("login-overlay");
      if (overlay) overlay.classList.add("open");
      return false;
    }


    document.addEventListener("DOMContentLoaded", async function () {
      const sb = document.getElementById("dash-summary");
      if (sb) sb.addEventListener("click", copyShiftSummary);
      const ab = document.getElementById("cfg-archive");
      if (ab) ab.addEventListener("click", archiveOldEntries);

      const inp = document.getElementById("url-input");
      if (inp)
        inp.addEventListener("paste", function (e) {
          const text =
            (e.clipboardData && e.clipboardData.getData("text")) || "";
          const urls = text.split(/\s+/).filter(function (u) {
            return /^https?:\/\/\S*\/id\/\d+/.test(u);
          });
          if (urls.length < 2) return;
          e.preventDefault();
          let added = 0,
            skipped = 0;
          const bulkNew = [];
          urls.forEach(function (u) {
            const p = parseTaskUrl(u);
            if (!p.ok || queueHasTaskId(p.taskId)) {
              skipped++;
              return;
            }
            bulkNew.push(createTaskFromPreview(p));
            added++;
          });
          state.queue = bulkNew.concat(state.queue);
          recalcTimes();
          persistDrafts();
          renderQueue();
          renderSessionNote();
          toast(
            added +
            " tasks added" +
            (skipped
              ? ", " + skipped + " skipped (duplicate or invalid)"
              : "") +
            ".",
            added ? "success" : "warn",
            3200,
          );
        });

      await init();

      // V2: Init Google Auth
      const checkGoogle = setInterval(() => {
        if (window.google && window.google.accounts) {
          initGoogleAuth();
          clearInterval(checkGoogle);
        }
      }, 100);

      // V2: Soft Gate Interceptors
      const interceptActions = [
        "add-task",
        "empty-paste-btn",
        "url-paste",
        "mark-selected",
      ];
      interceptActions.forEach((id) => {
        const btn = document.getElementById(id);
        if (btn) {
          btn.addEventListener(
            "click",
            function (e) {
              if (state.user && state.user.email) return;
              const saved = Store.get("sc3tf.session.v1", null);
              if (saved && saved.email) {
                state.user = saved;
                return;
              }
              e.preventDefault();
              e.stopImmediatePropagation();
              document.getElementById("login-overlay").classList.add("open");
            },
            true,
          );
        }
      });

      // Also intercept Mark Logged buttons dynamically
      ["queue", "queue-rest"].forEach(function (id) { document.getElementById(id).addEventListener(
        "click",
        function (e) {
          const markBtn = e.target.closest('[data-action="mark-logged"],[data-action="copy-log"]');
          if (markBtn && !checkAuth()) {
            e.preventDefault();
            e.stopImmediatePropagation();
          }
        },
        true,
      ); });

      // Modify Guide/Admin tab logic to work
      document.querySelectorAll(".tab").forEach(function (btn) {
        btn.addEventListener("click", function () {
          const tab = btn.getAttribute("data-tab");
          state.tab = tab;
          document.documentElement.classList.toggle("guide-on", tab === "guide");
          document.querySelectorAll(".tab").forEach(function (b) {
            b.setAttribute("aria-selected", String(b === btn));
          });
          document
            .getElementById("view-capture")
            .classList.toggle("active", tab === "capture");
          document
            .getElementById("view-dashboard")
            .classList.toggle("active", tab === "dashboard");
          document
            .getElementById("view-guide")
            .classList.toggle("active", tab === "guide");
          document
            .getElementById("view-admin")
            .classList.toggle("active", tab === "admin");
          document.getElementById("view-shop").classList.toggle("active", tab === "shop");
          if (tab === "shop" && window.AuraShop && window.AuraShop.page) window.AuraShop.page();
          if (tab === "dashboard") renderDashboard();
          if (tab === "admin") {
            const isAdmin = state.user && ADMIN_EMAILS.map((e) => e.toLowerCase()).includes(state.user.email.toLowerCase());
            if (!isAdmin) {
              void 0;
              switchTab("capture");
              return;
            }
            // BUG FIX: Only initialize once. This prevents the "pop" when switching tabs.
            if (!window._adminInitialized) {
              window._adminInitialized = true;
              initAdminDashboard();
            }
          }
          // Note: We removed the unsubscription here. The listeners will stay alive
          // in the background and only close when the user signs out.
        });
      });
    });

