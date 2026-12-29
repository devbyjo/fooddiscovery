from kit import *
import glob
S1,S2,S3,S4='#b97445','#d89a66','#94562f','#ecb588'
def shell(r,mat,keep,th=.09,sub=6,at=(0,0,0),amp=0,sq=.12,seed=0):
    bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=sub,radius=1); 
    for w in bm.verts:
        d=w.co.normalized(); e=2+sq*4; k=(abs(d.x)**e+abs(d.y)**e+abs(d.z)**e)**(-1/e); q=d*k*(1+(amp*noise.noise(d*3+Vector((seed,0,0))) if amp else 0)); w.co=Vector((q.x*r[0],q.y*r[1],q.z*r[2]))
    bmesh.ops.delete(bm,geom=[w for w in bm.verts if not keep(w.co)],context='VERTS')
    for _ in range(14):
        nb={}
        for e in bm.edges:
            if len(e.link_faces)==1:
                a,c=e.verts; nb.setdefault(a,[]).append(c.co.copy()); nb.setdefault(c,[]).append(a.co.copy())
        for w,q in nb.items():
            if len(q)==2: w.co=w.co*.5+(q[0]+q[1])*.25
    me=bpy.data.meshes.new('sh'); bm.to_mesh(me); bm.free(); me.polygons.foreach_set('use_smooth',[True]*len(me.polygons)); me.materials.append(mat)
    o=link(bpy.data.objects.new('sh',me)); o.location=at; md=o.modifiers.new('s','SOLIDIFY'); md.thickness=-th; md.offset=1; b=o.modifiers.new('b','BEVEL'); b.width=th*.45; b.segments=3; b.limit_method='ANGLE'; b.angle_limit=math.radians(50); return o
HR=(.98,.9,1.06)
def head(skin,shirt,smile=1,cheek=True,eyes='dot',mouth='smile'):
    sk=P(skin,.34,0,.55,.18); h=blob(HR,sk,sq=.12,sub=5); 
    for s in (-1,1): blob((.13,.17,.24),sk,(s*.98,.05,-.08)); 
    blob((.12,.12,.10),sk,(0,-.92,-.10)); blk=P('#120c1c',.08,0,1); wh=P('#ffffff',.2,emit=.6)
    for s in (-1,1):
        if eyes=='dot': blob((.105,.07,.155),blk,(s*.34,-.845,.10)); blob(.034,wh,(s*.34+.035,-.918,.165),sub=2)
        else: tube([(s*.34-.13,-.865,.08),(s*.34,-.895,.18),(s*.34+.13,-.865,.08)],.038,blk)
        if cheek: blob((.15,.04,.09),P('#f2647a',.5,0,0,alpha=.55),(s*.56,-.775,-.20))
    if mouth=='smile': tube([(-.24,-.868,-.34),(-.12,-.905,-.44),(0,-.915,-.47),(.12,-.905,-.44),(.24,-.868,-.34)],.04,blk)
    elif mouth=='open': m=blob((.24,.10,.19),P('#3a0a1c',.3),(0,-.84,-.44)); blob((.15,.07,.08),P(PINK,.3),(0,-.90,-.53)); box((.3,.06,.08),wh,(0,-.91,-.31),.02)
    elif mouth=='smirk': tube([(-.16,-.89,-.42),(0,-.91,-.44),(.14,-.90,-.38),(.24,-.87,-.29)],.04,blk)
    b=lathe([(0,-2.1),(1.25,-2.1),(1.3,-1.75),(1.05,-1.35),(.55,-1.15),(.42,-1.05),(0,-1.05)],P(shirt,.3,0,.6),at=(0,.05,0)); lathe([(0,-1.25),(.36,-1.25),(.34,-.8),(0,-.8)],sk); return h,b
def brow(col,tilt=0): 
    m=P(col,.4); [tube([(s*.2,-.90,.40-tilt),(s*.35,-.90,.46),(s*.50,-.84,.41)],.035,m) for s in (-1,1)]
def bust(name,**k): 
    a=dict(roll=-6,yaw=8,elev=10,pad=1.02); a.update(k); a.update(K); shoot(OUT,**a)
def glasses(col,r=.27,t=.045): 
    m=P(col,.15,0,1); [ring(r,t,m,(s*.35,-.93,.09),(math.pi/2,0,s*.12)) for s in (-1,1)]; tube([(-.1,-.96,.12),(0,-.99,.16),(.1,-.96,.12)],t*.9,m); [tube([(s*.6,-.90,.12),(s*.86,-.6,.14),(s*.98,-.05,.08)],t*.8,m) for s in (-1,1)]
