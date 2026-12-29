from kit import *
def steel(): return STEEL()
def katori(at,fill,s=1,mat=None):
    pr=[(0,.0),(.3,.0),(.44,.08),(.5,.4),(.55,.44,1),(.52,.46),(.46,.42),(.4,.12),(0,.1)]
    o=lathe([(r*s,z*s,*h) for r,z,*h in pr],mat or steel(),64,at); f=lathe([(.46*s,.33*s),(.3*s,.36*s),(0,.38*s)],fill,48,at,wob=.05); return o,f
def plate(R,mat,z=0,lip=.22):
    return lathe([(0,z),(R*.78,z),(R*.88,z+.05),(R*.97,z+lip),(R*1.02,z+lip+.03),(R*1.03,z+lip-.02),(R*.9,z-.06),(R*.75,z-.09),(0,z-.09)],mat,128)
GREENCH=lambda:FOOD([(.35,'#5c9a2e'),(.65,'#a9cf5a')],9,.5,.5)
REDCH=lambda:FOOD([(.35,'#c23a16'),(.65,'#f07a2a')],8,.35,.5)
def ragi(): return FOOD([(.3,'#e8a23a'),(.5,'#f6c65a'),(.68,'#b7611c')],2.6,.42,.25)
def dosa():
    p=plate(2.05,steel()); 
    m=FOOD([(.3,'#8f3d0c'),(.42,'#d97a18'),(.55,'#f6b53c'),(.75,'#ffdc80')],1.5,.38,.35,.12,.35,stretch=(1,2.6,2.6),bscale=7)
    V=[];F=[];nu,nv=90,60;L=4.1
    for j in range(nv+1):
        t=j/nv; x=(t-.5)*L
        for i in range(nu+1):
            a=i/nu*2*math.pi*1.62; r=(.44+.055*a/1.0*.62)*(1+.10*(t-.5)); e=.16*noise.noise(Vector((a*.9,1.7 if t<.5 else 8,0))); xx=x+(e*(1 if t<.03 else 0)-e*(1 if t>.97 else 0)); r*=1+.02*noise.noise(Vector((a*2,x*2,3)))
            V.append((xx,r*math.cos(a+2.3),r*math.sin(a+2.3)))
    for j in range(nv):
        for i in range(nu): k=j*(nu+1)+i; F.append((k,k+1,k+nu+2,k+nu+1))
    d=mesh('d',V,F,m,angle=180); md=d.modifiers.new('s','SOLIDIFY'); md.thickness=.045; d.location=(.1,.45,.78); d.rotation_euler=(0,0,.5); d.scale=(1,1.12,.92)
    pot=FOOD([(.35,'#f2c53a'),(.7,'#ffe27a')],4,.55,.7); 
    for i in range(7): blob(.2,pot,(-1.78+random.uniform(-.1,.1),-.58+random.uniform(-.25,.25),.72+random.uniform(-.25,.2)),.35,2,3,seed=i)
    for i in range(4): blob(.055,P('#3f9b3a'),(-1.96,-.68+random.uniform(-.25,.25),.75+random.uniform(-.2,.25)),sub=2)
    katori((-.35,-1.2,.06),GREENCH(),1.1); katori((.95,-.95,.06),REDCH(),1.1)
    for a in range(5): blob(.045,P(INK,.3),(-.35+random.uniform(-.25,.25),-1.2+random.uniform(-.25,.25),.48),sub=2)
    leaf(.36,.09,P('#2f8f3a',.4),(-.4,-1.25,.5),(0,0,.5))
    stick(d,'crispy',(.4,-1.75,1.75),(-.35,.8,-.6),1.35,0,lift=.1,relax=8,off=.03); stick(d,'smileypink',(-.75,-2.2,1.9),(-.35,.8,-.6),.68,12)
    stick(d,'bisi_kn',(1.62,-1.2,1.75),(-.35,.8,-.6),.95,6,lift=.05,relax=8,off=.03); shoot(OUT,-8,0,0,36,**K)
def idli():
    p=plate(2.05,steel()); w=lambda:FOOD([(.3,'#f4efe2'),(.7,'#fffdf4')],6,.55,.25,.5,.1,bscale=22,dist=.03)
    I=[(0,-.3),(.6,-.26),(1.0,-.04),(1.04,.03),(.98,.1),(.6,.33),(0,.42)]
    a=lathe(I,w(),96,(-.82,.1,.32),wob=.03); b=lathe(I,w(),96,(.9,.25,.32),wob=.03); c=lathe(I,w(),96,(.05,.3,.95),wob=.03); c.rotation_euler=(.1,.05,0)
    sm=GREENCH(); ch=lathe([(.0,.16),(.42,.12),(.62,.02),(.6,-.06),(.0,.0)],sm,64,(.05,.25,1.33),wob=.5,ws=1.6)
    for i in range(8): blob(.05,P(INK,.3),(.05+random.uniform(-.35,.35),.1+random.uniform(-.25,.35),1.48-random.random()*.04),sub=2)
    leaf(.5,.12,P('#2f8f3a',.4),(-.05,.2,1.5),(0,-.1,.9)); leaf(.4,.1,P('#2f8f3a',.4),(.1,.3,1.5),(0,-.1,-.6))
    v=FOOD([(.3,'#7a3a10'),(.55,'#c4731f'),(.75,'#e6a03c')],4,.5,.6); d=ring(.52,.33,v,(1.5,-.92,.42),(.15,-.25,0)); 
    katori((-.55,-1.4,.05),REDCH(),1.05)
    stick(a,'smileymint',(-.05,-2,.85),(0,1,-.3),.01) if 0 else None
    stick(c,'smileypink',(-.1,-2,1.5),(.0,1,-.35),.52,-10,off=.06,relax=12); stick(a,'fresh',(-1.0,-2,1.0),(0,1,-.33),.8,-6,off=.06,relax=14); stick(p,'tag',(.5,-1.6,3),(0,0,-1),.5,14,up=(0,1,0)); shoot(OUT,9,6,0,30,**K)
