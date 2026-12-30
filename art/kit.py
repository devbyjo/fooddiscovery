import bpy, bmesh, math, os, random, time
import addon_utils
from mathutils import Vector, Matrix, noise, Euler
from mathutils.bvhtree import BVHTree
from bpy_extras.object_utils import world_to_camera_view
HERE=os.path.dirname(os.path.abspath(__file__))
def hexc(h,a=1):
    h=h.lstrip('#');v=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    return tuple(c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4 for c in v)+(a,)
CORAL,PEACH,SAGE,TEAL,PERI,ORCHID,PINK,MINT,VIOLET,INK,CREAM,YELLOW='#ff7a4f','#ffbd7c','#dfe2cf','#3fb4df','#5f83e6','#e07fca','#f0317a','#8df0a0','#5a38ee','#17122b','#fff8ea','#ffcf33'
obs=[]
def reset():
    global obs
    addon_utils.enable('cycles')
    bpy.ops.wm.read_factory_settings(use_empty=True); addon_utils.enable('cycles'); obs=[]; random.seed(4)
def link(o): bpy.context.scene.collection.objects.link(o); obs.append(o); return o
_m={}
def nodes(m): m.use_nodes=True; return m.node_tree.nodes, m.node_tree.links, next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
def P(c,rough=.32,metal=0,coat=.5,sss=0,alpha=1,emit=0,sheen=0):
    m=bpy.data.materials.new('p'); n,l,b=nodes(m); s=b.inputs
    s['Base Color'].default_value=hexc(c) if isinstance(c,str) else c
    s['Roughness'].default_value=rough; s['Metallic'].default_value=metal; s['Coat Weight'].default_value=coat; s['Coat Roughness'].default_value=.12
    if sss: s['Subsurface Weight'].default_value=sss; s['Subsurface Radius'].default_value=(.3,.15,.08); s['Subsurface Scale'].default_value=.4
    if alpha<1: s['Alpha'].default_value=alpha
    if emit: s['Emission Color'].default_value=s['Base Color'].default_value; s['Emission Strength'].default_value=emit
    return m
def STEEL(c='#dfe1e6',rough=.2,brush=True):
    m=P(c,rough,1,0); n,l,b=nodes(m)
    if brush:
        t=n.new('ShaderNodeTexCoord'); mp=n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1.2,1.2,46); nz=n.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=3; nz.inputs['Detail'].default_value=3
        bp=n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.05; bp.inputs['Distance'].default_value=.05
        l.new(t.outputs['Object'],mp.inputs[0]); l.new(mp.outputs[0],nz.inputs['Vector']); l.new(nz.outputs[0],bp.inputs['Height']); l.new(bp.outputs[0],b.inputs['Normal'])
    return m
def FOOD(cols,scale=3,rough=.45,bump=.3,sss=.15,coat=.2,detail=5,stretch=(1,1,1),bscale=None,dist=.08):
    """cols: list of (pos, hex) for a noise ramp"""
    m=P(cols[0][1],rough,0,coat,sss); n,l,b=nodes(m)
    t=n.new('ShaderNodeTexCoord'); mp=n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=stretch
    nz=n.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=scale; nz.inputs['Detail'].default_value=detail
    r=n.new('ShaderNodeValToRGB'); e=r.color_ramp.elements
    while len(e)<len(cols): e.new(.5)
    for el,(p,c) in zip(e,cols): el.position=p; el.color=hexc(c)
    nb=n.new('ShaderNodeTexNoise'); nb.inputs['Scale'].default_value=bscale or scale*2.5; nb.inputs['Detail'].default_value=4
    bp=n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=bump; bp.inputs['Distance'].default_value=dist
    l.new(t.outputs['Object'],mp.inputs[0]); l.new(mp.outputs[0],nz.inputs['Vector']); l.new(mp.outputs[0],nb.inputs['Vector'])
    l.new(nz.outputs[0],r.inputs[0]); l.new(r.outputs[0],b.inputs['Base Color']); l.new(nb.outputs[0],bp.inputs['Height']); l.new(bp.outputs[0],b.inputs['Normal'])
    return m
