"""Tindi's avatar characters. Every part is rendered on its own with the same camera, so parts stack like paper-doll layers."""
import sys,time,kit
from kit import *
SHAPES=['idli','bonda','modak','drip']; COLORS=dict(lime=('#f8f48c','#3fbf78'),coral=('#ffd79a','#ef5a3c'),sky=('#b4f5df','#3397d8'),grape=('#dcc8ff','#6040ea'),rose=('#ffcdb4','#e23d8c'),cream=('#fffdf2','#c3cbe8'))
MOODS=['happy','hungry','spicy','sweet','coma','picky']; EYES=['goggles','shades','round','hearts','stars']; HATS=['chef','crown','cap','party','beanie','leaf']; SNACKS=['kaapi','dosa','cone','vada','chilli','pizza']
SP=dict(idli=dict(p=[(0,0),(.82,0),(1.12,.2),(1.22,.6),(1.08,1.15),(.80,1.58),(.52,1.80),(.26,1.91),(0,1.95)],eye=1.14,ex=.30,ys=.86,top=1.95),
 bonda=dict(p=[(0,0),(.62,0),(.9,.16),(1.0,.65),(.97,1.35),(.78,1.90),(.52,2.16),(.26,2.28),(0,2.32)],eye=1.50,ex=.29,ys=.88,top=2.32),
 modak=dict(p=[(0,0),(.72,0),(1.08,.18),(1.2,.62),(1.02,1.2),(.68,1.68),(.36,2.0),(.15,2.3),(.05,2.46),(0,2.5)],eye=1.0,ex=.31,ys=.9,top=2.02),
 drip=dict(p=[(0,.55),(.8,.5),(1.02,.06),(1.1,.12),(1.06,.7),(1.0,1.3),(.80,1.84),(.53,2.09),(.26,2.21),(0,2.25)],eye=1.43,ex=.30,ys=.86,top=2.25))
def skin(c):
    a,b=COLORS[c]; m=P(a,.42,0,.25,.25); n,l,bs=nodes(m); tc=n.new('ShaderNodeTexCoord'); sx=n.new('ShaderNodeSeparateXYZ'); mr=n.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value=0; mr.inputs['From Max'].default_value=2.15; r=n.new('ShaderNodeValToRGB'); e=r.color_ramp.elements; e[0].position=.05; e[0].color=hexc(b); e[1].position=.95; e[1].color=hexc(a); r.color_ramp.interpolation='EASE'
    l.new(tc.outputs['Object'],sx.inputs[0]); l.new(sx.outputs['Z'],mr.inputs['Value']); l.new(mr.outputs[0],r.inputs[0]); l.new(r.outputs[0],bs.inputs['Base Color']); return m
def body(shape,color='lime'):
    s=SP[shape]; m=skin(color); pr=curve_pts(s['p'],7); seg=128; V=[];F=[]
    for j in range(seg):
        a=2*math.pi*j/seg
        for r,z in pr:
            k=1; dz=0; dx=0
            if shape=='modak': t=max(0,min(1,(z-.75)/1.5)); k=1+.055*math.sin(a*11)*math.sin(math.pi*min(1,t*1.1))*(1 if z<2.3 else .3); dx=.20*max(0,(z-1.75)/.75)**2
            if shape=='drip' and z<.95: w=max(0,1-z/.95); dz=-.0+(.16*math.sin(a*6+.6)+.06*math.sin(a*3))*w*(1 if r>.5 else .4); k=1+.03*math.sin(a*6+.6)*w
            if shape=='bonda': dx=.05*math.sin(z*1.2)
            V.append((r*k*math.cos(a)+dx,r*k*math.sin(a)*s['ys'],z+dz+(.14 if shape=='drip' else 0)))
    L=len(pr)
    for j in range(seg):
        for i in range(L-1): F.append((j*L+i,((j+1)%seg)*L+i,((j+1)%seg)*L+i+1,j*L+i+1))
    o=mesh('body',V,F,m,angle=180); bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=2e-3); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(o.data); bm.free(); B=[o]
    az={'idli':.62,'bonda':.86,'modak':.62,'drip':.92}[shape]; ar={'idli':1.12,'bonda':.93,'modak':1.1,'drip':1.0}[shape]
    for q in (-1,1): 
        h=blob((.21,.27,.46),m,(q*ar,-.22,az-.02),0,1,5,rot=(.12,-q*.32,0)); B.append(h)
        if shape in('bonda','modak'): B.append(blob((.3,.34,.16),m,(q*.42,-.32,.04),0,1,4))
    return B
