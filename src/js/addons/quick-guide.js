    // v3.76i: quick guide. First run blocks until finished. After that it shows each launch unless "Don't show" is on.
    (function () {
      var GV = "1", KEY = "aura.guide", OFF = "aura.guide.off", SES = "aura.guide.s", TOOLZ = "https://aura-toolz.netlify.app", root = null, i = 0, first = false, prev = null;
      var TOOLS = [
        { n: "AuraFill", d: "Fills the Google form for you.", ic: "pen", t: "Tool 1", u: TOOLZ + "/#tool=18b62ad0-2c86-4787-8758-3e18639e2953" },
        { n: "AuraScannerDual v2", d: "Scans a task and sends it to Aura.", ic: "scan", t: "Tool 2", u: TOOLZ + "/#tool=1961f17d-8a13-4fba-b17c-0c52692d9e80" }
      ];
      var I = {
        mark: '<path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/>',
        link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
        ok: '<path d="M20 6 9 17l-5-5"/>',
        pen: '<path d="M12 20h9"/><path d="M16.376 3.622a1 1 0 0 1 3.002 3.002L7.368 18.635a2 2 0 0 1-.855.506l-2.872.838a.5.5 0 0 1-.62-.62l.838-2.872a2 2 0 0 1 .506-.854z"/>',
        dash: '<rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/>',
        spark: '<path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/>',
        scan: '<path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/><path d="M7 12h10"/>',
        out: '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
        x: '<path d="M18 6 6 18M6 6l12 12"/>', l: '<path d="m15 18-6-6 6-6"/>', r: '<path d="m9 18 6-6-6-6"/>'
      };
      var svg = function (k) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + I[k] + '</svg>'; };
      var list = function (a) { return '<ol class="qg-list">' + a.map(function (t) { return "<li><span>" + t + "</span></li>"; }).join("") + "</ol>"; };
      var bul = function (a) { return '<ul class="hp-li">' + a.map(function (t) { return "<li>" + t + "</li>"; }).join("") + "</ul>"; };
      function goals() {
        var t = []; try { t = (window.AuraTiers && window.AuraTiers()) || []; } catch (e) { }
        return t.length ? '<div class="qg-goals">' + t.map(function (x) { return "<span>" + Number(x.at) + " tasks</span>"; }).join("") + "</div>" : "";
      }
      function tool(t) { return '<a class="qg-tool" href="' + t.u + '" target="_blank" rel="noopener noreferrer" aria-label="Open ' + t.n + ' in a new tab"><span class="qg-ic">' + svg(t.ic) + '</span><em>' + t.t + '</em><b>' + t.n + '</b><span>' + t.d + '</span><i class="qg-go">' + svg("out") + "</i></a>"; }
      var STEPS = [
        { ic: "mark", h: "Get your 2 tools", lead: "Add both to your bookmarks bar.", tools: 1, hli: ["Open each tool above.", "Drag it to your bookmarks bar."] },
        { ic: "link", h: "Open a task", lead: "Keep Aura open next to your work.", li: ["Open the <b>Gulp task</b> link.", "Open <b>Aura</b> beside it.", "Scan it. Press <b>Send to Aura</b>. Or copy the link and paste it in Aura."] },
        { ic: "ok", h: "Submit or skip", lead: "Aura gets it ready for you.", li: ["Check the task.", "Pick <b>Submit</b> or <b>Skip</b>.", "Skip? Choose a <b>reason</b> and add a short comment."] },
        { ic: "pen", h: "Fill the form", lead: "Two clicks. You stay in control.", li: ["Press <b>Copy</b> in Aura.", "Open the form. Click <b>AuraFill</b>.", "Check it. Then submit in the form."] },
        { ic: "dash", h: "It saves itself", lead: "Your work builds your Dashboard.", li: ["Press <b>Log</b>. The task goes to your Dashboard.", "Mistake? Use <b>Edit</b> or <b>Void</b> there."] },
        { ic: "spark", h: "A surprise awaits", lead: "Hit your daily goals. Aura pops up.", goals: 1, li: ["Finish tasks to reach each goal.", "Earn <b>Aura</b>. Spend it in the Shop."] },
        { ic: "spark", h: "Enjoy Aura", lead: "You are ready.", end: 1 }
      ];
      function body(s) {
        if (s.tools) return '<div class="qg-tools">' + TOOLS.map(tool).join("") + '</div><a class="qg-link" href="' + TOOLZ + '" target="_blank" rel="noopener noreferrer">Open AuraToolz ' + svg("out") + '</a><p class="qg-hint">Drag each tool to your bookmarks bar. Then come back here.</p>';
        if (s.end) return '<p class="qg-hint" style="font-size:15px;color:var(--text-2)">Need this again? Press the <b>?</b> button at the top.</p>';
        return (s.goals ? goals() : "") + list(s.li);
      }
      function off() { try { return localStorage.getItem(OFF) === "1"; } catch (e) { return false; } }
      function setOff(v) { try { if (v) localStorage.setItem(OFF, "1"); else localStorage.removeItem(OFF); } catch (e) { } sync(); }
      function sync() { [].forEach.call(document.querySelectorAll("[data-guideoff]"), function (c) { c.checked = off(); }); }
      function optHtml() { return '<label class="qg-opt"><input type="checkbox" data-guideoff' + (off() ? " checked" : "") + "> Don’t show at launch</label>"; }
      function done() { try { return localStorage.getItem(KEY) === GV; } catch (e) { return true; } }
      function finish() { try { localStorage.setItem(KEY, GV); } catch (e) { } close(); mark(); try { if (window.AuraTour) AuraTour.maybeAuto(); } catch (e) { } }
      function mark() { var b = document.getElementById("help-btn"); if (b) b.classList.toggle("qg-new", !done()); }
      function close() {
        if (!root) return; document.removeEventListener("keydown", key, true);
        var r = root; root = null; window.__guideOpen = false;
        r.style.transition = "opacity .22s ease"; r.style.opacity = "0"; r.style.pointerEvents = "none"; setTimeout(function () { r.remove(); }, 240);
        if (prev && prev.focus) try { prev.focus(); } catch (e) { }
      }
      function draw() {
        var s = STEPS[i], last = i === STEPS.length - 1;
        root.querySelector(".qg-prog").innerHTML = STEPS.map(function (_, k) { return '<i class="' + (k <= i ? "on" : "") + '"></i>'; }).join("");
        root.querySelector(".qg-n").textContent = (i + 1) + " / " + STEPS.length;
        var bd = root.querySelector(".qg-body"); bd.style.animation = "none"; void bd.offsetWidth; bd.style.animation = "";
        bd.innerHTML = '<span class="qg-ic">' + svg(s.ic) + '</span><h2 class="qg-h" id="qg-t">' + s.h + '</h2><p class="qg-lead">' + s.lead + "</p>" + body(s);
        root.querySelector("[data-q=back]").hidden = i === 0;
        var nx = root.querySelector("[data-q=next]"); nx.innerHTML = last ? "Start using Aura" : "Next " + svg("r"); nx.focus();
      }
      function open(isFirst) {
        if (root) return; first = !!isFirst; i = 0; window.__guideOpen = true; prev = document.activeElement;
        root = document.createElement("div"); root.className = "qg"; root.setAttribute("role", "dialog"); root.setAttribute("aria-modal", "true"); root.setAttribute("aria-labelledby", "qg-t");
        root.innerHTML = '<div class="qg-card"><div class="qg-top"><div class="qg-prog"></div><span class="qg-n"></span>' + (first ? "" : '<button type="button" class="qg-x" data-q="x" aria-label="Close">' + svg("x") + "</button>") + '</div><div class="qg-body"></div>' + optHtml() + '<div class="qg-foot"><button type="button" class="qg-btn" data-q="back">' + svg("l") + ' Back</button><button type="button" class="qg-btn p" data-q="next"></button></div></div>';
        document.body.appendChild(root);
        root.addEventListener("click", function (e) {
          var b = e.target.closest("[data-q]");
          if (!b) { if (e.target === root && !first) close(); return; }
          var q = b.getAttribute("data-q");
          if (q === "x") close();
          else if (q === "back") { if (i > 0) { i--; draw(); } }
          else if (q === "next") { if (i >= STEPS.length - 1) finish(); else { i++; draw(); } }
        });
        document.addEventListener("keydown", key, true); draw();
      }
      function key(e) {
        if (!root) return;
        if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); if (!first) close(); }
        else if (e.key === "ArrowRight" && e.target.type !== "checkbox") { e.preventDefault(); root.querySelector("[data-q=next]").click(); }
        else if (e.key === "ArrowLeft" && e.target.type !== "checkbox") { e.preventDefault(); if (i > 0) root.querySelector("[data-q=back]").click(); }
        else if (e.key === "Tab") { var f = [].slice.call(root.querySelectorAll("button:not([hidden]),a[href],input")); if (!f.length) return; var a = f.indexOf(document.activeElement); e.preventDefault(); f[(a + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus(); }
      }
      function help() {
        var r = document.getElementById("hp-root"); if (!r) return;
        r.innerHTML = '<div class="hp-hero"><div><h2>Quick guide</h2><p>Log a task in 6 steps.</p></div><div class="hp-cta"><button type="button" class="qg-btn p" data-guide="open">Open guide ' + svg("r") + "</button>" + optHtml() + '</div></div>' +
          '<h3 class="hp-h">Your tools</h3><div class="hp-tools">' + TOOLS.map(tool).join("") + '</div><h3 class="hp-h">How it works</h3><div class="hp-steps">' +
          STEPS.filter(function (s) { return !s.end; }).map(function (s, k) { return '<div class="hp-step"><span class="hp-n">' + (k + 1) + '</span><span class="qg-ic">' + svg(s.ic) + "</span><b>" + s.h + "</b><p>" + s.lead + "</p>" + (s.goals ? goals() : "") + bul(s.hli || s.li) + "</div>"; }).join("") + "</div>";
      }
      window.AuraGuide = { open: function () { open(false); }, done: done, reset: function () { try { localStorage.removeItem(KEY); localStorage.removeItem(OFF); sessionStorage.removeItem(SES); } catch (e) { } mark(); } };
      // v3.77c: pressing Shift+/ ("?") replays the quick guide from anywhere, as the tour promises.
      // Never while typing in a field, and never on top of an already-open dialog.
      document.addEventListener("keydown", function (e) {
        if (e.key !== "?" || e.ctrlKey || e.metaKey || e.altKey || root) return;
        var t = document.activeElement, tag = t ? t.tagName : "";
        if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || (t && t.isContentEditable)) return;
        e.preventDefault(); open(false);
      });
      document.addEventListener("click", function (e) { var b = e.target.closest && e.target.closest("[data-guide]"); if (b) open(false); });
      document.addEventListener("change", function (e) { var c = e.target.closest && e.target.closest("[data-guideoff]"); if (c) setOff(c.checked); });
      function boot() {
        mark(); help();
        var pane = document.querySelector('[data-nh-pane="help"]');
        if (pane && window.MutationObserver) new MutationObserver(function () { if (!pane.hidden) help(); }).observe(pane, { attributes: true, attributeFilter: ["hidden"] });
        if (/[?&]noguide/.test(location.search)) return;
        var f = !done(), seen = false; try { seen = !!sessionStorage.getItem(SES); } catch (e) { }
        if (!f && (off() || seen)) return;
        var go = function () { setTimeout(function () { if (!root) { try { sessionStorage.setItem(SES, "1"); } catch (e) { } open(f); } }, 500); };
        if (document.getElementById("sp")) document.addEventListener("aura:splash-done", go, { once: true }); else go();
      }
      if (document.readyState === "complete") boot(); else window.addEventListener("load", boot);
    })();
