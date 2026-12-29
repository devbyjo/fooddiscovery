"""The objects on the passport stamps: one for each neighbourhood, and a few for milestones."""
from kit import *
import kit
from extra import heart_, star_, rrect
UP=(math.pi/2,0,0)
def go(**k): a=dict(roll=-8,yaw=-18,elev=16,pad=1.04); a.update(k); a.update(K); shoot(OUT,**a)
def st_metro():
    """Indiranagar: the Purple Line"""
    b=slab(rrect(2.3,2.5,.62),4.6,P(VIOLET,.22,0,.95),(0,0,1.65),.2,UP,6)
    gl=P('#1d1838',.06,0,1); f=slab(rrect(1.75,1.0,.32),.12,gl,(0,-2.33,1.98),.04,UP,4); wh=P('#fffaf0',.2,0,.9)
    slab(rrect(1.9,.36,.17),.10,P(YELLOW,.2,0,1),(0,-2.34,1.12),.04,UP,4)
    for s in (-1,1):
        blob((.16,.09,.16),P('#fff6c9',.1,0,1,emit=.9),(s*.68,-2.40,.76)); 
        for i in range(3): slab(rrect(.92,.78,.2),.10,gl,(s*1.16,-1.35+i*1.35,2.0),.04,(math.pi/2,0,math.pi/2),4)
        box((.06,4.5,.2),P(PINK,.24,0,.9),(s*1.17,0,1.2),.03)
    box((1.4,3.4,.18),P('#d9d2f5',.3,0,.6),(0,.1,2.95),.08); dk=P(INK,.4,0,.4)
    for y in (-1.5,1.5): box((1.9,.9,.4),dk,(0,y,.28),.12)
    st=STEEL('#dfe1e6',.2,False); [box((.13,6.0,.13),st,(s*.7,0,-.02),.03) for s in (-1,1)]; [box((2.3,.3,.12),P('#c98a5a',.5,0,.2),(0,y,-.14),.04) for y in (-2.4,-1.2,0,1.2,2.4)]
    stick(b,'smiley',(6,-1.0,1.05),(-1,0,0),.0,8,off=.03) if 0 else None; go(yaw=-32,elev=20,roll=-5)
def st_signal():
    """Koramangala: the Sony World junction"""
    dk=P('#2a2150',.26,0,.9); b=box((1.7,1.2,3.9),dk,(0,0,2.9),.34,seg=7)
    for z,c in ((4.1,'#ff4d5e'),(2.9,'#ffc531'),(1.7,'#3fe08a')):
        blob((.5,.26,.5),P(c,.08,0,1,emit=.35),(0,-.6,z)); lathe([(.56,0),(.64,0),(.66,.05),(.66,.42),(.58,.42),(.58,.06)],P('#3d3170',.25,0,.9),64,(0,-.56,z),arc=math.pi*1.05,start=-.08).rotation_euler=UP
    lathe([(0,0),(.2,0),(.2,1.0),(0,1.0)],P(YELLOW,.22,0,.95),48,(0,0,-.02)); lathe([(0,-.32),(.92,-.32),(.98,-.24),(.92,-.05),(.3,.05),(0,.05)],P(PINK,.22,0,.95),64)
    lathe([(0,0),(.7,0),(.62,.14),(0,.22)],P(YELLOW,.22,0,.95),64,(0,0,4.86)); stick(b,'smiley',(-6,.0,2.4),(1,0,0),.7,8,off=.03) if 0 else None; go(yaw=-24,elev=10,roll=-9)