class Surf:
    def __init__(s,objs): s.t=tree(objs[:1])
    def __call__(s,x,z): h=s.t.ray_cast(Vector((x,-5,z)),Vector((0,1,0))); return h[0].y if h[0] else 0
def seat(objs,z):
    t=tree(objs[:1]); a=t.ray_cast(Vector((-5,0,z)),Vector((1,0,0)))[0]; b=t.ray_cast(Vector((5,0,z)),Vector((-1,0,0)))[0]; return (b.x-a.x)/2,(a.x+b.x)/2
DK='#1d1626'
def onface(f,x,z,out=.0): return (x,f(x,z)-out,z)
def curve_on(f,pts,r,m,out=.0,taper=None): return tube([onface(f,x,z,out) for x,z in pts],r,m,taper=taper)
def heart_pts(s,n=40): return [(16*math.sin(t)**3*s,(13*math.cos(t)-5*math.cos(2*t)-2*math.cos(3*t)-math.cos(4*t))*s) for t in [2*math.pi*i/n for i in range(n)]]
def star_pts(s,n=5,k=.5): return [((s if i%2==0 else s*k)*math.sin(i*math.pi/n),(s if i%2==0 else s*k)*math.cos(i*math.pi/n)) for i in range(2*n)]
def lean(f,x,z): return math.atan2(f(x,z+.12)-f(x,z-.12),.24), math.atan2(f(x+.1,z)-f(x-.1,z),.2)
def plateon(f,pts,x,z,h,m,out=.03,bev=.03): a,b=lean(f,x,z); return slab(pts,h,m,onface(f,x,z,out),bev,(math.pi/2-a,0,b*.7))
def face(shape,mood,f):
    s=SP[shape]; e,x=s['eye'],s['ex']; dk=P(DK,.12,0,.9); wh=P('#ffffff',.2,emit=.7); pk=P(PINK,.25,0,.7); mo=P('#4a0d24',.35)
    def dot(q,r=.105,h=.13,hi=True): 
        blob((r,.05,h),dk,onface(f,q*x,e,.0),sub=4); 
        if hi: blob((.033,.02,.038),wh,onface(f,q*x+.035,e+.055,.045),sub=2)
    def cheek(c='#ff6f8f',a=.55,r=.12): [blob((r,.02,r*.62),P(c,.6,0,0,alpha=a),onface(f,q*(x+.24),e-.17,-.004),sub=3) for q in(-1,1)]
    if mood=='happy': [dot(q) for q in(-1,1)]; curve_on(f,[(-.18,e-.18),(-.09,e-.26),(.04,e-.275),(.18,e-.18)],.031,dk,.012); cheek()
    if mood=='hungry':
        [dot(q,.12,.15) for q in(-1,1)]; blob((.19,.05,.145),mo,onface(f,0,e-.29,-.012),sub=4); blob((.11,.05,.10),pk,onface(f,.05,e-.40,.02),sub=4); blob((.045,.03,.075),P('#c9f2ff',.05,0,1),onface(f,.20,e-.46,.02),sub=3); cheek()
    if mood=='spicy':
        for q in(-1,1): curve_on(f,[(q*(x+.1),e+.09),(q*(x-.09),e),(q*(x+.1),e-.09)],.03,dk,.014)
        blob((.13,.05,.12),mo,onface(f,0,e-.29,-.01),sub=4); blob((.085,.06,.15),P('#ff2f4e',.2,0,.9),onface(f,.0,e-.42,.03),sub=4); cheek('#ff2a2a',.8,.17); [blob((.045,.03,.07),P('#c9f2ff',.05,0,1),onface(f,q*(x+.27),e+.10,.012),sub=3) for q in(-1,1)]
    if mood=='sweet': [plateon(f,heart_pts(.0118),q*x,e+.01,.05,P('#f0246c',.12,0,1),.015,.015) for q in(-1,1)]; curve_on(f,[(-.16,e-.2),(-.07,e-.28),(.07,e-.28),(.16,e-.2)],.028,dk,.012); cheek()
    if mood=='coma':
        for q in(-1,1): curve_on(f,[(q*x-.1,e+.02),(q*x,e-.045),(q*x+.1,e+.02)],.028,dk,.012)
        blob((.06,.035,.07),mo,onface(f,.03,e-.27,-.004),sub=3); cheek(a=.7,r=.14); blob((.13,.12,.14),P('#dff6ff',.03,0,1,alpha=.55),onface(f,.17,e-.24,.12),sub=4)
    if mood=='picky':
        [dot(q,.10,.092) for q in(-1,1)]; curve_on(f,[(-x-.12,e+.16),(-x,e+.155),(-x+.11,e+.12)],.03,dk,.014); curve_on(f,[(x-.11,e+.19),(x,e+.255),(x+.12,e+.22)],.03,dk,.014); curve_on(f,[(-.12,e-.23),(0,e-.235),(.13,e-.19)],.026,dk,.012)
