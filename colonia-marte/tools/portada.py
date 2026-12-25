"""Propuesta de título en capas, coordenadas sobre 1600 x 900."""
from pathlib import Path
import math as m
import random
import numpy as np
from PIL import Image, ImageDraw, ImageFont

out = Path(__file__).resolve().parents[1]/'docs/capturas/apertura/little-giant-leap.png'
r = random.Random(31)
S = 2
W,H = 1600*S,900*S
def points(p):
    return [(round(x*S),round(y*S)) for x,y in p]
def poly(p,c):
    d.polygon(points(p),fill=c)
def line(p,c,w=1):
    d.line(points(p),fill=c,width=max(1,round(w*S)),joint='curve')
def oval(x,y,a,b,c):
    d.ellipse(points([(x-a,y-b),(x+a,y+b)]),fill=c)
def star(x,y,a,c):
    poly([(x,y-a),(x+.16*a,y-.2*a),(x+.75*a,y),(x+.16*a,y+.2*a),
          (x,y+a),(x-.16*a,y+.2*a),(x-.75*a,y),(x-.16*a,y-.2*a)],c)
def ribbon(p,c,w):
    for a,b in zip(p,p[1:]):
        line([a,b],c,w*r.uniform(.84,1.15))
        oval(*b,w*.46,w*.46,c)

Y,X = np.ogrid[:H,:W]
sky = np.array([[12,20,47],[24,45,77],[47,70,95],[205,102,94],[255,174,108],[245,118,61]])
v = Y/S + 23*np.cos(X/490) + 18*np.sin(X/760+Y/260)
a = np.stack([np.interp(v,[0,260,452,570,646,710],channel) for channel in sky.T],axis=2)
im = Image.fromarray(a.astype('uint8'))
d = ImageDraw.Draw(im)
cream,gold,ink = '#fff1ce','#ffbf54','#111c37'
for _ in range(415):
    x,y = r.uniform(0,1600),r.uniform(0,540)
    if 310<x<1290 and 100<y<470: continue
    q = r.uniform(.35,1.65)
    oval(x,y,q,q,r.choice(['#7184a2','#acb2b9','#fbe2af']))
for x,y,s in [(161,212,9),(522,106,6),(1386,353,8),(1095,63,5),(326,393,5),(1463,110,4)]:
    star(x,y,s,cream)
oval(242,132,23,23,'#abe3db')
oval(250,127,21,22,'#25405c')
oval(1196,651,109,109,'#ffd283')
oval(1196,651,100,100,'#ffe5a1')
for _ in range(65):
    x,y = r.uniform(0,1600),r.uniform(509,656)
    if 580<x<1020: continue
    l=r.uniform(12,187)
    poly([(x,y),(x+l*.7,y-3),(x+l,y),(x+l*.4,y+r.uniform(1,5))],r.choice(['#ee9270','#ffb274','#e28a78']))

def ridge(p,c,f):
    edge=[]
    for (x,y),(xx,yy) in zip(p,p[1:]):
        for i in range(x,xx,4):
            edge.append((i,y+(yy-y)*(i-x)/(xx-x)+r.uniform(-f,f)))
    poly(edge+[p[-1],(1600,900),(0,900)],c)
ridge([(0,490),(151,550),(202,546),(310,598),(455,581),(510,611),(688,622),(750,644),(961,627),(1002,608),(1120,633),(1294,615),(1403,543),(1511,551),(1600,495)],'#c96659',3)
ridge([(0,522),(133,552),(199,592),(347,606),(416,643),(545,645),(709,671),(1038,643),(1229,647),(1394,596),(1450,593),(1600,531)],'#9a4650',2)
ridge([(0,560),(128,600),(183,656),(496,682),(945,675),(1236,659),(1600,598)],'#ed8150',1)
for i in range(95):
    x,y=r.uniform(0,1600),r.uniform(680,880)
    l=r.uniform(25,295)
    poly([(x,y),(x+l,y-6),(x+l*.36,y+r.uniform(1,11))],r.choice(['#fa9957','#c35943','#de6b43']))
for x,y,s in [(1130,679,1),(1197,675,.7),(1250,672,.6)]:
    d.pieslice(points([(x-29*s,y-19*s),(x+29*s,y+19*s)]),180,360,fill='#ffd999')
    d.pieslice(points([(x-14*s,y-17*s),(x+30*s,y+17*s)]),180,360,fill='#985158')
    line([(x-32*s,y),(x+35*s,y)],'#643449',8*s)
    line([(x-21*s,y-4*s),(x+20*s,y-4*s)],'#ffe89e',3*s)