def GLASS(c='#ffffff',base=.07,edge=.6,rough=.03):
    m=bpy.data.materials.new('g'); m.use_nodes=True; n,l=m.node_tree.nodes,m.node_tree.links; n.clear()
    o=n.new('ShaderNodeOutputMaterial'); mx=n.new('ShaderNodeMixShader'); tr=n.new('ShaderNodeBsdfTransparent'); b=n.new('ShaderNodeBsdfAnisotropic'); lw=n.new('ShaderNodeLayerWeight'); mr=n.new('ShaderNodeMapRange')
    tr.inputs[0].default_value=hexc(c); b.inputs['Color'].default_value=hexc(c); b.inputs['Roughness'].default_value=max(rough,.08)
    lw.inputs[0].default_value=.35; mr.inputs['To Min'].default_value=base; mr.inputs['To Max'].default_value=edge
    l.new(lw.outputs['Facing'],mr.inputs['Value']); l.new(mr.outputs[0],mx.inputs[0]); l.new(tr.outputs[0],mx.inputs[1]); l.new(b.outputs[0],mx.inputs[2]); l.new(mx.outputs[0],o.inputs[0])
    return m
def mesh(name,verts,faces,mat,smooth=True,angle=40,uv=None):
    me=bpy.data.meshes.new(name); me.from_pydata(verts,[],faces); me.validate(); me.update()
    if uv:
        u=me.uv_layers.new(name='UVMap')
        for lp in me.loops: u.data[lp.index].uv=uv[lp.vertex_index]
    if smooth:
        me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
        if angle<180: me.set_sharp_from_angle(angle=math.radians(angle))
    o=bpy.data.objects.new(name,me); 
    if mat: me.materials.append(mat)
    return link(o)
def curve_pts(pts,n=8):
    """Catmull-Rom through a profile; a point given with a third value 1 is a hard corner"""
    q=[(p[0],p[1]) for p in pts]; hard=[len(p)>2 for p in pts]; out=[]
    for i in range(len(q)-1):
        a=q[i-1] if i>0 and not hard[i] else q[i]; b=q[i]; c=q[i+1]; d=q[i+2] if i+2<len(q) and not hard[i+1] else q[i+1]
        for k in range(n):
            t=k/n; out.append(tuple(.5*((2*b[j])+(-a[j]+c[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t*t+(-a[j]+3*b[j]-3*c[j]+d[j])*t**3) for j in (0,1)))
    out.append(q[-1]); return out
def lathe(prof,mat,seg=96,at=(0,0,0),smooth_n=6,arc=2*math.pi,start=0,angle=35,wob=0,ws=1.2,caps=False):
    p=curve_pts(prof,smooth_n) if smooth_n else [x[:2] for x in prof]
    full=abs(arc-2*math.pi)<1e-6; m=seg if full else seg+1; v=[];f=[]
    for j in range(m):
        a=start+arc*j/seg
        for r,z in p:
            r=max(r,1e-4); k=1+(wob*noise.noise(Vector((math.cos(a)*ws,math.sin(a)*ws,z*ws+3))) if wob else 0); v.append((r*k*math.cos(a),r*k*math.sin(a),z))
    L=len(p)
    for j in range(seg):
        j2=(j+1)%m
        for i in range(L-1): f.append((j*L+i,j2*L+i,j2*L+i+1,j*L+i+1))
    if caps and not full: f.append(tuple(range(L))[::-1]); f.append(tuple((m-1)*L+i for i in range(L)))
    o=mesh('lathe',v,f,mat,angle=angle); o.location=at
    bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-3); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(o.data); bm.free()
    o.data.set_sharp_from_angle(angle=math.radians(angle)); return o
def blob(r,mat,at=(0,0,0),amp=0,ns=1.5,sub=4,rot=(0,0,0),seed=0,sq=0):
    r=(r,)*3 if isinstance(r,(int,float)) else r
    bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=sub,radius=1)
    for w in bm.verts:
        d=w.co.normalized()
        if sq:
            e=2+sq*4; k=(abs(d.x)**e+abs(d.y)**e+abs(d.z)**e)**(-1/e); w.co=d*k
        if amp: w.co*=1+amp*noise.noise(d*ns+Vector((seed*7.1,seed*3.3,seed)))
        w.co=Vector((w.co.x*r[0],w.co.y*r[1],w.co.z*r[2]))
    me=bpy.data.meshes.new('blob'); bm.to_mesh(me); bm.free(); me.polygons.foreach_set('use_smooth',[True]*len(me.polygons)); me.materials.append(mat)
    o=link(bpy.data.objects.new('blob',me)); o.location=at; o.rotation_euler=rot; return o