def filter():
    D=[(0,0),(.95,0),(1.08,.06),(1.14,.3),(1.16,.72),(1.36,.84),(1.4,.88),(1.34,.9),(1.1,.76),(1.06,.3),(0,.1)]; T_=[(0,0),(.62,0),(.7,.05),(.74,.5),(.8,1.95),(.99,2.1),(1.03,2.14),(.97,2.16),(.74,2.0),(.7,.6),(0,.2)]
    d=lathe(D,STEEL('#e6e7ea',.18)); t=lathe(T_,STEEL('#eceef2',.14),at=(0,0,.12)); cof=FOOD([(.3,'#8a4a1e'),(.7,'#c98a4e')],3,.25,.05)
    lathe([(.78,1.98),(.4,2.0),(0,2.0)],cof,64,(0,0,.12)); fo=FOOD([(.3,'#e9c79a'),(.7,'#fff0d6')],5,.5,.3)
    for i in range(40):
        a=random.random()*6.28; r=.72*math.sqrt(random.random()); blob(random.uniform(.05,.13),fo,(r*math.cos(a),r*math.sin(a),2.13),sub=2)
    lathe([(1.08,.42),(0,.44)],cof,64)
    at=(0,0,.12); wrap(T_,'kaapi',1.12,1.22,-99,at); wrap(T_,'by2',1.72,.6,-52,at,12); wrap(T_,'smiley',.92,.44,-38,at,8); wrap(T_,'burstpink',1.62,.5,-146,at,-14,lift=.05)
    wrap(D,'handle',.42,1.9,-84,off=.02); wrap(D,'kaapi_kn',.44,.55,-150,roll=-6,off=.03); wrap(D,'barcode',.4,.42,-22,roll=7,off=.03,lift=.08)
    shoot(OUT,-13,0,0,30,**K)
def latte():
    C=[(0,.0),(.6,0),(.72,.05),(.8,.18),(1.12,.75),(1.28,1.5),(1.3,1.6),(1.24,1.64),(1.16,1.56),(1.0,.8),(0,.3)]; vio=P(VIOLET,.22,0,.9); lathe(C,vio,at=(0,0,.14)); lathe([(0,0),(.9,0),(1.5,.1),(1.9,.28),(1.95,.32),(1.88,.35),(1.4,.2),(.8,.1),(0,.1)],P(CORAL,.25,0,.8))
    tube([(1.12,0,1.45),(1.62,0,1.55),(1.86,0,1.15),(1.55,0,.72),(1.0,0,.62)],.17,vio)
    m,_=imgmat('latteart',.25); V=[];F=[];uv=[];n=48
    V.append((0,0,1.67));uv.append((.5,.5))
    for i in range(n): a=i/n*2*math.pi; V.append((1.17*math.cos(a),1.17*math.sin(a),1.66)); uv.append((.5+.5*math.cos(a),.5+.5*math.sin(a)))
    F=[(0,i+1,(i+1)%n+1) for i in range(n)]; mesh('la',V,F,m,uv=uv)
    at=(0,0,.14); wrap(C,'swalpa',.98,1.55,-92,at,-5); wrap(C,'heart',1.18,.46,-150,at,-16,lift=.05); wrap(C,'burstrs',.62,.46,-46,at,12); wrap(C,'barmint',1.34,.36,-46,at,-6)
    tube([(-1.35,-1.1,.36),(-.2,-1.45,.42),(.95,-1.3,.40)],.06,STEEL()); blob((.3,.2,.09),STEEL(),(1.15,-1.27,.4),rot=(0,0,.2)); shoot(OUT,-10,0,0,40,**K)
def rice(): return [P('#fff3d6',.5,sss=.3),P('#fffaf0',.5,sss=.3),P('#f8a531',.5),P('#ffc95e',.5)]
def biryani():
    H=[(0,0),(.7,.02),(1.25,.3),(1.5,.85),(1.36,1.35),(1.2,1.52),(1.22,1.62),(1.5,1.74),(1.54,1.8),(1.48,1.84),(1.15,1.66),(0,1.5)]; po=P(CORAL,.25,0,.9); h=lathe(H,po); ring(1.5,.055,STEEL('#ffcf6a',.18),(0,0,1.8)); lathe([(1.22,1.55),(.9,2.2),(.4,2.5),(0,2.58)],P('#f3b452',.6),wob=.06)
    grains(rice(),1500,dome(1.22,1.0,1.66),(.036,.036,.17))
    ck=FOOD([(.3,'#6e2508'),(.55,'#b04a12'),(.75,'#e0832b')],3,.28,.5); l=blob((.5,.44,.72),ck,(.55,-.25,2.75),.16,1.4,5,rot=(.15,.85,.2)); bo=P('#fff6e2',.35); tube([(1.0,-.28,3.1),(1.35,-.3,3.42)],.12,bo); blob(.16,bo,(1.36,-.22,3.52)); blob(.16,bo,(1.46,-.38,3.42))
    e=blob((.4,.4,.48),P('#fffef8',.25,coat=.8,sss=.3),(-.5,-.5,2.5),rot=(.2,-.5,0)); blob((.23,.13,.25),P('#ffb01f',.35,coat=.8),(-.52,-.86,2.55),rot=(.1,-.5,0))
    g=P('#2fa046',.4); [leaf(.42,.14,g,(random.uniform(-.2,.3),random.uniform(-.5,.2),2.68),(random.uniform(-.4,.4),-.5,random.random()*6)) for _ in range(6)]
    on=P('#7a3208',.35); [tube([(x:=random.uniform(-.7,.4),y:=random.uniform(-.6,.4),2.62),(x+.15,y+.1,2.75),(x+.3,y-.02,2.64)],.022,on) for _ in range(10)]
    wrap(H,'biryani',.86,1.55,-95,off=.02); wrap(H,'spicy',1.38,.0,0) if 0 else None; wrap(H,'chilli',1.02,.62,-40,roll=10,off=.03); wrap(H,'burstviolet',.95,.58,-152,roll=-10,off=.03); wrap(H,'barcode',.42,.4,-55,roll=6,off=.02)
    shoot(OUT,-8,0,0,24,**K)
