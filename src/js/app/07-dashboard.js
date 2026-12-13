    // ==========================================================================
    // === SECTION 7: DASHBOARD & CHARTS ===
    // ==========================================================================
    // Heatmap, Radar/Mesh/Polar Charts, Log History, Calendar.

    function setStatDelta(valId, cur, prev, cmp, upGood) {
      const v = document.getElementById(valId);
      if (!v) return;
      let dl = v.parentNode.querySelector(".stat-delta");
      if (!dl) { dl = document.createElement("div"); dl.className = "stat-delta"; v.parentNode.appendChild(dl); }
      if (prev === null || prev === undefined || (!cur && !prev) || prev === 0) { dl.textContent = ""; dl.removeAttribute("data-tone"); return; }
      const diff = Math.round((cur - prev) * 10) / 10;
      dl.textContent = (diff > 0 ? "+" + diff : diff < 0 ? "−" + Math.abs(diff) : "±0") + " vs " + cmp;
      dl.setAttribute("data-tone", diff === 0 ? "flat" : (diff > 0) === upGood ? "good" : "bad");
    }

    function renderDashboard() {
      const b = dashBounds();
      const isAllMode = b.r !== "day";
      const live = state.logEntries.filter(function (e) { return e.syncStatus !== "Voided"; });
      const targetEntries = b.r === "all" ? live : live.filter(function (e) { return inDashRange(e, b); });
      const prevEntries = b.prev ? live.filter(function (e) { return e.currentDate >= b.prev.start && e.currentDate <= b.prev.end; }) : null;
      const cnt = function (arr, st) { return arr.filter(function (e) { return e.status === st; }).length; };
      const nSub = cnt(targetEntries, "Submitted"), nSkip = cnt(targetEntries, "Skipped");

      const tl = document.getElementById("stat-total-label");
      if (tl) tl.textContent = b.r === "all" ? "Tasks logged · all time" : "Tasks logged " + (b.noun === "today" || b.noun.indexOf("this") === 0 ? b.noun : "on " + b.noun);
      animateNumber(el["stat-total"], targetEntries.length);
      animateNumber(el["stat-submitted"], nSub);
      animateNumber(el["stat-skipped"], nSkip);
      setStatDelta("stat-total", targetEntries.length, prevEntries ? prevEntries.length : null, b.cmp, true);
      setStatDelta("stat-submitted", nSub, prevEntries ? cnt(prevEntries, "Submitted") : null, b.cmp, true);
      setStatDelta("stat-skipped", nSkip, prevEntries ? cnt(prevEntries, "Skipped") : null, b.cmp, false);

      const hl = document.getElementById("stat-hour-label"), hv = el["stat-hour"];
      if (b.r === "day" && b.isToday) {
        if (hl) hl.textContent = "Last hour";
        const hourAgo = Date.now() - 60 * 60 * 1000;
        animateNumber(hv, targetEntries.filter(function (e) { return e.loggedAtISO && Date.parse(e.loggedAtISO) > hourAgo; }).length);
        setStatDelta("stat-hour", 0, null, "", true);
      } else if (b.r === "day") {
        if (hl) hl.textContent = "Skip rate";
        hv.textContent = targetEntries.length ? Math.round((nSkip / targetEntries.length) * 100) + "%" : "0%";
        setStatDelta("stat-hour", 0, null, "", true);
      } else {
        if (hl) hl.textContent = "Daily average";
        const days = {};
        targetEntries.forEach(function (e) { days[e.currentDate] = 1; });
        const nd = Object.keys(days).length;
        const avg = nd ? Math.round((targetEntries.length / nd) * 10) / 10 : 0;
        hv.textContent = String(avg);
        let pAvg = null;
        if (prevEntries) {
          const pd = {};
          prevEntries.forEach(function (e) { pd[e.currentDate] = 1; });
          const pn = Object.keys(pd).length;
          pAvg = pn ? Math.round((prevEntries.length / pn) * 10) / 10 : null;
        }
        setStatDelta("stat-hour", avg, pAvg, b.cmp, true);
      }

      // range bar
      document.querySelectorAll("[data-range]").forEach(function (btn) {
        btn.setAttribute("aria-pressed", String(btn.getAttribute("data-range") === b.r));
      });
      const _db = document.querySelector('[data-range="day"]');
      if (_db) _db.textContent = b.r === "day" && !b.isToday ? b.short : "Today";
      const rm = document.getElementById("dash-range-meta");
      if (rm) {
        rm.textContent =
          b.r === "day" ? dkFmt(b.start, { weekday: "short", month: "short", day: "numeric", year: "numeric" })
            : b.r === "week" ? dkFmt(b.start, { month: "short", day: "numeric" }) + " – " + dkFmt(b.end, { month: "short", day: "numeric" })
              : b.r === "month" ? dkFmt(b.start, { month: "long", year: "numeric" })
                : (live.length ? "Since " + dkFmt(live.reduce(function (m, e) { return e.currentDate < m ? e.currentDate : m; }, "9999-99-99"), { month: "short", day: "numeric", year: "numeric" }) : "No history yet");
      }

      el["dash-date-nav"].setAttribute("data-disabled", String(isAllMode));
      const targetDateObj = new Date(
        (state.dashDate || tzDateKey(Date.now())) + "T12:00:00Z",
      );
      const dateText = new Intl.DateTimeFormat("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        timeZone: TZ,
      }).format(targetDateObj);
      if (el["dash-date-text"])
        el["dash-date-text"].textContent = isAllMode ? b.short : dateText;

      if (el["dash-search-input"].value !== state.dashSearch)
        el["dash-search-input"].value = state.dashSearch;
      el["dash-search-clear"].hidden = state.dashSearch.length === 0;
      document.querySelectorAll("[data-search-mode]").forEach(function (btn) {
        btn.setAttribute(
          "aria-pressed",
          String(
            btn.getAttribute("data-search-mode") === state.dashSearchMode,
          ),
        );
      });

      const base = getDashboardEntries();
      const searched = applyDashSearch(base);
      const allFiltered = applyDashFilter(searched);
      const sig = [state.dashRange, state.dashDate, state.dashFilter, state.dashReason, state.dashSearch, state.dashPageSize].join("|");
      if (state._dashSig !== undefined && sig !== state._dashSig) state.dashPage = 0;
      state._dashSig = sig;
      const pg = dashPageInfo(allFiltered.length);
      const filtered = allFiltered.slice(pg.from, pg.to);

      const scopeEntries = getDashboardEntries();
      const chipCounts = {
        all: scopeEntries.filter(function (e) { return e.syncStatus !== "Voided"; }).length,
        Submitted: scopeEntries.filter(function (e) {
          return e.status === "Submitted" && e.syncStatus !== "Voided";
        }).length,
        Skipped: scopeEntries.filter(function (e) {
          return e.status === "Skipped" && e.syncStatus !== "Voided";
        }).length,
        Voided: scopeEntries.filter(function (e) {
          return e.syncStatus === "Voided";
        }).length,
      };
      el["dash-chips"].innerHTML = ["all", "Submitted", "Skipped", "Voided"]
        .map(function (f) {
          const label = f === "all" ? "All" : f;
          const isActive = state.dashFilter === f;
          return (
            '<button class="chip' +
            (isActive ? " active" : "") +
            '" type="button" data-chip="' +
            f +
            '" aria-pressed="' +
            isActive +
            '">' +
            label +
            ' <span style="opacity:.65;font-weight:400">(' +
            chipCounts[f] +
            ")</span></button>"
          );
        })
        .join("") +
        (state.dashReason ? '<button class="chip active reason-f" type="button" data-reason-clear title="Clear reason filter">' + esc(aliasLabel(state.dashReason, 28)) + ' <span aria-hidden="true">×</span></button>' : "") +
        (state.dashReason || state.dashSearch.trim() || state.dashFilter !== "all" ? '<button class="chip clear-all" type="button" data-clear-all>Clear filters</button>' : "");

      const content = el["dash-content"];
      const isSearching = state.dashSearch.trim().length > 0;

      if (!filtered.length) {
        let msg;
        if (isSearching) {
          msg =
            "<p>No entries match &ldquo;" +
            esc(state.dashSearch) +
            "&rdquo; " + (b.r === "all" ? "in any date" : b.r === "day" ? "on this day" : b.noun) +
            ".</p>" + (b.r !== "all" ? '<p style="margin-top:8px"><button class="btn ghost tiny" type="button" data-action="search-all">Search all time</button></p>' : "");
        } else if (isAllMode) {
          msg =
            '<p>No log entries yet.</p><p style="margin-top:6px">Start by pasting a URL on the Capture tab.</p>';
        } else {
          msg =
            "<p>No tasks logged " + (b.r === "day" ? "on this date" : b.noun) +
            (state.dashFilter !== "all" ? " for this filter" : "") +
            '.</p><p style="margin-top:6px">Use <strong>Mark logged</strong> on a queued task.</p>';
        }
        state._dashHadRows = false;
        content.innerHTML =
          '<div class="empty-state">' +
          '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="M18 17V9M13 17V5M8 17v-3"/></svg>' +
          msg +
          "</div>";
      } else {
        const showDate = isAllMode;
        let html;
        if (state.dashView === "table") html = renderDashList(filtered, showDate, false);
        else if (state.dashView === "cards") html = renderDashCards(filtered, showDate);
        else if (state.dashView === "compact") html = renderDashCompact(filtered, showDate);
        else html = renderDashTimeline(filtered, showDate);
        const mode = state._dashHadRows ? (state._dashLastView !== state.dashView ? "view" : "data") : null;
        dashSwap(content, html, mode);
        state._dashHadRows = true;
        state._dashLastView = state.dashView;
      }

      el["dash-meta"].textContent =
        (allFiltered.length > filtered.length
          ? "Showing " + (pg.from + 1) + "–" + pg.to + " of " + allFiltered.length.toLocaleString()
          : filtered.length.toLocaleString()) +
        (allFiltered.length === 1 ? " entry" : " entries") +
        (isAllMode ? " · " + b.short.toLowerCase() : "");
      renderDashPager(allFiltered.length, pg);

      renderHeatmapAndRadar(targetEntries);
    }

    function entryStatusPill(e) {
      const voided = e.syncStatus === "Voided";
      const statusCls = e.status === "Skipped" ? "skipped" : "submitted";
      const logCls = voided ? "voided" : "logged";
      const logIcon = voided
        ? '<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>'
        : '<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>';
      return {
        voided: voided,
        statusCls: statusCls,
        logCls: logCls,
        logIcon: logIcon,
      };
    }
    // ===== Log history rows (v3.10): one line per row, details on hover =====
    function entryActions(e) {
      // Icon buttons keep their space (hidden until hover/focus) so nothing shifts.
      if (e.syncStatus === "Voided") return "";
      const id = esc(e.entryId);
      return (
        '<button class="ico-act" type="button" data-action="copy-fill" data-entry="' + id + '" aria-label="Copy for AuraFill" data-tip="Copy for AuraFill">' + li("copy", 14) + "</button>" +
        (/^https?:\/\//i.test(e.taskLink || "") ? '<button class="ico-act" type="button" data-action="open-link" data-entry="' + id + '" aria-label="Open task" data-tip="Open task">' + li("ext", 14) + "</button>" : "") +
        '<button class="ico-act" type="button" data-action="edit" data-entry="' + id + '" aria-label="Task details" data-tip="Details">' + li("edit", 14) + "</button>" +
        '<button class="ico-act danger" type="button" data-action="void" data-entry="' + id + '" aria-label="Void entry" data-tip="Void">' + li("ban", 14) + "</button>"
      );
    }
    function entryDuration(e) {
      const s = Date.parse(e.startISO), en = Date.parse(e.endISO);
      if (!isFinite(s) || !isFinite(en) || en < s) return "";
      const m = Math.round((en - s) / 60000);
      return m < 1 ? "<1m" : m < 60 ? m + "m" : Math.floor(m / 60) + "h " + (m % 60) + "m";
    }
    function entryTipText(e) {
      const l = [];
      if (e.project) l.push(e.project);
      const b = [];
      if (e.frames) b.push(e.frames);
      if (e.status !== "Skipped") b.push((e.objects || 0) + " obj");
      if (b.length) l.push(b.join(" · "));
      const d = entryDuration(e);
      if (e.startTime || e.endTime) l.push((e.startTime || "") + " → " + (e.endTime || "") + (d ? " · " + d : ""));
      return l.join("\n");
    }
    function reasonChipHtml(e) {
      if (e.status !== "Skipped") return "";
      const voided = e.syncStatus === "Voided";
      const r = e.skipExplanation || "No reason";
      return '<button type="button" class="rs-chip' + (voided ? " ro" : "") + '" ' +
        (voided ? "disabled " : 'data-action="edit-reason" data-entry="' + esc(e.entryId) + '" ') +
        'data-tip="' + esc(r + (voided ? "" : "\nClick to change")) + '"><i class="rdot" data-c="' + reasonCat(r) + '"></i><span>' + esc(aliasLabel(r, 26)) + "</span></button>";
    }
    function commentHtml(e) {
      const voided = e.syncStatus === "Voided";
      const c = (e.comment || "").trim();
      if (c)
        return '<span class="rs-comment" ' + (voided ? "" : 'data-action="edit-comment" data-entry="' + esc(e.entryId) + '" ') + 'data-tip="' + esc(c) + '" data-tip-ov="1">' + esc(c) + "</span>";
      return voided ? "" : '<span class="rs-comment empty" data-action="edit-comment" data-entry="' + esc(e.entryId) + '">Add comment</span>';
    }
    function stateHtml(e) {
      return e.syncStatus === "Voided"
        ? '<span class="st-void">Voided</span>'
        : '<span class="st-ok" data-tip="' + esc(e.syncStatus === "Logged" || !e.syncStatus ? "Logged" : e.syncStatus) + '">' + li("check", 13) + "</span>";
    }

    function renderDashList(entries, showDate, compact) {
      let html = '<div class="dl' + (compact ? " dl-compact" : "") + (showDate ? " has-date" : "") + '" role="table">';
      if (!compact)
        html += '<div class="dl-row dl-hd" role="row">' + (showDate ? "<span>Date</span>" : "") +
          "<span>Task ID</span><span>Status</span><span>Reason</span><span>Comment</span><span class=\"dl-tm\">End</span><span></span><span></span></div>";
      entries.forEach(function (e) {
        const p = entryStatusPill(e);
        html +=
          '<div class="dl-row' + (p.voided ? " voided" : "") + '" role="row" data-eid="' + esc(e.entryId) + '">' +
          (showDate ? '<span class="dl-date">' + esc(tzDateShort(e.currentDate)) + "</span>" : "") +
          '<span class="dl-id mono-id" data-tip="' + esc(entryTipText(e)) + '">' + esc(e.taskId) + "</span>" +
          '<span class="dl-st"><span class="pill ' + p.statusCls + '">' + esc(e.status) + "</span></span>" +
          '<span class="dl-rs">' + reasonChipHtml(e) + "</span>" +
          '<span class="dl-cm">' + commentHtml(e) + "</span>" +
          '<span class="dl-tm">' + esc(e.endTime) + "</span>" +
          (compact ? "" : '<span class="dl-ss">' + stateHtml(e) + "</span>") +
          '<span class="dl-ac">' + entryActions(e) + "</span></div>";
      });
      return html + "</div>";
    }

    function renderDashCards(entries, showDate) {
      let html = '<div class="dash-cards">';
      entries.forEach(function (e) {
        const p = entryStatusPill(e);
        const d = entryDuration(e);
        html +=
          '<article class="dash-card' + (p.voided ? " voided" : "") + '" data-eid="' + esc(e.entryId) + '">' +
          '<div class="dc-head"><span class="dc-id" data-tip="' + esc(entryTipText(e)) + '">' + esc(e.taskId) + "</span>" +
          '<span class="pill ' + p.statusCls + '">' + esc(e.status) + "</span></div>" +
          '<div class="dc-time"><span class="dc-time-txt">' + (showDate ? esc(tzDateShort(e.currentDate)) + " · " : "") +
          esc(e.startTime) + "–" + esc(e.endTime) + (d ? " · " + d : "") + "</span>" +
          '<span class="dc-acts">' + entryActions(e) + "</span></div>" +
          '<div class="dc-line">' + reasonChipHtml(e) + commentHtml(e) + "</div></article>";
      });
      return html + "</div>";
    }

    function renderDashCompact(entries, showDate) {
      return renderDashList(entries, showDate, true);
    }

    function renderDashTimeline(entries, showDate) {
      const byBucket = {};
      entries.forEach(function (e) {
        if (!e.loggedAtISO) return;
        const ms = Date.parse(e.loggedAtISO);
        const p = partsInTz(ms, { hour: "numeric", hour12: true });
        const hourKey = p.hour + " " + String(p.dayPeriod || "").toUpperCase();
        const key = showDate ? tzDateShort(e.currentDate) + " · " + hourKey : hourKey;
        if (!byBucket[key]) byBucket[key] = [];
        byBucket[key].push(e);
      });
      const keys = Object.keys(byBucket);
      if (!keys.length) return '<div class="empty-state"><p>No entries with timestamps.</p></div>';
      let html = '<div class="dash-timeline">';
      keys.forEach(function (k) {
        html += '<div class="dt-hour"><div class="dt-hour-label">' + esc(k) + '</div><div class="dt-entries">';
        byBucket[k].forEach(function (e) {
          const p = entryStatusPill(e);
          html +=
            '<div class="dt-entry' + (p.voided ? " voided" : "") + '" data-eid="' + esc(e.entryId) + '">' +
            '<span class="dt-dot"></span><span class="dt-time">' + esc(e.endTime) + "</span>" +
            '<span class="dt-id" data-tip="' + esc(entryTipText(e)) + '">' + esc(e.taskId) + "</span>" +
            '<span class="pill ' + p.statusCls + '">' + esc(e.status) + "</span>" +
            '<span class="dt-note">' + reasonChipHtml(e) + commentHtml(e) + "</span>" +
            '<span class="dt-actions">' + entryActions(e) + "</span></div>";
        });
        html += "</div></div>";
      });
      return html + "</div>";
    }

    // Swap list content with a gentle transition. mode: "view" (crossfade) or "data" (rows glide).
    function dashSwap(content, html, mode) {
      let reduce = false;
      try {
        reduce = document.documentElement.getAttribute("data-perf") === "off" || !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
      } catch (_) {}
      const canAnim = !reduce && mode && typeof content.animate === "function";
      let before = null;
      if (canAnim) {
        content.style.minHeight = content.offsetHeight + "px";
        if (mode === "data") {
          before = {};
          const nodes = content.querySelectorAll("[data-eid]");
          if (nodes.length <= 150) nodes.forEach(function (n) { before[n.getAttribute("data-eid")] = n.getBoundingClientRect().top; });
        }
      }
      content.innerHTML = html;
      if (!canAnim) { content.style.minHeight = ""; return; }
      const ease = "cubic-bezier(.2,.8,.2,1)";
      if (mode === "view") {
        content.animate([{ opacity: 0, transform: "translateY(5px)" }, { opacity: 1, transform: "none" }], { duration: 220, easing: ease });
      } else if (before) {
        const nodes = content.querySelectorAll("[data-eid]");
        if (nodes.length <= 150) nodes.forEach(function (n) {
          const t0 = before[n.getAttribute("data-eid")];
          if (t0 === undefined) {
            n.animate([{ opacity: 0, transform: "translateY(4px)" }, { opacity: 1, transform: "none" }], { duration: 240, easing: ease });
          } else {
            const dy = t0 - n.getBoundingClientRect().top;
            if (Math.abs(dy) > 1) n.animate([{ transform: "translateY(" + dy + "px)" }, { transform: "none" }], { duration: 260, easing: ease });
          }
        });
      }
      clearTimeout(content._mh);
      content._mh = setTimeout(function () { content.style.minHeight = ""; }, 300);
    }

    // Fast tooltip for [data-tip] inside the log (about 140 ms instead of the browser's slow one)
    (function () {
      let timer = null, cur = null, mx = 0, my = 0;
      function tipEl() { return document.getElementById("dash-tooltip"); }
      function hide() {
        clearTimeout(timer); cur = null;
        const t = tipEl();
        if (t) t.classList.remove("visible", "tip-wide");
      }
      function show(target) {
        const t = tipEl(); if (!t) return;
        const text = target.getAttribute("data-tip"); if (!text) return;
        if (target.hasAttribute("data-tip-ov") && target.scrollWidth <= target.clientWidth + 1) return;
        t.textContent = text;
        t.classList.add("tip-wide", "visible");
        const w = t.offsetWidth, h = t.offsetHeight, r = target.getBoundingClientRect();
        let left = Math.min(Math.max(8, mx - 12), window.innerWidth - w - 8);
        let top = r.bottom + 8;
        if (top + h > window.innerHeight - 8) top = Math.max(8, r.top - h - 8);
        t.style.transform = "translate3d(" + left + "px," + top + "px,0)";
      }
      document.addEventListener("mousemove", function (ev) { mx = ev.clientX; my = ev.clientY; }, { passive: true });
      document.addEventListener("mouseover", function (ev) {
        const host = document.getElementById("dash-content");
        const t = ev.target && ev.target.closest ? ev.target.closest("[data-tip]") : null;
        if (!t || !host || !host.contains(t)) { if (cur) hide(); return; }
        if (t === cur) return;
        hide(); cur = t;
        timer = setTimeout(function () { show(t); }, 140);
      });
      ["mousedown", "scroll", "keydown", "blur"].forEach(function (n) { window.addEventListener(n, hide, true); });
    })();

    // ===== Pagination =====
    function dashPageInfo(total) {
      const size = state.dashPageSize || 25;
      const pages = Math.max(1, Math.ceil(total / size));
      const page = Math.min(Math.max(0, state.dashPage || 0), pages - 1);
      state.dashPage = page;
      return { size: size, pages: pages, page: page, from: page * size, to: Math.min(total, (page + 1) * size) };
    }
    function renderDashPager(total, pg) {
      const box = document.getElementById("dash-pager");
      if (!box) return;
      if (total <= 25) { box.innerHTML = ""; box.classList.add("is-empty"); box.hidden = false; return; }
      box.classList.remove("is-empty");
      box.hidden = false;
      const btn = function (label, page, opts) {
        opts = opts || {};
        return '<button type="button" class="pg-btn' + (opts.active ? " active" : "") + '" data-page="' + page + '"' + (opts.disabled ? " disabled" : "") + (opts.aria ? ' aria-label="' + opts.aria + '"' : "") + (opts.active ? ' aria-current="page"' : "") + ">" + label + "</button>";
      };
      const nums = [], add = function (n) { if (nums.indexOf(n) === -1 && n >= 0 && n < pg.pages) nums.push(n); };
      add(0); add(pg.page - 1); add(pg.page); add(pg.page + 1); add(pg.pages - 1);
      nums.sort(function (a, b) { return a - b; });
      let mid = "", last = -1;
      nums.forEach(function (n) {
        if (last !== -1 && n - last > 1) mid += '<span class="pg-gap">…</span>';
        mid += btn(String(n + 1), n, { active: n === pg.page });
        last = n;
      });
      box.innerHTML =
        '<span class="pg-info">' + (pg.from + 1) + "–" + pg.to + " of " + total.toLocaleString() + "</span>" +
        '<div class="pg-nav">' + btn("‹", pg.page - 1, { disabled: pg.page === 0, aria: "Previous page" }) + mid + btn("›", pg.page + 1, { disabled: pg.page >= pg.pages - 1, aria: "Next page" }) + "</div>" +
        '<label class="pg-size">Rows <select id="dash-page-size">' + [25, 50, 100].map(function (n) { return '<option value="' + n + '"' + (n === pg.size ? " selected" : "") + ">" + n + "</option>"; }).join("") + "</select></label>";
    }
    function toggleReasonFilter(r) {
      state.dashReason = state.dashReason === r ? null : r;
      state.dashPage = 0;
      renderDashboard();
      if (state.dashReason && el["dash-chips"]) el["dash-chips"].scrollIntoView({ block: "start", behavior: "smooth" });
    }

    // ===== Inline editing =====
    function startInlineComment(span, entryId) {
      const entry = state.logEntries.find(function (e) { return e.entryId === entryId; });
      if (!entry || entry.syncStatus === "Voided") return;
      const input = document.createElement("input");
      input.type = "text"; input.className = "rs-input"; input.maxLength = MAX_COMMENT;
      input.value = entry.comment || ""; input.placeholder = "Comment…";
      span.replaceWith(input);
      input.focus(); input.select();
      let done = false;
      const commit = function (save) {
        if (done) return; done = true;
        const v = input.value.trim().slice(0, MAX_COMMENT);
        if (save && v !== (entry.comment || "")) { const _cb = Changes.snap(entry); entry.comment = v; Changes.record(entry, _cb, "comment"); persistLog(); toast("Comment saved.", "success", 1400); }
        renderDashboard();
      };
      input.addEventListener("keydown", function (ev) {
        if (ev.key === "Enter") { ev.preventDefault(); commit(true); }
        else if (ev.key === "Escape") { ev.preventDefault(); ev.stopPropagation(); commit(false); }
      });
      input.addEventListener("blur", function () { commit(true); });
    }
    let _rsPop = null;
    function closeReasonPop() { if (_rsPop) { _rsPop.remove(); _rsPop = null; document.removeEventListener("mousedown", _rsOutside, true); } }
    function _rsOutside(ev) { if (_rsPop && !_rsPop.contains(ev.target)) closeReasonPop(); }
    function openReasonPopover(anchor, entryId) {
      const entry = state.logEntries.find(function (e) { return e.entryId === entryId; });
      if (!entry || entry.syncStatus === "Voided") return;
      closeReasonPop();
      const pop = document.createElement("div");
      pop.className = "rs-pop glass";
      const top = Usage.topReasons(5);
      const items = (top.length ? top.map(function (r) { return { r: r, top: 1 }; }) : []).concat(SKIP_REASONS.map(function (r) { return { r: r }; }));
      pop.innerHTML = '<input class="rs-pop-search" type="text" placeholder="Search reasons…" autocomplete="off" /><div class="rs-pop-list"></div>';
      const list = pop.querySelector(".rs-pop-list"), search = pop.querySelector("input");
      let hl = 0, shown = [];
      const draw = function () {
        const q = search.value;
        shown = items.filter(function (it) { return q.trim() ? !it.top && scoreOpt(it.r, q) > 0 : true; });
        if (q.trim()) shown.sort(function (a, b) { return scoreOpt(b.r, q) - scoreOpt(a.r, q); });
        hl = Math.min(hl, Math.max(0, shown.length - 1));
        list.innerHTML = shown.map(function (it, i) {
          return '<div class="rs-pop-item' + (i === hl ? " hl" : "") + (it.r === entry.skipExplanation ? " cur" : "") + '" data-i="' + i + '"><i class="rdot" data-c="' + reasonCat(it.r) + '"></i><span>' + (q.trim() ? hlText(it.r, q) : esc(it.r)) + "</span>" + (it.top ? '<em>top</em>' : "") + "</div>";
        }).join("") || '<div class="rs-pop-empty">No match</div>';
        const cur = list.querySelector(".hl"); if (cur && cur.scrollIntoView) cur.scrollIntoView({ block: "nearest" });
      };
      const pick = function (i) {
        const it = shown[i]; if (!it) return;
        closeReasonPop();
        if (it.r !== entry.skipExplanation) { const _rb2 = Changes.snap(entry); entry.skipExplanation = it.r; Changes.record(entry, _rb2, "reason"); persistLog(); toast("Reason updated.", "success", 1400); }
        renderDashboard();
      };
      search.addEventListener("input", function () { hl = 0; draw(); });
      search.addEventListener("keydown", function (ev) {
        if (ev.key === "ArrowDown") { ev.preventDefault(); hl = Math.min(shown.length - 1, hl + 1); draw(); }
        else if (ev.key === "ArrowUp") { ev.preventDefault(); hl = Math.max(0, hl - 1); draw(); }
        else if (ev.key === "Enter" || ev.key === "Tab") { ev.preventDefault(); pick(hl); }
        else if (ev.key === "Escape") { ev.preventDefault(); ev.stopPropagation(); closeReasonPop(); anchor.focus && anchor.focus(); }
      });
      list.addEventListener("mousedown", function (ev) { const it = ev.target.closest(".rs-pop-item"); if (it) { ev.preventDefault(); pick(parseInt(it.getAttribute("data-i"), 10)); } });
      document.body.appendChild(pop);
      const r = anchor.getBoundingClientRect(), ph = 330;
      pop.style.left = Math.max(8, Math.min(r.left, window.innerWidth - 296)) + "px";
      pop.style.top = (r.bottom + ph > window.innerHeight - 8 ? Math.max(8, r.top - ph - 6) : r.bottom + 6) + "px";
      _rsPop = pop;
      draw(); search.focus();
      setTimeout(function () { document.addEventListener("mousedown", _rsOutside, true); }, 0);
    }

    function changeDashDate(delta) {
      if (state.dashSearchMode === "all") return;
      const current = new Date(state.dashDate + "T12:00:00Z");
      current.setDate(current.getDate() + delta);
      state.dashDate = tzDateKey(current.getTime());
      renderDashboard();
    }

    function exportLogCsv() {
      const base = getDashboardEntries();
      const searched = applyDashSearch(base);
      const entries = applyDashFilter(searched);
      if (!entries.length) {
        toast("No entries to export.", "warn");
        return;
      }
      const headers = [
        "Date",
        "Task ID",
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
      const rows = entries.map(function (e) {
        return [
          e.currentDate,
          e.taskId,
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
      const csv = [headers]
        .concat(rows)
        .map(function (row) {
          return row
            .map(function (cell) {
              const s = String(
                cell === null || cell === undefined ? "" : cell,
              );
              return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
            })
            .join(",");
        })
        .join("\n");
      try {
        const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        const suffix = dashRangeSlug();
        a.href = url;
        a.download = "sc3-log-" + suffix + ".csv";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        toast("Exported " + entries.length + " entries.", "success");
      } catch (err) {
        toast("Export failed: " + err.message, "error");
      }
    }

    async function copyLogForSheet() {
      const base = getDashboardEntries();
      const searched = applyDashSearch(base);
      const entries = applyDashFilter(searched);
      if (!entries.length) {
        toast("No entries to copy.", "warn");
        return;
      }

      const headers = [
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
      const rows = entries.map(function (e) {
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

      const tsv = [headers]
        .concat(rows)
        .map(function (row) {
          return row
            .map(function (cell) {
              const s = String(
                cell === null || cell === undefined ? "" : cell,
              );
              return /[\t\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
            })
            .join("\t");
        })
        .join("\n");

      const ok = await copyText(tsv);
      if (ok)
        toast(
          "Copied " +
          entries.length +
          " entries to clipboard (ready for Spreadsheet).",
          "success",
        );
      else toast("Copy failed.", "error");
    }

    function entryAsTask(e) { return { taskId: e.taskId, url: e.taskLink, frames: e.frames, objects: e.objects, status: e.status, skipReason: e.skipExplanation, comment: e.comment, project: e.project, startISO: e.startISO, endISO: e.endISO }; }
    async function copyEntryForFill(entryId) {
      const e = state.logEntries.find(function (x) { return x.entryId === entryId; });
      if (!e) return;
      if (!isFinite(Date.parse(e.startISO)) || !isFinite(Date.parse(e.endISO))) { toast("This entry has no times to copy.", "warn"); return; }
      const ok = await copyText(JSON.stringify(buildBookmarkletPayload(entryAsTask(e))));
      toast(ok ? "Copied for AuraFill. Open the form and run it." : "Copy failed.", ok ? "success" : "error");
    }
    function openEditModal(entryId) {
      const entry = state.logEntries.find(function (e) {
        return e.entryId === entryId;
      });
      if (!entry) return;
      const root = el["edit-modal-root"];
      root.hidden = false;
      const isSkip = entry.status === "Skipped";
      const o = objectsValue(entry);
      const safeLink = /^https?:\/\//i.test(entry.taskLink || "") ? entry.taskLink : "";
      const loggedAt = entry.loggedAtISO ? new Date(entry.loggedAtISO).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : "—";
      const tdTile = function (ic, l, v, w) { return '<div class="td-tile' + (w ? ' wide' : '') + '"><span class="td-ti">' + li(ic, 15) + '</span><span class="td-tl">' + l + '</span><b class="td-tv">' + esc(v) + "</b></div>"; };
      root.innerHTML =
        '<div class="modal-overlay" data-overlay><div class="modal edit-modal td-modal" role="dialog" aria-modal="true" aria-labelledby="edit-title">' +
        '<div class="td-head"><div class="td-hl"><span class="td-kicker">Task details</span><h2 class="modal-title" id="edit-title">' + esc(entry.taskId) + "</h2>" +
        '<div class="td-chips"><span class="td-chip st ' + (isSkip ? "sk" : "ok") + '" id="td-pill">' + (isSkip ? "Skipped" : "Submitted") + "</span>" +
        '<span class="td-chip">' + li("folder", 12) + esc(entry.project || "No project") + "</span>" +
        (entry.syncStatus === "Voided" ? '<span class="td-chip bad">Voided</span>' : "") + "</div></div>" +
        '<button class="ico-act td-x" type="button" data-x aria-label="Close" style="opacity:1">' + li("x", 16) + "</button></div>" +
        '<div class="td-tiles">' + tdTile("film", "Frames", entry.frames || "—") + tdTile("box", "Objects", isSkip ? "0" : String(o.ok ? o.n : 0)) + tdTile("timer", "Duration", entryDuration(entry) || "—") + tdTile("clock", "Time", (entry.startTime || "—") + " → " + (entry.endTime || "—"), 1) + "</div>" +
        '<div class="td-links">' + (safeLink ? '<a class="btn primary tiny" href="' + esc(safeLink) + '" target="_blank" rel="noopener">' + li("ext", 13) + " Open task</a>" : "") +
        '<button class="btn ghost tiny" type="button" data-copyfill>' + li("copy", 13) + " Copy for AuraFill</button>" +
        '<button class="btn ghost tiny" type="button" data-copylink>' + li("link", 13) + " Copy link</button>" +
        '<span class="td-logged">Logged ' + esc(loggedAt) + "</span></div>" +
        '<div class="modal-body td-body"><div class="td-grid">' +
        '<div><label>Task ID</label><input class="text-input" id="edit-taskid" value="' + esc(entry.taskId) + '" /></div>' +
        '<div><label>Status</label><select class="select-input" id="edit-status"><option value="Submitted"' + (!isSkip ? " selected" : "") + ">Submitted</option><option value=\"Skipped\"" + (isSkip ? " selected" : "") + ">Skipped</option></select></div>" +
        '<div class="td-span"><label>Task Link</label><input class="text-input" id="edit-tasklink" value="' + esc(entry.taskLink) + '" /></div>' +
        '<div class="td-span" id="edit-objects-wrap" style="' + (isSkip ? "display:none" : "") + '"><label># of Objects</label><input class="text-input" id="edit-objects" type="number" min="0" max="' + state.config.maxObjects + '" value="' + esc(o.ok ? o.n : 0) + '" /></div>' +
        '<div class="td-span" id="edit-skip-wrap" style="' + (!isSkip ? "display:none" : "") + '"><label>Skip Explanation</label><select class="select-input" id="edit-skipreason"><option value=""' + (entry.skipExplanation ? "" : " selected") + " disabled>Choose a reason…</option>" +
        SKIP_REASONS.map(function (r) { return '<option value="' + esc(r) + '"' + (entry.skipExplanation === r ? " selected" : "") + ">" + esc(r) + "</option>"; }).join("") + "</select></div>" +
        '<div><label>Start Time</label><input class="text-input" type="time" id="edit-start" value="' + esc(isoToTimeStr(entry.startISO)) + '" /></div>' +
        '<div><label>End Time</label><input class="text-input" type="time" id="edit-end" value="' + esc(isoToTimeStr(entry.endISO)) + '" /></div>' +
        '<div class="td-span"><label>Comment</label><textarea class="textarea-input" id="edit-comment" rows="3">' + esc(entry.comment || "") + "</textarea></div>" +
        "</div></div>" +
        '<div class="modal-actions"><button class="btn ghost" type="button" data-cancel>Cancel</button><button class="btn primary" type="button" data-save>Save changes</button></div>' +
        "</div></div>";
      const overlay = root.querySelector("[data-overlay]");
      const statusSelect = root.querySelector("#edit-status");
      const objectsWrap = root.querySelector("#edit-objects-wrap");
      const skipWrap = root.querySelector("#edit-skip-wrap");
      statusSelect.addEventListener("change", function () {
        if (statusSelect.value === "Skipped") {
          objectsWrap.style.display = "none";
          skipWrap.style.display = "block";
        } else {
          objectsWrap.style.display = "block";
          skipWrap.style.display = "none";
        }
      });
      function finish() {
        root.hidden = true;
        root.innerHTML = "";
      }
      root.querySelector("[data-cancel]").addEventListener("click", finish);
      root.querySelector("[data-x]").addEventListener("click", finish);
      root.querySelector("[data-copyfill]").addEventListener("click", function () { copyEntryForFill(entryId); });
      root.querySelector("[data-copylink]").addEventListener("click", async function () { toast((await copyText(entry.taskLink || "")) ? "Link copied." : "Copy failed.", "success"); });
      const tdPill = root.querySelector("#td-pill");
      statusSelect.addEventListener("change", function () { tdPill.textContent = statusSelect.value; tdPill.className = "td-chip st " + (statusSelect.value === "Skipped" ? "sk" : "ok"); });
      overlay.addEventListener("click", function (e) {
        if (e.target === overlay) finish();
      });
      root
        .querySelector("[data-save]")
        .addEventListener("click", function () {
          const newTaskId = root.querySelector("#edit-taskid").value.trim();
          const newLink = root.querySelector("#edit-tasklink").value.trim();
          const newStatus = statusSelect.value;
          const newObjects = root.querySelector("#edit-objects").value;
          const newSkip = root.querySelector("#edit-skipreason").value;
          const newComment = root.querySelector("#edit-comment").value;

          const newStartISO = timeStrToISO(
            root.querySelector("#edit-start").value,
            entry.currentDate,
          );
          const newEndISO = timeStrToISO(
            root.querySelector("#edit-end").value,
            entry.currentDate,
          );

          if (!/^\d+$/.test(newTaskId)) {
            toast("Task ID must be digits only.", "error");
            return;
          }
          if (!newLink) {
            toast("Task Link is required.", "error");
            return;
          }
          if (!newStartISO || !newEndISO) {
            toast("Both start and end times are required.", "error");
            return;
          }
          if (Date.parse(newEndISO) <= Date.parse(newStartISO)) {
            toast("End time must be after start time.", "error");
            return;
          }

          if (
            newStatus === "Skipped" &&
            SKIP_REASONS.indexOf(newSkip) === -1
          ) {
            toast("Please choose a skip reason.", "error");
            return;
          }
          if (newStatus === "Submitted") {
            const n = parseInt(newObjects, 10);
            if (!isFinite(n) || n < 0 || n > state.config.maxObjects) {
              toast(
                "Objects must be between 0 and " +
                state.config.maxObjects +
                ".",
                "error",
              );
              return;
            }
          }

          const oldStatus = entry.status;
          const _eb = Changes.snap(entry);
          entry.taskId = newTaskId;
          entry.taskLink = newLink;
          entry.status = newStatus;
          entry.objects =
            newStatus === "Skipped" ? 0 : parseInt(newObjects, 10);
          entry.skipExplanation = newStatus === "Skipped" ? newSkip : "";
          entry.comment = newComment;
          entry.startISO = newStartISO;
          entry.startTime = fmtTime12(Date.parse(newStartISO));
          entry.endISO = newEndISO;
          entry.endTime = fmtTime12(Date.parse(newEndISO));

          // BUG FIX: Adjust Firestore counters if status changed
          if (state.user && state.user.email && oldStatus !== newStatus) {
              const wasSkip = oldStatus === "Skipped";
              const isSkip = newStatus === "Skipped";
              const subDelta = (wasSkip ? 1 : 0) - (isSkip ? 1 : 0);
              const skipDelta = (isSkip ? 1 : 0) - (wasSkip ? 1 : 0);
              
              db.collection("users").doc(state.user.email).set({
                  totalSubmitted: firebase.firestore.FieldValue.increment(subDelta),
                  totalSkips: firebase.firestore.FieldValue.increment(skipDelta)
              }, { merge: true }).catch(console.warn);
          }

          Changes.record(entry, _eb, "edit");
          persistLog();
          renderDashboard();
          toast("Updated.", "success");
          finish();
        });
    }
    // ===== v5.60 Void integrity: a voided task leaves no trace in shared stats =====
    // sign -1 = take the task out (void, undo log), +1 = put it back (undo void).
    // users totals are handled by the callers (unchanged); this covers the rest:
    // skip-reason counts, the day's admin aggregates, the live activity row, and a void counter.
    function voidStats(entry, sign, opts) {
      opts = opts || {};
      if (!entry || !(state.user && state.user.email) || typeof db === "undefined") return;
      const m = state.user.email, inc = firebase.firestore.FieldValue.increment, skip = entry.status === "Skipped";
      const objs = skip ? 0 : (Number(entry.objects) || 0), day = entry.currentDate || tzDateKey(Date.parse(entry.loggedAtISO) || Date.now());
      const u = {};
      if (skip && entry.skipExplanation) u["skipReasons." + String(entry.skipExplanation).replace(/\./g, "_")] = inc(sign);
      if (!opts.noCount) u.totalVoids = inc(-sign);
      if (Object.keys(u).length) db.collection("users").doc(m).set(u, { merge: true }).catch(console.warn);
      const dl = { email: m, date: day, tasksLogged: inc(sign), tasksSkipped: inc(skip ? sign : 0), objectsProcessed: inc(sign * objs) };
      if (!opts.noCount) dl.voids = inc(-sign);
      db.collection("dailyLogs").doc(m + "_" + day).set(dl, { merge: true }).catch(console.warn);
      const mark = { voided: sign < 0, voidedAt: sign < 0 ? Date.now() : 0 };
      if (entry.actId) db.collection("activity").doc(entry.actId).update(mark).catch(console.warn);
      else db.collection("activity").where("email", "==", m).where("taskId", "==", entry.taskId).limit(5).get().then(function (s) {
        s.forEach(function (d) { const x = d.data() || {}; if (!!x.voided !== (sign < 0)) d.ref.update(mark).catch(console.warn); });
      }).catch(function () { });
    }
    window.__voidStats = voidStats;

    // ===== Change history (v3.12): every void / edit can be restored =====
    const Changes = (function () {
      const KEY = "sc3tf.changes.v1", MAX = 30;
      const FIELDS = ["taskId", "taskLink", "status", "objects", "skipExplanation", "comment", "startISO", "startTime", "endISO", "endTime", "syncStatus"];
      let list = [];
      try { const s = Store.get(KEY, []); if (Array.isArray(s)) list = s; } catch (_) {}
      function save() { try { Store.set(KEY, list); } catch (_) {} badge(); }
      function snap(e) { const o = {}; FIELDS.forEach(function (f) { o[f] = e[f]; }); return o; }
      function contrib(s) {
        const live = s.syncStatus !== "Voided";
        return { t: live ? 1 : 0, s: live && s.status !== "Skipped" ? 1 : 0, k: live && s.status === "Skipped" ? 1 : 0 };
      }
      function fsAdjust(from, to) {
        if (!(state.user && state.user.email)) return;
        const a = contrib(from), b = contrib(to);
        if (a.t === b.t && a.s === b.s && a.k === b.k) return;
        const inc = firebase.firestore.FieldValue.increment;
        db.collection("users").doc(state.user.email).set({ totalTasks: inc(b.t - a.t), totalSubmitted: inc(b.s - a.s), totalSkips: inc(b.k - a.k) }, { merge: true }).catch(console.warn);
      }
      function record(entry, before, kind) {
        const after = snap(entry);
        if (JSON.stringify(before) === JSON.stringify(after)) return null;
        const rec = { id: "c" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), ts: Date.now(), entryId: entry.entryId, taskId: entry.taskId, kind: kind, before: before };
        list.unshift(rec);
        if (list.length > MAX) list.length = MAX;
        save();
        return rec;
      }
      function restore(id, quiet) {
        const i = list.findIndex(function (r) { return r.id === id; });
        if (i < 0) return false;
        const rec = list[i];
        const entry = state.logEntries.find(function (e) { return e.entryId === rec.entryId; });
        if (!entry) { toast("That entry no longer exists.", "error"); return false; }
        const cur = snap(entry);
        FIELDS.forEach(function (f) { entry[f] = rec.before[f]; });
        if (rec.kind === "void") { delete entry.voidedAtISO; entry.unvoidedAtISO = new Date().toISOString(); }
        fsAdjust(cur, rec.before);
        if (cur.syncStatus === "Voided" && entry.syncStatus !== "Voided") {
          voidStats(entry, 1);
          if (window.AuraVoid) { try { AuraVoid.regain(entry.currentDate); } catch (e) { } }
        } else if (cur.syncStatus !== "Voided" && entry.syncStatus === "Voided") {
          voidStats(entry, -1);
          if (window.AuraVoid) { try { AuraVoid.settle(entry.currentDate, entry); } catch (e) { } }
        }
        list.splice(i, 1);
        save();
        persistLog();
        recalcTimes();
        persistDrafts();
        renderDashboard();
        renderQueue();
        renderSessionNote();
        if (!quiet) toast("Restored task " + rec.taskId + ".", "success");
        return true;
      }
      function ago(ts) {
        const m = Math.round((Date.now() - ts) / 60000);
        return m < 1 ? "just now" : m < 60 ? m + " min ago" : m < 1440 ? Math.floor(m / 60) + " h ago" : Math.floor(m / 1440) + " d ago";
      }
      const KIND = { void: "Voided", edit: "Edited", comment: "Comment changed", reason: "Reason changed" };
      function badge() {
        const b = document.getElementById("dash-history-n");
        if (b) { b.textContent = list.length ? String(list.length) : ""; b.hidden = !list.length; }
      }
      function open() {
        const root = el["modal-root"];
        if (!root) return;
        root.hidden = false;
        const rows = list.length
          ? list.map(function (r) {
              return '<div class="hist-row"><div class="hist-main"><b>' + esc(KIND[r.kind] || "Changed") + '</b> · <span class="mono-id">' + esc(r.taskId) + '</span><div class="hist-sub">' + ago(r.ts) + '</div></div><button class="btn ghost tiny" type="button" data-restore="' + esc(r.id) + '">Restore</button></div>';
            }).join("")
          : '<p class="modal-msg">No recent changes yet. Voids and edits will show up here so you can undo them.</p>';
        root.innerHTML = '<div class="modal-overlay" data-overlay><div class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title" style="width:min(460px,100%)"><h2 class="modal-title" id="modal-title">Recent changes</h2><div class="hist-list">' + rows + '</div><div class="modal-actions"><button class="btn ghost" type="button" data-close>Close</button></div></div></div>';
        function close() { document.removeEventListener("keydown", onKey); root.hidden = true; root.innerHTML = ""; }
        function onKey(ev) { if (ev.key === "Escape") close(); }
        document.addEventListener("keydown", onKey);
        root.querySelector("[data-close]").addEventListener("click", close);
        root.querySelector("[data-overlay]").addEventListener("click", function (ev) {
          if (ev.target.hasAttribute("data-overlay")) close();
          const b = ev.target.closest("[data-restore]");
          if (b && restore(b.getAttribute("data-restore"))) { close(); open(); }
        });
      }
      document.addEventListener("click", function (ev) { if (ev.target.closest && ev.target.closest("#dash-history")) open(); });
      setTimeout(badge, 0);
      return { snap: snap, record: record, restore: restore, open: open, badge: badge };
    })();

    async function voidEntry(entryId) {
      const entry = state.logEntries.find(function (e) {
        return e.entryId === entryId;
      });
      if (!entry || entry.syncStatus === "Voided") return;
      // v5.60: say up front what the void takes back, so nobody logs, collects and voids
      let cost = "";
      try { if (window.AuraVoid) cost = AuraVoid.preview(entry); } catch (e) { }
      const vToday = state.logEntries.filter(function (e) { return e.syncStatus === "Voided" && (e.voidedAtISO || "").slice(0, 10) === new Date().toISOString().slice(0, 10); }).length;
      const yes = await confirmDialog({
        title: "Void this log entry?",
        message: "Task " + entry.taskId + " will be marked Voided. It leaves your counts, the team sky and the admin stats." +
          (cost ? "\n\nThis takes back " + cost + "." : "") +
          (vToday >= 4 ? "\n\nThis is void number " + (vToday + 1) + " today. Void counts are visible to admins." : ""),
        confirmLabel: "Void entry",
        danger: true,
      });
      if (!yes) return;
      const _before = Changes.snap(entry);
      entry.syncStatus = "Voided";
      entry.voidedAtISO = new Date().toISOString();
      const _rec = Changes.record(entry, _before, "void");
      persistLog();

      // BUG FIX: Tell Firestore the task was voided so the Admin dashboard stays accurate
      if (state.user && state.user.email) {
        db.collection("users").doc(state.user.email).set({
          totalTasks: firebase.firestore.FieldValue.increment(-1),
          totalSubmitted: firebase.firestore.FieldValue.increment(entry.status === "Skipped" ? 0 : -1),
          totalSkips: firebase.firestore.FieldValue.increment(entry.status === "Skipped" ? -1 : 0)
        }, { merge: true }).catch(console.warn);
      }
      voidStats(entry, -1);
      if (window.AuraVoid) { try { AuraVoid.settle(entry.currentDate, entry); } catch (e) { } }
      recalcTimes();
      persistDrafts();
      renderDashboard();
      renderQueue();
      renderSessionNote();
      try { updateDailyGoal(); } catch (e) { }
      toast("Voided.", "info", 8000, function () {
        if (_rec) Changes.restore(_rec.id, true);
      });
    }

    let driveTokenClient = null;
    let driveAccessToken = null;
    const DRIVE_FOLDER_NAME = "AURA-Backup";
    const DRIVE_FILE_NAME = "sc3_backup.json";

    // Header pill mirrors Drive state: Synced / Saving / Paused / Failed
    let syncPillText = "";
    function syncPill(kind, text) {
      if (window.AuraSync && AuraSync.owns() && kind !== "") return; // v5.50: the pill shows cloud sync; Drive status stays in Settings
      syncPillText = text || "";
      const pill = document.getElementById("storage-status");
      const t = document.getElementById("storage-status-text");
      if (!pill || !t) return;
      pill.setAttribute("data-sync", kind || "");
      if (text) { t.textContent = text; pill.title = "Drive backup: " + text; }
    }
    function cloudStatus(text) {
      const n = document.getElementById("cloud-status");
      if (n) n.textContent = text || "";
      const x = String(text || "");
      if (/^Synced/.test(x)) syncPill("ok", "Synced " + new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }));
      else if (/^(Connecting|Searching)/.test(x)) syncPill("busy", "Saving…");
      else if (/^(Last save failed|Failed|Restore failed|Authorization failed)/.test(x)) syncPill("bad", "Not saved");
      else if (/paused/i.test(x)) syncPill("warn", "Paused");
      else if (/^Restored/.test(x)) syncPill("ok", "Restored");
    }

    const DRIVE_SCOPE = "https://www.googleapis.com/auth/drive.file";
    let driveTokenExpiry = 0;
    let driveTokenWaiters = [];
    let driveSaving = false;
    let driveRestoring = false; // BUG FIX: Prevents auto-save during restore

    function requestDriveToken(interactive) {
      return new Promise(function (resolve, reject) {
        if (driveAccessToken && Date.now() < driveTokenExpiry - 60000) return resolve(driveAccessToken);
        if (!window.google || !google.accounts || !google.accounts.oauth2) return reject(new Error("Google SDK not loaded"));
        driveTokenWaiters.push({ resolve: resolve, reject: reject });
        if (driveTokenWaiters.length > 1) return; // request already in flight
        if (!driveTokenClient) {
          driveTokenClient = google.accounts.oauth2.initTokenClient({
            client_id: CLIENT_ID,
            scope: DRIVE_SCOPE,
            callback: function (r) {
              const w = driveTokenWaiters.splice(0);
              if (!r || r.error || !r.access_token) {
                const err = new Error((r && r.error) || "auth_failed");
                return w.forEach(function (x) { x.reject(err); });
              }
              driveAccessToken = r.access_token;
              driveTokenExpiry = Date.now() + (Number(r.expires_in) || 3600) * 1000;
              w.forEach(function (x) { x.resolve(driveAccessToken); });
            },
            error_callback: function (e) {
              const err = new Error((e && e.type) || "popup_failed");
              driveTokenWaiters.splice(0).forEach(function (x) { x.reject(err); });
            },
          });
        }
        driveTokenClient.requestAccessToken({
          prompt: interactive ? "" : "none",
          hint: state.user && state.user.email ? state.user.email : undefined,
        });
      });
    }

    // Kept for cloudRestore (always user-initiated)
    function initDriveTokenClient(onSuccess) {
      requestDriveToken(true).then(onSuccess).catch(function (err) {
        console.warn("Drive auth failed:", err);
        toast("Drive authorization canceled or failed.", "error");
        cloudStatus("Authorization failed.");
      });
    }

    async function getOrCreateDriveFolder(token) {
      const q = encodeURIComponent(`name = '${DRIVE_FOLDER_NAME}' and mimeType = 'application/vnd.google-apps.folder' and 'root' in parents and trashed = false`);
      const res = await fetch(`https://www.googleapis.com/drive/v3/files?q=${q}&orderBy=createdTime&fields=files(id,name)`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.status === 401) { driveAccessToken = null; driveTokenExpiry = 0; }
      if (!res.ok) throw new Error("Drive folder lookup failed (" + res.status + ")");
      const data = await res.json();
      if (data.files && data.files.length > 0) {
        return data.files[0].id;
      }
      // Create folder if missing
      const createRes = await fetch("https://www.googleapis.com/drive/v3/files", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          name: DRIVE_FOLDER_NAME,
          mimeType: "application/vnd.google-apps.folder"
        })
      });
      if (!createRes.ok) throw new Error("Could not create AURA-Backup folder (" + createRes.status + ")");
      const newFolder = await createRes.json();
      return newFolder.id;
    }


