"""Original cartridge-era characters. Units in mm. Front is -Y, character left is +X."""
from dataclasses import dataclass
from valley_costume import tailoring, limbs, FITTED
from math import sin,cos,pi
from valley_mesh import V,Mesh,tr,export,BOOT,STEEL,GOLD,CREAM

@dataclass(frozen=True)
class Folk:
    id:str
    skin:str
    hair:str
    iris:str
    coat:str
    under:str
    hem:str
    w:int
    jaw:int
    height:float
    arch:int
    smile:int

# Each row defines the pigment palette and cut of one costume.
ROSTER=[
    Folk("player","fbc48e","192245","487ccc","ce8744","146074","5ab6aa",156,171,1,1,1),
    Folk("innkeeper","eea36e","562918","543022","8c2526","ffbc56","fbd284",238,198,1.035,1,1),
    Folk("miller","ffd198","eabb5c","389453","3664a2","fff0c7","db3728",115,158,.99,0,2),
    Folk("fisher","b9694a","24172e","775339","1c7792","13365e","eca74b",178,177,1.01,1,1),
    Folk("merchant","d58957","33182b","6d442d","93284f","df4c42","ebaf38",123,161,1.01,1,2),
    Folk("baker","ffca94","8a2b17","785337","325785","ffebbf","d9935f",129,177,.982,1,2),
    Folk("smith","bb6b43","d85d2b","824a29","733925","602b23","cc632b",139,163,1.045,1,1),
    Folk("librarian","edbf96","f6e5b3","55665b","215838","254f33","e9c568",136,158,.99,-1,0),
    Folk("herbalist","af5d42","2d1437","7a4026","cca6de","814c96","bbdda0",117,156,.99,0,2),
    Folk("mayor","f4bb90","fff3d4","56675b","55207b","442070","e9bb56",226,201,.92,-2,0),
    Folk("tinker","fcbf7b","aa4a1c","2b9993","217359","e8c37e","e9b957",145,174,.90,1,2),
    Folk("captain","ce8358","b4b5bb","546263","9b2229","941f1e","cb332a",194,180,1.04,3,-1),
    Folk("lord_vane","ffd8b6","17132d","484571","172043","14162e","c4363f",143,154,1.10,4,-2),
    Folk("orchard_keeper","ea945f","bd411e","61a06b","74a030","709132","bad360",121,168,.97,1,2),
]
CAST={d.id:d for d in ROSTER}
HANDS=((-1,"r"),(1,"l"))
COPPER="c57032"
IVORY="ffefc6"


def leaf(m,o,r,a,ink):
    f=tr(o,(0,a,0))
    m.tube([(0,0,0,2,3),(0,-r*.14,r*.45,r*.09,r*.24),
            (0,0,r,.5,1)],ink,"cloth",4,T=f)


def loop(m,pos,r,thick,ink,T=V):
    x,y,z=pos
    m.tube([(x+sin(i*pi/5)*r,y,z+cos(i*pi/5)*r,thick) for i in range(11)],ink,"iron",4,T=T)


def braid(m,path,ink):
    for j,(x,y,z,r) in enumerate(path):
        m.tube([(x-14*(-1)**j,y,z+r,r*.55),(x+12*(-1)**j,y,z,r),
                (x,y,z-r,r*.59)],ink,"hair",5)


@dataclass(frozen=True)
class Portrait:
    chin:int            # height of the bottom of the jaw
    point:float         # chin half-width relative to temples
    jaw:float           # angle of the jaw
    cheek:float         # span at the cheekbones
    depth:int           # projection of the chin
    nose:int            # nose width
    bridge:int          # nose length
    eye:int             # height at eye line
    gap:int             # from centre to tear duct
    width:int           # eye width
    open:int            # lid opening
    tilt:int            # height difference from inner to outer corner


