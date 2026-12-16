/* Team Raid R0 art registry. SVGs are local reviewed art refs; no runtime fetches. */
(function () {
  var bosses = [
    { id: "storm", name: "Storm Titan", role: "Skybreaker", tone: "storm", art: RAID_STORM_TITAN, rule: "Hit it. When a word lights up on its core, type it. The first 3 people crit ×10. Frozen teammate? Click their face to free them. You both get ×2 for 5 s. Hit together to build a Thunder Chain." },
    { id: "inferno", name: "Inferno Guardian", role: "Ashbound", tone: "inferno", art: RAID_INFERNO_GUARDIAN, rule: "Hitting heats you up. Keep your heat in the orange zone for ×2 damage. Red = overheat, you can't hit for 3 s. When its mask glows and the bar fills, type the shield word before it ends. Click falling embers to throw them back." },
    { id: "void", name: "Void Kraken", role: "Deepwatcher", tone: "void", art: RAID_VOID_KRAKEN, rule: "Hit only when the eye is closed. Eye open = STOP. Hits while it watches heal it. Tentacles cover your screen: click each one 3 times to tear it off. If the eye picks you, don't click for 5 s. Everyone else hits ×2." },
    { id: "frost", name: "Frost Guardian", role: "White Sentinel", tone: "frost", art: RAID_FROST_GUARDIAN, rule: "Its 4 ice shards block your hits. Click the flying shards to break them. All 4 broken = the core opens: ×3 damage for 10 s. Frost on your screen? Type the thaw word to clear it." }
  ];
  var esc0 = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]; }); };
  function arena(b, state, overlay) {
    return '<div class="raid-arena raid-' + b.tone + ' raid-' + state + '"><div class="raid-grid"></div><div class="raid-orbit raid-orbit-a"></div><div class="raid-orbit raid-orbit-b"></div>' + (overlay ? '<div class="raid-overlay raid-overlay-' + overlay + '"><i></i><b>' + esc0(overlay === "danger" ? "INCOMING" : overlay === "break" ? "BREAK WINDOW" : "FINAL PUSH") + '</b></div>' : '') + '<div class="raid-boss-art">' + b.art + '</div><span class="raid-state">' + state + '</span></div>';
  }
  function card(b) {
    return '<article class="raid-boss-card raid-' + b.tone + '"><header><div><span class="raid-eyebrow">' + esc0(b.role) + '</span><h3>' + esc0(b.name) + '</h3></div><span class="raid-chip">R0</span></header><div class="raid-state-grid"><div><span>Calm</span>' + arena(b, "calm", "") + '</div><div><span>Angry</span>' + arena(b, "angry", "danger") + '</div><div><span>Break</span>' + arena(b, "break", "break") + '</div></div><p class="raid-rule"><b>Rule card</b>' + esc0(b.rule) + '</p></article>';
  }
  function html() {
    return '<section class="raid-page"><div class="raid-page-head"><div><span class="raid-eyebrow">TEAM RAID / ART PREVIEW</span><h2>Choose a boss. Hold the line.</h2><p>Four shared fights are being prepared. This preview shows the arena language, boss states and attack warnings before the live raid engine arrives.</p></div><div class="raid-page-mark">R0<br><small>ART PORT</small></div></div><div class="raid-legend"><span><i class="raid-dot calm"></i>Calm</span><span><i class="raid-dot angry"></i>Angry</span><span><i class="raid-dot break"></i>Break window</span></div><div class="raid-boss-grid">' + bosses.map(card).join("") + '</div></section>';
  }
  window.AuraRaidArt = { bosses: bosses, html: html, renderPreview: function (root) { if (root) root.innerHTML = html(); } };

  document.addEventListener("click", function (e) { var b = e.target.closest && e.target.closest('[data-admin-tab="raid-preview"]'); if (b) { var p = document.getElementById("admin-panel-raid-preview"); if (p) AuraRaidArt.renderPreview(p); } });
})();