def box(size,mat,at=(0,0,0),bev=.1,rot=(0,0,0),seg=5):
    bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1)
    for w in bm.verts: w.co=Vector((w.co.x*size[0],w.co.y*size[1],w.co.z*size[2]))
    if bev: bmesh.ops.bevel(bm,geom=bm.edges[:]+bm.verts[:],offset=bev,segments=seg,profile=.5,affect='EDGES')
    me=bpy.data.meshes.new('box'); bm.to_mesh(me); bm.free(); me.polygons.foreach_set('use_smooth',[True]*len(me.polygons)); me.set_sharp_from_angle(angle=math.radians(50)); me.materials.append(mat)
    o=link(bpy.data.objects.new('box',me)); o.location=at; o.rotation_euler=rot; return o
def slab(outline,h,mat,at=(0,0,0),bev=.08,rot=(0,0,0),seg=4):
    """extruded 2D outline with rounded edges, centred on z"""
    bm=bmesh.new(); vs=[bm.verts.new((x,y,-h/2)) for x,y in outline]; fc=bm.faces.new(vs); r=bmesh.ops.extrude_face_region(bm,geom=[fc])
    top=[g for g in r['geom'] if isinstance(g,bmesh.types.BMVert)]
    for w in top: w.co.z=h/2
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    if bev:
        ed=[e for e in bm.edges if abs(e.verts[0].co.z-e.verts[1].co.z)<1e-6]; bmesh.ops.bevel(bm,geom=ed,offset=bev,segments=seg,profile=.5,affect='EDGES')
    me=bpy.data.meshes.new('slab'); bm.to_mesh(me); bm.free(); me.polygons.foreach_set('use_smooth',[True]*len(me.polygons)); me.set_sharp_from_angle(angle=math.radians(38)); me.materials.append(mat)
    o=link(bpy.data.objects.new('slab',me)); o.location=at; o.rotation_euler=rot; return o
def tube(pts,r,mat,cyc=False,taper=None,res=10,caps=True):
    cu=bpy.data.curves.new('t','CURVE'); cu.dimensions='3D'; cu.bevel_depth=r; cu.bevel_resolution=5; cu.use_fill_caps=caps; cu.resolution_u=res
    sp=cu.splines.new('BEZIER'); sp.bezier_points.add(len(pts)-1); sp.use_cyclic_u=cyc
    for i,(b,p) in enumerate(zip(sp.bezier_points,pts)): b.co=p; b.handle_left_type=b.handle_right_type='AUTO'; b.radius=taper[i] if taper else 1
    cu.materials.append(mat); return link(bpy.data.objects.new('t',cu))
def ring(R,r,mat,at=(0,0,0),rot=(0,0,0),seg=72): 
    v=[];f=[];n=20
    for i in range(seg):
        a=2*math.pi*i/seg
        for j in range(n): b=2*math.pi*j/n; v.append(((R+r*math.cos(b))*math.cos(a),(R+r*math.cos(b))*math.sin(a),r*math.sin(b)))
    for i in range(seg):
        for j in range(n): f.append((i*n+j,((i+1)%seg)*n+j,((i+1)%seg)*n+(j+1)%n,i*n+(j+1)%n))
    o=mesh('ring',v,f,mat,angle=180); o.location=at; o.rotation_euler=rot; return o
_img={}
def imgmat(name,rough=.3,coat=.6,path=None):
    m=P('#ffffff',rough,0,coat); n,l,b=nodes(m); im=bpy.data.images.load(path or f'{HERE}/decals/{name}.png',check_existing=True); t=n.new('ShaderNodeTexImage'); t.image=im; t.extension='CLIP'
    l.new(t.outputs['Color'],b.inputs['Base Color']); l.new(t.outputs['Alpha'],b.inputs['Alpha']); b.inputs['Emission Strength'].default_value=.12; l.new(t.outputs['Color'],b.inputs['Emission Color']); return m,im.size[0]/im.size[1]