def meals():
    st=steel(); p=plate(2.3,st,lip=.3); lf=FOOD([(.35,'#2e8f45'),(.65,'#58c163')],2,.35,.2,stretch=(1,12,1)); lathe([(0,.05),(1.9,.05),(2.0,.1),(1.9,.02),(0,.02)],lf,96)
    fills=[FOOD([(.3,'#8a2a0c'),(.7,'#d9601c')],5,.25,.3),GREENCH(),FOOD([(.3,'#f4b52a'),(.7,'#ffdf72')],6,.4,.5),P('#fffdf4',.35,coat=.6)]
    for a,f in zip((158,112,66,20),fills): r=1.42; x,y=r*math.cos(math.radians(a)),r*math.sin(math.radians(a)); katori((x,y,.08),f,1.12)
    lathe([(1.0,.05),(.85,.4),(.45,.72),(0,.82)],P('#fff7e4',.6),at=(-.35,-.55,.05),wob=.1); grains([P('#fffdf4',.5,sss=.3),P('#fff4da',.5,sss=.3)],900,dome(1.0,.8,.1,(-.35,-.55)),(.036,.036,.14)); lathe([(.5,-.06),(.45,.04),(0,.1)],fills[0],48,(-.4,-.6,.86),wob=.6,ws=2)
    pp=FOOD([(.35,'#e9a62a'),(.7,'#ffd768')],3,.4,.9,dist=.12); pa=lathe([(0,.04),(.8,.02),(1.0,0),(.8,-.03),(0,-.02)],pp,64,(1.25,-.75,.5),wob=.08,ws=2); pa.rotation_euler=(.35,-.35,0)
    ld=blob(.3,FOOD([(.3,'#e08a1a'),(.7,'#ffc23c')],8,.35,.6),(.55,-1.55,.4),.06,5)
    stick(p,'oota_kn',(-1.5,-1.55,3),(0,0,-1),.72,-38,up=(0,1,0),off=.03); stick(p,'fullplate',(-2.0,.0,3),(0,0,-1),.62,75,up=(0,1,0),off=.03) if 0 else None; stick(pa,'smileymint',(1.35,-.95,3),(0,.15,-1),.8,14,up=(0,1,0),off=.03); shoot(OUT,-8,0,0,48,**K)
def croissant():
    V=[];F=[];nu,nv=48,220; col=[]
    for j in range(nv+1):
        t=j/nv*2-1; a=math.radians(-90+t*98)+math.pi; R=1.35; k=7; s=abs(t)*k/2+.5; fr=s%1; body=(1-abs(t)**2.1)**.62 if abs(t)<1 else 0; r=.86*body*(1+.17*(1-fr)**1.6-.05); cx,cy=R*math.cos(a)*1.12,R*math.sin(a)*1.0; T=Vector((-math.sin(a)*1.12,math.cos(a),0)).normalized(); N=Vector((math.cos(a),math.sin(a),0))
        for i in range(nu):
            b=2*math.pi*i/nu; tw=.22*math.sin(b*1+1); p=Vector((cx,cy,0))+N*r*math.cos(b)*1.02+Vector((0,0,1))*r*math.sin(b)*.86+T*tw*.4*body; V.append(tuple(p)); col.append((1-fr)*.75+.25*max(0,math.sin(b)))
    for j in range(nv):
        for i in range(nu): F.append((j*nu+i,j*nu+(i+1)%nu,(j+1)*nu+(i+1)%nu,(j+1)*nu+i))
    m=P('#e0962f',.3,0,.55,.1); n,l,b=nodes(m); at=n.new('ShaderNodeAttribute'); at.attribute_name='bk'; nz=n.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=2.5; nz.inputs['Detail'].default_value=6; ad=n.new('ShaderNodeMath'); ad.operation='MULTIPLY_ADD'; ad.inputs[1].default_value=.7; rp=n.new('ShaderNodeValToRGB'); e=rp.color_ramp.elements; e.new(.5); 
    for x,(p,c) in zip(e,((.28,'#ffd27a'),(.62,'#e8912a'),(.95,'#9a4510'))): x.position=p; x.color=hexc(c)
    l.new(at.outputs['Fac'],ad.inputs[0]); l.new(nz.outputs[0],ad.inputs[2]); sb=n.new('ShaderNodeMath'); sb.operation='SUBTRACT'; sb.inputs[1].default_value=.2; l.new(ad.outputs[0],sb.inputs[0]); l.new(sb.outputs[0],rp.inputs[0]); l.new(rp.outputs[0],b.inputs['Base Color'])
    tc=n.new('ShaderNodeTexCoord'); nb=n.new('ShaderNodeTexNoise'); nb.inputs['Scale'].default_value=7; bp=n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.18; l.new(tc.outputs['Object'],nb.inputs['Vector']); l.new(nb.outputs[0],bp.inputs['Height']); l.new(bp.outputs[0],b.inputs['Normal'])
    o=mesh('cr',V,F,m,angle=180); ca=o.data.attributes.new('bk','FLOAT','POINT'); ca.data.foreach_set('value',col)
    stick(o,'butter',(.15,1.2,3),(0,0,-1),1.25,-4,up=(0,1,0),lift=.12,off=.05,relax=60); stick(o,'heart',(-1.25,.35,3),(0,0,-1),.62,18,up=(0,1,0),off=.03); stick(o,'barcode',(1.36,.3,3),(0,0,-1),.62,-24,up=(0,1,0),lift=.15,off=.03); shoot(OUT,-10,4,0,56,**K)
