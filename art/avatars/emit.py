import json; from lib import *; from parts import *; from crop import B
from fit import NOCLIP
fit=json.load(open('fit.json')); H=lambda c:'#%02x%02x%02x'%tuple(int(round(max(0,min(255,v)))) for v in c)
n1=lambda v:f'{v:.2f}'.rstrip('0').rstrip('.')
from svgpathtools import parse_path
def bbox(n):
    m=raster(S[n],B[n],2) if n not in NOCLIP else None
    if n in NOCLIP or n=='sushi': m=np.any([raster(d,B[n],2) for _,d in P[n]],0) if n!='sushi' else m
    y,x=np.nonzero(m); return x.min()/2+B[n][0],y.min()/2+B[n][1],x.max()/2+B[n][0]+.5,y.max()/2+B[n][1]+.5
VB={}
for n in B:
    x0,y0,x1,y1=bbox(n); 
    if n=='chilli': x1=max(x1,492)
    s=max(x1-x0,y1-y0)*1.05; VB[n]=(round((x0+x1)/2-s/2,1),round((y0+y1)/2-s/2,1),round(s,1))
def rel(d): # shorter paths
    return d.replace(',',' ').replace('.0 ',' ').replace('.0C','C').replace('.0Z','Z')
def body(n):
    de=f'<clipPath id="o"><path d="{rel(S[n]+(HOLE if n=='donut' else ''))}" clip-rule="evenodd"/></clipPath>' if n in S and n!='burger' else ''; g=''; used=False
    for i,(k,d) in enumerate(P[n]):
        if k=='cut': continue
        f=fit[n][k]; p=f['p']; x0,y0,x1,y1=f['bx']; w,h=x1-x0,y1-y0; L=max(w,h); a=p[0]; c=np.array(p[1:13]).reshape(4,3); R=(abs(np.cos(a))*w+abs(np.sin(a))*h)/2; mx,my=(x0+x1)/2,(y0+y1)/2
        de+=f'<linearGradient id="l{i}" gradientUnits="userSpaceOnUse" x1="{mx-np.cos(a)*R:.1f}" y1="{my-np.sin(a)*R:.1f}" x2="{mx+np.cos(a)*R:.1f}" y2="{my+np.sin(a)*R:.1f}">'+''.join(f'<stop offset="{o}" stop-color="{H(q)}"/>' for o,q in zip((0,.333,.667,1),c))+'</linearGradient>'
        t=f'<path d="{rel(d)}" fill="url(#l{i})"/>'
        for j in range(f['nb']):
            cx,cy,rx,ry,rot,al,*col=p[13+9*j:22+9*j]
            if al<.03: continue
            q=H(col); de+=f'<radialGradient id="r{i}{chr(97+j)}" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform="translate({x0+cx*w:.1f} {y0+cy*h:.1f}) rotate({np.degrees(rot)%360:.1f}) scale({rx*L:.1f} {ry*L:.1f})">'+''.join(f'<stop offset="{o}" stop-color="{q}" stop-opacity="{n1(al*v)}"/>' for o,v in zip((0,.333,.667,1),(1,.76,.27,0)))+'</radialGradient>'
            t+=f'<path d="{rel(d)}" fill="url(#r{i}{chr(97+j)})"/>'
        clip=k=='stem' or not(n in NOCLIP or k=='rice'); g+=f'<g clip-path="url(#o)">{t}</g>' if clip else t
    g=g.replace('</g><g clip-path="url(#o)">','')
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb(n)}" width="560" height="560"><defs>{de}</defs>{g}</svg>'
vb=lambda n:f'{VB[n][0]} {VB[n][1]} {VB[n][2]} {VB[n][2]}'
from moods import MOODS,face
svg=lambda n,s:f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb(n)}" width="560" height="560">{s}</svg>'
if __name__=='__main__':
    import os,glob
    for f in glob.glob('out/*.svg'): os.remove(f)
    tot=0
    for n in B:
        for k,t in [('body',body(n))]+[(m,svg(n,face(n,m,VB[n]))) for m in MOODS]: open(f'out/{n}.{k}.svg','w').write(t); tot+=len(t)
    print('bytes',tot)
