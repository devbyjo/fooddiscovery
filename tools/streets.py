"""Builds src/lib/streets.json for Tindi: real streets, water, parks and rail from OpenStreetMap (ODbL),
via the extract in github.com/nehalgajraj/bangaloreTraffic (pipeline/roads.json). 1 map unit = 10 m."""
import json,math,base64,collections
from shapely.geometry import LineString,MultiLineString,Polygon,box
from shapely.ops import linemerge
from shapely.validation import make_valid
d=json.load(open('/home/claude/osm/bangaloreTraffic/pipeline/roads.json')); Q=d['q']; R=d['r']
CLAT,CLON=12.9767,77.5713; KLAT=111.32; KLON=111.32*math.cos(math.radians(CLAT))
LAT0,LON0=12.965,77.605; KX=111320*math.cos(math.radians(LAT0)); KY=110574
SRCY=1
def xy(qx,qy):
    kx=qx/Q*2*R-R; ky=(qy/Q*2*R-R)*SRCY; lat=CLAT+ky/KLAT; lon=CLON+kx/KLON
    return ((lon-LON0)*KX/10,-(lat-LAT0)*KY/10)
def dec(a):
    x,y=a[0],a[1]; o=[(x,y)]
    for i in range(2,len(a)-1,2): x+=a[i]; y+=a[i+1]; o.append((x,y))
    return o
names=['']+d['names']
W=box(-1450,-1450,1650,1450); W2=box(-1500,-1500,1700,1500); INNER=box(-900,-920,1000,960)  # every small street in the middle, main roads well beyond it
def lines(cls):
    out=[]
    for w in d['ways']:
        if w[0]==cls:
            p=[xy(*q) for q in dec(w[3:])]
            if len(p)>1: out.append((names[w[2]],LineString(p)))
    return out
# --- streets, joined end to end and lightly simplified, by class: 0 trunk 1 primary 2 secondary 3 tertiary 4 residential
def flat(g): return [x for x in getattr(g,'geoms',[g]) if x.geom_type=='LineString' and x.length>0.5]
S={}; NAMED=collections.defaultdict(list)
for c in range(5):
    L=[(n,l) for n,l in lines(c) if l.intersects(W2)]
    if c<4:
        for n,l in L:
            if n: NAMED[n].append((c,l))
    m=linemerge(MultiLineString([l for _,l in L])); S[c]=[x for l in flat(m) for x in flat(l.simplify(0.45 if c==4 else 0.6).intersection(INNER if c==4 else W2))]
    if c==4: S[c]=[l for l in S[c] if l.length>2.2]
def poly(a):
    p=[xy(*q) for q in dec(a[1:])]
    if len(p)<4: return []
    g=make_valid(Polygon(p)).intersection(W2); return [x for x in getattr(g,'geoms',[g]) if x.geom_type=='Polygon' and x.area>4]
water=[(names[a[0]],p) for a in d['water'] for p in poly(a)]; parks=[(names[a[0]],p) for a in d['parks'] for p in poly(a)]
# lakes drawn from several shorelines are missing above: take them from the OSM cache in github.com/Tailapa/bengaluru_lakes
from shapely.ops import polygonize,unary_union
have=unary_union([p for _,p in water]); c=json.load(open('/home/claude/osm/lk_Tailapa_bengaluru_lakes/cache/%s.json'%'6b465ba47fe65ac6927dfdbc41781f72168101c4'))['elements']
nd={e['id']:((e['lon']-LON0)*KX/10,-(e['lat']-LAT0)*KY/10) for e in c if e['type']=='node'}; wy={e['id']:e['nodes'] for e in c if e['type']=='way'}
def add(n,ls,inner=()):
    for g in polygonize(unary_union(ls)):
        g=make_valid(g.simplify(0.8)).intersection(W2)
        for q in getattr(g,'geoms',[g]):
            if q.geom_type=='Polygon' and q.area>8 and q.intersection(have).area<q.area*.4: water.append((n,Polygon(q.exterior))); print('added',n,round(q.area))
for e in c:
    t=e.get('tags',{})
    if e['type']=='relation' and (t.get('natural')=='water' or t.get('water')):
        ls=[LineString([nd[i] for i in wy[m['ref']] if i in nd]) for m in e['members'] if m['role']!='inner' and m['ref'] in wy and len(wy[m['ref']])>1]
        if ls: add(t.get('name',''),ls)