line([(1175,671),(1175,624)],ink,2)
oval(1175,624,2,2,gold)
for side in [0,1]:
    def flip(p): return [(1600-x,y) if side else (x,y) for x,y in p]
    h=42*side
    poly(flip([(0,582),(115,623),(174,689),(454,716),(640,740+h),(682,763+h),(593,900),(0,900)]),'#773447')
    poly(flip([(0,634),(204,690),(427,707),(646,737+h),(682,763+h),(456,774+h),(0,731)]),'#fa8e4a')
    poly(flip([(0,653),(301,732),(450,728),(636,746+h),(487,754+h),(250,745),(0,710)]),'#c65038')
    poly(flip([(0,718),(346,756),(682,763+h),(548,785+h),(476,832+h),(600,805+h),(530,900),(0,900)]),'#38213b')
    for _ in range(95):
        x=r.uniform(0,580)
        y=715+x/12+r.uniform(0,145)+h
        l=r.uniform(4,86)
        poly(flip([(x,y),(x+l,y-3),(x+l*.4,y+5)]),r.choice(['#512942','#241d35','#9a3940']))
    for _ in range(12):
        x=r.uniform(0,450)
        y=699+x/8+h*.52
        l=r.uniform(12,47)
        poly(flip([(x,y),(x+l*.2,y-l*.6),(x+l*.64,y-l*.69),(x+l,y)]),'#592638')
        poly(flip([(x+l*.64,y-l*.69),(x+l,y),(x+l*.8,y)]),'#e76037')

# Un salto: botas separadas, mochila, guantes y reflejo del horizonte.
for i in range(64):
    t=r.random()
    q=r.uniform(.6,4)
    oval(600+148*t,742-79*t+r.uniform(-19,17),q,q,'#ffbd72')
for path in [[(790,639),(769,677),(727,665)],[(800,642),(834,630),(857,662)]]:
    line(path,ink,31)
    line(path,'#e69b67',23)
    line([(x,y-5) for x,y in path],cream,11)
    oval(*path[-1],14,15,ink)
for path in [[(783,599),(751,612),(720,600)],[(820,604),(846,587),(860,563)]]:
    line(path,ink,24)
    line(path,cream,16)
    oval(*path[-1],11,12,ink)
    oval(path[-1][0],path[-1][1]-4,8,7,'#fa7634')
poly([(772,584),(833,602),(808,660),(759,641)],ink)
poly([(776,586),(828,602),(808,649),(764,635)],cream)
poly([(763,581),(798,594),(782,640),(748,626)],ink)
poly([(766,587),(791,596),(780,633),(753,623)],'#ee5b30')
line([(764,602),(781,608)],gold,5)
oval(805,559,47,45,ink)
oval(806,557,43,41,cream)
oval(818,557,33,32,ink)
oval(821,552,27,22,'#365173')
poly([(797,566),(819,558),(845,560),(838,574),(815,579)],'#f58d47')
line([(810,537),(821,534),(832,537)],cream,4)
oval(777,565,11,14,'#a14b37')
oval(777,563,7,10,gold)

# Letras de misión dibujadas a mano sobre una cuadrícula de 160 x 180.
def glyph(x,p,c=cream):
    poly([(x+u,166+v) for u,v in p],c)
glyph(334,[(160,56),(109,56),(109,43),(54,43),(54,137),(109,137),(109,111),(80,111),(80,78),(160,78),(160,156),(136,180),(24,180),(0,156),(0,24),(24,0),(136,0),(160,24)])
glyph(517,[(0,0),(61,0),(61,180),(0,180)])
glyph(597,[(0,180),(62,0),(131,0),(193,180),(134,180),(125,148),(67,148),(57,180)])
glyph(597,[(77,111),(96,46),(115,111)],'#1b3453')
glyph(811,[(0,180),(0,0),(57,0),(122,94),(122,0),(174,0),(174,180),(121,180),(52,82),(52,180)])
glyph(1004,[(0,0),(165,0),(165,46),(111,46),(111,180),(54,180),(54,46),(0,46)])
font=ImageFont.truetype('C:/Windows/Fonts/bahnschrift.ttf',116*S)
for i,ch in enumerate('LEAP'):
    d.text(((536+144*i)*S,419*S),ch,font=font,anchor='mm',fill=cream,stroke_width=2*S)
for j in range(3):
    layer=Image.new('RGBA',(680*S,165*S))
    brush=ImageDraw.Draw(layer)
    brush.text((340*S,80*S),'Little',font=ImageFont.truetype('C:/Windows/Fonts/BRUSHSCI.TTF',142*S),anchor='mm',fill=gold)
    layer=layer.rotate(7,resample=Image.Resampling.BICUBIC)
    im.paste(layer,((747-340)*S,2*S),layer)
    break
for lo,hi in [(2.63,4.42),(-.57,1.27)]:
    p=[]
    for t in np.linspace(lo,hi,200):
        x=758+554*m.cos(t)
        p.append((x,298+138*m.sin(t)-.19*(x-758)))
    line([pt for pt in p if pt[0]<334 or pt[0]>1003],gold,3)
star(1224,135,28,gold)
star(1224,135,12,cream)
im=im.resize((1600,900),Image.Resampling.LANCZOS)
noise=np.random.default_rng(7).normal(0,3.1,(900,1600,1))
Image.fromarray(np.clip(np.asarray(im)+noise,0,255).astype('uint8')).save(out)
