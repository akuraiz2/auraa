/* v5.20 AuraFX: one-shot effects. No loops; every node removes itself. */
(function () {
  const H = document.documentElement;
  function lvl() { const p = H.getAttribute("data-perf"); if (p === "off" || (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches)) return 0; return p === "reduced" ? 1 : 2; }
  const PAL = { rar: ["#5fb4ff", "#bfe2ff", "#ffffff"], epi: ["#a77bff", "#d9c6ff", "#ffffff"], leg: ["#f5b942", "#ffe29a", "#ffffff", "#ff9d3c"], myt: ["#2dd4bf", "#8b5cf6", "#f5b942", "#ffffff", "#ff7ad9"], ach: ["#f5b942", "#ffffff", "#2dd4bf"], goal: ["#2dd4bf", "#f5b942", "#8b5cf6", "#ffffff"] };
  let live = 0; const CAP = 30; // v5.68: never more than 30 particles on screen
  function burst(x, y, n, pal, spread) {
    const L = lvl(); if (!L) return; n = L === 1 ? 0 : n; n = Math.min(n, CAP - live); if (n <= 0) return; spread = spread || 220; live += n;
    const f = document.createDocumentFragment(), nodes = [];
    for (let i = 0; i < n; i++) {
      const p = document.createElement("i"), a = Math.random() * Math.PI * 2, d = spread * (.45 + Math.random() * .75), s = 4 + Math.random() * 7;
      p.className = "fx-p";
      p.style.cssText = "--ox:" + x + "px;--oy:" + y + "px;--x:" + Math.round(Math.cos(a) * d) + "px;--y:" + Math.round(Math.sin(a) * d + 60) + "px;--r:" + Math.round(Math.random() * 540 - 270) + "deg;--s:" + s.toFixed(1) + "px;--c:" + pal[i % pal.length] + ";--br:" + (i % 3 ? "1px" : "50%") + ";--d:" + (900 + Math.random() * 700 | 0) + "ms;--dl:" + (Math.random() * 120 | 0) + "ms";
      f.appendChild(p); nodes.push(p);
    }
    document.body.appendChild(f);
    setTimeout(function () { nodes.forEach(function (p) { p.remove(); }); live = Math.max(0, live - nodes.length); }, 1900);
  }
  function center(el) { if (!el || !el.getBoundingClientRect) return [innerWidth / 2, innerHeight * .46]; const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }
  function plus(el, text) {
    if (!lvl()) return; const c = center(el), p = document.createElement("div"); p.className = "fx-plus"; p.textContent = text;
    p.style.left = c[0] + "px"; p.style.top = c[1] + "px"; document.body.appendChild(p); setTimeout(function () { p.remove(); }, 1400);
  }
  const ICON = { kbd: '<rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/>', grid: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/>', item: '<path d="M20 12v9H4v-9"/><path d="M2 7h20v5H2z"/><path d="M12 21V7"/><path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z"/><path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z"/>', pts: '<path d="M12 2 15 9l7 .8-5.3 4.8L18.2 22 12 18.3 5.8 22l1.5-7.4L2 9.8 9 9z"/>', ach: '<circle cx="12" cy="9" r="6"/><path d="m8.2 14.2-1.7 7.8 5.5-3 5.5 3-1.7-7.8"/>', glitch: '<path d="M4 3l7 17 2.5-7.5L21 10z"/><path d="M14 14l6 6"/>', void: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="M12 3v2M21 12h-2M12 21v-2M3 12h2"/>', comet: '<path d="M3 21 14 10"/><path d="M8 21 15 14"/><path d="M3 16l7-7"/><circle cx="17.5" cy="6.5" r="3.5"/>' };
  let open = null;
  function reveal(o) {
    if (open) close(true);
    const L = lvl(), t = o.tier || "epi", big = t === "leg" || t === "myt", holo = t === "myt";
    const w = document.createElement("div"); w.className = "fx-rev t-" + t + (holo ? " v-holo" : " v-dec"); w.setAttribute("role", "status"); w.setAttribute("aria-live", "polite");
    const ic = '<svg viewBox="0 0 24 24" aria-hidden="true">' + (ICON[o.icon] || ICON.item) + '</svg>';
    const btns = '<button type="button" class="fxb fx-ok">' + (o.ok || "Nice") + '</button>' + (o.act ? '<button type="button" class="fxb alt fx-act"></button>' : "");
    if (holo) w.innerHTML = (L ? '<div class="fxh-ring"></div>' : "") + '<div class="fxh-wrap"><div class="fxh-card"><div class="fxh-face fxh-back"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 2 7v10l10 5 10-5V7z"/><path d="M2 7l10 5 10-5"/><path d="M12 12v10"/></svg></div><div class="fxh-face fxh-front"><div class="fxh-in"><div class="fxh-top"><span class="fx-tier"></span><span class="fxh-kind"></span></div><div class="fxh-art">' + ic + '</div><b class="fx-name"></b><em class="fx-sub"></em></div></div></div><div class="fxh-foot"><span class="fxh-lab">' + String(o.tag || "MYTHIC PULL").replace(/[<>&"]/g, "") + '</span><div class="fxd-acts">' + btns + '</div></div></div>';
    else w.innerHTML = (L ? '<div class="fxd-beam"></div>' : "") + (L === 2 && big ? '<div class="fx-flash"></div>' : "") + '<div class="fxd-card"><div class="fxd-scan"></div><div class="fxd-top"><span>DROP_' + String(Date.now() % 10000).padStart(4, "0") + '</span><b>DECRYPTED</b></div><div class="fxd-orb"><svg class="fxd-hex" viewBox="0 0 150 150" aria-hidden="true"><polygon points="75,4 136,39 136,111 75,146 14,111 14,39"/></svg><div class="fx-orb">' + ic + '</div></div><span class="fx-tier"></span><b class="fx-name"></b><em class="fx-sub"></em><div class="fxd-acts">' + btns + '</div></div>';
    w.querySelector(".fx-tier").textContent = holo ? (o.label || "Mythic").toUpperCase() : (o.label || "").toUpperCase() + (o.kind ? " // " + String(o.kind).toUpperCase() : "");
    if (holo) w.querySelector(".fxh-kind").textContent = (o.kind || "Cursor").toUpperCase();
    w.querySelector(".fx-name").textContent = o.name || ""; w.querySelector(".fx-sub").textContent = o.sub || "";
    if (o.act) { const b = w.querySelector(".fx-act"); b.textContent = o.act.label; b.addEventListener("click", function (e) { e.stopPropagation(); try { o.act.fn(); } catch (_) {} close(); }); }
    if (o.ribbon) { const rb = document.createElement("div"); rb.className = "fx-ribbon"; rb.textContent = o.ribbon; (w.querySelector(".fxd-card") || w.querySelector(".fxh-card") || w).appendChild(rb); }
    document.body.appendChild(w); open = w;
    const kill = function (e) { if (e && e.type === "keydown" && e.key !== "Escape" && e.key !== "Enter") return; if (e) { e.preventDefault(); e.stopPropagation(); if (e.stopImmediatePropagation) e.stopImmediatePropagation(); } close(); };
    w.addEventListener("click", function () { close(); });
    document.addEventListener("keydown", kill, true); w._k = kill;
    setTimeout(function () { try { w.querySelector(o.act ? ".fx-act" : ".fx-ok").focus({ preventScroll: true }); } catch (_) {} }, 50);
    if (L) setTimeout(function () { if (open !== w) return; const c = center(w.querySelector(holo ? ".fxh-art" : ".fx-orb")); burst(c[0], c[1], t === "myt" ? 46 : t === "leg" ? 36 : 22, PAL[t] || PAL.epi, big ? 320 : 240); if (big && L === 2) setTimeout(function () { if (open === w) burst(c[0], c[1], 20, PAL[t] || PAL.epi, 420); }, 380); }, holo ? 1250 : 700);
    w._t = setTimeout(function () { if (open === w) close(); }, holo ? 9000 : big ? 6500 : 5000);
  }
  function close(now) {
    const w = open; if (!w) return; open = null; clearTimeout(w._t); document.removeEventListener("keydown", w._k, true);
    if (now || !lvl()) { w.remove(); return; } w.classList.add("out"); setTimeout(function () { w.remove(); }, 320);
  }
  function snap() { const e = document.querySelector(".hc-bal > b") || document.querySelector(".sp-wallet > b"); return e ? Number(String(e.textContent).replace(/[^\d]/g, "")) : null; }
  function roll(from) {
    if (from == null || !lvl()) return;
    [".hc-bal > b", ".sp-wallet > b"].forEach(function (s) {
      const e = document.querySelector(s); if (!e) return; const txt = e.textContent, to = Number(txt.replace(/[^\d]/g, "")); if (!isFinite(to) || to === from) return;
      const host = e.parentElement; if (host) { host.classList.remove("fx-up", "fx-down"); void host.offsetWidth; host.classList.add(to > from ? "fx-up" : "fx-down"); setTimeout(function () { host.classList.remove("fx-up", "fx-down"); }, 1100); }
      const t0 = performance.now(), D = 750, fmt = function (n) { return Math.round(n).toLocaleString("en-US"); };
      const step = function (now) { if (!e.isConnected) return; const k = Math.min(1, (now - t0) / D), v = from + (to - from) * (1 - Math.pow(1 - k, 3)); e.textContent = k < 1 ? fmt(v) : txt; if (k < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    });
  }
  function goal() {
    const b = document.getElementById("goal-bar"); if (!b || !lvl()) return;
    b.classList.remove("fx-done"); void b.offsetWidth; b.classList.add("fx-done"); setTimeout(function () { b.classList.remove("fx-done"); }, 3200);
    const c = center(b); burst(c[0], c[1], 30, PAL.goal, 200);
  }
  // v5.68: task logged. The task card is gone after the re-render, so the check is drawn at the saved spot.
  function logged(rect) {
    if (!lvl() || !rect) return;
    const c = document.createElement("div"); c.className = "fx-check"; c.setAttribute("aria-hidden", "true");
    c.innerHTML = '<svg viewBox="0 0 24 24"><polyline points="5 12.5 10 17.5 19 7.5"/></svg>';
    c.style.left = (rect.left + rect.width / 2) + "px"; c.style.top = (rect.top + rect.height / 2) + "px";
    document.body.appendChild(c); setTimeout(function () { c.remove(); }, 900);
    burst(rect.left + rect.width / 2, rect.top + rect.height / 2, 8, PAL.goal, 90);
    const g = document.getElementById("goal-text"); if (g) { g.classList.remove("fx-tick"); void g.offsetWidth; g.classList.add("fx-tick"); setTimeout(function () { g.classList.remove("fx-tick"); }, 700); }
  }
  // v5.68: shop purchase success at the clicked button, in the item's rarity colours.
  function bought(rect, tier) {
    if (!lvl() || !rect) return;
    const x = rect.left + rect.width / 2, y = rect.top + rect.height / 2;
    burst(x, y, tier === "myt" || tier === "leg" ? 26 : 16, PAL[tier] || PAL.ach, 160);
    const p = document.createElement("div"); p.className = "fx-plus fx-owned"; p.textContent = "Owned"; p.style.left = x + "px"; p.style.top = y + "px";
    document.body.appendChild(p); setTimeout(function () { p.remove(); }, 1400);
  }

  // v5.69 prize card (docs/art-ref 02 and 03): face-down, shake, crack, flip, burst, settle.
  // Duplicate: a DUPLICATE stamp, the card shatters, coins fly into the balance. Transform/opacity only.
  const TCOL = { com: "#9aa3b2", unc: "#2dd4bf", rar: "#4fa8ff", epi: "#a77bff", leg: "#f5b942", myt: "#d16bff" };
  const TICON = { com: '<path d="M12 3 20 7.5v9L12 21l-8-4.5v-9z"/><path d="M4 7.5 12 12l8-4.5M12 12v9"/>', unc: '<path d="M6 18c0-7 5-12 13-13-1 8-6 13-13 13z"/><path d="M6 18 13 11"/>', rar: '<path d="M12 3 21 12 12 21 3 12z"/><path d="M12 8 16 12 12 16 8 12z"/>', epi: '<path d="M12 2 14.5 9.5 22 12 14.5 14.5 12 22 9.5 14.5 2 12 9.5 9.5z"/>', leg: '<path d="M12 3 14.8 8.9 21 9.6 16.4 13.9 17.7 20.1 12 17 6.3 20.1 7.6 13.9 3 9.6 9.2 8.9z"/>', myt: '<path d="M3 18 4.5 7 9 11 12 5 15 11 19.5 7 21 18z"/>' };
  let cardOpen = null;
  function card(o) {
    const L = lvl(); if (!L) return; if (cardOpen) { cardOpen.remove(); cardOpen = null; }
    const t = TCOL[o.tier] ? o.tier : "com", host = o.at && o.at.getBoundingClientRect ? o.at.getBoundingClientRect() : null;
    const w = document.createElement("div"); w.className = "fx-prize t-" + t + (o.dupe ? " dupe" : "") + (L === 1 ? " calm" : ""); w.setAttribute("role", "status"); w.setAttribute("aria-live", "polite");
    w.style.setProperty("--tc", TCOL[t]);
    if (host) { w.style.left = Math.max(90, Math.min(innerWidth - 90, host.left + host.width / 2)) + "px"; w.style.top = Math.max(130, Math.min(innerHeight - 150, host.top + host.height / 2)) + "px"; }
    w.innerHTML = '<div class="fxc-flip"><div class="fxc-back"><svg viewBox="0 0 24 24"><path d="M12 3 20 7.5v9L12 21l-8-4.5v-9z"/></svg><i class="fxc-crack"></i></div>' +
      '<div class="fxc-front"><svg viewBox="0 0 24 24">' + TICON[t] + '</svg><span class="fxc-tier"></span><b class="fxc-name"></b>' + '<span class="fxc-sub"></span>' + (o.ribbon ? '<em class="fxc-rib"></em>' : "") + '</div></div>' +
      (o.dupe ? '<div class="fxc-stamp">DUPLICATE</div>' : "");
    w.querySelector(".fxc-tier").textContent = o.label || ""; w.querySelector(".fxc-name").textContent = o.name || ""; w.querySelector(".fxc-sub").textContent = o.sub || "";
    if (o.ribbon) w.querySelector(".fxc-rib").textContent = o.ribbon;
    document.body.appendChild(w); cardOpen = w;
    setTimeout(function () { const k = w.querySelector(".fxc-crack"), b = w.querySelector(".fxc-back"); if (k) k.remove(); if (b) b.style.visibility = "hidden"; }, L === 1 ? 330 : 740);
    const c = function () { const r = w.querySelector(".fxc-flip").getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
    if (L === 2) setTimeout(function () { if (cardOpen !== w) return; const p = c(); burst(p[0], p[1], t === "com" ? 8 : t === "unc" ? 12 : 18, PAL[t] || PAL.goal, 150); }, 900);
    let life = 2600;
    if (o.dupe) {
      life = 3300;
      setTimeout(function () { if (cardOpen !== w) return; w.classList.add("shatter"); const p = c(); if (L === 2) coins(p[0], p[1], o.to); }, 1650);
    }
    const kill = function () { if (cardOpen !== w) return; cardOpen = null; w.classList.add("out"); setTimeout(function () { w.remove(); }, 260); };
    w.addEventListener("click", kill); setTimeout(kill, life);
    return w;
  }
  function coins(x, y, to) {
    const tgt = to && to.getBoundingClientRect ? to.getBoundingClientRect() : null; if (!tgt) return;
    const tx = tgt.left + tgt.width / 2, ty = tgt.top + tgt.height / 2, n = Math.min(7, CAP - live); if (n <= 0) return; live += n;
    const nodes = [];
    for (let i = 0; i < n; i++) {
      const k = document.createElement("i"); k.className = "fx-coin";
      const sx = (Math.random() - .5) * 90, sy = (Math.random() - .5) * 50;
      k.style.cssText = "left:" + (x + sx) + "px;top:" + (y + sy) + "px;--dx:" + Math.round(tx - x - sx) + "px;--dy:" + Math.round(ty - y - sy) + "px;animation-delay:" + (i * 60) + "ms";
      document.body.appendChild(k); nodes.push(k);
    }
    setTimeout(function () { nodes.forEach(function (k) { k.remove(); }); live = Math.max(0, live - nodes.length); const h = to.closest(".hc-bal") || to; h.classList.remove("fx-up"); void h.offsetWidth; h.classList.add("fx-up"); setTimeout(function () { h.classList.remove("fx-up"); }, 1100); }, 1000 + n * 60);
  }
  window.AuraFX = { card: card, logged: logged, bought: bought, level: lvl, burst: function (el, n, kind) { const c = center(el); burst(c[0], c[1], n || 18, PAL[kind] || PAL.ach); }, plus: plus, reveal: reveal, close: close, snap: snap, roll: roll, goal: goal };
})();
