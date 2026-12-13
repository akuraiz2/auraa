    // v3.67: Theme and Feedback sit in the profile menu once signed in.
    // v3.77c: Help stays OUT of that collapse - the ? button is always in the navbar.
    (function () {
      const head = document.querySelector(".app-header"), pill = document.getElementById("profile-pill"), pop = document.getElementById("profile-popover");
      if (!head || !pill || !pop) return;
      const sync = function () { head.classList.toggle("hm-in", !pill.hidden && pill.style.display !== "none"); };
      new MutationObserver(sync).observe(pill, { attributes: true, attributeFilter: ["hidden", "style"] }); sync();
      pop.addEventListener("click", function (e) {
        const b = e.target.closest("[data-hm]"); if (!b) return;
        const id = b.getAttribute("data-hm"); pop.hidden = true;
        setTimeout(function () { const t = document.getElementById(id); if (t) t.click(); }, 0);
      });
    })();