def f_ananya():
    h,b=head(S2,MINT); hr=P('#1d1020',.22,0,.9); shell((1.05,.99,1.14),hr,lambda c:c.z>.42+.25*abs(c.x-.25)-(.9 if c.y>-.12 else 0)*1 or (c.y>.1 and c.z>-1.0) or (abs(c.x)>.9 and c.y>-.35),.1); lathe([(.9,-1.75),(1.12,-1.5),(1.13,-.6),(1.06,.2),(.95,.3)],hr,64,arc=math.pi*1.18,start=-math.pi*.09,wob=.05); brow('#1d1020'); stick(h,'heart',(.6,-3,-.42),(0,1,0),.34,14,off=.03); stick(b,'burstpink',(-.62,-4,-1.55),(.1,1,0),.62,-10,off=.03); bust('ananya')
def f_karthik():
    h,b=head(S1,VIOLET,mouth='open'); hr=P('#140d16',.3,0,.6); shell((1.05,.98,1.15),hr,lambda c:c.z>.50 or (c.y>.0 and c.z>-.25),.13,amp=.08); shell((1.03,.96,1.10),hr,lambda c:c.z<-.18+.42*max(0,abs(c.x)-.62)*2 and c.y<.12 and not(abs(c.x)<.31 and c.z>-.66),.06); brow('#140d16'); stick(b,'kaapi_kn',(.5,-4,-1.55),(0,1,0),.72,6,off=.03); bust('karthik')
def f_farah():
    h,b=head(S4,PINK,mouth='smirk'); hr=P('#e8642a',.25,0,.9); shell((1.07,1.02,1.16),hr,lambda c:(c.z>.36) or (c.y>-.42 and c.z>-.72+.12*math.sin(c.x*4)),.12); glasses(VIOLET); stick(b,'eye',(-.5,-4,-1.55),(0,1,0),.66,-8,off=.03); bust('farah',yaw=-10,roll=5)
def f_nikhil():
    h,b=head(S3,YELLOW); hr=P('#170f14',.35,0,.5); random.seed(3)
    for i in range(120):
        a=random.random()*6.28; z=random.uniform(.1,1); rr=math.sqrt(1-z*z); x,y=rr*math.cos(a),rr*math.sin(a); zz=z*1.08+.08
        if y<-.45 and zz<.62: continue
        blob(random.uniform(.17,.26),hr,(x*.98,y*.92+.05,zz),.06,2,3,seed=i)
    brow('#170f14'); stick(b,'smileypink',(.52,-4,-1.55),(0,1,0),.52,10,off=.03); bust('nikhil')
def f_sneha():
    h,b=head(S2,TEAL,eyes='happy',mouth='open'); hr=P('#2a1420',.22,0,.9); shell((1.05,.98,1.14),hr,lambda c:c.z>.5-.35*(c.x*.4) or (c.y>-.1 and c.z>-.35),.1); blob((.42,.42,.38),hr,(.1,.1,1.42),.05,2); ring(.27,.08,P(PINK,.3),(.08,.08,1.15)); brow('#2a1420'); er=P(YELLOW,.15,1,0); [ring(.13,.035,er,(s*1.06,-.02,-.42),(math.pi/2,0,.4)) for s in (-1,1)]; stick(b,'chilli',(-.5,-4,-1.5),(0,1,0),.62,-8,off=.03); bust('sneha',yaw=-8,roll=6)
def f_arjun():
    h,b=head(S1,CORAL); hr=P('#140d16',.3); shell((1.03,.96,1.09),hr,lambda c:c.y>-.25 and -.25<c.z<.5,.05); cp=P(VIOLET,.3,0,.6); c=shell((1.10,1.04,1.20),cp,lambda q:q.z>.40,.09,sub=6); blob(.09,P(MINT,.3),(0,0,1.33)); o=[(.98*math.cos(a),-.62*math.sin(a)-.72) for a in [math.pi*i/24 for i in range(25)]]; br=slab(o,.1,P(MINT,.3,0,.6),(0,-.02,.50),.04,(.16,0,0)); brow('#140d16'); stick(c,'tindi_kn',(0,-4,.83),(0,1,-.05),.92,0,off=.03,relax=6); stick(b,'barcode',(-.55,-4,-1.55),(0,1,0),.55,-6,off=.03); bust('arjun',yaw=14)
def f_rohan():
    h,b=head(S4,PERI,mouth='smirk'); hr=P('#3a1d12',.3,0,.6); shell((1.05,.98,1.16),hr,lambda c:c.z>.46 or (c.y>.0 and c.z>-.35),.12,amp=.16,seed=4); hp=P(YELLOW,.22,0,.9); tube([(-1.12,0,-.05),(-1.05,0,.75),(-.6,0,1.28),(0,0,1.42),(.6,0,1.28),(1.05,0,.75),(1.12,0,-.05)],.10,hp); [ (lathe([(0,-.12),(.32,-.12),(.38,-.04),(.38,.08),(.32,.16),(0,.16)],hp,48,(s*1.12,0,-.08)).__setattr__('rotation_euler',(0,s*math.pi/2,0)), ring(.27,.1,P(INK,.5),(s*1.0,0,-.08),(0,math.pi/2,0),40)) for s in (-1,1)]; brow('#3a1d12'); stick(b,'smileymint',(.5,-4,-1.55),(0,1,0),.56,10,off=.03); bust('rohan',yaw=12,roll=-7)