def specs(shape,kind,f,B):
    s=SP[shape]; e,x=s['eye'],s['ex']; w,cx=seat(B,e)
    def arms(m,x0,r=.03,z=.03): [tube([onface(f,q*x0,e+z,.05),(q*(w*.86),f(q*w*.86,e)-.02,e+z),(q*(w+.02)+cx,.0,e+z)],r,m) for q in(-1,1)]
    if kind=='round':
        m=P(PINK,.15,0,1); [ (lambda a,b: ring(.2,.032,m,onface(f,q*(x+.02),e,.07),(math.pi/2-a,0,b*.6),56))(*lean(f,q*x,e)) for q in(-1,1)]; tube([onface(f,-.09,e+.03,.09),onface(f,0,e+.07,.11),onface(f,.09,e+.03,.09)],.028,m); arms(m,x+.22)
    if kind=='shades':
        m=P('#14101c',.08,0,1); g=[(-.22,.11),(-.12,.14),(.14,.14),(.22,.11),(.2,-.06),(.1,-.15),(-.08,-.15),(-.19,-.06)]
        for q in(-1,1): plateon(f,[(q*a,b) for a,b in (g if q>0 else g[::-1])],q*(x+.02),e,.07,m,.07,.025); curve_on(f,[(q*x-.1,e+.07),(q*x-.02,e+.09)],.014,P('#ffffff',.2,emit=.8),.118)
        tube([onface(f,-.1,e+.08,.09),onface(f,.1,e+.08,.09)],.035,m); arms(m,x+.22,.035,.08)
    if kind=='goggles':
        fr=P(YELLOW,.2,0,.9); ln=P('#ff5aa8',.03,.35,1); n=ln.node_tree.nodes; bs=next(k for k in n if k.type=='BSDF_PRINCIPLED'); tc=n.new('ShaderNodeTexCoord'); sx=n.new('ShaderNodeSeparateXYZ'); r=n.new('ShaderNodeValToRGB'); el=r.color_ramp.elements; el[0].color=hexc('#ff4fa0'); el[1].color=hexc('#4fe0ff'); el[0].position=.25; el[1].position=.8; L=ln.node_tree.links; L.new(tc.outputs['Generated'],sx.inputs[0]); L.new(sx.outputs['Y'],r.inputs[0]); L.new(r.outputs[0],bs.inputs['Base Color'])
        V=[];pts=[(math.copysign(abs(math.cos(t))**.55,math.cos(t))*(x+.27),math.copysign(abs(math.sin(t))**.7,math.sin(t))*.215-(.05*math.exp(-(math.cos(t)*4)**2) if math.sin(t)<0 else 0)*-1) for t in [2*math.pi*i/48 for i in range(48)]]
        n1=30; W=x+.27; V=[];F=[]
        for j in range(17):
            for i in range(n1+1): u=(i/n1*2-1); v=(j/16*2-1); hh=.215*max(0,1-abs(u)**3.2)**.5; xx=u*W; zz=e+v*hh; V.append((xx,f(xx*.98,zz)-.09-.05*(1-u*u)*(1-v*v),zz))
        F=[(j*(n1+1)+i,j*(n1+1)+i+1,(j+1)*(n1+1)+i+1,(j+1)*(n1+1)+i) for j in range(16) for i in range(n1)]; mesh('lens',V,F,ln,angle=180)
        tube([(a,f(a*.98,e+b)-.075,e+b) for a,b in pts[::2]],.05,fr,cyc=True); st=P(VIOLET,.45,0,.2)
        for q in(-1,1): tube([(q*W,f(q*W,e)-.05,e),(q*(w*.93)+cx*.5,f(q*w*.93,e)-.02,e),(q*(w+.02)+cx,.05,e)],.085,st)
    if kind=='hearts':
        m=P('#f0246c',.12,0,1); [plateon(f,heart_pts(.0145),q*(x+.03),e+.01,.07,m,.075,.025) for q in(-1,1)]; [plateon(f,heart_pts(.0105),q*(x+.03),e+.01,.03,P('#ffd0e2',.05,0,1),.12,.008) for q in(-1,1)]; tube([onface(f,-.1,e+.03,.1),onface(f,.1,e+.03,.1)],.03,m); arms(m,x+.2)
    if kind=='stars':
        m=P(YELLOW,.12,0,1); [plateon(f,star_pts(.27,5,.55),q*(x+.04),e,.07,m,.075,.025) for q in(-1,1)]; [plateon(f,star_pts(.18,5,.55),q*(x+.04),e,.03,P('#3a2a86',.05,0,1),.12,.008) for q in(-1,1)]; tube([onface(f,-.1,e+.03,.1),onface(f,.1,e+.03,.1)],.03,m); arms(m,x+.2)
