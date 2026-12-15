/* Team Raid safety helpers. Pure functions keep config and payout decisions bounded. */
(function () {
  var D = { enabled: true, minPlayers: 2, durationMs: 240000, dailyCap: 100000, paidPerDay: 3, minHits: 10, winChest: 20000, lossRate: .25, maxPayout: 30000 };
  function num(v, d, lo, hi) { v = Number(v); return isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d; }
  function config(x) { x = x || {}; return { enabled: x.enabled !== false, minPlayers: num(x.minPlayers, D.minPlayers, 1, 20), durationMs: num(x.durationMs, D.durationMs, 60000, 900000), dailyCap: num(x.dailyCap, D.dailyCap, 0, 1000000), paidPerDay: num(x.paidPerDay, D.paidPerDay, 0, 20), minHits: num(x.minHits, D.minHits, 1, 100000), winChest: num(x.winChest, D.winChest, 0, 1000000), lossRate: num(x.lossRate, D.lossRate, 0, 1), maxPayout: num(x.maxPayout, D.maxPayout, 0, 1000000) }; }
  function payout(x) { x = config(x); return { win: Math.min(x.winChest, x.maxPayout, x.dailyCap), loss: Math.min(Math.round(x.winChest * x.lossRate), x.maxPayout, x.dailyCap) }; }
  function canPay(raid, player, x) { x = config(x); if (!raid || raid.practice || raid.state !== "won" && raid.state !== "lost") return false; var h = raid.hits && raid.hits[player] || {}; return Number(h.n) >= x.minHits; }
  function seed(seed) { var a = (Number(seed) || 1) >>> 0; return function () { a += 0x6D2B79F5; var t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function stale(raid, now) { return raid && raid.endAt && Number(raid.endAt) + 120000 < (now || Date.now()); }
  window.AuraRaidSafety = { defaults: D, config: config, payout: payout, canPay: canPay, seed: seed, stale: stale };
})();