def st_duck():
    """HSR Layout: the birds on Agara Lake"""
    y=P('#ffc926',.24,0,.9,.15); body=blob((1.35,1.0,.82),y,(0,0,.62),0,1.5,5); blob((.5,.62,.42),y,(1.12,0,1.0),rot=(0,-.75,0),sub=5); hd=blob(.72,y,(-.86,0,1.72),sub=5)
    bl=P(CORAL,.2,0,1); blob((.42,.34,.13),bl,(-1.56,0,1.62),rot=(0,-.12,0)); blob((.34,.28,.09),bl,(-1.48,0,1.46),rot=(0,.15,0)); blk=P('#120c1c',.06,0,1); wh=P('#ffffff',.1,0,1)
    for s in (-1,1): blob((.12,.08,.15),blk,(-1.2,s*.57,1.92)); blob(.045,wh,(-1.25,s*.645,1.98),sub=2); blob((.7,.2,.42),P('#ffb400',.26,0,.9),(.28,s*.93,.86),rot=(0,-.25,0))
    w=P('#4fc3dc',.05,0,1); lathe([(0,0),(2.0,0),(2.12,.05),(2.05,.16),(1.6,.13),(1.45,.2),(1.3,.13),(0,.13)],w,128,(0,0,-.02)); ring(1.78,.05,P('#d6f7ff',.1,0,1),(0,0,.17))
    [leaf(1.0+.25*i,.17,P('#2fbf62',.3,0,.7),(1.55+.16*i,.7-.35*i,.1),(0,-1.35+.12*i,.4*i),.1) for i in range(3)]; stick(body,'burstpink',(.35,-5,.7),(0,1,0),.62,-10,off=.04); go(yaw=22,elev=20,roll=-6)
def st_peanut():
    """Basavanagudi: Kadalekai Parishe, the groundnut fair"""
    sh=FOOD([(.3,'#c98d45'),(.55,'#eec07a'),(.8,'#b9782f')],2.2,.5,.55,.1,.3); 
    def shell(at,rot,s=1,half=False):
        pr=[(0,-1.75),(.3,-1.7),(.68,-1.4),(.86,-.95),(.8,-.5),(.62,-.12),(.62,.12),(.84,.55),(.92,1.05),(.74,1.5),(.34,1.78),(0,1.84)]; o=lathe([(r*s,z*s) for r,z in pr],sh,72,(0,0,0),wob=.05)
        n=[]; 
        for i in range(9): a=2*math.pi*i/9; n.append(tube([(r*s*1.0*math.cos(a),r*s*1.0*math.sin(a),z*s) for r,z in pr[1:-1]],.035*s,sh))
        M=Matrix.Translation(at)@Euler(rot).to_matrix().to_4x4(); bpy.context.view_layer.update(); [setattr(q,'matrix_world',M@q.matrix_world) for q in [o]+n]; return o
    a=shell((-.42,0,.5),(0,-.5,0),1.05); shell((1.05,.55,.05),(.2,.95,.2),.8); nut=P('#b8442f',.3,0,.7,.1); blob((.36,.34,.46),nut,(1.0,-1.0,-.95),rot=(0,1.1,0)); blob((.34,.32,.42),nut,(.1,-1.2,-1.12),rot=(.2,.5,0))
    bpy.context.view_layer.update(); stick(a,'smiley',(-.8,-5,1.15),(0,1,0),.72,-14,off=.07,lift=.05); go(yaw=0,elev=14,roll=-6)
def st_flowers():
    """Malleshwaram: garlands from the flower market"""
    r=random.Random(3); n=26; R=1.62
    for i in range(n):
        a=2*math.pi*i/n; c=['#ff9b1f','#ffcf33','#ff7a1f'][i%3]; m=P(c,.45,0,.3,.2); x,z=R*math.cos(a),R*1.08*math.sin(a)
        blob((.36,.36,.36),m,(x,r.uniform(-.06,.06),z),.13,4.5,4,(r.random(),r.random(),0),seed=i)
    wh=P('#fffaf0',.4,0,.4,.3); 
    for i in range(0,n,2):
        a=2*math.pi*(i+.5)/n
        for s in (-1,1): blob((.13,.13,.13),wh,((R+s*.36)*math.cos(a),-.2,(R+s*.36)*1.08*math.sin(a)),.05,3,3,seed=i)
    pk=P(PINK,.3,0,.6,.2)
    for k,(x,z,s) in enumerate(((0,-1.75,1),)):
        for j in range(8): a=2*math.pi*j/8; blob((.34*s,.13,.2*s),pk,(x+.42*s*math.cos(a),-.42,z+.42*s*math.sin(a)),rot=(0,-a,0))
        blob((.26,.18,.26),P(YELLOW,.3,0,.7),(x,-.5,z)); 
    for s in (-1,1): leaf(.95,.24,P('#2fbf62',.3,0,.7),(s*.42,-.3,-1.95),(0,.35 if s>0 else math.pi-.35,0),.2)
    go(yaw=-14,elev=8,roll=-8)
