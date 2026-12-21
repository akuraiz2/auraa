import sys, math; sys.path.insert(0, __file__.rsplit('/',1)[0])
from lib import *
D='#11151e'; G2='#262c3a'; S='#3e4859'; Lt='#6f7b92'; H='#a3aec3'; C='#7fe8ff'; W='#eaffff'; K='#1c2233'; K2='#262d42'
defs='''<defs><radialGradient id="stC" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#eaffff"/><stop offset=".35" stop-color="#7fe8ff"/><stop offset="1" stop-color="#7fe8ff" stop-opacity="0"/></radialGradient>
<linearGradient id="stK" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#262d42"/><stop offset="1" stop-color="#0f121b"/></linearGradient>
<filter id="stG" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>'''
# ---- halo: broken ring of plates
halo=[]; cx,cy,ro,ri=200,78,80,68
for i in range(8):
    if i==5: continue
    a0=math.radians(i*45-90+7); a1=math.radians(i*45-90+38)
    pp=[(cx+ro*math.cos(a0),cy+ro*math.sin(a0)),(cx+ro*math.cos((a0+a1)/2)*1.03,cy+ro*math.sin((a0+a1)/2)*1.03),(cx+ro*math.cos(a1),cy+ro*math.sin(a1)),(cx+ri*math.cos(a1),cy+ri*math.sin(a1)),(cx+ri*math.cos(a0),cy+ri*math.sin(a0))]
    up=math.sin((a0+a1)/2)<0
    halo.append(P(pp, Lt if up else S)); halo.append(P(pp[2:]+[pp[0]], G2 if up else D, '', ' opacity=".55"'))
    if i in (0,2,6):
        m=(a0+a1)/2; halo.append(P([(cx+ro*math.cos(m-.08),cy+ro*math.sin(m-.08)),(cx+(ro+22)*math.cos(m),cy+(ro+22)*math.sin(m)),(cx+ro*math.cos(m+.08),cy+ro*math.sin(m+.08))], H))
for i,(a) in enumerate([-60,30,120,170,210]):
    m=math.radians(a); halo.append(bolt((cx+ri*math.cos(m),cy+ri*math.sin(m)),(cx+(ro+10)*math.cos(m+.25),cy+(ro+10)*math.sin(m+.25)),4,5,i,C,1.3,'rb-bolt',i*.37))
for i,(a,r) in enumerate([(-130,92),(-30,96),(40,90),(200,98),(150,94)]):
    m=math.radians(a); x=cx+r*math.cos(m); y=cy+r*math.sin(m); halo.append(P([(x,y-6),(x+3,y),(x,y+5),(x-3,y)], Lt, 'rb-shard', ' style="--d:%ss"'%(i*.6)))
# ---- cloak (behind everything)
hem=[(70,470),(84,452),(92,494),(108,458),(118,500),(134,462),(146,506),(160,470),(170,500),(184,476),(200,508)]
cl=[(152,124),(112,170),(94,260),(82,360)]+hem+[(400-x,y) for x,y in reversed(hem[:-1])]+[(318,360),(306,260),(288,170),(248,124)]
cloak=[P(cl,'url(#stK)'), P([(150,140),(124,260),(110,420),(132,380),(146,250)],'#141826'), P(M([(150,140),(124,260),(110,420),(132,380),(146,250)]),'#11141f'),
       P([(96,300),(88,360),(80,430),(98,380)],K2), P(M([(96,300),(88,360),(80,430),(98,380)]),'#181d2c')]
# ---- legs
def leg(m):
    t=lambda p: M(p) if m else p
    o=[facet(t([(166,300),(196,300),(194,368),(178,378),(162,346)]),S,G2),
       facet(t([(160,378),(182,364),(202,380),(182,400)]),H,S),
       facet(t([(166,394),(196,394),(194,458),(174,466),(164,428)]),Lt,G2),
       P(t([(178,398),(184,420),(178,446),(172,420)]),D),
       facet(t([(150,502),(158,470),(196,464),(206,502)]),Lt,S),
       P(t([(150,502),(206,502),(204,494),(152,494)]),D),
       L(t([(170,312),(176,330),(172,350)]),C,1.4,'rb-crack'), L(t([(184,404),(188,430),(182,452)]),C,1.4,'rb-crack')]
    return ''.join(o)
