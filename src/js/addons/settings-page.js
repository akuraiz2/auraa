(function () {
  var T = { profile: "Profile & tasks", appearance: "Appearance", catalog: "Catalog & forms", data: "Backup & data" };
  var $ = function (i) { return document.getElementById(i); };
  function sub(t) { var x = $("set-sub"); if (!x) return; x.innerHTML = t ? ' <i>//</i> <b></b>' : ""; if (t) x.querySelector("b").textContent = t; }
  function crumbAp() { var a = document.querySelector(".ap-tab.active"); sub(a ? a.textContent.trim() : ""); }
  function clock() {
    var d = new Date(), t = $("hud-time"), dy = $("hud-day"), tk = $("hud-tasks");
    if (t) t.textContent = d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    if (dy) dy.textContent = d.toLocaleDateString([], { weekday: "long" });
    try { var k = tzDateKey(Date.now()), n = (state.logEntries || []).filter(function (e) { return e && e.syncStatus !== "Voided" && tzDateKey(Date.parse(e.loggedAtISO || e.startISO) || 0) === k; }).length; if (tk) tk.textContent = n + (n === 1 ? " task" : " tasks"); } catch (e) { }
  }
  document.addEventListener("click", function (e) {
    if (!e.target.closest) return;
    if (e.target.closest("#settings-btn, [data-open-settings]")) clock();
    if (e.target.closest("[data-hud-close]")) { var c = $("settings-close"); if (c) c.click(); return; }
    if (e.target.closest(".ap-tab")) { setTimeout(crumbAp, 0); return; }
    var b = e.target.closest(".settings-nav-btn[data-settings-tab]"); if (!b) return;
    var k = b.getAttribute("data-settings-tab"), t = T[k] || b.textContent.trim();
    var a = $("set-crumb"), h = $("set-title"); if (a) a.textContent = t; if (h) h.textContent = t;
    if (k === "appearance") crumbAp(); else sub("");
  });
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Enter") return; var m = $("settings-drawer"); if (!m || !m.classList.contains("open")) return;
    var tg = e.target; if (tg && (tg.tagName === "TEXTAREA" || tg.tagName === "INPUT" || tg.tagName === "SELECT" || tg.tagName === "BUTTON")) return;
    var c = $("settings-close"); if (c) c.click();
  });
  clock();
})();
