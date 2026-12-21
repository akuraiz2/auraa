      // ---- v3.78 item packs: items made by AI, imported by the admin as plain data (JSON + scoped CSS + SVG) ----
      const PKS = ["bub", "nm", "bd", "tt", "deco", "pg", "ring"];
      const PKPAINT = ("color background background-color background-image background-size background-position background-repeat background-clip -webkit-background-clip clip-path backdrop-filter background-blend-mode -webkit-text-stroke -webkit-text-stroke-color -webkit-text-stroke-width mask-image -webkit-mask-image mask-size -webkit-mask-size mask-position -webkit-mask-position isolation -webkit-text-fill-color border border-top border-right border-bottom border-left border-color border-width border-style border-radius box-shadow text-shadow outline outline-color outline-offset opacity filter transform transform-origin mix-blend-mode fill stroke stroke-width stroke-dasharray stroke-dashoffset stroke-opacity fill-opacity transform-box content animation animation-name animation-duration animation-delay animation-timing-function animation-iteration-count animation-direction animation-fill-mode font-weight font-style letter-spacing text-decoration text-decoration-color pointer-events scale rotate translate text-transform text-decoration-line text-decoration-style text-decoration-thickness text-underline-offset font-variant font-variant-caps font-stretch word-spacing border-image border-image-source border-image-slice border-top-color border-right-color border-bottom-color border-left-color border-top-left-radius border-top-right-radius border-bottom-left-radius border-bottom-right-radius outline-style outline-width background-origin mask mask-repeat -webkit-mask-repeat mask-origin mask-composite -webkit-mask-composite paint-order stroke-linecap stroke-linejoin box-decoration-break animation-play-state backface-visibility").split(" ");
      const PKLAY = "position top right bottom left inset width height z-index".split(" ");
      const PKKF = ["stroke-dashoffset", "stroke-opacity", "fill-opacity", "transform", "opacity", "background-position", "filter", "color", "background-color", "text-shadow", "box-shadow", "outline-color", "outline-offset", "border-color", "border-radius", "clip-path", "background-size", "letter-spacing", "backdrop-filter", "mask-position", "-webkit-mask-position", "scale", "rotate", "translate", "fill", "stroke", "stroke-width", "stroke-dasharray", "text-decoration-color", "-webkit-text-stroke-color", "-webkit-text-stroke-width", "word-spacing", "mask-size", "-webkit-mask-size", "outline-width", "border-top-left-radius", "border-top-right-radius", "border-bottom-left-radius", "border-bottom-right-radius", "background-origin", "flood-color"];
      const SVGT = "svg g path circle ellipse rect line polyline polygon defs lineargradient radialgradient stop clippath text tspan pattern mask use symbol animate animatetransform animatemotion mpath set filter fegaussianblur fecolormatrix feoffset femerge femergenode feblend fecomposite feflood fedropshadow".split(" ");
      const SVGTXT = { text: 1, tspan: 1 }, SVGANIM = { animate: 1, animatetransform: 1, animatemotion: 1, set: 1 };
      const SVGA = "viewbox width height stroke-dasharray stroke-dashoffset fill stroke stroke-width stroke-linecap stroke-linejoin stroke-opacity fill-opacity opacity d cx cy r rx ry x y x1 y1 x2 y2 points transform offset stop-color stop-opacity gradientunits gradienttransform id clip-path fill-rule clip-rule preserveaspectratio attributename values dur repeatcount repeatdur begin end keytimes keysplines calcmode from to by type additive accumulate rotate path keypoints href xlink:href mask filter patternunits patterncontentunits patterntransform maskunits maskcontentunits filterunits primitiveunits font-size font-weight font-style text-anchor dominant-baseline letter-spacing dx dy textlength lengthadjust stddeviation in in2 result mode operator k1 k2 k3 k4 flood-color flood-opacity spreadmethod fx fy fr paint-order vector-effect pathlength startoffset fill-opacity".split(" ");
      const SVGC = "orbit gem crest glow spark wing halo drift pulse emblem rays trail core".split(" ");
      const RC = "[a-z][a-z0-9-]{0,23}(?::nth-child\\(\\d{1,2}n?(?:\\+\\d{1,2})?\\))?";
      const pkCls = function (t) { return SVGC.indexOf(t) >= 0 ? t : "k-" + t; };
      const PKSTRUCT = { "ring-art": 1, acc: 1, a: 1, b: 1, c: 1, d: 1, e: 1, f: 1, g: 1, h: 1, s: 1 };
      const RING_SEL = new RegExp("^&(\\[data-af=\"[123]\"\\])?(:hover)?(\\s\\.ring-art(\\s\\.(" + RC + ")){0,2})?$");
      const BD_SEL = new RegExp("^&(:hover)?(\\ssvg(\\s\\.(" + RC + ")){0,2}|(\\s\\.(" + RC + ")){1,2}|::before|::after)?$");
      window.__ringArt = window.__ringArt || {}; window.__accArt = window.__accArt || {};
      const ACC_SEL = new RegExp("^&(:hover)?(\\s\\.acc(\\s\\.(" + RC + ")){0,2}|::before|::after|::first-letter)?$");
      const DECO_SEL = new RegExp("^&(\\s\\.(a|b|c|d|e|f|g|h|s)|\\s\\.s\\ssvg(\\s\\.(" + RC + ")){0,2})?(::before|::after)?$");
      function pkScopes(slot, id) {
        if (slot === "bd") return [".chat-bd.bdx-" + id, ".inv-pvb.bdx-" + id, ".sa-pvb.bdx-" + id];
        if (slot === "tt") return [".chat-tt.ttx-" + id, ".inv-pvt.ttx-" + id, ".sa-pvt.ttx-" + id];
        if (slot === "bub") return [".chat-bub.bs-" + id, "#chat-panel .chat-bub.bs-" + id, ":is(.inv-modal, #shop-page) .chat-bub.bs-" + id, ".shop-admin .chat-bub.bs-" + id];
        if (slot === "nm") return [".chat-meta b.nc-" + id, "#chat-panel .chat-meta b.nc-" + id, ":is(.inv-modal, #shop-page) b.nc-" + id, ".shop-admin b.nc-" + id];
        if (slot === "ring") return ['img[data-af][data-afs="' + id + '"]'];
        if (slot === "pg") return ['.pgbg[data-t="pk_' + id + '"]'];
        return ['.nbx[data-t="pk_' + id + '"]'];
      }
      function pkSecs(prop, val) {   // animation lengths in seconds, one per comma-separated animation
        const out = []; val.replace(/\([^)]*\)/g, "").split(",").forEach(function (part) {
          const m = part.trim().split(/\s+/).filter(function (w) { return /^\d*\.?\d+m?s$/.test(w); })[0];
          if (m) out.push(/ms$/.test(m) ? parseFloat(m) / 1000 : parseFloat(m)); else if (prop === "animation") out.push(0);
        }); return out;
      }
      function pkCss(src, slot, id) {   // -> { css } or { err }
        if (src == null || src === "") return { css: "" };
        if (typeof src !== "string" || src.length > 40000) return { err: "CSS is too long (40000 characters max)." };
        const s = src.replace(/\/\*[\s\S]*?\*\//g, "");
        if (/[\\<>]|url\s*\(|@import|expression|javascript|image-set|attr\s*\(/i.test(s)) return { err: "CSS has a blocked word or symbol." };
        const blocks = function (t) {
          const res = []; let p = 0;
          while (p < t.length) {
            while (p < t.length && /\s/.test(t.charAt(p))) p++;
            if (p >= t.length) break;
            const o = t.indexOf("{", p); if (o < 0) return null;
            let d = 1, q = o + 1; while (q < t.length && d) { const c = t.charAt(q); if (c === "{") d++; else if (c === "}") d--; q++; }
            if (d) return null;
            res.push([t.slice(p, o).trim(), t.slice(o + 1, q - 1)]); p = q;
          }
          return res;
        };
        const top = blocks(s); if (!top) return { err: "CSS braces do not match." };
        if (top.length > 800) return { err: "CSS has too many rules (800 max)." };
        const kf = {}; let anims = 0, err = "";
        top.forEach(function (b) { if (/^@keyframes\s/i.test(b[0])) { const n = b[0].replace(/^@keyframes\s+/i, "").trim(); if (!/^k_[a-z0-9_]{1,20}$/.test(n)) err = err || "Animation names must look like k_spin."; else kf[n] = id + "_" + n; } });
        if (err) return { err: err };
        const decl = function (body, kfMode, layOK) {
          const o = [];
          const parts = body.split(";");
          for (let i = 0; i < parts.length; i++) {
            const r = parts[i].trim(); if (!r) continue;
            const c = r.indexOf(":"); if (c < 1) return { err: "A CSS line is not valid." };
            const prop = r.slice(0, c).trim().toLowerCase(); let val = r.slice(c + 1).trim();
            if (!val || val.length > 2400 || !/^[a-zA-Z0-9\s#%.,()\-+\/"'_*]*$/.test(val)) return { err: "A CSS value has a blocked symbol (" + prop + ")." };
            const vs = val.match(/var\s*\([^)]*\)/gi) || [];
            if (vs.some(function (v) { return !/^var\(\s*--(accent|text|text-2|bg|surface|muted|on-accent|amb-1|amb-2)\s*\)$/i.test(v); }) || (/var/i.test(val) && !vs.length)) return { err: "Only var(--accent), var(--text), var(--text-2), var(--bg), var(--surface) and var(--muted) are allowed." };
            const ok = kfMode ? PKKF.indexOf(prop) >= 0 : (PKPAINT.indexOf(prop) >= 0 || (layOK && PKLAY.indexOf(prop) >= 0));
            if (!ok) return { err: kfMode ? "Animations may only change transform, opacity, background-position, filter, colours, shadows or outline." : (PKLAY.indexOf(prop) >= 0 ? "Size and position are only allowed on layers (" + prop + ")." : "CSS property not allowed: " + prop) };
            if (prop === "position" && !/^(absolute|relative)$/.test(val)) return { err: "Position must be absolute or relative." };
            if (prop === "z-index" && !/^-?[0-5]$/.test(val)) return { err: "z-index must be -5 to 5." };
            if (prop === "pointer-events" && val !== "none") return { err: "pointer-events must be none." };
            if (prop === "content") { if (!(val === "none" || /^"[^"{}]{0,24}"$/.test(val))) return { err: "content must be a short quoted string (24 characters)." }; }
            else if (/["']/.test(val)) return { err: "Quotes are only allowed in content." };
            if ((prop === "filter" || prop === "backdrop-filter") && (val.match(/blur\(\s*[\d.]+/gi) || []).some(function (x) { return parseFloat(x.replace(/[^\d.]/g, "")) > (prop === "filter" ? 24 : 16); })) return { err: "blur() must be " + (prop === "filter" ? 24 : 16) + "px or less." };
            if (prop === "animation" || prop === "animation-name" || prop === "animation-duration") {
              if (prop !== "animation-duration" && ++anims > 80) return { err: "At most 80 animations per item." };
              if (prop !== "animation-name") { const sc = pkSecs(prop, val); if (!sc.length || sc.some(function (x) { return x < (slot === "pg" ? 4 : 0.3); })) return { err: "Animations must last " + (slot === "pg" ? 4 : 0.3) + " seconds or more." }; }
              val = val.replace(/\bk_[a-z0-9_]+\b/g, function (n) { return kf[n] || n; });
            }
            o.push(prop + ":" + val + (slot === "ring" && !kfMode ? " !important" : ""));
          }
          return { d: o.join(";") };
        };
        const out = []; const scopes = pkScopes(slot, id);
        for (let i = 0; i < top.length; i++) {
          const h = top[i][0], body = top[i][1];
          if (/^@keyframes\s/i.test(h)) {
            const fr = blocks(body); if (!fr) return { err: "Animation braces do not match." };
            const name = kf[h.replace(/^@keyframes\s+/i, "").trim()]; let k = "";
            for (let j = 0; j < fr.length; j++) {
              if (!/^(from|to|\d{1,3}%)(\s*,\s*(from|to|\d{1,3}%))*$/.test(fr[j][0])) return { err: "Animation steps must be from, to or percentages." };
              const d = decl(fr[j][1], true, false); if (d.err) return d;
              k += fr[j][0] + "{" + d.d + "}";
            }
            out.push("@keyframes " + name + "{" + k + "}"); continue;
          }
          if (h.charAt(0) === "@") return { err: "Only @keyframes is allowed." };
          const sels = h.split(",").map(function (x) { return x.trim().replace(/\.([a-z][a-z0-9-]{0,23})/g, function (m, c) { return PKSTRUCT[c] ? m : "." + pkCls(c); }); });
          const selOK = sels.every(function (x) { return slot === "ring" ? RING_SEL.test(x) : slot === "bd" ? BD_SEL.test(x) : (slot === "bub" || slot === "nm") ? ACC_SEL.test(x) : (slot === "deco" || slot === "pg") ? DECO_SEL.test(x) : /^&(:hover)?(::before|::after|::first-letter|::first-line)?$/.test(x); });
          if (!selOK) return { err: "Selector not allowed: " + h.slice(0, 30) };
          const layOK = sels.every(function (x) { return ((slot === "deco" || slot === "pg") && x !== "&") || /::(before|after)$/.test(x); });
          const d = decl(body, false, layOK); if (d.err) return d;
          if (!d.d) continue;
          const sel = []; sels.forEach(function (x) { scopes.forEach(function (sc) { sel.push(slot === "ring" && x.indexOf(".ring-art") > 0 ? x.replace(/^&((?:\[data-af="[123]"\])?)\s\.ring-art/, function (m, a) { return sc + a + " + .ring-art"; }) : x.replace("&", sc)); }); });
          out.push(sel.join(",") + "{" + d.d + "}");
        }
        return { css: out.join("") };
      }
      function pkSvg(src, tag, mode) {   // -> { svg } or { err }; rebuilt from a whitelist, never copied
        if (src == null || src === "") return { svg: "" };
        if (typeof src !== "string" || src.length > (mode === "ring" ? 80000 : 40000)) return { err: "SVG is too long (" + (mode === "ring" ? 80000 : 40000) + " characters max)." };
        let doc; try { doc = new DOMParser().parseFromString(src, "image/svg+xml"); } catch (e) { return { err: "SVG could not be read." }; }
        const root = doc.documentElement;
        if (!root || root.nodeName.toLowerCase() !== "svg" || doc.getElementsByTagName("parsererror").length) return { err: "SVG could not be read." };
        let n = 0, nf = 0, bad = "";
        const walk = function (el, isTop) {
          const tn = el.nodeName.toLowerCase();
          if (SVGT.indexOf(tn) < 0) { bad = bad || "SVG tag not allowed: " + tn; return ""; }
          if (++n > (mode === "ring" ? 3000 : 1500)) { bad = bad || "SVG has too many parts."; return ""; }
          if (tn.indexOf("fe") === 0 || tn === "filter") { if (++nf > 12) { bad = bad || "SVG has too many filter parts (12 max)."; return ""; } }
          let a = "", vb = false;
          for (let i = 0; i < el.attributes.length; i++) {
            const at = el.attributes[i], an = at.name.toLowerCase(); let v = at.value;
            if (isTop && (an === "xmlns" || an === "width" || an === "height")) continue;
            if (an === "class") { const tk = v.trim().split(/\s+/); if (tk.length > 4 || tk.some(function (q) { return !/^[a-z][a-z0-9-]{0,23}$/.test(q); })) { bad = bad || "SVG class names use a-z, 0-9 and dashes: " + v.slice(0, 20); continue; } a += ' class="' + tk.map(pkCls).join(" ") + '"'; continue; }
            if (an === "href" || an === "xlink:href") { const m = /^#([A-Za-z0-9_-]+)$/.exec(v.trim()); if (!m) { bad = bad || "SVG may only link to its own parts."; continue; } a += ' href="#' + tag + "-" + m[1] + '"'; continue; }
            if (SVGANIM[tn] && an === "attributename" && !/^(opacity|fill|stroke|stroke-width|stroke-dashoffset|stroke-opacity|fill-opacity|r|rx|ry|cx|cy|x|y|width|height|d|points|offset|stop-color|stop-opacity|transform|stddeviation|font-size|letter-spacing)$/i.test(v.trim())) { bad = bad || "SVG animation may not change " + v.slice(0, 20) + "."; continue; }
            if (SVGANIM[tn] && (an === "dur" || an === "repeatdur")) { const sec = /^(\d*\.?\d+)(ms|s|min)?$/.exec(v.trim()); const x = sec ? parseFloat(sec[1]) * (sec[2] === "ms" ? .001 : sec[2] === "min" ? 60 : 1) : 0; if (v.trim() !== "indefinite" && x < 0.3) { bad = bad || "SVG animations must last 0.3 seconds or more."; continue; } }
            if (SVGANIM[tn] && (an === "begin" || an === "end") && !/^[A-Za-z0-9\s.;+\-]*$/.test(v)) { bad = bad || "SVG begin/end has a blocked symbol."; continue; }
            if ((an === "values" || an === "keytimes" || an === "keysplines" || an === "begin" || an === "end") && /^[A-Za-z0-9\s#%.,\-+()_:;\/]*$/.test(v)) { if (/[a-z]+\s*\(/i.test(v) && !/^(rgb|rgba|hsl|hsla|translate|rotate|scale|matrix|skewx|skewy)$/i.test((v.match(/([a-z]+)\s*\(/i) || [])[1] || "")) { bad = bad || "SVG value not allowed."; continue; } a += " " + at.name + '="' + v.replace(/"/g, "") + '"'; continue; }
            if (SVGA.indexOf(an) < 0) { bad = bad || "SVG attribute not allowed: " + an; continue; }
            if (v.length > 20000) { bad = bad || "An SVG value is too long."; continue; }
            if (an === "id") v = tag + "-" + v.replace(/[^A-Za-z0-9_-]/g, "");
            else if (/url\s*\(/i.test(v)) { const m = /^url\(#([A-Za-z0-9_-]+)\)$/.exec(v.trim()); if (!m) { bad = bad || "SVG may only link to its own parts."; continue; } v = "url(#" + tag + "-" + m[1] + ")"; }
            else if (!/^[A-Za-z0-9\s#%.,\-+()_:\/]*$/.test(v)) { bad = bad || "An SVG value has a blocked symbol (" + an + ")."; continue; }
            if (an === "viewbox") { vb = true; if (mode === "ring" && !/^0 0 100 100$/.test(v.trim())) bad = bad || "Ring artwork needs viewBox=\"0 0 100 100\"."; }
            a += " " + at.name + '="' + v + '"';
          }
          if (isTop && !vb) a += mode === "ring" ? ' viewBox="0 0 100 100"' : ' viewBox="0 0 24 24"'; if (isTop && mode === "bub") a += ' preserveAspectRatio="none"';
          let k = "";
          if (SVGTXT[tn]) { for (let c = el.firstChild; c; c = c.nextSibling) { if (c.nodeType === 3) k += String(c.nodeValue).slice(0, 60).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); else if (c.nodeType === 1) k += walk(c, false); } }
          else for (let c = el.firstElementChild; c; c = c.nextElementSibling) k += walk(c, false);
          return "<" + el.nodeName + (isTop ? ' xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false"' : "") + a + ">" + k + "</" + el.nodeName + ">";
        };
        const out = walk(root, true);
        return bad ? { err: bad } : { svg: out };
      }
      // raw pack object -> { errors, items (valid only), css, nb, themeOf, pack (clean copy to store) }
      function pgHtml(img, it) {
        const cl = "pgimg" + (it.px ? " px" : "") + (it.zoom ? " zm" : ""), ps = ' style="object-position:' + (it.fx == null ? 50 : it.fx) + '% ' + (it.fy == null ? 50 : it.fy) + '%"';
        return it.mt === "v" ? '<video class="' + cl + '"' + ps + ' data-ref="' + img + '" data-sp="' + (it.sp || 1) + '" muted loop playsinline preload="metadata"></video>' : '<img class="' + cl + '"' + ps + ' data-ref="' + img + '"' + (it.mt === "g" ? ' data-g="1"' : "") + ' alt="" decoding="async">';
      }
      function pkBuild(raw) {
        const R = { errors: [], items: [], css: "", nb: {}, themeOf: {}, pack: null };
        const E = function (m) { R.errors.push(m); };
        if (!raw || typeof raw !== "object" || raw.aura_pack !== 1) { E("This is not an Aura pack."); return R; }
        const pid = String(raw.id || ""), pname = String(raw.name || "").trim();
        if (!/^[a-z0-9-]{3,24}$/.test(pid)) E("Pack id needs 3-24 letters, numbers or dashes.");
        if (pname.length < 2 || pname.length > 32) E("Pack name needs 2-32 characters.");
        if (!Array.isArray(raw.items) || !raw.items.length || raw.items.length > 40) { E("A pack needs 1-40 items."); return R; }
        R.pack = { aura_pack: 1, id: pid, name: pname, items: [] };
        const seen = {};
        raw.items.forEach(function (x, n) {
          let w = "Item " + (n + 1) + ": ", e0 = R.errors.length; x = x && typeof x === "object" ? x : {};
          const id = String(x.id || ""), slot = String(x.slot || ""), name = String(x.name || "").trim(), desc = String(x.desc || "").trim(), jp = x.jp == null ? "" : String(x.jp).trim();
          if (name) w = "Item " + (n + 1) + " (" + name + "): ";
          if (!/^x_[a-z0-9_]{3,28}$/.test(id)) E(w + "id must start with x_ (3-30 letters, numbers or _).");
          else if (seen[id]) E(w + "id is used twice."); else seen[id] = 1;
          if (BY[id] && BY[id].pk !== pid) E(w + "id already belongs to another item.");
          if (PKS.indexOf(slot) < 0) E(w + "slot must be bub, nm, bd, tt, deco, ring or pg.");
          if (name.length < 2 || name.length > 32) E(w + "name needs 2-32 characters.");
          if (!desc || desc.length > 140) E(w + "desc needs 1-140 characters.");
          if (jp.length > 6) E(w + "jp is 6 characters at most.");
          if (!Number.isInteger(x.price) || x.price < 10000 || x.price > 3000000) E(w + "price must be a whole number, 10000 to 3000000.");
          const it = { id: id, slot: slot, name: name, jp: jp, desc: desc, price: x.price, pk: pid }, keep = { id: id, slot: slot, name: name, desc: desc, price: x.price };
          if (jp) keep.jp = jp;
          let css = "", svg = "", img = "";
          if (slot === "pg" && x.img != null && x.img !== "") {
            const v = String(x.img);
            if (/^f[sv]:[a-z0-9_]{3,30}$/.test(v) || /^https:\/\/(media[0-4]?|i)\.giphy\.com\/[A-Za-z0-9_\/.\-%]{3,200}$/.test(v) || /^\.\/bg\/[A-Za-z0-9_\-]{1,40}\.(png|jpe?g|webp|gif|mp4|webm)$/.test(v)) {
              img = v; it.img = v; keep.img = v; it.px = !!x.px; if (it.px) keep.px = true;
              const dm = x.dim == null ? 25 : x.dim;
              if (!Number.isInteger(dm) || dm < 0 || dm > 60) E(w + "dim must be a whole number, 0 to 60."); else { it.dim = dm; keep.dim = dm; }
              const ed = x.edge == null ? 35 : x.edge, ta = x.tintA == null ? 0 : x.tintA, tn = x.tint == null ? "" : String(x.tint);
              if (!Number.isInteger(ed) || ed < 0 || ed > 80) E(w + "edge must be a whole number, 0 to 80."); else { it.edge = ed; keep.edge = ed; }
              if (!Number.isInteger(ta) || ta < 0 || ta > 60) E(w + "tintA must be a whole number, 0 to 60."); else if (ta) { if (!/^#[0-9a-fA-F]{6}$/.test(tn)) E(w + "tint must look like #aabbcc."); else { it.tint = tn; it.tintA = ta; keep.tint = tn; keep.tintA = ta; } }
              if (x.zoom) { it.zoom = true; keep.zoom = true; }
              let mt = x.mt == null ? "" : String(x.mt);
              if (v.indexOf("fv:") === 0) { if (!/^[vig]$/.test(mt)) E(w + "mt must be v, i or g."); } else mt = /\.(mp4|webm)$/.test(v) ? "v" : /\.gif($|\?)/.test(v) ? "g" : (v.indexOf("fs:") === 0 && /^[vig]$/.test(mt) ? mt : "i");
              it.mt = mt; keep.mt = mt;
              if (x.th != null && x.th !== "") { if (/^data:image\/(jpeg|webp|png);base64,[A-Za-z0-9+\/=]{20,70000}$/.test(String(x.th))) { it.th = x.th; keep.th = x.th; } else E(w + "th must be a small picture."); }
              const nI = function (k, lo, hi, def) { const q = x[k] == null ? def : x[k]; if (!Number.isInteger(q) || q < lo || q > hi) { E(w + k + " must be a whole number, " + lo + " to " + hi + "."); return def; } it[k] = q; keep[k] = q; return q; };
              nI("fx", 0, 100, 50); nI("fy", 0, 100, 50); nI("tf", 0, 60, 0); nI("bf", 0, 60, 0); nI("gr", 0, 40, 0); const ga = nI("glowA", 0, 60, 0);
              if (x.ec != null && x.ec !== "") { if (/^#[0-9a-fA-F]{6}$/.test(String(x.ec))) { it.ec = x.ec; keep.ec = x.ec; } else E(w + "ec must look like #aabbcc."); }
              if (ga) { const gl = String(x.glow || ""); if (/^#[0-9a-fA-F]{6}$/.test(gl)) { it.glow = gl; keep.glow = gl; } else E(w + "glow must look like #aabbcc."); }
              if (x.sp != null) { if (typeof x.sp === "number" && x.sp >= 0.5 && x.sp <= 1.5) { it.sp = x.sp; keep.sp = x.sp; } else E(w + "sp must be 0.5 to 1.5."); }
            } else E(w + "img must be an uploaded picture, a Giphy link, or ./bg/name.gif.");
          }
          if ((slot === "bub" || slot === "nm" || slot === "deco" || slot === "pg" || slot === "ring") && !img) {
            if (!x.css) { if (!((slot === "ring" && x.svg) || (slot === "deco" && x.media))) E(w + "needs css."); } else { const c = pkCss(x.css, slot, id); if (c.err) E(w + c.err); else { css = c.css; keep.css = x.css; } }
          }
          if ((slot === "bd" || slot === "tt") && x.css) { const c = pkCss(x.css, slot, id); if (c.err) E(w + c.err); else { css = c.css; keep.css = x.css; } }
          if (slot === "ring") {
            const art = {}; [["svg", 1], ["svg2", 2], ["svg3", 3]].forEach(function (p) {
              if (x[p[0]] == null || x[p[0]] === "") return;
              const v = pkSvg(x[p[0]], id + "l" + p[1], "ring"); if (v.err) E(w + "Ring artwork (" + p[0] + "): " + v.err); else { art[p[1]] = v.svg; keep[p[0]] = x[p[0]]; }
            });
            if (Object.keys(art).length) it.art = art;
          }
          let mediaH = "";
          if (slot === "deco" && x.media) {
            const m = x.media, cl = {};
            if (!m || typeof m !== "object" || Array.isArray(m)) E(w + "media must be an object.");
            else {
              const ref = String(m.ref || ""); cl.ref = ref;
              if (!/^(fv:x_[a-z0-9_]{3,40}|\.\/bg\/[A-Za-z0-9_-]{1,40}\.(png|jpe?g|webp|gif|mp4|webm))$/.test(ref)) E(w + "media.ref must be an uploaded file or ./bg/name.(png, jpg, webp, gif, mp4 or webm).");
              if (m.type != null && !/^(gif|image|video)$/.test(m.type)) E(w + "media.type must be image, gif or video."); cl.type = m.type === "gif" ? "gif" : m.type === "video" ? "video" : "image";
              const fit = m.fit == null ? "cover" : String(m.fit); if (!/^(cover|contain|fill)$/.test(fit)) E(w + "media.fit must be cover, contain or fill."); cl.fit = fit;
              const pos = m.pos == null ? "center" : String(m.pos); if (!/^(center|top|bottom|left|right|top left|top right|bottom left|bottom right)$/.test(pos)) E(w + "media.pos must be center, top, bottom, left, right or a corner."); cl.pos = pos;
              const nn = function (k, lo, hi, def) { const q = m[k] == null ? def : m[k]; if (typeof q !== "number" || !(q >= lo && q <= hi)) { E(w + "media." + k + " must be " + lo + " to " + hi + "."); return def; } cl[k] = q; return q; };
              nn("opacity", 0.1, 1, 1); nn("py", 0, 100, 50); nn("dim", 0, 0.6, 0); const ta = nn("tintA", 0, 0.6, 0);
              if (ta) { const tn = String(m.tint || ""); if (/^#[0-9a-fA-F]{6}$/.test(tn)) cl.tint = tn; else E(w + "media.tint must look like #aabbcc."); }
              if (m.th != null && m.th !== "") { if (/^data:image\/(jpeg|webp|png);base64,[A-Za-z0-9+\/=]{20,70000}$/.test(String(m.th))) cl.th = m.th; else E(w + "media.th must be a small picture."); }
              if (R.errors.length === e0) { keep.media = cl; it.media = cl; mediaH = nbmHtml(cl); window.__nbmN = 1; }
            }
          }
          if ((slot === "bub" || slot === "nm") && x.svg) {
            const v = pkSvg(x.svg, id, slot === "bub" ? "bub" : undefined); if (v.err) E(w + "SVG artwork: " + v.err); else { keep.svg = x.svg; it.acc = v.svg; window.__accN = 1; }
          }
          if (slot === "bd" || ((slot === "deco" || slot === "pg") && x.svg)) {
            if (!x.svg) E(w + "needs svg."); else { const v = pkSvg(x.svg, id); if (v.err) E(w + v.err); else { svg = v.svg; keep.svg = x.svg; } }
          }
          if (slot === "tt") { const t = String(x.text || "").trim(); if (t.length < 2 || t.length > 24) E(w + "text needs 2-24 characters."); else { it.text = t; keep.text = t; } }
          if (R.errors.length > e0) return;
          if (slot === "bub" || slot === "nm") it.cls = id;
          if (slot === "bd") it.emoji = svg;
          if (slot === "deco" || slot === "pg") { const th = "pk_" + id; R.themeOf[id] = th; R.nb[th] = img ? pgHtml(img, it) : mediaH + '<i class="a"></i><i class="b"></i><i class="c"></i><i class="d"></i><i class="e"></i><i class="f"></i><i class="g"></i><i class="h"></i>' + (svg ? '<i class="s">' + svg + "</i>" : ""); }
          R.css += css; R.items.push(it); R.pack.items.push(keep);
        });
        if (JSON.stringify(R.pack).length > 900000) E("The pack is too big (900 KB max).");
        return R;
      }
      const PK_EXAMPLE = {
        aura_pack: 1, id: "midnight-ink", name: "Midnight Ink", items: [
          { id: "x_ink_bub", slot: "bub", name: "Inkwell", jp: "墨", desc: "Deep blue bubble with a soft glow.", price: 150000, css: "& { background: linear-gradient(135deg, rgba(40,50,110,.35), rgba(20,20,60,.12)); border: 1px solid rgba(120,140,255,.55); box-shadow: 0 0 10px rgba(110,130,255,.25); }" },
          { id: "x_ink_nm", slot: "nm", name: "Moon Script", jp: "月", desc: "A slow shimmer across your name.", price: 220000, css: "& { background: linear-gradient(90deg, #5f86ff, #b58cff, #5f86ff); background-size: 200% 100%; -webkit-background-clip: text; background-clip: text; -webkit-text-fill-color: transparent; animation: k_shine 8s linear infinite; } @keyframes k_shine { from { background-position: 0% 0; } to { background-position: 200% 0; } }" },
          { id: "x_ink_bd", slot: "bd", name: "Crescent", desc: "A small moon beside your name.", price: 90000, svg: '<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" fill="#7aa2ff"/></svg>' },
          { id: "x_ink_tt", slot: "tt", name: "Night Owl", desc: "Shown under your name in chat.", price: 70000, text: "Night Owl" },
          { id: "x_ink_nav", slot: "deco", name: "Midnight Sweep", jp: "夜", desc: "A slow light sweeps across a dark bar.", price: 400000, css: "& { background: linear-gradient(90deg, rgba(10,14,50,.45), rgba(30,20,80,.35), rgba(10,14,50,.45)); } & .a { top: 0; bottom: 0; left: -30%; width: 30%; background: linear-gradient(90deg, transparent, rgba(150,170,255,.25), transparent); animation: k_sweep 12s linear infinite; } @keyframes k_sweep { from { transform: translateX(0); } to { transform: translateX(450%); } }" },
          { id: "x_ink_ring", slot: "ring", name: "Ink Halo", jp: "墨輪", desc: "A glowing indigo ring that slowly breathes.", price: 350000, svg: "<svg viewBox=\"0 0 100 100\"><defs><linearGradient id=\"g\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#9db8ff\"/><stop offset=\"1\" stop-color=\"#b58cff\"/></linearGradient></defs><g class=\"orbit\"><circle cx=\"50\" cy=\"50\" r=\"42\" fill=\"none\" stroke=\"url(#g)\" stroke-width=\"1.2\" stroke-dasharray=\"46 18\" stroke-linecap=\"round\"/></g><path class=\"gem\" d=\"M50 3 55 9 50 16 45 9Z\" fill=\"url(#g)\"/></svg>", svg2: "<svg viewBox=\"0 0 100 100\"><defs><linearGradient id=\"g\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#9db8ff\"/><stop offset=\"1\" stop-color=\"#b58cff\"/></linearGradient></defs><g class=\"orbit\"><circle cx=\"50\" cy=\"50\" r=\"42\" fill=\"none\" stroke=\"url(#g)\" stroke-width=\"1.2\" stroke-dasharray=\"46 18\" stroke-linecap=\"round\"/></g><path class=\"gem\" d=\"M50 3 55 9 50 16 45 9Z\" fill=\"url(#g)\"/><g class=\"wing\"><path d=\"M14 50C6 42 4 32 8 24 13 32 19 38 24 42Z\" fill=\"url(#g)\" opacity=\".85\"/><path d=\"M86 50C94 42 96 32 92 24 87 32 81 38 76 42Z\" fill=\"url(#g)\" opacity=\".85\"/></g><g class=\"orbit\"><circle cx=\"50\" cy=\"50\" r=\"46\" fill=\"none\" stroke=\"#7aa2ff\" stroke-width=\".8\" stroke-dasharray=\"20 30\" stroke-linecap=\"round\" opacity=\".8\"/></g></svg>", svg3: "<svg viewBox=\"0 0 100 100\"><defs><linearGradient id=\"g\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#9db8ff\"/><stop offset=\"1\" stop-color=\"#b58cff\"/></linearGradient></defs><g class=\"orbit\"><circle cx=\"50\" cy=\"50\" r=\"42\" fill=\"none\" stroke=\"url(#g)\" stroke-width=\"1.2\" stroke-dasharray=\"46 18\" stroke-linecap=\"round\"/></g><g class=\"wing\"><path d=\"M14 50C6 42 4 32 8 24 13 32 19 38 24 42Z\" fill=\"url(#g)\" opacity=\".85\"/><path d=\"M86 50C94 42 96 32 92 24 87 32 81 38 76 42Z\" fill=\"url(#g)\" opacity=\".85\"/></g><g class=\"orbit\"><circle cx=\"50\" cy=\"50\" r=\"46\" fill=\"none\" stroke=\"#7aa2ff\" stroke-width=\".8\" stroke-dasharray=\"20 30\" stroke-linecap=\"round\" opacity=\".8\"/></g><g class=\"crest\"><path d=\"M34 11 40 3 45 9 50 0 55 9 60 3 66 11 60 13 40 13Z\" fill=\"url(#g)\"/><circle class=\"gem\" cx=\"50\" cy=\"7\" r=\"2\" fill=\"#fff6d6\"/></g><path class=\"emblem\" d=\"M50 90 56 96 50 100 44 96Z\" fill=\"url(#g)\"/><g class=\"spark\"><circle cx=\"12\" cy=\"70\" r=\"1.4\" fill=\"#b58cff\"/><circle cx=\"88\" cy=\"70\" r=\"1.4\" fill=\"#7aa2ff\"/><circle cx=\"22\" cy=\"82\" r=\"1\" fill=\"#fff\"/></g></svg>", css: "& { box-shadow: 0 0 0 2px rgba(10,14,40,.95), 0 0 0 4px #7aa2ff, 0 0 10px 3px rgba(122,162,255,.45); outline: 1.5px solid rgba(180,150,255,.5); outline-offset: 5px; animation: k_ink_halo 3s ease-in-out infinite alternate; } &[data-af=\"2\"] { box-shadow: 0 0 0 2px rgba(10,14,40,.95), 0 0 0 4px #7aa2ff, 0 0 0 6px rgba(10,14,40,.9), 0 0 0 7px #b58cff, 0 0 16px 5px rgba(122,162,255,.5); } &[data-af=\"3\"] { box-shadow: 0 0 0 2px rgba(10,14,40,.95), 0 0 0 4px #7aa2ff, 0 0 0 6px rgba(10,14,40,.9), 0 0 0 7.5px #b58cff, 0 0 0 9px rgba(10,14,40,.9), 0 0 0 10px #7aa2ff, 0 0 26px 8px rgba(150,130,255,.6); } @keyframes k_ink_halo { from { outline-color: rgba(122,162,255,.25); outline-offset: 4px; } to { outline-color: rgba(190,140,255,.9); outline-offset: 7px; } } & .ring-art .orbit { animation: k_ink_orb 14s linear infinite; } & .ring-art .gem { animation: k_ink_gem 3.5s ease-in-out infinite alternate; } & .ring-art .crest { animation: k_ink_crest 5s ease-in-out infinite alternate; } & .ring-art .spark { animation: k_ink_gem 4s ease-in-out infinite alternate; } @keyframes k_ink_orb { from { transform: rotate(0deg); } to { transform: rotate(360deg); } } @keyframes k_ink_gem { from { opacity: .5; } to { opacity: 1; } } @keyframes k_ink_crest { from { opacity: .72; } to { opacity: 1; } }" }
        ]
      };
      const PK_PROMPT = [
        'You design cosmetic items for "Aura", a small work-tracking app used on low-end office PCs.',
        'Reply with ONE JSON object only. No explanation, no markdown fences.',
        '',
        'FORMAT',
        '{"aura_pack":1,"id":"<pack id>","name":"<pack name>","items":[ ...1 to 40 items... ]}',
        'Pack id: 3-24 characters, a-z 0-9 and dashes. Pack name: 2-32 characters.',
        '',
        'EVERY ITEM HAS',
        'id: starts with x_ then a-z 0-9 _ (3-30 characters in total), unique.',
        'slot: bub, nm, bd, tt, deco or ring.',
        'name: 2-32 characters. desc: 1-90 characters, plain words.',
        'price: whole number from 10000 to 3000000. Cheap 10000-100000, nice 150000-500000, rare 600000+.',
        'jp: optional short decorative word, 6 characters at most.',
        '',
        'SLOTS',
        'bub = chat bubble style. Needs "css". & is the bubble.',
        'nm = name style (colour or gradient text). Needs "css". & is the name text.',
        'ring = profile picture frame (the ring around the avatar). Needs "css". & is the avatar image. Build it from several concentric box-shadow rings plus a glow, and use outline and outline-offset for an outer ring. Style each level with &[data-af="1"], &[data-af="2"], &[data-af="3"] (1 simple, 3 the fanciest); plain & applies to all levels. You may animate box-shadow, outline-color or filter to make the frame alive. No ::before or ::after on frames.',
        'bd = badge icon beside the name. Needs "svg". No emoji.',
        'tt = title under the name. Needs "text" (2-24 characters).',
        'deco = animated navbar theme. Needs "css", may add "svg". & is the bar. Empty layers & .a to & .h sit inside it. & .s holds your svg, full size.',
        '',
        'CSS RULES (they are checked and rejected if broken)',
        '1. Every selector starts with &. Allowed: &, &::before, &::after. Deco also allows & .a to & .h, & .s, & .s svg (each may end in ::before or ::after).',
        '2. Colours and gradients only. Never url(), @import or images. var() only as var(--accent) or var(--text).',
        '3. Animation: only @keyframes named k_something. Keyframes may change transform, scale, rotate, translate, opacity, fill, stroke, background-position, filter, color, background-color, text-shadow, box-shadow, outline-color, outline-offset and border-color. Every animation lasts 0.3s or more. At most 24 animations per item. Be creative: shimmer, pulse, orbit, drift, sparkle, flow.',
        '4. Bubbles and names must not change size or position. width, height, position, top, left, right, bottom, inset and z-index are allowed only on deco layers and on ::before/::after.',
        '5. Keep it reasonably light: blur() up to 16px, no transition, nothing that flashes faster than twice a second.',
        '6. It must look good on BOTH light and dark backgrounds. Text must stay readable.',
        'Allowed properties: color, background*, border*, border-radius, box-shadow, text-shadow, outline, outline-offset, opacity, filter, transform, transform-origin, mix-blend-mode, mask-image (gradients), content, animation*, font-weight, font-style, letter-spacing, text-decoration, pointer-events:none, -webkit-background-clip, -webkit-text-fill-color. var() may also use --on-accent, --amb-1 and --amb-2 (they follow the user background).',
        '',
        'ENGINE 3 (USE IT: this is what makes items look premium)',
        'Limits per item: css 40000 characters, 800 rules, 80 animations. svg 40000 characters (ring art 80000), 1500 parts (ring 3000). Pack up to 900 KB.',
        'Make RICH, LAYERED art: 4-8 layers per item (back glow, main shape, detail strokes, highlights, particles), gradients with 3+ stops, fine detail lines, small sparkles. Each level of a ring (svg, svg2, svg3) should add clearly more detail and motion than the level below.',
        'Class names: any lowercase name (a-z, 0-9, dashes, max 24), up to 4 per part. Use them in css: & .ring-art .petal, & .acc .flame, & svg .wing, & .s svg .star. Two in a row work too: & .ring-art .orbit .gem. :nth-child(2n) is allowed on a class.',
        'SVG may also use: text, tspan (short words), pattern, mask, use (href=#your-id only), symbol, and filters (filter with feGaussianBlur, feColorMatrix, feOffset, feMerge, feBlend, feComposite, feFlood, feDropShadow; at most 12 filter parts).',
        'SVG can animate itself (no css needed): animate, animateTransform, animateMotion with mpath, set. attributeName may be opacity, fill, stroke, stroke-width, stroke-dashoffset, r, cx, cy, x, y, width, height, d, points, offset, stop-color, transform, stdDeviation. dur 0.3s or more, repeatCount="indefinite". Stagger begin times (0s, 0.4s, 0.8s) so parts move at different times.',
        'Good motion ideas: orbiting gems on a circle path, breathing glow, flowing gradient (animate offset), dash trails (stroke-dashoffset), twinkling sparkles (opacity), slow rotation of an outer ring, petals drifting.',
        'Still keep it kind to slow PCs: no more than about 20 moving parts per item, blur 8 or less inside filters, slow loops (2s to 12s).',
        '',
        'RING ARTWORK (slot ring only, optional): "svg" = level 1 art, "svg2" = level 2, "svg3" = level 3. Each is a transparent svg with viewBox=\\"0 0 100 100\\", max 20000 characters. The avatar fills the centre circle (radius 33): keep art OUTSIDE it, never over the face. A missing level reuses the level below. css is then optional.',
        'Mark parts you want to animate with class: orbit gem crest glow spark wing halo drift pulse emblem rays trail core. Ring css may then use & .ring-art, & .ring-art .orbit (or any class above), and &[data-af=\\"2\\"] .ring-art .gem. Rotating parts need no extra setup. Animate only transform, opacity, stroke-dashoffset or colours.',
        'bub and nm may add "svg" (24x24 art): bub stretches it behind the bubble text, nm shows it as a small accent after the name. Both can animate: css may use & .acc and & .acc .<class> with the classes above. bd and tt may add css (bd: & or & svg or & .class, tt: & only).',
        '',
        'NAVBAR MEDIA (slot deco, optional): "media": {"ref":"./bg/name.gif","type":"gif","fit":"cover","pos":"center","opacity":1,"dim":0.2,"tint":"#112233","tintA":0.2}. ref is an uploaded file (made in Admin > Shop > Packs > Add background > Navbar; pictures, GIFs and short mp4/webm videos) or ./bg/name.png|jpg|webp|gif|mp4|webm. Use "type":"video" for videos and "py" (0-100) for the vertical crop. Never use url() in css. css is optional when media is set. Shop cards show a still picture; GIFs animate only in the real navbar and the preview.',
        'VARIETY: make every item look clearly different from the examples and from the other items in the pack. Use a different palette, shape, material and motion for each one. Never copy the example styles.',
        'SVG RULES',
        'Badges and others: viewBox 0 0 24 24 (you may use a bigger viewBox like 0 0 96 96 for more detail; it is scaled down). Allowed: svg g path circle ellipse rect line polyline polygon defs linearGradient radialGradient stop clipPath text tspan pattern mask use symbol filter fe* (see ENGINE 3) animate animateTransform animateMotion mpath set. Never images, scripts, style or event attributes. Max 40000 characters.',
        '',
        'EXAMPLE (follow this shape exactly)',
        JSON.stringify(PK_EXAMPLE),
        '',
        'NOW MAKE A PACK ABOUT: '
      ].join("\n");
      let pkDocs = [], pkDraft = "", pkRep = null, pkUnsub = null;
      function pkReg(R) {
        R.items.forEach(function (it) { if (it.art) { window.__ringArt[it.id] = it.art; window.__ringArtN = 1; } if (it.acc) { window.__accArt[it.id] = it.acc; window.__accN = 1; } });
        Object.assign(PKNB, R.nb); Object.assign(THEME_OF, R.themeOf);
        let s = document.getElementById("pk-css-pv"); if (!s) { s = document.createElement("style"); s.id = "pk-css-pv"; document.head.appendChild(s); }
        s.textContent = R.css;
      }
      function pkApply(docs) {
        for (let i = ITEMS.length - 1; i >= 0; i--) if (ITEMS[i].pk) { delete BY[ITEMS[i].id]; delete THEME_OF[ITEMS[i].id]; ITEMS.splice(i, 1); }
        Object.keys(window.__ringArt).forEach(function (k) { delete window.__ringArt[k]; }); Object.keys(window.__accArt).forEach(function (k) { delete window.__accArt[k]; });
        Object.keys(PKNB).forEach(function (k) { delete PKNB[k]; });
        let css = "";
        docs.forEach(function (d) {
          if (!d.on || !d.pack) return;
          const R = pkBuild(d.pack);
          R.items.forEach(function (it) { ITEMS.push(it); BY[it.id] = it; if (it.art) { window.__ringArt[it.id] = it.art; window.__ringArtN = 1; } });
          css += R.css; Object.assign(PKNB, R.nb); Object.assign(THEME_OF, R.themeOf);
        });
        let sty = document.getElementById("pk-css"); if (!sty) { sty = document.createElement("style"); sty.id = "pk-css"; document.head.appendChild(sty); }
        if (sty.textContent !== css) sty.textContent = css;
        try { lookChanged(); } catch (e) { }
        try {
          if (window.__invDraw) window.__invDraw();
          const typing = document.activeElement && /^(pk-in|bg-.*)$/.test(document.activeElement.id || "");
          buildShopAdmin(saTab === "pack" && !typing);
        } catch (e) { }
        try { sxReg(); if (window.__invDraw) window.__invDraw(); } catch (e) { }
      }

      // v5.69: the spin-exclusive Legendary set. Built through the pack checker (same safety rules),
      // then renamed to the l_* ids the spin and the Firestore rules use. Never sold: no Buy button.
      const SX_PACK = {"aura_pack": 1, "id": "spin-exclusive", "name": "Spin Exclusive", "items": [{"id": "x_sx_halo", "slot": "ring", "name": "Golden Halo", "jp": "\u91d1\u8f2a", "desc": "Spin exclusive. A gold ring with slow orbiting lights.", "price": 10000, "svg": "<svg viewBox=\"0 0 100 100\"><defs><linearGradient id=\"g\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#fff2b8\"/><stop offset=\".5\" stop-color=\"#f5b942\"/><stop offset=\"1\" stop-color=\"#ff9d3c\"/></linearGradient></defs><circle cx=\"50\" cy=\"50\" r=\"43\" fill=\"none\" stroke=\"url(#g)\" stroke-width=\"2.4\"/><g class=\"orbit\"><circle cx=\"50\" cy=\"7\" r=\"3.2\" fill=\"#fff6d0\"/><circle cx=\"50\" cy=\"93\" r=\"2\" fill=\"#ffe29a\" opacity=\".8\"/></g></svg>", "svg2": "<svg viewBox=\"0 0 100 100\"><defs><linearGradient id=\"g\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#fff2b8\"/><stop offset=\".5\" stop-color=\"#f5b942\"/><stop offset=\"1\" stop-color=\"#ff9d3c\"/></linearGradient></defs><circle cx=\"50\" cy=\"50\" r=\"43\" fill=\"none\" stroke=\"url(#g)\" stroke-width=\"2.4\"/><g class=\"orbit\"><circle cx=\"50\" cy=\"7\" r=\"3.2\" fill=\"#fff6d0\"/><circle cx=\"50\" cy=\"93\" r=\"2\" fill=\"#ffe29a\" opacity=\".8\"/></g></svg>", "svg3": "<svg viewBox=\"0 0 100 100\"><defs><linearGradient id=\"g\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#fff2b8\"/><stop offset=\".5\" stop-color=\"#f5b942\"/><stop offset=\"1\" stop-color=\"#ff9d3c\"/></linearGradient></defs><circle cx=\"50\" cy=\"50\" r=\"43\" fill=\"none\" stroke=\"url(#g)\" stroke-width=\"2.6\"/><circle class=\"glow\" cx=\"50\" cy=\"50\" r=\"47\" fill=\"none\" stroke=\"#ffe29a\" stroke-width=\"1\" opacity=\".55\"/><g class=\"orbit\"><circle cx=\"50\" cy=\"7\" r=\"3.4\" fill=\"#fff6d0\"/><circle cx=\"7\" cy=\"50\" r=\"2.2\" fill=\"#ffe29a\"/><circle cx=\"93\" cy=\"50\" r=\"2.2\" fill=\"#ffe29a\"/><circle cx=\"50\" cy=\"93\" r=\"2\" fill=\"#ffe29a\" opacity=\".8\"/></g><path d=\"M50 0 53 5 50 10 47 5Z\" fill=\"#fff6d0\"/></svg>", "css": "& .ring-art .orbit { transform-origin: 50% 50%; transform-box: view-box; animation: k_spin 14s linear infinite; } & .ring-art .orbit2 { transform-origin: 50% 50%; transform-box: view-box; animation: k_spin 22s linear infinite reverse; } & .ring-art .glow { animation: k_breath 3.2s ease-in-out infinite; } & .ring-art .zap { animation: k_flick 2.6s steps(1) infinite; } @keyframes k_spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } } @keyframes k_breath { 0%, 100% { opacity: .25; } 50% { opacity: .8; } } @keyframes k_flick { 0%, 62%, 70%, 100% { opacity: 1; } 64%, 68% { opacity: .15; } }"}, {"id": "x_sx_storm", "slot": "ring", "name": "Storm Crown", "jp": "\u5d50", "desc": "Spin exclusive. Lightning flickers around the ring.", "price": 10000, "svg": "<svg viewBox=\"0 0 100 100\"><defs><linearGradient id=\"g\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#bcd7ff\"/><stop offset=\"1\" stop-color=\"#7b6cff\"/></linearGradient></defs><circle cx=\"50\" cy=\"50\" r=\"43\" fill=\"none\" stroke=\"url(#g)\" stroke-width=\"2.2\" stroke-dasharray=\"60 8 20 8\"/><g class=\"zap\"><path d=\"M48 1 54 1 50 7 55 7 45 15 48 8 44 8Z\" fill=\"#ffe14d\"/></g></svg>", "svg2": "<svg viewBox=\"0 0 100 100\"><defs><linearGradient id=\"g\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#bcd7ff\"/><stop offset=\"1\" stop-color=\"#7b6cff\"/></linearGradient></defs><circle cx=\"50\" cy=\"50\" r=\"43\" fill=\"none\" stroke=\"url(#g)\" stroke-width=\"2.2\" stroke-dasharray=\"60 8 20 8\"/><g class=\"zap\"><path d=\"M48 1 54 1 50 7 55 7 45 15 48 8 44 8Z\" fill=\"#ffe14d\"/></g></svg>", "svg3": "<svg viewBox=\"0 0 100 100\"><defs><linearGradient id=\"g\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#bcd7ff\"/><stop offset=\"1\" stop-color=\"#7b6cff\"/></linearGradient></defs><circle cx=\"50\" cy=\"50\" r=\"43\" fill=\"none\" stroke=\"url(#g)\" stroke-width=\"2.4\" stroke-dasharray=\"60 8 20 8\"/><g class=\"orbit\"><circle cx=\"50\" cy=\"50\" r=\"47\" fill=\"none\" stroke=\"#9db8ff\" stroke-width=\".8\" stroke-dasharray=\"10 22\" opacity=\".8\"/></g><g class=\"zap\"><path d=\"M48 1 54 1 50 7 55 7 45 15 48 8 44 8Z\" fill=\"#ffe14d\"/><path d=\"M92 46 99 50 93 52 97 58 86 53 92 51 88 47Z\" fill=\"#ffe14d\"/><path d=\"M8 46 1 50 7 52 3 58 14 53 8 51 12 47Z\" fill=\"#ffe14d\"/></g></svg>", "css": "& .ring-art .orbit { transform-origin: 50% 50%; transform-box: view-box; animation: k_spin 14s linear infinite; } & .ring-art .orbit2 { transform-origin: 50% 50%; transform-box: view-box; animation: k_spin 22s linear infinite reverse; } & .ring-art .glow { animation: k_breath 3.2s ease-in-out infinite; } & .ring-art .zap { animation: k_flick 2.6s steps(1) infinite; } @keyframes k_spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } } @keyframes k_breath { 0%, 100% { opacity: .25; } 50% { opacity: .8; } } @keyframes k_flick { 0%, 62%, 70%, 100% { opacity: 1; } 64%, 68% { opacity: .15; } }"}, {"id": "x_sx_prism", "slot": "ring", "name": "Prism Orbit", "jp": "\u8679", "desc": "Spin exclusive. Three prism shards orbit your picture.", "price": 10000, "svg": "<svg viewBox=\"0 0 100 100\"><circle cx=\"50\" cy=\"50\" r=\"43\" fill=\"none\" stroke=\"#e9e4ff\" stroke-width=\"1.6\" opacity=\".9\"/><g class=\"orbit\"><path d=\"M50 1 55 8 50 14 45 8Z\" fill=\"#7ee8fa\"/><path d=\"M93 68 97 76 89 77 88 70Z\" fill=\"#f4a6ff\"/><path d=\"M7 68 12 70 11 77 3 76Z\" fill=\"#ffe29a\"/></g></svg>", "svg2": "<svg viewBox=\"0 0 100 100\"><circle cx=\"50\" cy=\"50\" r=\"43\" fill=\"none\" stroke=\"#e9e4ff\" stroke-width=\"1.6\" opacity=\".9\"/><g class=\"orbit\"><path d=\"M50 1 55 8 50 14 45 8Z\" fill=\"#7ee8fa\"/><path d=\"M93 68 97 76 89 77 88 70Z\" fill=\"#f4a6ff\"/><path d=\"M7 68 12 70 11 77 3 76Z\" fill=\"#ffe29a\"/></g></svg>", "svg3": "<svg viewBox=\"0 0 100 100\"><circle cx=\"50\" cy=\"50\" r=\"43\" fill=\"none\" stroke=\"#e9e4ff\" stroke-width=\"1.8\" opacity=\".9\"/><circle class=\"glow\" cx=\"50\" cy=\"50\" r=\"46\" fill=\"none\" stroke=\"#c4b5fd\" stroke-width=\".8\" opacity=\".6\"/><g class=\"orbit\"><path d=\"M50 0 56 8 50 15 44 8Z\" fill=\"#7ee8fa\"/><path d=\"M94 67 98 76 89 78 88 70Z\" fill=\"#f4a6ff\"/><path d=\"M6 67 12 70 11 78 2 76Z\" fill=\"#ffe29a\"/></g><g class=\"orbit2\"><circle cx=\"50\" cy=\"96\" r=\"1.8\" fill=\"#fff\"/><circle cx=\"4\" cy=\"34\" r=\"1.4\" fill=\"#fff\"/><circle cx=\"96\" cy=\"34\" r=\"1.4\" fill=\"#fff\"/></g></svg>", "css": "& .ring-art .orbit { transform-origin: 50% 50%; transform-box: view-box; animation: k_spin 14s linear infinite; } & .ring-art .orbit2 { transform-origin: 50% 50%; transform-box: view-box; animation: k_spin 22s linear infinite reverse; } & .ring-art .glow { animation: k_breath 3.2s ease-in-out infinite; } & .ring-art .zap { animation: k_flick 2.6s steps(1) infinite; } @keyframes k_spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } } @keyframes k_breath { 0%, 100% { opacity: .25; } 50% { opacity: .8; } } @keyframes k_flick { 0%, 62%, 70%, 100% { opacity: 1; } 64%, 68% { opacity: .15; } }"}, {"id": "x_sx_ember", "slot": "nm", "name": "Ember Name", "jp": "\u708e", "desc": "Spin exclusive. A slow ember glow drifts through your name.", "price": 10000, "css": "& { background: linear-gradient(90deg, #ff9d3c, #ffe29a, #ff5f3c, #ff9d3c); background-size: 300% 100%; -webkit-background-clip: text; background-clip: text; -webkit-text-fill-color: transparent; text-shadow: none; animation: k_ember 6s ease-in-out infinite; } @keyframes k_ember { 0%, 100% { background-position: 0% 0; } 50% { background-position: 100% 0; } }"}, {"id": "x_sx_aurora", "slot": "pg", "name": "Aurora Page", "jp": "\u6975\u5149", "desc": "Spin exclusive. Soft aurora bands move slowly behind the page.", "price": 10000, "css": "& { background: linear-gradient(180deg, #0b1030, #141a46 60%, #1b1440); } & .a { inset: -20% -10% auto -10%; height: 70%; background: linear-gradient(100deg, transparent 10%, rgba(45,212,191,.28) 35%, rgba(139,92,246,.26) 55%, transparent 80%); filter: blur(18px); animation: k_drift 18s ease-in-out infinite alternate; } & .b { inset: 10% -20% auto -20%; height: 50%; background: linear-gradient(80deg, transparent 20%, rgba(255,122,217,.18) 45%, rgba(126,232,250,.2) 60%, transparent 85%); filter: blur(22px); animation: k_drift2 26s ease-in-out infinite alternate; } @keyframes k_drift { from { transform: translateX(-6%) skewY(-3deg); } to { transform: translateX(6%) skewY(3deg); } } @keyframes k_drift2 { from { transform: translateX(5%); opacity: .6; } to { transform: translateX(-5%); opacity: 1; } }"}, {"id": "x_sx_crown", "slot": "bd", "name": "Crown Badge", "desc": "Spin exclusive. A gold crown with a shine sweep.", "price": 10000, "svg": "<svg viewBox=\"0 0 24 24\" xmlns=\"http://www.w3.org/2000/svg\"><defs><linearGradient id=\"g\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#fff2b8\"/><stop offset=\"1\" stop-color=\"#f5b942\"/></linearGradient></defs><path class=\"body\" d=\"M3 18 2 7 8 11 12 4 16 11 22 7 21 18Z\" fill=\"url(#g)\" stroke=\"#b7791f\" stroke-width=\"1\"/><rect x=\"3\" y=\"18.5\" width=\"18\" height=\"2.5\" rx=\"1\" fill=\"#f5b942\"/><circle cx=\"12\" cy=\"13\" r=\"1.6\" fill=\"#ff7ad9\"/></svg>", "css": "& svg .body { animation: k_shine 3.6s ease-in-out infinite; } @keyframes k_shine { 0%, 80%, 100% { filter: brightness(1); } 88% { filter: brightness(1.5); } }"}]};
      const SX_IDS = { x_sx_halo: "l_halo", x_sx_storm: "l_storm", x_sx_prism: "l_prism", x_sx_ember: "l_ember", x_sx_aurora: "l_aurora", x_sx_crown: "l_crown" };
      let SX = null;
      function sxBuild() {
        const R = pkBuild(SX_PACK); if (R.errors.length) { console.warn("[spin exclusive]", R.errors); return null; }
        const ren = function (t) { return String(t).replace(/x_sx_[a-z]+/g, function (m) { return SX_IDS[m] || m; }); };
        const out = { items: [], css: ren(R.css), nb: {}, themeOf: {} };
        R.items.forEach(function (it0) {
          const it = JSON.parse(ren(JSON.stringify(it0))); delete it.pk; it.price = 0; it.spinOnly = true; it.rarity = "leg";
          out.items.push(it);
        });
        Object.keys(R.nb).forEach(function (k) { out.nb[ren(k)] = ren(R.nb[k]); });
        Object.keys(R.themeOf).forEach(function (k) { out.themeOf[ren(k)] = ren(R.themeOf[k]); });
        return out;
      }
      function sxReg() {
        if (!SX) SX = sxBuild(); if (!SX) return;
        SX.items.forEach(function (it) { if (!BY[it.id]) ITEMS.push(it); BY[it.id] = it; if (it.art) { window.__ringArt[it.id] = it.art; window.__ringArtN = 1; } });
        Object.assign(PKNB, SX.nb); Object.assign(THEME_OF, SX.themeOf);
        let sty = document.getElementById("sx-css"); if (!sty) { sty = document.createElement("style"); sty.id = "sx-css"; document.head.appendChild(sty); }
        if (sty.textContent !== SX.css) sty.textContent = SX.css;
      }
      window.__sxReg = sxReg;
      function pkListen() {
        if (pkUnsub || !state.user || !state.user.email || typeof db === "undefined") return;
        try {
          pkUnsub = db.collection("config").where("kind", "==", "pack").onSnapshot(function (s) {
            const docs = []; s.forEach(function (d) { const x = d.data() || {}; docs.push({ id: d.id, on: x.on !== false, pack: x.pack }); });
            pkDocs = docs;
            try { Store.set("sc3tf.packs.v1", docs.filter(function (d) { return d.on; })); } catch (e) { }
            pkApply(docs);
          }, function () { pkUnsub = function () { }; });
        } catch (e) { pkUnsub = function () { }; }
      }
      try { const c = Store.get("sc3tf.packs.v1", null); if (Array.isArray(c) && c.length) { pkDocs = c; pkApply(c); } } catch (e) { }
      try { sxReg(); } catch (e) { console.warn("[spin exclusive]", e); }
      setInterval(pkListen, 2500);
      // ---- admin: Packs tab ----
      function pkCheck(text) {
        let t = String(text || "").trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
        if (!t) return { ok: false, text: text, errors: ["Paste a pack first."] };
        if (t.length > 160000) return { ok: false, text: text, errors: ["That is too big to be a pack."] };
        let o; try { o = JSON.parse(t); } catch (e) { return { ok: false, text: text, errors: ["That is not valid JSON. Paste only the JSON."] }; }
        if (o && typeof o === "object" && !Array.isArray(o) && !o.aura_pack && o.slot) o = { aura_pack: 1, id: ("one-" + String(o.id || "").replace(/^x_/, "").replace(/_/g, "-").toLowerCase()).slice(0, 24), name: String(o.name || ""), items: [o] };
        const R = pkBuild(o); if (!R.errors.length) pkReg(R);
        return { ok: !R.errors.length, text: text, errors: R.errors, R: R };
      }
      let pkTab = "bg", bgFile = null, bgBusy = false;
      const BGDEF = { as: "pg", py: 50, name: "", desc: "", price: "", url: "", dim: 25, edge: 35, ec: "#000000", glow: "#7aa2ff", glowA: 0, tint: "#000000", tintA: 0, tf: 0, bf: 0, gr: 0, sp: 100, zoom: false, px: false, fx: 50, fy: 50, fz: 100 };
      let bgDraft = Object.assign({}, BGDEF);
      const BGPRE = {
        clean: { dim: 15, edge: 20, ec: "#000000", glowA: 0, tintA: 0, tf: 0, bf: 0, gr: 0 },
        cinema: { dim: 25, edge: 55, ec: "#000000", glowA: 0, tint: "#0a1428", tintA: 10, tf: 12, bf: 18, gr: 8 },
        dream: { dim: 15, edge: 25, ec: "#2a1040", glow: "#ffb3e6", glowA: 30, tint: "#7a5cff", tintA: 10, tf: 0, bf: 0, gr: 5 },
        neon: { dim: 30, edge: 50, ec: "#050014", glow: "#00e5ff", glowA: 35, tint: "#1a0033", tintA: 15, tf: 0, bf: 10, gr: 0 },
        cozy: { dim: 20, edge: 45, ec: "#1a0800", glow: "#ffb347", glowA: 15, tint: "#ff9a3c", tintA: 12, tf: 0, bf: 12, gr: 10 }
      };
      const BGPN = { clean: "Clean", cinema: "Cinematic", dream: "Dreamy", neon: "Neon night", cozy: "Cozy warm" };
      function bgOut(k, v) { return k === "sp" ? (v / 100).toFixed(2) + "×" : v + "%"; }
      function bgSl(k, label, min, max) { const v = bgDraft[k]; return '<label class="sl"><span>' + label + '</span><input type="range" id="bg-' + k + '" min="' + min + '" max="' + max + '" value="' + v + '"><output id="bg-' + k + '-o">' + bgOut(k, v) + "</output></label>"; }
      function bgCol(k, label) { const v = /^#[0-9a-fA-F]{6}$/.test(bgDraft[k]) ? bgDraft[k] : "#000000"; return '<label class="sl col"><span>' + label + '</span><input type="color" id="bg-' + k + '" value="' + v + '"></label>'; }
      function bgPvHtml() {
        const g = bgDraft, src = bgFile ? bgFile.url : String(g.url || "").trim();
        if (g.as === "deco") {
          const mtn = bgFile ? bgFile.mt : (/\.(mp4|webm)$/i.test(src) ? "v" : "i");
          return src ? '<div class="ncp"><div class="ncp-stage" id="ncp-stage">' + (mtn === "v" ? '<video class="ncp-m" src="' + esc(src) + '" muted loop autoplay playsinline></video>' : '<img class="ncp-m" alt="" draggable="false" src="' + esc(src) + '">') + '<div class="ncp-f" id="ncp-f" style="' + nbmTint(g.tint, g.tintA / 100, g.dim / 100).replace(/^background:/, "background:") + '"><span>Drag up or down</span></div></div></div>' : '<span class="bgx-empty">Choose a picture, GIF or video to place it in the navbar</span>';
        }
        let media;
        if (src) {
          const mt = bgFile ? bgFile.mt : (/\.(mp4|webm)$/.test(src) ? "v" : "i"), cl = "pgimg" + (g.px ? " px" : "") + (g.zoom ? " zm" : ""), ps = ' style="object-position:' + g.fx + '% ' + g.fy + '%' + (g.fz < 100 ? ";transform:scale(" + 100 / g.fz + ");transform-origin:" + g.fx + "% " + g.fy + "%" : "") + '"';
          media = mt === "v" ? '<video class="' + cl + '"' + ps + ' src="' + esc(src) + '" muted loop autoplay playsinline></video>' : '<img class="' + cl + '"' + ps + ' src="' + esc(src) + '" alt="">';
        } else media = '<span class="bgx-empty">Choose a file or paste a link to preview it here</span>';
        return media + '<div class="bgx-dim" style="opacity:' + (g.dim / 100) + '"></div><div class="pgbg-fx" style="' + esc(pgFxStyle(g)) + '"></div><div class="bgx-mock"><div class="bgx-card"><b>Daily goal</b><i></i></div><div class="bgx-card"><b>Current task</b><i></i><i></i></div></div>';
      }
      function bgPvLive() {
        const e = document.getElementById("bg-pv"); if (!e) return;
        const fx = e.querySelector(".pgbg-fx"), dm = e.querySelector(".bgx-dim"), v = e.querySelector("video");
        const nf = e.querySelector("#ncp-f"); if (nf) { nf.style.background = nbmTint(bgDraft.tint, bgDraft.tintA / 100, bgDraft.dim / 100).replace(/^background:/, ""); ncpLayout(); }
        if (fx) fx.setAttribute("style", pgFxStyle(bgDraft)); if (dm) dm.style.opacity = bgDraft.dim / 100; if (v) v.playbackRate = bgDraft.sp / 100;
        e.querySelectorAll(".pgimg").forEach(function (m) { m.classList.toggle("zm", !!bgDraft.zoom); m.classList.toggle("px", !!bgDraft.px); m.style.objectPosition = bgDraft.fx + "% " + bgDraft.fy + "%"; m.style.transform = bgDraft.fz < 100 ? "scale(" + 100 / bgDraft.fz + ")" : ""; m.style.transformOrigin = bgDraft.fx + "% " + bgDraft.fy + "%"; });
      }
      function bgPv() { const e = document.getElementById("bg-pv"); if (e) { e.innerHTML = bgPvHtml(); bgPvLive(); ncpLayout(); } }
      // v5.99 crop + trim: a 16:9 (1080p) frame over the whole source. Starts at the biggest size; drag to move, slider to shrink.
      // Pictures and videos are re-saved as one 1920 x 1080 file at Add time, so the big original is never stored.
      function bgFmt(t) { t = Math.max(0, t || 0); return Math.floor(t / 60) + ":" + String(Math.floor(t % 60)).padStart(2, "0") + "." + String(Math.floor(t * 10) % 10); }
      function bgBitrate(dur) { return Math.max(1200000, Math.min(6000000, Math.floor(24 * 8e6 * 0.88 / Math.max(1, dur)))); }
      function bgCropHtml() {
        const g = bgDraft, src = bgFile ? bgFile.url : String(g.url || "").trim();
        if (g.as === "deco" || !src) return "";
        const v = bgFile ? bgFile.mt === "v" : /\.(mp4|webm)$/i.test(src), vf = v && bgFile;
        return '<div class="bgx-crop" id="bg-crop"><h5 class="bgx-crop-h">Crop' + (vf ? " and trim" : "") + '</h5><div class="bgx-crop-box" id="bg-crop-box">' + (v ? '<video src="' + esc(src) + '#t=0.1" muted preload="metadata" playsinline></video>' : '<img src="' + esc(src) + '" alt="" draggable="false">') + '<div class="bgx-cf" id="bg-cf" hidden><span>1080p</span></div></div>' +
          '<label class="bgx-row"><span>Frame size</span><input type="range" id="bg-fz" min="25" max="100" value="' + (g.fz == null ? 100 : g.fz) + '"><b id="bg-fz-n">' + (g.fz == null ? 100 : g.fz) + '%</b></label>' +
          (vf ? '<label class="bgx-row"><span>Start</span><input type="range" id="bg-t0" min="0" max="0" step="0.1" value="0" disabled><b id="bg-t0-n">0:00.0</b></label><label class="bgx-row"><span>End</span><input type="range" id="bg-t1" min="0" max="0" step="0.1" value="0" disabled><b id="bg-t1-n">0:00.0</b></label>' : "") +
          '<p class="nh-muted" id="bg-crop-info">Drag the frame to choose the part that shows. Saved as one 1920 x 1080 file.</p></div>';
      }
      function bgCropInfo() {
        const el = document.getElementById("bg-crop-info"), box = document.getElementById("bg-crop-box"); if (!el || !box) return;
        const m = box.querySelector("img,video"), w = m && (m.naturalWidth || m.videoWidth), h = m && (m.naturalHeight || m.videoHeight); if (!w) return;
        const f = document.getElementById("bg-cf"), cw = w * (Number(f.dataset.fw) || 100) / 100, ow = Math.min(1920, Math.round(cw)), oh = Math.round(ow * 9 / 16);
        let t = "Original " + w + " x " + h + (bgFile ? " · " + (bgFile.blob.size / 1048576).toFixed(1) + " MB" : "") + ". Saved as " + ow + " x " + oh;
        if (bgFile && bgFile.mt === "v" && bgFile.dur) { const d = Math.max(0.5, bgFile.t1 - bgFile.t0); t += " · " + d.toFixed(1) + " s · about " + Math.max(0.1, bgBitrate(d) * d / 8 / 1048576).toFixed(0) + " MB"; }
        el.textContent = t + ".";
      }
      function bgCropLayout() {
        const box = document.getElementById("bg-crop-box"), f = document.getElementById("bg-cf"); if (!box || !f) return;
        const m = box.querySelector("img,video"), w = m && (m.naturalWidth || m.videoWidth), h = m && (m.naturalHeight || m.videoHeight); if (!w || !h) return;
        if (m.tagName === "VIDEO" && bgFile && !bgFile.dur && isFinite(m.duration)) {
          bgFile.dur = m.duration; bgFile.t0 = 0; bgFile.t1 = m.duration; bgFile.vw = w; bgFile.vh = h;
          ["bg-t0", "bg-t1"].forEach(function (id) { const r = document.getElementById(id); if (r) { r.max = m.duration.toFixed(1); r.disabled = false; r.value = id === "bg-t0" ? 0 : m.duration.toFixed(1); } });
          const n1 = document.getElementById("bg-t1-n"); if (n1) n1.textContent = bgFmt(m.duration);
        }
        box.style.aspectRatio = w + " / " + h; const ar = w / h, k = 16 / 9, z = (bgDraft.fz == null ? 100 : bgDraft.fz) / 100, fw = Math.min(100, k / ar * 100) * z, fh = Math.min(100, ar / k * 100) * z;
        f.hidden = false; f.style.width = fw + "%"; f.style.height = fh + "%"; f.style.left = (100 - fw) * bgDraft.fx / 100 + "%"; f.style.top = (100 - fh) * bgDraft.fy / 100 + "%"; f.dataset.fw = fw; f.dataset.fh = fh;
        bgCropInfo();
      }
      document.addEventListener("load", function (e) { if (e.target && e.target.closest && e.target.closest("#bg-crop-box")) bgCropLayout(); }, true);
      document.addEventListener("loadeddata", function (e) { if (e.target && e.target.closest && e.target.closest("#bg-crop-box")) bgCropLayout(); }, true);
      document.addEventListener("input", function (e) {
        const id = e.target && e.target.id; if (id !== "bg-fz" && id !== "bg-t0" && id !== "bg-t1") return;
        const val = Number(e.target.value);
        if (id === "bg-fz") { bgDraft.fz = val; bgDraft.fxSet = 1; document.getElementById("bg-fz-n").textContent = val + "%"; bgCropLayout(); bgPvLive(); return; }
        if (!bgFile || !bgFile.dur) return;
        if (id === "bg-t0") bgFile.t0 = Math.min(val, bgFile.t1 - 0.5); else bgFile.t1 = Math.max(val, bgFile.t0 + 0.5);
        const a = document.getElementById("bg-t0"), b = document.getElementById("bg-t1"); a.value = bgFile.t0; b.value = bgFile.t1;
        document.getElementById("bg-t0-n").textContent = bgFmt(bgFile.t0); document.getElementById("bg-t1-n").textContent = bgFmt(bgFile.t1);
        const vv = document.querySelector("#bg-crop-box video"); if (vv) { try { vv.currentTime = id === "bg-t0" ? bgFile.t0 : bgFile.t1; } catch (x) { } }
        bgCropInfo();
      });
      let bgCd = null;
      document.addEventListener("pointerdown", function (e) { const f = e.target.closest && e.target.closest("#bg-cf"); if (!f) return; const r = f.parentNode.getBoundingClientRect(); bgCd = { x: e.clientX, y: e.clientY, fx: bgDraft.fx, fy: bgDraft.fy, rw: r.width, rh: r.height, fw: Number(f.dataset.fw) || 100, fh: Number(f.dataset.fh) || 100 }; bgDraft.fxSet = 1; try { f.setPointerCapture(e.pointerId); } catch (x) { } e.preventDefault(); });
      document.addEventListener("pointermove", function (e) {
        if (!bgCd) return; const roomX = (100 - bgCd.fw) / 100 * bgCd.rw, roomY = (100 - bgCd.fh) / 100 * bgCd.rh;
        if (roomX > 1) bgDraft.fx = Math.round(Math.max(0, Math.min(100, bgCd.fx + (e.clientX - bgCd.x) / roomX * 100)));
        if (roomY > 1) bgDraft.fy = Math.round(Math.max(0, Math.min(100, bgCd.fy + (e.clientY - bgCd.y) / roomY * 100)));
        bgCropLayout(); bgPvLive();
      });
      document.addEventListener("pointerup", function () { bgCd = null; });
      function bgFormHtml() {
        const g = bgDraft, vid = bgFile ? bgFile.mt === "v" : /\.(mp4|webm)$/.test(String(g.url || "")), fv = function (k) { return esc(String(g[k] == null ? "" : g[k])); };
        return (g.edit ? '<div class="bgx-edit">Editing <b>' + esc(g.name || "this background") + '</b>. Move or resize the frame, then press Save changes. <button type="button" class="btn ghost tiny" id="bg-edit-cancel">Cancel</button></div>' : "") + '<div class="bgx"><div class="bgx-main"><div class="bgx-chips"><button type="button" class="chip' + (g.as === "deco" ? "" : " on") + '" data-bgas="pg">Page background</button><button type="button" class="chip' + (g.as === "deco" ? " on" : "") + '" data-bgas="deco">Navbar</button></div>' +
          '<section class="bgx-sec"><h5><i>1</i>Source</h5><label class="bgx-drop" for="bg-file"><b>' + (bgFile ? esc(bgFile.name) : "Choose a picture, GIF or video") + "</b><span>" + (bgFile ? esc(bgFile.info) : "PNG, JPG, WebP, GIF, MP4 or WebM, up to 30 MB") + '</span></label><input type="file" id="bg-file" hidden accept="image/png,image/jpeg,image/webp,image/gif,video/mp4,video/webm">' +
          '<input class="text-input" id="bg-url" placeholder="Or paste a link: a Giphy link, or ./bg/name.mp4" value="' + fv("url") + '"' + (bgFile ? " disabled" : "") + ">" + (bgFile ? '<button type="button" class="btn ghost tiny" id="bg-clear">Remove file</button>' : "") + "</section>" +
          '<section class="bgx-sec"><h5><i>2</i>Details</h5>' + ((bgFile || g.url) ? apHtml() : "") + '<div class="bgx-row"><input class="text-input" id="bg-name" maxlength="32" placeholder="Name" value="' + fv("name") + '"><input class="text-input" id="bg-price" type="number" min="10000" max="3000000" step="1000" placeholder="Price" value="' + fv("price") + '"></div><input class="text-input" id="bg-desc" maxlength="90" placeholder="Short description" value="' + fv("desc") + '"></section>' +
          '<section class="bgx-sec"><h5><i>3</i>Look</h5><div class="bgx-chips">' + Object.keys(BGPRE).map(function (k) { return '<button type="button" class="chip" data-bgpre="' + k + '">' + BGPN[k] + "</button>"; }).join("") + "</div>" +
          '<div class="bgx-sl">' + bgSl("dim", "Darken", 0, 60) + bgSl("edge", "Edge shadow", 0, 80) + bgCol("ec", "Edge colour") + bgSl("glowA", "Edge glow", 0, 60) + bgCol("glow", "Glow colour") + bgSl("tintA", "Colour tint", 0, 60) + bgCol("tint", "Tint colour") + bgSl("tf", "Fade at top", 0, 60) + bgSl("bf", "Fade at bottom", 0, 60) + bgSl("gr", "Film grain", 0, 40) + (vid ? bgSl("sp", "Video speed", 50, 150) : "") + "</div>" +
          '<div class="bgx-tg"><label><input type="checkbox" id="bg-zoom"' + (g.zoom ? " checked" : "") + "> Slow zoom</label><label><input type=\"checkbox\" id=\"bg-px\"" + (g.px ? " checked" : "") + "> Pixel art (keep sharp)</label></div></section>" +
          '<div class="bgx-act"><button type="button" class="btn primary" id="bg-add"' + (bgBusy ? " disabled" : "") + '>' + (g.edit ? "Save changes" : "Add to shop") + '</button><div class="bgx-prog" id="bg-prog"' + (bgBusy ? "" : " hidden") + '><i></i><span></span></div></div></div>' +
          '<aside class="bgx-side"><div class="bg-pv" id="bg-pv">' + bgPvHtml() + '</div><p class="nh-muted">' + (g.as === "deco" ? "Drag the frame up or down to choose the part that shows in the navbar." : "Live preview. Cards sit on top of the background just like in the real app.") + '</p>' + bgCropHtml() + '</aside></div>';
      }
      function bgShrink(f) {
        return new Promise(function (ok, no) {
          const u = URL.createObjectURL(f), im = new Image();
          im.onerror = function () { URL.revokeObjectURL(u); no("Could not open this picture."); };
          im.onload = function () { URL.revokeObjectURL(u); const px = !!bgDraft.px, k = Math.min(1, (px ? 960 : 1920) / im.naturalWidth), w = Math.max(1, Math.round(im.naturalWidth * k)), h = Math.max(1, Math.round(im.naturalHeight * k)), c = document.createElement("canvas"); c.width = w; c.height = h; c.getContext("2d").drawImage(im, 0, 0, w, h); c.toBlob(function (b) { if (b) ok({ blob: b, mt: "i" }); else no("Could not shrink this picture."); }, px ? "image/png" : "image/webp", .86); };
          im.src = u;
        });
      }
      function bgThumb(blob, mt) {
        return new Promise(function (ok) {
          const u = URL.createObjectURL(blob);
          const done = function (src, w, h) { try { const k = Math.min(1, 360 / w), c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k)); c.getContext("2d").drawImage(src, 0, 0, c.width, c.height); let o = c.toDataURL("image/jpeg", .72); if (o.length > 60000) o = c.toDataURL("image/jpeg", .5); ok(o.length > 69000 ? "" : o); } catch (e) { ok(""); } URL.revokeObjectURL(u); };
          setTimeout(function () { ok(""); }, 9000);
          if (mt === "v") { const v = document.createElement("video"); v.muted = true; v.preload = "auto"; v.onloadeddata = function () { try { v.currentTime = Math.min(1, (v.duration || 2) / 2); } catch (e) { } }; v.onseeked = function () { done(v, v.videoWidth, v.videoHeight); }; v.onerror = function () { URL.revokeObjectURL(u); ok(""); }; v.src = u; }
          else { const im = new Image(); im.onload = function () { done(im, im.naturalWidth, im.naturalHeight); }; im.onerror = function () { URL.revokeObjectURL(u); ok(""); }; im.src = u; }
        });
      }
      function bgLoadFile(f) {
        if (bgDraft.as === "deco") {
          if (f.type.indexOf("video/") === 0) {
            
            if (!f.__ok) { const u = URL.createObjectURL(f), v = document.createElement("video"); v.preload = "metadata"; v.onloadedmetadata = function () { URL.revokeObjectURL(u); if (v.videoWidth > 2560 || v.videoHeight > 1440 || v.duration > 30) { toast("This video is too large. Up to 2560x1440 and 30 seconds.", "warn", 4500); return; } f.__ok = 1; bgLoadFile(f); }; v.onerror = function () { URL.revokeObjectURL(u); toast("Could not open this video.", "warn", 3000); }; v.src = u; return; }
          }
                    if (f.type === "image/gif" && !f.__ok) { const u = URL.createObjectURL(f), im = new Image(); im.onload = function () { URL.revokeObjectURL(u); if (im.naturalWidth > 2400 || im.naturalWidth * im.naturalHeight > 2500000) { toast("This GIF is too large. Up to 2400 px wide and 2.5 megapixels.", "warn", 4500); return; } f.__ok = 1; bgLoadFile(f); }; im.onerror = function () { URL.revokeObjectURL(u); toast("Could not open this GIF.", "warn", 3000); }; im.src = u; return; }
        }
        if (!/^(image\/(png|jpeg|webp|gif)|video\/(mp4|webm))$/.test(f.type)) { toast("Use PNG, JPG, WebP, GIF, MP4 or WebM.", "warn", 3200); return; }
        const big = f.type.indexOf("video/") === 0 ? 262144000 : 62914560;
        if (f.size > big) { toast("That file is " + Math.round(f.size / 1048576) + " MB. The limit is " + Math.round(big / 1048576) + " MB.", "warn", 4200); return; }
        toast("Reading the file...", "info", 1500);
        const prep = f.type === "image/gif" || f.type.indexOf("video/") === 0 ? Promise.resolve({ blob: f, mt: f.type === "image/gif" ? "g" : "v" }) : bgShrink(f);
        prep.then(function (r) {
          return bgThumb(r.blob, r.mt).then(function (th) {
            if (bgFile && bgFile.url) URL.revokeObjectURL(bgFile.url);
            bgFile = { blob: r.blob, mt: r.mt, name: f.name, th: th, url: URL.createObjectURL(r.blob), info: (r.blob.size / 1048576).toFixed(r.blob.size > 1048576 ? 1 : 2) + " MB · " + (r.mt === "v" ? "video" : r.mt === "g" ? "GIF" : "picture") };
            bgDraft.url = ""; bgDraft.fx = 50; bgDraft.fy = 50; bgDraft.fz = 100; bgDraft.fxSet = 0; bgAp = null; buildShopAdmin(true); apRun(false);
          });
        }).catch(function (m) { toast(String((m && m.message) || m || "Could not read that file."), "warn", 4200); });
      }