def sector(r0,r1,z0,z1,mat,ang=52,bev=.05,at=(0,0,0),n=28):
    o=[(0,0)]+[(r1*math.cos(math.radians(-90-ang/2+ang*i/n)),r1*math.sin(math.radians(-90-ang/2+ang*i/n))) for i in range(n+1)]
    return slab(o,z1-z0,mat,(at[0],at[1],at[2]+(z0+z1)/2),bev,seg=3)
def cake():
    sp=FOOD([(.3,'#e0913c'),(.7,'#ffd27a')],10,.7,.7,bscale=16); cr=P('#fff6ea',.35,sss=.3); fr=P(ORCHID,.25,0,.7,.2)
    a=sector(0,3,0,.55,sp); sector(0,3.04,.52,.78,cr); b=sector(0,3,.76,1.3,sp); f=sector(0,3.12,1.26,1.62,fr,54,.12)
    R=3.05
    for i in range(9): an=math.radians(-90-26+52*i/8); L=random.uniform(.3,.85); tube([(R*math.cos(an),R*math.sin(an),1.5),(R*1.02*math.cos(an),R*1.02*math.sin(an),1.5-L*.6),(R*1.015*math.cos(an),R*1.015*math.sin(an),1.45-L)],.11,fr,taper=[1.2,.95,1.15])
    for i in range(7): t=.75+i*.33; an=math.radians(-90-27); tube([(t*math.cos(an),t*math.sin(an),1.45),(t*math.cos(an)-.03,t*math.sin(an),1.3-random.uniform(.05,.35))],.1,fr)
    q=P('#fffaf0',.35,sss=.3)
    for k in range(5): ring(.36-.07*k,.13-.012*k,q,(0,-2.35,1.72+.14*k))
    ch=P('#d8123e',.12,0,1); blob(.34,ch,(0,-2.35,2.62),.05,1); tube([(0,-2.35,2.9),(.1,-2.3,3.3),(.35,-2.2,3.55)],.03,P('#3d8f3a'))
    for i in range(26): c=random.choice([MINT,YELLOW,TEAL,PINK,VIOLET]); t=random.uniform(.9,2.8); an=math.radians(-90+random.uniform(-20,20)); box((.16,.05,.05),P(c,.3),(t*math.cos(an),t*math.sin(an),1.66),.02,(0,0,random.random()*3),2)
    lathe([(0,-.1),(1.6,-.1),(1.75,0),(1.7,.02),(0,-.02)],P(TEAL,.25,0,.8),at=(0,-1.6,0))
    nl=Vector((math.sin(math.radians(26)),math.cos(math.radians(26)),0)); side=Vector((-math.sin(math.radians(26)),-math.cos(math.radians(26)),0)); n1=Vector((-math.cos(math.radians(26)),math.sin(math.radians(26)),0))
    cpt=side*1.75; stick([a,b],'weekend',cpt+n1*2+Vector((0,0,.3)),-n1,1.7,4,lift=.08,off=.03); stick([a,b],'smileypink',side*2.45+n1*2+Vector((0,0,.92)),-n1,.62,-8,off=.04)
    stick([a,b],'barmint',(.35,-6,.35),(0,1,0),.5,8,off=.04); shoot(OUT,-8,52,0,30,**K)
def scoop(at,r,c,seed):
    m=FOOD([(.3,c[0]),(.7,c[1])],3,.45,.5,.3,.25,bscale=9); o=blob((r,r,r*.95),m,at,.09,2.2,5,seed=seed); 
    lathe([(r*.95,-.12*r),(r*1.12,-.2*r),(r*1.06,-.34*r),(r*.8,-.3*r)],m,64,(at[0],at[1],at[2]-.12*r),wob=.16,ws=2.6); return o
def sundae():
    G=[(0,.02),(.75,.02),(.8,.08),(.3,.2),(.17,.5),(.24,.72),(.8,1.1),(1.25,1.75),(1.42,2.3),(1.5,2.36),(1.44,2.4),(1.34,2.28),(1.16,1.75),(.7,1.18),(0,.95)]; 
    lathe([(0,.98),(.66,1.16),(1.1,1.72),(1.22,2.05),(0,2.05)],P('#ff9ecb',.35,sss=.2)); lathe([(.95,1.5),(1.13,1.75),(1.2,1.95),(1.1,1.9)],P(YELLOW,.3),wob=.02); lathe(G,GLASS('#eef6ff',.10,.75))
    a=scoop((-.58,-.15,2.45),.72,('#e9a9d0','#ffd3ec'),1); b=scoop((.62,-.1,2.45),.72,('#c8b07a','#fff0c4'),2); c=scoop((0,.05,3.2),.74,('#5b2c12','#8a4a22'),3)
    sa=P('#3a1606',.1,0,1); lathe([(0,.8),(.4,.68),(.66,.38),(.72,.12),(.6,.1)],sa,72,(0,.05,3.2),wob=.3,ws=2.2)
    for an,L in ((-120,.55),(-85,.8),(-50,.45),(-20,.7),(200,.7)): x,y=math.cos(math.radians(an)),math.sin(math.radians(an)); tube([(x*.62,y*.62+.05,3.6),(x*.78,y*.78+.05,3.35),(x*.8,y*.8+.05,3.4-L)],.085,sa,taper=[1.2,1,1.25])
    blob(.24,P('#d8123e',.1,0,1),(.02,-.1,4.12)); tube([(0,-.1,4.3),(.1,-.1,4.6),(.32,-.05,4.8)],.025,P('#3d8f3a'))
    wf=P('#e9a84c',.5); 
    for s in (-1,1): w=tube([(s*.55,.5,3.0),(s*1.1,.6,4.5)],.15,wf); [ring(.15,.03,P('#b8701e'),(s*(.55+.55*t),.5+.1*t,3+1.5*t),(0,s*.35,0),24) for t in (.45,.6,.75,.9)]
    wrap(G,'thumb',1.86,.8,-92,off=.02); wrap(G,'burstpink',1.72,.52,-152,roll=-12,off=.03); wrap(G,'smileymint',2.0,.5,-38,roll=12,off=.03)
    for s,x in enumerate((-1,.4,.9)): pass
    shoot(OUT,-10,0,0,20,**K)