def bake(o):
    """freeze location/rotation into the mesh"""
    dg=bpy.context.evaluated_depsgraph_get(); dg.update(); return o
def tree(objs):
    bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get(); V=[];F=[]
    for o in objs:
        e=o.evaluated_get(dg); me=e.to_mesh(); b=len(V); V+= [o.matrix_world@w.co for w in me.vertices]; F+=[tuple(b+i for i in p.vertices) for p in me.polygons]; e.to_mesh_clear()
    return BVHTree.FromPolygons(V,F)
def stick(objs,name,at,d,w,roll=0,off=.012,lift=.0,corner=(1,1),up=(0,0,1),n=26,rough=.3,relax=3):
    """press a sticker onto a surface: 'at' is a point outside it, 'd' the way it is pressed"""
    objs=objs if isinstance(objs,(list,tuple)) else [objs]; bt=tree(objs); m,asp=imgmat(name,rough); h=w/asp; d=Vector(d).normalized(); N=-d; U=Vector(up); X=U.cross(N).normalized(); Y=N.cross(X).normalized()
    R=Matrix.Rotation(math.radians(roll),3,N); X=R@X; Y=R@Y; at=Vector(at); D=[];uv=[]
    for j in range(n):
        for i in range(n):
            u,vv=i/(n-1),j/(n-1); o=at+X*(u-.5)*w+Y*(vv-.5)*h; hit=bt.ray_cast(o,d); D.append((o,hit[3])); uv.append((u,vv))
    k=[x[1] for x in D if x[1] is not None]
    if not k: raise Exception('sticker missed '+name)
    c=sorted(k)[len(k)//2]; far=c+w*.35; V=[]
    for (o,x),(u,vv) in zip(D,uv):
        x=min(x if x is not None else far,far); q=max(0,((u if corner[0]>0 else 1-u)+(vv if corner[1]>0 else 1-vv)-1.35)/.65); V.append(o+d*(x-off-lift*q*q))
    # relax so the paper bends gently instead of following every bump
    for _ in range(relax):
        V=[ (V[j*n+i]*2+V[j*n+max(i-1,0)]+V[j*n+min(i+1,n-1)]+V[max(j-1,0)*n+i]+V[min(j+1,n-1)*n+i])/6 if 0<i<n-1 and 0<j<n-1 else V[j*n+i] for j in range(n) for i in range(n)]
    V=[v+N*off*.6 for v in V]
    F=[(j*n+i,j*n+i+1,(j+1)*n+i+1,(j+1)*n+i) for j in range(n-1) for i in range(n-1)]
    return mesh('st_'+name,[tuple(v) for v in V],F,m,angle=180,uv=uv)
def wrap(prof,name,zc,w,ang=-90,at=(0,0,0),roll=0,off=.015,n=40,rough=.3,lift=0,corner=(1,1)):
    """bend a label round a turned object; ang is where it faces, -90 is the camera side"""
    m,asp=imgmat(name,rough); h=w/asp; ps=[(z,r) for r,z in curve_pts(prof,6)]
    def R(z):
        best=0
        for (z0,r0),(z1,r1) in zip(ps,ps[1:]):
            if min(z0,z1)-1e-6<=z<=max(z0,z1)+1e-6: best=max(best,r0+(r1-r0)*((z-z0)/(z1-z0)) if abs(z1-z0)>1e-6 else max(r0,r1))
        return best or min(ps,key=lambda t:abs(t[0]-z))[1]
    rc=R(zc); sl=(R(zc+.05)-R(zc-.05))/.1; off*=math.sqrt(1+sl*sl); cr,sr=math.cos(math.radians(roll)),math.sin(math.radians(roll)); V=[];uv=[]
    for j in range(n):
        for i in range(n):
            u,v=i/(n-1),j/(n-1); x=(u-.5)*w; y=(v-.5)*h; x,y=x*cr-y*sr,x*sr+y*cr; z=zc+y; r=R(z)+off; q=max(0,((u if corner[0]>0 else 1-u)+(v if corner[1]>0 else 1-v)-1.35)/.65); r+=lift*q*q
            a=math.radians(ang)+x/rc; V.append((at[0]+r*math.cos(a),at[1]+r*math.sin(a),at[2]+z)); uv.append((u,v))
    F=[(j*n+i,j*n+i+1,(j+1)*n+i+1,(j+1)*n+i) for j in range(n-1) for i in range(n-1)]
    return mesh('wr_'+name,V,F,m,angle=180,uv=uv)
def grains(mats,count,place,size=(.05,.05,.16),sub=2):
    ms=[]
    for mt in mats:
        bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=sub,radius=1)
        for w in bm.verts: w.co=Vector((w.co.x*size[0],w.co.y*size[1],w.co.z*size[2]))
        me=bpy.data.meshes.new('gr'); bm.to_mesh(me); bm.free(); me.polygons.foreach_set('use_smooth',[True]*len(me.polygons)); me.materials.append(mt); ms.append(me)
    for i in range(count):
        loc,nr=place(i); o=link(bpy.data.objects.new('gr',random.choice(ms))); o.location=loc
        t=Vector(nr).cross(Vector((random.random()-.5,random.random()-.5,random.random()-.5))).normalized()+Vector(nr)*random.uniform(-.25,.35); o.rotation_mode='QUATERNION'; o.rotation_quaternion=t.to_track_quat('Z','Y'); s=random.uniform(.8,1.15); o.scale=(s,s,s)
