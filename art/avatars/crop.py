import os,sys
from PIL import Image,ImageDraw,ImageFont
im=Image.open(os.environ['AVATAR_SHEET']).convert('RGBA'); w=Image.new('RGBA',im.size,'white'); w.alpha_composite(im); im=w.convert('RGB')
B=dict(croissant=(40,95,375,345),bao=(380,95,665,345),pizza=(680,60,945,345),avocado=(945,50,1190,360),broccoli=(1200,65,1505,345),sushi=(150,430,465,645),coffee=(505,390,740,655),boba=(800,380,1035,660),burger=(1080,410,1390,655),chilli=(260,690,505,970),egg=(570,700,895,970),grapes=(970,695,1260,970),fries=(0,1024,317,1326),donut=(400,1024,765,1336))
if __name__=='__main__':
    f=ImageFont.load_default(13)
    def g(n,S=3):
        x0,y0,x1,y1=B[n]; c=im.crop(B[n]).resize(((x1-x0)*S,(y1-y0)*S),3); d=ImageDraw.Draw(c)
        for x in range((x0//20+1)*20,x1,20): d.line([((x-x0)*S,0),((x-x0)*S,c.height)],fill=(120,120,120) if x%100==0 else (205,205,205)); d.text(((x-x0)*S+2,0),str(x),fill='black',font=f)
        for y in range((y0//20+1)*20,y1,20): d.line([(0,(y-y0)*S),(c.width,(y-y0)*S)],fill=(120,120,120) if y%100==0 else (205,205,205)); d.text((0,(y-y0)*S+1),str(y),fill='black',font=f)
        return c
    L=list(B)
    for k in range(4):
        cs=[g(n) for n in L[k*3:k*3+3]]; m=Image.new('RGB',(sum(c.width for c in cs)+20,max(c.height for c in cs)),'white'); x=0
        for c in cs: m.paste(c,(x,0)); x+=c.width+10
        m.save(f'g{k}.png')