def f_divya():
    h,b=head(S3,ORCHID); hr=P('#160d18',.22,0,.9); shell((1.05,.98,1.14),hr,lambda c:c.z>.44+.3*abs(c.x+.05) or (c.y>-.05 and c.z>-.5),.1); [blob((.25-.012*i,.22-.01*i,.2),hr,(1.02+.05*math.sin(i*1.2),-.28-.05*i,-.35-.25*i)) for i in range(6)]; ring(.13,.06,P(PINK,.3),(1.0,-.55,-1.72)); fl=P('#fffaf0',.4); [blob((.13,.06,.13),fl,(.72+.16*math.cos(a),-.62+.05,.78+.16*math.sin(a))) for a in [i*2*math.pi/5 for i in range(5)]]; blob(.09,P(YELLOW,.3),(.72,-.68,.78)); brow('#160d18'); stick(b,'heart',(-.55,-4,-1.5),(0,1,0),.5,-10,off=.03); bust('divya',yaw=-12,roll=5)
def f_you():
    h,b=head('#8df0a0','#5a38ee',mouth='open'); tube([(0,0,1.0),(.02,0,1.3),(.0,0,1.5)],.05,P('#1f9d57',.4)); lm=P('#2fbf62',.35,0,.7); leaf(.7,.24,lm,(0,0,1.45),(0,-.5,-.2),.2); leaf(.62,.22,lm,(0,0,1.45),(0,-.55,2.9),.2); stick(h,'smiley',(.62,-3,.55),(0,1,0),.34,16,off=.03) if 0 else None; stick(b,'tag',(-.5,-4,-1.5),(0,1,0),.55,-8,off=.03); bust('you')
def plateguy(mood):
    st=STEEL('#e9eaef',.2,False); p=plate_(1.75,st); pl=P({'hungry':YELLOW,'lonely':PERI,'lost':ORCHID}[mood],.28,0,.8); f=lathe([(0,.10),(1.2,.10),(1.34,.05),(1.34,.02),(0,.02)],pl,96); 
    for o in (p,f): o.rotation_euler=(math.pi/2,0,0)
    blk=P('#120c1c',.08,0,1); wh=P('#ffffff',.15,0,.9); y=-.16
    if mood=='lost': [tube([(s*.42-.16,y-.03,.38-.16*q),(s*.42+.16,y-.03,.38+.16*q)],.055,blk) for s in (-1,1) for q in (-1,1)]
    else: [(blob((.27,.14,.32),wh,(s*.42,y,.36)),blob((.13,.08,.17),blk,(s*.42+(.05 if mood=='hungry' else -.02),y-.115,.38 if mood=='hungry' else .24)),blob(.04,wh,(s*.42+.09,y-.185,.45 if mood=='hungry' else .30),sub=2)) for s in (-1,1)]
    if mood=='hungry': blob((.52,.10,.36),P('#3a0a1c',.3),(0,y+.02,-.38)); blob((.32,.08,.18),P(PINK,.25,0,.8),(0,y-.05,-.54)); box((.6,.08,.12),wh,(0,y-.06,-.14),.04)
    elif mood=='lonely': tube([(-.24,y-.03,-.42),(0,y-.05,-.28),(.24,y-.03,-.42)],.055,blk); blob((.09,.05,.14),P('#bfe9ff',.05,0,1),(.72,y-.02,.02))
    else: tube([(-.4,y-.03,-.38),(-.2,y-.04,-.28),(0,y-.04,-.38),(.2,y-.04,-.28),(.4,y-.03,-.38)],.055,blk)
    lm=P(INK,.3,0,.7); sh=P(CORAL,.25,0,.8)
    for s in (-1,1): tube([(s*.45,0,-1.6),(s*.5,0,-2.0),(s*.5,-.02,-2.35)],.09,lm); blob((.26,.4,.18),sh,(s*.55,-.16,-2.45))
    up=mood!='lonely'; hz=.95 if up else -1.0
    fk=STEEL('#f2f3f6',.15,False); LX,RX=-2.35,2.35
    tube([(-1.65,0,-.2),(-2.1,-.05,-.35 if up else -.5),(LX,-.1,hz-.55 if up else hz)],.09,lm); tube([(1.65,0,-.2),(2.1,-.05,-.35 if up else -.5),(RX,-.1,hz-.55 if up else hz)],.09,lm); g=P('#ffffff',.4,0,.4); hzz=hz-.5 if up else hz-.05; [blob((.23,.2,.22),g,(x,-.1,hzz),.05) for x in (LX,RX)]
    d=1 if up else -1
    tube([(LX,-.14,hzz-.5*d),(LX,-.14,hzz+.95*d)],.07,fk); [tube([(LX,-.14,hzz+.9*d),(LX+x,-.14,hzz+1.1*d),(LX+x,-.14,hzz+1.55*d)],.05,fk) for x in (-.2,0,.2)]
    tube([(RX,-.14,hzz-.5*d),(RX,-.14,hzz+1.0*d)],.07,fk); blob((.27,.09,.38),fk,(RX,-.14,hzz+1.3*d))
    stick([p,f],{'hungry':'hungry','lonely':'oh','lost':'lost'}[mood],(1.02,-4,-1.02),(0,1,0),1.0,-14,off=.05,lift=.08); stick([p,f],{'hungry':'burstpink','lonely':'heart','lost':'pin'}[mood],(-1.2,-4,.98),(0,1,0),.62,-12,off=.05)
    shoot(OUT,-6,-10,0,10,**K)
