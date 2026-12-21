# Generic painted-layer cutter for raid bosses (Storm keeps its own cut_storm.py).
# Usage: python3 tools/bossgen/cut_boss.py inferno|void|frost [debugdir]
# Out: public/raid/<id>/*.webp and src/js/aura/raid/boss-<id>-img.js (rig with the shared rb-* names).
import cv2, numpy as np, sys, os, json
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
BOSS = sys.argv[1]; DBG = sys.argv[2] if len(sys.argv) > 2 else None
C = {
 'inferno': dict(x0=0, w=520, h=830, floor=815, var='RAID_INFERNO_GUARDIAN', old='RAID_INFERNO_GUARDIAN_SVG', accent='#ff6a1a', hi='#ffc060', aura=(26,106,255), mirror=False, kind='arm',
   arm=[(55,330),(110,292),(170,280),(205,298),(210,420),(204,520),(188,565),(118,570),(66,525),(50,420)], pad=[(118,250),(180,205),(245,212),(248,300),(195,325),(128,300)], pivot=(172,300),
   halo=None, core=(335,295), eye=(311,132), glow='fire'),
 'void': dict(x0=10, w=550, h=800, floor=800, var='RAID_VOID_KRAKEN', old='RAID_VOID_KRAKEN_SVG', accent='#c95cff', hi='#f0c8ff', aura=(255,92,201), mirror=False, kind='tent',
   arm=[(10,230),(150,215),(215,300),(200,350),(150,370),(200,520),(160,640),(40,650),(10,520)], pad=[(120,360),(200,350),(215,520),(120,520)], pivot=(215,320),
   halo=[(150,60),(470,60),(470,330),(150,330)], haloHole=((300,232),58), core=(300,352), eye=(300,232), glow='void'),
 'frost': dict(x0=90, w=440, h=790, floor=762, var='RAID_FROST_GUARDIAN', old='RAID_FROST_GUARDIAN_SVG', accent='#56e0ff', hi='#d4fbff', aura=(255,224,86), mirror=True, kind='arm',
   arm=[(318,318),(360,300),(392,316),(410,420),(432,525),(384,540),(336,486),(318,400)], pad=[(290,232),(330,198),(395,212),(402,300),(330,312)], pivot=(345,300),
   halo=None, core=(215,247), eye=(215,140), glow='ice'),
}[BOSS]
SRC = os.path.join(ROOT, 'docs/art-ref/raid/v2/%s-states.png' % BOSS)
OUT = os.path.join(ROOT, 'public/raid', BOSS); os.makedirs(OUT, exist_ok=True)
S = 1.5; H, W = C['h'], C['w']
im = cv2.imread(SRC); bgc = np.median(im[5:40, 5:200].reshape(-1, 3), 0)
calm = im[0:H, C['x0']:C['x0']+W]
g = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY); tp = cv2.cvtColor(calm[int(H*.45):int(H*.8), int(W*.3):int(W*.7)], cv2.COLOR_BGR2GRAY)
def find(x_from):
    r = cv2.matchTemplate(g[:, x_from:x_from+W+80], tp, cv2.TM_CCOEFF_NORMED); _, _, _, loc = cv2.minMaxLoc(r)
    return x_from + loc[0] - int(W*.3), loc[1] - int(H*.45)
def crop(x, y):
    pad = np.zeros_like(calm); src = im[max(0,y):max(0,y)+H, max(0,x):max(0,x)+W]; pad[:src.shape[0], :src.shape[1]] = src; return pad
ax, ay = find(C['x0'] + 480); fx, fy = find(C['x0'] + 1000)
if abs(ay) > 20: ax, ay = C['x0'] + C.get('dA', 529), 0
if abs(fy) > 20: fx, fy = C['x0'] + C.get('dF', 1116), 0
angry, enr = crop(ax, ay), crop(fx, fy)
def poly(pts):
    m = np.zeros((H, W), np.uint8); cv2.fillPoly(m, [np.array(pts, np.int32)], 1); return m
def fgmask(c, th=24):
    d = np.abs(c.astype(int) - bgc.astype(int)).max(2)
    m = (cv2.GaussianBlur(d.astype(np.uint8), (3, 3), 0) > th).astype(np.uint8)
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
    inv = (1 - m).astype(np.uint8); ff = np.zeros((H+2, W+2), np.uint8); cv2.floodFill(inv, ff, (0, 0), 2)
    return (inv != 2).astype(np.uint8)
def big(m, a):
    n, lab, st, _ = cv2.connectedComponentsWithStats(m.astype(np.uint8)); k = np.zeros_like(m)
    for i in range(1, n):
        if st[i, 4] >= a: k[lab == i] = 1
    return k
fg = fgmask(calm); fg[C['floor']:] = 0
arm = fg * poly(C['arm']); padK = poly(C['pad'])
halo = np.zeros_like(fg)
if C['halo']:
    halo = fg * poly(C['halo']); (cx, cy), rr = C['haloHole']; hole = np.zeros_like(fg); cv2.circle(hole, (cx, cy), rr, 1, -1); halo = halo * (1 - hole) * (1 - arm)
