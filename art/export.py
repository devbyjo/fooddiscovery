"""Trim every render, save it for the app, and make the small die-cut versions for the map."""
import json,os
from pathlib import Path
from PIL import Image, ImageFilter, ImageChops
import numpy as np
A=Path('/home/claude/art'); O=Path('/home/claude/tindi/src/art'); O.mkdir(exist_ok=True)
FOOD='dosa idli filter latte biryani meals croissant cake sundae burger pizza beer chowchow chaat pourover iced flight'.split()
ST='metro signal duck peanut flowers bandstand gem cloche heart flag spoon talk chilli'.split()
R={**{k:k for k in FOOD},'plate_hungry':'plate-hungry','plate_lonely':'plate-lonely','plate_lost':'plate-lost','m_loved':'m-loved','m_fine':'m-fine','m_no':'m-no','ask':'ask','lists':'lists','pick':'pick','pickfront':'machine','logo':'logo','tree3':'tree','buzz':'buzz',**{f'plates{i}':f'level-{i}' for i in range(1,6)},**{f'st_{b}':f'st-{b}' for b in ST}}
MAX={'f':300,'m':200,'p':420,'ask':220,'lists':240,'pick':200,'machine':640,'logo':420,'tree':140,'buzz':240,**{f'level-{i}':260 for i in range(1,6)},**{f'st-{b}':300 for b in ST+['tree']}}
def load(k):
    for d in ('out660','out512','out448','out440','out340','out320'):
        p=A/d/f'{k}.png'
        if p.exists(): im=Image.open(p).convert('RGBA'); a=im.getchannel('A').point(lambda v:255 if v>10 else 0); return im.crop(a.getbbox())
tot=0
for k,n in [*R.items(),('tree3','st-tree')]:
    im=load(k)
    if not im: print('missing',k); continue
    mx=440 if k in FOOD else MAX.get(n) or MAX[n[0]]; s=min(1,mx/max(im.size)); L=im.resize((round(im.width*s),round(im.height*s)),3) if s<1 else im
    L.save(O/f'{n}.webp',quality=84,alpha_quality=90,method=6); tot+=os.path.getsize(O/f'{n}.webp')
    if k in FOOD:
        h=184; pad=13; s=(h-2*pad)/max(im.size); S=im.resize((round(im.width*s),round(im.height*s)),3); C=Image.new('RGBA',(S.width+2*pad,S.height+2*pad)); C.paste(S,(pad,pad))
        a=C.getchannel('A').filter(ImageFilter.GaussianBlur(.6)); e=a.point(lambda v:255 if v>110 else 0).filter(ImageFilter.MaxFilter(13)).filter(ImageFilter.GaussianBlur(3.2)).point(lambda v:max(0,min(255,int((v-105)*9)))).filter(ImageFilter.GaussianBlur(.7))
        B=Image.new('RGBA',C.size,(255,255,255,0)); B.putalpha(e); B=Image.composite(Image.new('RGBA',C.size,(255,255,255,255)),B,e); B.putalpha(e); B.alpha_composite(C); sh=Image.new('RGBA',C.size,(23,18,43,0)); sh.putalpha(ImageChops.offset(e,0,4).filter(ImageFilter.GaussianBlur(4)).point(lambda v:int(v*.34))); sh.alpha_composite(B); B=sh; m='s-you' if k=='f_you' else f's-{n}'; B.save(O/f'{m}.webp',quality=86,method=6); tot+=os.path.getsize(O/f'{m}.webp')
    if k=='pickfront':
        al=np.array(L.getchannel('A'))<40; y=int(L.height*.5); H=[]
        xs=np.where(al[y])[0]; runs=np.split(xs,np.where(np.diff(xs)>1)[0]+1)
        for r in runs:
            if r[0]<4 or r[-1]>L.width-5 or len(r)<L.width*.08: continue
            cx=(r[0]+r[-1])//2; ys=np.where(al[:,cx])[0]; c=[q for q in np.split(ys,np.where(np.diff(ys)>1)[0]+1) if q[0]<=y<=q[-1]][0]; H.append(dict(x=round(float(r[0]/L.width),4),y=round(float(c[0]/L.height),4),w=round(len(r)/L.width,4),h=round(len(c)/L.height,4)))
        json.dump(dict(ratio=round(L.width/L.height,4),holes=H),open(O/'machine.json','w')); print(H)
print(len(list(O.glob('*.webp'))),'files',tot//1024,'KB')
# avatar parts keep the same canvas, so the app can stack them
from pathlib import Path as _P
C=O/'chars'; C.mkdir(exist_ok=True); t=0
for f in sorted((A/'chars460').glob('*.png')):
    im=Image.open(f).convert('RGBA').resize((440,440),3); im.save(C/f'{f.stem}.webp',quality=80,alpha_quality=85,method=6); t+=os.path.getsize(C/f'{f.stem}.webp')
print(len(list(C.glob('*.webp'))),'avatar parts',t//1024,'KB')
