      // ---- v3.74: Shop control room (General / Catalogue / Deals / Economy / Activity) ----
      // The editable state lives in saEd and is re-synced from config/shop only when there
      // are no unsaved changes, so the live snapshot never wipes what the admin is typing.
      // Saving writes exactly the shape buyOk() recomputes on the server:
      // { enabled, deal, dealPct, prices, off } - nothing else, so enforced buying never breaks.
      let saTab = "gen", saCat = "all", saLvl = 3, saSearch = "", saDirty = false;
      function saState() {
        const mode = String(shopCfg.deal || "auto");
        return { enabled: shopCfg.enabled !== false, deal: mode === "off" ? "off" : mode.indexOf("pick:") === 0 ? "pick" : "auto", dealPick: mode.indexOf("pick:") === 0 ? mode.slice(5) : "", dealPct: dealPct(), prices: Object.assign({}, shopCfg.prices || {}), off: offList().slice() };
      }
      let saEd = saState();
      const saTile = function (v, l) { return '<div class="sa-tile"><b>' + v + '</b><small>' + l + '</small></div>'; };
      const saPic = function () {
        return (state.user && state.user.picture) || ("data:image/svg+xml;utf8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96"><rect width="96" height="96" fill="#6b7280"/><text x="48" y="64" font-size="46" text-anchor="middle" fill="#fff" font-family="sans-serif">' + esc(String((state.user && state.user.name) || "A").charAt(0).toUpperCase()) + '</text></svg>'));
      };
      // the same live previews the inventory modal shows (ring on an avatar, bubble sample, name colour)
      function admPrev(it) {
        const col = frameColor(saLvl);
        if (it.slot === "ring") return '<img class="sa-av" src="' + esc(saPic()) + '" alt="" data-afp="1" data-af="' + saLvl + '"' + (it.id !== "hanko" ? ' data-afs="' + it.id + '"' : "") + ' style="--af-c:' + esc(col) + '" />';
        if (it.slot === "pg") return '<span class="inv-pgsw"><span class="pgbg" data-t="' + THEME_OF[it.id] + '">' + nbxHTML(THEME_OF[it.id]) + '</span><span class="pgbg-fx" style="' + esc(pgFxStyle(it)) + '"></span></span>';
        if (it.slot === "deco") return '<span class="inv-nbsw"><span class="nbx" data-t="' + THEME_OF[it.id] + '">' + nbxHTML(THEME_OF[it.id]) + '</span></span>';
        if (it.slot === "bub") return '<span class="chat-bub bs-' + it.cls + ' sa-pv">Nice work!</span>';
        if (it.slot === "nm") return '<b class="nc-' + it.cls + ' sa-pvn">' + esc(String((state.user && state.user.name) || "You").split(" ")[0]) + '</b>';
        if (it.slot === "bd") return '<span class="sa-pvb bdx-' + it.id + '">' + it.emoji + '</span>';
        return '<span class="chat-tt sa-pvt ttx-' + it.id + '">' + esc(it.text) + '</span>';
      }
      function saVis() {
        const q = saSearch.trim().toLowerCase();
        return ITEMS.filter(function (x) {
          return x.price > 0 && (saCat === "all" || tabOf(x.slot) === saCat) && (!q || (x.name + " " + (x.jp || "") + " " + (x.desc || "")).toLowerCase().indexOf(q) >= 0);
        });
      }
      function saCard(it) {
        const off = saEd.off.indexOf(it.id) >= 0, cur = typeof saEd.prices[it.id] === "number" ? saEd.prices[it.id] : "", dl = dealItem();
        return '<div class="sa-card' + (off ? " off" : "") + '">' +
          '<div class="sa-pvw">' + admPrev(it) + '</div>' +
          '<div class="sa-meta"><b>' + esc(it.name) + '</b>' + (it.jp ? '<i>' + esc(it.jp) + '</i>' : '') + '<small>' + esc(it.desc || "") + '</small></div>' +
          '<div class="sa-price"><span>default ' + fmt(it.price) + (dl && dl.id === it.id ? ' · <b style="color:var(--warning)">deal today</b>' : '') + '</span>' +
          '<input type="number" class="sa-pr" data-id="' + it.id + '" min="0" step="100" placeholder="' + it.price + '" value="' + cur + '" inputmode="numeric" aria-label="Price override for ' + esc(it.name) + '">' +
          (cur !== "" ? '<button type="button" class="nh-link sa-reset" data-id="' + it.id + '">reset override</button>' : '') + '</div>' +
          '<label class="sa-hide"><input type="checkbox" class="sa-off" data-id="' + it.id + '"' + (off ? " checked" : "") + '><span>hidden from shop</span></label></div>';
      }
      function saGroup(title, list) { return '<h3 class="sa-grp">' + esc(title) + '</h3><div class="sa-grid">' + list.map(saCard).join("") + '</div>'; }
      function saCatalogue() {
        const vis = saVis();
        let grid = "";
        if (saCat === "all") CATS.forEach(function (cat) { const g = vis.filter(function (x) { return tabOf(x.slot) === cat[0]; }); if (g.length) grid += saGroup(cat[1], g); });
        else GROUPS[saCat].forEach(function (g) { const list = vis.filter(function (x) { return x.slot === g[0]; }); if (list.length) grid += saGroup(g[1], list); });
        return '<div class="sa-tools"><input type="search" class="text-input" id="sa-q" placeholder="Search items…" value="' + esc(saSearch) + '" maxlength="40" autocomplete="off" aria-label="Search items">' +
          '<span class="sa-chips">' + ["all"].concat(CATS.map(function (c) { return c[0]; })).map(function (c) { return '<button type="button" class="sa-chip' + (saCat === c ? " on" : "") + '" data-sacat="' + c + '">' + (c === "all" ? "All" : (CATS.filter(function (x) { return x[0] === c; })[0] || ["", ""])[1]) + '</button>'; }).join("") + '</span>' +
          '<span class="sa-chips" title="Preview level for rings">' + [1, 2, 3].map(function (n) { return '<button type="button" class="sa-chip' + (saLvl === n ? " on" : "") + '" data-salv="' + n + '">Lv ' + n + '</button>'; }).join("") + '</span></div>' +
          (grid || '<p class="nh-muted">No items match.</p>') +
          '<div class="sa-bulk"><b>Bulk</b><label>adjust ±% <input type="number" id="sa-pct" value="10" min="-95" max="400" step="5"></label><button type="button" class="btn tiny" id="sa-apply">Apply to listed</button>' +
          '<label>round to <select id="sa-round"><option value="100">100</option><option value="500">500</option><option value="1000">1 000</option></select></label><button type="button" class="btn tiny" id="sa-roundall">Round listed</button>' +
          '<button type="button" class="btn ghost tiny" id="sa-resetall">Reset all prices</button>' +
          '<span class="nh-muted">' + saEd.off.length + ' hidden · ' + Object.keys(saEd.prices).length + ' overridden</span></div>';
      }
      function saGeneral() {
        return '<div class="panel glass md-card"><label class="shop-sw"><input type="checkbox" id="sa-en"' + (saEd.enabled ? " checked" : "") + '> <b>Shop open</b></label><span class="nh-muted">Turn off to close buying for everyone. People can still equip what they own.</span></div>' +
          (saEd.enabled ? '' : '<div class="inv-closed">Preview: buyers see “The shop is closed for now. You can still equip what you own.”</div>') +
          '<div class="panel glass md-card"><div class="nh-card-head"><strong>Test mode</strong><span class="nh-muted">admin only, private</span></div>' +
          '<p class="cm-note">Test mode lives in the Aura Inventory window (the header shop button): tick <b>Test mode</b> there to wear any item for free. Nothing is spent, saved or shown to others. ' + (testMode() ? '<b style="color:var(--warning)">Test mode is ON in this browser right now.</b>' : 'Test mode is currently off in this browser.') + '</p></div>';
      }
      function saDeals() {
        const dl = dealItem(), pct = saEd.dealPct;
        return '<div class="panel glass md-card"><div class="nh-card-head"><strong>Daily deal</strong><span class="nh-muted">live preview of the saved settings</span></div>' +
          (dl ? '<div class="sa-deal"><div class="sa-pvw">' + admPrev(dl) + '</div><div class="sa-dmeta"><b>' + esc(dl.name) + '</b><small>' + esc(dl.desc || "") + '</small>' +
          '<div class="sa-dealp"><s>' + fmt(baseOf(dl)) + '</s><b>' + fmt(Math.round(baseOf(dl) * (100 - pct) / 100)) + '</b><i>-' + pct + '%</i></div>' +
          '<small class="nh-muted">' + (String(shopCfg.deal || "auto").indexOf("pick:") === 0 ? "Pinned by an admin." : "Rotates automatically every day.") + '</small></div></div>'
          : '<p class="nh-muted">No deal right now. Saving with “No deal” keeps it off for everyone.</p>') +
          '<div class="shop-row" style="margin-top:12px"><b>Daily deal</b><select id="sa-deal"><option value="auto"' + (saEd.deal === "auto" ? " selected" : "") + '>Automatic (rotates daily)</option><option value="off"' + (saEd.deal === "off" ? " selected" : "") + '>No deal</option><option value="pick"' + (saEd.deal === "pick" ? " selected" : "") + '>Pick an item</option></select>' +
          '<select id="sa-deal-item">' + ITEMS.filter(function (x) { return x.price > 0; }).map(function (x) { return '<option value="' + x.id + '"' + (x.id === saEd.dealPick ? " selected" : "") + '>' + esc(x.name) + '</option>'; }).join("") + '</select>' +
          '<label>Discount <input type="number" id="sa-deal-pct" min="5" max="90" step="5" value="' + pct + '"> %</label></div>' +
          '<p class="nh-muted cm-note" style="margin-top:10px">The automatic rotation follows the day key, so saving does not reshuffle today\u2019s deal. Prices are enforced server-side: buyers always pay exactly what the preview shows.</p></div>';
      }
      async function saEconomy() {
        const box = document.getElementById("sa-eco"); if (!box) return;
        box.innerHTML = '<p class="nh-muted">Loading…</p>';
        let users = [];
        try {
          const s = await db.collection("users").limit(500).get();
          s.forEach(function (d) { users.push(d.data()); });
        } catch (e) { }
        if (!users.length) { box.innerHTML = '<p class="nh-muted">Could not read the users collection right now.</p>'; return; }
        let spent = 0, items = 0, buyers = 0, earned = 0;
        users.forEach(function (u) { const own = Array.isArray(u.auraOwned) ? u.auraOwned : []; spent += Number(u.auraSpent) || 0; items += own.length; if (own.length) buyers++; earned += Number(u.aura) || 0; });
        box.innerHTML = '<div class="sa-tiles">' + saTile(fmt(spent), "aura spent on looks") + saTile(fmt(items), "items owned") + saTile(buyers, "people bought something") + saTile(fmt(earned), "lifetime aura earned") + '</div>' +
          '<div class="panel glass md-card" style="margin-top:14px"><div class="nh-card-head"><strong>Purchase log</strong><span class="nh-muted">new in v3.74</span></div>' +
          '<p class="cm-note">Every real buy is written to the <b>shopLog</b> collection (who, what, price, deal or not) and listed on the Activity tab. To switch it on, add a read rule for admins for <b>shopLog</b> that mirrors your activity rule, plus a create rule for signed-in users - the exact snippet is in the v3.74 change notes. Until the rules are published the writes are skipped silently and buying keeps working exactly as before.</p></div>';
      }
      async function saActivity() {
        const box = document.getElementById("sa-act"); if (!box) return;
        box.innerHTML = '<p class="nh-muted">Loading…</p>';
        let docs = [];
        try {
          const s = await db.collection("shopLog").orderBy("at", "desc").limit(100).get();
          s.forEach(function (d) { const x = d.data(); x.id = d.id; docs.push(x); });
        } catch (e) {
          box.innerHTML = '<div class="panel glass md-card"><strong>Purchase log</strong><p class="cm-note">Could not read <b>shopLog</b>. The collection is new: give admins read access (mirror your activity rule) and every buy from then on lands here automatically.</p></div>';
          return;
        }
        if (!docs.length) { box.innerHTML = '<div class="panel glass md-card"><strong>Purchase log</strong><p class="nh-muted">No purchases logged yet. Buys from now on land here automatically.</p></div>'; return; }
        const byItem = {}, wk = [0, 0, 0, 0];
        const now = Date.now(), dow = (new Date(now).getDay() + 6) % 7, mon = now - dow * 86400000;
        docs.forEach(function (x) {
          byItem[x.itemName || x.item || "?"] = (byItem[x.itemName || x.item || "?"] || 0) + 1;
          const t = x.at && x.at.toMillis ? x.at.toMillis() : 0;
          const w = Math.floor((mon - t) / (7 * 86400000));
          if (w >= 0 && w < 4) wk[w] += Number(x.price) || 0;
        });
        const mx = Math.max.apply(null, [1].concat(wk));
        const top = Object.keys(byItem).map(function (k) { return [k, byItem[k]]; }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 6);
        const when = function (x) { const t = x.at && x.at.toMillis ? x.at.toMillis() : 0; return t ? new Date(t).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }) : "—"; };
        box.innerHTML = '<div class="sa-tiles" style="margin-bottom:14px">' + saTile(fmt(docs.length), "logged buys") + saTile(fmt(wk[0]), "aura spent this week") + saTile(top.length, "distinct items") + '</div>' +
          '<div class="cm-stats-grid">' +
          '<div class="panel glass md-card"><div class="nh-card-head"><strong>Aura spent per week</strong><span class="nh-muted">4 weeks</span></div><div class="sa-weeks">' +
          ["3w ago", "2w ago", "last wk", "this wk"].map(function (l, i) { return '<div class="sa-week" title="' + fmt(wk[3 - i]) + ' aura"><i style="height:' + (wk[3 - i] ? Math.max(6, wk[3 - i] / mx * 54) : 3) + 'px"></i><small>' + l + '</small></div>'; }).join("") + '</div></div>' +
          '<div class="panel glass md-card"><div class="nh-card-head"><strong>Top items</strong><span class="nh-muted">by buys</span></div><div class="cm-top">' +
          top.map(function (p) { return '<div class="cm-top-row"><b>' + esc(p[0]) + '</b><span class="cm-track"><i style="width:' + Math.max(6, p[1] / top[0][1] * 100) + '%"></i></span><span>' + p[1] + '</span></div>'; }).join("") + '</div></div></div>' +
          '<div class="sa-logwrap" style="margin-top:14px"><table class="sa-log"><thead><tr><th>When</th><th>Who</th><th>Item</th><th>Price</th><th>Deal</th></tr></thead><tbody>' +
          docs.slice(0, 60).map(function (x) { return '<tr><td>' + esc(when(x)) + '</td><td>' + esc(String(x.name || x.email || "?")) + '</td><td>' + esc(String(x.itemName || x.item || "?")) + '</td><td class="num">' + fmt(Number(x.price) || 0) + '</td><td>' + (x.deal ? '<span class="sa-chip on">deal</span>' : "—") + '</td></tr>'; }).join("") +
          '</tbody></table></div><div class="md-actions" style="margin-top:10px"><button class="btn tiny" id="sa-act-refresh" type="button">Refresh</button></div>';
      }
      function buildShopAdmin(force) {
        const box = document.getElementById("shop-admin"); if (!box || !isOwner()) return; { const pn = box.closest(".panel"); if (pn) pn.classList.add("adm-solid"); }
        const sig = JSON.stringify(shopCfg) + "|" + saTab + "|" + saCat + "|" + saLvl + "|" + saSearch + "|" + (saDirty ? 1 : 0) + "|" + ITEMS.length;
        if (!force && box.getAttribute("data-sig") === sig) return;
        if (!force && box.contains(document.activeElement) && document.activeElement.tagName !== "BODY") return;   // never re-render under the admin's cursor
        if (!saDirty) saEd = saState();
        box.setAttribute("data-sig", sig);
        const tabs = [["gen", "General"], ["cat", "Catalogue"], ["deal", "Deals"], ["eco", "Economy"], ["act", "Activity"], ["pack", "Packs"]];
        let body = "";
        if (saTab === "gen") body = saGeneral();
        else if (saTab === "cat") body = saCatalogue();
        else if (saTab === "deal") body = saDeals();
        else if (saTab === "eco") body = '<div id="sa-eco"><p class="nh-muted">Loading…</p></div>';
        else if (saTab === "pack") body = pkAdminHtml();
        else body = '<div id="sa-act"><p class="nh-muted">Loading…</p></div>';
        box.innerHTML = '<div class="sa-sub">' + tabs.map(function (t) { return '<button type="button" class="seg-btn' + (saTab === t[0] ? " on" : "") + '" data-sat="' + t[0] + '" aria-pressed="' + (saTab === t[0]) + '">' + t[1] + '</button>'; }).join("") + '</div>' + body +
          '<div class="sa-save' + (saDirty ? " on" : "") + '"><span>' + (saDirty ? "You have unsaved changes" : "Everything saved") + '</span><span class="sa-savebtns"><button type="button" class="btn ghost tiny" id="sa-discard"' + (saDirty ? "" : " disabled") + '>Discard</button><button type="button" class="btn primary tiny" id="sa-save"' + (saDirty ? "" : " disabled") + '>Save changes</button></span></div>';
        if (saTab === "eco") saEconomy();
        if (saTab === "act") saActivity();
      }
      function saMark() {
        saDirty = true;
        const box = document.getElementById("shop-admin"); if (!box) return;
        const bar = box.querySelector(".sa-save");
        if (bar) { bar.classList.add("on"); const s = bar.querySelector("span"); if (s) s.textContent = "You have unsaved changes"; }
        const sv = box.querySelector("#sa-save"), dc = box.querySelector("#sa-discard");
        if (sv) sv.disabled = false; if (dc) dc.disabled = false;
      }
      function saveShop(reset) {
        const box = document.getElementById("shop-admin"); if (!box || !isOwner() || typeof db === "undefined") return;
        const ref = db.collection("config").doc("shop");
        const done = function () { saDirty = false; saEd = saState(); toast(reset ? "Shop reset to defaults." : "Shop saved. Users update live.", "success", 2800); buildShopAdmin(true); };
        const fail = function (e) { console.warn("shop save", e); toast("Could not save. Check the config rule is published.", "error", 4000); };
        if (reset) { saEd = { enabled: true, deal: "auto", dealPick: "", dealPct: 30, prices: {}, off: [] }; return ref.delete().then(done).catch(fail); }
        const prices = {}, off = [];
        // only store real overrides; prices are rounded to the nearest 100 exactly like before
        Object.keys(saEd.prices).forEach(function (id) { const v = saEd.prices[id]; if (BY[id] && typeof v === "number" && v >= 0 && v !== BY[id].price) prices[id] = Math.round(v / 100) * 100; });
        saEd.off.forEach(function (id) { if (BY[id] && BY[id].price > 0) off.push(id); });
        const dm = saEd.deal === "pick" ? "pick:" + (BY[saEd.dealPick] ? saEd.dealPick : "") : saEd.deal;
        const pct = Math.min(90, Math.max(5, Math.round((Number(saEd.dealPct) || 30) / 5) * 5));
        ref.set({ enabled: saEd.enabled, deal: dm, dealPct: pct, prices: prices, off: off, updatedAt: firebase.firestore.FieldValue.serverTimestamp() }).then(done).catch(fail);
      }
      document.addEventListener("input", function (e) {
        const box = document.getElementById("shop-admin"); if (!box || !box.contains(e.target)) return;
        const t = e.target;
        if (t.id === "sa-q") { saSearch = t.value; const pos = t.selectionStart; buildShopAdmin(true); const q2 = document.getElementById("sa-q"); if (q2) { q2.focus(); try { q2.setSelectionRange(pos, pos); } catch (er) { } } return; }
        const pr = t.closest && t.closest(".sa-pr");
        if (pr) {
          const id = pr.getAttribute("data-id"), v = String(pr.value || "").trim();
          if (v === "") delete saEd.prices[id];
          else { const n = Math.max(0, Math.round(Number(v))); if (isFinite(n) && n > 0 && BY[id]) saEd.prices[id] = n; }
          saMark(); return;
        }
      });
      document.addEventListener("change", function (e) {
        const box = document.getElementById("shop-admin"); if (!box || !box.contains(e.target)) return;
        const t = e.target;
        if (t.classList && t.classList.contains("sa-pr")) return buildShopAdmin(true);
        if (t.id === "sa-en") { saEd.enabled = t.checked; saMark(); return buildShopAdmin(true); }
        if (t.classList && t.classList.contains("sa-off")) { const id = t.getAttribute("data-id"), i = saEd.off.indexOf(id); if (t.checked && i < 0) saEd.off.push(id); if (!t.checked && i >= 0) saEd.off.splice(i, 1); saMark(); return buildShopAdmin(true); }
        if (t.id === "sa-deal") { if (t.value === "pick" && !BY[saEd.dealPick]) { const first = ITEMS.filter(function (x) { return x.price > 0; })[0]; saEd.dealPick = first ? first.id : ""; } saEd.deal = t.value; saMark(); return buildShopAdmin(true); }
        if (t.id === "sa-deal-item") { saEd.dealPick = t.value; saEd.deal = "pick"; saMark(); return buildShopAdmin(true); }
        if (t.id === "sa-deal-pct") { saEd.dealPct = Math.min(90, Math.max(5, Math.round((Number(t.value) || 30) / 5) * 5)); saMark(); return; }
      });
      document.addEventListener("click", function (e) {
        const box = document.getElementById("shop-admin"); if (!box) return;
        const sat = e.target.closest("[data-sat]"); if (sat && box.contains(sat)) { saTab = sat.getAttribute("data-sat"); saSearch = ""; return buildShopAdmin(true); }
        if (!box.contains(e.target)) return;
        const sc = e.target.closest("[data-sacat]"); if (sc) { saCat = sc.getAttribute("data-sacat"); return buildShopAdmin(true); }
        const sl = e.target.closest("[data-salv]"); if (sl) { saLvl = Number(sl.getAttribute("data-salv")) || 3; return buildShopAdmin(true); }
        const rs = e.target.closest(".sa-reset"); if (rs) { delete saEd.prices[rs.getAttribute("data-id")]; saMark(); return buildShopAdmin(true); }
        if (e.target.closest("#sa-save")) return saveShop(false);
        if (e.target.closest("#sa-discard")) { saDirty = false; saEd = saState(); return buildShopAdmin(true); }
        if (e.target.closest("#sa-apply")) { const p = Math.max(-95, Math.min(400, Number(box.querySelector("#sa-pct") && box.querySelector("#sa-pct").value) || 0)); saVis().forEach(function (x) { const nv = Math.max(0, Math.round(baseOf(x) * (100 + p) / 100)); if (nv !== x.price || typeof saEd.prices[x.id] === "number") saEd.prices[x.id] = nv; }); saMark(); return buildShopAdmin(true); }
        if (e.target.closest("#sa-roundall")) { const r = Math.max(1, Number(box.querySelector("#sa-round") && box.querySelector("#sa-round").value) || 100); saVis().forEach(function (x) { const b = typeof saEd.prices[x.id] === "number" ? saEd.prices[x.id] : baseOf(x); saEd.prices[x.id] = Math.max(0, Math.round(b / r) * r); }); saMark(); return buildShopAdmin(true); }
        if (e.target.closest("#sa-resetall") && window.confirm("Reset every price override? Hidden items stay hidden.")) { saEd.prices = {}; saMark(); return buildShopAdmin(true); }
        if (e.target.closest("#sa-act-refresh")) return saActivity();
      });
      setInterval(function () { if (!document.hidden) { listenShop(); paintShopBtn(); buildShopAdmin(false); } }, 3000);