def dome(R,h,z0=0,c=(0,0)):
    def f(i):
        a=random.random()*2*math.pi; k=math.sqrt(random.random()); x,y=R*k*math.cos(a),R*k*math.sin(a); z=h*math.sqrt(max(0,1-k*k*.98)); n=Vector((x/R/R,y/R/R,z/h/h+.05)).normalized(); return (c[0]+x,c[1]+y,z0+z),n
    return f
def leaf(L,W,mat,at,rot,curl=.25,n=16):
    V=[];F=[]
    for i in range(n+1):
        t=i/n; wd=W*math.sin(math.pi*t**.8)**.9 if 0<t<1 else 0
        for s in (-1,-.5,0,.5,1): V.append((L*t,wd*s,curl*math.sin(math.pi*t)*L*.4+abs(s)*wd*.35))
    for i in range(n):
        for j in range(4): F.append((i*5+j,(i+1)*5+j,(i+1)*5+j+1,i*5+j+1))
    o=mesh('leaf',V,F,mat,angle=180); o.location=at; o.rotation_euler=rot; md=o.modifiers.new('s','SOLIDIFY'); md.thickness=.02; return o
def text3d(t,size,ext,bev,mat,at,rot,font=HERE+'/fonts/ArchivoBlack.ttf',side=None):
    cu=bpy.data.curves.new('tx','FONT'); cu.body=t; cu.font=bpy.data.fonts.load(font,check_existing=True); cu.size=size; cu.extrude=ext; cu.bevel_depth=bev; cu.bevel_resolution=4; cu.align_x='CENTER'; cu.align_y='CENTER'; cu.materials.append(mat)
    o=link(bpy.data.objects.new('tx',cu)); o.location=at; o.rotation_euler=rot; return o
def light(at,to,size,power,col='#ffffff',shape='RECTANGLE',sy=None):
    ld=bpy.data.lights.new('l','AREA'); ld.energy=power; ld.color=hexc(col)[:3]; ld.shape=shape; ld.size=size; ld.size_y=sy or size
    o=bpy.data.objects.new('l',ld); bpy.context.scene.collection.objects.link(o); o.location=at; o.rotation_euler=(Vector(to)-Vector(at)).to_track_quat('-Z','Y').to_euler(); return o