def burger():
    bu=FOOD([(.3,'#c4691a'),(.55,'#ea9a35'),(.8,'#ffc463')],1.6,.28,.08,.15,.6); b=lathe([(0,0),(1.4,0),(1.62,.12),(1.66,.32),(1.5,.46),(0,.5)],bu,wob=.02)
    pt=FOOD([(.3,'#3a1608'),(.6,'#6e3014'),(.8,'#8e4520')],6,.35,1,.05,.5,dist=.14); lathe([(0,.5),(1.5,.5),(1.72,.62),(1.74,.82),(1.55,.96),(0,.98)],pt,wob=.05,ws=4)
    ch=P('#ffb21f',.25,0,.7,.1); V=[];F=[];n=40
    for j in range(n+1):
        for i in range(n+1): x,y=(i/n-.5)*3.35,(j/n-.5)*3.35; r=math.hypot(x,y); z=1.03-max(0,r-1.6)*1.25; r2=min(1,1.82/r) if r>1.82 else 1; V.append((x*r2,y*r2,z))
    F=[(j*(n+1)+i,j*(n+1)+i+1,(j+1)*(n+1)+i+1,(j+1)*(n+1)+i) for j in range(n) for i in range(n)]; c=mesh('ch',V,F,ch,angle=180); c.rotation_euler=(0,0,.62); c.modifiers.new('s','SOLIDIFY').thickness=.07
    tm=P('#e2321c',.18,0,.9,.15); lathe([(0,1.06),(1.4,1.06),(1.62,1.12),(1.62,1.2),(1.4,1.26),(0,1.26)],tm,wob=.03)
    V=[];F=[];nr,na=10,240
    for j in range(nr+1):
        r=.9+j/nr*1.0
        for i in range(na): a=2*math.pi*i/na; k=max(0,(r-1.3)/.6); V.append((r*math.cos(a)*(1+.03*math.sin(5*a)),r*math.sin(a),1.36+k*(.13*math.sin(a*17)+.06*math.sin(a*9+1))-k*k*.12))
    F=[(j*na+i,j*na+(i+1)%na,(j+1)*na+(i+1)%na,(j+1)*na+i) for j in range(nr) for i in range(na)]; lt=mesh('l',V,F,FOOD([(.3,'#49a82e'),(.7,'#a6e25a')],2,.35,.2),angle=180); lt.modifiers.new('s','SOLIDIFY').thickness=.03
    t=lathe([(0,1.42),(1.5,1.42),(1.68,1.5),(1.7,1.72),(1.52,2.2),(1.05,2.62),(.5,2.82),(0,2.87)],bu,wob=.02); ss=P('#fff0c8',.4)
    for i in range(62):
        a=random.random()*6.28; k=.08+.86*math.sqrt(random.random()); r=1.35*k; hit=tree([t]).ray_cast(Vector((r*math.cos(a),r*math.sin(a),5)),Vector((0,0,-1))) if i==0 else BT.ray_cast(Vector((r*math.cos(a),r*math.sin(a),5)),Vector((0,0,-1)))
        if i==0: globals()['BT']=tree([t])
        o=blob((.05,.03,.085),ss,hit[0],sub=2); o.rotation_mode='QUATERNION'; q=hit[1].cross(Vector((random.random()-.5,random.random()-.5,.1))).normalized(); o.rotation_quaternion=q.to_track_quat('Z','Y')
    stick(t,'smiley',(-.55,-4,2.25),(0,1,-.12),.95,-10,off=.03); stick(t,'burstviolet',(.78,-4,2.12),(-.12,1,-.12),.72,12,off=.03,lift=.06); stick(b,'stripes',(0,-4,.24),(0,1,0),1.9,0,off=.03); shoot(OUT,-10,0,0,20,**K)