# The forehead meets the same hat line, but the profile, cheeks, eyes and
# lower face are shaped for each character. Distances are millimetres.
PORTRAITS={
    "player":         Portrait(1102,.31,.59,.91,124,16,40,1268,25,76,35, 4),
    "innkeeper":      Portrait(1100,.58,.84,.98,124,34,51,1269,29,82,25,-2),
    "miller":         Portrait(1114,.24,.55,.89,124,12,44,1261,26,70,35, 4),
    "fisher":         Portrait(1098,.38,.67,.93,129,23,44,1263,29,78,25, 4),
    "merchant":       Portrait(1095,.24,.52,.88,128,15,49,1268,29,82,27,11),
    "baker":          Portrait(1108,.32,.62,.94,128,14,36,1265,29,70,33, 3),
    "smith":          Portrait(1100,.32,.59,.92,131,16,48,1274,25,83,29,10),
    "librarian":      Portrait(1087,.20,.45,.83,131,23,61,1272,33,64,22,-4),
    "herbalist":      Portrait(1103,.28,.54,.89,124,14,44,1261,24,77,34, 3),
    "mayor":          Portrait(1114,.56,.82,.99,135,33,47,1263,34,77,23,-7),
    "tinker":         Portrait(1122,.33,.60,.95,116,13,35,1260,21,87,35, 5),
    "captain":        Portrait(1089,.52,.82,.96,142,25,52,1281,28,80,21,12),
    "lord_vane":      Portrait(1080,.23,.47,.84,138,16,54,1278,25,78,21,17),
    "orchard_keeper": Portrait(1108,.29,.58,.91,121,14,38,1262,29,75,33, 6),
}


def ear(m,d,s):
    # Rounded pinna. The inner bowl faces slightly forward. Each contour
    # runs from the top of the helix, around the lobe and back to the root.
    rim=[(-10,42),(8,45),(23,36),(29,21),(27,4),(19,-13),
         (12,-32),(2,-40),(-10,-39),(-19,-27),(-23,-8),(-26,15),(-22,32)]
    depth={"baker":-39,"herbalist":-44,"fisher":-46,"lord_vane":-29,
           "miller":-38,"tinker":-44,"merchant":-38}.get(d.id,-23)
    width=d.jaw-2
    size=1.1 if d.id in ("innkeeper","mayor","librarian") else 1
    def pt(u,z,r):
        return (s*(width+.53*u+.85*r),depth+.85*u-.53*r,1253+size*z)
    rows=[]
    for radius,r in ((.73,-24),(1,5),(.93,17),(.69,23),(.52,15),(.33,13)):
        rows.append([pt(u*radius,z*radius,r) for u,z in rim])
    if s>0:rows=[row[::-1] for row in rows]
    dark=d.id in ("fisher","smith","merchant","herbalist","orchard_keeper")
    shade="924932" if dark else "cc815c"
    m.rings(rows,lambda i,j:shade if j>=3 else d.skin)
    m.tube([pt(-12,-9,18)+(5,),pt(-7,4,17)+(5,),pt(4,13,17)+(4,)],d.skin,n=5)
    if d.id in ("merchant","herbalist","smith"):
        loop(m,(s*(width+10),depth-7,1204),17,4,GOLD)
        if d.id=="merchant":
            m.gem((s*(width+11),depth-7,1164),(19,17,28),"3bd6d6","iron",5)