def hat(shape,kind,B):
    s=SP[shape]; top=s['top']+(.14 if shape=='drip' else 0); zb=top-.30; w,cx=seat(B,zb); w=max(.42,w); y=s['ys']; O=len(kit.obs); tl=.10
    if kind=='chef':
        m=P('#fffdf8',.55,0,.1,.2); lathe([(0,0),(w*.98,0),(w*1.03,.05),(w*1.0,.42),(w*.95,.46),(0,.46)],m); [blob((w*.62,w*.6,w*.5),m,(w*.62*math.cos(a),w*.55*math.sin(a),.66),.06,1.6,4,seed=i) for i,a in enumerate([k*2*math.pi/6 for k in range(6)])]; blob((w*.75,w*.7,w*.55),m,(0,0,.86),.05,2,4)
        wrap([(w*1.05,0),(w*1.03,.42)],'smiley',.23,.36,-80,off=.03)
    if kind=='crown':
        m=P('#ffc21a',.16,.55,.9); n=60; V=[];F=[]
        for i in range(n):
            a=2*math.pi*i/n; h=.34+.26*abs(((i/n*5)%1)*2-1)**1.1
            for r,z in ((w*.98,0),(w*1.12,h),(w*1.04,h-.02),(w*.9,.0)): V.append((r*math.cos(a),r*math.sin(a),z))
        for i in range(n):
            for k in range(4): F.append((i*4+k,((i+1)%n)*4+k,((i+1)%n)*4+(k+1)%4,i*4+(k+1)%4))
        o=mesh('cr',V,F,m,angle=60); bv=o.modifiers.new('b','BEVEL'); bv.width=.02; bv.segments=3; 
        for i in range(5): a=2*math.pi*i/5-.314*0; blob(.075,P([PINK,TEAL,MINT,CORAL,VIOLET][i],.1,0,1),(w*1.13*math.cos(a),w*1.13*math.sin(a),.64),sub=3)
        ring(w*.99,.045,m,(0,0,.03)); tl=.16
    if kind=='cap':
        c=P(CORAL,.3,0,.5); lathe([(w*1.03,0),(w*1.02,.18),(w*.82,.44),(w*.42,.58),(0,.62)],c); o=[(w*.98*math.cos(a),-w*.95*math.sin(a)-w*.62) for a in [math.pi*i/24 for i in range(25)]]; slab(o,.07,P(YELLOW,.3,0,.5),(0,-.05,.03),.03,(.14,0,0)); blob(.07,P(YELLOW,.3),(0,0,.63),sub=3); wrap([(w*1.05,0),(w*1.0,.3)],'tindi_kn',.24,.46,-90,off=.03)
    if kind=='party':
        a_,b_=P(VIOLET,.3,0,.6),P(MINT,.3,0,.6)
        for i in range(7): z0,z1=i*.145,(i+1)*.145; r=lambda z:w*.86*(1-z/1.08)+.02; lathe([(r(z0),z0),(r(z1),z1)],a_ if i%2 else b_,smooth_n=0)
        [blob(.09,P(PINK,.5),(.07*math.cos(k),.07*math.sin(k),1.06),.2,3,3,seed=k) for k in range(6)]; tl=.18
    if kind=='beanie':
        m=P(TEAL,.8,0,0); n=lathe([(w*1.02,.1),(w*.98,.35),(w*.72,.62),(w*.3,.74),(0,.76)],m); [tube([(w*1.07*math.cos(a),w*1.07*math.sin(a),-.02),(w*1.1*math.cos(a),w*1.1*math.sin(a),.1),(w*1.05*math.cos(a),w*1.05*math.sin(a),.22)],.055,P(PINK,.8,0,0)) for a in [k*2*math.pi/34 for k in range(34)]]; [blob(.14,P('#fffaf0',.9,0,0),(.1*math.cos(k),.1*math.sin(k),.86),.2,3,3,seed=k) for k in range(7)]
    if kind=='leaf':
        g=P('#2fae5c',.35,0,.6); tube([(0,0,.22),(.02,0,.5),(0,0,.66)],.035,P('#1f8a45',.4)); leaf(.62,.22,g,(0,0,.62),(0,-.5,-.3),.2); leaf(.54,.2,g,(0,0,.62),(0,-.55,2.9),.2)
    bpy.context.view_layer.update(); M=Matrix.Translation((cx+(.10 if shape=='modak' else 0),0,zb+(.04 if kind!='leaf' else .05)))@Matrix.Rotation(tl,4,'Y')@Matrix.Rotation(.06,4,'X')@Matrix.Diagonal((1,y*1.02,1,1))
    for o in kit.obs[O:]: o.matrix_world=M@o.matrix_world
