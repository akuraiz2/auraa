    // ==========================================================================
    // === SECTION 8: ADMIN DASHBOARD (FIREBASE) ===
    // ==========================================================================
    // Live Users table, Activity Feed, Firebase onSnapshot Listeners.

    // --- ADMIN DASHBOARD LOGIC ---
    let adminUsersUnsubscribe = null;
    let adminTimeFilter = "today";
    let adminAggData = null;
    let adminActivityUnsubscribe = null;
    let allAdminUsers = [];

    function liveAgo(ms) {
      const d = Math.max(0, Date.now() - ms);
      if (d < 45000) return "just now";
      if (d < 3600000) return Math.round(d / 60000) + "m ago";
      if (d < 86400000) return Math.round(d / 3600000) + "h ago";
      return Math.round(d / 86400000) + "d ago";
    }
    let _liveSeen = null;
    function liveRangeStart() {
      const n = new Date();
      if (adminTimeFilter === "today") { n.setHours(0, 0, 0, 0); return n.getTime(); }
      if (adminTimeFilter === "week") {
        const day = n.getDay();
        const m = new Date(n.getFullYear(), n.getMonth(), n.getDate() - day + (day === 0 ? -6 : 1));
        return m.getTime();
      }
      if (adminTimeFilter === "month") return new Date(n.getFullYear(), n.getMonth(), 1).getTime();
      return 0;
    }
    function setLiveText(id, v) {
      const e = document.getElementById(id);
      if (e && e.textContent !== String(v)) e.textContent = v;
    }
    function renderLiveActivity() {
      const subEl = document.getElementById("live-feed-submits");
      const skipEl = document.getElementById("live-feed-skips");
      if (!subEl || !skipEl) return;
      const now = Date.now();
      const sel = state.selectedUser;
      const tsOf = (d) => (d.timestamp && d.timestamp.toDate ? d.timestamp.toDate().getTime() : now);
      const all = (window.recentActivityData || []).filter((d) => !sel || d.email === sel);
      const rs = liveRangeStart();
      const rows = all.filter((d) => tsOf(d) >= rs).sort((a, b) => tsOf(b) - tsOf(a));
      const rangeLabel = { today: "Today", week: "This week", month: "This month", all: "All time" }[adminTimeFilter] || "Today";
      setLiveText("live-range", rangeLabel);
      setLiveText("live-updated", "Updated " + new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }));
      const chip = document.getElementById("live-user-chip");
      if (chip) {
        const su = sel ? allAdminUsers.find((u) => u.email === sel) : null;
        chip.textContent = sel ? "· Filtered: " + (su ? su.name || su.email : sel) : "";
      }

      // ---- KPIs
      const last15 = all.filter((d) => tsOf(d) >= now - 15 * 60000).length;
      const pace = last15 / 15;
      setLiveText("lk-pace", pace >= 10 ? String(Math.round(pace)) : String(Math.round(pace * 10) / 10));
      setLiveText("lk-pace-sub", last15 + " task" + (last15 === 1 ? "" : "s") + " in 15 min");
      let total, skips;
      const users = allAdminUsers.filter((u) => !sel || u.email === sel);
      if (adminAggData) {
        total = 0; skips = 0;
        Object.keys(adminAggData).forEach((em) => { if (!sel || em === sel) { total += adminAggData[em].tasks || 0; skips += adminAggData[em].skips || 0; } });
      } else if (adminTimeFilter === "all") {
        total = users.reduce((a, u) => a + (u.totalTasks || 0), 0);
        skips = users.reduce((a, u) => a + (u.totalSkips || 0), 0);
      } else {
        total = rows.length; skips = rows.filter((d) => d.status === "Skipped").length;
      }
      if (!total && rows.length) { total = rows.length; skips = rows.filter((d) => d.status === "Skipped").length; } // aggregates not synced yet: use the live feed
      setLiveText("lk-total", total.toLocaleString());
      setLiveText("lk-total-sub", (total - skips).toLocaleString() + " submitted · " + skips.toLocaleString() + " skipped");
      const rate = total ? Math.round((skips / total) * 100) : 0;
      setLiveText("lk-skip", rate + "%");
      const bar = document.getElementById("lk-skip-bar"); if (bar) bar.style.width = rate + "%";
      const seenMs = (u) => (u.lastSeen && u.lastSeen.toDate ? u.lastSeen.toDate().getTime() : 0);
      const online = allAdminUsers.filter((u) => now - seenMs(u) <= 5 * 60000);
      const away = allAdminUsers.filter((u) => { const d = now - seenMs(u); return d > 5 * 60000 && d <= 15 * 60000; });
      setLiveText("lk-online", online.length);
      setLiveText("lk-online-sub", away.length ? away.length + " away" : allAdminUsers.length + " total users");

      // ---- throughput (30 one-minute buckets)
      const buckets = Array.from({ length: 30 }, () => ({ s: 0, k: 0 }));
      all.forEach((d) => {
        const age = Math.floor((now - tsOf(d)) / 60000);
        if (age >= 0 && age < 30) { const b = buckets[29 - age]; if (d.status === "Skipped") b.k++; else b.s++; }
      });
      const mx = Math.max(1, ...buckets.map((b) => b.s + b.k));
      const chart = document.getElementById("live-chart");
      if (chart) {
        if (chart.children.length !== 30) chart.innerHTML = buckets.map(() => '<div class="lc-col"><i class="lc-sub"></i><i class="lc-skip"></i></div>').join("");
        buckets.forEach((b, i) => {
          const col = chart.children[i];
          col.title = (29 - i) + "m ago: " + b.s + " submitted, " + b.k + " skipped";
          col.children[0].style.height = (b.s / mx) * 100 + "%";
          col.children[1].style.height = (b.k / mx) * 100 + "%";
        });
      }

      // ---- top skip reasons (range)
      const rc = {};
      rows.forEach((d) => { if (d.status === "Skipped" && d.skipReason) rc[d.skipReason] = (rc[d.skipReason] || 0) + 1; });
      const top = Object.keys(rc).sort((a, b) => rc[b] - rc[a]).slice(0, 5);
      const reasonsEl = document.getElementById("live-reasons");
      if (reasonsEl) {
        reasonsEl.innerHTML = top.length
          ? top.map((r) => '<div class="lr-row"><span class="lr-name" title="' + esc(r) + '">' + esc(aliasLabel(r, 34)) + '</span><span class="lr-n">' + rc[r] + '</span><div class="lr-bar"><i style="width:' + (rc[r] / rc[top[0]]) * 100 + '%"></i></div></div>').join("")
          : '<div class="live-empty"><b>No skips yet</b>Nothing skipped ' + esc(rangeLabel.toLowerCase()) + '.</div>';
      }
      setLiveText("live-reasons-hint", rows.length ? "from latest " + rows.length + " tasks" : "");

      // ---- annotators
      const radar = document.getElementById("live-radar");
      if (radar) {
        const lastTask = {};
        (window.recentActivityData || []).forEach((d) => { const t = tsOf(d); if (!lastTask[d.email] || t > lastTask[d.email]) lastTask[d.email] = t; });
        const stOf = (u) => { const d = now - seenMs(u); return d <= 5 * 60000 ? "online" : d <= 15 * 60000 ? "away" : "offline"; };
        let list = allAdminUsers.filter((u) => stOf(u) !== "offline").sort((a, b) => seenMs(b) - seenMs(a));
        let note = "";
        if (!list.length) {
          list = allAdminUsers.slice().sort((a, b) => seenMs(b) - seenMs(a)).slice(0, 4);
          note = '<div class="live-empty" style="grid-column:1/-1;padding:8px 0 0"><b>Nobody online right now</b>Showing the most recently active.</div>';
        }
        setLiveText("live-online-count", online.length + " online" + (away.length ? " · " + away.length + " away" : ""));
        radar.innerHTML = list.map((u) => {
          let su, sk;
          if (adminAggData) { const a = adminAggData[u.email] || { tasks: 0, skips: 0 }; sk = a.skips || 0; su = (a.tasks || 0) - sk; }
          else if (adminTimeFilter === "all") { su = u.totalSubmitted || 0; sk = u.totalSkips || 0; }
          else { const mine = rows.filter((d) => d.email === u.email); sk = mine.filter((d) => d.status === "Skipped").length; su = mine.length - sk; }
          if (!su && !sk) { const mine = rows.filter((d) => d.email === u.email); sk = mine.filter((d) => d.status === "Skipped").length; su = mine.length - sk; }
          const st = stOf(u), tot = su + sk, pct = tot ? Math.round((su / tot) * 100) : 100;
          const lt = lastTask[u.email];
          const ago = st === "offline" ? "seen " + liveAgo(seenMs(u)) : lt ? "last task " + liveAgo(lt) : st === "online" ? "online" : "away";
          const av = u.picture ? '<img src="' + esc(u.picture) + '" referrerpolicy="no-referrer" alt="" />' : '<div class="radar-avatar">' + esc((u.name || u.email || "?")[0].toUpperCase()) + "</div>";
          return '<div class="radar-card' + (sel === u.email ? " selected" : "") + '" data-st="' + st + '" id="radar-' + u.email.replace(/[@.]/g, "-") + '" onclick="toggleUserFilter(\'' + esc(u.email) + '\')" title="Click to filter this page by ' + esc(u.name || u.email) + '">' +
            '<div class="lv-av">' + av + '<span class="st" data-st="' + st + '"></span></div>' +
            '<div class="lv-body"><div class="lv-top"><span class="lv-name">' + esc(u.name || u.email) + '</span><span class="lv-ago">' + esc(ago) + "</span></div>" +
            '<div class="lv-nums"><span style="color:var(--success)">' + su.toLocaleString() + ' sub</span> · <span style="color:var(--warning)">' + sk.toLocaleString() + ' skip</span> · <span style="color:var(--muted)">' + pct + '%</span></div>' +
            '<div class="lv-bar"><i style="width:' + pct + '%"></i></div></div></div>';
        }).join("") + note;
      }

      // ---- feeds (animate only genuinely new items)
      const keyOf = (d) => d.email + "|" + d.taskId + "|" + tsOf(d);
      const firstPaint = _liveSeen === null;
      const seen = _liveSeen || new Set();
      const mk = (list, label) => list.length
        ? list.slice(0, 40).map((d) => {
          const k = keyOf(d), fresh = !firstPaint && !seen.has(k);
          seen.add(k);
          const h = renderActivityItem(d);
          return fresh ? h.replace('class="activity-item ', 'class="activity-item is-fresh ') : h;
        }).join("")
        : '<div class="live-empty"><b>No ' + label + ' yet</b>Nothing ' + (label === "submits" ? "submitted" : "skipped") + " " + esc(rangeLabel.toLowerCase()) + (sel ? " for this user" : "") + ".<br>New ones appear here live.</div>";
      const subs = rows.filter((d) => d.status !== "Skipped"), sks = rows.filter((d) => d.status === "Skipped");
      subEl.innerHTML = mk(subs, "submits");
      skipEl.innerHTML = mk(sks, "skips");
      rows.forEach((d) => seen.add(keyOf(d)));
      _liveSeen = seen;
      setLiveText("live-count-sub", subs.length);
      setLiveText("live-count-skip", sks.length);
    }
    setInterval(function () {
      const p = document.getElementById("admin-panel-activity");
      if (p && p.offsetParent !== null) renderLiveActivity();
    }, 15000);
    let _liveRefetch = null, _liveFirstSnap = true;

    function renderActivityItem(data) {
      const isSkip = data.status === "Skipped";
      const statusClass = isSkip ? "skipped" : "submitted";
      const statusLabel = isSkip ? "Skipped" : "Submitted";

      const timeStr = data.timestamp
        ? new Date(data.timestamp.toDate()).toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        })
        : "Just now";
      const metaText = isSkip
        ? `<strong style="color:var(--text);">${esc(data.skipReason || "No reason")}</strong>`
        : `<strong style="color:var(--text);">${Number(data.objects) || 0} objects</strong>`;

      return `
    <div class="activity-item ${statusClass}">
      ${data.picture ? `<img src="${esc(data.picture)}" style="width:40px; height:40px; border-radius:50%; object-fit:cover; flex-shrink:0;" referrerpolicy="no-referrer" />` : `<div class="activity-avatar">${esc((data.name || data.email || "?").charAt(0).toUpperCase())}</div>`}
      <div class="activity-content">
        <div class="activity-top-row">
          <span class="activity-user">${esc(data.name || data.email)}</span>
          <span class="activity-time">${timeStr}${data.timestamp && data.timestamp.toDate ? " · " + liveAgo(data.timestamp.toDate().getTime()) : ""}</span>
        </div>
        <div class="activity-desc">
          <span class="activity-pill ${statusClass}">${statusLabel}</span>
          Task <strong style="color:var(--accent);">#${esc(data.taskId)}</strong> 
          ${isSkip ? "was skipped for" : "was logged with"} ${metaText}.
        </div>
      </div>
    </div>
  `;
    }

    function initAdminDashboard() {
      const grid = document.getElementById("admin-users-grid");
      if (!grid) return;

      // --- 1. USERS LISTENER ---
      if (adminUsersUnsubscribe) adminUsersUnsubscribe();
      adminUsersUnsubscribe = db.collection("users").onSnapshot(
        (snapshot) => {
          allAdminUsers = [];
          snapshot.forEach((doc) => {
            const data = doc.data();
            const d = { id: doc.id, ...data };
            ["totalTasks", "totalSkips", "totalSubmitted", "totalActiveMs", "totalIdleMs", "bookmarkletUses"]
              .forEach(function (k) { d[k] = Number(d[k]) || 0; });
            allAdminUsers.push(d);
            try { if (window.AuraFrame) window.AuraFrame.user(d); } catch (_) { }
          });
          updateAdminStats();
          renderAdminTable();
          renderLiveActivity();
          if (window.AuraSys) AuraSys.renderAdmin(allAdminUsers);
        },
        (error) => {
          console.error("Firebase Users Listener Error:", error);
        },
      );

      // --- 2. COMMAND CENTER LISTENER ---
      if (adminActivityUnsubscribe) adminActivityUnsubscribe();
      adminActivityUnsubscribe = db.collection("activity")
        .orderBy("timestamp", "desc")
        .limit(200)
        .onSnapshot((snapshot) => {
          window.recentActivityData = snapshot.docs.map(doc => { const d = doc.data(); d.objects = Number(d.objects) || 0; return d; }).filter(d => !d.voided); // v5.60: voided tasks never show
          updateAdminStats();
          renderLiveActivity();
          // keep Today/Week counts truly live: refetch the aggregates shortly after new tasks arrive
          if (!_liveFirstSnap && (adminTimeFilter === "today" || adminTimeFilter === "week") && snapshot.docChanges().some(c => c.type === "added")) {
            clearTimeout(_liveRefetch);
            _liveRefetch = setTimeout(function () { fetchAdminFilteredData(); }, 4000);
          }
          _liveFirstSnap = false;

          const feedSubmits = document.getElementById("feed-submits");
          const feedSkips = document.getElementById("feed-skips");
          if (!feedSubmits || !feedSkips) return;

          // Velocity Math
          let recentSubmits = 0;
          let recentSkips = 0;
          const activeEmails = new Set();

          window.recentActivityData.forEach(d => {
            activeEmails.add(d.email);
            if (d.status === "Skipped") recentSkips++; else recentSubmits++;
          });

          const totalRecent = recentSubmits + recentSkips;
          const skipRate = totalRecent > 0 ? Math.round((recentSkips / totalRecent) * 100) : 0;

          let tpm = 0;
          if (totalRecent > 1 && window.recentActivityData[totalRecent - 1].timestamp) {
            const newestMs = window.recentActivityData[0].timestamp?.toDate().getTime() || Date.now();
            const oldestMs = window.recentActivityData[totalRecent - 1].timestamp.toDate().getTime();
            const minsDiff = Math.max(1, (newestMs - oldestMs) / 60000);
            tpm = Math.round(totalRecent / minsDiff);
          }

          const tpmEl = document.getElementById("vel-tpm");
          if (tpmEl) tpmEl.textContent = tpm;
          const skipRateEl = document.getElementById("vel-skip-rate");
          if (skipRateEl) skipRateEl.textContent = `${skipRate}%`;
          const annotatorsEl = document.getElementById("vel-annotators");
          if (annotatorsEl) annotatorsEl.textContent = activeEmails.size;

          // Render Live User Radar
          const radarGrid = document.getElementById("live-user-radar");
          if (radarGrid && allAdminUsers) {
            const onlineUsers = allAdminUsers.filter(u => {
              const lsMs = u.lastSeen ? u.lastSeen.toDate().getTime() : 0;
              return (Date.now() - lsMs) < 15 * 60000;
            });

            if (onlineUsers.length > 0) {
              radarGrid.innerHTML = onlineUsers.map(u => `
                    <div class="radar-card" id="radar-${u.email.replace(/[@.]/g, '-')}">
                        ${u.picture ? `<img src="${esc(u.picture)}" style="width:32px; height:32px; border-radius:50%; object-fit:cover; flex-shrink:0;" referrerpolicy="no-referrer" />` : `<div class="radar-avatar">${esc((u.name || u.email)[0].toUpperCase())}</div>`}
                        <div class="radar-meta">
                            <span class="radar-name">${esc(u.name || u.email)}</span>
                            <span class="radar-stats"><span style="color:var(--success)">${u.totalSubmitted || 0} Sub</span> · <span style="color:var(--warning)">${u.totalSkips || 0} Skips</span></span>
                        </div>
                    </div>
                `).join("");
            } else {
              radarGrid.innerHTML = `<div style="color:var(--muted); font-size:12px;">No active annotators.</div>`;
            }
          }

          // Split Streams & Radar Pulse
          const addedDocs = snapshot.docChanges().filter(change => change.type === "added");
          addedDocs.reverse().forEach(change => {
            const data = change.doc.data();
            const isSkip = data.status === "Skipped";
            
            // BUG FIX: Respect the selected user filter for live incoming tasks
            if (state.selectedUser && data.email !== state.selectedUser) return;

            const newHtml = renderActivityItem(data);

            if (isSkip) {
              feedSkips.insertAdjacentHTML("afterbegin", newHtml);
              while (feedSkips.children.length > 30) feedSkips.removeChild(feedSkips.lastChild);
            } else {
              feedSubmits.insertAdjacentHTML("afterbegin", newHtml);
              while (feedSubmits.children.length > 30) feedSubmits.removeChild(feedSubmits.lastChild);
            }

            if (data.email && typeof data.email === 'string') {
              const radarCard = document.getElementById(`radar-${data.email.replace(/[@.]/g, '-')}`);
              if (radarCard) {
                const pulseClass = isSkip ? 'pulse-yellow' : 'pulse-green';
                radarCard.classList.remove('pulse-green', 'pulse-yellow');
                void radarCard.offsetWidth;
                radarCard.classList.add(pulseClass);
                setTimeout(() => radarCard.classList.remove(pulseClass), 1500);
              }
            }
          });
        });

      // --- 3. BIND FILTERS ---
      document
        .getElementById("admin-user-search")
        .addEventListener("input", renderAdminTable);
      
      document.querySelectorAll("[data-user-sort]").forEach(btn => {
        btn.addEventListener("click", () => {
          document.querySelectorAll("[data-user-sort]").forEach(b => b.setAttribute("aria-pressed", "false"));
          btn.setAttribute("aria-pressed", "true");
          renderAdminTable();
        });
      });

      // BUG FIX: Force "Today" data to load immediately on opening the dashboard
      fetchAdminFilteredData();
    }

    async function fetchAdminFilteredData() {
      const _lk = document.getElementById("live-kpis"), _lr = document.querySelector(".live-row");
      if (_lk) _lk.classList.add("is-loading"); if (_lr) _lr.classList.add("is-loading");
      renderLiveActivity();
      try { await _fetchAdminFilteredDataInner(); }
      finally {
        _liveSeen = null;
        renderLiveActivity();
        if (_lk) _lk.classList.remove("is-loading"); if (_lr) _lr.classList.remove("is-loading");
      }
    }
    async function _fetchAdminFilteredDataInner() {
      const _g = document.getElementById("admin-users-grid");
      if (_g) _g.classList.add("is-loading");
      // Update the label text
      const labelEl = document.getElementById("admin-filter-label");
      if (labelEl) {
        if (adminTimeFilter === "today") labelEl.textContent = "Showing Data: Today";
        else if (adminTimeFilter === "week") labelEl.textContent = "Showing Data: This Week";
        else if (adminTimeFilter === "month") labelEl.textContent = "Showing Data: This Month";
        else if (adminTimeFilter === "all") labelEl.textContent = "Showing Data: All Time";
      }

      // 🛡️ LAYER 1: If "All Time", reset aggregated data and let the lifetime stats take over
      if (adminTimeFilter === "all") {
        adminAggData = null;
        updateAdminStats();
        renderAdminTable();
        
        // Restore the Live Feeds to the full un-filtered list
        if (window.recentActivityData) {
          const feedSubmits = document.getElementById("feed-submits");
          const feedSkips = document.getElementById("feed-skips");
          if (feedSubmits && feedSkips) {
            feedSubmits.innerHTML = ""; feedSkips.innerHTML = "";
            const filteredData = window.recentActivityData.filter(d => !state.selectedUser || d.email === state.selectedUser);
            filteredData.reverse().forEach(d => {
              const html = renderActivityItem(d);
              if (d.status === "Skipped") feedSkips.insertAdjacentHTML("afterbegin", html);
              else feedSubmits.insertAdjacentHTML("afterbegin", html);
            });
          }
        }
        return; // Exit early, no need to fetch daily logs
      }

      const now = new Date();
      let startDate = new Date();
      if (adminTimeFilter === "week") {
        const day = now.getDay();
        const diff = now.getDate() - day + (day === 0 ? -6 : 1);
        startDate = new Date(now.setDate(diff));
        startDate.setHours(0,0,0,0);
      } else if (adminTimeFilter === "month") {
        startDate = new Date(now.getFullYear(), now.getMonth(), 1);
      }
      const startKey = tzDateKey(startDate.getTime());
      
      try {
        // Query the dailyLogs collection for the specific timeframe
        const snapshot = await db.collection("dailyLogs").where("date", ">=", startKey).get();
        adminAggData = {};
        snapshot.forEach(doc => {
          const d = doc.data();
          if (!adminAggData[d.email]) adminAggData[d.email] = { tasks: 0, skips: 0, objects: 0, active: 0, idle: 0 };
          adminAggData[d.email].tasks += (d.tasksLogged || 0);
          adminAggData[d.email].skips += (d.tasksSkipped || 0);
          adminAggData[d.email].voids = (adminAggData[d.email].voids || 0) + (d.voids || 0);
          adminAggData[d.email].objects += (d.objectsProcessed || 0);
          adminAggData[d.email].active += (d.activeTimeMs || 0);
          adminAggData[d.email].idle += (d.idleTimeMs || 0);
        });
      } catch(e) { 
        console.warn("Filter fetch error", e); 
        adminAggData = null; 
      }
      
      // Re-render everything with the new aggregated data
      updateAdminStats();
      renderAdminTable();
      
      // Refresh Live Feeds based on the filter
      if (window.recentActivityData) {
        const feedSubmits = document.getElementById("feed-submits");
        const feedSkips = document.getElementById("feed-skips");
        if (feedSubmits && feedSkips) {
          feedSubmits.innerHTML = ""; feedSkips.innerHTML = "";
          
          const filteredData = window.recentActivityData.filter(d => {
            if (state.selectedUser && d.email !== state.selectedUser) return false;
            if (!d.timestamp) return false;
            
            const taskDate = d.timestamp.toDate();
            if (adminTimeFilter === "today") {
               return taskDate.toDateString() === new Date().toDateString();
            } else {
               return taskDate >= startDate;
            }
          });
          
          filteredData.reverse().forEach(d => {
            const html = renderActivityItem(d);
            if (d.status === "Skipped") feedSkips.insertAdjacentHTML("afterbegin", html);
            else feedSubmits.insertAdjacentHTML("afterbegin", html);
          });
        }
      }
    }

    async function updateAdminStats(filteredData = null) {
      const now = Date.now();
      let activeNow = 0;
      let totalTasks = 0;
      let totalSub = 0;
      let totalSkip = 0;
      const skipCounts = {};

      // If we have time-filtered data from Firestore, use it!
      if (filteredData) {
        totalTasks = filteredData.totalTasks;
        totalSub = filteredData.totalSub;
        totalSkip = filteredData.totalSkip;
      }

      const usersToProcess = state.selectedUser ? allAdminUsers.filter(u => u.email === state.selectedUser) : allAdminUsers;
      
      // Calculate Active Now and Skip Reasons (Always based on lifetime users data)
      usersToProcess.forEach(u => {
          const lsMs = u.lastSeen ? u.lastSeen.toDate().getTime() : 0;
          if ((now - lsMs) < 15 * 60000) activeNow++;

          if (u.skipReasons) {
            Object.keys(u.skipReasons).forEach(k => {
              skipCounts[k] = (skipCounts[k] || 0) + u.skipReasons[k];
            });
          }
      });

      // Use aggregated daily data for task totals if a time filter is active
      if (adminAggData) {
        Object.keys(adminAggData).forEach(email => {
          if (state.selectedUser && email !== state.selectedUser) return;
          const data = adminAggData[email];
          totalTasks += data.tasks;
          totalSub += (data.tasks - data.skips);
          totalSkip += data.skips;
        });
      } else {
        usersToProcess.forEach(u => {
          totalTasks += (u.totalTasks || 0);
          totalSub += (u.totalSubmitted || 0);
          totalSkip += (u.totalSkips || 0);
        });
      }

      // Top Cards (Smooth Animated Numbers)
      const totalUsersEl = document.getElementById("stat-total-users");
      if (totalUsersEl) totalUsersEl.textContent = allAdminUsers.length;
      const activeNowEl = document.getElementById("stat-active-now");
      if (activeNowEl) activeNowEl.textContent = activeNow;
      
      const totalTasksEl = document.getElementById("stat-total-tasks");
      if (totalTasksEl) {
         // You need to import/create animateNumber in Admin context if it's not global.
         // Since it's a global function, we can just use it here.
         animateNumber(totalTasksEl, totalTasks);
      }

      // Shift Goal Tracker
      const goal = Math.max(250, allAdminUsers.length * 150);
      const goalPct = Math.min(100, Math.round((totalTasks / goal) * 100));
      const goalEl = document.getElementById("stat-shift-goal");
      const goalBar = document.getElementById("stat-goal-bar");
      if (goalEl) goalEl.textContent = `${goalPct}%`;
      if (goalBar) {
        goalBar.style.width = `${goalPct}%`;
        goalBar.style.background = goalPct >= 100 ? 'var(--success)' : 'var(--accent)';
      }

      // Donut Chart
      renderDonut(totalSub, totalSkip);

      // Leaderboard
      const topEl = document.getElementById("admin-top-performers");
      if (topEl) {
        const topUsers = [...allAdminUsers].sort((a, b) => (b.totalTasks || 0) - (a.totalTasks || 0)).slice(0, 4);
        topEl.innerHTML = topUsers.length === 0 ? '<div style="padding:16px; text-align:center; color:var(--muted); font-size:12px;">No performers yet.</div>' : topUsers.map((u, i) => {
          const rankColors = ['#F59E0B', '#9CA3AF', '#D97706'];
          const color = rankColors[i] || 'var(--text-2)';
          return `
      <div class="list-item" style="padding: 8px 0; border-bottom: 1px solid var(--glass-line-soft);">
        <div class="list-user">
          <div style="font-size:15px; font-weight:800; color:${color}; width:20px; text-align:center;">${i + 1}</div>
          ${u.picture ? `<img src="${esc(u.picture)}" style="width:30px; height:30px; border-radius:50%; object-fit:cover; flex-shrink:0;" referrerpolicy="no-referrer" />` : `<div class="list-avatar" style="width:30px; height:30px; font-size:12px;">${esc((u.name || u.email || "?")[0].toUpperCase())}</div>`}
          <div class="list-meta">
            <span class="list-name" style="font-size:13px">${esc(u.name || "Unknown")}</span>
            <span class="list-email" style="font-size:10px">${esc(u.email)}</span>
          </div>
        </div>
        <span class="list-value" style="font-size:13px">${u.totalTasks || 0}</span>
      </div>`;
        }).join("");
      }

      // Live Project Allocation
      const projEl = document.getElementById("admin-projects-list");
      if (projEl && window.recentActivityData) {
        const pCounts = {};
        let pTotal = 0;
        window.recentActivityData.forEach(d => {
          if (d.project) { pCounts[d.project] = (pCounts[d.project] || 0) + 1; pTotal++; }
        });
        const sortedP = Object.entries(pCounts).sort((a, b) => b[1] - a[1]).slice(0, 4);
        projEl.innerHTML = sortedP.length === 0 ? '<div style="padding:10px; color:var(--muted); font-size:11.5px; text-align:center;">Awaiting project data...</div>' : sortedP.map(([name, count]) => {
          const pct = Math.round((count / pTotal) * 100);
          const shortName = name.length > 30 ? name.substring(0, 27) + '...' : name;
          return `
         <div class="progress-item">
            <div class="progress-header"><span>${esc(shortName)}</span><span>${pct}%</span></div>
            <div class="progress-track"><div class="progress-fill accent" style="width: ${pct}%"></div></div>
         </div>`;
        }).join("");
      }

      // Top Skip Reasons Pareto
      const skipEl = document.getElementById("admin-skips-list");
      if (skipEl) {
        const sortedS = Object.entries(skipCounts).sort((a, b) => b[1] - a[1]).slice(0, 4);
        skipEl.innerHTML = sortedS.length === 0 ? '<div style="padding:10px; color:var(--muted); font-size:11.5px; text-align:center;">No skips recorded.</div>' : sortedS.map(([name, count]) => {
          const cleanName = name.replace(/_/g, " ");
          const pct = Math.round((count / Math.max(totalSkip, 1)) * 100);
          return `
         <div class="progress-item">
            <div class="progress-header"><span>${esc(cleanName)}</span><span>${pct}%</span></div>
            <div class="progress-track"><div class="progress-fill warning" style="width: ${pct}%"></div></div>
         </div>`;
        }).join("");
      }

      // Real Hourly Activity Wave
      if (window.recentActivityData) {
        const filteredActivity = state.selectedUser
          ? window.recentActivityData.filter(d => d.email === state.selectedUser)
          : window.recentActivityData;
        
        const hSub = [0, 0, 0, 0, 0, 0, 0, 0], hSkp = [0, 0, 0, 0, 0, 0, 0, 0];
        filteredActivity.forEach(d => {
          if (d.timestamp) {
            const tMs = d.timestamp.toDate().getTime();
            const diffHours = Math.floor((now - tMs) / 3600000);
            if (diffHours >= 0 && diffHours < 8) { if (d.status === "Skipped") hSkp[7 - diffHours]++; else hSub[7 - diffHours]++; }
          }
        });
        renderHourlyChart(hSub, hSkp, now);
      }

      // Recent Transactions
      const recentEl = document.getElementById("admin-recent-activity");
      if (recentEl && window.recentActivityData) {
        const recent = window.recentActivityData.slice(0, 4);
        recentEl.innerHTML = recent.length === 0 ? '<div style="padding:16px; text-align:center; color:var(--muted); font-size:12px;">No activity yet.</div>' : recent.map(data => {
          const isSkip = data.status === "Skipped";
          const iconColor = isSkip ? "var(--warning)" : "var(--accent)";
          const timeAgo = data.timestamp ? Math.round((now - data.timestamp.toDate().getTime()) / 60000) : 0;
          return `
        <div class="list-item" style="padding: 8px 0; border-bottom: 1px solid var(--glass-line-soft);">
          <div class="list-user">
            ${data.picture ? `<img src="${esc(data.picture)}" style="width:30px; height:30px; border-radius:50%; object-fit:cover; flex-shrink:0;" referrerpolicy="no-referrer" />` : `<div class="list-avatar" style="width:30px; height:30px; background:color-mix(in srgb, ${iconColor} 15%, transparent); color:${iconColor};">
              ${isSkip ? '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m9 18 6-6-6-6"/></svg>' : '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 6 9 17l-5-5"/></svg>'}
            </div>`}
            <div class="list-meta">
              <span class="list-name" style="font-size:12.5px">Task #${esc(data.taskId)}</span>
              <span class="list-email" style="font-size:10px">${isSkip ? 'Skipped' : 'Logged'} by ${esc(data.name || data.email)} · ${timeAgo < 1 ? "Just now" : `${timeAgo}m ago`}</span>
            </div>
          </div>
        </div>`;
        }).join("");
      }
    }

    function renderAdminTable() {
      const grid = document.getElementById("admin-users-grid");
      if (!grid) return;

      const query = document.getElementById("admin-user-search").value.toLowerCase();
      
      // Get active sort chip
      let sortOrder = "tasks";
      const activeSortBtn = document.querySelector("[data-user-sort][aria-pressed='true']");
      if (activeSortBtn) sortOrder = activeSortBtn.getAttribute("data-user-sort");

      const now = Date.now();

      let filtered = allAdminUsers.filter((u) => {
        if (query && !(u.email || "").toLowerCase().includes(query) && !(u.name || "").toLowerCase().includes(query)) return false;
        return true;
      });

      const getFilteredTasks = (u) => adminAggData ? (adminAggData[u.email]?.tasks || 0) : (u.totalTasks || 0);
      const getFilteredActive = (u) => adminAggData ? (adminAggData[u.email]?.active || 0) : (u.totalActiveMs || 0);

      filtered.sort((a, b) => {
        if (sortOrder === "newest") {
          const aTime = a.firstSeen ? a.firstSeen.toDate().getTime() : 0;
          const bTime = b.firstSeen ? b.firstSeen.toDate().getTime() : 0;
          return bTime - aTime;
        }
        if (sortOrder === "active") return getFilteredActive(b) - getFilteredActive(a);
        if (sortOrder === "tasks") return getFilteredTasks(b) - getFilteredTasks(a);
        return 0;
      });

      const cardHtml = (u) => {
        const lastSeenMs = u.lastSeen ? u.lastSeen.toDate().getTime() : 0;
        const diffMins = (Date.now() - lastSeenMs) / 60000;
        let statusColor = "var(--muted)";
        let statusText = "Offline";
        if (diffMins <= 5) { statusColor = "var(--success)"; statusText = "Online Now"; }
        else if (diffMins <= 15) { statusColor = "var(--warning)"; statusText = "Away"; }

        const isSelected = state.selectedUser === u.email;

        // Format Active Time
        const actHrs = Math.floor((u.totalActiveMs || 0) / 3600000);
        const actMins = Math.floor(((u.totalActiveMs || 0) % 3600000) / 60000);
        const timeStr = `${actHrs}h ${actMins}m`;

        // Calculate Submit/Skip Ratio
        const _ag = adminAggData ? adminAggData[u.email] : null;
        const totalActs = _ag ? (_ag.tasks || 0) : (u.totalSubmitted || 0) + (u.totalSkips || 0);
        const subPct = totalActs > 0 ? Math.round((_ag ? (_ag.tasks - (_ag.skips || 0)) : (u.totalSubmitted || 0)) / totalActs * 100) : 100;

        // Find most recent project from live data
        let recentProject = "No recent tasks";
        if (window.recentActivityData) {
          const userActs = window.recentActivityData.filter(d => d.email === u.email);
          if (userActs.length > 0 && userActs[0].project) {
            recentProject = userActs[0].project.split('__')[0].slice(0, 20);
          }
        }

        return `
          <div data-email="${esc(u.email)}" class="user-card ${isSelected ? 'selected' : ''}" onclick="openUserProfileModal('${esc(u.email)}')">
            <!-- Top Row: Identity & Status -->
            <div class="user-card-top">
              ${u.picture 
                ? `<img src="${esc(u.picture)}" data-f="avatar" class="user-card-avatar" referrerpolicy="no-referrer" style="border-color: ${statusColor};" />` 
                : `<div class="user-card-avatar" style="display:grid;place-items:center;font-weight:bold;color:var(--accent);background:color-mix(in srgb,var(--accent) 20%, transparent); border-color: ${statusColor};">${esc((u.name || u.email || "?")[0].toUpperCase())}</div>`
              }
              <div style="min-width:0; flex:1;">
                <div class="user-card-name">
                  ${esc(u.name || "Unknown")}
                  ${effStreak(u) > 0 ? `<span class="streak-badge" title="${effStreak(u)} day streak" style="padding: 2px 6px; margin-left: 6px; font-size: 10px;"><svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="color: #ff7b00; margin-right: 2px;"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/></svg>${effStreak(u)}</span>` : ''}
                </div>
                <div class="user-card-email" title="${esc(u.email)}">${esc(u.email)}</div>
                <div data-f="status" style="font-size:10px; font-weight:700; color:${statusColor}; margin-top:2px;">${statusText}</div>
                ${(function () { const vn = adminAggData ? (adminAggData[u.email]?.voids || 0) : (u.totalVoids || 0), tn = adminAggData ? (adminAggData[u.email]?.tasks || 0) : (u.totalTasks || 0); if (!vn) return ""; const hot = vn >= 5 && vn > tn * 0.1; return `<div class="void-flag${hot ? " hot" : ""}" title="Voided tasks in this period${hot ? ". More than 1 in 10 tasks." : ""}">${vn} voided</div>`; })()}
              </div>
            </div>

            <!-- Middle Row: Telemetry Grid -->
            <div class="user-card-stat-grid">
              <div class="user-card-stat-box">
                <span class="user-card-stat-label">Tasks Logged</span>
                <span class="user-card-stat-number" data-f="tasks">${adminAggData ? (adminAggData[u.email]?.tasks || 0) : (u.totalTasks || 0)}</span>
              </div>
              <div class="user-card-stat-box">
                <span class="user-card-stat-label">Active Time</span>
                <span class="user-card-stat-number" data-f="active" style="color:var(--accent)">
                  ${adminAggData ? (Math.floor((adminAggData[u.email]?.active || 0) / 3600000) + "h " + Math.floor(((adminAggData[u.email]?.active || 0) % 3600000) / 60000) + "m") : timeStr}
                </span>
              </div>
            </div>

            <!-- Bottom Row: Quality & Recent Project -->
            <div>
              <div style="display:flex; justify-content:space-between; font-size:10px; color:var(--text-2); margin-bottom:4px;">
                <span>Quality (Submits)</span>
                <span style="font-weight:700;" data-f="pct">${subPct}%</span>
              </div>
              <div class="user-card-ratio-bar">
                <div class="user-card-ratio-fill" data-f="bar" style="width: ${subPct}%"></div>
              </div>
            </div>

            <div class="user-card-footer">
              <span data-f="proj" title="${esc(recentProject)}" style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap; max-width:120px;">
                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="vertical-align:-1px; margin-right:4px;"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>
                ${esc(recentProject)}
              </span>
              <span>Joined: ${u.firstSeen ? new Date(u.firstSeen.toDate()).toLocaleDateString(undefined, { month: "short", day: "numeric" }) : "—"}</span>
            </div>
          </div>
        `;
      };

      grid.classList.remove("is-loading");
      const reduce = typeof isReducedMotion !== "undefined" && isReducedMotion;
      let emptyEl = grid.querySelector(".user-empty");
      if (!filtered.length) {
        grid.querySelectorAll(".user-card").forEach((c) => c.remove());
        if (!emptyEl) {
          grid.insertAdjacentHTML("beforeend", '<div class="user-empty" style="grid-column: 1/-1; text-align:center; color:var(--muted); padding:40px;">No users found matching your filters.</div>');
        }
        return;
      }
      if (emptyEl) emptyEl.remove();

      // FLIP: remember where each card is now
      const before = new Map();
      const existing = new Map();
      grid.querySelectorAll(".user-card").forEach((c) => {
        existing.set(c.getAttribute("data-email"), c);
        before.set(c.getAttribute("data-email"), c.getBoundingClientRect());
      });
      const keep = new Set(filtered.map((u) => u.email));
      existing.forEach((c, email) => {
        if (!keep.has(email)) {
          if (reduce) c.remove();
          else { c.classList.add("uc-out"); setTimeout(() => c.remove(), 220); }
          existing.delete(email);
        }
      });

      const tpl = document.createElement("template");
      const fresh = [];
      filtered.forEach((u) => {
        tpl.innerHTML = cardHtml(u).trim();
        const n = tpl.content.firstElementChild;
        const o = existing.get(u.email);
        if (!o) { if (!reduce) n.classList.add("uc-in"); fresh.push(n); existing.set(u.email, n); return; }
        o.className = n.className;
        n.querySelectorAll("[data-f]").forEach((nf) => {
          const key = nf.getAttribute("data-f");
          const of = o.querySelector('[data-f="' + key + '"]');
          if (!of) return;
          if (key === "bar") { if (of.style.width !== nf.style.width) of.style.width = nf.style.width; return; }
          if (key === "avatar" || key === "status") { of.setAttribute("style", nf.getAttribute("style") || ""); }
          if (key === "tasks") {
            const to = parseInt(nf.textContent, 10) || 0;
            if ((parseInt(of.textContent, 10) || 0) !== to) { if (reduce) of.textContent = to; else animateNumber(of, to); }
            return;
          }
          if (of.innerHTML !== nf.innerHTML) of.innerHTML = nf.innerHTML;
        });
      });

      // Apply order (appendChild only moves what is out of place)
      filtered.forEach((u) => grid.appendChild(existing.get(u.email)));

      if (!reduce) {
        filtered.forEach((u) => {
          const c = existing.get(u.email), b = before.get(u.email);
          if (!b || !c) return;
          const a = c.getBoundingClientRect();
          const dx = b.left - a.left, dy = b.top - a.top;
          if (!dx && !dy) return;
          c.style.transition = "none";
          c.style.transform = "translate(" + dx + "px," + dy + "px)";
          void c.offsetWidth;
          c.style.transition = "transform .38s cubic-bezier(.2,.8,.2,1)";
          c.style.transform = "";
          setTimeout(() => { c.style.transition = ""; }, 420);
        });
      }
    }

        // GLOBAL FUNCTION TO OPEN THE USER PROFILE MODAL
    window.openUserProfileModal = function(email) {
      const user = allAdminUsers.find(u => u.email === email);
      if (!user) return;

      // Determine Status
      const lastSeenMs = user.lastSeen ? user.lastSeen.toDate().getTime() : 0;
      const diffMins = (Date.now() - lastSeenMs) / 60000;
      let statusColor = "var(--muted)";
      let statusText = "Offline";
      if (diffMins <= 5) { statusColor = "var(--success)"; statusText = "Online Now"; }
      else if (diffMins <= 15) { statusColor = "var(--warning)"; statusText = "Away"; }

      // Stats (Strictly respect time filters)
      let displayTasks = 0;
      let displaySubs = 0;
      let displaySkips = 0;
      let displayActive = 0;

      if (adminTimeFilter === "all") {
         displayTasks = user.totalTasks || 0;
         displaySubs = user.totalSubmitted || 0;
         displaySkips = user.totalSkips || 0;
         displayActive = user.totalActiveMs || 0;
      } else {
         const filteredData = adminAggData ? adminAggData[email] : null;
         if (filteredData) {
             displayTasks = filteredData.tasks;
             displaySubs = filteredData.tasks - filteredData.skips;
             displaySkips = filteredData.skips;
             displayActive = filteredData.active;
         }
      }

      const actHrs = Math.floor(displayActive / 3600000);
      const actMins = Math.floor((displayActive % 3600000) / 60000);
      const timeStr = `${actHrs}h ${actMins}m`;
      
      const totalActs = displaySubs + displaySkips;
      const subPct = totalActs > 0 ? Math.round((displaySubs / totalActs) * 100) : 100;

      // UI Prefs (Fallback if empty)
      const prefs = user.uiPrefs || {};
      const theme = prefs.theme || "Default";
      const palette = prefs.palette || "Aurora";
      const density = prefs.density || "Comfortable";

      // Top Skip Reasons
      const skipArr = [];
      if (user.skipReasons) {
        Object.keys(user.skipReasons).forEach(k => {
          skipArr.push({ reason: k.replace(/_/g, " "), count: user.skipReasons[k] });
        });
        skipArr.sort((a, b) => b.count - a.count);
      }
      const topSkips = skipArr.slice(0, 3);

      // Recent Tasks (Filtered by time)
      let recentTasksHTML = "";
      if (window.recentActivityData) {
        let userTasks = window.recentActivityData.filter(d => d.email === email);
        
        // Apply the exact same time filter to the activity feed
        if (adminTimeFilter === "today") {
            userTasks = userTasks.filter(d => d.timestamp && d.timestamp.toDate().toDateString() === new Date().toDateString());
        } else if (adminTimeFilter === "week") {
            const now = new Date();
            const day = now.getDay();
            const diff = now.getDate() - day + (day === 0 ? -6 : 1);
            const startDate = new Date(now.setDate(diff));
            startDate.setHours(0,0,0,0);
            userTasks = userTasks.filter(d => d.timestamp && d.timestamp.toDate() >= startDate);
        } else if (adminTimeFilter === "month") {
            const now = new Date();
            const startDate = new Date(now.getFullYear(), now.getMonth(), 1);
            userTasks = userTasks.filter(d => d.timestamp && d.timestamp.toDate() >= startDate);
        }
        
        userTasks = userTasks.slice(0, 5);

        if (userTasks.length > 0) {
          userTasks.forEach(t => {
            const isSkip = t.status === "Skipped";
            const color = isSkip ? "var(--warning)" : "var(--success)";
            const timeStr = t.timestamp ? new Date(t.timestamp.toDate()).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : "";
            recentTasksHTML += `
              <div class="recent-task-row">
                <div style="display:flex; align-items:center; gap:8px;">
                  <span style="color:${color}; font-weight:700;">${isSkip ? 'Skip' : 'Submit'}</span>
                  <strong>#${esc(t.taskId)}</strong>
                  <span style="color:var(--muted); font-size:11px;">${esc(t.project.split('__')[0].slice(0,20))}</span>
                </div>
                <span style="color:var(--muted); font-size:11px;">${timeStr}</span>
              </div>
            `;
          });
        } else {
          recentTasksHTML = `<div style="color:var(--muted); font-size:12px; text-align:center; padding:10px;">No recent activity today.</div>`;
        }
      }

      // Build the Modal HTML
      const root = document.getElementById("modal-root");
      root.hidden = false;
      root.innerHTML = `
        <div id="user-profile-modal" onclick="if(event.target === this) this.remove()">
          <div class="profile-modal-card">
            
            <!-- Header -->
            <div class="profile-modal-header">
              ${user.picture 
                ? `<img src="${esc(user.picture)}" style="width:64px; height:64px; border-radius:50%; object-fit:cover; border: 3px solid ${statusColor};">` 
                : `<div style="width:64px; height:64px; border-radius:50%; background:var(--accent); color:#fff; display:grid; place-items:center; font-size:24px; font-weight:bold; border: 3px solid ${statusColor};">${esc((user.name||user.email)[0].toUpperCase())}</div>`}
              <div style="flex:1;">
                <h2 style="font-size:22px; font-weight:700; margin:0 0 4px 0; display:flex; align-items:center; gap:8px;">
                  ${esc(user.name || "Unknown")}
                  ${ADMIN_EMAILS.includes(user.email) ? '<span class="badge" style="background:var(--accent); color:#fff; font-size:10px;">ADMIN</span>' : ''}
                </h2>
                <div style="color:var(--text-2); font-size:13px;">${esc(user.email)}</div>
                <div style="color:${statusColor}; font-size:11px; font-weight:700; margin-top:4px;">${statusText}</div>
              </div>
              <button class="icon-btn" onclick="document.getElementById('user-profile-modal').remove()" style="position:absolute; top:20px; right:20px;">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6 6 18M6 6l12 12"/></svg>
              </button>
            </div>

            <!-- Body -->
            <div class="profile-modal-body">
              
              <!-- Stats Grid -->
              <div style="display:grid; grid-template-columns: repeat(4, 1fr); gap:12px;">
                <div class="profile-pill-box"><span class="user-card-stat-label">Tasks (${adminTimeFilter})</span><span style="font-size:20px; font-weight:700;">${displayTasks}</span></div>
                <div class="profile-pill-box"><span class="user-card-stat-label">Submitted</span><span style="font-size:20px; font-weight:700; color:var(--success);">${displaySubs}</span></div>
                <div class="profile-pill-box"><span class="user-card-stat-label">Skipped</span><span style="font-size:20px; font-weight:700; color:var(--warning);">${displaySkips}</span></div>
                <div class="profile-pill-box"><span class="user-card-stat-label">Active Time</span><span style="font-size:20px; font-weight:700; color:var(--accent);">${timeStr}</span></div>
              </div>

              <div class="profile-grid-2">
                <!-- Left: Quality & Skips -->
                <div>
                  <div class="profile-section-title">Performance Metrics</div>
                  <div class="profile-pill-box" style="margin-bottom:12px;">
                    <div style="display:flex; justify-content:space-between; margin-bottom:6px; font-size:12px;">
                      <span>Quality Score (Submit Ratio)</span>
                      <strong>${subPct}%</strong>
                    </div>
                    <div class="user-card-ratio-bar"><div class="user-card-ratio-fill" style="width:${subPct}%"></div></div>
                  </div>
                  
                  <div class="profile-pill-box">
                    <span class="user-card-stat-label" style="margin-bottom:8px;">Top Skip Reasons</span>
                    ${topSkips.length ? topSkips.map(s => `
                      <div style="display:flex; justify-content:space-between; font-size:12px; margin-bottom:4px;">
                        <span style="color:var(--text-2); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; max-width:180px;">${esc(s.reason)}</span>
                        <strong style="color:var(--warning);">${s.count}</strong>
                      </div>
                    `).join('') : '<div style="font-size:12px; color:var(--muted);">No skips recorded.</div>'}
                  </div>
                </div>

                <!-- Right: UI Prefs -->
                <div>
                  <div class="profile-section-title">UI Preferences</div>
                  <div class="profile-pill-box" style="gap:8px;">
                    <div style="display:flex; justify-content:space-between; font-size:12px; border-bottom:1px solid var(--glass-line-soft); padding-bottom:6px;">
                      <span style="color:var(--muted);">Theme</span>
                      <strong style="text-transform:capitalize;">${esc(theme)}</strong>
                    </div>
                    <div style="display:flex; justify-content:space-between; font-size:12px; border-bottom:1px solid var(--glass-line-soft); padding-bottom:6px;">
                      <span style="color:var(--muted);">Palette</span>
                      <strong style="text-transform:capitalize;">${esc(palette)}</strong>
                    </div>
                    <div style="display:flex; justify-content:space-between; font-size:12px; border-bottom:1px solid var(--glass-line-soft); padding-bottom:6px;">
                      <span style="color:var(--muted);">Density</span>
                      <strong style="text-transform:capitalize;">${esc(density)}</strong>
                    </div>
                    <div style="display:flex; justify-content:space-between; font-size:12px;">
                      <span style="color:var(--muted);">Current Streak</span>
                      <strong style="color:#ff7b00;">🔥 ${effStreak(user)} Days</strong>
                    </div>
                  </div>
                </div>
              </div>

              <!-- Recent Activity -->
              <div>
                <div class="profile-section-title">Recent Activity (Live)</div>
                ${recentTasksHTML}
              </div>

              <!-- Action Buttons -->
              <div style="display:flex; justify-content:flex-end; gap:12px; margin-top:12px;">
                <button class="btn ghost" onclick="document.getElementById('user-profile-modal').remove()">Close</button>
                <button class="btn primary" onclick="toggleUserFilter('${esc(user.email)}'); document.getElementById('user-profile-modal').remove();">Filter Dashboard by ${esc(user.name ? user.name.split(' ')[0] : 'User')}</button>
              </div>

            </div>
          </div>
        </div>
      `;
    };

    // GLOBAL FUNCTION FOR CARD CLICKS
    window.toggleUserFilter = function(email) {
      if (state.selectedUser === email) {
        state.selectedUser = null; // Toggle off
      } else {
        state.selectedUser = email; // Select
      }
      
      const clearBtn = document.getElementById("admin-clear-user-filter");
      if (clearBtn) clearBtn.style.display = state.selectedUser ? "inline-flex" : "none";

      renderAdminTable(); // Re-render grid to show selection
      updateAdminStats(); // Re-calculate Overview
      
      // If we are on the Live Activity tab, filter the feed!
      if (state.tab === 'admin') {
        // Force a refresh of the feeds based on the new selection
        const feedSubmits = document.getElementById("feed-submits");
        const feedSkips = document.getElementById("feed-skips");
        if (feedSubmits && feedSkips) {
          feedSubmits.innerHTML = '<div style="color:var(--muted); font-size:12px; padding:10px;">Filtering...</div>';
          feedSkips.innerHTML = '<div style="color:var(--muted); font-size:12px; padding:10px;">Filtering...</div>';
          
          if (window.recentActivityData) {
            feedSubmits.innerHTML = ""; feedSkips.innerHTML = "";
            const filteredData = window.recentActivityData.filter(d => !state.selectedUser || d.email === state.selectedUser);
            filteredData.reverse().forEach(d => {
              const html = renderActivityItem(d);
              if (d.status === "Skipped") feedSkips.insertAdjacentHTML("afterbegin", html);
              else feedSubmits.insertAdjacentHTML("afterbegin", html);
            });
          }
        }
      }
    };

    (function () {
      const _orig = window.toggleUserFilter;
      window.toggleUserFilter = function (email) { _orig(email); _liveSeen = null; renderLiveActivity(); };
    })();

    function renderSessionNote() {
      const anchor = getAnchorEndMs();
      let html =
        '<div style="display:flex; flex-direction:column; gap:8px;">';

      if (anchor === null) {
        html +=
          '<div style="display:flex; align-items:center; gap:8px; color:var(--muted);"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg> No anchor yet.</div>';
        html +=
          '<div style="font-size:11.5px; color:var(--text-2);">The first task starts ' +
          state.config.intervalMinutes +
          " minutes before now.</div>";
      } else {
        const gap = Date.now() - anchor;
        const isContinuous = gap < BREAK_MS;
        const icon = isContinuous
          ? '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--success)" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>'
          : '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--warning)" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>';

        const text = isContinuous ? "Continuous flow" : "Break detected";
        const color = isContinuous ? "var(--success)" : "var(--warning)";

        html +=
          '<div style="display:flex; align-items:center; justify-content:space-between;">';
        html +=
          '<div style="display:flex; align-items:center; gap:6px; font-weight:600; color:' +
          color +
          '; font-size:12px;">' +
          icon +
          text +
          "</div>";
        html +=
          '<div style="font-size:11px; color:var(--muted);">Anchor: <strong>' +
          esc(fmtTime12(anchor)) +
          "</strong></div>";
        html += "</div>";
        html +=
          '<div style="font-size:11.5px; color:var(--text-2);">' +
          (isContinuous
            ? "Next task starts at the anchor time."
            : "Next task ends at the current time.") +
          "</div>";
      }

      html +=
        '<div style="display:flex; align-items:center; gap:6px; margin-top:6px; padding-top:10px; border-top:1px solid var(--glass-line-soft); font-size:11.5px; color:var(--text-2);">';
      html +=
        '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>';
      html +=
        'Interval: <strong style="color:var(--text);">' +
        state.config.intervalMinutes +
        " minutes</strong> per task";
      html += "</div></div>";

      el["session-note"].innerHTML = html;

      const today = tzDateKey(Date.now());
      const recent = state.logEntries
        .filter(function (e) {
          return e.currentDate === today && e.syncStatus !== "Voided";
        })
        .sort(function (a, b) {
          return Date.parse(b.loggedAtISO) - Date.parse(a.loggedAtISO);
        })
        .slice(0, 3);
      if (recent.length) {
        el["session-recent"].hidden = false;
        el["session-recent"].innerHTML =
          "<h4>Recent today</h4>" +
          recent
            .map(function (e) {
              const meta =
                e.status === "Skipped"
                  ? e.skipExplanation || "Skipped"
                  : e.project
                    ? e.project.split("__").pop()
                    : "Submitted";
              return (
                '<div class="sr-item" title="' +
                esc(meta) +
                '">' +
                '<span class="sr-id">' +
                esc(e.taskId) +
                "</span>" +
                '<span style="font-size:10px; color:var(--muted); margin-left:6px; max-width:100px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">' +
                esc(meta) +
                "</span>" +
                '<span class="sr-time">' +
                esc(e.endTime) +
                "</span>" +
                "</div>"
              );
            })
            .join("") +
          '<a href="#" class="sr-link" id="session-see-all">See all in Dashboard →</a>';
        const seeAll = document.getElementById("session-see-all");
        if (seeAll)
          seeAll.addEventListener("click", function (ev) {
            ev.preventDefault();
            switchTab("dashboard");
          });
      } else {
        el["session-recent"].hidden = true;
      }
    }

    (function bindCatalogUi() {
      const $ = function (id) {
        return document.getElementById(id);
      };
      const projAdd = $("cfg-catalog-proj-add"),
        projInp = $("cfg-catalog-proj-input");
      const skipAdd = $("cfg-catalog-skip-add"),
        skipInp = $("cfg-catalog-skip-input");
      const projList = $("cfg-catalog-proj-list"),
        skipList = $("cfg-catalog-skip-list");
      const resetBtn = $("cfg-catalog-reset");

      function doAddProject() {
        if (!projInp) return;
        const r = Catalog.addProject(projInp.value);
        if (!r.ok) {
          toast(r.error, "error", 2400);
          return;
        }
        projInp.value = "";
        renderCatalogUI();
        renderQueue();
        toast("Project added to catalog.", "success", 1600);
      }
      function doAddSkip() {
        if (!skipInp) return;
        const r = Catalog.addSkipReason(skipInp.value);
        if (!r.ok) {
          toast(r.error, "error", 2400);
          return;
        }
        skipInp.value = "";
        renderCatalogUI();
        renderQueue();
        toast("Skip reason added to catalog.", "success", 1600);
      }
      function handleRemove(e) {
        const b = e.target.closest("[data-catalog-remove]");
        if (!b) return;
        const kind = b.getAttribute("data-catalog-remove");
        const name = b.getAttribute("data-name");
        if (!name) return;
        let usage = 0;
        if (kind === "project") {
          usage += state.queue.filter(function (t) {
            return t.project === name;
          }).length;
          usage += state.logEntries.filter(function (x) {
            return x.project === name;
          }).length;
        } else {
          usage += state.queue.filter(function (t) {
            return t.skipReason === name;
          }).length;
          usage += state.logEntries.filter(function (x) {
            return x.skipExplanation === name;
          }).length;
        }
        const msg =
          (usage
            ? usage +
            " queued or logged task(s) still reference this entry. Remove anyway?\n\n"
            : "") + name;
        confirmDialog({
          title: "Remove from catalog?",
          message: msg,
          confirmLabel: "Remove",
          danger: true,
        }).then(function (yes) {
          if (!yes) return;
          const res =
            kind === "project"
              ? Catalog.removeProject(name)
              : Catalog.removeSkipReason(name);
          if (!res.ok) {
            toast(res.error, "error", 3000);
            return;
          }
          renderCatalogUI();
          renderQueue();
          toast("Removed from catalog.", "info", 1600);
        });
      }

      safeBind(projAdd, "click", doAddProject);
      safeBind(skipAdd, "click", doAddSkip);
      safeBind(projInp, "keydown", function (e) {
        if (e.key === "Enter") {
          e.preventDefault();
          doAddProject();
        }
      });
      safeBind(skipInp, "keydown", function (e) {
        if (e.key === "Enter") {
          e.preventDefault();
          doAddSkip();
        }
      });
      safeBind(projList, "click", handleRemove);
      safeBind(skipList, "click", handleRemove);

      const projAll = $("cfg-catalog-proj-all"),
        skipAll = $("cfg-catalog-skip-all");
      const projBulkDel = $("cfg-catalog-proj-bulk-del"),
        skipBulkDel = $("cfg-catalog-skip-bulk-del");

      safeBind(projAll, "change", function (e) {
        if (!projList) return;
        projList
          .querySelectorAll("input[data-catalog-check]")
          .forEach(function (cb) {
            cb.checked = e.target.checked;
          });
        updateBulkDelState();
      });
      safeBind(skipAll, "change", function (e) {
        if (!skipList) return;
        skipList
          .querySelectorAll("input[data-catalog-check]")
          .forEach(function (cb) {
            cb.checked = e.target.checked;
          });
        updateBulkDelState();
      });
      safeBind(projList, "change", function (e) {
        if (e.target.matches("input[data-catalog-check]"))
          updateBulkDelState();
      });
      safeBind(skipList, "change", function (e) {
        if (e.target.matches("input[data-catalog-check]"))
          updateBulkDelState();
      });

      safeBind(projBulkDel, "click", function () {
        const checked = projList.querySelectorAll(
          "input[data-catalog-check]:checked",
        );
        if (!checked.length) return;
        confirmDialog({
          title: "Delete " + checked.length + " project(s)?",
          message:
            "Tasks using these projects will fail validation until corrected.",
          confirmLabel: "Delete",
          danger: true,
        }).then(function (yes) {
          if (!yes) return;
          checked.forEach(function (cb) {
            Catalog.removeProject(cb.getAttribute("data-name"));
          });
          renderCatalogUI();
          renderQueue();
          toast(checked.length + " projects removed.", "info", 2000);
        });
      });
      safeBind(skipBulkDel, "click", function () {
        const checked = skipList.querySelectorAll(
          "input[data-catalog-check]:checked",
        );
        if (!checked.length) return;
        confirmDialog({
          title: "Delete " + checked.length + " skip reason(s)?",
          message:
            "Tasks using these reasons will fail validation until corrected.",
          confirmLabel: "Delete",
          danger: true,
        }).then(function (yes) {
          if (!yes) return;
          checked.forEach(function (cb) {
            Catalog.removeSkipReason(cb.getAttribute("data-name"));
          });
          renderCatalogUI();
          renderQueue();
          toast(checked.length + " skip reasons removed.", "info", 2000);
        });
      });

      safeBind(resetBtn, "click", function () {
        confirmDialog({
          title: "Reset catalog?",
          message:
            "All custom projects and skip reasons will be replaced by the hard-coded defaults. Tasks using items that no longer exist will fail validation until you re-add them.",
          confirmLabel: "Reset catalog",
          danger: true,
        }).then(function (yes) {
          if (!yes) return;
          Catalog.reset();
          renderCatalogUI();
          renderQueue();
          toast("Catalog reset to defaults.", "info", 2200);
        });
      });
    })();

    function syncViewSwitcher() {
      document
        .querySelectorAll(".view-btn[data-view]")
        .forEach(function (btn) {
          btn.setAttribute(
            "aria-pressed",
            String(btn.getAttribute("data-view") === state.dashView),
          );
        });
    }
    function setDashView(v) {
      if (DASH_VIEWS.indexOf(v) === -1) return;
      state.dashView = v;
      Store.set(STORAGE_KEYS.dashView, v);
      syncViewSwitcher();
      if (state.tab === "dashboard") renderDashboard();
    }

    function safeBind(node, event, handler) {
      if (!node) {
        console.warn("[SC3] Missing node for event:", event);
        return;
      }
      try {
        node.addEventListener(event, handler);
        if (node === el["queue"] && el["queue-rest"]) el["queue-rest"].addEventListener(event, handler);
      } catch (err) {
        console.error("[SC3] Failed to bind", event, err);
      }
    }

