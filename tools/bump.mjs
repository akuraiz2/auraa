// Release bump: node tools/bump.mjs 5.41  [yyyymmdd]
// Updates the login label (AURA vX.YZ), the Settings label (Aura vX.YZ ·), sw.js CACHE_NAME and package.json.
import { readFileSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const [ver, day] = process.argv.slice(2);
if (!/^\d+\.\d\d$/.test(ver || "")) { console.log("usage: node tools/bump.mjs 5.41 [20261220]"); process.exit(1); }
const d = day || new Date().toISOString().slice(0, 10).replace(/-/g, ""), tag = "v" + ver.replace(".", "");
const edit = (rel, fn) => { const p = join(ROOT, rel), a = readFileSync(p, "utf8"), b = fn(a); if (a === b) throw new Error("nothing changed in " + rel); writeFileSync(p, b); console.log("updated " + rel); };
edit("src/html/login.html", (t) => t.replace(/AURA v\d+\.\d\d/, "AURA v" + ver));
edit("src/html/settings/drawer.html", (t) => t.replace(/Aura v\d+\.\d\d ·/, "Aura v" + ver + " ·"));
edit("public/sw.js", (t) => t.replace(/const CACHE_NAME = '[^']+';/, `const CACHE_NAME = 'aura-app-${d}-${tag}';`));
edit("package.json", (t) => t.replace(/"version": "[^"]+"/, `"version": "${ver}.0"`));
console.log(`now: AURA v${ver}, cache aura-app-${d}-${tag}. Add a row to docs/07-AURA-CHANGELOG.md.`);
