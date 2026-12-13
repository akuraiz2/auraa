    (function () {
      var tpl = document.getElementById("sp"); if (!tpl) return;
      var html = tpl.outerHTML, cur = null, timers = [];
      function run(el, fresh) {
        cur = el; var gone = false;
        var done = function () { if (gone) return; gone = true; timers.forEach(clearTimeout); timers = []; document.removeEventListener("keydown", key, true); if (el.parentNode) el.parentNode.removeChild(el); if (cur === el) cur = null; try { document.dispatchEvent(new Event("aura:splash-done")); } catch (er) { } };
        var out = function () { if (el.classList.contains("out")) return; el.classList.add("out"); timers.push(setTimeout(done, 900)); };
        var key = function (e) { if (e.key === "Escape" || e.key === "Enter" || e.key === " ") { e.preventDefault(); out(); } };
        var hd = el.querySelector(".sp-hd"), sb = el.querySelector(".sp-sub");
        if (fresh) { hd.textContent = "Welcome to Aura"; sb.textContent = "Let\u2019s get you started."; }
        else timers.push(setTimeout(function () {
          var n = document.getElementById("profile-email"), pill = document.getElementById("profile-pill"), t = n ? n.textContent.trim() : "";
          if (t && t !== "User" && pill && !pill.hidden && t.indexOf("@") < 0) hd.textContent = "Welcome back, " + t.split(" ")[0];
        }, 1800));
        el.addEventListener("click", out); document.addEventListener("keydown", key, true);
        timers.push(setTimeout(out, 5300)); timers.push(setTimeout(done, 7200));
      }
      function replay(fresh) {
        if (cur && cur.parentNode) cur.parentNode.removeChild(cur); timers.forEach(clearTimeout); timers = [];
        var w = document.createElement("div"); w.innerHTML = html; var el = w.firstChild; document.body.insertBefore(el, document.body.firstChild); run(el, fresh);
      }
      window.AuraSplash = { replay: replay };
      document.addEventListener("click", function (e) {
        var b = e.target.closest && e.target.closest("[data-splash]"); if (!b) return;
        replay(b.getAttribute("data-splash") === "new");
      });
      var skip = false;
      try { skip = /[?&]nosplash/.test(location.search) || !!sessionStorage.getItem("aura.splash"); if (!skip) sessionStorage.setItem("aura.splash", "1"); } catch (e) { }
      if (skip) { tpl.parentNode.removeChild(tpl); return; }
      var fresh = true; try { fresh = !localStorage.getItem("aura.seen"); localStorage.setItem("aura.seen", "1"); } catch (e) { }
      run(tpl, fresh);
    })();