def face(d,body):
    m=Mesh("head",(0,0,1105),body)
    w=d.jaw
    k=d.id
    p=PORTRAITS[k]
    ring=[(0,-1),(.53,-.94),(.86,-.64),(1,-.12),(.89,.58),(.51,.93),
          (0,1),(-.51,.93),(-.89,.58),(-1,-.12),(-.86,-.64),(-.53,-.94)]
    spans=[(p.chin,p.point,p.depth-32,-32),(p.chin+31,p.jaw,122,-25),
           (1199,p.cheek,151,-11),(1262,1,164,0),(1330,1,166,3),
           (1397,.93,154,11),(1464,.64,111,16),(1491,.19,51,12)]
    rows=[[(w*x*fw,y*r+dy,z) for x,y in ring] for z,fw,r,dy in spans]
    ids=[[m.vertex(v) for v in row] for row in rows]
    for j,(lo,hi) in enumerate(zip(ids,ids[1:])):
        for i in range(12):
            ii=(i+1)%12
            vertices=[lo[i],lo[ii],hi[ii],hi[i]]
            points=[m.verts[q] for q in vertices]
            if i in (0,1,2,9,10,11):
                m.polygon(vertices,"ffffff","face",[(.5+.49*x/w,(z-1100)/391) for x,y,z in points])
            else:
                m.polygon(vertices,d.skin)
    m.polygon(ids[0][::-1],d.skin)
    m.polygon(ids[-1],d.hair)
    for s,_ in HANDS:
        ear(m,d,s)
        # A tapered strip follows the same two planes as the eyes. At this
        # scale a single painted texel can break an arch into isolated dots.
        def temple(x):
            return -171+min(x,w*.53)*9.84/(w*.53)+max(0,x-w*.53)*49.2/(w*.33)
        if k in FITTED:
            ink,inner,peak,weight={
                "miller":("99612e",1316,1332,6),
                "baker":("713328",1318,1334,6),
                "smith":("a64123",1308,1330,8),
                "herbalist":("3d1b29",1318,1333,6),
                "merchant":("471e27",1313,1333,7),
                "orchard_keeper":("9a3724",1319,1335,7)
            }[k]
            arch=[(25,inner,3),(47,(inner+peak)*.5+3,weight),
                  (70,peak,weight),(w*.53,peak-2,weight*.8),(109,peak-13,1)]
            brow=[[(s*x,temple(x)+1,z+v*r) for v in (-1,1)] for x,z,r in arch]
            for (a,b),(c,e) in zip(brow,brow[1:]):
                m.patch([a,c,e,b] if s>0 else [b,e,c,a],ink)
        # Fan the corner of the upper lid toward the temple. The eye patch
        # follows both facets at the temple so it can close without sinking.
        cols=[(0,-.13,.19),(.17,-.70,.78),(.39,-.95,1),(.62,-.84,.95),(.81,-.52,.72),(1,.03,.38)]
        if k in ("baker","miller","tinker","player","herbalist","orchard_keeper"):
            cols=[(0,-.35,.35),(.13,-.8,.84),(.37,-.99,1),(.65,-.91,.99),(.86,-.58,.78),(1,.01,.43)]
        def eyept(u,t):
            x=p.gap+u*p.width
            z=p.eye+t*p.open+(u-.5)*p.tilt
            y=temple(x)
            return m.vertex((s*x,y,z))
        stripe=[(eyept(x,a),eyept(x,b)) for x,a,b in cols]
        for i in range(len(cols)-1):
            a,b=stripe[i]
            c,e=stripe[i+1]
            idx=(a,c,e,b)
            u0,u1=i/5,(i+1)/5
            coords=[(u0,0),(u1,0),(u1,1),(u0,1)]
            m.polygon(idx if s==1 else idx[::-1],"ffffff","eye",coords if s==1 else coords[::-1])
    width=p.nose
    tip=p.eye-p.bridge
    nose=(0,-172-width*1.16,tip)
    m.patch([(-width,-160,tip-8),nose,(0,-166,1275)],d.skin)
    m.patch([(0,-166,1275),nose,(width,-160,tip-8)],d.skin)
    m.patch([(-width,-160,tip-8),(width,-160,tip-8),nose],"aa5733" if k in ("smith","fisher","herbalist") else "cb845e")
    hairline=len(m.verts)
    hair(m,d)
    # Keep fringe roots beneath the cap's inner band, even on the tilted hats.
    if k in ("miller","tinker","baker"):
        for p in m.verts[hairline:]:
            if k=="baker":edge=1381-.055*p.x
            elif k=="miller":edge=1350+.075*p.x+.12*p.y
            else:edge=1383
            t=max(0,min(1,(p.z-edge+33)/34))
            radius=(p.x*p.x+p.y*p.y)**.5
            limit=156 if k=="miller" else 167
            if radius>limit:
                scale=1-t*(1-limit/radius)
                p.x*=scale
                p.y*=scale
    headwear(m,d)
    return m


