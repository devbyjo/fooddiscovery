import json,sys
from lib import *; from parts import *; from crop import B
from scipy.optimize import least_squares
from multiprocessing import Pool
sm=[1,.76,.27,0]
def stops_lin(t,c):  # t 0..1, c 4x3
    t=np.clip(t,0,1)*3; i=np.minimum(t.astype(int),2); f=(t-i)[:,None]; return c[i]*(1-f)+c[i+1]*f
def model(p,x,y,nb,bx):
    x0,y0,x1,y1=bx; w,h=x1-x0,y1-y0; ang,c=p[0],p[1:13].reshape(4,3); L=max(w,h); mx,my=(x0+x1)/2,(y0+y1)/2
    ca,sa=np.cos(ang),np.sin(ang); R=(abs(ca)*w+abs(sa)*h)/2; out=stops_lin(((x-mx)*ca+(y-my)*sa)/(2*R)+.5,c)
    for k in range(nb):
        cx,cy,rx,ry,rot,a,*col=p[13+9*k:22+9*k]; dx,dy=x-(x0+cx*w),y-(y0+cy*h); cr,sr=np.cos(rot),np.sin(rot)
        d=np.sqrt(((dx*cr+dy*sr)/(rx*L))**2+((-dx*sr+dy*cr)/(ry*L))**2); al=(a*np.interp(d,[0,1/3,2/3,1],sm))[:,None]; out=out*(1-al)+np.array(col)*al
    return out
def faces(n,box,up):
    x0,y0,x1,y1=FB[n]; bx,by=box[0],box[1]; m=np.zeros(((box[3]-by)*up,(box[2]-bx)*up),bool); m[(y0-by)*up:(y1-by)*up,(x0-bx)*up:(x1-bx)*up]=True; return m
NOCLIP={'chilli','burger','fries'}
def masks(n):
    box=B[n]; up=2; ms=[raster(d,box,up) for _,d in P[n]]; sil=raster(S[n],box,up) if n in S else None; fac=faces(n,box,up)
    clip=[k=='stem' or not(n in NOCLIP or k=='rice') for k,_ in P[n]]; ms=[m&sil if c else m for m,c in zip(ms,clip)]; out=[]
    for i,m in enumerate(ms):
        v=m.copy()
        for q in ms[i+1:]: v&=~cv2.dilate(q.astype(np.uint8),np.ones((5,5))).astype(bool)
        solid=cv2.resize((A[box[1]:box[3],box[0]:box[2]]>250).astype(np.uint8),None,fx=up,fy=up,interpolation=0); v&=solid.astype(bool); big=v.sum()>8000
        e=cv2.erode(v.astype(np.uint8),cv2.getStructuringElement(2,(9,9) if big else (5,5))).astype(bool)
        if e.sum()<60: e=v if v.sum()>30 else m
        f=e&~fac; out.append((m,f if f.sum()>80 else e))
    return out,clip
def job(a):
    n,i=a; box=B[n]; ms,_=masks(n); m,vis=ms[i]; name=P[n][i][0]
    ys,xs=np.nonzero(vis); xs=xs/2+box[0]+.25; ys=ys/2+box[1]+.25; my,mx=np.nonzero(m); bx=(mx.min()/2+box[0],my.min()/2+box[1],mx.max()/2+box[0]+.5,my.max()/2+box[1]+.5)
    img=cv2.GaussianBlur(RGB,(0,0),.6); col=np.stack([cv2.remap(img[...,c],(xs-.5).astype(np.float32)[None],(ys-.5).astype(np.float32)[None],1)[0] for c in range(3)],1) if len(xs)<32000 else img[ys.astype(int),xs.astype(int)]
    rng=np.random.default_rng(1); k=min(len(xs),2600); s=rng.choice(len(xs),k,replace=False); x,y,c=xs[s],ys[s],col[s]
    area=len(xs)/4; nb=0 if area<60 else 1 if area<500 else 2 if area<2000 else 4 if area<9000 else 6
    if name.startswith('fold'): nb=4
    X=np.c_[(x-x.mean()),(y-y.mean())]; g=np.linalg.lstsq(X,c-c.mean(0),rcond=None)[0]; u=np.linalg.svd(g)[0][:,0]; ang=np.arctan2(u[1],u[0])
    p=np.r_[ang,np.tile(c.mean(0),4)]; lo=[-20]+[0]*12; hi=[20]+[255]*12
    def run(p,nb,nf): return least_squares(lambda q:(model(q,x,y,nb,bx)-c).ravel()/8,np.clip(p,np.array(lo)+1e-6,np.array(hi)-1e-6),bounds=(lo,hi),x_scale=np.maximum(np.abs(np.array(hi)-np.array(lo))/10,.02),loss='soft_l1',max_nfev=nf).x
    p=run(p,0,30); w,h=bx[2]-bx[0],bx[3]-bx[1]; L=max(w,h)
    for j in range(nb):
        r=c-model(p,x,y,j,bx); best=(0,None)
        for q in rng.choice(k,50):
            for rad in (.15,.3):
                wt=np.exp(-((x-x[q])**2+(y-y[q])**2)/(2*(rad*L/2)**2)); v=(r*wt[:,None]).sum(0)/np.sqrt(wt.sum()+1); sc=np.linalg.norm(v)
                if sc>best[0]: best=(sc,(q,rad,(r*wt[:,None]).sum(0)/wt.sum()))
        q,rad,d=best[1]; co=np.clip(model(p,x[q:q+1],y[q:q+1],j,bx)[0]+d*2.2,5,250)
        p=np.r_[p,(x[q]-bx[0])/w,(y[q]-bx[1])/h,rad*1.3,rad*1.3,.1,.5,co]; lo+=[-.4,-.4,.05,.05,-20,0,0,0,0]; hi+=[1.4,1.4,1.6,1.6,20,1,255,255,255]
        p=run(p,j+1,25 if j<nb-1 else 60)
    err=np.abs(model(p,x,y,nb,bx)-c).mean()
    return n,i,name,p.tolist(),nb,bx,float(err),area
if __name__=='__main__':
    names=sys.argv[1:] or list(B); 
    try: out=json.load(open('fit.json'))
    except Exception: out={}
    jobs=[(n,i) for n in names for i in range(len(P[n])) if P[n][i][0]!='cut']
    with Pool() as pool:
        for r in pool.imap_unordered(job,jobs): out.setdefault(r[0],{})[r[2]]=dict(p=r[3],nb=r[4],bx=r[5],err=r[6]); print(r[0],r[2],round(r[6],1),int(r[7]),flush=True)
    json.dump(out,open('fit.json','w'))
