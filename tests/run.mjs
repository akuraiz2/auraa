// Runs every test in tests/regression against dist/ (build first: npm run build).
// A test passes when it exits normally, prints no "FAIL", every "ERR"/"ERR2" line is [] (known noise allowed below),
// and p2t reports "again": 0. Usage: npm test   or   node tests/run.mjs p23t p25t
import { spawn, execSync } from "node:child_process";
import { readdirSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const DIR = join(dirname(fileURLToPath(import.meta.url)), "regression");
mkdirSync(join(DIR, "../output"), { recursive: true }); // screenshots land here (not in git)
const ALLOWED = [/api\.giphy\.com.*api_key=k1/, /status of 429/]; // p26 fakes a GIPHY limit on purpose
const pick = process.argv.slice(2);
const files = readdirSync(DIR).filter((f) => f.endsWith(".cjs") && (!pick.length || pick.some((p) => f.startsWith(p))))
  .sort((a, b) => parseInt(a.slice(1)) - parseInt(b.slice(1)) || a.localeCompare(b));
let NODE_PATH = process.env.NODE_PATH || ""; try { NODE_PATH = NODE_PATH || execSync("npm root -g").toString().trim(); } catch (e) { }

function run(f) {
  return new Promise((res) => {
    const t0 = Date.now(), ch = spawn(process.execPath, [join(DIR, f)], { env: { ...process.env, NODE_PATH }, cwd: join(DIR, "../output") });
    let out = ""; ch.stdout.on("data", (d) => (out += d)); ch.stderr.on("data", (d) => (out += d));
    const kill = setTimeout(() => ch.kill("SIGKILL"), /p8[01]-/.test(f) ? 720000 : 240000);
    ch.on("close", (code) => {
      clearTimeout(kill); const bad = [];
      if (code !== 0) bad.push("exit " + code);
      for (const line of out.split("\n")) {
        if (/^FAIL|Error:|TypeError|ReferenceError/.test(line.trim())) bad.push(line.trim().slice(0, 160));
        const m = line.match(/ERR2? (\[.*\])$/);
        if (m && m[1] !== "[]") { let list = []; try { list = JSON.parse(m[1]); } catch (e) { list = [m[1]]; } const left = list.filter((x) => !ALLOWED.some((r) => r.test(x))); if (left.length) bad.push("errors: " + JSON.stringify(left).slice(0, 200)); }
      }
      if (f.startsWith("p2t") && !/"again": 0/.test(out)) bad.push('expected "again": 0');
      res({ f, ok: !bad.length, bad, s: ((Date.now() - t0) / 1000).toFixed(0) });
    });
  });
}
const results = []; let i = 0;
await Promise.all(Array.from({ length: 3 }, async () => { while (i < files.length) { const f = files[i++]; const r = await run(f); results.push(r); console.log((r.ok ? "pass " : "FAIL ") + r.f.padEnd(10) + r.s.padStart(4) + " s" + (r.ok ? "" : "  " + r.bad.join(" | "))); } }));
const failed = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - failed} passed, ${failed} failed`); process.exit(failed ? 1 : 0);
