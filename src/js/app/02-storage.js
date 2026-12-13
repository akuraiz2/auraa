    // ==========================================================================
    // === SECTION 2: STORAGE & DATABASES ===
    // ==========================================================================
    // IndexedDB (LogDB), LocalStorage (Store), Catalog, FormSync.

    const LogDB = (function () {
      let db;
      function open() {
        return new Promise((resolve, reject) => {
          const req = indexedDB.open("sc3tf", 1);
          req.onupgradeneeded = (e) => {
            const d = e.target.result;
            if (!d.objectStoreNames.contains("log"))
              d.createObjectStore("log", { keyPath: "entryId" });
          };
          req.onsuccess = (e) => {
            db = e.target.result;
            resolve(db);
          };
          req.onerror = (e) => reject(e.target.error);
        });
      }
      async function getAll() {
        if (!db) await open();
        return new Promise((resolve, reject) => {
          const tx = db.transaction("log", "readonly");
          const store = tx.objectStore("log");
          const req = store.getAll();
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => reject(req.error);
        });
      }
      async function putAll(entries) {
        if (!db) await open();
        return new Promise((resolve, reject) => {
          const tx = db.transaction("log", "readwrite");
          const store = tx.objectStore("log");
          // BUG FIX: Removed store.clear() to prevent cross-tab overwrites
          entries.forEach((e) => store.put(e));
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
        });
      }
      async function replaceAll(entries) {
        if (!db) await open();
        return new Promise((resolve, reject) => {
          const tx = db.transaction("log", "readwrite");
          const store = tx.objectStore("log");
          store.clear();
          entries.forEach((e) => store.put(e));
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
        });
      }
      return { open, getAll, putAll, replaceAll };
    })();

    const Store = (function () {
      let available = true;
      const memory = {};
      try {
        const p = "sc3tf.__probe";
        localStorage.setItem(p, "1");
        localStorage.removeItem(p);
      } catch (e) {
        available = false;
      }
      function readRaw(k) {
        try {
          return available
            ? localStorage.getItem(k)
            : memory[k] === undefined
              ? null
              : memory[k];
        } catch (e) {
          return memory[k] === undefined ? null : memory[k];
        }
      }
      function writeRaw(k, r) {
        try {
          if (available) {
            localStorage.setItem(k, r);
          } else {
            memory[k] = r;
          }
          return true;
        } catch (e) {
          memory[k] = r;
          return false;
        }
      }
      return {
        get available() {
          return available;
        },
        get(k, f) {
          const r = readRaw(k);
          if (r === null || r === undefined) return f;
          try {
            return JSON.parse(r);
          } catch (e) {
            try {
              writeRaw(k + ".corrupt", r);
            } catch (_) { }
            return f;
          }
        },
        set(k, v) {
          let r;
          try {
            r = JSON.stringify(v);
          } catch (e) {
            return false;
          }
          return writeRaw(k, r);
        },
        remove(k) {
          try {
            if (available) localStorage.removeItem(k);
            else delete memory[k];
          } catch (e) {
            delete memory[k];
          }
        },
      };
    })();

    const Catalog = (function () {
      const DEFAULTS = {
        projects: PROJECTS.slice(),
        skipReasons: SKIP_REASONS.slice(),
        frames: FRAMES.slice(),
      };
      function load() {
        let data = Store.get(STORAGE_KEYS.catalog, null);
        if (!data || typeof data !== "object") data = {};
        const projs =
          Array.isArray(data.projects) && data.projects.length
            ? data.projects.filter(function (x) {
              return typeof x === "string" && x.trim();
            })
            : DEFAULTS.projects.slice();
        const skips =
          Array.isArray(data.skipReasons) && data.skipReasons.length
            ? data.skipReasons.filter(function (x) {
              return typeof x === "string" && x.trim();
            })
            : DEFAULTS.skipReasons.slice();
        const frms =
          Array.isArray(data.frames) && data.frames.length
            ? data.frames.filter(function (x) {
              return typeof x === "string" && x.trim();
            })
            : DEFAULTS.frames.slice();
        PROJECTS.length = 0;
        PROJECTS.push.apply(PROJECTS, projs);
        SKIP_REASONS.length = 0;
        SKIP_REASONS.push.apply(SKIP_REASONS, skips);
        FRAMES.length = 0;
        FRAMES.push.apply(FRAMES, frms);
      }
      function save() {
        Store.set(STORAGE_KEYS.catalog, {
          v: 1,
          projects: PROJECTS.slice(),
          skipReasons: SKIP_REASONS.slice(),
          frames: FRAMES.slice(),
          savedAt: new Date().toISOString(),
        });
      }
      function addProject(name) {
        const v = String(name || "").trim();
        if (!v) return { ok: false, error: "Type a project name first." };
        if (PROJECTS.indexOf(v) !== -1)
          return { ok: false, error: "That project already exists." };
        PROJECTS.push(v);
        save();
        return { ok: true };
      }
      function removeProject(name) {
        const target = String(name || "").trim();
        const i = PROJECTS.findIndex(function (x) {
          return String(x).trim() === target;
        });
        if (i === -1) return { ok: false, error: "Not found." };
        PROJECTS.splice(i, 1);
        save();
        return { ok: true };
      }
      function addSkipReason(name) {
        const v = String(name || "").trim();
        if (!v) return { ok: false, error: "Type a skip reason first." };
        if (SKIP_REASONS.indexOf(v) !== -1)
          return { ok: false, error: "That skip reason already exists." };
        SKIP_REASONS.push(v);
        save();
        return { ok: true };
      }
      function removeSkipReason(name) {
        const target = String(name || "").trim();
        const i = SKIP_REASONS.findIndex(function (x) {
          return String(x).trim() === target;
        });
        if (i === -1) return { ok: false, error: "Not found." };
        SKIP_REASONS.splice(i, 1);
        save();
        return { ok: true };
      }
      function reset() {
        PROJECTS.length = 0;
        PROJECTS.push.apply(PROJECTS, DEFAULTS.projects);
        SKIP_REASONS.length = 0;
        SKIP_REASONS.push.apply(SKIP_REASONS, DEFAULTS.skipReasons);
        FRAMES.length = 0;
        FRAMES.push.apply(FRAMES, DEFAULTS.frames);
        Store.remove(STORAGE_KEYS.catalog);
      }
      return {
        load: load,
        save: save,
        addProject: addProject,
        removeProject: removeProject,
        addSkipReason: addSkipReason,
        removeSkipReason: removeSkipReason,
        reset: reset,
      };
    })();

    const FormSync = (function () {
      const SCAN_KEY = "sc3tf.lastScan.v1";

      function parseScan(raw) {
        const text = String(raw || "").trim();
        if (!text)
          return {
            ok: false,
            error: "Paste the JSON copied by SC3 Scan first.",
          };
        let data;
        try {
          data = JSON.parse(text);
        } catch (e) {
          return { ok: false, error: "Invalid JSON: " + e.message };
        }
        if (!data || typeof data !== "object")
          return { ok: false, error: "The pasted data is not an object." };
        if (!data.__sc3scan)
          return {
            ok: false,
            error:
              "This does not look like an SC3 Scan payload. Click SC3 Scan on the live form first, then paste the JSON it copies.",
          };
        if (!Array.isArray(data.fields))
          return { ok: false, error: "Scan payload has no fields array." };
        const cat = data.catalog || {};
        if (!Array.isArray(cat.projects) && !Array.isArray(cat.skipReasons))
          return {
            ok: false,
            error:
              "Scan payload has no recognised projects or skip reasons. Did you run SC3 Scan on the live form?",
          };
        return { ok: true, data: data };
      }

      function compareOne(current, scanned) {
        const curSet = new Set(current);
        const scanSet = new Set(scanned);
        const added = scanned.filter(function (x) {
          return !curSet.has(x);
        });
        const removed = current.filter(function (x) {
          return !scanSet.has(x);
        });
        const unchanged = scanned.filter(function (x) {
          return curSet.has(x);
        });
        return {
          added: added,
          removed: removed,
          unchanged: unchanged,
          skipped: !scanned.length,
        };
      }

      function diff(current, scanned) {
        return {
          projects: compareOne(
            current.projects || [],
            scanned.projects || [],
          ),
          skipReasons: compareOne(
            current.skipReasons || [],
            scanned.skipReasons || [],
          ),
        };
      }

      function hasChanges(d) {
        return (
          d.projects.added.length +
          d.projects.removed.length +
          d.skipReasons.added.length +
          d.skipReasons.removed.length >
          0
        );
      }

      function usageOf(item, kind) {
        let n = 0;
        if (kind === "project") {
          state.queue.forEach(function (t) {
            if (t.project === item) n++;
          });
          state.logEntries.forEach(function (e) {
            if (e.project === item) n++;
          });
        } else {
          state.queue.forEach(function (t) {
            if (t.skipReason === item) n++;
          });
          state.logEntries.forEach(function (e) {
            if (e.skipExplanation === item) n++;
          });
        }
        return n;
      }

      function apply(d, selected) {
        const report = { added: 0, removed: 0, skipped: 0 };
        if (selected.projects) {
          d.projects.added.forEach(function (p) {
            if (PROJECTS.indexOf(p) === -1) {
              PROJECTS.push(p);
              report.added++;
            }
          });
          d.projects.removed.forEach(function (p) {
            if (usageOf(p, "project") > 0) {
              report.skipped++;
              return;
            }
            const i = PROJECTS.indexOf(p);
            if (i !== -1) {
              PROJECTS.splice(i, 1);
              report.removed++;
            }
          });
        }
        if (selected.skipReasons) {
          d.skipReasons.added.forEach(function (s) {
            if (SKIP_REASONS.indexOf(s) === -1) {
              SKIP_REASONS.push(s);
              report.added++;
            }
          });
          d.skipReasons.removed.forEach(function (s) {
            if (usageOf(s, "skip") > 0) {
              report.skipped++;
              return;
            }
            const i = SKIP_REASONS.indexOf(s);
            if (i !== -1) {
              SKIP_REASONS.splice(i, 1);
              report.removed++;
            }
          });
        }
        Catalog.save();
        return report;
      }

      function saveLastScan(data) {
        Store.set(SCAN_KEY, {
          scannedAt: data.scannedAt || new Date().toISOString(),
          formTitle: data.formTitle || "",
          source: data.source || "",
          projectCount:
            data.catalog && Array.isArray(data.catalog.projects)
              ? data.catalog.projects.length
              : 0,
          skipCount:
            data.catalog && Array.isArray(data.catalog.skipReasons)
              ? data.catalog.skipReasons.length
              : 0,
          fields: Array.isArray(data.fields) ? data.fields : [],
          entryIds: data.entryIds || {},
          savedAt: new Date().toISOString(),
        });
      }

      function getLastScan() {
        return Store.get(SCAN_KEY, null);
      }

      function renderStatus() {
        const node = document.getElementById("cfg-sync-status");
        if (!node) return;
        const last = getLastScan();
        if (!last) {
          node.textContent = "No scan yet.";
          return;
        }
        const parsedDate = Date.parse(last.scannedAt);
        const ago = isNaN(parsedDate)
          ? 0
          : Math.max(0, Math.round((Date.now() - parsedDate) / 60000));
        const agoTxt =
          ago < 1
            ? "just now"
            : ago < 60
              ? ago + " min ago"
              : Math.round(ago / 60) + " h ago";
        node.textContent =
          "Last sync: " +
          agoTxt +
          " (from: " +
          (last.formTitle || "unknown") +
          ", " +
          last.projectCount +
          " projects, " +
          last.skipCount +
          " reasons, via " +
          (last.source || "?") +
          ").";
      }

      return {
        parseScan: parseScan,
        diff: diff,
        hasChanges: hasChanges,
        apply: apply,
        saveLastScan: saveLastScan,
        getLastScan: getLastScan,
        renderStatus: renderStatus,
      };
    })();

    function openSyncModal() {
      const root = el["modal-root"];
      root.hidden = false;
      root.innerHTML =
        '<div class="modal-overlay" data-overlay><div class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title" style="width:min(640px,100%)">' +
        '<h2 class="modal-title" id="modal-title">Sync from Live Form</h2>' +
        '<p class="modal-msg">Paste the JSON copied by <strong>SC3 Scan</strong>. Nothing is applied until you click <strong>Accept &amp; Update</strong>.</p>' +
        '<textarea class="textarea-input" id="sync-scan-area" rows="6" placeholder=\'{"__sc3scan": 1, ...}\' style="font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:11px"></textarea>' +
        '<div id="sync-diff-preview" style="margin-top:14px"></div>' +
        '<div class="modal-actions" style="margin-top:16px">' +
        '<button class="btn ghost" type="button" data-cancel>Cancel</button>' +
        '<button class="btn primary" type="button" data-parse>Parse &amp; Preview</button>' +
        '<button class="btn primary" type="button" data-accept disabled>Accept &amp; Update</button>' +
        "</div>" +
        "</div></div>";
      const overlay = root.querySelector("[data-overlay]");
      const textarea = root.querySelector("#sync-scan-area");
      const preview = root.querySelector("#sync-diff-preview");
      const parseBtn = root.querySelector("[data-parse]");
      const acceptBtn = root.querySelector("[data-accept]");
      let currentDiff = null,
        currentScan = null;

      function finish() {
        document.removeEventListener("keydown", onKey);
        root.hidden = true;
        root.innerHTML = "";
        currentDiff = null;
        currentScan = null;
      }
      function onKey(e) {
        if (e.key === "Escape") finish();
      }
      document.addEventListener("keydown", onKey);
      root.querySelector("[data-cancel]").addEventListener("click", finish);
      overlay.addEventListener("click", function (e) {
        if (e.target === overlay) finish();
      });

      function row(kind, action, name, checkedDefault) {
        const pillCls =
          action === "removed"
            ? "voided"
            : kind === "skip"
              ? "skipped"
              : "submitted";
        const sign = action === "added" ? "+" : "−";
        return (
          '<label class="prefill-item ok" style="justify-content:flex-start;gap:10px;cursor:pointer;padding:7px 10px;border:1px solid var(--glass-line-soft);border-radius:var(--r-sm)">' +
          '<input type="checkbox" data-sync-kind="' +
          kind +
          '" data-sync-action="' +
          action +
          '" data-sync-name="' +
          esc(name) +
          '" ' +
          (checkedDefault ? "checked" : "") +
          " />" +
          '<span class="pill ' +
          pillCls +
          '" style="min-width:22px;justify-content:center;font-weight:700">' +
          sign +
          "</span>" +
          '<span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="' +
          esc(name) +
          '">' +
          esc(name) +
          "</span>" +
          "</label>"
        );
      }

      function renderDiff(d, scanData) {
        const anyChanges = FormSync.hasChanges(d);
        let html = "";
        if (!anyChanges) {
          html +=
            '<div class="empty-state" style="padding:20px"><p>No differences found. Your catalog is already in sync with the form.</p></div>';
        } else {
          html += '<div style="display:flex;flex-direction:column;gap:12px">';
          [
            ["projects", "Projects"],
            ["skipReasons", "Skip Reasons"],
          ].forEach(function (pair) {
            const key = pair[0],
              label = pair[1];
            const entry = d[key];
            if (entry.skipped) {
              html +=
                '<div class="prefill-item miss"><span class="dot"></span>' +
                esc(label) +
                " — not detected on the scan, keeping current list.</div>";
              return;
            }
            if (!entry.added.length && !entry.removed.length) return;
            html +=
              '<div><div style="font-size:11px;font-weight:600;color:var(--text-2);letter-spacing:.04em;margin-bottom:6px">' +
              esc(label) +
              "</div>";
            html +=
              '<div style="display:flex;flex-direction:column;gap:4px;max-height:180px;overflow-y:auto">';
            entry.added.forEach(function (name) {
              html += row(
                key === "projects" ? "project" : "skip",
                "added",
                name,
                true,
              );
            });
            entry.removed.forEach(function (name) {
              html += row(
                key === "projects" ? "project" : "skip",
                "removed",
                name,
                true,
              );
            });
            html += "</div></div>";
          });
          html += "</div>";
          html +=
            '<div class="settings-note" style="margin-top:10px">Green = new project, yellow = new skip reason, red = removed from form. Uncheck anything you want to keep. Removed items used by a queued or logged task are skipped automatically.</div>';
        }
        preview.innerHTML = html;
        acceptBtn.disabled = !anyChanges;
        currentDiff = d;
        currentScan = scanData;
      }

      parseBtn.addEventListener("click", function () {
        const r = FormSync.parseScan(textarea.value);
        if (!r.ok) {
          toast(r.error, "error", 5200);
          preview.innerHTML =
            '<div class="inline-error" style="margin-top:12px">' +
            esc(r.error) +
            "</div>";
          acceptBtn.disabled = true;
          return;
        }
        const cat = r.data.catalog || {};
        const d = FormSync.diff(
          { projects: PROJECTS.slice(), skipReasons: SKIP_REASONS.slice() },
          {
            projects: cat.projects || [],
            skipReasons: cat.skipReasons || [],
          },
        );
        renderDiff(d, r.data);
      });

      acceptBtn.addEventListener("click", function () {
        if (!currentDiff) return;
        const sel = { projects: false, skipReasons: false };
        preview
          .querySelectorAll('input[type="checkbox"][data-sync-kind]')
          .forEach(function (cb) {
            if (!cb.checked) return;
            if (cb.getAttribute("data-sync-kind") === "project")
              sel.projects = true;
            else sel.skipReasons = true;
          });
        const r = FormSync.apply(currentDiff, sel);
        if (currentScan) FormSync.saveLastScan(currentScan);
        renderCatalogUI();
        FormSync.renderStatus();
        renderQueue();
        let msg =
          "Catalog updated. Added " +
          r.added +
          ", removed " +
          r.removed +
          ".";
        if (r.skipped) msg += " Skipped " + r.skipped + " in use.";
        toast(msg, "success", 3200);
        finish();
      });
      window.setTimeout(function () {
        try {
          textarea.focus();
        } catch (e) { }
      }, 30);
    }

