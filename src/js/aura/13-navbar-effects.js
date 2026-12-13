      // ---- navbar pop-out effect (v3.55): the header avatar gets a distinct animation per level ----
      const navFx = document.createElement("div"); navFx.className = "af-fx"; navFx.hidden = true; document.body.appendChild(navFx);
      let navLv = 0;
      // crisp SVG ornaments (viewBox 100, avatar sits in the middle with radius ~31)
      const flower = function (a, i) { let p = ""; for (let k = 0; k < 5; k++) p += '<ellipse rx="1.9" ry="3.3" cy="-2.7" transform="rotate(' + (k * 72) + ')"/>'; return '<g transform="rotate(' + a + ') translate(0 -40)"><g class="fl" style="animation-delay:' + (i * 0.45) + 's"><g fill="currentColor">' + p + '</g><circle r="1.1" fill="#fff6d6"/></g></g>'; };
      const NAV = {
        1: '<svg viewBox="0 0 100 100" class="fx-s"><g class="fx-rot slow"><g class="fx-br"><circle cx="50" cy="50" r="38" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-dasharray="188 51" transform="rotate(-70 50 50)" opacity=".85"/><circle cx="50" cy="50" r="38" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-dasharray="52 187" transform="rotate(-70 50 50)" opacity=".9"/><circle cx="50" cy="50" r="38" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-dasharray="16 223" stroke-dashoffset="-196" transform="rotate(-70 50 50)" opacity=".7"/><circle cx="50" cy="12.2" r="1.7" fill="currentColor" transform="rotate(-70 50 50)"/></g></g></svg>',
        2: (function () { let f = ""; for (let i = 0; i < 8; i++) f += flower(i * 45, i); return '<svg viewBox="0 0 100 100" class="fx-s"><g transform="translate(50 50)"><circle r="40" fill="none" stroke="currentColor" stroke-width=".6" opacity=".4"/><g class="fx-rot slow2">' + f + '</g></g></svg>'; })(),
        3: (function () { let k = ""; for (let i = 0; i < 12; i++) k += '<line x1="0" y1="-43.5" x2="0" y2="-46.5" transform="rotate(' + (i * 30) + ')" stroke-width="1.1"/>'; return '<svg viewBox="0 0 100 100" class="fx-s"><g transform="translate(50 50)"><circle r="37" fill="none" stroke="currentColor" stroke-width="1.7"/><circle r="40.3" fill="none" stroke="currentColor" stroke-width=".6" opacity=".7"/><g class="fx-rot rev" stroke="currentColor" opacity=".85">' + k + '</g><g fill="currentColor"><path d="M0-45.5 2.6-42 0-38.5-2.6-42Z"/><path d="M45.5 0 42 2.6 38.5 0 42-2.6Z"/><path d="M0 45.5-2.6 42 0 38.5 2.6 42Z"/><path d="M-45.5 0-42-2.6-38.5 0-42 2.6Z"/></g><g class="fx-rot sh"><circle r="37" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-dasharray="26 207" opacity=".9"/></g><path class="fx-tw" d="M0-52 1.4-48.2 5.2-46.8 1.4-45.4 0-41.6-1.4-45.4-5.2-46.8-1.4-48.2Z" fill="#fff" transform="translate(0 4)"/></g></svg>'; })()
      };
      const knot = function (a) { return '<g transform="rotate(' + a + ') translate(0 -40)"><path d="M0 0C-4-5-8-3-6 0-8 3-4 5 0 0C4 5 8 3 6 0 8-3 4-5 0 0Z" fill="currentColor"/><circle r="1.2" fill="#fff6d6"/></g>'; };
      const starsSvg = (function () { let s = ""; for (let i = 0; i < 10; i++) { const a = (i * 36 + (i % 2 ? 10 : 0)) * Math.PI / 180, r = i % 2 ? 41 : 38, k = i % 3 === 0 ? 1.5 : 1, x = (r * Math.sin(a)).toFixed(1), y = (-r * Math.cos(a)).toFixed(1); s += '<g transform="translate(' + x + " " + y + ') scale(' + k + ')"><path class="fx-tw" style="animation-delay:' + (i * 0.33).toFixed(2) + 's" d="M0-3.2.9-.9 3.2 0 .9.9 0 3.2-.9.9-3.2 0-.9-.9Z" fill="currentColor"/></g>'; } return '<svg viewBox="0 0 100 100" class="fx-s"><g transform="translate(50 50)"><circle r="39.5" fill="none" stroke="currentColor" stroke-width=".5" stroke-dasharray="2 4" opacity=".35"/><g class="rev">' + s + '</g></g></svg>'; })();
      const NAVS = {
        d_enso: NAV[1], d_wreath: NAV[2], d_halo: NAV[3],
        d_cord: '<svg viewBox="0 0 100 100" class="fx-s"><g transform="translate(50 50)"><circle r="38" fill="none" stroke="currentColor" stroke-width="2.2" stroke-dasharray="5 2.2" opacity=".9"/><circle r="41.8" fill="none" stroke="currentColor" stroke-width=".8" stroke-dasharray="1 3" opacity=".7"/><g class="rev">' + knot(0) + knot(90) + knot(180) + knot(270) + '</g></g></svg>',
        d_star: starsSvg
      };
      // ---- v3.66: animated navbar themes (CSS transform/opacity only; owner-only; paused when hidden) ----
      const THEME_OF = { d_enso: "aurora", d_wreath: "sakura", d_halo: "gold", d_cord: "neon", d_star: "stars" };
      const PKNB = {};
      function nbmTint(t, a, d) { const c = t && a ? "linear-gradient(color-mix(in srgb," + t + " " + Math.round(a * 100) + "%,transparent),color-mix(in srgb," + t + " " + Math.round(a * 100) + "%,transparent))" : "", k = d ? "linear-gradient(rgba(0,0,0," + d + "),rgba(0,0,0," + d + "))" : ""; return "background:" + ([c, k].filter(Boolean).join(",") || "none"); }
      function nbmHtml(m) {
        const at = ' class="nbm" data-nbm="' + m.ref + '" data-gif="' + (m.type === "video" ? "v" : m.type === "gif" ? 1 : 0) + '"' + (m.th ? ' data-th="' + m.th + '"' : "") + ' style="object-fit:' + m.fit + ";object-position:" + (m.py != null ? "50% " + m.py + "%" : m.pos) + ";opacity:" + m.opacity + '"';
        return (m.type === "video" ? "<video" + at + ' muted loop autoplay playsinline preload="auto" disablepictureinpicture></video>' : '<img alt="" decoding="async"' + at + ">") + '<i class="nbm-t" style="' + nbmTint(m.tint, m.tintA, m.dim) + '"></i>';
      }
      function nbxHTML(t) {
        if (PKNB[t] !== undefined) return PKNB[t];
        let h = "";
        if (t === "aurora") h = '<i class="a1"></i><i class="a2"></i><i class="a3"></i>';
        else if (t === "sakura") for (let i = 0; i < 12; i++) h += '<i style="left:' + ((i * 83 + 11) % 100) + '%;--d:-' + ((i * 7) % 10) + 's;--t:' + (9 + (i % 4) * 2) + 's;--z:' + (7 + (i % 3) * 2) + 'px"></i>';
        else if (t === "stars") for (let i = 0; i < 26; i++) h += '<i style="left:' + ((i * 37 + 5) % 100) + '%;top:' + ((i * 53 + 9) % 92) + '%;--d:-' + ((i * 3) % 7) + 's;--t:' + (3 + (i % 5)) + 's"></i>';
        else if (t === "neon") h = '<i class="n1"></i><i class="n2"></i>';
        else if (t === "gold") h = '<i class="g1"></i><i class="g2"></i>';
        return h;
      }
