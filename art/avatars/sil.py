from lib import *; from crop import B
S={n:trace(b,A/255) for n,b in B.items() if b[1]<1024}
R,G,Bl=RGB[...,0],RGB[...,1],RGB[...,2]; H=cv2.cvtColor(RGB.astype(np.uint8),cv2.COLOR_RGB2HSV).astype(float); h,s,v=H[...,0]*2,H[...,1]/255,H[...,2]
green=((h>70)&(h<175)&(s>.35)&(A>120)).astype(float)
sub=lambda n,m,b=None,**k: trace(b or B[n],m,**k)
S['burger.lettuce']=sub('burger',green); S['chilli.stem']=sub('chilli',green); S['grapes.leaves']=sub('grapes',green)
S['avocado.flesh']=sub('avocado',((R>185)&(G>185)&(A>120)|((R-1061)*0>0)).astype(float))
S['sushi.nori']=sub('sushi',((R<140)&(R>12)&(A>200)).astype(float),(250,440,385,549))
if __name__=='__main__':
    for k,d in S.items(): print(k,d.count('C'),d.count('L'),len(d))
