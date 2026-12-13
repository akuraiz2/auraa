// Quick checks before shipping: every inline <script> in dist/index.html parses, CSS braces balance per file,
// and no source file contains a leftover @@include that the build did not resolve.
import { readFileSync, readdirSync, statSync, writeFileSync, mkdtempSync } from "node:fs";
import { join, dirname, relative } from "node:path";
import { tmpdir } from "node:os";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
const ROOT = join(dirname(fileURLToPath(import.meta.url)), ".."); let bad = 0;
const html = readFileSync(join(ROOT, "dist/index.html"), "utf8");
if (html.includes("@@include(")) { console.log("FAIL unresolved @@include in dist"); bad++; }
const tmp = mkdtempSync(join(tmpdir(), "aura-check-")); let n = 0;
for (const m of html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)) {
  const f = join(tmp, `s${n++}.js`); writeFileSync(f, m[1]);
  try { execFileSync(process.execPath, ["--check", f], { stdio: "pipe" }); } catch (e) { bad++; console.log(`FAIL script #${n}: ` + e.stderr.toString().split("\n").slice(0, 4).join(" ")); }
}
const walk = (d) => readdirSync(d).flatMap((f) => statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]);
for (const f of walk(join(ROOT, "src/styles"))) {
  const t = readFileSync(f, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g, "");
  const d = (t.match(/{/g) || []).length - (t.match(/}/g) || []).length;
  if (d) { bad++; console.log(`FAIL ${relative(ROOT, f)}: braces off by ${d}`); }
}
console.log(bad ? `${bad} problem(s)` : `ok: ${n} scripts parse, CSS files balanced`); process.exit(bad ? 1 : 0);
