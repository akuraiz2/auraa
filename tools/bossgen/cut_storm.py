# Cuts the Tempest Warden into layers from docs/art-ref/raid/v2/storm-states.png.
# Out: public/raid/storm/{body,halo,arm,glowA,glowF}.webp + prints the layout (crop coords, scale 1.5).
import cv2, numpy as np, sys, os, json
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC = os.path.join(ROOT, 'docs/art-ref/raid/v2/storm-states.png')
OUT = os.path.join(ROOT, 'public/raid/storm'); os.makedirs(OUT, exist_ok=True)
DBG = sys.argv[1] if len(sys.argv) > 1 else None
S = 1.5; Y0, Y1 = 0, 826; W = 540
im = cv2.imread(SRC)
calm, angry, enr = im[Y0:Y1, 30:30+W], im[Y0:Y1, 508:508+W], im[Y0:Y1, 1058:1058+W]
def fgmask(c, th=24):
    d = np.abs(c.astype(int) - np.array([18, 10, 7])).max(2)
    m = (cv2.GaussianBlur(d.astype(np.uint8), (3, 3), 0) > th).astype(np.uint8)
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
    n, lab, st, _ = cv2.connectedComponentsWithStats(m)
    keep = np.zeros_like(m)
    for i in range(1, n):
        if st[i, 4] > 25: keep[lab == i] = 1
    bg = keep.copy(); ff = np.zeros((bg.shape[0]+2, bg.shape[1]+2), np.uint8)
    inv = (1 - keep).astype(np.uint8)
    cv2.floodFill(inv, ff, (0, 0), 2)
    return (inv != 2).astype(np.uint8)  # filled holes
def poly(pts, shape=(Y1-Y0, W)):
    m = np.zeros(shape, np.uint8); cv2.fillPoly(m, [np.array(pts, np.int32)], 1); return m
fg = fgmask(calm)
fg[800:] = 0  # floor shadow is drawn in code
head = poly([(258,210),(282,122),(308,88),(334,122),(362,210)])
padL = poly([(110,200),(160,165),(235,150),(270,170),(270,230),(110,230)])
shR = poly([(360,215),(395,175),(440,195),(440,260),(360,260)])
halo = fg * (np.arange(Y1-Y0)[:, None] < 215) * (1-head) * (1-padL) * (1-shR)
arm = fg * poly([(40,300),(110,262),(175,236),(214,240),(224,330),(216,470),(206,560),(196,612),(140,622),(60,575),(36,470)])
padKeep = poly([(105,205),(165,160),(250,150),(272,175),(268,262),(215,300),(150,300),(100,268)])
body = fg * (1-halo) * (1 - arm * (1 - padKeep))
def big(m, minA):
    n, lab, st, _ = cv2.connectedComponentsWithStats(m.astype(np.uint8))
    k = np.zeros_like(m)
    for i in range(1, n):
        if st[i, 4] >= minA: k[lab == i] = 1
    return k
body = big(body, 3000); arm = big(arm, 300)
# fill the hole behind the arm so the cloak continues when the arm swings
hole = (arm > 0).astype(np.uint8)
calmF = cv2.inpaint(calm, cv2.dilate(hole, np.ones((5,5),np.uint8)), 9, cv2.INPAINT_TELEA)
cloakFill = hole * poly([(165,300),(212,262),(225,620),(160,640)])
# no hole fill: the gap shows the dark arena
# body = np.maximum(body, cloakFill * cv2.erode(fg | hole, np.ones((9,9),np.uint8)))
tex = np.full_like(calm, (40, 30, 26)); tex = (tex + np.random.RandomState(3).randint(-6, 7, calm.shape[:2])[..., None]).clip(0, 255).astype(np.uint8)
tex = cv2.GaussianBlur(tex, (0, 0), 2)
bodyRGB = np.where(cloakFill[..., None] > 0, tex, calm)
def glow(c):
    f = c.astype(int); B, G, R = f[...,0], f[...,1], f[...,2]
    m = ((B - R > 70) & (G - R > 50) & (B > 120)).astype(np.float32)
    m = m * cv2.dilate(fg, np.ones((7, 7), np.uint8)) * (1 - arm) * (1 - poly([(270,230),(345,230),(345,340),(270,340)])) * (1 - poly([(290,140),(325,140),(325,195),(290,195)]))
    m = cv2.GaussianBlur(m.astype(np.float32), (5, 5), 0)
    rgb = (c.astype(np.float32) * m[..., None]).clip(0, 255).astype(np.uint8)
    return rgb, (m * 255).astype(np.uint8)
