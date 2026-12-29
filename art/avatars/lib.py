import os, numpy as np, cv2, potrace, re
from PIL import Image
from svgpathtools import parse_path
SRC=Image.open(os.environ['AVATAR_SHEET']).convert('RGBA'); w=Image.new('RGBA',SRC.size,'white'); w.alpha_composite(SRC); RGB=np.array(w.convert('RGB')).astype(np.float64); A=np.array(SRC)[...,3].astype(np.float64)
K=2.4; AT=dict(fries=((210,740,342,866),0),donut=((200,874,352,1004),400)) # where each is on the second sheet, and its x here
_s=Image.open(os.environ['MOOD_SHEET']).convert('RGB'); _r=np.full((330,1536,3),255.)
for (_b,_x) in AT.values():
    _c=_s.crop(_b); _c=_c.resize((round(_c.width*K),round(_c.height*K)),Image.LANCZOS); _r[:_c.height,_x:_x+_c.width]=np.array(_c)
RGB=np.concatenate([RGB,_r]); A=np.concatenate([A,np.full((330,1536),255.)])
def T(n,d): # a path in second-sheet pixels, moved here
    (x0,y0,_,_),ox=AT[n]; it=iter(re.findall(r'[A-Za-z]|-?[\d.]+',d)); o=''; 
    for t in it:
        if t.isalpha(): o+=t; continue
        y=float(next(it)); o+=f'{(float(t)-x0)*K+ox:.1f},{(y-y0)*K+1024:.1f} '
    return o.replace(' C','C').replace(' L','L').replace(' Z','Z').strip()
def trace(box,mask,up=6,blur=5,tol=0.9,big=True):
    """A soft mask in source pixels to one smooth path in source pixels."""
    x0,y0,x1,y1=box; m=mask[y0:y1,x0:x1].astype(np.float32); m=cv2.resize(m,None,fx=up,fy=up,interpolation=cv2.INTER_CUBIC); m=cv2.GaussianBlur(m,(0,0),blur); b=(m>0.5).astype(np.uint8)
    if big:
        n,l,st,_=cv2.connectedComponentsWithStats(b); k=1+np.argmax(st[1:,4]); b=(l==k).astype(np.uint8); inv=1-b; n,l,st,_=cv2.connectedComponentsWithStats(inv); keep=l[0,0]; b=(l!=keep).astype(np.uint8)
    pl=potrace.Bitmap(~b.astype(bool)).trace(turdsize=200,alphamax=1.15,opttolerance=tol*up/2.5)
    f=lambda p:f'{p.x/up+x0:.1f},{p.y/up+y0:.1f}'; d=''
    for c in pl[:1]:
        d+='M'+f(c.start_point)
        for s in c.segments: d+=('L'+f(s.c)+'L'+f(s.end_point)) if s.is_corner else ('C'+f(s.c1)+' '+f(s.c2)+' '+f(s.end_point))
        d+='Z'
    return d
def E(cx,cy,rx,ry=None,rot=0):
    ry=ry or rx; t=np.radians(rot); c,s=np.cos(t),np.sin(t); K=.5523; P=lambda x,y:f'{cx+x*c-y*s:.1f},{cy+x*s+y*c:.1f}'
    return f'M{P(rx,0)}C{P(rx,ry*K)} {P(rx*K,ry)} {P(0,ry)}C{P(-rx*K,ry)} {P(-rx,ry*K)} {P(-rx,0)}C{P(-rx,-ry*K)} {P(-rx*K,-ry)} {P(0,-ry)}C{P(rx*K,-ry)} {P(rx,-ry*K)} {P(rx,0)}Z'
def raster(d,box,up=2):
    x0,y0,x1,y1=box; m=np.zeros(((y1-y0)*up,(x1-x0)*up),np.uint8); pts=[]
    for sub in parse_path(d).continuous_subpaths():
        q=[]
        for s in sub: q+= [s.point(t) for t in np.linspace(0,1,2 if type(s).__name__=='Line' else 24,endpoint=False)]
        pts.append(np.array([[(z.real-x0)*up,(z.imag-y0)*up] for z in q]).round().astype(np.int32))
    for q in pts: cv2.fillPoly(m,[q],1)
    return m.astype(bool)