def pizza():
    dg=FOOD([(.3,'#d98a2e'),(.7,'#ffd08a')],2,.5,.2); cs=FOOD([(.32,'#ff9a2a'),(.55,'#ffc63e'),(.8,'#ffe07a')],1.6,.25,.35,.2,.6); s=sector(0,3.35,0,.22,dg,46,.06); c=sector(0,3.2,.2,.42,cs,43,.1)
    for i,(t,sd) in enumerate(((.8,-1),(1.5,-1),(2.2,-1),(1.1,1),(1.9,1),(2.6,1))): a=math.radians(-90+sd*21); L=random.uniform(.25,.75); tube([(t*math.cos(a),t*math.sin(a),.33),(t*math.cos(a)*1.0+sd*.06,t*math.sin(a),.1),(t*math.cos(a)+sd*.06,t*math.sin(a),.05-L)],.1,cs,taper=[1.3,.9,1.25])
    tube([(0,-.1,.33),(0,.05,.1),(0,.05,-.6)],.1,cs,taper=[1.2,.9,1.3])
    tube([(3.35*math.cos(math.radians(-90+a)),3.35*math.sin(math.radians(-90+a)),.28) for a in (-24,-12,0,12,24)],.36,FOOD([(.3,'#b86018'),(.55,'#e89a3c'),(.8,'#ffc878')],2,.4,.25),res=16)
    pe=FOOD([(.3,'#a81c10'),(.7,'#de4426')],6,.25,.3,.1,.7)
    for x,y,r in ((-.02,-1.25,.33),(-.55,-2.05,.36),(.5,-2.25,.4),(-.2,-2.8,.3),(.12,-.62,.0)):
        if r: lathe([(0,.0),(r*.85,.0),(r,.05),(r*.98,.1),(r*.85,.07),(0,.05)],pe,48,(x,y,.42),wob=.05)
    g=P('#2c9440',.35); leaf(.5,.17,g,(-.1,-1.9,.5),(0,-.2,.6)); leaf(.45,.15,g,(.02,-1.75,.5),(0,-.2,2.4)); leaf(.4,.13,g,(.72,-2.85,.5),(0,-.2,1.2)); 
    for i in range(5): blob((.12,.12,.05),P(INK,.2),(random.uniform(-.5,.5),random.uniform(-2.7,-1.6),.45),sub=2)
    stick([c],'slice',(.02,-2.45,3),(0,0,-1),.0) if 0 else None
    cr=obs[-1]
    crust=[o for o in obs if o.type=='CURVE' and o.data.bevel_depth>.3]; stick(crust,'slice',(0,-3.45,4),(0,.0,-1),1.35,180,up=(0,1,0),off=.04,lift=.08); stick([c,s],'smileymint',(.38,-1.72,3),(0,0,-1),.55,196,up=(0,1,0),off=.05) ; shoot(OUT,16,196,0,52,**K)
def beer():
    M=[(0,0),(1.05,0),(1.18,.1),(1.16,.4),(1.12,1.2),(1.14,2.5),(1.2,2.62),(1.16,2.68),(1.04,2.6),(1.02,.35),(0,.3)]; br=P('#ffa41c',.15,0,.5,.2,emit=.12); lathe([(0,.34),(1.0,.36),(1.0,2.35),(0,2.35)],br); lathe(M,GLASS('#fff3d6',.08,.7)); 
    for a in range(0,360,30): x,y=1.13*math.cos(math.radians(a)),1.13*math.sin(math.radians(a)); tube([(x,y,.3),(x*1.0,y*1.0,2.4)],.07,GLASS('#fff3d6',.15,.6))
    fo=P('#fffaf0',.5,sss=.4); 
    for i in range(70): a=random.random()*6.28; r=1.02*math.sqrt(random.random()); blob(random.uniform(.2,.36),fo,(r*math.cos(a),r*math.sin(a),2.62+.42*(1-r*r)+random.uniform(-.08,.1)),.05,2,3,seed=i)
    tube([(-.75,-.9,2.6),(-.82,-1.08,2.3),(-.8,-1.12,1.95)],.17,fo,taper=[1.3,1,1.2]); tube([(.2,-1.05,2.6),(.24,-1.24,2.35),(.25,-1.25,2.2)],.16,fo)
    tube([(1.05,0,2.2),(1.7,0,2.3),(2.0,0,1.75),(1.95,0,1.05),(1.6,0,.6),(1.05,0,.65)],.2,GLASS('#fff3d6',.25,.85))
    bb=P('#fff0c0',.2); [blob(random.uniform(.03,.06),bb,(.98*math.cos(a:=random.uniform(-2.9,-.3)),.98*math.sin(a),random.uniform(.5,2.2)),sub=2) for _ in range(40)]
    M2=[(1.2,0),(1.2,2.6)]; wrap(M2,'cheers',1.35,1.5,-94,off=.03,roll=-5); wrap(M2,'smileypink',.62,.55,-50,off=.03,roll=10); wrap(M2,'barcode',.6,.55,-138,off=.03,roll=-8,lift=.08); shoot(OUT,-11,0,0,20,**K)
def chowchow():
    p=plate(2.05,steel()); lf=FOOD([(.35,'#2e8f45'),(.65,'#58c163')],2,.35,.2,stretch=(1,12,1)); lathe([(0,.04),(1.62,.04),(1.7,.07),(1.6,.01),(0,.01)],lf)
    k=FOOD([(.3,'#e8641a'),(.7,'#ffa63a')],7,.35,.7,.2,.6,bscale=10); kb=FOOD([(.3,'#e6bd5a'),(.7,'#ffe9a8')],9,.6,.9,.2,.1,bscale=12)
    D=[(1.0,0),(.98,.35),(.82,.85),(.45,1.14),(0,1.22)]; a=lathe(D,k,at=(-.88,.15,.05),wob=.05,ws=3); b=lathe(D,kb,at=(.92,.2,.05),wob=.07,ws=3)
    cn=P('#ffe2ac',.35); [tube([(-.88+x,.1+y,1.2),(-.82+x,.0+y,1.34),(-.68+x,.02+y,1.3)],.085,cn,taper=[.7,1.2,.8]) for x,y in ((-.1,-.25),(.2,.1),(-.35,.1))]; [blob((.09,.07,.07),P('#3a1206',.25),(-.88+x,.1+y,1.24),sub=2) for x,y in ((.1,-.35),(-.25,-.1),(.32,-.2))]
    for i in range(30): an=random.random()*6.28; kk=random.random()**.5; r=.95*kk; z=1.22*math.sqrt(max(0,1-kk*kk*.9)); box((.11,.09,.07),P(random.choice(['#e2461c','#3c9a34','#f6e6a0','#3c9a34']),.35),(.92+r*math.cos(an),.2+r*math.sin(an),z+.05),.02,(random.random(),random.random(),random.random()*3),2)
    leaf(.45,.1,P('#2f8f3a'),(.9,.0,1.32),(0,-.2,.4)); katori((.05,-1.22,.06),FOOD([(.3,'#e9ead2'),(.7,'#fffef2')],8,.5,.4),1.1); [blob(.04,P(INK,.3),(.05+random.uniform(-.25,.25),-1.22+random.uniform(-.2,.2),.5),sub=2) for _ in range(6)]
    stick(a,'tindi_kn',(-1.0,-3,.66),(0,1,-.1),1.05,-6,off=.03,lift=.06); stick(b,'by2',(1.05,-3,.6),(-.05,1,-.1),.82,7,off=.03); stick(p,'smileypink',(-1.35,-1.25,3),(0,0,-1),.5,-20,up=(0,1,0),off=.03); shoot(OUT,-9,0,0,34,**K)
