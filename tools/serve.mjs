// Live preview: builds, serves dist/ on http://localhost:5173 and reloads the page when anything in src/ or public/ changes.
// The reload snippet is added only to the served page, never to dist/index.html.
// Sign-in needs an authorised domain: add "localhost" in Firebase console > Authentication > Settings > Authorized domains.
import { createServer } from "node:http";
import { readFileSync, existsSync, watch } from "node:fs";
import { join, dirname, extname } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "./build.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), ".."), DIST = join(ROOT, "dist");
const PORT = Number(process.env.PORT) || 5173, clients = new Set();
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".json": "application/json", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml" };
const RELOAD = '<script>new EventSource("/__reload").onmessage=function(){location.reload()}</script>';

build();
let t = 0;
for (const d of ["src", "public"]) watch(join(ROOT, d), { recursive: true }, () => {
  clearTimeout(t); t = setTimeout(() => { try { build(); for (const c of clients) c.write("data: reload\n\n"); } catch (e) { console.error("build failed:", e.message); } }, 150);
});
createServer((req, res) => {
  const url = decodeURIComponent(req.url.split("?")[0]);
  if (url === "/__reload") { res.writeHead(200, { "content-type": "text/event-stream", "cache-control": "no-cache" }); clients.add(res); req.on("close", () => clients.delete(res)); return; }
  if (url === "/sw.js") { res.writeHead(404); return res.end(); } // no service worker in preview, so changes show at once
  const file = join(DIST, url === "/" ? "index.html" : url);
  if (!file.startsWith(DIST) || !existsSync(file)) { res.writeHead(404); return res.end("not found"); }
  let body = readFileSync(file);
  if (extname(file) === ".html") body = body.toString().replace("</body>", RELOAD + "</body>");
  res.writeHead(200, { "content-type": TYPES[extname(file)] || "application/octet-stream", "cache-control": "no-store" }); res.end(body);
}).listen(PORT, () => console.log(`Aura preview on http://localhost:${PORT}  (edits in src/ reload the page)`));