def plate_(R,mat): return lathe([(0,0),(R*.78,0),(R*.88,.06),(R*.97,.2),(R*1.02,.22),(R*1.03,.18),(R*.9,-.08),(R*.75,-.1),(0,-.1)],mat,128)
def plate_hungry(): plateguy('hungry')
def plate_lonely(): plateguy('lonely')
def plate_lost(): plateguy('lost')
def mood(c,kind,st):
    b=blob((1.1,.8,1.05),P(c,.22,0,.9,.1),sub=5); blk=P('#120c1c',.08,0,1)
    if kind=='loved':
        o=[]; 
        for i in range(40): t=2*math.pi*i/40; o.append((16*math.sin(t)**3*.0165,(13*math.cos(t)-5*math.cos(2*t)-2*math.cos(3*t)-math.cos(4*t))*.0165))
        [slab(o,.12,P(PINK,.12,0,1),(s*.42,-.80,.26),.022,(math.pi/2-.12,0,s*.35)) for s in (-1,1)]; m=blob((.42,.12,.28),P('#3a0a1c',.3),(0,-.72,-.36)); blob((.27,.08,.13),P(PINK,.3),(0,-.80,-.48))
    else:
        [blob((.11,.07,.17),blk,(s*.36,-.745,.2)) for s in (-1,1)]
        if kind=='fine': tube([(-.34,-.745,-.32),(0,-.78,-.34),(.34,-.74,-.30)],.055,blk)
        else: tube([(-.34,-.70,-.46),(0,-.77,-.28),(.34,-.70,-.46)],.055,blk); [tube([(s*.54,-.70,.50),(s*.22,-.80,.38)],.05,blk) for s in (-1,1)]
    stick(b,st,(-.42,-3,.74),(0,1,0),.46,-14,off=.04,lift=.05); shoot(OUT,-8,8 if kind!='no' else -8,0,10,**K)
def m_loved(): mood(YELLOW,'loved','thumb')
def m_fine(): mood(MINT,'fine','barcode')
def m_no(): mood(TEAL,'no','oh')
def rrect(w,h,r,n=10): return [(sx*(w/2-r)+r*math.cos(a0+i*math.pi/2/n),sy*(h/2-r)+r*math.sin(a0+i*math.pi/2/n)) for sx,sy,a0 in ((1,1,0),(-1,1,math.pi/2),(-1,-1,math.pi),(1,-1,1.5*math.pi)) for i in range(n+1)]
def ask():
    o=rrect(4,3,.95); i=o.index(min(o,key=lambda p:abs(p[0]-1.05)+abs(p[1]+1.5))) ; k=[j for j,p in enumerate(o) if p[1]<-1.49 and p[0]<0][-1]; o=o[:k+1]+[(-.95,-1.52),(-1.25,-2.35),(-.05,-1.5)]+o[k+1:]
    b=slab(o,.95,P(PINK,.24,0,.9),(0,0,0),.22,(math.pi/2,0,0),6); text3d('?',2.5,.16,.05,P('#fffaf0',.2,0,.9),(-.1,-.62,.1),(math.pi/2,0,0))
    stick(b,'smiley',(1.3,-4,.75),(0,1,0),.95,12,off=.04); stick(b,'barcode',(-1.35,-4,-.72),(0,1,0),.85,-8,off=.04,lift=.12); stick(b,'stripes',(1.05,-4,-.98),(0,1,0),1.2,-10,off=.04); stick(b,'burstviolet',(-1.3,-4,.85),(0,1,0),.8,-10,off=.05); shoot(OUT,-9,-22,0,16,**K)