def up(img):
    x = cv2.resize(img, None, fx=S, fy=S, interpolation=cv2.INTER_LANCZOS4)
    if img.ndim == 3 and img.shape[2] >= 3:
        bl = cv2.GaussianBlur(x[..., :3], (0, 0), 1.2)
        x[..., :3] = cv2.addWeighted(x[..., :3], 1.6, bl, -0.6, 0)
    return x
def save(name, rgb, a, feather=1.2):
    a = cv2.GaussianBlur((a * 255).astype(np.uint8) if a.max() <= 1 else a, (0, 0), feather)
    ys, xs = np.where(a > 8); x0, x1, y0, y1 = xs.min(), xs.max()+1, ys.min(), ys.max()+1
    rgba = np.dstack([rgb, a])[y0:y1, x0:x1]
    r = up(rgba); cv2.imwrite(os.path.join(OUT, name + '.webp'), r, [cv2.IMWRITE_WEBP_QUALITY, 84])
    if DBG: cv2.imwrite(os.path.join(DBG, name + '.png'), r)
    return {'x': int(x0), 'y': int(y0), 'w': int(x1-x0), 'h': int(y1-y0)}
lay = {}
lay['body'] = save('body', bodyRGB, body)
lay['halo'] = save('halo', calm, halo)
lay['arm'] = save('arm', calm, arm, 1.0)
ga, gaa = glow(angry); lay['glowA'] = save('glowA', ga, gaa, 2.0)
gf, gfa = glow(enr); lay['glowF'] = save('glowF', gf, gfa, 2.5)
print(json.dumps(lay))
# v6.07 outline aura: silhouette grown + blurred, cyan, saved at half size (it is a soft glow)
def aura(name, m, pad=40):
    m = np.pad(m.astype(np.uint8), pad)
    g = cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (17, 17)))
    a = cv2.GaussianBlur(g.astype(np.float32), (0, 0), 14)
    a = cv2.addWeighted(a, 1.0, cv2.GaussianBlur(g.astype(np.float32), (0, 0), 4), .18, 0)
    a = (np.clip(a, 0, 1) * 255).astype(np.uint8)
    a[np.pad(cv2.erode(m if name else m, np.ones((5, 5), np.uint8)), 0) > 0] = (a[np.pad(cv2.erode(m, np.ones((5, 5), np.uint8)), 0) > 0] * .35).astype(np.uint8)
    ys, xs = np.where(a > 6); x0, x1, y0, y1 = xs.min(), xs.max()+1, ys.min(), ys.max()+1
    rgb = np.zeros(a.shape + (3,), np.uint8); rgb[:] = (255, 232, 127)
    out = np.dstack([rgb, a])[y0:y1, x0:x1]
    out = cv2.resize(out, None, fx=.5, fy=.5, interpolation=cv2.INTER_AREA)
    cv2.imwrite(os.path.join(OUT, name + '.webp'), out, [cv2.IMWRITE_WEBP_QUALITY, 70])
    return {'x': int(x0 - pad), 'y': int(y0 - pad), 'w': int(x1 - x0), 'h': int(y1 - y0)}
print(json.dumps({'auraB': aura('auraB', np.maximum(body, halo)), 'auraA': aura('auraA', arm)}))