def snack(shape,kind,B):
    az={'idli':.62,'bonda':.86,'modak':.62,'drip':.92}[shape]; ar={'idli':1.12,'bonda':.93,'modak':1.1,'drip':1.0}[shape]; O=len(kit.obs); k=1; R=(0,0,0)
    if kind=='kaapi': T=[(0,0),(.17,0),(.19,.02),(.22,.5),(.29,.55),(.28,.57),(.2,.52),(.17,.08),(0,.06)]; lathe(T,STEEL('#eceef2',.16,False)); lathe([(.205,.5),(0,.51)],P('#a8693a',.4)); [blob(.045,P('#fff0d6',.5),(.13*math.cos(a),.13*math.sin(a),.53),sub=2) for a in range(6)]; wrap(T,'kaapi',.27,.33,-90,off=.02)
    if kind=='dosa': m=FOOD([(.3,'#8f3d0c'),(.45,'#e08a20'),(.7,'#ffd873')],3,.4,.3); lathe([(0,0),(.05,.02),(.17,.42),(.23,.72),(.21,.73),(0,.66)],m,wob=.06); lathe([(.2,.66),(0,.76)],GREENCH2(),wob=.3)
    if kind=='cone': lathe([(0,0),(.04,.02),(.2,.46),(0,.46)],P('#e2a04a',.5)); blob(.23,P('#ff9ecb',.35,sss=.2),(0,0,.58),.08,2,4); lathe([(.24,.5),(.26,.44),(.2,.42)],P('#ff9ecb',.35),wob=.2,ws=4); blob(.06,P('#d8123e',.1,0,1),(.03,-.05,.83),sub=3); [box((.07,.025,.025),P(random.choice([MINT,YELLOW,TEAL,VIOLET]),.3),(.2*math.cos(a),.2*math.sin(a),.62+.1*math.sin(a*3)),.008,(random.random(),random.random(),random.random()),2) for a in [2.5+i*.5 for i in range(9)]]
    if kind=='vada': ring(.2,.135,FOOD([(.3,'#7a3a10'),(.55,'#c4731f'),(.75,'#e6a03c')],5,.5,.7),(0,0,.36),(math.pi/2,0,.2))
    if kind=='chilli': tube([(-.06,0,.02),(.05,0,.2),(.08,0,.42),(.0,0,.62)],.105,P('#ee1f3c',.12,0,1),taper=[.15,.7,1,1.05]); blob((.11,.11,.06),P('#2fa046',.4),(0,0,.64)); tube([(0,0,.66),(.03,0,.8),(.1,0,.88)],.03,P('#2fa046',.4))
    if kind=='pizza':
        slab([(-.3,.62),(.3,.62),(0,-.05)],.07,P('#ffc63e',.3,0,.6),(0,0,.05),.02,(math.pi/2,0,0)); tube([(-.31,0,.68),(0,0,.72),(.31,0,.68)],.075,P('#d98a2e',.5)); [lathe([(0,0),(.075,0),(.08,.02),(0,.03)],P('#d63a20',.3),32,(a,-.04,b)).__setattr__('rotation_euler',(math.pi/2,0,0)) for a,b in((-.1,.52),(.11,.46),(.0,.27))]
    bpy.context.view_layer.update(); M=Matrix.Translation((ar+.10,-.52,az-.22))@Matrix.Rotation(.16,4,'Y')@Matrix.Rotation(-.08,4,'X')@Matrix.Scale(1.12,4)
    for o in kit.obs[O:]: o.matrix_world=M@o.matrix_world
