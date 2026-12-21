// Aura build: stitches src/ back into ONE dist/index.html (same file the team has always deployed).
// Rule: a line that is exactly  @@include(path/to/file)  is replaced by that file (paths from src/).
// No dependencies. Usage: node tools/build.mjs   (or: npm run build)
import { readFileSync, writeFileSync, mkdirSync, readdirSync, copyFileSync, statSync, cpSync } from "node:fs";
import { join, dirname } from "node:path";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SRC = join(ROOT, "src"), DIST = join(ROOT, "dist"), PUB = join(ROOT, "public");
const INC = /^@@include\((.+)\)$/;

export function stitch(file = "index.html", seen = []) {
  if (seen.includes(file)) throw new Error("Include loop: " + [...seen, file].join(" -> "));
  const text = readFileSync(join(SRC, file), "utf8").replace(/\r\n/g, "\n"); // Windows checkouts use CRLF
  return text.split("\n").map((line) => {
    const m = line.match(INC);
    if (!m) return line;
    const part = stitch(m[1].trim(), [...seen, file]);
    return part.endsWith("\n") ? part.slice(0, -1) : part;
  }).join("\n");
}

export function build({ quiet = false } = {}) {
  const t0 = Date.now();
  const html = stitch().replace(/\r?\n/g, "\r\n"); // the shipped file has always used CRLF
  mkdirSync(DIST, { recursive: true });
  writeFileSync(join(DIST, "index.html"), html);
  for (const f of readdirSync(PUB)) { const p = join(PUB, f); if (statSync(p).isFile()) copyFileSync(p, join(DIST, f)); else cpSync(p, join(DIST, f), { recursive: true }); }
  const sha = createHash("sha256").update(html).digest("hex").slice(0, 12);
  if (!quiet) console.log(`built dist/index.html  ${(html.length / 1024).toFixed(0)} KB  sha ${sha}  in ${Date.now() - t0} ms`);
  return { sha, bytes: html.length };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) build();
