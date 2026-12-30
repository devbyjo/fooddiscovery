from playwright.sync_api import sync_playwright
C=dict(coral='#ff8a63',peach='#ffc68c',sage='#e4e6d6',teal='#4fb9e0',peri='#6d8fe6',orchid='#e08fcf',pink='#f03d80',mint='#a3f5b2',violet='#6546ec',ink='#17122b',white='#fffdf6',yellow='#ffd84d')
def bars(w,h,seed=3,col='#17122b'):
    x=0;o='';s=seed
    while x<w:
        s=(s*16807)%2147483647;a=2+s%5;s=(s*16807)%2147483647;b=2+s%4
        o+=f'<rect x="{x}" width="{min(a,w-x)}" height="{h}" fill="{col}"/>';x+=a+b
    return f'<svg width="{w}" height="{h}">{o}</svg>'
def star(n,r1,r2,fill,edge='#fffdf6',inner='',size=300,sw=16):
    import math
    pts=' '.join(f'{size/2+(r1 if i%2==0 else r2)*math.cos(i*math.pi/n-math.pi/2):.1f},{size/2+(r1 if i%2==0 else r2)*math.sin(i*math.pi/n-math.pi/2):.1f}' for i in range(2*n))
    return f'<svg width="{size}" height="{size}" viewBox="0 0 {size} {size}"><polygon points="{pts}" fill="{fill}" stroke="{edge}" stroke-width="{sw}" stroke-linejoin="round" paint-order="stroke"/>{inner}</svg>'