def chaat():
    B=[(0,0),(.9,0),(1.25,.15),(1.62,.7),(1.78,1.15),(1.84,1.2),(1.76,1.24),(1.5,.75),(1.1,.3),(0,.2)]; b=lathe(B,P(TEAL,.25,0,.9)); lathe([(1.66,.95),(0,1.05)],P('#c8621c',.5)); pu=FOOD([(.3,'#c9791f'),(.6,'#f0ac42'),(.8,'#ffd27c')],2,.35,.25,.15,.5,bscale=6)
    pos=((-.95,-.55,1.2),(.05,-.95,1.25),(1.0,-.5,1.2),(-.55,.5,1.35),(.6,.5,1.35)); P_=[]
    for i,q in enumerate(pos): P_.append(blob((.6,.6,.52),pu,q,.05,2.4,4,seed=i))
    top=(0,-.1,1.95); pr=[(0,-.5),(.4,-.36),(.58,-.02),(.52,.28),(.42,.34),(.36,.26),(.0,.1)]; lathe(pr,pu,64,top,wob=.09,ws=3); f=FOOD([(.3,'#b98a3a'),(.7,'#f2d38a')],7,.5,.8); lathe([(.42,.2),(.25,.36),(0,.4)],f,48,top,wob=.2,ws=3)
    sv=P('#ffc21f',.4); [tube([(x:=random.uniform(-1.2,1.2),y:=random.uniform(-.9,.7),z:=1.75+random.uniform(-.05,.15)),(x+random.uniform(-.2,.2),y+random.uniform(-.2,.2),z+.08),(x+random.uniform(-.35,.35),y+random.uniform(-.3,.3),z)],.022,sv,res=4) for _ in range(60)]
    [tube([(x:=random.uniform(-.35,.35),y:=-.1+random.uniform(-.3,.3),2.32),(x+random.uniform(-.15,.15),y+random.uniform(-.1,.1),2.42),(x+random.uniform(-.25,.25),y+random.uniform(-.2,.2),2.34)],.02,sv,res=4) for _ in range(34)]
    [box((.1,.1,.08),P(random.choice(['#d42a5c','#4aa83a','#ffffff']),.3),(random.uniform(-.3,.3),-.15+random.uniform(-.25,.25),2.4),.02,(random.random(),random.random(),0),2) for _ in range(14)]
    [blob((.07,.07,.07),P('#c8123a',.15,0,1),(random.uniform(-1.2,1.2),random.uniform(-1.1,.3),1.75),sub=2) for _ in range(0)]; tube([(-.3,-.3,2.33),(.0,-.4,2.4),(.32,-.25,2.35)],.04,P('#1f8a45',.15,0,1))
    wrap(B,'chaat',.68,1.45,-93,off=.03,roll=-4); wrap(B,'chilli',.72,.62,-42,off=.04,roll=6); wrap(B,'burstrs',.72,.6,-146,off=.04,roll=-8,lift=.05); shoot(OUT,-9,0,0,28,**K)
def pourover():
    G=[(0,0),(1.1,0),(1.28,.1),(1.26,.4),(.95,1.2),(.62,1.7),(.6,1.85),(.78,2.1),(.76,2.14),(.56,1.86),(.58,1.7),(.9,1.18),(1.2,.4),(0,.1)]; lathe([(0,.1),(1.17,.12),(1.19,.4),(1.0,.92),(0,.92)],P('#4a1d0a',.12,0,.6)); lathe(G,GLASS('#eef6ff',.12,.8))
    D=[(.42,0),(.5,.1),(1.15,.95),(1.22,1.0),(1.16,1.06),(1.05,1.0),(.4,.12)]; co=P(PINK,.22,0,.9); lathe(D,co,at=(0,0,2.18)); lathe([(.4,-.02),(1.0,0),(1.06,.06),(1.0,.12),(.4,.12)],co,at=(0,0,2.1)); pp=P('#fff6e4',.7,coat=0); lathe([(.3,.2),(1.08,1.05),(1.22,1.3),(1.19,1.3),(1.04,1.05),(.28,.25)],pp,at=(0,0,2.18),wob=.02,ws=6); lathe([(.98,.95),(.6,.9),(0,.86)],FOOD([(.3,'#2a0f05'),(.7,'#5e2c12')],14,.5,1),64,(0,0,2.18))
    tube([(1.1,0,3.0),(1.55,0,3.0),(1.62,0,2.6),(1.2,0,2.35),(.75,0,2.35)],.12,co); tube([(.72,0,1.95),(1.55,0,1.95),(1.85,0,1.3),(1.5,0,.6),(1.2,0,.5)],.1,GLASS('#eef6ff',.3,.9))
    lathe([(.68,1.5),(.82,1.36),(.8,1.6),(.68,1.72)],P('#c98a4e',.5)) if 0 else None
    G2=[(1.29,.05),(1.29,.4),(.97,1.2),(.64,1.7)]; wrap(G2,'single',.62,1.35,-96,off=.03,roll=-3); wrap(D,'fresh',.55,.95,-95,(0,0,2.18),off=.03,roll=4); wrap(G2,'smiley',.95,.45,-44,off=.05,roll=12); wrap(G2,'barmint',.36,.36,-40,off=.04,roll=6)
    [blob((.09,.06,.05),P('#3a1606',.3),(x,y,.05),rot=(0,0,r)) for x,y,r in ((-1.35,-.9,.4),(-1.05,-1.2,1.3),(1.2,-1.15,.2))]; shoot(OUT,-9,0,0,20,**K)