def st_bandstand():
    """Central Bengaluru: the bandstand in Cubbon Park"""
    wh=P('#fffaf0',.28,0,.8); rd=P('#f0465a',.22,0,.95); lathe([(0,0),(1.95,0),(1.95,.22),(1.75,.22),(1.75,.46),(0,.46)],wh,8,angle=20); lathe([(0,-.2),(2.3,-.2),(2.36,-.1),(2.2,.02),(0,.02)],P('#7ed99a',.5,0,.2),96)
    for i in range(8):
        a=2*math.pi*(i+.5)/8; x,y=1.5*math.cos(a),1.5*math.sin(a); lathe([(0,0),(.13,0),(.13,.1),(.08,.14),(.08,1.75),(.14,1.82),(0,1.85)],wh,24,(x,y,.44)); b=2*math.pi*(i+1.5)/8; tube([(x,y,.98),(1.5*math.cos(b),1.5*math.sin(b),.98)],.04,wh) if i not in (5,) else None
    lathe([(1.66,0),(1.72,.02),(1.72,.22),(1.6,.24),(0,.24)],wh,8,(0,0,2.26),angle=20); lathe([(0,0),(1.98,0),(2.0,.06),(1.5,.5),(1.0,.95),(.62,1.1),(0,1.1)],rd,8,(0,0,2.46),angle=20,start=math.pi/8*0)
    lathe([(0,0),(.5,0),(.5,.28),(0,.28)],wh,8,(0,0,3.5),angle=20); lathe([(0,0),(.66,0),(.6,.16),(.24,.46),(0,.5)],rd,8,(0,0,3.76),angle=20); lathe([(0,0),(.05,0),(.05,.3),(0,.3)],STEEL('#f2f3f6',.15,False),16,(0,0,4.2)); blob(.13,P(YELLOW,.15,0,1),(0,0,4.55)); go(yaw=12,elev=15,roll=-5)
def st_gem():
    m=P('#38d6c4',.05,0,1); n,l,b=nodes(m); b.inputs['Emission Color'].default_value=hexc('#38d6c4'); b.inputs['Emission Strength'].default_value=.12; V=[];F=[];S=8
    for r,z in ((.85,1.0),(1.55,.42)):
        for i in range(S): a=2*math.pi*(i+.5)/S; V.append((r*math.cos(a),r*math.sin(a)*.8,z))
    V+=[(0,0,-1.55),(0,0,1.02)]
    for i in range(S): j=(i+1)%S; F+= [(i,S+i,S+j,j),(S+i,2*S,S+j),(2*S+1,i,j)]
    o=mesh('gem',V,F,m,smooth=False); o.modifiers.new('b','BEVEL').width=.03; wh=P('#ffffff',.2,0,.8,emit=.4); [slab(star_(R,R*.3,4),.08,wh,(x,-1.5,z),.02,UP) for x,z,R in ((1.32,.98,.42),(-1.2,-.62,.3))]; go(yaw=10,elev=12)
def st_cloche():
    st=STEEL('#f1f2f6',.14,False); d=lathe([(1.5,0),(1.53,.06),(1.42,.55),(1.1,1.05),(.56,1.36),(0,1.44)],st,128); lathe([(0,0),(1.95,0),(2.08,.1),(2.02,.2),(0,.16)],P(CORAL,.2,0,1),128,(0,0,-.2)); blob(.24,P(YELLOW,.15,0,1),(0,0,1.6)); stick(d,'smileypink',(-.45,-5,.62),(0,1,0),.62,-8,off=.04); wh=P('#ffffff',.2,0,.8,emit=.4); [slab(star_(R,R*.3,4),.08,wh,(x,-.8,z),.02,UP) for x,z,R in ((1.5,1.35,.42),(-1.55,1.1,.28))]; go(elev=14)
def st_heart():
    m=P('#ff4d6d',.16,0,1); V=[];F=[];H=heart_(.105);n=len(H);L=[(0.0,.72),(.3,.7),(.55,.62),(.75,.5),(.9,.3),(.98,.1),(1,0),(.98,-.12),(.8,-.3),(0,-.4)]
    for k,d in L: V+=[(x*k,-d,.2*(1-k)+z*k) for x,z in H]
    for a in range(len(L)-1): F+=[(a*n+i,a*n+(i+1)%n,(a+1)*n+(i+1)%n,(a+1)*n+i) for i in range(n)]
    h=mesh('heart',V,F,m,angle=70); stick(h,'smiley',(-.1,-5,.1),(0,1,0),1.15,-8,off=.04); stick(h,'thumb',(.95,-5,.75),(0,1,0),.62,14,off=.05); go(yaw=-14,elev=9)