def GREENCH2(): return FOOD([(.35,'#f2c53a'),(.7,'#ffe27a')],9,.5,.5)
def studio(out,res,samples):
    s=bpy.context.scene; cam=bpy.data.cameras.new('c'); cam.lens=95; co=bpy.data.objects.new('c',cam); s.collection.objects.link(co); s.camera=co; c=Vector((.06,0,1.5)); d=Vector((0,-math.cos(.12),math.sin(.12))); co.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler(); co.location=c+d*9.3
    light((-2.6,-4.0,5.2),c,3.2,430); light((1.2,-6,1.8),c,2.4,90); light((4.4,.8,2.6),c,1.4,260,TEAL,sy=4); light((-4.4,1.4,1.0),c,1.4,230,'#ff8fb8',sy=4); light((.3,3.0,5.2),c,2.6,240)
    w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True; bg=next(x for x in w.node_tree.nodes if x.type=='BACKGROUND'); bg.inputs[0].default_value=(.62,.62,.72,1); bg.inputs[1].default_value=.62
    s.render.engine='CYCLES'; cy=s.cycles; cy.samples=samples; cy.use_adaptive_sampling=True; cy.adaptive_threshold=.03; cy.use_denoising=True; cy.max_bounces=6; cy.transparent_max_bounces=12; cy.caustics_reflective=cy.caustics_refractive=False
    s.render.resolution_x=s.render.resolution_y=res; s.render.film_transparent=True; s.view_settings.view_transform='Khronos PBR Neutral'; s.view_settings.exposure=.1; s.render.image_settings.file_format='PNG'; s.render.image_settings.color_mode='RGBA'; s.render.filepath=out; bpy.ops.render.render(write_still=True)
def part(shape,kind,item,out,res,samples):
    kit.reset(); B=body(shape,item if kind=='body' else 'lime')
    if kind!='body':
        f=Surf(B)
        for o in B: o.is_holdout=True
        {'mood':lambda:face(shape,item,f),'eyes':lambda:specs(shape,item,f,B),'hat':lambda:hat(shape,item,B),'snack':lambda:snack(shape,item,B)}[kind]()
    studio(out,res,samples)
PARTS=dict(body=list(COLORS),mood=MOODS,eyes=EYES,hat=HATS,snack=SNACKS)
if __name__=='__main__':
    res,samples=int(sys.argv[1]),int(sys.argv[2]); shapes=sys.argv[3].split(','); kinds=sys.argv[4].split(',') if len(sys.argv)>4 else list(PARTS); d=f'{HERE}/chars{res}'; os.makedirs(d,exist_ok=True)
    for sh in shapes:
        for k in kinds:
            for it in PARTS[k]:
                t=time.time()
                try: part(sh,k,it,f'{d}/{sh}-{k}-{it}.png',res,samples); print(sh,k,it,round(time.time()-t,1),flush=True)
                except Exception:
                    import traceback; print('FAIL',sh,k,it,traceback.format_exc()[-500:],flush=True)