def lists():
    st=STEEL('#eceef3',.16); z=0; T=[]
    for i,c in enumerate((VIOLET,CORAL,TEAL)):
        pr=[(0,z),(1.2,z),(1.34,z+.08),(1.36,z+.2),(1.36,z+.92),(1.3,z+1.0),(0,z+1.0)]; T.append(lathe(pr,P(c,.24,0,.9))); ring(1.37,.05,st,(0,0,z+.98)); z+=1.02
    lathe([(0,z),(1.36,z),(1.36,z+.12),(1.2,z+.3),(.4,z+.42),(0,z+.43)],st); blob((.2,.2,.14),P(YELLOW,.2,0,.9),(0,0,z+.52))
    for s in (-1,1): box((.1,.42,z+.4),st,(s*1.47,0,(z+.2)/2),.04)
    tube([(-1.47,0,z+.3),(-1.4,0,z+.95),(-.8,0,z+1.2),(.8,0,z+1.2),(1.4,0,z+.95),(1.47,0,z+.3)],.075,st); tube([(-.62,0,z+1.21),(0,0,z+1.23),(.62,0,z+1.21)],.16,P(PINK,.3,0,.7))
    c=[(1.36,0),(1.36,3.1)]; wrap(c,'oota_kn',2.52,1.05,-100,off=.03,roll=-4); wrap(c,'smiley',1.5,.72,-122,off=.03,roll=-8); wrap(c,'parcel',1.5,1.1,-70,off=.03,roll=5); wrap(c,'tindi_kn',.5,1.0,-92,off=.03,roll=-3); wrap(c,'barcode',.48,.5,-42,off=.03,roll=7); wrap(c,'burstpink',2.4,.58,-48,off=.04,roll=12); wrap(c,'heart',.52,.4,-140,off=.04,roll=-12); shoot(OUT,-12,0,0,20,**K)
def reelmat(names,bg):
    from PIL import Image
    W=256; im=Image.new('RGB',(W,W*len(names)),bg)
    for i,n in enumerate(names):
        a=Image.open(f'{HERE}/out320/{n}.png').convert('RGBA').resize((216,216)); im.paste(a,(20,i*W+20),a)
    p=f'/tmp/reel_{names[0]}.png'; im.save(p); return imgmat('x',.25,.8,path=p)[0]
