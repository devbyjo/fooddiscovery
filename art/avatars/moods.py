"""The seven moods. One face, drawn once in small units around the point between the eyes, then placed on each food."""
from parts import F
MOODS=['default','happy','wink','surprised','cool','sleepy','excited']
INK='#050505'
# where the point between the eyes is, how big a unit is, the tilt, the colour of the smile, and where the z's go (across and down the drawing)
AT=dict(croissant=(227,227,1.85,0,'#f25512',.85,.17),bao=(523.4,241.6,1.81,0,'#f9640f',.86,.13),pizza=(790.4,211.5,1.62,0,'#f55204',.86,.1),avocado=(1060.3,236.3,1.65,0,'#a22c0e',.9,.3),broccoli=(1345,268.6,1.456,0,'#d0541a',.9,.1),
 sushi=(334.4,556.5,1.567,-2.7,'#f96a14',.87,.14),coffee=(637,527.5,1.8,0,'#f2540f',.9,.1),boba=(912.4,542.5,1.4,1.5,'#f05a0f',.86,.14),burger=(1238,508,1.71,0,'#fa5a10',.87,.15),chilli=(387,827,1.62,-13,'#ee3a12',.72,.13),egg=(749,836,1.66,-10,'#fb6a10',.9,.12),grapes=(1112.7,847,1.97,0,'#ff6a45',.9,.1),
 fries=(158.4,1212.9,2.14,0,'#e8260f',.9,.1),donut=(581.7,1102,2.4,0,'#ee2a1c',.9,.1))
# foods whose first drawing already is one of the moods keep that exact face
OWN=dict(bao='default',avocado='default',broccoli='default',sushi='default',boba='default',grapes='default',croissant='wink',coffee='wink',burger='happy',egg='happy',pizza='cool',chilli='cool')
c=lambda x,y,r,f:f'<circle cx="{x}" cy="{y}" r="{r}" fill="{f}"/>'
ln=lambda d,w,k:f'<path d="{d}" fill="none" stroke="{k}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"/>'
eye=lambda x,y,r,px,py,pr:c(x,y,r,'#fff')+c(px,py,pr,INK)
arc=lambda x0,y0,x1,y1,d,w=4.2,k=INK:ln(f'M{x0},{y0}C{x0+(x1-x0)*.06:.2f},{y0+d*1.33:.2f} {x1-(x1-x0)*.06:.2f},{y1+d*1.33:.2f} {x1},{y1}',w,k)
smile=lambda y,k:ln(f'M-5.4,{y}C-3,{y+3.6} 3,{y+3.6} 5.4,{y}',3.7,k)
OPEN=lambda dy=0,p=9.2:eye(-13.6,dy,12.4,-12.3,dy+.4,p)+eye(13.2,dy,12.4,11.8,dy+.4,p)
TONGUE='#ff5e12'
REDS=dict(chilli='#a3150b',fries='#b0170c',grapes='#c01c2c')
LOW=dict(sushi=21) # closed eyes go below the seaweed, so they don't vanish into it
def zzz(vb,fx,fy):
    x,y,s=vb; u=s/150; X,Y=x+s*fx,y+s*fy
    g=f'<g transform="translate({X:.1f} {Y:.1f}) scale({u:.3f})" fill="none" stroke-linecap="round" stroke-linejoin="round">'; d='M-11.5,-.5h6.4l-6.4,9.4h6.8M2.4,-10.4h8.6l-8.6,12h9'
    return g+f'<path d="{d}" stroke="#fff" stroke-width="6.6"/><path d="{d}" stroke="#4a49e0" stroke-width="3.7"/></g>'
def draw(m,k,RED):
    if m=='default': return OPEN()+smile(14.2,k)
    if m=='happy': return arc(-25,3.4,-6.2,3.4,-9)+arc(6.2,3.4,25,3.4,-9)+smile(11.2,k)
    if m=='wink': return eye(-14.6,.4,12.4,-12.4,.9,9.1)+arc(6.6,5.4,23.6,4.2,-6.6)+smile(13.8,k)
    if m=='surprised': return OPEN(-2.6,8.3)+'<ellipse cx="0" cy="15.9" rx="7" ry="7.6" fill="'+RED+'"/><path d="M-5.2,21C-3.4,17.8 3.4,17.8 5.2,21C3.8,24.3 -3.8,24.3 -5.2,21Z" fill="'+TONGUE+'"/>'
    if m=='cool':
        L='M-28.6,-8.5L-2.6,-8.3C-1.4,1.4 -6,9.7 -15.2,9.7C-24.6,9.7 -29.6,1.4 -28.6,-8.5Z'; R='M2.6,-8.3L28.6,-8.5C29.6,1.4 24.6,9.7 15.2,9.7C6,9.7 1.4,1.4 2.6,-8.3Z'
        return '<path d="M-26,-9C-23,-15.6 -8,-15.6 -5,-9ZM5,-9C8,-15.6 23,-15.6 26,-9Z" fill="#fff3ea"/>'+f'<path d="M-30.6,-9.2L30.6,-9.2" stroke="#fff" stroke-width="4.6" stroke-linecap="round"/><path d="{L}{R}" fill="#fff" stroke="#fff" stroke-width="4.8" stroke-linejoin="round"/><path d="{L}{R}M-4,-8.4H4V-6.2H-4Z" fill="{INK}"/>'+smile(12.4,k)
    if m=='sleepy': return arc(-25.4,0,-6.4,0,9)+arc(6.4,0,25.4,0,9)+smile(15.4,k)
    if m=='excited': return ln('M-22.4,-8.4L-8.4,-1.2L-22.4,6.2M22.4,-8.4L8.4,-1.2L22.4,6.2',4.4,INK)+f'<path d="M-9,10.2C-3,11.6 3,11.6 9,10.2C10.2,18.4 5.6,23.4 0,23.4C-5.6,23.4 -10.2,18.4 -9,10.2Z" fill="{RED}"/><path d="M-6.4,20.2C-4,15 4,15 6.4,20.2C4.8,22.4 2.6,23.4 0,23.4C-2.6,23.4 -4.8,22.4 -6.4,20.2Z" fill="{TONGUE}"/>'
def face(n,m,vb):
    if OWN.get(n)==m: return F[n]
    x,y,s,t,k,zx,zy=AT[n]; y+=LOW.get(n,0) if m in ('happy','wink','sleepy','excited') else 0; g=f'<g transform="translate({x} {y})'+(f' rotate({t})' if t else '')+f' scale({s})">{draw(m,k,REDS.get(n,'#d5200f'))}</g>'
    return g+(zzz(vb,zx,zy) if m=='sleepy' else '')