def shoot(out,roll=-12,yaw=0,pitch=0,elev=24,res=512,samples=64,pad=1.04,lens=85,rim=(PINK,TEAL),key=1,frame=None):
    """tilt the whole thing, light it, fit it to the picture, and take it"""
    s=bpy.context.scene; bpy.context.view_layer.update()
    P_=Matrix.Rotation(math.radians(roll),4,'Y')@Matrix.Rotation(math.radians(pitch),4,'X')@Matrix.Rotation(math.radians(yaw),4,'Z')
    dg=bpy.context.evaluated_depsgraph_get(); pts=[]
    for o in obs: o.matrix_world=P_@o.matrix_world
    bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get()
    for o in obs:
        e=o.evaluated_get(dg)
        if len(e.bound_box): pts+=[o.matrix_world@Vector(c) for c in e.bound_box]
        me=e.to_mesh(); 
        if me and len(me.vertices)>60: pts=pts[:-8]+[o.matrix_world@w.co for w in list(me.vertices)[::3]]
        e.to_mesh_clear()
    c=sum((Vector((min(p[i] for p in pts) if i==j else 0 for i in range(3)))+Vector((max(p[i] for p in pts) if i==j else 0 for i in range(3))) for j in range(3)),Vector())/2
    R=max((p-c).length for p in pts)
    cam=bpy.data.cameras.new('c'); cam.lens=lens; co=bpy.data.objects.new('c',cam); s.collection.objects.link(co); s.camera=co
    d=Vector((0,-math.cos(math.radians(elev)),math.sin(math.radians(elev)))); co.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler(); co.location=c+d*R*9
    s.render.resolution_x=s.render.resolution_y=res; tgt=c
    for _ in range(5):
        bpy.context.view_layer.update(); q=[world_to_camera_view(s,co,p) for p in pts]; x0,x1,y0,y1=min(a.x for a in q),max(a.x for a in q),min(a.y for a in q),max(a.y for a in q); k=max(x1-x0,y1-y0)*pad
        cam.lens/=k; cam.shift_x=0; 
        rx=co.matrix_world.to_3x3()@Vector((1,0,0)); ry=co.matrix_world.to_3x3()@Vector((0,1,0)); dist=(co.location-c).length; fw=36/cam.lens*dist
        co.location+=rx*(((x0+x1)/2-.5)/k)*fw+ry*(((y0+y1)/2-.5)/k)*fw
    e=R*R*key
    light(c+Vector((-1.5,-2.2,2.6))*R,c,R*1.9,70*e); light(c+Vector((.6,-3.2,.5))*R,c,R*1.3,16*e)
    light(c+Vector((2.6,.5,1.2))*R,c,R*.7,60*e,rim[1],sy=R*2.4); light(c+Vector((-2.6,1.2,-.3))*R,c,R*.7,55*e,rim[0],sy=R*2.4); light(c+Vector((.2,1.6,2.6))*R,c,R*1.6,45*e)
    w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True; n,l=w.node_tree.nodes,w.node_tree.links; bg=next(x for x in n if x.type=='BACKGROUND'); tc=n.new('ShaderNodeTexCoord'); sx=n.new('ShaderNodeSeparateXYZ'); r=n.new('ShaderNodeValToRGB'); mr=n.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value=-1
    l.new(tc.outputs['Generated'],sx.inputs[0]); l.new(sx.outputs['Z'],mr.inputs['Value']); l.new(mr.outputs[0],r.inputs[0]); el=r.color_ramp.elements; el[0].position=.12; el[0].color=(.34,.31,.42,1); el[1].position=.62; el[1].color=(.75,.78,.85,1); l.new(r.outputs[0],bg.inputs[0]); bg.inputs[1].default_value=.75
    s.render.engine='CYCLES'; cy=s.cycles; cy.device='CPU'; cy.samples=samples; cy.use_adaptive_sampling=True; cy.adaptive_threshold=.03; cy.use_denoising=True; cy.max_bounces=8; cy.diffuse_bounces=3; cy.glossy_bounces=4; cy.transparent_max_bounces=24; cy.caustics_reflective=cy.caustics_refractive=False
    s.render.film_transparent=True; s.view_settings.view_transform='Khronos PBR Neutral'; s.view_settings.look='None'; s.view_settings.exposure=.12
    s.render.image_settings.file_format='PNG'; s.render.image_settings.color_mode='RGBA'; s.render.threads_mode='AUTO'; s.render.filepath=out; bpy.ops.render.render(write_still=True)