def iced():
    C=[(0,0),(.82,0),(.9,.06),(1.18,2.9),(1.26,2.94),(1.24,3.0),(1.13,2.94),(.84,.12),(0,.08)]; m=P('#8a4a1e',.3); n,l,b=nodes(m); tc=n.new('ShaderNodeTexCoord'); sx=n.new('ShaderNodeSeparateXYZ'); mr=n.new('ShaderNodeMapRange'); mr.inputs['From Max'].default_value=2.7; nz=n.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=1.6; ad=n.new('ShaderNodeMath'); ad.operation='MULTIPLY_ADD'; ad.inputs[1].default_value=.9; rp=n.new('ShaderNodeValToRGB'); e=rp.color_ramp.elements; e.new(.5)
    for x,(p,c) in zip(e,((.45,'#fff3df'),(.85,'#c98a52'),(1.0,'#5a2811'))): x.position=p; x.color=hexc(c)
    l.new(tc.outputs['Object'],sx.inputs[0]); l.new(sx.outputs[2],mr.inputs[0]); l.new(tc.outputs['Object'],nz.inputs['Vector']); l.new(nz.outputs[0],ad.inputs[0]); l.new(mr.outputs[0],ad.inputs[2]); l.new(ad.outputs[0],rp.inputs[0]); l.new(rp.outputs[0],b.inputs['Base Color'])
    lathe([(0,.1),(.82,.12),(1.07,2.6),(0,2.62)],m); lathe(C,GLASS('#f0f8ff',.08,.65)); ic=P('#f4fbff',.05,0,1,alpha=.55)
    [box((.46,.46,.46),ic,(x,y,z),.09,(a,b2,c)) for x,y,z,a,b2,c in ((-.42,-.35,2.72,.3,.4,.2),(.3,-.45,2.68,.6,.1,.8),(.0,.3,2.8,.2,.7,.4),(-.5,.35,2.7,.9,.2,.1),(.55,.2,2.75,.4,.5,1))]
    lathe([(1.26,2.96),(1.3,3.0),(1.28,3.1),(1.1,3.5),(.7,3.82),(.3,3.92),(.28,3.9),(.68,3.78),(1.06,3.46)],GLASS('#f0f8ff',.08,.7)); ring(1.27,.06,GLASS('#f0f8ff',.3,.9),(0,0,3.0))
    st=P(PINK,.25,0,.8); wt=P('#fffaf0',.3,0,.8); 
    for i in range(16): t=i/16; q=lambda t:Vector((.05+.75*t,-.05,2.6+2.6*t)); tube([q(t),q(t+1/32),q(t+1/16)],.115,st if i%2 else wt,caps=i==15)
    C2=[(.93,.0),(1.2,2.9)]; wrap(C2,'iced',1.6,1.35,-95,off=.03,roll=-6); wrap(C2,'smileymint',.7,.6,-55,off=.03,roll=10); wrap(C2,'tag',.62,.5,-128,off=.03,roll=-5); wrap(C2,'heart',2.45,.45,-45,off=.03,roll=14); shoot(OUT,-11,0,0,16,**K)
def flight():
    wd=FOOD([(.3,'#9a5524'),(.7,'#d9944e')],2,.4,.2,0,.5,stretch=(1,9,9)); t=box((4.6,1.7,.36),wd,(0,0,.18),.14); 
    for i,(x,c,lab) in enumerate(((-1.45,'#3a1606','burstpink'),(0,'#b0672a','burstviolet'),(1.45,'#f0d3a4','smiley'))):
        G=[(0,0),(.5,0),(.56,.06),(.62,1.4),(.66,1.46),(.62,1.5),(.55,1.42),(.5,.14),(0,.12)]; lathe([(0,.14),(.49,.15),(.54,1.12),(0,1.12)],P(c,.15,0,.5),at=(x,0,.36)); lathe(G,GLASS('#f4faff',.1,.75),at=(x,0,.36)); fo=P('#ffe9c8',.5)
        [blob(.07,fo,(x+.44*math.cos(a)*random.random()**.4,.44*math.sin(a),1.5),sub=2) for a in [random.random()*6.28 for _ in range(26)]]; wrap([(.6,0),(.66,1.4)],lab,.72,.66,-92+(i-1)*4,(x,0,.36),off=.03,roll=(-8,4,10)[i])
    tube([(-2.3,0,.4),(-2.75,0,.8),(-2.3,0,1.0)],.0,wd) if 0 else None
    stick(t,'single',(-1.25,-4,.18),(0,1,0),.95,0,off=.03); stick(t,'by2',(.35,-4,.18),(0,1,0),.62,-4,off=.03); stick(t,'barcode',(1.6,-4,.17),(0,1,0),.36,6,off=.03); shoot(OUT,-10,-14,0,26,**K)