def machine(front):
    bd=P(VIOLET,.24,0,.9); b=box((4.4,2.2,3.5),bd,(0,0,1.75),.42,seg=8); W=[(-1.18,1.12),(0,1.12),(1.18,1.12)]; cut=[]
    for x,w in W: c=box((w,6 if front else 1.6,1.72),bd,(x,0 if front else -1.0,2.08),.12); cut.append(c); m=b.modifiers.new('b','BOOLEAN'); m.object=c; m.operation='DIFFERENCE'; m.solver='EXACT'
    bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get(); me=bpy.data.meshes.new_from_object(b.evaluated_get(dg)); b.modifiers.clear(); b.data=me; me.set_sharp_from_angle(angle=math.radians(35))
    for c in cut: obs.remove(c); bpy.data.objects.remove(c)
    tr=P(YELLOW,.18,0,1); 
    for x,w in W:
        pts=rrect(w+.06,1.78,.16,4); tube([(x+a,-1.10,2.08+c) for a,c in pts],.055,tr,cyc=True,res=4)
        if not front:
            m=reelmat({-1.18:['dosa','latte','burger','idli','sundae','filter'],0:['filter','biryani','croissant','pizza','chaat','latte'],1.18:['cake','iced','dosa','meals','beer','burger']}[x],'#eef3ff'); V=[];F=[];uv=[];n=96;R=1.02
            for i in range(n+1):
                a=2*math.pi*i/n
                for s in (-1,1): V.append((x+s*.52,-.12-R*math.cos(a),2.08+R*math.sin(a))); uv.append((.5+s*.5,(i/n+.083)%1.0001 if i<n else 1.083))
            for i in range(n): F.append((2*i,2*i+1,2*i+3,2*i+2))
            o=mesh('reel',V,F,m,angle=180,uv=uv); u=o.data.uv_layers[0].data
            for pol in o.data.polygons:
                q=[]; 
                for li in pol.loop_indices: vi=o.data.loops[li].vertex_index; q.append((li,(vi//2)/n+.083))
                for li,v in q: u[li].uv=(u[li].uv[0],v)
            for nn in o.data.materials[0].node_tree.nodes:
                if nn.type=='TEX_IMAGE': nn.extension='REPEAT'
    dk=P(INK,.4,0,.4); box((2.6,.3,.34),P(PINK,.25,0,.9),(-.35,-1.08,.66),.13); box((2.1,.3,.1),dk,(-.35,-1.16,.67),.04)
    lathe([(0,0),(.52,0),(.56,.06),(.56,.3),(.5,.36),(0,.36)],P(PINK,.25,0,.9),at=(2.15,-.2,1.6)).rotation_euler=(0,math.pi/2,0); tube([(2.5,-.2,1.6),(2.85,-.25,2.1),(2.95,-.3,3.15)],.1,STEEL('#f2f3f6',.15,False)); blob(.34,P(MINT,.12,0,1),(2.95,-.3,3.4)); 
    for x in (-1.6,1.6): lathe([(0,-.14),(.3,-.14),(.34,0),(0,.05)],dk,32,(x,-.6,0)); lathe([(0,-.14),(.3,-.14),(.34,0),(0,.05)],dk,32,(x,.6,0))
    stick(b,'pick',(-.55,-4,3.24),(0,1,0),1.5,-2,off=.03) if 0 else None
    text3d('tindi',.0,.05,.02,tr,(0,-1.12,3.2),(math.pi/2,0,0)) if 0 else None
    stick(b,'smileypink' if 0 else 'smiley',(1.62,-4,.68),(0,1,0),.74,12,off=.04); stick(b,'barmint',(-1.86,-4,.66),(0,1,0),.42,-6,off=.03) 
    # a lit sign on the roof
    box((3.0,.5,.8),P(PINK,.24,0,.9),(0,-.35,3.86),.24,seg=6); text3d('tindi',.74,.05,.015,P('#fffaf0',.2,0,.9,emit=.25),(0,-.64,3.88),(math.pi/2,0,0)); 
    stick(b,'tindi_kn',(0,0,8),(0,0,-1),.9,12,up=(0,1,0),off=.03) if not front else None
    if not front: stick(b,'stripes',(-8,-.1,1.2),(1,0,0),1.7,-8,off=.03); stick(b,'burstpink',(-8,.15,2.5),(1,0,0),.9,10,off=.03); shoot(OUT,-7,24,0,20,**K)
    else: shoot(OUT,0,0,0,4,**K)
def pick(): machine(False)
def pickfront(): machine(True)
def tree3():
    g=FOOD([(.3,'#2fae66'),(.7,'#8df0a0')],2,.5,.5,.2,.2,bscale=8); [blob(r,g,p,.16,2.6,4,seed=i) for i,(r,p) in enumerate(((.85,(0,0,1.6)),(.6,(-.62,-.1,1.25)),(.62,(.62,-.05,1.3)),(.5,(.1,-.45,1.15)),(.5,(.05,0,2.2))))]; lathe([(0,0),(.26,0),(.17,.3),(.15,1.2),(0,1.2)],P('#a9683c',.5)); shoot(OUT,0,0,0,28,**K)
def logo():
    x=0; L=[]; 
    for ch,c,r,w in (('t',PINK,-8,1.02),('i',TEAL,5,.62),('n',VIOLET,-4,1.3),('d',CORAL,6,1.34),('i','#1fbf6c',-7,.6)):
        o=text3d(ch,2.6,.28,.065,P(c,.2,0,1),(0,0,0),(math.pi/2,0,0)); cu=o.data; cu.offset=-.065; cu.align_x='LEFT'; cu.align_y='BOTTOM_BASELINE'; bpy.context.view_layer.update(); bb=[Vector(q) for q in o.bound_box]; x0,x1=min(q.x for q in bb),max(q.x for q in bb); o.rotation_euler=(math.pi/2,math.radians(r),0); o.location=(x-x0,-.05*len(L)%.1,0); x+=x1-x0+.05; L.append(o)
    stick(L[3:4],'smiley',(L[3].location.x+.72,-5,.70),(0,1,0),.0) if 0 else None
    stick(L,'smiley',(x-.2,-5,1.75),(0,1,0),.62,14,off=.04) if 0 else None
    shoot(OUT,0,0,0,8,**K)
def buzz():
    """a megaphone: what people are shouting about outside Tindi"""
    bd=P(VIOLET,.24,0,.9); mt=P(MINT,.22,0,.9); H=[(.34,0),(.42,.08),(.55,.7),(.95,1.55),(1.5,2.15),(1.62,2.22),(1.6,2.32),(1.46,2.28),(.85,1.6),(.4,.75),(0,.6)]
    h=lathe(H,bd); r=ring(1.58,.09,P(YELLOW,.2,0,1),(0,0,2.26)); b=lathe([(0,-1.0),(.5,-1.0),(.62,-.9),(.62,-.1),(.5,0),(0,0)],mt); k=lathe([(0,-1.22),(.26,-1.22),(.32,-1.14),(.32,-1.0),(0,-1.0)],P(PINK,.25,0,.9))
    c=lathe([(0,.9),(.36,.9),(.44,1.0),(.36,1.5),(0,1.66)],P(PINK,.2,0,1))
    hd=[tube([(.5,0,-.75),(1.2,0,-.85),(1.45,0,-.5),(1.2,0,-.12),(.5,0,-.2)],.15,P(CORAL,.25,0,.9))]
    all_=[h,r,b,k,c]+hd
    wrap(H,'burstpink',1.5,1.0,-100,off=.05,roll=100); wrap(H,'smiley',.72,.5,-85,off=.05,roll=100); wrap([(.62,-1),(.62,0)],'barmint' if 0 else 'tindi_kn',-.48,.62,-90,off=.03,roll=90)
    bpy.context.view_layer.update(); R_=Matrix.Rotation(math.radians(-16),4,'Z')@Matrix.Rotation(math.radians(86),4,'Y')
    for o in obs: o.matrix_world=R_@o.matrix_world
    shoot(OUT,-22,0,0,14,**K)
# ---- progress: a stack of plates that grows with your level, and seven bottle-cap badges
def stack_(n):
    cs=[(CORAL,'#ffd9c4'),(TEAL,'#d6f3fb'),(YELLOW,'#fff3c4'),(VIOLET,'#d9ceff'),(PINK,'#ffd3e4')][:n]; z=0; rnd=random.Random(7); objs=[]
    for i,(c,f) in enumerate(cs):
        a=rnd.uniform(-.09,.09); r=1.86-.10*i; off=(a,rnd.uniform(-.05,.05),z)
        objs.append(lathe([(0,0),(r*.5,0),(r*.58,.05),(r*.86,.30),(r,.44),(r*1.02,.50),(r*.98,.53),(r*.84,.42),(r*.56,.20),(0,.18)],P(c,.2,0,1),128,off)); lathe([(0,.195),(r*.55,.215),(r*.55,.18),(0,.17)],P(f,.25,0,.8),96,off); z+=.33
    # something left to eat on top
    zz=z-.10; g=FOOD([(.3,'#e8a23a'),(.55,'#f6c65a'),(.75,'#c8742a')],2.6,.4,.25)
    ring(.42,.23,g,(-.25,-.05,zz+.18+.05)); blob((.36,.36,.26),P('#fffaf0',.35,0,.4,.2),(.52,-.18,zz+.24)); leaf(.5,.14,P('#2fbf62',.35,0,.7),(.15,-.5,zz+.15),(0,-.2,.5),.2)
    shoot(OUT,-7,0,0,30 if n<4 else 24,**K)
def plates1(): stack_(1)
def plates2(): stack_(2)
def plates3(): stack_(3)
def plates4(): stack_(4)
def plates5(): stack_(5)
def cap(c,face):
    N=21; o=[]
    for i in range(N*14):
        a=2*math.pi*i/(N*14); r=2.03+.075*math.cos(a*N); o.append((r*math.cos(a),r*math.sin(a)))
    b=slab(o,.62,P(c,.2,0,1),(0,.2,0),.055,(math.pi/2,0,0),4)
    f=lathe([(0,0),(1.62,0),(1.70,.03),(1.74,.09),(1.66,.10),(1.60,.05),(0,.05)],P(face,.26,0,.8),128); f.rotation_euler=(math.pi/2,0,0); f.location=(0,-.10,0)
    return b,f
def badge(**k): a=dict(roll=-6,yaw=-14,elev=9,pad=1.03); a.update(k); a.update(K); shoot(OUT,**a)
def heart_(s): return [(16*math.sin(t)**3*s,(13*math.cos(t)-5*math.cos(2*t)-2*math.cos(3*t)-math.cos(4*t))*s) for t in [2*math.pi*i/64 for i in range(64)]]
def star_(R,r,n=5,k=5):
    o=[(( R if i%2==0 else r)*math.sin(math.pi*i/n),(R if i%2==0 else r)*math.cos(math.pi*i/n)) for i in range(2*n)]; return o
def b_coffee():
    cap(CORAL,'#ffe3cf'); st=STEEL('#eceef3',.16); lathe([(0,0),(.95,0),(1.08,.08),(1.12,.42),(1.2,.46),(1.18,.5),(1.05,.48),(1.0,.12),(0,.1)],st,at=(0,-.95,-1.28)); lathe([(0,0),(.52,0),(.56,.05),(.72,1.35),(.84,1.40),(.82,1.45),(.68,1.42),(.66,1.36),(0,1.34)],st,at=(0,-.95,-1.1)); fo=FOOD([(.35,'#c98a4f'),(.6,'#f3d9b0')],5,.5,.5,.1); lathe([(0,.16),(.3,.17),(.62,.06),(.68,-.02),(0,-.02)],fo,at=(0,-.95,.27),wob=.1); badge()
def b_breakfast():
    cap(YELLOW,'#fff4c8'); w=P('#fffaf0',.4,0,.35,.25); blob((.92,.92,.42),w,(-.35,-.75,-.55),.03,2); blob((.88,.88,.40),w,(.42,-1.0,-.12),.03,2,seed=3); v=FOOD([(.3,'#b8651f'),(.55,'#e39a3c'),(.75,'#8f4715')],3,.5,.5); r=ring(.46,.27,v,(-.42,-1.1,.42),(1.0,.2,0)); leaf(.6,.17,P('#2fbf62',.35,0,.7),(.4,-1.2,.32),(.2,-.4,.3),.2); badge()
def b_scout():
    cap(TEAL,'#d8f4fa'); p=P(PINK,.18,0,1); o=lathe([(0,-1.35),(.10,-1.28),(.34,-.75),(.78,-.02),(.90,.45),(.72,.98),(.36,1.24),(0,1.32)],p,96,(0,-.85,0)); blob((.36,.12,.36),P('#ffffff',.2,0,.8),(0,-1.70,.46)); 
    for i,(x,z) in enumerate(((-1.05,-.85),(-.62,-1.12),(.62,-1.12),(1.05,-.85))): blob((.13,.06,.13),P(VIOLET,.25,0,.8),(x,-.22,z))
    badge()
def b_hero():
    cap(PINK,'#ffdbe8'); m=P('#ff4d6d',.16,0,1); V=[];F=[];H=heart_(.078);n=len(H);L=[(0.0,.52),(.3,.51),(.55,.46),(.75,.36),(.9,.21),(.98,.07),(1,0),(.98,-.1)]
    for k,d in L: V+=[(x*k,-d,.16*(1-k)+z*k) for x,z in H]
    for a in range(len(L)-1): F+=[(a*n+i,a*n+(i+1)%n,(a+1)*n+(i+1)%n,(a+1)*n+i) for i in range(n)]
    h=mesh('heart',V,F,m,angle=70); h.location=(0,-.38,.10); stick(h,'smiley',(.02,-5,.12),(0,1,0),.95,-8,off=.04); badge()
def b_gem():
    cap(VIOLET,'#ded5ff'); m=P('#38d6c4',.05,0,1); n,l,b=nodes(m); b.inputs['Emission Color'].default_value=hexc('#38d6c4'); b.inputs['Emission Strength'].default_value=.12
    V=[];F=[];S=8; lv=[(.62,.78),(1.12,.36),(0,-1.18)]
    for r,z in lv[:2]:
        for i in range(S): a=2*math.pi*(i+.5)/S; V.append((r*math.cos(a),r*math.sin(a)*.62,z))
    V.append((0,0,lv[2][1])); V.append((0,0,.80))
    for i in range(S): j=(i+1)%S; F+= [(i,S+i,S+j,j),(S+i,2*S,S+j),(2*S+1,i,j)]
    o=mesh('gem',V,F,m,smooth=False); o.location=(0,-.95,.05); o.modifiers.new('b','BEVEL').width=.03
    wh=P('#ffffff',.2,0,.8,emit=.4); [slab(star_(R,R*.3,4),.08,wh,(x,-1.75,z),.02,(math.pi/2,0,0)) for x,z,R in ((.98,.95,.34),(-.92,-.52,.24))]; badge()
def b_first():
    cap('#1fbf6c','#d9f7de'); st=STEEL('#f1f2f6',.14,False); lathe([(1.18,0),(1.2,.05),(1.12,.42),(.86,.82),(.44,1.06),(0,1.13)],st,128,(0,-.95,-.52)); lathe([(0,0),(1.42,0),(1.5,.06),(1.46,.12),(0,.12)],P(CORAL,.2,0,1),128,(0,-.95,-.68)); blob((.17,.17,.17),P(YELLOW,.15,0,1),(0,-.95,.74)); wh=P('#ffffff',.2,0,.8,emit=.4); [slab(star_(R,R*.3,4),.08,wh,(x,-1.0,z),.02,(math.pi/2,0,0)) for x,z,R in ((1.0,.88,.36),(-.98,.72,.24))]; badge()
def b_taste():
    cap('#5f83e6','#dbe5ff'); g=P('#ffc531',.14,.35,1); blob((.52,.20,.70),g,(-.42,-.72,.62),rot=(0,-.5,0)); blob((.40,.10,.56),P('#ffe08a',.2,.2,1),(-.42,-.86,.62),rot=(0,-.5,0)); tube([(-.15,-.72,.12),(.28,-.74,-.62),(.62,-.72,-1.22)],.12,g,taper=[.8,1,1.25]); slab(star_(.62,.29),.26,P(PINK,.18,0,1),(.72,-.72,.55),.08,(math.pi/2,0,0),5); badge()