body = fg * (1 - halo) * (1 - arm * (1 - padK))
body = big(body, 3000); arm = big(arm, 300); halo = big(halo, 25)
def glow(c):
    f = c.astype(int); B, G, R = f[...,0], f[...,1], f[...,2]
    if C['glow'] == 'fire': m = (R > 170) & (R - B > 110)
    elif C['glow'] == 'void': m = (B > 130) & (R > 120) & (B - G > 70) & (R - G > 50)
    else: m = (B - R > 70) & (G - R > 50) & (B > 120)
    m = m.astype(np.float32) * cv2.dilate(fg, np.ones((9, 9), np.uint8)) * (1 - arm)
    m = cv2.GaussianBlur(m, (5, 5), 0); return (c.astype(np.float32) * m[..., None]).clip(0, 255).astype(np.uint8), (m * 255).astype(np.uint8)
def up(x):
    x = cv2.resize(x, None, fx=S, fy=S, interpolation=cv2.INTER_LANCZOS4); bl = cv2.GaussianBlur(x[..., :3], (0, 0), 1.2); x[..., :3] = cv2.addWeighted(x[..., :3], 1.6, bl, -0.6, 0); return x
def save(name, rgb, a, feather=1.2):
    a = cv2.GaussianBlur((a * 255).astype(np.uint8) if a.max() <= 1 else a, (0, 0), feather)
    ys, xs = np.where(a > 8)
    if not len(xs): return None
    x0, x1, y0, y1 = xs.min(), xs.max()+1, ys.min(), ys.max()+1
    r = up(np.dstack([rgb, a])[y0:y1, x0:x1]); cv2.imwrite(os.path.join(OUT, name + '.webp'), r, [cv2.IMWRITE_WEBP_QUALITY, 84])
    if DBG: cv2.imwrite(os.path.join(DBG, BOSS + '-' + name + '.png'), r)
    return [int(x0), int(y0), int(x1-x0), int(y1-y0)]
def aura(name, m, pad=40):
    m = np.pad(m.astype(np.uint8), pad); gg = cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (17, 17)))
    a = cv2.addWeighted(cv2.GaussianBlur(gg.astype(np.float32), (0, 0), 14), 1.0, cv2.GaussianBlur(gg.astype(np.float32), (0, 0), 4), .18, 0)
    a = (np.clip(a, 0, 1) * 255).astype(np.uint8); inner = cv2.erode(m, np.ones((5, 5), np.uint8)) > 0; a[inner] = (a[inner] * .35).astype(np.uint8)
    ys, xs = np.where(a > 6); x0, x1, y0, y1 = xs.min(), xs.max()+1, ys.min(), ys.max()+1
    rgb = np.zeros(a.shape + (3,), np.uint8); rgb[:] = C['aura']
    out = cv2.resize(np.dstack([rgb, a])[y0:y1, x0:x1], None, fx=.5, fy=.5, interpolation=cv2.INTER_AREA)
    cv2.imwrite(os.path.join(OUT, name + '.webp'), out, [cv2.IMWRITE_WEBP_QUALITY, 70]); return [int(x0-pad), int(y0-pad), int(x1-x0), int(y1-y0)]
L = {'body': save('body', calm, body), 'arm': save('arm', calm, arm, 1.0), 'halo': save('halo', calm, halo) if halo.any() else None}
ga, gaa = glow(angry); L['glowA'] = save('glowA', ga, gaa, 2.0)
gf, gfa = glow(enr); L['glowF'] = save('glowF', gf, gfa, 2.5)
L['auraB'] = aura('auraB', np.maximum(body, halo)); L['auraA'] = aura('auraA', arm)
json.dump(L, open(os.path.join(OUT, 'layout.json'), 'w'))
# ---- rig JS ----
V = '?v=609'; P = 'raid/%s/' % BOSS
def img(n, cls=''):
    b = L.get(n)
    if not b: return ''
    return '<image class="%s" href="%s%s.webp%s" x="%d" y="%d" width="%d" height="%d" preserveAspectRatio="none"/>' % (cls, P, n, V, b[0], b[1], b[2], b[3])
px, py = C['pivot']; cx, cy = C['core']; ex, ey = C['eye']; A, Hh = C['accent'], C['hi']
o = lambda x, y: 'style="transform-origin:%dpx %dpx"' % (x, y)
armG = lambda cls: '<g class="rb-armL-g %s" %s>%s</g>' % (cls, o(px, py), img('arm'))