rail=[]
for a in d['rails']:
    if a[0]==0:
        p=[xy(*q) for q in dec(a[1:])]
        if len(p)>1: rail+=flat(LineString(p).simplify(1).intersection(W2))
rail=flat(linemerge(MultiLineString(rail)))
# --- pack: groups of [count, points...] as zig-zag varints, 1 step = 2 m
STEP=5
def pack(gs):
    b=bytearray()
    def v(n):
        n=(n<<1)^(n>>63) if n<0 else n<<1
        while n>127: b.append(n&127|128); n>>=7
        b.append(n)
    px=py=0; k=0; body=[]
    for g in gs:
        c=list(g.exterior.coords)[:-1] if g.geom_type=='Polygon' else list(g.coords)
        q=[]
        for x,y in c:
            t=(round(x*STEP),round(y*STEP))
            if not q or q[-1]!=t: q.append(t)
        if len(q)<2: continue
        body.append(q)
    body.sort(key=lambda q:(q[0][1]//500,q[0][0]))
    v(len(body))
    for q in body:
        v(len(q))
        for x,y in q: v(x-px); v(y-py); px,py=x,y
    return base64.b64encode(bytes(b)).decode()
out={'step':STEP,'roads':[pack(S[c]) for c in range(5)],'water':pack([p for _,p in water]),'parks':pack([p for _,p in parks]),'rail':pack(rail)}
# --- names written along the bigger roads: straight stretches, spaced out
lab=[]
short=lambda n: n.replace(' Main Road',' Main').replace('Mahatma Gandhi Road','MG Road')
for n,ls in NAMED.items():
    if len(n)>24: continue
    m=linemerge(MultiLineString([l for _,l in ls])); cls=min(c for c,_ in ls); used=[]
    for l in sorted(flat(m),key=lambda l:-l.length):
        need=max(14,len(n)*1.5); t=need/2
        while t<l.length-need/2:
            a,b,o=l.interpolate(t-need/2),l.interpolate(t+need/2),l.interpolate(t)
            if math.dist((a.x,a.y),(b.x,b.y))>need*.965 and all(math.dist((o.x,o.y),u)>95 for u in used) and W.contains(o):
                an=math.degrees(math.atan2(b.y-a.y,b.x-a.x)); an=an-180 if an>90 else an+180 if an<-90 else an
                used.append((o.x,o.y)); lab.append([n,round(o.x,1),round(o.y,1),round(an),cls]); t+=60
            else: t+=6
out['names']=sorted(lab,key=lambda x:x[4])
big=lambda gs,a:[[n,round(p.representative_point().x),round(p.representative_point().y),round(math.sqrt(p.area))] for n,p in gs if n and p.area>a and W.contains(p.representative_point()) and len(n)<30]
out['waterNames']=big(water,90); out['parkNames']=big(parks,110)
def tidy(ns):
    b={}
    for n,x,y,z in ns:
        n={'Halasuru lake':'Ulsoor Lake','Lalbagh Botanical Gardens':'Lalbagh','Chikkalasandra lake':'Chikkalasandra Lake'}.get(n,n)
        if n!='K100' and (n not in b or b[n][3]<z): b[n]=[n,x,y,z]
    return sorted(b.values(),key=lambda t:-t[3])
out['waterNames'],out['parkNames']=tidy(out['waterNames']),tidy(out['parkNames'])
s=json.dumps(out,separators=(',',':'),ensure_ascii=False); open('/home/claude/tindi/src/lib/streets.json','w').write(s)
print('KB',len(s)/1000,{c:len(S[c]) for c in S},'roads KB',[len(x)//1000 for x in out['roads']],'water',len(water),'parks',len(parks),'rail',len(rail),'labels',len(lab),out['waterNames'][:40],out['parkNames'][:40])
import re
pins=json.loads(re.search(r'PINS[^=]*= (\{.*?\})',open('/home/claude/tindi/src/lib/geo.ts').read()).group(1))
from shapely.geometry import Point
if __import__('sys').argv[1:]==['check']:
    allr=[(names[w[2]],LineString([xy(*q) for q in dec(w[3:])])) for w in d['ways'] if w[2] and len(w)>7]
    allr=[(n,l) for n,l in allr if l.intersects(W)]
    for k,(x,y) in pins.items():
        P=Point(x,y); o={}
        for n,l in allr:
            e=l.distance(P)
            if e<22 and e<o.get(n,99): o[n]=e
        print(k,[(n,round(e*10)) for n,e in sorted(o.items(),key=lambda t:t[1])[:6]])
