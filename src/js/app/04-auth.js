    // ==========================================================================
    // === SECTION 4: AUTH & USER SESSION ===
    // ==========================================================================
    // SessionTracker, FolderSync, Auth Flow (Google), handleSignOut.

    const SessionTracker = (function () {
      let activeTimeMs = 0;
      let idleTimeMs = 0;
      let lastTick = Date.now();
      let isIdle = false;
      let idleTimeout = null;

      // Sync interval (every 5 mins)
      let syncInterval = null;

      function resetIdleTimer() {
        if (isIdle) {
          isIdle = false;
        }
        clearTimeout(idleTimeout);
        // If no mouse movement for 2 minutes, user is considered idle
        idleTimeout = setTimeout(() => {
          isIdle = true;
        }, 120000);
      }

      function tick() {
        const now = Date.now();
        const diff = now - lastTick;
        // Cap diff to avoid huge jumps if computer sleeps
        const safeDiff = diff < 60000 ? diff : 60000;

        if (document.hidden) {
          // Tab is hidden, count as idle
          idleTimeMs += safeDiff;
        } else if (isIdle) {
          idleTimeMs += safeDiff;
        } else {
          activeTimeMs += safeDiff;
        }
        lastTick = now;
      }

      function start() {
        lastTick = Date.now();
        resetIdleTimer();

        // Listen for activity
        window.addEventListener("mousemove", resetIdleTimer);
        window.addEventListener("keydown", resetIdleTimer);
        window.addEventListener("click", resetIdleTimer);
        window.addEventListener("scroll", resetIdleTimer);

        // Handle tab visibility
        document.addEventListener("visibilitychange", () => {
          tick();
          lastTick = Date.now();
          if (document.hidden) isIdle = true;
          else resetIdleTimer();
        });

        setInterval(tick, 10000); // Tick every 10s

        // Sync to Firebase every 5 minutes
        syncInterval = setInterval(syncTime, 5 * 60 * 1000);
        window.addEventListener("pagehide", function () { tick(); syncTime(); });
      }

      function syncTime() {
        if (!state.user || !state.user.email) return;
        if (activeTimeMs < 60000 && idleTimeMs < 60000) return; // Don't sync if less than 1 min

        const today = tzDateKey(Date.now());
        const docId = state.user.email + "_" + today;

        // BUG FIX: Only reset the timers if BOTH Firebase writes succeed
        Promise.all([
          // 1. Update Daily Log
          db.collection("dailyLogs").doc(docId).set({
            email: state.user.email,
            date: today,
            activeTimeMs: firebase.firestore.FieldValue.increment(activeTimeMs),
            idleTimeMs: firebase.firestore.FieldValue.increment(idleTimeMs),
            lastActive: firebase.firestore.FieldValue.serverTimestamp(),
          }, { merge: true }),

          // 2. Update Lifetime User Profile (Also fixes the "Unknown" user bug!)
          db.collection("users").doc(state.user.email).set({
            email: state.user.email,
            picture: state.user.picture || null,
            name: state.user.name || state.user.email,
            totalActiveMs: firebase.firestore.FieldValue.increment(activeTimeMs),
            totalIdleMs: firebase.firestore.FieldValue.increment(idleTimeMs),
            lastSeen: firebase.firestore.FieldValue.serverTimestamp(),
          }, { merge: true })
        ])
        .then(() => {
          // Only reset the counters if the database actually saved them
          activeTimeMs = 0;
          idleTimeMs = 0;
        })
        .catch(err => {
          console.warn("Timer sync failed, will retry next cycle:", err);
          // Note: we don't reset the timers here, so it tries again next time
        });
      }

      return { start, syncTime };
    })();

    const FolderSync = (function () {
      const DB_NAME = "sc3tf_folder_db";
      const STORE_NAME = "handles";
      let db;
      let dirHandle = null;

      async function initDB() {
        return new Promise((resolve, reject) => {
          const req = indexedDB.open(DB_NAME, 1);
          req.onupgradeneeded = (e) =>
            e.target.result.createObjectStore(STORE_NAME);
          req.onsuccess = (e) => {
            db = e.target.result;
            resolve();
          };
          req.onerror = (e) => reject(e.target.error);
        });
      }

      async function getHandle() {
        if (!db) await initDB();
        return new Promise((resolve, reject) => {
          const tx = db.transaction(STORE_NAME, "readonly");
          const req = tx.objectStore(STORE_NAME).get("dirHandle");
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => reject(req.error);
        });
      }

      async function setHandle(handle) {
        if (!db) await initDB();
        return new Promise((resolve, reject) => {
          const tx = db.transaction(STORE_NAME, "readwrite");
          tx.objectStore(STORE_NAME).put(handle, "dirHandle");
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
        });
      }

      async function removeHandle() {
        if (!db) await initDB();
        return new Promise((resolve, reject) => {
          const tx = db.transaction(STORE_NAME, "readwrite");
          tx.objectStore(STORE_NAME).delete("dirHandle");
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
        });
      }

      async function init() {
        try {
          dirHandle = await getHandle();
        } catch (e) {
          console.warn("Failed to load folder handle", e);
        }
      }

      async function connectFolder() {
        if (!window.showDirectoryPicker) {
          toast("Your browser does not support folder linking.", "error");
          return false;
        }
        try {
          dirHandle = await window.showDirectoryPicker({ mode: "readwrite" });
          await setHandle(dirHandle);
          toast("Folder connected.", "success");
          return true;
        } catch (e) {
          if (e.name !== "AbortError")
            toast("Could not link folder: " + e.message, "error");
          return false;
        }
      }

      async function saveToFolder() {
        if (!dirHandle) {
          const linked = await connectFolder();
          if (!linked) return;
        }
        try {
          const payload = JSON.stringify({
            _sc3fullbackup: true,
            version: 1,
            config: state.config,
            drafts: state.queue,
            queueTomb: tombGet(),
            log: state.logEntries,
            templates: state.templates,
          });
          const fileHandle = await dirHandle.getFileHandle(
            "sc3_backup.json",
            { create: true },
          );
          const writable = await fileHandle.createWritable();
          await writable.write(payload);
          await writable.close();
          Store.set("sc3tf.lastBackup", Date.now());
          toast("Backup saved to folder.", "success");
        } catch (e) {
          toast("Failed to save to folder: " + e.message, "error");
          if (e.name === "NotAllowedError") {
            dirHandle = null;
            await removeHandle();
          }
        }
      }

      async function loadFromFolder() {
        if (!dirHandle) {
          const linked = await connectFolder();
          if (!linked) return;
        }
        try {
          const fileHandle = await dirHandle.getFileHandle("sc3_backup.json");
          const file = await fileHandle.getFile();
          const text = await file.text();
          const data = JSON.parse(text);

          if (!data._sc3fullbackup)
            throw new Error("Not a valid backup file.");

          const yes = await confirmDialog({
            title: "Restore from folder?",
            message: "This will replace your current data.",
            confirmLabel: "Restore",
            danger: true,
          });
          if (!yes) return;

          if (data.config) state.config = normalizeConfig(data.config);
          if (data.drafts) {
            Store.set(STORAGE_KEYS.drafts, {
              v: 3,
              tasks: data.drafts,
              savedAt: new Date().toISOString(),
            });
            loadDrafts();
          }
          if (data.log) {
            state.logEntries = data.log;
            persistLog();
          }
          if (data.templates) {
            state.templates = data.templates;
            persistTemplates();
          }

          recalcTimes();
          persistConfig();
          persistDrafts();
          renderQueue();
          renderDashboard();
          renderSessionNote();
          renderTemplatesUi();
          toast("Restored from folder.", "success");
        } catch (e) {
          if (e.name === "NotFoundError")
            toast("No backup file found in folder.", "error");
          else toast("Failed to load: " + e.message, "error");
        }
      }

      async function unlink() {
        dirHandle = null;
        await removeHandle();
        toast("Folder unlinked.", "info");
      }

      return { init, saveToFolder, loadFromFolder, unlink };
    })();