def st_flag():
    """a finished trail: a flag at the end of a dotted path"""
    g=P('#7ed99a',.45,0,.3); lathe([(0,.52),(.6,.46),(1.3,.26),(1.9,.02),(1.95,-.1),(1.8,-.2),(0,-.2)],g,96); st=STEEL('#f2f3f6',.15,False); lathe([(0,0),(.075,0),(.075,3.3),(0,3.3)],st,24,(-.1,0,.4)); blob(.15,P(YELLOW,.15,0,1),(-.1,0,3.78))
    V=[];F=[];nx=28;
    for j in range(2):
        for i in range(nx+1): t=i/nx; V+=[(-.04+1.9*t,.22*math.sin(t*6.2)*t,(3.56-.10*t)-(j*1.35-(.2*t if j else 0)))]
    for i in range(nx): F.append((i,i+1,nx+1+i+1,nx+1+i))
    f=mesh('flag',V,F,P(PINK,.3,0,.6)); f.modifiers.new('s','SOLIDIFY').thickness=.07; bpy.context.view_layer.update(); stick(f,'smiley',(.8,-5,2.95),(0,1,0),.8,-4,off=.09); d=P('#fffaf0',.3,0,.6); [blob((.17,.12,.06),d,(x,y,z)) for x,y,z in ((.25,-.55,.46),(.72,-.95,.32),(1.0,-1.38,.12))]; go(yaw=-8,elev=16)
def st_spoon():
    g=P('#ffc531',.14,.35,1); blob((.8,.3,1.08),g,(-.62,0,.95),rot=(0,-.5,0),sub=5); blob((.62,.16,.86),P('#ffe08a',.2,.2,1),(-.62,-.2,.95),rot=(0,-.5,0),sub=5); tube([(-.2,0,.16),(.5,-.03,-1.0),(1.05,0,-1.95)],.18,g,taper=[.8,1,1.25]); s=slab(star_(.98,.46),.42,P(PINK,.18,0,1),(1.05,-.1,.95),.12,UP,5); stick(s,'thumb',(1.05,-5,.95),(0,1,0),.62,8,off=.05); go(yaw=-12,elev=9)
def st_talk():
    def bub(w,h,c,at,flip=1):
        o=rrect(w,h,.62); k=[j for j,p in enumerate(o) if p[1]<-h/2+.01 and p[0]<0][-1]; t=[(-w*.22,-h/2),(-w*.34,-h/2-.62),(-w*.02,-h/2)]; o=o[:k+1]+t+o[k+1:]; o=[(x*flip,z) for x,z in o]; o=o if flip>0 else o[::-1]; return slab(o,.6,P(c,.22,0,.95),at,.17,UP,6)
    a=bub(2.7,1.9,TEAL,(-.55,.45,.75),1); b=bub(2.5,1.75,PINK,(.62,-.35,-.62),-1); wh=P('#fffaf0',.2,0,.9); blob(.01,wh,(.62,-.6,-.6)); slab([p for i,p in enumerate(heart_(.044)) if abs(i-32)>1],.2,P('#fffaf0',.2,0,.9),(.62,-.72,-.6),.02,UP,3); [blob((.17,.1,.17),wh,(-1.35+i*.55,.12,1.12)) for i in range(3)]; go(yaw=-12,elev=9)
def st_chilli():
    r=P('#f0314d',.12,0,1,.1); c=tube([(-1.25,0,1.2),(-.9,0,.55),(-.15,0,-.1),(.85,0,-.62),(1.75,0,-.72)],.62,r,taper=[.95,1.12,.98,.55,.06],res=16); g=P('#2fbf62',.25,0,.8); blob((.62,.62,.28),g,(-1.32,0,1.42),.05,3,4,(0,-.5,0)); tube([(-1.4,0,1.5),(-1.62,0,2.0),(-1.3,0,2.4)],.14,g,taper=[1,.8,.95]); blk=P('#120c1c',.06,0,1); [blob((.11,.07,.15),blk,(x,-.64,z)) for x,z in ((-.95,.72),(-.42,.42))]; blob((.15,.07,.12),P('#5a0a1c',.3),(-.82,-.63,.26),rot=(0,.6,0))
    bpy.context.view_layer.update(); go(yaw=-6,elev=10,roll=-4)