def hair(m,d):
    k,w,h=d.id,d.jaw,d.hair
    if k not in ("mayor","innkeeper","librarian"):
        # Nape, temples and crown. The front contour leaves the brow exposed.
        rows=[]
        for z,r,shift in [(1230,1,121),(1319,1.07,42),(1422,1,0),(1491,.68,0),(1525,.22,0)]:
            rows.append([(w*r*sin(i*pi/6),10-r*183*cos(i*pi/6),
                          z+cos(i*pi/6)*shift) for i in range(12)])
        m.rings(rows,h,"hair")
        for s,_ in HANDS:
            x=w*s
            m.tube([(.69*x,-88,1408,53,51),(.82*x,-97,1329,40,35),
                    (.83*x,-91,1212 if k in ("miller","captain","herbalist") else 1251,8,4)],h,"hair",5)
    if k in ("player","miller","tinker","orchard_keeper","herbalist","baker"):
        # Stagger the fringe to frame the eyes.
        bangs={
            "player":[(-125,1298,-156),(-91,1384,-51),(-70,1309,-22),(9,1354,44),(64,1291,103),(105,1368,145)],
            "miller":[(-116,1277,-128),(-81,1316,-102),(-48,1344,-95),(8,1354,-53),(47,1346,101),(110,1292,124)],
            "tinker":[(-131,1242,-143),(-84,1358,-65),(-18,1322,26),(39,1365,59),(96,1281,135)],
            "orchard_keeper":[(-122,1241,-141),(-87,1351,-121),(-42,1332,-83),(-6,1303,20),(62,1353,110),(118,1305,135)],
            "herbalist":[(-103,1255,-148),(-70,1306,-131),(-26,1344,-91),(42,1353,107),(85,1296,143)],
            "baker":[(-120,1293,-133),(-77,1324,-112),(-21,1333,-70),(45,1341,-14),(99,1343,53),(136,1278,147)]
        }[k]
        for x,z,end in bangs:
            a=abs(x)/175
            m.tube([(x*.49,-77,1451,44,50),(x*.83,-157+42*a,1417,51,62),
                    (x,-185+38*a,1374,27,43),(end,-188+35*a,z,1,3)],h,"hair",6)
    if k=="player":
        for j in range(-2,3):
            m.tube([(51*j,8,1398,70),(59*j,31,1485-abs(j)*18,69),
                    (85*j+66,93,1617-abs(j)*62,2)],h,"hair",5)
        for s,_ in HANDS:
            for j in range(3):
                m.tube([(s*112,70,1370-j*74,56),(s*160,79,1353-j*81,45),
                        (s*(228-j*17),132,1380-j*111,2)],h,"hair",5)
    if k in ("innkeeper","mayor","librarian"):
        m.lathe([(1176,w*.73,76,0,65),(1221,w*.99,127,0,66),
                 (1367,w*1.04,134,0,69),(1408,w*.88,88,0,70),
                 (1438,w*.63,55,0,69)],h,"hair",12)
        for s,_ in HANDS:
            m.tube([(s*w*.7,56,1404,41),(s*(w-24),6,1357,52),
                    (s*(w-26),-36,1243,33)],h,"hair",7)
            if k=="innkeeper":
                m.tube([(s*167,-62,1301,38),(s*168,-66,1223,46),
                        (s*135,-96,1165,54),(s*63,-130,1119,55)],h,"hair",7)
                m.tube([(s*4,-174,1218,17,19),(s*46,-186,1214,27,23),
                        (s*93,-171,1199,23,21),(s*131,-144,1166,11,13)],h,"hair",7)
                m.tube([(s*28,-169,1328,10),(s*62,-172,1340,16),(s*116,-148,1336,5)],h,"hair",6)
            if k=="mayor":
                m.tube([(s*4,-180,1218,12),(s*42,-186,1211,22),
                        (s*93,-175,1197,18),(s*133,-140,1170,3)],h,"hair",6)
                m.tube([(s*(w-18),-48,1270,24),(s*(w-13),-59,1184,36),
                        (s*112,-95,1164,17)],h,"hair",6)
                m.tube([(s*22,-174,1339,4),(s*58,-173,1338,16),(s*100,-162,1322,14),
                        (s*132,-132,1307,3)],h,"hair",6)
            if k=="librarian":
                for i in range(3):
                    m.tube([(s*104,8,1431-i*53,33),(s*159,-17,1398-i*50,42),
                            (s*207,31,1457-i*65,2)],h,"hair",5)
                m.tube([(s*21,-166,1329,5),(s*46,-169,1343,13),
                        (s*82,-159,1346,11),(s*112,-133,1333,3)],h,"hair",6)
                loop(m,(s*65,-185,1272),50,4,"916945")
                m.tube([(s*116,-184,1284,5),(s*167,-43,1291,5)],"9b642a",n=4)
        if k=="innkeeper":
            m.lathe([(1063,62,40,0,-80),(1084,115,71,0,-80),(1126,156,92,0,-75),
                     (1155,145,91,0,-75),(1172,104,60,0,-95)],h,"hair",10)
            m.tube([(-65,-147,1168,14),(0,-157,1151,13),(65,-147,1168,14)],h,"hair",6)
        if k=="librarian":
            m.tube([(-18,-187,1279,5),(0,-196,1287,5),(18,-187,1279,5)],GOLD,n=4)

    if k=="librarian":
        for s,_ in HANDS:
            m.tube([(s*118,-35,1351,38),(s*160,-41,1419,44),(s*181,-1,1488,2)],h,"hair",5)
    if k=="miller":
        for i in range(-2,3):
            x=i*53
            m.tube([(x,138-15*abs(i),1354,53),(x-18,166-18*abs(i),1228,48),
                    (x*.55-70,96-14*abs(i),1117+abs(i)*11,4)],h,"hair",6)
        braid(m,[(-132,-79,1192,42),(-138,-119,1136,41),(-130,-156,1080,39),
                 (-94,-196,1024,36),(-80,-208,969,35),(-71,-202,913,33),
                 (-73,-191,862,33)],h)
        m.gem((-79,-191,820),(35,33,18),d.hem)
        m.tube([(-78,-193,807,18),(-73,-194,778,24),(-68,-186,746,4)],h,"hair",5)
    if k=="fisher":
        for i in range(-3,4):
            x=i*46
            y=168-abs(i)**2*12
            m.tube([(x,y-13,1361,49),(x*1.13,y+7,1203,54),
                    (x*1.1,y+42,1014+abs(i)*18,5)],h,"hair",6)
        m.lathe([(1110,144,62,0,131),(1308,173,98,0,98),(1411,138,83,0,82)],h,"hair",10)
        for s,_ in HANDS:
            m.tube([(s*107,-108,1385,41),(s*141,-116,1294,24),
                    (s*152,-112,1186,3)],h,"hair",5)
    if k in ("smith","captain","lord_vane"):
        for j in range(-2,3):
            off=13 if k=="smith" else 44 if k=="lord_vane" else 25
            m.tube([(j*55,-125,(1420 if k=="smith" else 1385)-abs(j)*12,26,33),(j*58,-141,1435,49,54),
                    (j*51+off*.34,-64,1517-abs(j)*39,61,49),
                    (j*87+off,77,1593-abs(j)*(42 if k=="smith" else 54),2,2)],h,"hair",6)
        if k=="smith":
            m.tube([(-134,-131,1314,4),(-95,-153,1379,41),(-3,-171,1418,53),
                    (65,-146,1461,55),(12,-79,1546,2)],h,"hair",7)
            m.tube([(-49,-181,1326,2),(23,-176,1372,31),(72,-154,1427,35),
                    (85,-89,1484,3)],"ed753a","hair",6)
            for s,_ in HANDS:
                m.tube([(s*119,-83,1404,36),(s*145,-100,1304,24),
                        (s*142,-94,1149,3)],h,"hair",5)
            for j in range(-2,3):
                m.tube([(j*52,94,1444,51),(j*55,147-10*abs(j),1358,55),
                        (j*59,182-22*abs(j),1241+abs(j)*25,2)],h,"hair",5)
            m.tube([(0,108,1221,31),(0,174,1181,42),(0,225,1149,44)],"522527","hide",8)
            m.tube([(0,202,1164,33),(0,257,1106,62),(0,316,1016,9)],h,"hair",7)
            for s,_ in HANDS:
                m.tube([(0,223,1140,32),(s*31,264,1114,35),(s*54,293,1052,1)],h,"hair",5)
        if k in ("captain","lord_vane"):
            for j in range(-2,3):
                y=176-14*abs(j)
                m.tube([(j*49,y-62,1237,42),(j*54,y,1325,54),
                        (j*73,y+75,1409-24*abs(j),3)],h,"hair",6)
                m.tube([(j*47,y-52,1341,50),(j*51,y-12,1433,45),
                        (j*69+12,y+33,1536-33*abs(j),2)],h,"hair",6)
        if k=="captain":
            for s,_ in HANDS:
                m.tube([(s*39,-153,1338,8),(s*77,-155,1403,33),(s*137,-81,1454,42),
                        (s*188,18,1466,2)],h,"hair",6)
        if k=="lord_vane":
            m.tube([(0,-126,1479,42,69),(0,-170,1397,26,43),(0,-180,1341,2,2)],h,"hair",5)
            for s,_ in HANDS:
                m.tube([(s*7,-173,1211,7,9),(s*49,-173,1206,10,10),
                        (s*82,-164,1213,8,7),(s*98,-152,1234,1,1)],"28152b","hair",6)
    if k=="herbalist":
        for s,_ in HANDS:
            m.tube([(136*s,62,1370,76),(166*s,41,1211,58),
                    (181*s,35,1080,34),(193*s,-9,1038,2)],h,"hair",6)
        for j in range(-2,3):
            m.tube([(j*55,128,1416,52),(j*71,186-9*abs(j),1198,65),
                    (j*78,216,1020,58),(j*63,213,895,54),
                    (j*67,209,712+abs(j)*32,3)],h,"hair",7)
        m.lathe([(797,114,37,0,208),(850,151,48,0,204),(1082,165,36,0,212),(1232,168,64,0,153),(1441,113,82,0,92)],
                "2b193f","hair",8)
    if k=="baker":
        # A flared auburn bob, with one tucked lock on each cheek.
        for s,_ in HANDS:
            m.tube([(s*126,1,1401,49,48),(s*156,31,1307,58,48),
                    (s*184,42,1211,58,52),(s*140,52,1168,46,35),
                    (s*101,62,1143,20,18)],h,"hair",8)
            m.tube([(s*135,-79,1374,28),(s*157,-92,1288,23),(s*139,-106,1206,2)],h,"hair",5)
        for j in range(-2,3):
            m.tube([(j*66,148-16*abs(j),1326,40),(j*76,165-19*abs(j),1212,57),
                    (j*62,119-10*abs(j),1110+abs(j)*18,5)],h,"hair",6)
        m.lathe([(1121,121,52,0,93),(1154,179,83,0,91),(1220,201,103,0,96),
                 (1338,174,97,0,82)],h,"hair",10)
    if k=="orchard_keeper":
        for s,_ in HANDS:
            m.tube([(s*125,72,1320,53),(s*201,129,1386,76),(s*249,144,1322,69),
                    (s*256,177,1192,5)],h,"hair",6)


