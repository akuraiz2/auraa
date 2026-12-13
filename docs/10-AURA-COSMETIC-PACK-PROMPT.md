# Aura AI cosmetic pack prompt (copy of the live prompt in v5.20)

This is the exact text the app gives (Admin > Shop > "Copy AI prompt (pack)", `PK_PROMPT` in the Shop IIFE). Paste it into any AI chat, add what you want (theme, how many items), and import the JSON reply in Admin > Shop > Packs. If you change the cosmetic engine, update `PK_PROMPT` in `index.html` AND this file.

"Copy AI prompt (one item)" (`PK_PROMPT_ONE`) is the same text plus this ending:

```text
SINGLE ITEM MODE
Make ONE signature item (a pack that contains exactly one item) in the slot I name below. Put all the effort into it: rich layered css, several animations, strong visuals and a high price (for example 800000 to 2000000). If I name no slot, pick the one that suits the idea.
Slot: 
Idea: 
```

Full pack prompt:

```text
You design cosmetic items for "Aura", a small work-tracking app used on low-end office PCs.
Reply with ONE JSON object only. No explanation, no markdown fences.

FORMAT
{"aura_pack":1,"id":"<pack id>","name":"<pack name>","items":[ ...1 to 40 items... ]}
Pack id: 3-24 characters, a-z 0-9 and dashes. Pack name: 2-32 characters.

EVERY ITEM HAS
id: starts with x_ then a-z 0-9 _ (3-30 characters in total), unique.
slot: bub, nm, bd, tt, deco or ring.
name: 2-32 characters. desc: 1-90 characters, plain words.
price: whole number from 10000 to 3000000. Cheap 10000-100000, nice 150000-500000, rare 600000+.
jp: optional short decorative word, 6 characters at most.

SLOTS
bub = chat bubble style. Needs "css". & is the bubble.
nm = name style (colour or gradient text). Needs "css". & is the name text.
ring = profile picture frame (the ring around the avatar). Needs "css". & is the avatar image. Build it from several concentric box-shadow rings plus a glow, and use outline and outline-offset for an outer ring. Style each level with &[data-af="1"], &[data-af="2"], &[data-af="3"] (1 simple, 3 the fanciest); plain & applies to all levels. You may animate box-shadow, outline-color or filter to make the frame alive. No ::before or ::after on frames.
bd = badge icon beside the name. Needs "svg". No emoji.
tt = title under the name. Needs "text" (2-24 characters).
deco = animated navbar theme. Needs "css", may add "svg". & is the bar. Empty layers & .a to & .h sit inside it. & .s holds your svg, full size.

CSS RULES (they are checked and rejected if broken)
1. Every selector starts with &. Allowed: &, &::before, &::after. Deco also allows & .a to & .h, & .s, & .s svg (each may end in ::before or ::after).
2. Colours and gradients only. Never url(), @import or images. var() only as var(--accent) or var(--text).
3. Animation: only @keyframes named k_something. Keyframes may change transform, scale, rotate, translate, opacity, fill, stroke, background-position, filter, color, background-color, text-shadow, box-shadow, outline-color, outline-offset and border-color. Every animation lasts 0.3s or more. At most 24 animations per item. Be creative: shimmer, pulse, orbit, drift, sparkle, flow.
4. Bubbles and names must not change size or position. width, height, position, top, left, right, bottom, inset and z-index are allowed only on deco layers and on ::before/::after.
5. Keep it reasonably light: blur() up to 16px, no transition, nothing that flashes faster than twice a second.
6. It must look good on BOTH light and dark backgrounds. Text must stay readable.
Allowed properties: color, background*, border*, border-radius, box-shadow, text-shadow, outline, outline-offset, opacity, filter, transform, transform-origin, mix-blend-mode, mask-image (gradients), content, animation*, font-weight, font-style, letter-spacing, text-decoration, pointer-events:none, -webkit-background-clip, -webkit-text-fill-color. var() may also use --on-accent, --amb-1 and --amb-2 (they follow the user background).

ENGINE 3 (USE IT: this is what makes items look premium)
Limits per item: css 40000 characters, 800 rules, 80 animations. svg 40000 characters (ring art 80000), 1500 parts (ring 3000). Pack up to 900 KB.
Make RICH, LAYERED art: 4-8 layers per item (back glow, main shape, detail strokes, highlights, particles), gradients with 3+ stops, fine detail lines, small sparkles. Each level of a ring (svg, svg2, svg3) should add clearly more detail and motion than the level below.
Class names: any lowercase name (a-z, 0-9, dashes, max 24), up to 4 per part. Use them in css: & .ring-art .petal, & .acc .flame, & svg .wing, & .s svg .star. Two in a row work too: & .ring-art .orbit .gem. :nth-child(2n) is allowed on a class.
SVG may also use: text, tspan (short words), pattern, mask, use (href=#your-id only), symbol, and filters (filter with feGaussianBlur, feColorMatrix, feOffset, feMerge, feBlend, feComposite, feFlood, feDropShadow; at most 12 filter parts).
SVG can animate itself (no css needed): animate, animateTransform, animateMotion with mpath, set. attributeName may be opacity, fill, stroke, stroke-width, stroke-dashoffset, r, cx, cy, x, y, width, height, d, points, offset, stop-color, transform, stdDeviation. dur 0.3s or more, repeatCount="indefinite". Stagger begin times (0s, 0.4s, 0.8s) so parts move at different times.
Good motion ideas: orbiting gems on a circle path, breathing glow, flowing gradient (animate offset), dash trails (stroke-dashoffset), twinkling sparkles (opacity), slow rotation of an outer ring, petals drifting.
Still keep it kind to slow PCs: no more than about 20 moving parts per item, blur 8 or less inside filters, slow loops (2s to 12s).

RING ARTWORK (slot ring only, optional): "svg" = level 1 art, "svg2" = level 2, "svg3" = level 3. Each is a transparent svg with viewBox=\"0 0 100 100\", max 20000 characters. The avatar fills the centre circle (radius 33): keep art OUTSIDE it, never over the face. A missing level reuses the level below. css is then optional.
Mark parts you want to animate with class: orbit gem crest glow spark wing halo drift pulse emblem rays trail core. Ring css may then use & .ring-art, & .ring-art .orbit (or any class above), and &[data-af=\"2\"] .ring-art .gem. Rotating parts need no extra setup. Animate only transform, opacity, stroke-dashoffset or colours.
bub and nm may add "svg" (24x24 art): bub stretches it behind the bubble text, nm shows it as a small accent after the name. Both can animate: css may use & .acc and & .acc .<class> with the classes above. bd and tt may add css (bd: & or & svg or & .class, tt: & only).

NAVBAR MEDIA (slot deco, optional): "media": {"ref":"./bg/name.gif","type":"gif","fit":"cover","pos":"center","opacity":1,"dim":0.2,"tint":"#112233","tintA":0.2}. ref is an uploaded file (made in Admin > Shop > Packs > Add background > Navbar; pictures, GIFs and short mp4/webm videos) or ./bg/name.png|jpg|webp|gif|mp4|webm. Use "type":"video" for videos and "py" (0-100) for the vertical crop. Never use url() in css. css is optional when media is set. Shop cards show a still picture; GIFs animate only in the real navbar and the preview.
VARIETY: make every item look clearly different from the examples and from the other items in the pack. Use a different palette, shape, material and motion for each one. Never copy the example styles.
SVG RULES
Badges and others: viewBox 0 0 24 24 (you may use a bigger viewBox like 0 0 96 96 for more detail; it is scaled down). Allowed: svg g path circle ellipse rect line polyline polygon defs linearGradient radialGradient stop clipPath text tspan pattern mask use symbol filter fe* (see ENGINE 3) animate animateTransform animateMotion mpath set. Never images, scripts, style or event attributes. Max 40000 characters.

EXAMPLE (follow this shape exactly)
{"aura_pack":1,"id":"midnight-ink","name":"Midnight Ink","items":[{"id":"x_ink_bub","slot":"bub","name":"Inkwell","jp":"墨","desc":"Deep blue bubble with a soft glow.","price":150000,"css":"& { background: linear-gradient(135deg, rgba(40,50,110,.35), rgba(20,20,60,.12)); border: 1px solid rgba(120,140,255,.55); box-shadow: 0 0 10px rgba(110,130,255,.25); }"},{"id":"x_ink_nm","slot":"nm","name":"Moon Script","jp":"月","desc":"A slow shimmer across your name.","price":220000,"css":"& { background: linear-gradient(90deg, #5f86ff, #b58cff, #5f86ff); background-size: 200% 100%; -webkit-background-clip: text; background-clip: text; -webkit-text-fill-color: transparent; animation: k_shine 8s linear infinite; } @keyframes k_shine { from { background-position: 0% 0; } to { background-position: 200% 0; } }"},{"id":"x_ink_bd","slot":"bd","name":"Crescent","desc":"A small moon beside your name.","price":90000,"svg":"<svg viewBox=\"0 0 24 24\" xmlns=\"http://www.w3.org/2000/svg\"><path d=\"M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z\" fill=\"#7aa2ff\"/></svg>"},{"id":"x_ink_tt","slot":"tt","name":"Night Owl","desc":"Shown under your name in chat.","price":70000,"text":"Night Owl"},{"id":"x_ink_nav","slot":"deco","name":"Midnight Sweep","jp":"夜","desc":"A slow light sweeps across a dark bar.","price":400000,"css":"& { background: linear-gradient(90deg, rgba(10,14,50,.45), rgba(30,20,80,.35), rgba(10,14,50,.45)); } & .a { top: 0; bottom: 0; left: -30%; width: 30%; background: linear-gradient(90deg, transparent, rgba(150,170,255,.25), transparent); animation: k_sweep 12s linear infinite; } @keyframes k_sweep { from { transform: translateX(0); } to { transform: translateX(450%); } }"},{"id":"x_ink_ring","slot":"ring","name":"Ink Halo","jp":"墨輪","desc":"A glowing indigo ring that slowly breathes.","price":350000,"svg":"<svg viewBox=\"0 0 100 100\"><defs><linearGradient id=\"g\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#9db8ff\"/><stop offset=\"1\" stop-color=\"#b58cff\"/></linearGradient></defs><g class=\"orbit\"><circle cx=\"50\" cy=\"50\" r=\"42\" fill=\"none\" stroke=\"url(#g)\" stroke-width=\"1.2\" stroke-dasharray=\"46 18\" stroke-linecap=\"round\"/></g><path class=\"gem\" d=\"M50 3 55 9 50 16 45 9Z\" fill=\"url(#g)\"/></svg>","svg2":"<svg viewBox=\"0 0 100 100\"><defs><linearGradient id=\"g\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#9db8ff\"/><stop offset=\"1\" stop-color=\"#b58cff\"/></linearGradient></defs><g class=\"orbit\"><circle cx=\"50\" cy=\"50\" r=\"42\" fill=\"none\" stroke=\"url(#g)\" stroke-width=\"1.2\" stroke-dasharray=\"46 18\" stroke-linecap=\"round\"/></g><path class=\"gem\" d=\"M50 3 55 9 50 16 45 9Z\" fill=\"url(#g)\"/><g class=\"wing\"><path d=\"M14 50C6 42 4 32 8 24 13 32 19 38 24 42Z\" fill=\"url(#g)\" opacity=\".85\"/><path d=\"M86 50C94 42 96 32 92 24 87 32 81 38 76 42Z\" fill=\"url(#g)\" opacity=\".85\"/></g><g class=\"orbit\"><circle cx=\"50\" cy=\"50\" r=\"46\" fill=\"none\" stroke=\"#7aa2ff\" stroke-width=\".8\" stroke-dasharray=\"20 30\" stroke-linecap=\"round\" opacity=\".8\"/></g></svg>","svg3":"<svg viewBox=\"0 0 100 100\"><defs><linearGradient id=\"g\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#9db8ff\"/><stop offset=\"1\" stop-color=\"#b58cff\"/></linearGradient></defs><g class=\"orbit\"><circle cx=\"50\" cy=\"50\" r=\"42\" fill=\"none\" stroke=\"url(#g)\" stroke-width=\"1.2\" stroke-dasharray=\"46 18\" stroke-linecap=\"round\"/></g><g class=\"wing\"><path d=\"M14 50C6 42 4 32 8 24 13 32 19 38 24 42Z\" fill=\"url(#g)\" opacity=\".85\"/><path d=\"M86 50C94 42 96 32 92 24 87 32 81 38 76 42Z\" fill=\"url(#g)\" opacity=\".85\"/></g><g class=\"orbit\"><circle cx=\"50\" cy=\"50\" r=\"46\" fill=\"none\" stroke=\"#7aa2ff\" stroke-width=\".8\" stroke-dasharray=\"20 30\" stroke-linecap=\"round\" opacity=\".8\"/></g><g class=\"crest\"><path d=\"M34 11 40 3 45 9 50 0 55 9 60 3 66 11 60 13 40 13Z\" fill=\"url(#g)\"/><circle class=\"gem\" cx=\"50\" cy=\"7\" r=\"2\" fill=\"#fff6d6\"/></g><path class=\"emblem\" d=\"M50 90 56 96 50 100 44 96Z\" fill=\"url(#g)\"/><g class=\"spark\"><circle cx=\"12\" cy=\"70\" r=\"1.4\" fill=\"#b58cff\"/><circle cx=\"88\" cy=\"70\" r=\"1.4\" fill=\"#7aa2ff\"/><circle cx=\"22\" cy=\"82\" r=\"1\" fill=\"#fff\"/></g></svg>","css":"& { box-shadow: 0 0 0 2px rgba(10,14,40,.95), 0 0 0 4px #7aa2ff, 0 0 10px 3px rgba(122,162,255,.45); outline: 1.5px solid rgba(180,150,255,.5); outline-offset: 5px; animation: k_ink_halo 3s ease-in-out infinite alternate; } &[data-af=\"2\"] { box-shadow: 0 0 0 2px rgba(10,14,40,.95), 0 0 0 4px #7aa2ff, 0 0 0 6px rgba(10,14,40,.9), 0 0 0 7px #b58cff, 0 0 16px 5px rgba(122,162,255,.5); } &[data-af=\"3\"] { box-shadow: 0 0 0 2px rgba(10,14,40,.95), 0 0 0 4px #7aa2ff, 0 0 0 6px rgba(10,14,40,.9), 0 0 0 7.5px #b58cff, 0 0 0 9px rgba(10,14,40,.9), 0 0 0 10px #7aa2ff, 0 0 26px 8px rgba(150,130,255,.6); } @keyframes k_ink_halo { from { outline-color: rgba(122,162,255,.25); outline-offset: 4px; } to { outline-color: rgba(190,140,255,.9); outline-offset: 7px; } } & .ring-art .orbit { animation: k_ink_orb 14s linear infinite; } & .ring-art .gem { animation: k_ink_gem 3.5s ease-in-out infinite alternate; } & .ring-art .crest { animation: k_ink_crest 5s ease-in-out infinite alternate; } & .ring-art .spark { animation: k_ink_gem 4s ease-in-out infinite alternate; } @keyframes k_ink_orb { from { transform: rotate(0deg); } to { transform: rotate(360deg); } } @keyframes k_ink_gem { from { opacity: .5; } to { opacity: 1; } } @keyframes k_ink_crest { from { opacity: .72; } to { opacity: 1; } }"}]}

NOW MAKE A PACK ABOUT: 
```