face=lambda c='#17122b',m='M95 175Q150 240 205 175':f'<ellipse cx="118" cy="125" rx="12" ry="21" fill="{c}"/><ellipse cx="182" cy="125" rx="12" ry="21" fill="{c}"/><path d="{m}" fill="none" stroke="{c}" stroke-width="13" stroke-linecap="round"/>'
T=lambda t,bg,fg,size=92,extra='':f'<div class="t" style="background:{bg};color:{fg};font-size:{size}px;{extra}">{t}</div>'
D={}
D['smiley']=f'<svg width="300" height="300"><circle cx="150" cy="150" r="138" fill="{C["yellow"]}" stroke="#fffdf6" stroke-width="16"/>{face()}</svg>'
D['smileypink']=f'<svg width="300" height="300"><circle cx="150" cy="150" r="138" fill="{C["pink"]}" stroke="#fffdf6" stroke-width="16"/>{face("#fffdf6")}</svg>'
D['smileymint']=star(8,140,112,C['mint'],inner=face())
D['burstpink']=star(12,142,116,C['pink'],inner=f'<text x="150" y="172" text-anchor="middle" font-size="74" class="c" fill="#fffdf6">HOT!</text>')
D['burstviolet']=star(10,142,114,C['violet'],inner=f'<text x="150" y="140" text-anchor="middle" font-size="58" class="c" fill="{C["mint"]}">NO.</text><text x="150" y="208" text-anchor="middle" font-size="84" class="c" fill="{C["mint"]}">1</text>')
D['burstrs']=star(14,142,120,C['yellow'],inner=f'<text x="150" y="182" text-anchor="middle" font-size="92" class="c" fill="{C["ink"]}">₹40</text>')
D['heart']=f'<svg width="300" height="280" viewBox="0 0 300 280"><path d="M150 262C20 170 14 96 34 60C62 14 124 20 150 72C176 20 238 14 266 60C286 96 280 170 150 262Z" fill="{C["pink"]}" stroke="#fffdf6" stroke-width="16" stroke-linejoin="round"/><path d="M62 82C72 58 92 54 108 62" stroke="#fffdf6" stroke-width="13" stroke-linecap="round" fill="none"/></svg>'
D['tindi_kn']=T('ತಿಂಡಿ',C['violet'],C['mint'],118,"font-family:Kn;padding:22px 34px 4px;border:10px solid #fffdf6;border-radius:26px")
D['bisi_kn']=T('ಬಿಸಿ ಬಿಸಿ',C['pink'],'#fffdf6',104,"font-family:Kn;padding:22px 30px 2px;border:9px solid #fffdf6;border-radius:18px")
D['kaapi_kn']=T('ಕಾಫಿ',C['ink'],C['yellow'],124,"font-family:Kn;padding:22px 34px 4px;border-radius:18px")
D['oota_kn']=T('ಊಟ',C['yellow'],C['ink'],140,"font-family:Kn;padding:26px 36px 0;border:9px solid #fffdf6;border-radius:100px")
D['kaapi']=f'<div class="t" style="background:#fffdf6;color:{C["ink"]};padding:26px 34px;border-radius:14px;text-align:left"><div style="font-size:124px;font-stretch:100%;line-height:.9">kaapi</div><div style="display:flex;gap:18px;align-items:center;margin-top:16px;font-size:32px;font-stretch:80%"><b style="background:{C["pink"]};color:#fff;padding:5px 12px">STRONG</b><span>LESS SUGAR</span></div></div>'
D['by2']=T('1 BY 2',C['mint'],C['ink'],116,"border:10px solid #17122b;border-radius:16px")
D['crispy']=T('CRISPY',C['pink'],'#fffdf6',130,"padding:16px 30px")
D['extra']=T('EXTRA<br>CHUTNEY',C['mint'],C['ink'],84,"line-height:.9;padding:20px 26px;border-radius:14px")
D['swalpa']=T('swalpa adjust maadi','#fffdf6',C['ink'],62,"border-radius:90px;padding:16px 38px;font-stretch:82%")
D['handle']=f'<div class="t" style="background:{C["yellow"]};color:{C["ink"]};padding:0 26px;font-size:78px;display:flex;align-items:center;gap:20px"><i class="hz"></i>CAUTION HOT<i class="hz"></i></div>'
D['fragile']=T('↑ HANDLE<br>WITH LOVE ↑',C['coral'],'#fffdf6',66,"line-height:.95;border:8px solid #fffdf6")
D['parcel']=T('PARCEL',C['violet'],'#fffdf6',120,"border-radius:12px;font-style:normal")
D['fullplate']=T('FULL<br>PLATE',C['coral'],C['ink'],110,"line-height:.84;border-radius:14px;border:9px solid #fffdf6")
D['barcode']=f'<div class="t" style="background:#fffdf6;padding:20px 24px 10px;font-size:44px;color:{C["ink"]};font-stretch:100%;font-weight:600;letter-spacing:.12em">{bars(290,120)}<br>560 001</div>'
D['barmint']=f'<div class="t" style="background:{C["mint"]};padding:18px 20px;line-height:0">{bars(220,150,11)}</div>'
D['weekend']=T('WEEKEND ONLY',C['teal'],C['ink'],76,"border-radius:10px")
D['fresh']=T('FRESH',C['mint'],C['violet'],128,"border-radius:100px;padding:14px 40px")
D['iced']=T('ICED',C['teal'],'#fffdf6',150,"border:10px solid #fffdf6;border-radius:20px")
D['cheers']=T('CHEERS',C['violet'],C['yellow'],112,"border-radius:14px;border:9px solid #fffdf6")
D['spicy']=T('SPICY ×3',C['ink'],C['coral'],100,"border-radius:12px")
D['slice']=T('LAST SLICE',C['violet'],'#fffdf6',92,"border-radius:100px;padding:16px 40px")
D['butter']=T('100% BUTTER',C['peri'],'#fffdf6',86,"border-radius:12px")
D['tag']=f'<div class="t" style="background:#fffdf6;color:{C["ink"]};border-radius:18px;padding:18px 26px;font-size:64px;text-align:left;line-height:.95"><span style="font-size:30px;font-stretch:90%;display:block;color:{C["pink"]}">TABLE NO.</span>12B</div>'
D['stripes']=f'<div style="width:560px;height:90px;background:repeating-linear-gradient(115deg,{C["ink"]} 0 34px,{C["yellow"]} 34px 68px)"></div>'
D['band']=f'<div style="width:560px;height:64px;display:flex">'+''.join(f'<i style="flex:1;background:{C[k]}"></i>' for k in ('mint','pink','teal','yellow','violet','coral'))+'</div>'
D['biryani']=f'<div class="t" style="background:#fffdf6;color:{C["ink"]};padding:22px 34px 24px;font-size:130px;font-stretch:88%;line-height:.86;border-radius:10px">biryani<div style="display:flex;height:22px;margin-top:20px">'+''.join(f'<i style="flex:1;background:{C[k]}"></i>' for k in ('coral','pink','violet','teal','mint','yellow'))+'</div></div>'
D['chaat']=T('chaat!',C['pink'],C['yellow'],150,"font-stretch:90%;border:10px solid #fffdf6;border-radius:24px")
D['single']=f'<div class="t" style="background:{C["ink"]};color:#fffdf6;padding:20px 28px;font-size:74px;line-height:.95;text-align:left;border-radius:10px">SINGLE<br>ORIGIN<span style="display:block;font-size:34px;color:{C["mint"]};font-stretch:88%;margin-top:8px">CHIKMAGALUR 1100 M</span></div>'
D['q']=f'<svg width="300" height="300"><circle cx="150" cy="150" r="138" fill="{C["violet"]}" stroke="#fffdf6" stroke-width="16"/><text x="150" y="222" text-anchor="middle" font-size="200" class="c" fill="{C["mint"]}">?</text></svg>'
D['chilli']=f'<svg width="300" height="220" viewBox="0 0 300 220"><g stroke="#fffdf6" stroke-width="30" stroke-linejoin="round" stroke-linecap="round"><path d="M44 70C80 40 120 60 130 96C150 150 200 170 270 160C220 210 110 210 70 140C58 116 60 92 44 70Z"/><path d="M58 62C52 44 40 34 24 32"/></g><path d="M44 70C80 40 120 60 130 96C150 150 200 170 270 160C220 210 110 210 70 140C58 116 60 92 44 70Z" fill="{C["pink"]}"/><path d="M40 74C60 44 96 44 118 70C96 66 66 74 60 92Z" fill="#1f9d57"/><path d="M58 62C52 44 40 34 24 32" stroke="#1f9d57" stroke-width="13" fill="none" stroke-linecap="round"/><path d="M92 120C104 150 126 168 156 176" stroke="#fffdf6" stroke-width="9" fill="none" stroke-linecap="round" opacity=".8"/></svg>'
D['eye']=f'<svg width="300" height="220" viewBox="0 0 300 220"><path d="M14 110C70 14 230 14 286 110C230 206 70 206 14 110Z" fill="#fffdf6" stroke="{C["ink"]}" stroke-width="14"/><circle cx="150" cy="110" r="54" fill="{C["teal"]}"/><circle cx="150" cy="110" r="26" fill="{C["ink"]}"/><circle cx="168" cy="90" r="11" fill="#fff"/></svg>'
D['pin']=f'<svg width="240" height="300" viewBox="0 0 240 300"><path d="M120 286C60 210 18 170 18 114A102 102 0 0 1 222 114C222 170 180 210 120 286Z" fill="{C["mint"]}" stroke="#fffdf6" stroke-width="16"/><circle cx="120" cy="114" r="40" fill="{C["violet"]}"/></svg>'
D['oh']=T('oh no',C['teal'],C['ink'],110,"border-radius:100px;padding:14px 40px 20px;border:9px solid #fffdf6")
D['hungry']=T('hungry!',C['violet'],C['mint'],100,"border-radius:18px;border:9px solid #fffdf6")
D['lost']=T('404',C['yellow'],C['ink'],130,"border-radius:12px;border:9px solid #17122b")
D['pick']=T("pick for me",C['mint'],C['violet'],104,"border-radius:18px;font-stretch:96%")
D['thumb']=T('YUM',C['yellow'],C['pink'],140,"border-radius:24px;border:10px solid #fffdf6")
CSS='''@font-face{font-family:A;src:url(fonts/node_modules/@fontsource-variable/archivo/files/archivo-latin-standard-normal.woff2);font-weight:100 900;font-stretch:62% 125%}
@font-face{font-family:Kn;src:url(fonts/node_modules/@fontsource-variable/anek-kannada/files/anek-kannada-kannada-standard-normal.woff2);font-weight:100 800;font-stretch:75% 125%}
@font-face{font-family:AL;src:url(fonts/node_modules/@fontsource-variable/anek-latin/files/anek-latin-latin-ext-standard-normal.woff2);font-weight:100 800}
body{margin:0;background:transparent}.d{display:inline-block;padding:6px;width:max-content}.d svg{display:block}
.t{font-family:A,Kn,AL,sans-serif;font-weight:900;font-stretch:72%;padding:14px 28px;line-height:1;text-align:center;width:max-content}.c{font-family:A,AL,sans-serif;font-weight:900;font-stretch:72%}
.hz{display:block;width:90px;height:120px;background:repeating-linear-gradient(115deg,#17122b 0 16px,#ffd84d 16px 32px)}'''
open('decals.html','w').write(f'<meta charset=utf-8><style>{CSS}</style>'+'<br>'.join(f'<div class="d" id="{k}">{v}</div>' for k,v in D.items()))
with sync_playwright() as p:
    b=p.chromium.launch(args=['--allow-file-access-from-files']);g=b.new_page(viewport={'width':1200,'height':800});g.goto('file://'+__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/decals.html');g.wait_for_timeout(600)
    for k in D: g.locator('#'+k).screenshot(path=f'decals/{k}.png',omit_background=True)
    g.add_style_tag(content='body{background:#999;zoom:.42}br{display:none}.d{margin:8px;vertical-align:middle}');g.screenshot(path='/tmp/decals.png');b.close()
print(len(D))