legs=leg(False)+leg(True)
# ---- torso
torso=[P([(158,140),(242,140),(248,176),(234,224),(200,234),(166,224),(152,176)],D)]
torso.append('<ellipse class="rb-core-glow" cx="200" cy="186" rx="26" ry="52" fill="url(#stC)"/>')
torso.append('<g class="rb-core" filter="url(#stG)">'+L(zig((200,146),(200,226),7,7,3),C,4)+L(zig((200,146),(200,226),7,7,3),W,1.6)+L(zig((198,170),(186,198),3,4,9),C,1.4)+L(zig((202,182),(214,212),3,4,11),C,1.4)+'</g>')
for k in range(4):
    y=148+k*19; r=[(193,y),(170,y+1),(156,y+12),(160,y+17),(172,y+9),(193,y+7)]
    torso += [P(r,S), P(r[:3]+[(170,y+5),(193,y+3)],Lt), P(M(r),G2), P(M(r[:3]+[(170,y+5),(193,y+3)]),S)]
torso += [facet([(174,136),(226,136),(216,150),(200,158),(184,150)],H,Lt), P([(200,140),(205,146),(200,152),(195,146)],C,'rb-gem')]
torso += [L([(164,160),(170,176),(166,196)],C,1.3,'rb-crack'), L([(236,160),(230,178),(236,200)],C,1.3,'rb-crack')]
# waist + tabard + chains
torso += [facet([(164,224),(236,224),(240,242),(160,242)],Lt,S), P([(200,226),(208,233),(200,241),(192,233)],H),
          facet([(158,242),(186,244),(182,300),(166,312),(154,282)],S,G2), facet(M([(158,242),(186,244),(182,300),(166,312),(154,282)]),S,G2),
          P([(186,242),(214,242),(216,332),(200,346),(184,332)],'#232736'), L([(192,262),(200,254),(208,262),(200,270),(192,262)],'#8a7e5c',1.6),
          L([(200,270),(200,312)],'#8a7e5c',1.6), L([(192,300),(200,312),(208,300)],'#8a7e5c',1.6)]
for x in (176,224):
    torso.append(''.join('<circle cx="%s" cy="%s" r="3.2" fill="none" stroke="#6b7590" stroke-width="1.6"/>' % (f(x+(1 if j%2 else -1)),f(246+j*7)) for j in range(5)))
# ---- big arm (viewer left): shoulder 150,150, elbow 126,236
armL_up=[facet([(122,170),(150,168),(142,232),(112,234)],S,G2)]
gaunt=[facet([(90,232),(158,232),(168,262),(158,318),(96,318),(84,262)],Lt,S,124),
       P([(84,248),(60,236),(86,272)],H), P([(84,276),(58,270),(88,296)],Lt),
       P([(92,262),(166,262),(164,270),(90,270)],G2), P([(94,292),(162,292),(160,299),(96,299)],G2),
       L([(100,240),(118,256),(108,276),(132,288),(126,310)],C,2.2,'rb-seam'), L([(146,244),(140,264),(154,280)],C,1.6,'rb-seam')]
fist=[facet([(88,318),(162,318),(168,350),(152,378),(100,380),(84,352)],Lt,S,124)]
for k in range(4):
    x=96+k*16; fist.append(P([(x,320),(x+14,320),(x+14,336),(x,338)],H if k<2 else Lt)); fist.append(L([(x,338),(x+14,336)],D,1.4))
fist += [P([(84,344),(100,340),(110,360),(96,372)],S), L([(118,348),(132,360),(124,372)],C,1.4,'rb-crack')]
armL=G('rb-armL-p',G('rb-armL-i',armL_up+[G('rb-foreL-p',gaunt+fist,(126,236))],(150,150)),(150,150))
# ---- slim arm (viewer right): shoulder 250,150, elbow 278,234
armR_up=[facet([(262,164),(278,164),(288,230),(268,234)],S,G2)]
fore=[facet([(266,236),(290,236),(300,300),(280,306)],Lt,S,280), P([(290,250),(306,258),(294,270)],Lt), P([(296,276),(310,286),(298,294)],S)]
claw=[facet([(278,302),(304,300),(310,322),(284,328)],Lt,S,292)]
for k,(x0,dx) in enumerate([(282,-6),(290,-2),(298,3),(306,8)]):
    claw.append(L([(x0,322),(x0+dx*.5,338),(x0+dx,352),(x0+dx*1.4,358)],G2,4.2)); claw.append(L([(x0,322),(x0+dx*.5,338),(x0+dx,352)],Lt,1.6))
