/* Team Raid R3-R5 mechanic contracts. Shared engine owns HP; these modules own local tells only. */
(function () {
  var defs = {
    storm: { name: "Storm Titan", tell: "Core word lit · type it for a critical hit", fallback: "Solo rooms skip player locks.", fields: { wsEvery: 12000, wsTime: 6000, lockEvery: 35000, lockCount: 3, lockTime: 8000 } },
    inferno: { name: "Inferno Guardian", tell: "Keep heat in the orange zone", fallback: "Solo rooms count the host for shield checks.", fields: { heatPerHit: 6, heatCool: 15, overheatTime: 3000, blastEvery: 30000, blastNeed: 50 } },
    void: { name: "Void Kraken", tell: "Eye open = STOP", fallback: "Solo rooms skip Eye Contact.", fields: { gazeTell: 1200, gazeOpen: 3000, gazeHeal: 2, grabEvery: 20000, contactEvery: 40000 } },
    frost: { name: "Frost Guardian", tell: "Break every shard to open the core", fallback: "Shard breaks merge monotonically; slow PCs use CSS paths.", fields: { shardClicks: 12, coreTime: 10000, freezeEvery: 25000, coreMult: 3 } }
  };
  function get(id) { return defs[id] || defs.storm; }
  function safe(id, players) { var d = get(id); return { id: id, title: d.name, tell: d.tell, fallback: d.fallback, fields: d.fields, players: Math.max(1, Number(players) || 1), reduced: document.documentElement.hasAttribute("data-reduced") || window.matchMedia("(prefers-reduced-motion: reduce)").matches }; }
  window.AuraRaidBosses = { get: get, state: safe };
})();