def headwear(m,d):
    k=d.id
    if k=="miller":
        f=tr((0,0,1399),(8,-5,0))
        m.lathe([(-10,198,205),(46,186,199),(118,148,169,-24,21),
                 (168,104,119,-58,52),(193,67,87,-99,98)],"ca3425","cloth",9,f)
        m.band(5,202,208,29,"b42721","cloth",9,f)
        m.tube([(-62,91,146,76),(-119,145,154,79),(-164,214,105,62),(-187,298,-29,3)],"ca3425","cloth",6,T=f)
        for a in (35,45,55):leaf(m,(147,-83,1451),143,a,"eeb755")
    if k=="fisher":
        f=tr((0,0,1387),(-5,1,0))
        m.lathe([(-24,342,322),(-6,356,329),(83,231,212),(143,139,132),(197,26,21)],
                "de9b46","plank",12,f)
        m.band(-13,355,333,13,"904624","hide",12,f)

    if k=="baker":
        f=tr((0,0,1386),(1,2,0))
        m.lathe([(0,191,190),(70,197,197),(105,248,225),(163,233,214),
                 (212,133,147),(223,37,35)],"ffeec7","robe",10,f)
        m.band(29,204,199,58,"f6dba4","cloth",10,f)
    if k=="merchant":
        # Crossing bands are anchored on a fitted base. Leave space at the
        # temples for the brows and the turquoise drops below the ears.
        m.lathe([(1356,184,182),(1403,199,193),(1527,197,184),(1587,161,143)],
                "982344","cloth",12)
        for i,a in enumerate((-10,10,-12)):
            f=tr((0,0,1409+62*i),(1,a,1))
            m.lathe([(-43,179,175),(0,212,203),(56,201,187),(94,139,129)],
                    ("a42a48","d1374c","be2b50")[i],"cloth",12,f)
            m.band(-9,216,207,16,GOLD,"iron",12,f)
        m.gem((28,-212,1426),(38,17,52),GOLD,"iron",6)
        m.gem((28,-224,1426),(26,12,40),"48d5bd","iron",6)
        veil=[]
        for z,half,depth in [(846,150,224),(1162,126,210),(1443,108,163)]:
            veil.append([(half*j/4,depth-abs(j)*5+(-1)**j*7,z+abs(j)*13) for j in range(-4,5)])
        m.rings(veil,"d34b59","robe")
    if k=="herbalist":
        for j in range(-2,3):leaf(m,(141,-124,1362),153-j*12,28+j*28,"b569da" if j%2 else "9fd451")
        m.gem((142,-142,1382),(35,21,32),GOLD,"iron",6)
    if k=="tinker":
        f=tr((0,0,1398),(0,3,0))
        m.lathe([(-24,195,192),(22,204,203),(70,228,212,-11,22),
                 (122,208,192,-28,27),(169,143,131,-41,42),(181,73,62,-53,46)],
                "748438","cloth",12,f)
        m.band(7,208,208,48,"546529","cloth",12,f)
        m.coin((36,-208,1421),46,GOLD)
        m.coin((36,-218,1421),35,"308e78")
        m.coin((26,-228,1432),10,CREAM)
        for s,_ in HANDS:
            m.tube([(s*147,39,1367,53),(s*163,48,1247,46),
                    (s*150,37,1158,7)],d.hair,"hair",7)
    if k=="orchard_keeper":
        for s,_ in HANDS:
            leaf(m,(s*172,-24,1343),100,s*38,"91bb39")
            m.gem((s*169,-51,1341),(29,24,28),"d83625",n=6)