armR=G('rb-armR-p',G('rb-armR-i',armR_up+[G('rb-foreR-p',fore+[G('rb-claw',claw,(292,304))],(278,234))],(250,150)),(250,150))
# ---- shoulders
pL=[facet([(94,150),(118,120),(160,124),(172,146),(156,172),(116,178)],H,Lt,140), P([(112,126),(86,100),(130,124)],H), P([(96,140),(70,132),(98,152)],Lt),
    facet([(88,168),(152,172),(142,198),(98,194)],Lt,S,124), P([(88,168),(152,172),(150,176),(90,174)],D), L([(120,134),(134,150),(126,164)],C,1.4,'rb-crack')]
pR=[facet([(236,130),(268,124),(290,144),(280,168),(244,160)],H,Lt,262), P([(266,126),(284,108),(280,132)],H), facet([(262,164),(292,160),(288,180),(266,180)],Lt,S)]
# ---- head (hood + visor)
head=[facet([(200,26),(174,60),(160,100),(158,122),(176,130),(200,134),(224,130),(242,122),(240,100),(226,60)],S,G2),
      P([(200,26),(174,60),(160,100),(166,100),(180,62)],Lt),
      P([(200,48),(184,78),(182,114),(200,124),(218,114),(216,78)],'#06080e'),
      P([(200,26),(196,10),(200,2),(204,10)],H), P([(176,58),(164,40),(182,54)],Lt), P([(224,58),(236,40),(218,54)],S),
      facet([(176,124),(224,124),(234,140),(200,148),(166,140)],Lt,S),
      '<g class="rb-eye" filter="url(#stG)"><rect x="198.2" y="64" width="3.6" height="44" rx="1.8" fill="#7fe8ff"/><rect x="199.3" y="68" width="1.4" height="36" fill="#eaffff"/></g>']
bolts=[bolt((96,140),(78,84),5,7,21,C,1.4,'rb-bolt',.2), bolt((104,250),(70,214),4,6,22,C,1.2,'rb-bolt',1.1), bolt((282,140),(306,96),4,6,23,C,1.2,'rb-bolt2',.6),
       bolt((160,200),(128,226),3,5,24,C,1.1,'rb-bolt2',1.6), bolt((244,190),(276,214),3,5,25,C,1.1,'rb-bolt2',.9), bolt((150,330),(130,380),4,6,26,C,1.2,'rb-bolt2',2.2)]
upper=G('rb-upper',[G('rb-torso',torso), armR, armL, G('rb-pads',pL+pR), G('rb-head',head,(200,130))]+bolts,(200,300))
shock='<g class="rb-shock" style="transform-origin:200px 500px"><ellipse cx="200" cy="500" rx="120" ry="18" fill="none" stroke="#7fe8ff" stroke-width="3"/><ellipse cx="200" cy="500" rx="90" ry="12" fill="none" stroke="#eaffff" stroke-width="1.5"/></g>'
body=G('rb-root-h',['<ellipse class="rb-floor" cx="200" cy="504" rx="120" ry="12" fill="#000" opacity=".45"/>',
       G('rb-halo-p',G('rb-halo-b',G('rb-halo',halo,(200,78)),(200,78)),(200,78)), G('rb-cloak',cloak,(200,124)), G('rb-legs',legs), upper, shock,
       '<g class="rb-ps">'+particles(14,90,310,420,C,5)+'</g>'],(200,500))
svg='<svg class="rb rb-storm" xmlns="http://www.w3.org/2000/svg" viewBox="0 -10 400 530" width="640" height="848">'+defs+G('rb-root-p',body,(200,500))+'</svg>'
write('Storm Titan (Tempest Warden)','RAID_STORM_TITAN',svg,sys.argv[1])
print(len(svg))
