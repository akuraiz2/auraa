      // ===== v5.00 thank-you gift: the Relic Vault is gone, every player gets 100,000 Aura once =====
      function giftOnce() {
        const m = meE(); if (!m || typeof db === "undefined") return;
        const ref = db.collection("users").doc(m), GID = "vault_bye_v5";
        db.runTransaction(function (tx) {
          return tx.get(ref).then(function (d) {
            const x = d.exists ? d.data() : null; if (!x) return 0;
            const g = Object.assign({}, x.auraGift || {}); if (g[GID]) return 0;
            g[GID] = Date.now(); const t = (Number(x.aura) || 0) + 100000; tx.set(ref, { aura: t, auraGift: g }, { merge: true }); return t;
          });
        }).then(function (t) {
          if (!t) return; st.total = t; saveSt(); if (window.__invDraw) window.__invDraw();
          toast("The Relic Vault is retired. You got 100,000 Aura. Try the Daily spin in the Shop.", "success", 6500);
          try { if (window.AuraNotify) AuraNotify.local("shop", "Thank you gift: 100,000 Aura. The Relic Vault is retired; the Daily spin is its new home.", { key: "gift-vault-v5", once: true }); } catch (e) { }
        }).catch(function () { });
      }
      setTimeout(function () { if (state.user) giftOnce(); }, 4000);
      function showShop() { if (document.getElementById("tab-shop") && !document.getElementById("tab-shop").hidden) switchTab("shop"); else openInventory(); }
      function openInventory(asPage) {
        const root = asPage === true ? document.getElementById("shop-page") : el["modal-root"]; if (!root || !state.user) return;
        const PG = asPage === true; let flt = "all", srt = "feat", sel = null;
        let lvl = selfLevel() || 3, tab = "ring", pending = null, pT = null, busy = false, tr = {};
        if (PG && window.__spGo) { tab = window.__spGo; window.__spGo = null; }
        else if (PG && wS && wAvail().free > 0 && !window.__spSeen) { window.__spSeen = 1; tab = "spin"; }
        const pic = state.user.picture || ("data:image/svg+xml;utf8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96"><rect width="96" height="96" fill="#6b7280"/><text x="48" y="64" font-size="46" text-anchor="middle" fill="#fff" font-family="sans-serif">' + esc(String(state.user.name || "?").charAt(0).toUpperCase()) + '</text></svg>'));
        root.hidden = false;
        try { Store.set("sc3tf.dealSeen", tzDateKey(Date.now())); } catch (e) { }
        function close() { clearTimeout(pT); if (PG) { if (window.__invKey) document.removeEventListener("keydown", window.__invKey); window.__invKey = null; switchTab("capture"); return; } window.__invDraw = null; document.removeEventListener("keydown", onKey); root.hidden = true; root.innerHTML = ""; }
        function onKey(e) {
          if (PG && state.tab !== "shop") return;
          if (e.key === "Escape") return close();
          if (PG && (e.key === "t" || e.key === "T") && sel && !/INPUT|TEXTAREA|SELECT/.test((e.target && e.target.tagName) || "")) { const it = BY[sel]; if (it) { if (tr[it.slot] === it.id) delete tr[it.slot]; else tr[it.slot] = it.id; draw(); } }
        }
        if (window.__invKey) document.removeEventListener("keydown", window.__invKey);
        window.__invKey = onKey; document.addEventListener("keydown", onKey);
        function preview(it, col) {
          if (it.slot === "ring") return '<img src="' + esc(pic) + '" alt="" data-afp="1" data-af="' + lvl + '"' + (it.id !== "hanko" ? ' data-afs="' + it.id + '"' : "") + ' style="--af-c:' + esc(col) + '" />';
          if (it.slot === "pg") return '<div class="inv-pgsw"><div class="pgbg" data-t="' + THEME_OF[it.id] + '">' + nbxHTML(THEME_OF[it.id]) + '</div><div class="pgbg-fx" style="' + esc(pgFxStyle(it)) + '"></div></div>';
        if (it.slot === "deco") return '<div class="inv-nbsw"><div class="nbx" data-t="' + THEME_OF[it.id] + '">' + nbxHTML(THEME_OF[it.id]) + '</div></div>';
          if (it.slot === "bub") return '<div class="chat-bub bs-' + it.cls + ' inv-pv">Nice work!</div>';
          if (it.slot === "nm") return '<b class="nc-' + it.cls + ' inv-pvn">' + esc(String(state.user.name || "You").split(" ")[0]) + '</b>';
          if (it.slot === "bd") return '<span class="inv-pvb bdx-' + it.id + '">' + it.emoji + '</span>';
          return '<span class="chat-tt inv-pvt ttx-' + it.id + '">' + esc(it.text) + '</span>';
        }
        function card(it, col, dealId) {
          const o = owns(it.id), eq = isEq(it), pr = priceOf(it), deal = dealId === it.id;
          let act;
          if (eq) act = it.slot === "ring" ? '<button type="button" class="btn ghost tiny" disabled>Equipped</button>' : '<button type="button" class="btn ghost tiny" data-un="' + it.slot + '">Unequip</button>';
          else if (o) act = '<button type="button" class="btn primary tiny" data-eq="' + it.id + '">Equip</button>';
          else if (!shopOpen()) act = '<button type="button" class="btn ghost tiny" disabled>Shop closed</button>';
          else if (pending === it.id) act = '<button type="button" class="btn primary tiny" data-buy="' + it.id + '">Confirm purchase</button>';
          else act = '<button type="button" class="btn primary tiny" data-buy="' + it.id + '">Buy</button>';
          return '<article class="inv-card' + (eq ? " on" : "") + (o ? "" : " locked") + '">' + (deal && !o ? '<span class="inv-ribbon">-' + dealPct() + '%</span>' : "") + '<div class="inv-prev">' + preview(it, col) + '</div>' +
            '<div class="inv-name">' + esc(it.name) + (it.jp ? ' <span class="inv-jp">' + it.jp + '</span>' : "") + '</div><p class="inv-desc">' + esc(it.desc) + '</p>' + (o ? '<div class="inv-price own">Owned</div>' : '<div class="inv-price">' + (deal ? '<s>' + fmt(it.price) + '</s>' : "") + '<b>' + fmt(pr) + '</b><span>aura</span></div>' + (balance() < pr && shopOpen() ? '<div class="inv-need">Save ' + compact(pr - balance()) + ' more</div>' : "")) + act + '<button type="button" class="btn ghost tiny inv-try' + (tr[it.slot] === it.id ? " on" : "") + '" data-try="' + it.id + '">' + (tr[it.slot] === it.id ? "Trying" : "Try") + '</button></article>';
        }
        function scene() {
          const e = st.eq || {}, mine = function (slot, id) { return id && owns(id) ? id : ""; };
          const cur = { ring: mine("ring", st.ring || "hanko") || "hanko", deco: mine("deco", e.deco), bub: mine("bub", e.bub), nm: mine("nm", e.nm), bd: mine("bd", e.bd), tt: mine("tt", e.tt) };
          const use = function (k) { return tr[k] !== undefined ? tr[k] : cur[k]; };
          const lk = look({ b: use("bub"), n: use("nm"), d: use("bd"), t: use("tt") }), th = THEME_OF[use("deco")] || "", rg = use("ring"), nm = esc(String(state.user.name || "You").split(" ")[0]);
          return '<div class="inv-scene"><div class="inv-scene-h"><b>Preview</b><span>Try anything here. Nothing is spent or saved.</span>' + (Object.keys(tr).length ? '<button type="button" class="nh-link" data-trreset>Reset</button>' : "") + '</div>' +
            '<div class="inv-mock-nav">' + (th ? '<div class="nbx" data-t="' + th + '">' + nbxHTML(th) + '</div>' : "") + '<span class="mk-brand">AURA</span><span class="mk-pill"><img src="' + esc(pic) + '" alt="" data-afp="1" data-af="' + lvl + '"' + (rg && rg !== "hanko" ? ' data-afs="' + rg + '"' : "") + ' style="--af-c:' + esc(frameColor(lvl)) + '" /><span class="mk-n">' + nm + '</span></span></div>' +
            '<div class="inv-mock-chat"><img src="' + esc(pic) + '" alt="" data-afp="1" data-af="' + lvl + '"' + (rg && rg !== "hanko" ? ' data-afs="' + rg + '"' : "") + ' style="--af-c:' + esc(frameColor(lvl)) + '" /><div><div class="inv-mc-n"><b class="' + lk.nm + '">' + nm + '</b>' + lk.badge + '</div>' + (lk.title ? '<div class="chat-tt' + (lk.ttc || "") + '">' + esc(lk.title) + '</div>' : "") + '<div class="chat-bub' + lk.bub + ' inv-pv">Nice work today!</div></div></div></div>';
        }
        function draw() {
          if (wSpin) return;
          const scEl = root.querySelector(".inv-modal"), keep = scEl ? scEl.scrollTop : 0;
          drawIn(); try { pgFill(); } catch (e) { } const n = root.querySelector(".inv-modal"); if (n && keep) n.scrollTop = keep;
        }

        // ---- v3.97 Shop page (full redesign; same data-* actions as the popup) ----
        const SP_I = {
          ring: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/>',
          nav: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18"/>',
          chat: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
          me: '<circle cx="12" cy="8" r="4"/><path d="M6 21v-1a6 6 0 0 1 12 0v1"/>',
          vault: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="12" cy="12" r="3"/><path d="M12 9v-1M12 16v-1"/>',
          spin: '<circle cx="12" cy="12" r="9"/><path d="M12 3v9l6.4 6.4M12 12 5.6 18.4M12 12H3"/>',
          coin: '<circle cx="12" cy="12" r="9"/><path d="M14.5 9.5c-.5-1-1.5-1.5-2.5-1.5-1.4 0-2.5.8-2.5 2s1.1 1.7 2.5 2 2.5.8 2.5 2-1.1 2-2.5 2c-1 0-2-.5-2.5-1.5M12 6.5v1.5M12 16v1.5"/>',
          eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
          check: '<path d="M20 6 9 17l-5-5"/>',
          tag: '<path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
          lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
          shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>'
        };
        const spi = function (k, w) { return '<svg viewBox="0 0 24 24" width="' + (w || 16) + '" height="' + (w || 16) + '" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + SP_I[k] + '</svg>'; };
        const tierOf = function (it) { if (window.AuraRarity) { const r = AuraRarity.fromItem(it); return [r.id, r.label]; } const b = Number(it.price) || 0; return b >= 600000 ? ["leg", "Legendary"] : b >= 300000 ? ["epi", "Epic"] : b >= 120000 ? ["rar", "Rare"] : ["com", "Common"]; };
        const shown = function (x) { return offList().indexOf(x.id) < 0 || owns(x.id); };
        function spCard(it, col, dealId) {
          const o = owns(it.id), eq = isEq(it), pr = priceOf(it), deal = dealId === it.id && !o, tr0 = tierOf(it), bal = balance(), trying = tr[it.slot] === it.id;
          let act;
          if (eq) act = it.slot === "ring" ? "" : '<button type="button" class="sp-btn" data-un="' + it.slot + '">Unequip</button>';
          else if (o) act = '<button type="button" class="sp-btn pri" data-eq="' + it.id + '">Equip</button>';
          else if (!shopOpen()) act = '<button type="button" class="sp-btn" disabled>Shop closed</button>';
          else if (pending === it.id) act = '<button type="button" class="sp-btn pri go" data-buy="' + it.id + '">Confirm buy</button>';
          else if (bal < pr) act = '<button type="button" class="sp-btn" data-buy="' + it.id + '">' + spi("lock", 13) + 'Buy</button>';
          else act = '<button type="button" class="sp-btn pri" data-buy="' + it.id + '">Buy</button>';
          const price = o ? '<span class="sp-own">' + spi("check", 13) + (eq ? "Equipped" : "Owned") + '</span>' :
            '<span class="sp-pr">' + spi("coin", 14) + '<b>' + compact(pr) + '</b>' + (deal ? '<s>' + compact(it.price) + '</s>' : "") + '</span>';
          const need = !o && shopOpen() && bal < pr ? '<div class="sp-need"><span class="sp-track"><i style="width:' + Math.max(3, Math.min(100, Math.round(bal / pr * 100))) + '%"></i></span><span>Save ' + compact(pr - bal) + ' more</span></div>' : "";
          const note = pending === it.id ? '<p class="sp-promise">' + spi("shield", 12) + 'If it is ever removed, you get your aura back.</p>' : "";
          return '<article class="sp-card t-' + tr0[0] + (eq ? " eq" : "") + (o ? " own" : "") + (trying ? " trying" : "") + '">' +
            '<div class="sp-stage inv-prev">' + preview(it, col) + '</div>' +
            '<span class="sp-tier">' + tr0[1] + '</span>' + (deal ? '<span class="sp-deal">-' + dealPct() + '%</span>' : "") +
            '<div class="sp-info"><div class="sp-name">' + esc(it.name) + (it.jp ? ' <span class="inv-jp">' + it.jp + '</span>' : "") + '</div><p class="sp-desc" title="' + esc(it.desc || "") + '">' + esc(it.desc || "") + '</p></div>' +
            '<div class="sp-foot">' + price + '<span class="sp-acts"><button type="button" class="sp-try' + (trying ? " on" : "") + '" data-try="' + it.id + '" aria-label="' + (trying ? "Stop trying " : "Try ") + esc(it.name) + '" title="' + (trying ? "Stop trying" : "Try it on") + '">' + spi("eye", 15) + '</button>' + act + '</span></div>' + need + note + '</article>';
        }
        function hcAct(it, big) {
          const o = owns(it.id), eq = isEq(it), pr = priceOf(it), bal = balance(), c = "hc-btn" + (big ? " big" : "");
          if (eq) return it.slot === "ring" ? '<button type="button" class="' + c + '" disabled>Equipped</button>' : '<button type="button" class="' + c + '" data-un="' + it.slot + '">Unequip</button>';
          if (o) return '<button type="button" class="' + c + ' go" data-eq="' + it.id + '">Equip</button>';
          if (it.spinOnly) return '<button type="button" class="' + c + ' sx" data-goto="spin">Win in Daily Spin</button>';
          if (!shopOpen()) return '<button type="button" class="' + c + '" disabled>Shop closed</button>';
          if (pending === it.id) return '<button type="button" class="' + c + ' go hot" data-buy="' + it.id + '">Confirm buy</button>';
          if (bal < pr) return '<button type="button" class="' + c + '" disabled>Save ' + compact(pr - bal) + ' more</button>';
          return '<button type="button" class="' + c + ' go" data-buy="' + it.id + '">Buy</button>';
        }
        function hcCard(it, col, dealId) {
          const o = owns(it.id), eq = isEq(it), pr = priceOf(it), deal = dealId === it.id && !o, t0 = tierOf(it);
          const price = o ? '<span class="hc-own">' + (eq ? "Equipped" : "Owned") + '</span>' : it.spinOnly ? '<span class="hc-pr hc-sx">Spin exclusive</span>' : '<span class="hc-pr">' + fmt(pr) + (deal ? ' <s>' + fmt(it.price) + '</s>' : "") + '</span>';
          const wl = wishes().indexOf(it.id) >= 0;
          return '<article class="hc-card t-' + t0[0] + (sel === it.id ? " on" : "") + (eq ? " eq" : "") + '" data-pick="' + it.id + '">' +
            '<div class="hc-stage inv-prev">' + preview(it, col) + '</div><span class="hc-tier">' + t0[1] + (isNew(it.id) ? ' <b class="hc-new">New</b>' : "") + '</span>' + (deal ? '<span class="hc-deal">-' + dealPct() + '%</span>' : "") +
            (o ? "" : '<button type="button" class="hc-wish' + (wl ? " on" : "") + '" data-wish="' + it.id + '" aria-pressed="' + wl + '" aria-label="' + (wl ? "Remove from wishlist" : "Add to wishlist") + '" title="Wishlist"><svg viewBox="0 0 24 24" width="15" height="15" fill="' + (wl ? "currentColor" : "none") + '" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7z"/></svg></button>') +
            '<div class="hc-info"><div class="hc-name">' + esc(it.name) + '</div><div class="hc-desc" title="' + esc(it.desc || "") + '">' + esc(it.desc || "") + '</div>' +
            '<div class="hc-row">' + price + hcAct(it) + '</div></div></article>';
        }
        function drawPage() {
          const col = frameColor(lvl), dl = dealItem(), dealTab = dl ? tabOf(dl.slot) : tab, bal = balance();
          const solo = tab === "vault" || tab === "spin" || tab === "game" || tab === "sprint" || tab === "word" || tab === "raid" || tab === "ach" || tab === "load";
          const pass = function (x) { const o = owns(x.id); return flt === "all" || (flt === "owned" && o) || (flt === "not" && !o) || (flt === "wish" && wishes().indexOf(x.id) >= 0) || (flt === "afford" && !o && priceOf(x) <= bal); };
          const sorter = function (a, b) { return srt === "low" ? priceOf(a) - priceOf(b) : srt === "high" ? priceOf(b) - priceOf(a) : srt === "new" ? (isNew(b.id) ? 1 : 0) - (isNew(a.id) ? 1 : 0) : 0; };
          const inTab = function (c) { return ITEMS.filter(function (x) { return (GROUPS[c] || []).some(function (g) { return g[0] === x.slot; }) && shown(x); }); };
          const label = (CATS.filter(function (c) { return c[0] === tab; })[0] || ["", "Shop"])[1];
          let body = "", visible = [];
          if (tab === "spin") body = wheelHTML(spi);
          else if (tab === "game") body = gameHTML();
          else if (tab === "sprint") body = sprintHTML();
          else if (tab === "word") body = wordHTML();
          else if (tab === "raid") body = '<div class="raid-loading" data-raid-shell>Loading Team Raid…</div>';
          else if (tab === "ach") body = achHTML();
          else if (tab === "load") body = loHTML();
          else {
            GROUPS[tab].forEach(function (g) {
              const list = ITEMS.filter(function (x) { return x.slot === g[0] && shown(x) && pass(x); }).sort(sorter);
              visible = visible.concat(list);
              body += '<section class="hc-sec"><header><h3>' + g[1] + '</h3><span>' + list.length + (list.length === 1 ? " item" : " items") + '</span></header>' +
                (list.length ? '<div class="hc-grid">' + list.map(function (x) { return hcCard(x, col, dl ? dl.id : ""); }).join("") + '</div>' : '<p class="hcx-empty">Nothing here with this filter.</p>') + '</section>';
            });
            if (!sel || !visible.some(function (x) { return x.id === sel; })) { const e0 = visible.filter(function (x) { return isEq(x); })[0]; sel = (e0 || visible[0] || {}).id || null; }
          }
          const si = sel ? BY[sel] : null;
          if (tab === "vault") tab = "spin";
          const PLAY = { spin: 1, ach: 1, game: 1, sprint: 1, word: 1, raid: 1, load: 1 };
          const FON = function (k) { return !window.AuraApp || AuraApp.feat(k); };
          if ((tab === "spin" && !FON("spin")) || (tab === "game" && !FON("game")) || (tab === "sprint" && !FON("sprint")) || (tab === "word" && !FON("word")) || (tab === "ach" && !FON("ach")) || (tab === "load" && !FON("load"))) tab = "ring";
          const menu = CATS.filter(function (c) { return !PLAY[c[0]] || FON(c[0]); }).map(function (c, i, arr) {
            const head = i === 0 ? '<div class="hc-mh">Play</div>' : (!PLAY[c[0]] && PLAY[arr[i - 1][0]] ? '<div class="hc-mh">Shop</div>' : "");
            const nNew = PLAY[c[0]] || c[0] === "vault" ? 0 : inTab(c[0]).filter(function (x) { return isNew(x.id); }).length;
            const n = nNew ? nNew + " new" : c[0] === "spin" ? (wAvail().free ? wAvail().free + " free" : "") : c[0] === "game" ? (gmLeft(gmToday(), "rm") > 0 ? Math.round(rmMult(rmPlays()) * 100) + "%" : "") : c[0] === "sprint" ? (gmLeft(gmToday(), "ts") > 0 ? Math.round(tsMult(tsPlays()) * 100) + "%" : "") : c[0] === "word" ? (wdDailyDone() ? (gmLeft(gmToday(), "we") > 0 ? "ladder" : "") : "new") : c[0] === "ach" ? (achReady() ? achReady() + " to claim" : "") : c[0] === "load" ? loGet().filter(Boolean).length + " / 3" : c[0] === "vault" ? "" : String(inTab(c[0]).length);
            return head + '<button type="button" class="hc-mi' + (c[0] === tab ? " on" : "") + ((c[0] === "spin" || c[0] === "game" || c[0] === "sprint" || c[0] === "word" || c[0] === "ach" || nNew) && n ? " hot" : "") + '" data-cat="' + c[0] + '" aria-current="' + (c[0] === tab) + '"><span>' + c[1] + '</span><i>' + n + '</i></button>';
          }).join("") + '<button type="button" class="hc-mi" data-cat="ring" data-mine="1"><span>My items</span><i>' + (st.owned || []).filter(function (id) { return BY[id]; }).length + '</i></button>';
          const deal = !solo && dl && shopOpen() ? '<button type="button" class="hc-dealstrip" data-goto="' + dealTab + '"><span class="hc-dl">Deal of the day</span><b>' + esc(dl.name) + '</b><span class="hc-dp">' + fmt(priceOf(dl)) + '</span><s>' + fmt(dl.price) + '</s><em>-' + dealPct() + '%</em><span class="hc-dgo">' + (owns(dl.id) ? "Owned" : "View") + '</span></button>' : "";
          const tools = solo ? "" : '<div class="hc-tools"><span class="hc-k">Show</span>' + [["all", "All"], ["afford", "Can afford"], ["not", "Not owned"], ["owned", "Owned"], ["wish", "Wishlist"]].map(function (f) { return '<button type="button" class="hc-radio' + (flt === f[0] ? " on" : "") + '" data-flt="' + f[0] + '" aria-pressed="' + (flt === f[0]) + '"><i></i>' + f[1] + '</button>'; }).join("") +
            '<label class="hc-sort"><span class="hc-k">Sort</span><select data-srt aria-label="Sort items"><option value="feat"' + (srt === "feat" ? " selected" : "") + '>Featured</option><option value="low"' + (srt === "low" ? " selected" : "") + '>Price: low to high</option><option value="high"' + (srt === "high" ? " selected" : "") + '>Price: high to low</option><option value="new"' + (srt === "new" ? " selected" : "") + '>Newest first</option></select></label></div>';
          const side = solo || !si ? "" : '<aside class="hc-side"><div class="hc-sh">Preview <i>//</i> <b>' + esc(si.name) + '</b>' + (Object.keys(tr).length ? '<button type="button" class="hc-link" data-trreset>Reset</button>' : "") + '</div>' +
            '<div class="hc-sb">' + scene() + '<div class="hc-dt"><div class="hc-big">' + esc(si.name) + '</div><p>' + esc(si.desc || "") + '</p>' + (owns(si.id) ? "" : '<div class="hc-dprice">' + fmt(priceOf(si)) + ' <span>aura</span></div>') + '</div>' +
            (tab === "ring" ? '<div class="hc-lv"><span class="hc-k">Ring level</span><div>' + [1, 2, 3].map(function (n) { return '<button type="button" class="hc-radio' + (n === lvl ? " on" : "") + '" data-l="' + n + '"><i></i>' + n + '</button>'; }).join("") + '</div></div>' : "") +
            hcAct(si, true) + (si.slot !== "cursor" ? '<button type="button" class="hc-btn big" data-pvlive="' + si.id + '">Preview on my page (15 s)</button>' : "") + '<p class="hc-promise">If an item is ever removed, you get your aura back.</p></div></aside>';
          root.innerHTML = '<div class="hc">' +
            '<aside class="hc-l"><div class="hc-bal"><span class="hc-k">Your balance</span><b>' + fmt(bal) + '</b><em>Aura</em><div><span>Earned <b>' + compact(st.total) + '</b></span><span>Spent <b>' + compact(st.spent) + '</b></span></div></div>' +
            '<nav class="hc-menu" aria-label="Shop sections">' + menu + '</nav>' +
            '<div class="hud-keys"><span><kbd>Esc</kbd>Back</span><span><kbd>T</kbd>Try on</span></div></aside>' +
            '<main class="hc-m"><div class="hud-crumb">Shop <i>//</i> <b>' + label + '</b></div>' +
            '<div class="hud-title"><h2>' + label + '</h2><span class="hud-dots" aria-hidden="true"></span><button type="button" class="hc-x" data-spx aria-label="Close shop"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19"/></svg></button></div>' +
            (!shopOpen() ? '<div class="hc-note">The shop is closed for now. You can still equip what you own.</div>' : "") +
            (isOwner() ? '<div class="hc-note"><label><input type="checkbox" data-test' + (testMode() ? " checked" : "") + '> <b>Test mode</b> Wear any item for free. Only you see it.</label><button type="button" class="hc-link" data-clean>Remove test looks from old messages</button></div>' : "") +
            deal + tools +
            '<div class="hc-body' + (solo ? " solo" : "") + '"><div class="hc-main">' + body + '</div>' + side + '</div></main></div>';
          if (window.__gameMount) { try { window.__gameMount(root, tab); } catch (er) { } }
          if (window.__raidMount) { try { window.__raidMount(root, tab); } catch (er) { } }
          if (window.__fxTab !== tab + "|" + flt + "|" + srt) { window.__fxTab = tab + "|" + flt + "|" + srt; const hm = root.querySelector(".hc-main"); if (hm) { hm.classList.add("fx-enter"); setTimeout(function () { hm.classList.remove("fx-enter"); }, 900); } }
        }
        function drawIn() {
          if (PG) return drawPage();
          const col = frameColor(lvl), dl = dealItem(), dealTab = dl ? tabOf(dl.slot) : tab;
          const pass = function (x) { const o = owns(x.id); return flt === "all" || (flt === "owned" && o) || (flt === "not" && !o) || (flt === "afford" && !o && priceOf(x) <= balance()); };
          let grid = tab === "vault" ? "" : '<div class="inv-flt" role="group" aria-label="Filter items">' + [["all", "All"], ["afford", "Can afford"], ["not", "Not owned"], ["owned", "Owned"]].map(function (f) { return '<button type="button" class="inv-chip' + (flt === f[0] ? " on" : "") + '" data-flt="' + f[0] + '">' + f[1] + '</button>'; }).join("") + '</div>';
          {
          GROUPS[tab].forEach(function (g) {
            grid += (GROUPS[tab].length > 1 ? '<h3 class="inv-grp">' + g[1] + '</h3>' : "") + '<div class="inv-grid">' + ITEMS.filter(function (x) { return x.slot === g[0] && (offList().indexOf(x.id) < 0 || owns(x.id)) && pass(x); }).map(function (x) { return card(x, col, dl.id); }).join("") + '</div>';
          });
          }
          root.innerHTML = '<div class="modal-overlay" data-overlay><div class="modal inv-modal" role="dialog" aria-modal="true" aria-labelledby="inv-t">' +
            '<div class="inv-head"><div><h2 class="modal-title" id="inv-t">Aura Inventory</h2><p class="inv-sub">Spend aura points on looks for your profile and chat.</p></div><button class="icon-btn" type="button" data-x aria-label="Close"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg></button></div>' +
            '<div class="inv-bal"><div><span>Available</span><b>' + fmt(balance()) + '</b></div><div><span>Lifetime</span><b>' + fmt(st.total) + '</b></div><div><span>Spent</span><b>' + fmt(st.spent) + '</b></div></div>' +
            (isOwner() ? '<label class="inv-test"><input type="checkbox" data-test' + (testMode() ? " checked" : "") + '><span><b>Test mode</b> (admin only): wear any item on the real app for free. It is private: nothing is spent, saved or shown to others.</span></label>' + (isOwner() ? '<button type="button" class="btn ghost tiny inv-clean" data-clean>Remove test looks from my old chat messages</button>' : "") : "") +
            (!shopOpen() ? '<div class="inv-closed">The shop is closed for now. You can still equip what you own.</div>' : "") +
            (dl && shopOpen() ? '<button type="button" class="inv-dealbar" data-goto="' + dealTab + '"><span class="inv-dealtag">Deal of the day</span><span class="inv-dealtxt"><b>' + esc(dl.name) + '</b> is ' + dealPct() + '% off' + (owns(dl.id) ? " (you own it)" : "") + ' \u00B7 ' + fmt(priceOf(dl)) + ' aura</span><span class="inv-dealgo">View</span></button>' : "") +
            '<div class="inv-tabs" role="tablist">' + CATS.map(function (c) { return '<button type="button" role="tab" class="inv-tab' + (c[0] === tab ? " on" : "") + '" data-t="' + c[0] + '">' + c[1] + '</button>'; }).join("") + '</div>' +
            (tab === "ring" ? '<div class="inv-lv"><span>Preview level</span>' + [1, 2, 3].map(function (n) { return '<button type="button" class="inv-chip' + (n === lvl ? " on" : "") + '" data-l="' + n + '">' + n + '</button>'; }).join("") + '</div>' : "") +
            '<div class="inv-body"' + (tab === "vault" ? ' style="grid-template-columns:minmax(0,1fr)"' : '') + '><div class="inv-side"' + (tab === "vault" ? ' hidden' : '') + '>' + (tab === "vault" ? "" : scene()) + '</div><div class="inv-main">' + grid + '<p class="inv-foot">' + (tab === "vault" ? "Vault relics are exclusive here. Duplicates convert to Relic Shards. Every 10-pull has at least one Epic or better." : tab === "nav" ? "Navbar themes decorate your header bar. Only you see them, and they pause when the tab is hidden." : tab === "chat" ? "These show on your messages in the team chat." : tab === "me" ? "Badges sit beside your name and titles under it, in chat and Team Feed posts." : "Ring colour follows your aura level. Level rings appear once you reach each level today.") + '</p></div></div></div></div>';
        }
        draw(); window.__invDraw = draw;
        root.onchange = function (e) { if (e.target.matches && e.target.matches("[data-srt]")) { srt = e.target.value; draw(); } };
        root.onclick = function (e) {
          if (e.target.hasAttribute && e.target.hasAttribute("data-overlay")) return close();
          if (e.target.closest("[data-x]")) return close();
          const cl = e.target.closest("[data-clean]"); if (cl) return cleanOld(cl);
          const ts = e.target.closest("[data-test]"); if (ts) { try { Store.set("sc3tf.shopTest", !!ts.checked); } catch (er) { } if (!ts.checked) leaveTest(); lvl = selfLevel() || 3; syncSelf(); sweep(); try { paintNav(); } catch (er) { } return draw(); }
          const fb = e.target.closest("[data-flt]"); if (fb) { flt = fb.getAttribute("data-flt"); return draw(); }
          const sb = e.target.closest("[data-spin]"); if (sb) { wSpinNow(sb.getAttribute("data-spin") === "paid"); const g = root.querySelectorAll("[data-spin]"); g.forEach(function (x) { x.disabled = true; }); return; }
          const ctry = e.target.closest("[data-comet-try]"); if (ctry) { cometTry(ctry.getAttribute("data-comet-try")); return; }
          const cuse = e.target.closest("[data-cur]"); if (cuse) { curUse(cuse.getAttribute("data-cur")); return draw(); }
          const wmo = e.target.closest("[data-wmode]"); if (wmo) { if (wSpin) return; try { localStorage.setItem("aura.spinview", wmo.getAttribute("data-wmode")); } catch (er) { } return draw(); }
          if (e.target.closest("[data-spx]")) { close(); return; }
          const rc = e.target.closest("[data-rmc]"); if (rc) { rmFlip(+rc.getAttribute("data-rmc")); return; }
          if (e.target.closest("[data-rmgo]")) { rmStart(); return; }
          if (e.target.closest("[data-tsgo]")) { tsStart(); return; }
          if (e.target.closest("[data-tsquit]")) { tsQuit(); return; }
          if (e.target.closest("[data-tsshare]")) { tsShare(); return; }
          const wk = e.target.closest("[data-wdk]"); if (wk) { wdType(wk.getAttribute("data-wdk")); return; }
          if (e.target.closest("[data-wdshare]")) { wdShare(); return; }
          if (e.target.closest("[data-wdnext]")) { AuraGames.endless(true); return; }
          if (e.target.closest("[data-wdhint]")) { window.__wdHint(); return; }
          if (e.target.closest("[data-wdclue]")) { window.__wdClue(); return; }
          const wpc = e.target.closest("[data-wd-pick-cat]"); if (wpc) { const p = AuraGames.wdState(), cat = wpc.getAttribute("data-wd-pick-cat"); window.__wdChoose(cat, p.g.weLevel || "mixed"); return; }
          const wpl = e.target.closest("[data-wd-pick-level]"); if (wpl) { const p = AuraGames.wdState(), level = wpl.getAttribute("data-wd-pick-level"); window.__wdChoose(p.g.weCat || "all", level); return; }
          if (e.target.closest("[data-wdback]")) { AuraGames.endless(false); return; }
          if (e.target.closest("[data-rmpeek]")) { rmPeek(); return; }
          const ls = e.target.closest("[data-losave]"); if (ls) { loSave(+ls.getAttribute("data-losave")); return; }
          const lw = e.target.closest("[data-lowear]"); if (lw) { loWear(+lw.getAttribute("data-lowear")); return; }
          const ab = e.target.closest("[data-ach]"); if (ab) { ab.disabled = true; achClaim(ab.getAttribute("data-ach")); return; }
          if (e.target.closest("[data-rmquit]")) { if (rm) { clearTimeout(rm.to); rm = null; } return draw(); }
          const wb = e.target.closest("[data-wish]"); if (wb) { toggleWish(wb.getAttribute("data-wish")); return draw(); }
          const pl = e.target.closest("[data-pvlive]"); if (pl) { previewLive(pl.getAttribute("data-pvlive")); return; }
          const pk = e.target.closest("[data-pick]"); if (pk && !e.target.closest("button")) { const it = BY[pk.getAttribute("data-pick")]; if (it) { sel = it.id; tr[it.slot] = it.id; } return draw(); }
          const cb = e.target.closest("[data-cat]"); if (cb) { seeTab(tab); tab = cb.getAttribute("data-cat"); flt = cb.hasAttribute("data-mine") ? "owned" : flt === "owned" && !cb.hasAttribute("data-mine") ? "all" : flt; pending = null; sel = null; return draw(); }
          const tb = e.target.closest(".inv-tab[data-t]"); if (tb) { tab = tb.getAttribute("data-t"); pending = null; return draw(); }
          const gt = e.target.closest("[data-goto]"); if (gt) { tab = gt.getAttribute("data-goto"); pending = null; return draw(); }
          const ty = e.target.closest("[data-try]"); if (ty) { const it = BY[ty.getAttribute("data-try")]; if (it) { if (tr[it.slot] === it.id) delete tr[it.slot]; else tr[it.slot] = it.id; } return draw(); }
          if (e.target.closest("[data-trreset]")) { tr = {}; return draw(); }
          const l = e.target.closest("[data-l]"); if (l) { lvl = Number(l.getAttribute("data-l")); if (testMode()) { try { Store.set("sc3tf.shopTestLv", lvl); } catch (er) { } syncSelf(); try { paintNav(); } catch (er) { } } return draw(); }
          const q = e.target.closest("[data-eq]"); if (q) { const qr = q.getBoundingClientRect(), qi = BY[q.getAttribute("data-eq")], qt = qi && window.AuraRarity ? AuraRarity.fromItem(qi).id : "ach"; equipItem(qi); draw(); if (window.AuraFX && AuraFX.level() === 2) { try { AuraFX.burst({ getBoundingClientRect: function () { return qr; } }, 10, qt); } catch (_) {} } const card = root.querySelector('.hc-card[data-pick="' + (qi && qi.id) + '"]'); if (card) { card.classList.remove("fx-eq"); void card.offsetWidth; card.classList.add("fx-eq"); } return; }
          const u = e.target.closest("[data-un]"); if (u) { unequip(u.getAttribute("data-un")); return draw(); }
          const b = e.target.closest("[data-buy]");
          if (b && !busy && shopOpen()) {
            const it = BY[b.getAttribute("data-buy")], pr = priceOf(it);
            if (balance() < pr) { toast("You need " + fmt(pr - balance()) + " more aura.", "info", 2600); return; }
            if (pending !== it.id) { pending = it.id; clearTimeout(pT); pT = setTimeout(function () { pending = null; if (!root.hidden) draw(); }, 3500); return draw(); }
            busy = true; pending = null;
            // v5.68: loading state, then a success burst at the button and a balance roll.
            const fxR = b.getBoundingClientRect(), fxCard = b.closest(".hc-card"), fxT = fxCard && (/\bt-(\w+)/.exec(fxCard.className) || [])[1], fxB = window.AuraFX ? AuraFX.snap() : null, had = owns(it.id);
            b.classList.add("is-loading"); b.disabled = true; b.setAttribute("aria-busy", "true");
            buyItem(it).catch(function () { toast("Could not complete that. Try again.", "error", 3000); }).then(function () {
              busy = false; if (!root.hidden) draw();
              if (window.AuraFX && !had && owns(it.id)) { try { AuraFX.bought(fxR, fxT); AuraFX.roll(fxB); } catch (_) {} }
            });
          }
        };
      }
      document.addEventListener("click", function (e) { if (e.target.closest("#aura-inv-btn")) { const p = document.getElementById("profile-popover"); if (p) p.hidden = true; showShop(); } });
      const shopBtn = document.getElementById("shop-btn");
      function paintShopBtn() {
        if (!shopBtn) return;
        const show = !!(state.user && state.user.email) && (shopOpen() || isOwner());
        if (window.AuraApp && !AuraApp.feat("shop")) show = false; shopBtn.hidden = !show; const tabS = document.getElementById("tab-shop"); if (tabS) { tabS.hidden = !show; if (!show && state.tab === "shop") switchTab("capture"); }
        let seen = ""; try { seen = Store.get("sc3tf.dealSeen", ""); } catch (e) { }
        shopBtn.classList.toggle("has-deal", !!(show && shopOpen() && dealItem() && seen !== tzDateKey(Date.now())));
        shopBtn.title = shopOpen() && dealItem() ? "Aura shop: deal of the day" : "Aura shop";
      }
      document.addEventListener("click", function (e) { if (e.target.closest("#shop-btn")) showShop(); });
      let shopUnsub = null;
      function listenShop() {
        if (shopUnsub || !state.user || !state.user.email || typeof db === "undefined") return;
        try {
          shopUnsub = db.collection("config").doc("shop").onSnapshot(function (d) {
            shopCfg = d.exists ? (d.data() || {}) : {};
            paintShopBtn(); if (window.__invDraw) window.__invDraw(); buildShopAdmin(false);
          }, function () { shopUnsub = function () { }; });
        } catch (e) { shopUnsub = function () { }; }
      }
