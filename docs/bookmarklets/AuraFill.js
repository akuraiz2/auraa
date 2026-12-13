javascript: (async () => {
  "use strict";

  const P = window.SC3TF || (window.SC3TF = {});
  const STYLE_ID = "sc3tf-style",
        GLOW_ID  = "sc3tf-glow",
        CARD_ID  = "sc3tf-card",
        FONT_ID  = "sc3tf-font";

  /* ------------------------------------------------------------------ *
   *  STYLES
   * ------------------------------------------------------------------ */
  function injectStyle() {
    if (!document.getElementById(FONT_ID)) {
      const fontLink = document.createElement("link");
      fontLink.id = FONT_ID;
      fontLink.rel = "stylesheet";
      fontLink.href = "https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700;800&display=swap";
      (document.head || document.documentElement).appendChild(fontLink);
    }

    const previous = document.getElementById(STYLE_ID);
    if (previous) previous.remove();

    const s = document.createElement("style");
    s.id = STYLE_ID;
    s.textContent = `
      @keyframes sc3EdgeGlow{0%{opacity:0}7%{opacity:1}24%{opacity:.98}58%{opacity:.68}100%{opacity:.26}}
      @keyframes sc3CardIn{0%{opacity:0;transform:translate3d(0,12px,0) scale(.985)}72%{opacity:1;transform:translate3d(0,-1px,0) scale(1.002)}100%{opacity:1;transform:translate3d(0,0,0) scale(1)}}
      @keyframes sc3CardOut{to{opacity:0;transform:translate3d(10px,-4px,0) scale(.985)}}

      #sc3tf-glow{
        --sc3-glow:48,255,122;
        position:fixed;
        inset:0;
        width:100vw;
        height:100vh;
        z-index:2147483646;
        display:block;
        pointer-events:none;
        overflow:hidden;
        opacity:0;
        mix-blend-mode:normal;
      }
      #sc3tf-glow.sc3-g-ok{--sc3-glow:48,255,122;animation:sc3EdgeGlow 4.6s cubic-bezier(.16,1,.3,1) forwards}
      #sc3tf-glow.sc3-g-err{--sc3-glow:255,64,58;animation:sc3EdgeGlow 4.8s cubic-bezier(.16,1,.3,1) forwards}
      #sc3tf-glow::before{
        content:"";
        position:absolute;
        inset:0;
        border:2px solid rgba(var(--sc3-glow),.72);
        background:
          radial-gradient(ellipse 75% 46% at 0% 0%,rgba(var(--sc3-glow),.30),transparent 74%),
          radial-gradient(ellipse 75% 46% at 100% 0%,rgba(var(--sc3-glow),.30),transparent 74%),
          radial-gradient(ellipse 75% 46% at 0% 100%,rgba(var(--sc3-glow),.27),transparent 74%),
          radial-gradient(ellipse 75% 46% at 100% 100%,rgba(var(--sc3-glow),.27),transparent 74%);
        box-shadow:
          inset 0 0 34px 5px rgba(var(--sc3-glow),.72),
          inset 0 0 105px 24px rgba(var(--sc3-glow),.43),
          inset 0 0 230px 65px rgba(var(--sc3-glow),.23),
          0 0 24px rgba(var(--sc3-glow),.22);
      }
      #sc3tf-glow::after{
        content:"";
        position:absolute;
        inset:0;
        background:
          linear-gradient(90deg,rgba(var(--sc3-glow),.92) 0%,rgba(var(--sc3-glow),.48) 9%,transparent 34%,transparent 66%,rgba(var(--sc3-glow),.48) 91%,rgba(var(--sc3-glow),.92) 100%) top/100% 4px no-repeat,
          linear-gradient(90deg,rgba(var(--sc3-glow),.92) 0%,rgba(var(--sc3-glow),.48) 9%,transparent 34%,transparent 66%,rgba(var(--sc3-glow),.48) 91%,rgba(var(--sc3-glow),.92) 100%) bottom/100% 4px no-repeat,
          linear-gradient(180deg,rgba(var(--sc3-glow),.92) 0%,rgba(var(--sc3-glow),.48) 9%,transparent 34%,transparent 66%,rgba(var(--sc3-glow),.48) 91%,rgba(var(--sc3-glow),.92) 100%) left/4px 100% no-repeat,
          linear-gradient(180deg,rgba(var(--sc3-glow),.92) 0%,rgba(var(--sc3-glow),.48) 9%,transparent 34%,transparent 66%,rgba(var(--sc3-glow),.48) 91%,rgba(var(--sc3-glow),.92) 100%) right/4px 100% no-repeat;
        box-shadow:inset 0 0 26px rgba(var(--sc3-glow),.12);
      }

      #sc3tf-card{
        --sc3-accent:#52D879;
        --sc3-soft:rgba(82,216,121,.13);
        position:fixed;
        top:24px;
        right:24px;
        z-index:2147483647;
        width:min(560px,calc(100vw - 40px));
        max-height:calc(100vh - 48px);
        display:flex;
        flex-direction:column;
        overflow:hidden;
        color:#F5F5F7;
        background:linear-gradient(148deg,rgba(35,36,40,.985),rgba(17,18,21,.985));
        border:1px solid rgba(255,255,255,.12);
        border-radius:26px;
        box-shadow:
          0 30px 90px rgba(0,0,0,.52),
          0 10px 28px rgba(0,0,0,.30),
          inset 0 1px 0 rgba(255,255,255,.12),
          0 0 0 1px rgba(255,255,255,.025);
        backdrop-filter:blur(26px) saturate(165%);
        -webkit-backdrop-filter:blur(26px) saturate(165%);
        font-family:"Poppins","Avenir Next","Segoe UI Variable","Segoe UI",sans-serif;
        letter-spacing:normal;
        font-kerning:normal;
        -webkit-font-smoothing:antialiased;
        cursor:pointer;
        opacity:0;
        transform:translate3d(0,10px,0) scale(.985);
        will-change:transform,opacity;
      }
      #sc3tf-card.sc3-err{--sc3-accent:#FF625B;--sc3-soft:rgba(255,98,91,.14)}
      #sc3tf-card:hover{
        box-shadow:
          0 36px 100px rgba(0,0,0,.58),
          0 12px 30px rgba(0,0,0,.34),
          inset 0 1px 0 rgba(255,255,255,.15),
          0 0 36px var(--sc3-soft);
      }
      #sc3tf-card.sc3-in{animation:sc3CardIn .36s cubic-bezier(.2,.85,.25,1) forwards}
      #sc3tf-card.sc3-out{animation:sc3CardOut .26s cubic-bezier(.4,0,1,1) forwards;pointer-events:none}

      #sc3tf-card .sc3-accent{
        height:3px;
        flex:0 0 3px;
        background:linear-gradient(90deg,transparent 0%,var(--sc3-accent) 19%,rgba(255,255,255,.9) 50%,var(--sc3-accent) 81%,transparent 100%);
        opacity:1;
        box-shadow:0 0 22px var(--sc3-accent);
      }
      #sc3tf-card .sc3-hd{
        display:flex;
        align-items:center;
        gap:16px;
        padding:23px 23px 19px;
        border-bottom:1px solid rgba(255,255,255,.08);
        background:linear-gradient(180deg,rgba(255,255,255,.05),rgba(255,255,255,0));
      }
      #sc3tf-card .sc3-ic{
        width:50px;
        height:50px;
        flex:0 0 50px;
        display:grid;
        place-items:center;
        border-radius:17px;
        color:#092211;
        background:linear-gradient(145deg,#C1FFDA,#50D87D 78%);
        box-shadow:0 6px 24px rgba(64,224,119,.28),inset 0 1px 0 rgba(255,255,255,.78);
        font-size:26px;
        font-weight:800;
        line-height:1;
      }
      #sc3tf-card.sc3-err .sc3-ic{
        color:white;
        background:linear-gradient(145deg,#FFB4AE,#FF514A 78%);
        box-shadow:0 6px 24px rgba(255,69,58,.30),inset 0 1px 0 rgba(255,255,255,.6);
      }
      #sc3tf-card .sc3-tl{flex:1;min-width:0}
      #sc3tf-card .sc3-kicker{
        display:flex;
        align-items:center;
        gap:8px;
        margin:0 0 6px;
        color:#A6A6AD;
        font-size:10px;
        font-weight:760;
        letter-spacing:.16em;
        text-transform:uppercase;
      }
      #sc3tf-card .sc3-kdot{
        width:7px;
        height:7px;
        border-radius:50%;
        background:var(--sc3-accent);
        box-shadow:0 0 12px var(--sc3-accent);
      }
      #sc3tf-card .sc3-tt{
        margin:0;
        color:#FFF;
        font-size:20px;
        font-weight:690;
        letter-spacing:-.035em;
        line-height:1.18;
      }
      #sc3tf-card .sc3-sb{
        margin-top:6px;
        color:#B1B1B8;
        font-size:13px;
        font-weight:500;
        line-height:1.38;
        letter-spacing:-.005em;
      }
      #sc3tf-card .sc3-x{
        appearance:none;
        -webkit-appearance:none;
        flex:0 0 34px;
        width:34px;
        height:34px;
        margin-left:2px;
        padding:0;
        display:grid;
        place-items:center;
        border:1px solid rgba(255,255,255,.09);
        border-radius:50%;
        background:rgba(255,255,255,.075);
        color:#C2C2C8;
        font-size:15px;
        font-weight:650;
        cursor:pointer;
        transition:background .16s ease,color .16s ease,transform .16s ease;
      }
      #sc3tf-card .sc3-x:hover{background:rgba(255,255,255,.17);color:#FFF;transform:scale(1.06)}

      #sc3tf-card .sc3-state{
        display:inline-flex;
        align-items:center;
        gap:7px;
        margin:18px 22px 0;
        padding:7px 11px;
        border:1px solid rgba(82,216,121,.2);
        border-radius:9px;
        background:var(--sc3-soft);
        color:#A8F1BE;
        font-size:10px;
        font-weight:760;
        letter-spacing:.11em;
        text-transform:uppercase;
        align-self:flex-start;
      }
      #sc3tf-card.sc3-err .sc3-state{border-color:rgba(255,98,91,.24);color:#FFAAA5}
      #sc3tf-card .sc3-state-dot{
        width:6px;
        height:6px;
        border-radius:50%;
        background:var(--sc3-accent);
        box-shadow:0 0 9px var(--sc3-accent);
      }

      #sc3tf-card .sc3-metrics{
        display:grid;
        grid-template-columns:repeat(3,minmax(0,1fr));
        gap:10px;
        padding:15px 22px 2px;
      }
      #sc3tf-card .sc3-metric{
        min-width:0;
        padding:13px 14px 12px;
        border:1px solid rgba(255,255,255,.075);
        border-radius:14px;
        background:rgba(255,255,255,.05);
      }
      #sc3tf-card .sc3-mn{
        display:block;
        color:#FFF;
        font-size:27px;
        font-weight:690;
        line-height:1;
        letter-spacing:-.055em;
        font-variant-numeric:tabular-nums;
      }
      #sc3tf-card .sc3-ml{
        display:block;
        margin-top:7px;
        color:#A2A2AA;
        font-size:10px;
        font-weight:720;
        letter-spacing:.09em;
        text-transform:uppercase;
        white-space:nowrap;
        overflow:hidden;
        text-overflow:ellipsis;
      }

      #sc3tf-card .sc3-body{
        display:flex;
        flex-direction:column;
        gap:17px;
        padding:19px 22px 21px;
        max-height:min(58vh,570px);
        overflow:auto;
        scrollbar-width:thin;
        scrollbar-color:rgba(255,255,255,.22) transparent;
      }
      #sc3tf-card .sc3-sec{display:flex;flex-direction:column;gap:9px}
      #sc3tf-card .sc3-sh{
        display:flex;
        align-items:center;
        gap:8px;
        color:#D0D0D5;
        font-size:10px;
        font-weight:760;
        letter-spacing:.12em;
        text-transform:uppercase;
      }
      #sc3tf-card .sc3-sh::before{
        content:"";
        width:7px;
        height:7px;
        border-radius:2px;
        background:var(--sc3-accent);
        box-shadow:0 0 10px var(--sc3-soft);
      }
      #sc3tf-card .sc3-pill{
        margin-left:auto;
        min-width:22px;
        padding:4px 7px;
        border:1px solid rgba(255,255,255,.09);
        border-radius:7px;
        background:rgba(255,255,255,.06);
        color:#D5D5DA;
        font-size:10px;
        font-weight:760;
        text-align:center;
        letter-spacing:0;
        font-variant-numeric:tabular-nums;
      }
      #sc3tf-card .sc3-chips{display:flex;flex-wrap:wrap;gap:7px}
      #sc3tf-card .sc3-chip{
        max-width:100%;
        padding:7px 10px;
        border:1px solid rgba(82,216,121,.2);
        border-radius:9px;
        background:rgba(82,216,121,.08);
        color:#BDF5CC;
        font-size:12.5px;
        font-weight:570;
        line-height:1.25;
        overflow-wrap:anywhere;
      }
      #sc3tf-card .sc3-list{
        display:flex;
        flex-direction:column;
        gap:7px;
        margin:0;
        padding:0;
        list-style:none;
      }
      #sc3tf-card .sc3-list li{
        position:relative;
        padding:10px 12px 10px 14px;
        border:1px solid rgba(255,255,255,.06);
        border-left:3px solid #D6AF4B;
        border-radius:9px;
        background:rgba(255,255,255,.05);
        color:#E7E7EB;
        font-size:13px;
        line-height:1.4;
        overflow-wrap:anywhere;
      }
      #sc3tf-card .sc3-list.sc3-l-warn li{border-left-color:#EBC65C;background:rgba(235,198,92,.065);color:#F1D88F}
      #sc3tf-card .sc3-list.sc3-l-err li{border-left-color:#FF625B;background:rgba(255,98,91,.075);color:#FFB1AC}
      #sc3tf-card .sc3-empty{
        padding:10px 12px;
        border:1px solid rgba(255,255,255,.055);
        border-radius:9px;
        background:rgba(255,255,255,.03);
        color:#9999A1;
        font-size:12px;
        line-height:1.4;
      }
      #sc3tf-card .sc3-extra{
        display:flex;
        align-items:flex-start;
        gap:9px;
        padding:12px 13px;
        border:1px solid rgba(255,255,255,.08);
        border-radius:11px;
        background:rgba(0,0,0,.2);
        color:#C3C3CA;
        font-size:12px;
        line-height:1.45;
        overflow-wrap:anywhere;
      }
      #sc3tf-card .sc3-extra::before{
        content:"i";
        flex:0 0 18px;
        width:18px;
        height:18px;
        display:grid;
        place-items:center;
        border-radius:50%;
        background:rgba(255,255,255,.1);
        color:#E0E0E4;
        font-size:11px;
        font-weight:750;
        font-style:normal;
      }
      #sc3tf-card .sc3-fatal{
        padding:14px;
        border:1px solid rgba(255,98,91,.2);
        border-radius:11px;
        background:rgba(255,98,91,.08);
        color:#FFB1AC;
        font-size:13px;
        line-height:1.5;
        white-space:pre-wrap;
        overflow-wrap:anywhere;
      }
      #sc3tf-card .sc3-ft{
        display:flex;
        align-items:center;
        justify-content:space-between;
        gap:12px;
        padding:12px 22px 14px;
        border-top:1px solid rgba(255,255,255,.07);
        color:#85858E;
        font-size:10px;
        font-weight:620;
        letter-spacing:.035em;
      }
      #sc3tf-card .sc3-ft strong{color:#B4B4BB;font-weight:680}

      @media(max-width:640px){
        #sc3tf-card{
          top:12px;
          right:12px;
          width:calc(100vw - 24px);
          max-height:calc(100vh - 24px);
          border-radius:21px;
        }
        #sc3tf-card .sc3-hd{padding:17px 16px 15px}
        #sc3tf-card .sc3-state{margin-left:16px}
        #sc3tf-card .sc3-metrics{padding-left:16px;padding-right:16px}
        #sc3tf-card .sc3-body{padding-left:16px;padding-right:16px}
        #sc3tf-card .sc3-ft{padding-left:16px;padding-right:16px}
      }
      @media(prefers-reduced-motion:reduce){
        #sc3tf-glow.sc3-g-ok,
        #sc3tf-glow.sc3-g-err{animation:none;opacity:.72}
        #sc3tf-card.sc3-in{animation:none;opacity:1;transform:none}
        #sc3tf-card.sc3-out{animation:none;opacity:0;transition:opacity .12s ease}
      }
    `;
    (document.head || document.documentElement).appendChild(s);
  }

  /* ------------------------------------------------------------------ *
   *  DOM HELPERS
   * ------------------------------------------------------------------ */
  function createEl(t, c, x) {
    const e = document.createElement(t);
    if (c) e.className = c;
    if (x !== undefined && x !== null) e.textContent = String(x);
    return e;
  }

  function closeReport() {
    const card  = document.getElementById(CARD_ID),
          glow  = document.getElementById(GLOW_ID),
          style = document.getElementById(STYLE_ID);

    if (card) {
      card.classList.remove("sc3-in");
      card.classList.add("sc3-out");
    }
    if (glow) {
      glow.style.animation  = "none";
      glow.style.transition = "opacity .28s ease";
      glow.style.opacity    = "0";
    }

    setTimeout(() => {
      if (card  && document.getElementById(CARD_ID) === card)  card.remove();
      if (glow  && document.getElementById(GLOW_ID) === glow)  glow.remove();
      if (style && !document.getElementById(CARD_ID) && !document.getElementById(GLOW_ID)) style.remove();
    }, 310);
  }

  /* ------------------------------------------------------------------ *
   *  REPORT CARD
   * ------------------------------------------------------------------ */
  function showReport(opts) {
    injectStyle();

    const oldCard = document.getElementById(CARD_ID),
          oldGlow = document.getElementById(GLOW_ID);
    if (oldCard) oldCard.remove();
    if (oldGlow) oldGlow.remove();

    const isErr   = opts.status === "error";
    const logs    = Array.isArray(opts.log)    ? opts.log    : [],
          manuals = Array.isArray(opts.manual) ? opts.manual : [],
          fails   = Array.isArray(opts.fail)   ? opts.fail   : [];

    /* --- screen glow --- */
    const glow = createEl("div");
    glow.id = GLOW_ID;
    glow.className = isErr ? "sc3-g-err" : "sc3-g-ok";
    (document.documentElement || document.body).appendChild(glow);

    /* --- card shell --- */
    const card = createEl("div", isErr ? "sc3-err" : "sc3-ok");
    card.id = CARD_ID;
    card.addEventListener("click", closeReport);

    const accent = createEl("div", "sc3-accent");
    card.appendChild(accent);

    /* --- header --- */
    const hd     = createEl("div", "sc3-hd");
    const ic     = createEl("div", "sc3-ic", isErr ? "×" : "✓");
    const tl     = createEl("div", "sc3-tl");
    const kicker = createEl("div", "sc3-kicker");
    kicker.appendChild(createEl("span", "sc3-kdot"));
    kicker.appendChild(document.createTextNode("SC3  /  TASKFLOW"));

    const tt = createEl("div", "sc3-tt", opts.title || (isErr ? "SC3 Fill needs attention" : "SC3 Fill complete"));
    const sb = createEl("div", "sc3-sb", opts.subtitle || (logs.length + " filled · " + manuals.length + " manual · " + fails.length + " failed"));

    tl.appendChild(kicker);
    tl.appendChild(tt);
    tl.appendChild(sb);

    const closeBtn = createEl("button", "sc3-x", "×");
    closeBtn.type = "button";
    closeBtn.setAttribute("aria-label", "Dismiss notification");
    closeBtn.addEventListener("click", e => {
      e.stopPropagation();
      closeReport();
    });

    hd.appendChild(ic);
    hd.appendChild(tl);
    hd.appendChild(closeBtn);
    card.appendChild(hd);

    /* --- state pill --- */
    const stateLabel = isErr ? "NEEDS ATTENTION" : manuals.length ? "REVIEW REQUIRED" : "ALL MATCHED";
    const state = createEl("div", "sc3-state");
    state.appendChild(createEl("span", "sc3-state-dot"));
    state.appendChild(document.createTextNode(stateLabel));
    card.appendChild(state);

    /* --- metric tiles --- */
    const metrics = createEl("div", "sc3-metrics");
    [
      [logs.length,    "FILLED"],
      [manuals.length, "REVIEW"],
      [fails.length,   "FAILED"]
    ].forEach(([n, label]) => {
      const m = createEl("div", "sc3-metric");
      m.appendChild(createEl("span", "sc3-mn", n));
      m.appendChild(createEl("span", "sc3-ml", label));
      metrics.appendChild(m);
    });
    card.appendChild(metrics);

    /* --- body --- */
    const body = createEl("div", "sc3-body");
    const hasReportData =
      logs.length || manuals.length || fails.length ||
      Array.isArray(opts.log) || Array.isArray(opts.manual) || Array.isArray(opts.fail);

    if (opts.message && !hasReportData) {
      body.appendChild(createEl("div", "sc3-fatal", opts.message));
    } else {
      function addSection(title, items, kind, emptyText) {
        const sec  = createEl("div", "sc3-sec"),
              head = createEl("div", "sc3-sh", title);
        head.appendChild(createEl("span", "sc3-pill", items.length));
        sec.appendChild(head);

        if (items.length) {
          if (kind === "chips") {
            const chips = createEl("div", "sc3-chips");
            items.forEach(x => chips.appendChild(createEl("span", "sc3-chip", x)));
            sec.appendChild(chips);
          } else {
            const ul = createEl("ul", "sc3-list " + (kind === "warn" ? "sc3-l-warn" : kind === "err" ? "sc3-l-err" : ""));
            items.forEach(x => ul.appendChild(createEl("li", "", x)));
            sec.appendChild(ul);
          }
        } else {
          sec.appendChild(createEl("div", "sc3-empty", emptyText));
        }
        body.appendChild(sec);
      }

      addSection("Successfully filled", logs,    "chips", "No fields were filled.");
      addSection("Manual adjustments",  manuals, "warn",  "None · fully automated.");
      addSection("Failures",            fails,   "err",   "None · all matched.");

      if (opts.message) {
        body.appendChild(createEl("div", "sc3-fatal", opts.message));
      }
    }

    if (opts.extra) body.appendChild(createEl("div", "sc3-extra", opts.extra));
    card.appendChild(body);

    /* --- footer --- */
    const ft = createEl("div", "sc3-ft");
    ft.appendChild(createEl("span", "", "SC3 TASKFLOW  ·  FORM ASSIST"));
    const hint = createEl("span");
    hint.appendChild(document.createTextNode("Click to dismiss  ·  "));
    hint.appendChild(createEl("strong", "", "Verify, then submit"));
    ft.appendChild(hint);
    card.appendChild(ft);

    (document.documentElement || document.body).appendChild(card);

    /* --- entrance animation --- */
    requestAnimationFrame(() => {
      if (document.getElementById(CARD_ID) !== card) return;
      card.classList.add("sc3-in");

      if (isErr && !(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches)) {
        setTimeout(() => {
          if (document.getElementById(CARD_ID) === card) {
            try {
              card.animate([
                { transform: "translate3d(0,0,0)"  },
                { transform: "translate3d(-3px,0,0)" },
                { transform: "translate3d(3px,0,0)"  },
                { transform: "translate3d(-2px,0,0)" },
                { transform: "translate3d(0,0,0)"  }
              ], { duration: 360, easing: "cubic-bezier(.36,.07,.19,.97)" });
            } catch (e) {}
          }
        }, 420);
      }
    });
  }

  /* ------------------------------------------------------------------ *
   *  BUSY GUARD
   * ------------------------------------------------------------------ */
  if (P.busy) {
    showReport({
      status: "error",
      title: "SC3 already running",
      message: "A previous SC3 Fill is still in progress. Wait for it to finish, or reload the page."
    });
    return;
  }
  P.busy = true;

  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const log = [], fail = [], manual = [];

  try {
    /* ---------------------------------------------------------------- *
     *  FORM-QUESTION LOOKUP
     * ---------------------------------------------------------------- */
    function findQ(label) {
      const items = document.querySelectorAll('[role="listitem"]');
      const lower = label.toLowerCase();
      for (const it of items) {
        const h = it.querySelector('[role="heading"]');
        if (!h) continue;
        const t = h.textContent.replace(/\s+/g, ' ').trim().toLowerCase();
        if (t.includes(lower)) return it;
      }
      return null;
    }

    async function waitForQ(label, timeout = 2000) {
      const start = Date.now();
      while (Date.now() - start < timeout) {
        const q = findQ(label);
        if (q) return q;
        await sleep(50);
      }
      return null;
    }

    /* ---------------------------------------------------------------- *
     *  NATIVE-SETTER + EVENT HELPERS
     * ---------------------------------------------------------------- */
    function setVal(el, v) {
      const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
      const setter = Object.getOwnPropertyDescriptor(proto, 'value').set;
      setter.call(el, v);
      el.dispatchEvent(new Event('input',  { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    }

    function fireClick(el) {
      const events = ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click'];
      for (const evt of events) {
        try {
          const Ctor = evt.startsWith('pointer') ? PointerEvent : MouseEvent;
          el.dispatchEvent(new Ctor(evt, { bubbles: true, cancelable: true, view: window }));
        } catch (e) {
          try {
            el.dispatchEvent(new MouseEvent(evt.replace('pointer', 'mouse'), { bubbles: true, cancelable: true, view: window }));
          } catch (e2) {}
        }
      }
    }

    function fireSelect(el) {
      try { el.focus(); } catch (e) {}

      const events = ['pointerdown', 'mousedown', 'focus', 'pointerup', 'mouseup', 'click', 'keydown', 'keypress', 'keyup'];
      for (const evt of events) {
        try {
          const isKey = evt.startsWith('key');
          const isPtr = evt.startsWith('pointer');
          const Ctor  = isKey ? KeyboardEvent : (isPtr ? PointerEvent : MouseEvent);
          const opts  = { bubbles: true, cancelable: true, view: window };
          if (isKey) {
            opts.key = 'Enter';
            opts.code = 'Enter';
            opts.keyCode = 13;
            opts.which = 13;
          }
          el.dispatchEvent(new Ctor(evt, opts));
        } catch (e) {
          try {
            const isKey = evt.startsWith('key');
            const isPtr = evt.startsWith('pointer');
            const Ctor  = isKey ? KeyboardEvent : MouseEvent;
            const opts  = { bubbles: true, cancelable: true, view: window };
            if (isKey) {
              opts.key = 'Enter';
              opts.code = 'Enter';
              opts.keyCode = 13;
              opts.which = 13;
            }
            el.dispatchEvent(new Ctor(isPtr ? evt.replace('pointer', 'mouse') : evt, opts));
          } catch (e2) {}
        }
      }
    }

    /* ---------------------------------------------------------------- *
     *  DROPDOWN SELECTION
     * ---------------------------------------------------------------- */
    async function selectDropdownElement(trigger, targetValue) {
      if (!trigger) return false;
      fireSelect(trigger);
      await sleep(250);

      let options = Array.from(document.querySelectorAll('[role="option"]'))
        .filter(el => el.offsetParent !== null && el.getBoundingClientRect().height > 0);

      if (options.length === 0) {
        const lb = Array.from(document.querySelectorAll('[role="listbox"]'))
          .find(el => el.offsetParent !== null && !el.contains(trigger));
        if (lb) options = Array.from(lb.querySelectorAll('[role="option"]'));
      }

      if (options.length === 0) {
        document.body.click();
        return false;
      }

      const target =
        options.find(o => (o.textContent || '').trim() === targetValue) ||
        options.find(o => (o.textContent || '').trim().toLowerCase() === targetValue.toLowerCase()) ||
        options.find(o => (o.textContent || '').trim().toLowerCase().includes(targetValue.toLowerCase()));

      if (target) {
        fireSelect(target);
        await sleep(100);
        return true;
      } else {
        document.body.click();
        await sleep(100);
        return false;
      }
    }

    /* ---------------------------------------------------------------- *
     *  FIELD FILLERS
     * ---------------------------------------------------------------- */
    function fillT(label, v) {
      const c = findQ(label);
      if (!c) { fail.push(label + ': question not found'); return; }

      const inp = c.querySelector('input[type="text"],input:not([type]),textarea');
      if (!inp) { fail.push(label + ': no text input'); return; }

      setVal(inp, v);
      log.push(label);
    }

    function pickR(label, v) {
      const c = findQ(label);
      if (!c) { fail.push(label + ': question not found'); return; }

      const rs = c.querySelectorAll('[role="radio"],[role="checkbox"]');

      for (const r of rs) {
        const t = (r.getAttribute('aria-label') || r.getAttribute('data-value') || r.textContent || '').trim();
        if (t === v) {
          fireClick(r);
          log.push(label);
          return;
        }
      }

      for (const r of rs) {
        const t = (r.getAttribute('aria-label') || r.getAttribute('data-value') || r.textContent || '').trim();
        if (t.toLowerCase() === v.toLowerCase()) {
          fireClick(r);
          log.push(label + ' (fuzzy)');
          return;
        }
      }

      fail.push(label + ': option "' + v + '" not found');
    }

    async function pickDD(label, v) {
      const c = findQ(label);
      if (!c) { fail.push(label + ': question not found'); return; }

      const trigger =
        c.querySelector('[role="listbox"],[role="combobox"]') ||
        c.querySelector('div[jsname="LgbsSe"]') ||
        c.querySelector('.quantumWizMenuPaperselectEl');

      if (!trigger) { fail.push(label + ': dropdown trigger not found'); return; }

      const success = await selectDropdownElement(trigger, v);
      if (success) log.push(label);
      else         fail.push(label + ': option "' + v + '" not found');
    }

    async function fillTime(label, h, m, ampm) {
      const c = findQ(label);
      if (!c) { fail.push(label + ': question not found'); return; }

      const inputs = Array.from(c.querySelectorAll('input[type="text"],input:not([type])'))
        .filter(el => el.offsetParent !== null && el.type !== 'hidden');

      if (inputs.length < 2) { fail.push(label + ': expected hour+minute inputs'); return; }

      const hourInput   = c.querySelector('input[aria-label="Hour" i]')   || inputs[0];
      const minuteInput = c.querySelector('input[aria-label="Minute" i]') || inputs[1];

      setVal(hourInput, String(h));
      setVal(minuteInput, String(m).padStart(2, '0'));

      if (!ampm) { log.push(label); return; }

      const desired = String(ampm).trim().toUpperCase();
      const listbox = c.querySelector('[role="listbox"][aria-label="AM or PM"]');
      if (!listbox) { fail.push(label + ': AM/PM listbox not found'); return; }

      const currentSelected = listbox.querySelector('[role="option"][aria-selected="true"]')?.getAttribute('data-value');
      if (currentSelected === desired) { log.push(label); return; }

      const trigger = listbox.querySelector('[jsname="LgbsSe"]');
      if (!trigger) { fail.push(label + ': AM/PM trigger not found'); return; }

      trigger.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerType: "mouse" }));
      trigger.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
      trigger.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, pointerType: "mouse" }));
      trigger.dispatchEvent(new MouseEvent("mouseup", { bubbles: true }));
      trigger.click();
      await sleep(250);

      const option = listbox.querySelector('[role="option"][data-value="' + desired + '"]');
      if (!option) {
        fail.push(label + ': AM/PM option "' + desired + '" not found');
        document.body.click();
        return;
      }

      option.click();
      await sleep(250);

      const selected = listbox.querySelector('[role="option"][aria-selected="true"]')?.getAttribute('data-value');
      if (selected === desired) {
        log.push(label);
      } else {
        fail.push(label + ': AM/PM selection not confirmed (wanted ' + desired + ')');
      }
    }

    /* ---------------------------------------------------------------- *
     *  EMAIL DETECTION / AUTO-TICK
     * ---------------------------------------------------------------- */
    function detectEmail() {
      const sels = ['.freebirdFormviewerViewHeaderEmailAddress', '[jsname="V67aGc"]', '[data-email]'];
      for (const sel of sels) {
        const el = document.querySelector(sel);
        if (el) {
          const m = el.textContent.match(/[\w.+-]+@[\w-]+\.[\w.-]+/);
          if (m) return m[0];
        }
      }
      const m = document.body.innerText.match(/[\w.+-]+@[\w-]+\.[\w.-]+/);
      return m ? m[0] : null;
    }

    async function autoTickEmailCheckbox() {
      const cbs = document.querySelectorAll('[role="checkbox"]');
      for (const cb of cbs) {
        const labelText = (cb.parentElement && cb.parentElement.textContent) || '';
        if (labelText.toLowerCase().includes('record') && labelText.toLowerCase().includes('email')) {
          if (cb.getAttribute('aria-checked') !== 'true') {
            fireClick(cb);
            await sleep(150);
          }
          return true;
        }
      }
      return false;
    }

    /* ---------------------------------------------------------------- *
     *  SCROLL-TO-QUESTION HIGHLIGHT
     * ---------------------------------------------------------------- */
    async function jumpToQuestion(label) {
      const reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      const behavior = reduceMotion ? 'auto' : 'smooth';

      const target = findQ(label);
      if (!target) return false;

      const highlight = el => {
        try {
          el.style.outline       = '2px solid rgba(238,190,86,.96)';
          el.style.outlineOffset = '5px';
          el.style.boxShadow     = '0 0 0 5px rgba(238,190,86,.10),0 0 28px rgba(238,190,86,.22)';
          el.style.borderRadius  = '12px';
          el.style.scrollMarginTop = '96px';
        } catch (e) {}
      };

      const move = () => {
        const live = findQ(label) || target;
        if (live && live.isConnected) {
          highlight(live);
          live.scrollIntoView({ behavior, block: 'center', inline: 'nearest' });
        }
      };

      highlight(target);
      move();
      requestAnimationFrame(() => requestAnimationFrame(move));
      setTimeout(move, 320);
      return true;
    }

    /* ---------------------------------------------------------------- *
     *  MAIN FLOW — read clipboard data
     * ---------------------------------------------------------------- */
    let raw = null;
    try { raw = await navigator.clipboard.readText(); } catch (e) {}

    if (!raw || raw.indexOf("__sc3tf") === -1) {
      raw = prompt("Clipboard blocked. Paste the SC3 TaskFlow JSON:");
    }
    if (!raw) return;

    let d;
    try {
      d = JSON.parse(raw);
    } catch (e) {
      showReport({
        status: "error",
        title: "Invalid JSON",
        message: "Could not parse clipboard data: " + e.message + "\n\nDid you click \"Copy for form\" (gold button) and not \"Copy all\"?"
      });
      return;
    }

    if (!d || !d.__sc3tf) {
      showReport({
        status: "error",
        title: "Not SC3 data",
        message: "The clipboard does not contain SC3 TaskFlow JSON. Did you click \"Copy for form\" (not \"Copy all\")?"
      });
      return;
    }

    /* ---------------------------------------------------------------- *
     *  FILL THE FORM
     * ---------------------------------------------------------------- */
    fillT('Task ID',    d.taskId);
    fillT('Task Link',  d.taskLink);
    pickR('Location',   d.location);
    pickR('# of Frame', d.frames);
    fillT('# of Objects', String(d.objects));
    pickR('Project',    d.project);
    pickR('Task Type',  d.taskType);

    await fillTime('Start Time', d.startHour, d.startMinute, d.startAmPm);
    await fillTime('End Time',   d.endHour,   d.endMinute,   d.endAmPm);

    pickR('Task Status', d.status);

    if (d.status === 'Skipped' && d.skipExplanation) {
      await waitForQ('Skip Explanation');
      await pickDD('Skip Explanation', d.skipExplanation);
    }

    if (d.comment) fillT('Comment', d.comment);

    const emailTicked   = await autoTickEmailCheckbox();
    const detectedEmail = detectEmail();

    const isErr    = fail.length > 0;
    const subtitle = log.length + " filled · " + manual.length + " manual · " + fail.length + " failed";
    const extra    = (detectedEmail ? "Signed in: " + detectedEmail + " · " : "") +
                     "Record email checkbox: " + (emailTicked ? "auto-ticked ✓" : "tick manually");

    showReport({
      status: isErr ? "error" : "success",
      title:  isErr ? "SC3 Fill incomplete" : "SC3 Fill complete",
      subtitle,
      extra,
      log,
      manual,
      fail
    });

    if (d.status === 'Skipped' && d.skipExplanation) {
      await sleep(120);
      await jumpToQuestion('Skip Explanation');
    }

    /* ---------------------------------------------------------------- *
     *  CONSOLE DEBUG REPORT
     * ---------------------------------------------------------------- */
    let dbg = "SC3 Fill report\n\n" + extra + "\n\nFilled (" + log.length + "):\n" +
              log.map(x => "  OK  " + x).join("\n");

    if (manual.length) dbg += "\n\nPick by hand (" + manual.length + "):\n" + manual.map(x => "  >>  " + x).join("\n");
    if (fail.length)   dbg += "\n\nFailed (" + fail.length + "):\n"        + fail.map(x => "  !!  " + x).join("\n");

    dbg += "\n\nVerify the form, then Submit.";
    console.log(dbg);

  } catch (e) {
    showReport({
      status: "error",
      title: "SC3 error",
      message: (e && e.message) ? e.message : String(e)
    });
    console.error(e);
  } finally {
    P.busy = false;
  }
})();