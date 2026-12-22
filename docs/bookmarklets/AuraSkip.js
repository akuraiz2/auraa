javascript: (async () => {
  /* AuraSkip 3: fills Gulp's skip box and focuses Skip. Never clicks Skip. */
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  function fireMouse(el) {
    if (!el) return;
    ["mousedown", "mouseup", "click"].forEach((type) => {
      el.dispatchEvent(
        new MouseEvent(type, {
          bubbles: true,
          cancelable: true,
          view: window,
          button: 0,
        })
      );
    });
  }

  /* small status line, no animation */
  function createSkipStageOverlay() {
    const old = document.getElementById("auraskip-chip");
    if (old) old.remove();
    const el = document.createElement("div");
    el.id = "auraskip-chip";
    el.style.cssText = "position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:2147483647;pointer-events:none;background:#17181c;color:#fff;border:1px solid #444;border-radius:8px;padding:8px 14px;font:600 13px system-ui,sans-serif";
    document.body.appendChild(el);
    return {
      setProgress: (n, msg, done) => { el.textContent = n >= 100 || done ? "Ready: check, then click Skip" : "AuraSkip: working..."; },
      teardown: (ms) => setTimeout(() => el.remove(), 2500),
      abortNow: () => el.remove()
    };
  }

  const hud = createSkipStageOverlay();
  await hud.setProgress(8, "Verifying active Gulp task...");

  const activeMatch =
    location.hash.match(/\/id\/(\d+)/) || location.href.match(/\/id\/(\d+)/);
  if (!activeMatch) {
    hud.abortNow();
    alert("Not on an active Gulp task.");
    return;
  }
  const activeTaskId = activeMatch[1];

  await hud.setProgress(24, `Task #${activeTaskId} active. Reading SC3 payload...`);

  let raw = "";
  try {
    raw = await navigator.clipboard.readText();
  } catch (e) {}

  if (!raw || raw.indexOf("__sc3tf") === -1) {
    raw = prompt("Clipboard blocked. Paste the SC3 TaskFlow payload:");
  }
  if (!raw) {
    hud.abortNow();
    return;
  }

  let data;
  try {
    data = JSON.parse(raw);
  } catch (e) {
    hud.abortNow();
    alert("Invalid SC3 payload.");
    return;
  }

  if (!data || !data.__sc3tf) {
    hud.abortNow();
    alert("Clipboard does not contain SC3 TaskFlow data.");
    return;
  }

  if (String(data.taskId) !== String(activeTaskId)) {
    hud.abortNow();
    alert(
      `SAFETY LOCK: Task ID mismatch!\n\nPayload: ${data.taskId}\nGulp current: ${activeTaskId}\n\nAborting.`
    );
    return;
  }

  if (data.status !== "Skipped") {
    hud.abortNow();
    alert(`Task is marked as "${data.status}" in SC3, not "Skipped".`);
    return;
  }

  await hud.setProgress(42, "Payload verified. Opening Skip modal...");

  const origReason = (data.skipExplanation || "").trim();
  let commentTarget = (data.comment || "").trim();

  const getOpenModal = () => {
    const el = document.querySelector(".ReactModal__Content--after-open");
    return el && el.textContent.includes("Skip this task") ? el : null;
  };

  let modal = getOpenModal();
  if (!modal) {
    const saveBtn =
      document.querySelector('button[class*="SaveButton"]') ||
      Array.from(document.querySelectorAll("button")).find(
        (b) => b.textContent.trim().toLowerCase() === "save"
      );

    if (!saveBtn || !saveBtn.previousElementSibling) {
      hud.abortNow();
      alert("Could not locate Save or 3-dots button.");
      return;
    }

    const threeDotsBtn =
      saveBtn.previousElementSibling.tagName === "BUTTON"
        ? saveBtn.previousElementSibling
        : saveBtn.previousElementSibling.querySelector("button");

    if (!threeDotsBtn) {
      hud.abortNow();
      alert("Could not find the 3-dots button directly before Save.");
      return;
    }

    threeDotsBtn.click();

    const findSkipItem = () => {
      const allItems = Array.from(
        document.querySelectorAll("div, li, button, span, a")
      );
      return allItems.find(
        (el) =>
          el.textContent.trim().toLowerCase() === "skip task" &&
          (el.children.length === 0 ||
            el.tagName === "BUTTON" ||
            el.getAttribute("role") === "menuitem")
      ) ||
      allItems.find((el) => el.textContent.trim().toLowerCase() === "skip task");
    };
    let skipMenuItem = null;
    for (let i = 0; i < 40 && !skipMenuItem; i++) { await sleep(30); skipMenuItem = findSkipItem(); }

    if (!skipMenuItem) {
      hud.abortNow();
      alert("Could not find 'Skip task' inside the 3-dots menu.");
      return;
    }

    skipMenuItem.click();
    for (let i = 0; i < 60 && !modal; i++) { await sleep(30); modal = getOpenModal(); }
  }

  if (!modal) {
    hud.abortNow();
    alert("Skip modal did not open.");
    return;
  }

  await hud.setProgress(64, "Loading skip reason options...");

  const control = modal.querySelector('.select__control, [class*="select__control"]');
  const input = modal.querySelector(
    '.select__control input, input[id^="react-select"]'
  );

  if (!control) {
    hud.abortNow();
    alert("Could not find React-Select control.");
    return;
  }

  fireMouse(control);
  if (input) {
    input.focus();
    input.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "ArrowDown",
        code: "ArrowDown",
        keyCode: 40,
        which: 40,
        bubbles: true,
      })
    );
  }

  let options = [];
  for (let i = 0; i < 60; i++) {
    await sleep(30);
    options = Array.from(
      document.querySelectorAll(
        '.select__option, [class*="select__option"], div[id*="-option-"]'
      )
    );
    if (options.length > 0) break;
  }

  if (!options.length) {
    hud.abortNow();
    alert("React-Select options did not mount.");
    return;
  }

  await hud.setProgress(80, "Selecting matching skip reason...");

  let picked = null;
  const oLower = origReason.toLowerCase();
  if (oLower.includes("camera") && oLower.includes("project")) {
    picked = options.find((el) => el.textContent.toLowerCase().includes("camera"));
  } else if (oLower.includes("vertic")) {
    picked = options.find((el) => el.textContent.toLowerCase().includes("vertic"));
  } else if (oLower.includes("freeway")) {
    picked = options.find((el) => el.textContent.toLowerCase().includes("freeway"));
  } else if (oLower.includes("degraded") || oLower.includes("return")) {
    picked = options.find((el) => el.textContent.toLowerCase().includes("degraded"));
  } else if (oLower.includes("horizont")) {
    picked = options.find((el) => el.textContent.toLowerCase().includes("horizont"));
  }

  if (!picked) {
    picked = options.find((el) => {
      const t = el.textContent.trim().toLowerCase();
      return t === "other" || t === "others";
    });
  }

  if (picked) {
    fireMouse(picked);
    await sleep(150);
  }

  await hud.setProgress(92, "Filling comment field...");

  const textarea = modal.querySelector("textarea");
  if (textarea && commentTarget) {
    const nativeSetter = Object.getOwnPropertyDescriptor(
      window.HTMLTextAreaElement.prototype,
      "value"
    ).set;
    nativeSetter.call(textarea, commentTarget);
    textarea.dispatchEvent(new Event("input", { bubbles: true }));
    textarea.dispatchEvent(new Event("change", { bubbles: true }));
    await sleep(100);
  }

  const submitBtn = Array.from(modal.querySelectorAll("button")).find(
    (b) => b.textContent.trim().toLowerCase() === "skip task"
  );

  if (submitBtn) {
    submitBtn.style.outline = "3px solid #10b981";
    submitBtn.style.outlineOffset = "2px";
    submitBtn.style.boxShadow = "0 0 15px rgba(16, 185, 129, 0.6)";
    submitBtn.focus();

    const reasonLabel = picked ? picked.textContent.trim() : "Other";
    await hud.setProgress(
      100,
      `100% Ready — Task #${activeTaskId} (${reasonLabel})`,
      true
    );
    hud.teardown(1050);
    console.log(`[Gulp Stager] Staged task ${activeTaskId}: ${reasonLabel}`);
  } else {
    await hud.setProgress(100, "100% Staged (Submit button not found)", true);
    hud.teardown(1050);
    console.warn("Could not find 'Skip task' modal button to focus.");
  }
})();