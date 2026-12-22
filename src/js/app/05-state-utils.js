    // ==========================================================================
    // === SECTION 5: GLOBAL STATE & UTILITIES ===
    // ==========================================================================
    // App State, DOM Cache (el), Date/Time formatters, Escaping, Audio.

    const state = {
      user: null,
      tab: "capture",
      urlInput: "",
      preview: null,
      queue: [],
      selected: new Set(),
      logEntries: [],
      templates: [],
      messages: [],
      filter: { query: "", status: "all", project: "all" },
      dashDate: null,
      dashView: "table",
      dashFilter: "all",
      chartStyle: "polar",
      dashSearch: "",
      dashSearchMode: "today",
      dashRange: "day",
      dashPage: 0,
      dashPageSize: 25,
      dashReason: null,
      selectedUser: null,
      config: {
        userEmail: DEFAULT_EMAIL,
        taskType: DEFAULT_TASK_TYPE,
        maxObjects: DEFAULT_MAX_OBJECTS,
        intervalMinutes: 8,
        dailyGoal: 15,
        prefill: { baseUrl: "", ids: {}, savedAt: null },
        cloudUrl: "",
        cloudPath: "",
        usage: { r: {}, c: [], seeded: false },
        recentProjects: [],
      },
    };
    const el = {};
    let hasUnsavedChanges = false; // Tracks if data needs to be synced
    function cacheDom() {
      [
        "url-input",
        "url-clear",
        "add-task",
        "url-error",
        "preview-slot",
        "queue",
        "queue-rest",
        "up-next",
        "up-next-d",
        "up-next-n",
        "queue-empty",
        "queue-summary",
        "queue-toolbar",
        "select-all",
        "deselect-all",
        "selected-count",
        "mark-selected",
        "clear-queue",
        "session-note",
        "session-recent",
        "session-recalc-now",
        "session-actions",
        "stat-total",
        "stat-submitted",
        "stat-skipped",
        "stat-hour",
        "dash-content",
        "dash-chips",
        "dash-meta",
        "dash-prev",
        "dash-next",
        "dash-date-trigger",
        "dash-date-text",
        "dash-date-nav",
        "dash-export",
        "settings-btn",
        "settings-close",
        "settings-drawer",
        "scrim",
        "cfg-email",
        "cfg-tasktype",
        "cfg-maxobj",
        "cfg-interval",
        "cfg-goal",
        "cfg-prefill-link",
        "cfg-prefill-save",
        "cfg-prefill-clear",
        "prefill-list",
        "cfg-clear-drafts",
        "cfg-clear-all",
        "cfg-restore-log",
        "cfg-export-settings",
        "cfg-copy-settings",
        "cfg-import-settings",
        "cfg-paste-settings",
        "cfg-import-file",
        "cfg-backup-all",
        "cfg-restore-all",
        "quick-templates",
        "cfg-cloud-url",
        "cfg-cloud-path",
        "cfg-drive-autosave",
        "cfg-cloud-save",
        "cfg-cloud-restore",
        "cloud-status",
        "storage-note",
        "storage-status",
        "storage-status-text",
        "toast-stack",
        "modal-root",
        "edit-modal-root",
        "palette-root",
        "theme-toggle",
        "filter-query",
        "filter-status",
        "filter-project",
        "queue-filterbar",
        "templates-list",
        "ambient",
        "amb-canvas",
        "density-picker",
        "perf-picker",
        "email-banner",
        "email-banner-btn",
        "email-banner-dismiss",
        "dash-search-input",
        "dash-search-clear",
        "dash-copy-sheet",
        "chart-style-switcher",
      ].forEach(function (id) {
        el[id] = document.getElementById(id);
      });
    }
    const LI = {
      grip: '<circle cx="9" cy="5" r="1"/><circle cx="9" cy="12" r="1"/><circle cx="9" cy="19" r="1"/><circle cx="15" cy="5" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="15" cy="19" r="1"/>',
      right: '<path d="m9 18 6-6-6-6"/>',
      down: '<path d="m6 9 6 6 6-6"/>',
      more: '<circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/>',
      x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
      up: '<path d="m5 12 7-7 7 7"/><path d="M12 19V5"/>',
      dn: '<path d="M12 5v14"/><path d="m19 12-7 7-7-7"/>',
      edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
      ban: '<circle cx="12" cy="12" r="9"/><path d="m5.6 5.6 12.8 12.8"/>',
      check: '<path d="M20 6 9 17l-5-5"/>',
      ext: '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
      clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
      folder: '<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>',
      film: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M7 3v18M17 3v18M3 8h4M3 16h4M17 8h4M17 16h4"/>',
      box: '<path d="M21 8 12 3 3 8v8l9 5 9-5Z"/><path d="m3.3 7 8.7 5 8.7-5M12 22V12"/>',
      link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
      timer: '<path d="M10 2h4"/><path d="m12 14 3-3"/><circle cx="12" cy="14" r="8"/>',
      copy: '<rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
    };
    function li(n, sz) {
      sz = sz || 14;
      return (
        '<svg width="' +
        sz +
        '" height="' +
        sz +
        '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display:block">' +
        LI[n] +
        "</svg>"
      );
    }
    // v3.58: turn http(s):// and www. text into real links (input must already be escaped)
    function linkify(h) {
      return String(h).replace(/(^|[^\w@/])((?:https?:\/\/|www\.)[^\s<]+)/gi, function (m, pre, u) {
        let tail = ""; const mm = u.match(/(?:[.,;:!?)\]]|&#39;|&quot;|&gt;)+$/);
        if (mm) { tail = mm[0]; u = u.slice(0, u.length - tail.length); }
        if (!/^(?:https?:\/\/|www\.)[^\s.]+\.?[^\s]*/i.test(u) || u.length < 8) return m;
        const href = /^www\./i.test(u) ? "https://" + u : u;
        return pre + '<a class="auto-link" href="' + href + '" target="_blank" rel="noopener noreferrer nofollow">' + u + '</a>' + tail;
      });
    }
    function esc(v) {
      return String(v === null || v === undefined ? "" : v)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
    }
    function uid(p) {
      return (
        (p || "id") +
        "_" +
        Date.now().toString(36) +
        Math.random().toString(36).slice(2, 8)
      );
    }

    const dtfCache = {};
    function partsInTz(ms, opts) {
      const k = JSON.stringify(opts);
      if (!dtfCache[k])
        dtfCache[k] = new Intl.DateTimeFormat(
          "en-US",
          Object.assign({ timeZone: TZ }, opts),
        );
      const out = {};
      dtfCache[k].formatToParts(new Date(ms)).forEach(function (p) {
        out[p.type] = p.value;
      });
      return out;
    }
    function fmtTime12(ms) {
      const p = partsInTz(ms, {
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      });
      return (
        p.hour +
        ":" +
        p.minute +
        " " +
        String(p.dayPeriod || "").toUpperCase()
      );
    }
    function fmtHour12(ms) {
      return partsInTz(ms, { hour: "numeric", hour12: true }).hour;
    }
    function fmtMinute(ms) {
      return partsInTz(ms, { minute: "2-digit" }).minute;
    }
    function fmtAmPm(ms) {
      return String(
        partsInTz(ms, { hour: "numeric", hour12: true }).dayPeriod || "",
      ).toUpperCase();
    }
    function fmtHour24(ms) {
      const p = partsInTz(ms, { hour: "2-digit", hourCycle: "h23" });
      return String(p.hour).padStart(2, "0");
    }
    function tzDateKey(ms) {
      const p = partsInTz(ms, {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      });
      return p.year + "-" + p.month + "-" + p.day;
    }
    function tzDateShort(dateKey) {
      try {
        const parts = dateKey.split("-");
        const ms = Date.parse(
          parts[0] + "-" + parts[1] + "-" + parts[2] + "T12:00:00Z",
        );
        return new Intl.DateTimeFormat("en-GB", {
          timeZone: TZ,
          day: "numeric",
          month: "short",
        }).format(new Date(ms));
      } catch (e) {
        return dateKey;
      }
    }
    function shortUrl(u, max) {
      max = max || 64;
      if (!u) return "";
      let s = u.replace(/^https?:\/\//, "");
      return s.length > max ? s.slice(0, max - 1) + "…" : s;
    }
    function clampInt(v, min, max) {
      let n = parseInt(v, 10);
      if (!isFinite(n)) return min;
      n = Math.trunc(n);
      if (n < min) n = min;
      if (n > max) n = max;
      return n;
    }

    function timeStrToISO(timeStr, dateKey) {
      const parts = String(timeStr || "").split(":");
      if (parts.length < 2) return null;
      const h = parseInt(parts[0], 10);
      const m = parseInt(parts[1], 10);
      if (!isFinite(h) || !isFinite(m) || h < 0 || h > 23 || m < 0 || m > 59)
        return null;
      const dp = partsInTz(Date.now(), {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      });
      if (dateKey && /^\d{4}-\d{2}-\d{2}$/.test(dateKey)) {
        dp.year = dateKey.slice(0, 4);
        dp.month = dateKey.slice(5, 7);
        dp.day = dateKey.slice(8, 10);
      }
      const iso =
        dp.year +
        "-" +
        dp.month +
        "-" +
        dp.day +
        "T" +
        String(h).padStart(2, "0") +
        ":" +
        String(m).padStart(2, "0") +
        ":00+07:00";
      const ms = Date.parse(iso);
      return isFinite(ms) ? new Date(ms).toISOString() : null;
    }
    function isoToTimeStr(iso) {
      if (!iso) return "";
      const ms = Date.parse(iso);
      if (!isFinite(ms)) return "";
      const p = partsInTz(ms, {
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
      });
      return (
        String(p.hour).padStart(2, "0") +
        ":" +
        String(p.minute).padStart(2, "0")
      );
    }

    function parseTaskUrl(raw) {
      const url = String(raw || "").trim();
      if (!url) return { ok: false, error: "Paste a task URL to begin." };
      if (!/^https?:\/\//i.test(url))
        return { ok: false, error: "The URL must start with https://" };
      const idMatch = url.match(/\/id\/(\d+)/);
      if (!idMatch)
        return { ok: false, error: "This doesn't look like a task URL." };
      const taskId = idMatch[1];
      let rawProject = "";
      const queueMatch = url.match(/\/queue\/([^\/?#]+)/);
      if (queueMatch) {
        try {
          rawProject = decodeURIComponent(queueMatch[1]);
        } catch (e) {
          rawProject = queueMatch[1];
        }
      }
      let project = "",
        projectUnknown = false;
      if (rawProject && PROJECTS.indexOf(rawProject) !== -1)
        project = rawProject;
      else projectUnknown = true;
      let frames = "",
        framesAssumed = false,
        framesUnsupported = false,
        rawFrames = null;
      const frameMatch = url.match(/\/frame\/(\d+)/);
      if (frameMatch) rawFrames = parseInt(frameMatch[1], 10);
      else if (queueMatch) {
        const fb = queueMatch[1].match(/(\d+)frames/i);
        if (fb) rawFrames = parseInt(fb[1], 10);
      }

      if (rawFrames === null || isNaN(rawFrames)) {
        frames = "100 Frames";
        framesAssumed = true;
      } else if (rawFrames <= 50) {
        frames = "50 Frames";
      } else if (rawFrames <= 100) {
        frames = "100 Frames";
      } else if (rawFrames <= 200) {
        frames = "200 Frames";
      } else {
        framesUnsupported = true;
      }
      let display = "";
      if (rawProject) {
        const idx = rawProject.indexOf("__");
        display = idx === -1 ? rawProject : rawProject.slice(idx + 2);
        display = display.replace(/@[\d.]+$/, "");
      }
      return {
        ok: true,
        error: "",
        url: url,
        taskId: taskId,
        rawProject: rawProject,
        project: project,
        projectUnknown: projectUnknown,
        display: display,
        frames: frames,
        framesAssumed: framesAssumed,
        framesUnsupported: framesUnsupported,
      };
    }

    function getAnchorEndMs() {
      let max = null;
      for (let i = 0; i < state.logEntries.length; i++) {
        const e = state.logEntries[i];
        if (e.syncStatus === "Voided") continue;
        if (!e.endISO) continue;
        const t = Date.parse(e.endISO);
        if (!isFinite(t)) continue;
        if (max === null || t > max) max = t;
      }
      return max;
    }
    function recalcTimes() {
      const now = Date.now();
      const anchor = getAnchorEndMs();
      let cursor = null;
      const intervalMs =
        clampInt(state.config.intervalMinutes || 8, 1, 120) * 60 * 1000;
      // top card is worked first, so it gets the earliest slot
      for (let i = 0; i < state.queue.length; i++) {
        const t = state.queue[i];
        if (t.frozen && t.startISO && t.endISO) {
          const e = Date.parse(t.endISO);
          if (isFinite(e)) cursor = e;
          continue;
        }
        let start;
        if (cursor !== null) start = cursor;
        else if (anchor !== null && now - anchor < BREAK_MS) start = anchor;
        else start = now - intervalMs;
        t.startISO = new Date(start).toISOString();
        t.endISO = new Date(start + intervalMs).toISOString();
        cursor = start + intervalMs;
      }
    }

    function objectsValue(t) {
      const raw = String(
        t.objects === undefined || t.objects === null ? "" : t.objects,
      ).trim();
      if (raw === "") return { ok: false, n: 0, reason: "empty" };
      if (!/^\d+$/.test(raw))
        return { ok: false, n: 0, reason: "notInteger" };
      const n = Number(raw);
      if (!isFinite(n) || !Number.isInteger(n) || n < 0)
        return { ok: false, n: 0, reason: "notInteger" };
      if (n > state.config.maxObjects)
        return { ok: false, n: n, reason: "tooLarge" };
      return { ok: true, n: n, reason: "" };
    }
    function validateTask(t) {
      const errors = {};
      if (!t.taskId || !/^\d+$/.test(t.taskId))
        errors.taskId = "Task ID must be digits only.";
      if (!t.url) errors.url = "Task Link is required.";
      if (FRAMES.indexOf(t.frames) === -1)
        errors.frames = "Choose a frame count.";
      if (!t.project || PROJECTS.indexOf(t.project) === -1)
        errors.project = "Choose the exact project identifier.";
      if (t.status === "Skipped") {
        if (SKIP_REASONS.indexOf(t.skipReason) === -1)
          errors.skipReason = "Choose a skip explanation.";
      } else if (t.status === "Submitted") {
        const o = objectsValue(t);
        if (!o.ok) {
          errors.objects =
            o.reason === "tooLarge"
              ? "Objects must be " + state.config.maxObjects + " or fewer."
              : "Objects must be a whole number, 0 or more.";
        }
      }
      if (t.comment && t.comment.length > MAX_COMMENT)
        errors.comment = "Comment exceeds " + MAX_COMMENT + " characters.";
      const s = t.startISO ? Date.parse(t.startISO) : NaN,
        e = t.endISO ? Date.parse(t.endISO) : NaN;
      if (!isFinite(s) || !isFinite(e) || e <= s)
        errors.times = "Times are invalid.";
      else if (Math.abs(Date.now() - e) > 24 * 60 * 60 * 1000)
        errors.times = "Times are not within 24 hours of now.";
      return errors;
    }

    function formRows(t) {
      const sMs = t.startISO ? Date.parse(t.startISO) : 0;
      const eMs = t.endISO ? Date.parse(t.endISO) : 0;
      const isSkip = t.status === "Skipped";
      const o = objectsValue(t);
      const emailVal = (state.config.userEmail || "").trim();
      const emailEmpty = !emailVal;
      return [
        {
          key: "email",
          label: "Email",
          value: emailEmpty ? "Not set — click to open Settings" : emailVal,
          isEmptyEmail: emailEmpty,
        },
        { key: "location", label: "Location", value: LOCATION },
        {
          key: "taskId",
          label: "Task ID",
          value: t.taskId || "",
          highlight: true,
        },
        {
          key: "taskLink",
          label: "Task Link",
          value: t.url || "",
          highlight: true,
        },
        { key: "frames", label: "# of Frame", value: t.frames || "" },
        {
          key: "objects",
          label: "# of Objects",
          value: isSkip ? "0" : String(o.ok ? o.n : t.objects || "0"),
        },
        {
          key: "project",
          label: "Project",
          value: t.project || "",
          highlight: true,
        },
        {
          key: "taskType",
          label: "Task Type",
          value: state.config.taskType || DEFAULT_TASK_TYPE,
          locked: true,
        },
        {
          key: "startHour",
          label: "Start Time — hour",
          value: fmtHour12(sMs),
          sub: true,
        },
        {
          key: "startMinute",
          label: "Start Time — minute",
          value: fmtMinute(sMs),
          sub: true,
        },
        {
          key: "startAmPm",
          label: "Start Time — AM/PM",
          value: fmtAmPm(sMs),
          sub: true,
        },
        { key: "startCombined", label: "Start Time", value: fmtTime12(sMs) },
        {
          key: "endHour",
          label: "End Time — hour",
          value: fmtHour12(eMs),
          sub: true,
        },
        {
          key: "endMinute",
          label: "End Time — minute",
          value: fmtMinute(eMs),
          sub: true,
        },
        {
          key: "endAmPm",
          label: "End Time — AM/PM",
          value: fmtAmPm(eMs),
          sub: true,
        },
        { key: "endCombined", label: "End Time", value: fmtTime12(eMs) },
        { key: "status", label: "Task Status", value: t.status },
        {
          key: "skipReason",
          label: "Skip Explanation",
          value: isSkip ? t.skipReason || "" : "",
          disabled: !isSkip,
          note: isSkip ? "" : "Submitted — not copied",
        },
        { key: "comment", label: "Comment", value: t.comment || "" },
      ];
    }
    function copyAllText(t) {
      return formRows(t)
        .map(function (r) {
          return r.label + ": " + r.value;
        })
        .join("\n");
    }
    function buildBookmarkletPayload(t) {
      const sMs = Date.parse(t.startISO),
        eMs = Date.parse(t.endISO);
      const isSkip = t.status === "Skipped";
      const o = objectsValue(t);
      const labels = {
        taskId: "Task ID",
        taskLink: "Task Link",
        location: "Location",
        frames: "# of Frame",
        objects: "# of Objects",
        project: "Project",
        taskType: "Task Type",
        startTime: "Start Time",
        endTime: "End Time",
        status: "Task Status",
        skipExplanation: "Skip Explanation",
        comment: "Comment",
      };
      return {
        __sc3tf: 4,
        _labels: labels,
        taskId: t.taskId,
        taskLink: t.url,
        location: LOCATION,
        frames: t.frames,
        objects: isSkip ? 0 : o.ok ? o.n : 0,
        project: t.project,
        taskType: state.config.taskType || DEFAULT_TASK_TYPE,
        startHour: fmtHour12(sMs),
        startMinute: fmtMinute(sMs),
        startAmPm: fmtAmPm(sMs),
        endHour: fmtHour12(eMs),
        endMinute: fmtMinute(eMs),
        endAmPm: fmtAmPm(eMs),
        status: t.status,
        skipExplanation: isSkip ? t.skipReason || "" : "",
        comment: t.comment || "",
      };
    }

    const PREFILL_SENTINELS = {
      NBO: "location",
      1111: "taskId",
      "https://example.com/task": "taskLink",
      "200 Frames": "frames",
      7777: "objects",
      "Relabel_Yaw_10.9": "project",
      "Review Skip": "taskType",
      Pending: "status",
      Others: "skipExplanation",
      COMMENT: "comment",
    };
    const PREFILL_LABELS = {
      location: "Location",
      taskId: "Task ID",
      taskLink: "Task Link",
      frames: "# of Frame",
      objects: "# of Objects",
      project: "Project",
      taskType: "Task Type",
      startHour: "Start Time (h)",
      startMinute: "Start Time (m)",
      endHour: "End Time (h)",
      endMinute: "End Time (m)",
      status: "Task Status",
      skipExplanation: "Skip Explanation",
      comment: "Comment",
    };
    function parsePrefillLink(link) {
      const raw = String(link || "").trim();
      if (!raw)
        return { ok: false, error: "Paste the pre-filled link first." };
      if (raw.indexOf("https://docs.google.com/forms/") !== 0)
        return { ok: false, error: "That is not a Google Forms link." };
      const q = raw.indexOf("?");
      if (q === -1)
        return { ok: false, error: "The link has no prefill parameters." };
      const baseUrl = raw.slice(0, q);
      let params;
      try {
        params = new URLSearchParams(raw.slice(q + 1));
      } catch (e) {
        return { ok: false, error: "Could not read the link parameters." };
      }
      const groups = {};
      let seen = 0;
      params.forEach(function (value, key) {
        const m = key.match(/^entry\.(\d+)(?:_(hour|minute|ampm))?$/i);
        if (!m) return;
        seen++;
        const id = m[1];
        const sub = m[2] ? m[2].toLowerCase() : "plain";
        if (!groups[id]) groups[id] = {};
        groups[id][sub] = value;
      });
      if (!seen) return { ok: false, error: "No entry.* parameters found." };
      const ids = {};
      Object.keys(groups).forEach(function (id) {
        const g = groups[id];
        if (g.hour !== undefined && g.minute !== undefined) {
          const h = String(g.hour).padStart(2, "0");
          const mi = String(g.minute).padStart(2, "0");
          if (h === "11" && mi === "11" && ids.startHour === undefined) {
            ids.startHour = id;
            ids.startMinute = id;
            return;
          }
          if (h === "12" && mi === "22" && ids.endHour === undefined) {
            ids.endHour = id;
            ids.endMinute = id;
            return;
          }
          return;
        }
        if (g.plain === undefined) return;
        const v = g.plain;
        const field = PREFILL_SENTINELS[v];
        if (field && ids[field] === undefined) ids[field] = id;
      });
      const found = Object.keys(ids);
      const expected = Object.keys(PREFILL_LABELS);
      const missing = expected.filter(function (k) {
        return found.indexOf(k) === -1;
      });
      if (!found.length)
        return {
          ok: false,
          error: "None of the sentinel values were recognised.",
        };
      return {
        ok: true,
        baseUrl: baseUrl,
        ids: ids,
        found: found,
        missing: missing,
      };
    }
    function buildPrefillUrl(t) {
      const p = state.config.prefill || { baseUrl: "", ids: {} };
      let ids = p.ids || {};
      let baseUrl = p.baseUrl;

      // If manual prefill is not set, check the Phase 2 scan data
      if (!baseUrl || Object.keys(ids).length === 0) {
        const last = FormSync.getLastScan();
        if (last && last.entryIds && Object.keys(last.entryIds).length > 0) {
          ids = last.entryIds;
          baseUrl = FORM_URL;
        }
      }
      if (!baseUrl || Object.keys(ids).length === 0) return null;

      const params = new URLSearchParams();
      params.set("usp", "pp_url");
      function set(f, v) {
        const id = ids[f];
        if (!id) return;
        params.set("entry." + id, v);
      }
      const isSkip = t.status === "Skipped";
      const o = objectsValue(t);
      set("location", LOCATION);
      set("taskId", t.taskId || "");
      set("taskLink", t.url || "");
      set("frames", t.frames || "");
      set("objects", isSkip ? "0" : String(o.ok ? o.n : 0));
      set("project", t.project || "");
      set("taskType", state.config.taskType || DEFAULT_TASK_TYPE);
      set("status", t.status);
      if (t.startISO) {
        const sMs = Date.parse(t.startISO);
        set("startHour", fmtHour24(sMs));
        set("startMinute", fmtMinute(sMs));
      }
      if (t.endISO) {
        const eMs = Date.parse(t.endISO);
        set("endHour", fmtHour24(eMs));
        set("endMinute", fmtMinute(eMs));
      }
      if (isSkip) set("skipExplanation", t.skipReason || "");
      if (t.comment) set("comment", t.comment);
      return baseUrl + "?" + params.toString();
    }

    let activeToasts = [];
    function toast(message, type, ms, undoFn) {
      // v6.18: the same notice already on screen? Restart it instead of stacking a copy.
      const same = !undoFn && activeToasts.find(function (n) { return n._msg === String(message) && !n._undo; });
      if (same && same._again) { same._again(); return; }
      const node = document.createElement("div");
      node.className = "toast " + (type || "info");
      node.setAttribute("role", type === "error" ? "alert" : "status");
      node.innerHTML =
        '<span class="t-dot" aria-hidden="true"></span><span class="t-msg">' +
        esc(message) +
        "</span>" +
        (undoFn
          ? '<button class="toast-undo" type="button">Undo</button>'
          : "");
      const life = ms || (type === "error" ? 5200 : 3000);
      node.style.setProperty('--toast-duration', `${life}ms`);
      
      el["toast-stack"].appendChild(node);
      activeToasts.push(node);
      let dismissed = false;
      function dismiss() {
        if (dismissed) return;
        dismissed = true;
        activeToasts = activeToasts.filter(function (n) {
          return n !== node;
        });
        node.classList.add("out");
        window.setTimeout(function () {
          if (node.parentNode) node.parentNode.removeChild(node);
        }, 220);
      }
      const undoBtn = node.querySelector(".toast-undo");
      if (undoBtn && undoFn) {
        undoBtn.addEventListener("click", function (e) {
          e.stopPropagation();
          try {
            undoFn();
          } catch (err) {
            console.error("[SC3] undo failed:", err);
          }
          toast("Undone.", "info", 1400);
          dismiss();
        });
      }
      node.addEventListener("click", function (e) {
        if (e.target.closest(".toast-undo")) return;
        dismiss();
      });
      let lifeT = window.setTimeout(dismiss, life);
      node._dismiss = dismiss; node._msg = String(message); node._undo = !!undoFn;
      node._again = function () {
        window.clearTimeout(lifeT); lifeT = window.setTimeout(dismiss, life);
        node.classList.remove("again"); void node.offsetWidth; node.classList.add("again");
      };
    }
    function dismissAllToasts() {
      const snapshot = activeToasts.slice();
      snapshot.forEach(function (n) {
        if (n._dismiss) n._dismiss();
      });
    }

    window.AuraConfirm = function (o) { return confirmDialog(o); };
    function confirmDialog(opts) {
      return new Promise(function (resolve) {
        const root = el["modal-root"];
        root.hidden = false;
        root.innerHTML =
          '<div class="modal-overlay" data-overlay><div class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">' +
          '<h2 class="modal-title" id="modal-title">' +
          esc(opts.title || "Are you sure?") +
          "</h2>" +
          '<p class="modal-msg">' +
          esc(opts.message || "") +
          "</p>" +
          '<div class="modal-actions">' +
          '<button class="btn ghost" type="button" data-cancel>Cancel</button>' +
          '<button class="btn ' +
          (opts.danger ? "danger" : "primary") +
          '" type="button" data-confirm>' +
          esc(opts.confirmLabel || "Confirm") +
          "</button>" +
          "</div></div></div>";
        const overlay = root.querySelector("[data-overlay]");
        const confirmBtn = root.querySelector("[data-confirm]");
        function finish(v) {
          document.removeEventListener("keydown", onKey);
          root.hidden = true;
          root.innerHTML = "";
          resolve(v);
        }
        function onKey(e) {
          if (e.key === "Escape") finish(false);
        }
        confirmBtn.addEventListener("click", function () {
          finish(true);
        });
        root
          .querySelector("[data-cancel]")
          .addEventListener("click", function () {
            finish(false);
          });
        overlay.addEventListener("click", function (e) {
          if (e.target === overlay) finish(false);
        });
        document.addEventListener("keydown", onKey);
        confirmBtn.focus();
      });
    }

    function copyViaExecCommand(text) {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.top = "-1000px";
      ta.style.left = "-1000px";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      ta.setSelectionRange(0, ta.value.length);
      let ok = false;
      try {
        ok = document.execCommand("copy");
      } catch (e) {
        ok = false;
      }
      document.body.removeChild(ta);
      return ok;
    }
    async function copyText(text) {
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(text);
          return true;
        }
      } catch (e) { }
      try {
        return copyViaExecCommand(text);
      } catch (e) {
        return false;
      }
    }
    async function copyWithFeedback(btn, text, taskId) {
      const ok = await copyText(text);
      const row = btn.closest(".copy-row");

      if (ok && row) {
        row.classList.remove("copied-flash");
        void row.offsetWidth;
        row.classList.add("copied-flash");

        const check = document.createElement("div");
        check.className = "float-check";
        check.innerHTML =
          '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>';
        row.appendChild(check);
        setTimeout(() => {
          if (check.parentNode) check.parentNode.removeChild(check);
        }, 800);
      }

      const original = btn.textContent;
      btn.classList.remove("copied", "failed");
      btn.classList.add(ok ? "copied" : "failed");
      btn.textContent = ok ? "Copied" : "Failed";
      window.setTimeout(function () {
        btn.classList.remove("copied", "failed");
        btn.textContent = original;
      }, 1300);

      if (!ok) {
        toast("Copy failed. Select and copy manually.", "error");
        return false;
      }
      if (taskId) markCopied(taskId, true);
      return true;
    }

    function createTaskFromPreview(p) {
      return {
        id: uid("qt"),
        url: p.url,
        taskId: p.taskId,
        frames: p.framesUnsupported ? "" : p.frames,
        framesAssumed: !!p.framesAssumed,
        framesUnsupported: !!p.framesUnsupported,
        project: p.project || "",
        projectUnknown: !!p.projectUnknown,
        rawProject: p.rawProject || "",
        display: p.display || "",
        status: "Submitted",
        objects: "0",
        skipReason: "",
        comment: "",
        commentOpen: false,
        startISO: null,
        endISO: null,
        frozen: false,
        workflow: "queued",
        collapsed: false,
        editingUrl: false,
        urlDraft: "",
        editingTimes: false,
        startDraft: "",
        endDraft: "",
        copyOpen: false,
        inflight: false,
        errors: {},
        createdAt: Date.now(),
      };
    }
    function queueHasTaskId(id) {
      return state.queue.some(function (t) {
        return t.taskId === id;
      });
    }
    function loggedTodayHasTaskId(id) {
      const today = tzDateKey(Date.now());
      return state.logEntries.some(function (e) {
        return (
          e.taskId === id &&
          e.currentDate === today &&
          e.syncStatus !== "Voided"
        );
      });
    }

    function loadTemplates() {
      const d = Store.get(STORAGE_KEYS.templates, null);
      state.templates = d && Array.isArray(d.list) ? d.list : [];
    }
    function persistTemplates() {
      Store.set(STORAGE_KEYS.templates, { v: 3, list: state.templates });
    }
    function promptDialog(opts) {
      return new Promise(function (resolve) {
        const root = el["modal-root"];
        root.hidden = false;
        root.innerHTML =
          '<div class="modal-overlay" data-overlay><div class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">' +
          '<h2 class="modal-title" id="modal-title">' +
          esc(opts.title || "Enter a value") +
          "</h2>" +
          '<p class="modal-msg">' +
          esc(opts.message || "") +
          "</p>" +
          '<input class="text-input" id="prompt-dialog-input" type="text" maxlength="60" autocomplete="off" style="margin-bottom:18px" value="' +
          esc(opts.value || "") +
          '" />' +
          '<div class="modal-actions"><button class="btn ghost" type="button" data-cancel>Cancel</button><button class="btn primary" type="button" data-confirm>' +
          esc(opts.confirmLabel || "Save") +
          "</button></div></div></div>";
        const input = root.querySelector("#prompt-dialog-input");
        const overlay = root.querySelector("[data-overlay]");
        function finish(v) {
          document.removeEventListener("keydown", onKey);
          root.hidden = true;
          root.innerHTML = "";
          resolve(v);
        }
        function submit() {
          const v = input.value.trim();
          finish(v ? v : null);
        }
        function onKey(e) {
          if (e.key === "Escape") finish(null);
          else if (e.key === "Enter" && document.activeElement === input) {
            e.preventDefault();
            submit();
          }
        }
        root
          .querySelector("[data-confirm]")
          .addEventListener("click", submit);
        root
          .querySelector("[data-cancel]")
          .addEventListener("click", function () {
            finish(null);
          });
        overlay.addEventListener("click", function (e) {
          if (e.target === overlay) finish(null);
        });
        document.addEventListener("keydown", onKey);
        window.setTimeout(function () {
          try {
            input.focus();
            input.select();
          } catch (e) { }
        }, 30);
      });
    }
    async function saveTemplateFromTask(t) {
      const name = await promptDialog({
        title: "Save as template",
        message:
          "Name this template to reuse its project, frames and status.",
        value: (t.display || t.project || "Template").slice(0, 40),
        confirmLabel: "Save template",
      });
      if (!name) return;
      const tpl = {
        id: uid("tpl"),
        name: name.trim().slice(0, 60),
        project: t.project || "",
        frames: t.frames || "",
        status: t.status || "Submitted",
        skipReason: t.skipReason || "",
        createdAt: Date.now(),
      };
      state.templates.push(tpl);
      persistTemplates();
      renderTemplatesUi();
      renderQueue();
      toast('Template "' + tpl.name + '" saved.', "success");
    }
    function applyTemplateToTask(taskId, templateId) {
      const t = state.queue.find(function (x) {
        return x.id === taskId;
      });
      const tpl = state.templates.find(function (x) {
        return x.id === templateId;
      });
      if (!t || !tpl) return;
      if (tpl.project) {
        t.project = tpl.project;
        bumpRecentProject(tpl.project);
      }
      if (tpl.frames) t.frames = tpl.frames;
      if (tpl.status) t.status = tpl.status;
      if (tpl.status === "Skipped" && tpl.skipReason)
        t.skipReason = tpl.skipReason;
      t.projectUnknown = false;
      delete t.errors.project;
      delete t.errors.frames;
      delete t.errors.skipReason;
      persistDrafts();
      renderQueue();
      toast('Applied "' + tpl.name + '".', "info", 1800);
    }
    function deleteTemplate(id) {
      state.templates = state.templates.filter(function (x) {
        return x.id !== id;
      });
      persistTemplates();
      renderTemplatesUi();
      renderQueue();
    }
    function renderTemplatesUi() {
      const list = el["templates-list"];
      if (!list) return;
      if (!state.templates.length) {
        list.innerHTML =
          '<div class="prefill-item miss"><span class="dot"></span>No templates yet.</div>';
        return;
      }
      list.innerHTML = state.templates
        .map(function (tpl) {
          return (
            '<div class="prefill-item ok" style="justify-content:space-between">' +
            '<span style="display:flex;align-items:center;gap:8px;min-width:0"><span class="dot"></span><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' +
            esc(tpl.name) +
            "</span></span>" +
            '<button class="btn ghost tiny danger-text" type="button" data-action="del-template" data-id="' +
            esc(tpl.id) +
            '" style="min-height:22px;padding:2px 6px">Remove</button></div>'
          );
        })
        .join("");
      list
        .querySelectorAll('[data-action="del-template"]')
        .forEach(function (btn) {
          btn.addEventListener("click", function () {
            deleteTemplate(btn.getAttribute("data-id"));
          });
        });
    }

    function filteredQueue() {
      const f = state.filter;
      const q = f.query.trim().toLowerCase();
      return state.queue.filter(function (t) {
        if (f.status !== "all" && t.status !== f.status) return false;
        if (f.project !== "all" && t.project !== f.project) return false;
        if (!q) return true;
        return (
          (t.taskId || "").toLowerCase().includes(q) ||
          (t.project || "").toLowerCase().includes(q) ||
          (t.display || "").toLowerCase().includes(q) ||
          (t.comment || "").toLowerCase().includes(q) ||
          (t.rawProject || "").toLowerCase().includes(q)
        );
      });
    }
    function populateProjectFilter() {
      const sel = el["filter-project"];
      if (!sel) return;
      const current = state.filter.project;
      const seen = new Set();
      state.queue.forEach(function (t) {
        if (t.project) seen.add(t.project);
      });
      const projects = Array.from(seen).sort();
      sel.innerHTML =
        '<option value="all">All projects</option>' +
        projects
          .map(function (p) {
            return (
              '<option value="' +
              esc(p) +
              '"' +
              (current === p ? " selected" : "") +
              ">" +
              esc(p.length > 48 ? p.slice(0, 47) + "…" : p) +
              "</option>"
            );
          })
          .join("");
    }