import math
def fx():
    R = __import__('random').Random(BOSS); out = ''
    cols = {'inferno': ['#ff6a1a', '#ffc060', '#ff3d00'], 'void': ['#c95cff', '#f0c8ff', '#7a3cff'], 'frost': ['#d4fbff', '#56e0ff', '#ffffff']}[BOSS]
    for i in range(18):
        x = W * (.18 + R.random() * .64); y = H * (.3 + R.random() * .55) if BOSS != 'frost' else H * (.05 + R.random() * .3); sz = 2 + R.random() * 3.5
        shape = ('<rect x="%.0f" y="%.0f" width="%.1f" height="%.1f" transform="rotate(45 %.0f %.0f)"' % (x, y, sz, sz * (2.2 if BOSS == 'frost' else 1), x, y)) if BOSS != 'void' else ('<circle cx="%.0f" cy="%.0f" r="%.1f"' % (x, y, sz * .7))
        out += shape + ' class="rb-p%s%s" fill="%s" style="--dx:%dpx;--t:%.2fs;--d:-%.2fs"/>' % (' rb-p2' if i > 8 else '', ' rb-fall' if BOSS == 'frost' else '', cols[i % 3], int((R.random() - .5) * 80), 2.4 + R.random() * 2.2, R.random() * 4)
    return out
svg = ('<svg class="rb rb-%s rb-img%s%s" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 %d %d" width="%d" height="%d">' % (BOSS, ' rb-mirror' if C['mirror'] else '', ' rb-tent' if C['kind'] == 'tent' else '', W, H, W, H) +
  '<defs><radialGradient id="%sC"><stop offset="0" stop-color="%s" stop-opacity=".95"/><stop offset=".35" stop-color="%s" stop-opacity=".55"/><stop offset="1" stop-color="%s" stop-opacity="0"/></radialGradient>' % (BOSS, Hh, A, A) +
  '<radialGradient id="%sF"><stop offset="0" stop-color="%s" stop-opacity=".28"/><stop offset="1" stop-color="%s" stop-opacity="0"/></radialGradient>' % (BOSS, A, A) +
  '<radialGradient id="%sA"><stop offset=".45" stop-color="%s" stop-opacity=".32"/><stop offset="1" stop-color="%s" stop-opacity="0"/></radialGradient></defs>' % (BOSS, A, A) +
  '<g class="rb-root-p" %s>' % o(W//2, C['floor']) +
  '<ellipse class="rb-floor" cx="%d" cy="%d" rx="%d" ry="22" fill="url(#%sF)"/>' % (W//2, C['floor']-8, int(W*.42), BOSS) +
  '<ellipse cx="%d" cy="%d" rx="%d" ry="11" fill="#000" opacity=".55"/>' % (W//2, C['floor']-10, int(W*.32)) +
  '<ellipse class="rb-aura" cx="%d" cy="%d" rx="%d" ry="%d" fill="url(#%sA)"/>' % (W//2, H//2, int(W*.43), int(H*.44), BOSS) +
  '<g class="rb-root-h" %s>' % o(W//2, int(H*.62)) +
  '<g class="rb-halo-p" %s><g class="rb-halo-b"><g class="rb-halo" %s>%s</g></g></g>' % (o(ex, ey), o(ex, ey), img('halo')) +
  '<g class="rb-upper" %s>' % o(W//2, C['floor']) + img('auraB', 'rb-ob') +
  armG('rb-gh2') + armG('rb-gh1') +
  '<g class="rb-armL-p" %s><g class="rb-armL-i" %s>%s%s</g></g>' % (o(px, py), o(px, py), img('auraA', 'rb-ob'), img('arm')) +
  img('body') + img('glowA', 'rb-gA') + img('glowF', 'rb-gF') +
  '<ellipse class="rb-core-glow" cx="%d" cy="%d" rx="40" ry="52" fill="url(#%sC)" opacity=".6" %s/>' % (cx, cy, BOSS, o(cx, cy)) +
  '<ellipse class="rb-eye" cx="%d" cy="%d" rx="14" ry="10" fill="url(#%sC)"/>' % (ex, ey, BOSS) +
  '</g></g><g class="rb-fx">' + fx() + '</g><ellipse class="rb-shock" cx="%d" cy="%d" rx="140" ry="26" fill="none" stroke="%s" stroke-width="5" %s/></g></svg>') % (W//2, C['floor']-10, A, o(W//2, C['floor']-10))
js = ('/* %s v6.09: painted layers cut by tools/bossgen/cut_boss.py from docs/art-ref/raid/v2/%s-states.png. Shared rb-* rig. Falls back to %s. */\n' % (BOSS, BOSS, C['old']) +
  'var %s = %s;\n' % (C['var'], json.dumps(svg)) +
  '(function () { try { var t = new Image(); t.onload = function () { (window.__rbImgOkBy = window.__rbImgOkBy || {})["%s"] = true; }; t.onerror = function () { (window.__rbImgOkBy = window.__rbImgOkBy || {})["%s"] = false; }; t.src = "%sbody.webp%s"; } catch (e) { } })();\n' % (BOSS, BOSS, P, V))
open(os.path.join(ROOT, 'src/js/aura/raid/boss-%s-img.js' % BOSS), 'w').write(js)
print(BOSS, 'angry@', ax, ay, 'enraged@', fx, fy, json.dumps(L))