def equipment(d,body,arms):
    items=[]
    def held(name,left=False,offset=(0,0,0),turn=(0,0,0)):
        arm=arms[int(left)]
        item=Mesh(name,arm.palm,arm)
        items.append(item)
        return item,tr(arm.palm+V(offset),turn)
    k=d.id
    if k=="baker":
        m,f=held("rolling_pin",turn=(-28,18,3))
        m.lathe([(-391,14,14),(-380,24,24),(-329,15,15),(-318,21,21),
                 (-306,49,49),(-73,49,49),(-61,18,18),(-36,14,14),
                 (25,23,23),(33,16,16)],"e5a458","plank",10,f)
    if k=="mayor":
        m,f=held("cane")
        m.lathe([(-564,18,18),(-555,14,14),(-24,22,22),(74,26,26)],"7b3720","plank",7,f)
        for z in (-547,53,-85):m.band(z,24,24,31,GOLD,"iron",8,f)
        m.gem((0,-13,93),(47,42,44),GOLD,"iron",8,f)
        m.band(93,48,44,8,"ffdc81","iron",8,tr(m.pivot+V((0,-13,0))))
        for z in range(-296,-101,23):
            m.band(z,21,21,18,"d29b63","cloth",7,f)
    if k=="smith":
        # Present the face of the mallet beyond the knuckles. Angle the haft
        # forward and out so its head clears her bracer even during the tap.
        m,f=held("hammer",offset=(-2,-7,-4),turn=(54,-23,-10))
        m.lathe([(-137,21,21),(-125,25,25),(-112,19,19),(159,18,18),(293,20,20)],"ae7339","plank",8,f)
        m.band(-45,21,21,150,BOOT,"hide",8,f)
        for z in range(-109,29,27):m.band(z,22,22,7,"9a562e","hide",8,f)
        m.tube([(-111,0,223,51),(-99,0,223,61),(-80,0,223,61),(-68,0,223,49),
                (-43,0,223,57),(43,0,223,57),(68,0,223,49),(80,0,223,61),
                (99,0,223,61),(111,0,223,51)],"838189","iron",8,T=f)
        for s,_ in HANDS:
            m.tube([(s*82,0,223,62),(s*99,0,223,62)],STEEL,"iron",8,T=f)
    if k=="fisher":
        m,f=held("rod",turn=(20,-12,0))
        m.tube([(0,0,-188,19),(0,0,476,12),(0,-36,765,9),(0,-86,960,4)],
               "d3913e","plank",6,T=f)
        for z in (-148,111,461):m.band(z,22,22,53,"522330","hide",6,f)
        m.coin((0,-39,75),47,GOLD,f)
        m.tube([(0,-85,956,2),(0,-197,660,2),(0,-235,544,2)],CREAM,n=4,T=f)
        m.lathe([(474,3,3,0,-248),(509,26,26,0,-241),(538,21,21,0,-236),
                 (569,5,5,0,-228)],lambda i,j:"e43023" if j==2 else CREAM,"cloth",7,f)
        m,f=held("tackle_box",True,(12,0,-158))
        m.tube([(0,-76,70,10),(0,-61,143,10),(0,59,143,10),(0,75,70,10)],BOOT,"hide",5,T=f)
        m.block((0,0,0),(72,137,83),"a05c2a","plank",T=f)
        m.block((0,0,66),(78,143,25),"975024","plank",T=f)
        for s,_ in HANDS:
            for t in (-1,1):
                for z in (-68,79):
                    m.block((s*66,t*130,z),(14,15,14),GOLD,"iron",T=f)
        m.block((0,-143,26),(21,6,30),GOLD,"iron",T=f)
        m.block((0,-151,22),(7,3,10),"542824","iron",T=f)
    if k=="lord_vane":
        # Carry the ledger by its top edge, with its gilt spine facing forward.
        m,f=held("ledger",True,(0,0,-148),turn=(-5,-7,-7))
        m.block((0,-16,0),(23,88,122),IVORY,"pages",T=f)
        for s,_ in HANDS:m.block((s*23,-16,0),(5,97,135),"7d2029",T=f)
        m.block((0,-107,0),(27,9,133),"741f2b",T=f)
        for z in (-112,110):
            m.block((0,-109,z),(30,10,21),"23213b",T=f)
            m.block((0,-121,z*.85),(29,4,5),GOLD,"iron",T=f)
        m.coin((0,-118,7),19,GOLD,f)
        m.block((29,-16,0),(3,77,115),"d69842","iron",T=f)
        m.block((33,-16,0),(3,70,108),"78202f",T=f)
        for s,_ in HANDS:
            for t in (-1,1):
                m.block((32,-16+s*80,t*120),(7,17,16),"24223e","hide",T=f)
                m.block((40,-16+s*80,t*120),(3,6,6),GOLD,"iron",T=f)
            m.tube([(39,-16,48,5),(39,-16+s*30,21,5),(39,-16+s*20,-14,5),
                    (39,-16,-36,5)],GOLD,"iron",4,axis=(1,0,0),T=f)
        m.gem((39,-16,7),(6,12,18),GOLD,"iron",4,f)
    return items


def build(d):
    from drawn_cast import INKS,sculpt
    if d.id in INKS:
        return sculpt(d)
    if d.id!='librarian':
        from turn_models import sculpt
        return sculpt(d)
    body=tailoring(d)
    arms,legs=limbs(d,body)
    parts=[body,face(d,body),*arms,*legs,*equipment(d,body,arms)]
    for p in parts:
        p.verts=[v*d.height for v in p.verts]
        p.pivot=p.pivot*d.height
        if hasattr(p,"palm"):p.palm=p.palm*d.height
    return parts


def main(k):
    d=CAST[k]
    export(d,build(d))
