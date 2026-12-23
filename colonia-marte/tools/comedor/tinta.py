"""Una sola lámina para el carro y los dos paneles de estiba."""
from pathlib import Path
from PIL import Image, ImageDraw
from math import sin, pi
import sys

out=Path(__file__).resolve().parents[2]/'docs/identidad'/sys.argv[-1]
out.mkdir(exist_ok=False)
im=Image.new('RGBA',(2048,1024))
d=ImageDraw.Draw(im)
cream='#ffe7a2'
gold='#ffb657'
mint='#91ddbb'

def star(x,y,r):
    d.polygon([(x,y-r),(x+r*.2,y-r*.2),(x+.75*r,y),(x+r*.2,y+r*.2),
               (x,y+r),(x-r*.2,y+r*.2),(x-.75*r,y),(x-r*.2,y-r*.2)],cream)

# Horizonte sobre la estiba. Reserva para las ranuras y el grabado de espigas.
d.ellipse((1290,253,1426,389),gold)
for i,color in enumerate(('#58878b','#35676f','#25475b')):
    points=[]
    for x in range(0,2049,4):
        y=330+44*i+34*sin(x*.007+i*1.7)+11*sin(x*.014+i)+4*sin(x*.039)+sin(x*.18)
        points.append((x,y))
    d.polygon(points+[(2048,510),(0,510)],color)
    d.line(points[272:340],fill=('#ffba72','#81c0b4','#569392')[i],width=3)
for x,y,r in [(1192,225,10),(1508,249,17),(1576,197,7),(448,301,12),(570,235,6)]:
    star(x,y,r)
for i in range(31):
    x=385+i*29
    y=275+46*sin(i*.17)
    d.ellipse((x,y,x+4,y+4),mint)

# El mismo cuenco humeante que está en la gaveta. Dos ramitas de la cosecha.
d.ellipse((916,660,1132,876),'#233654')
d.ellipse((926,670,1122,866),'#ec823f')
d.chord((954,734,1094,825),0,180,cream)
d.rounded_rectangle((994,824,1054,833),radius=4,fill=cream)
for j in (-1,0,1):
    d.line([(1024+j*31+5*sin(i*.127),762-i) for i in range(49 if j else 62)],cream,8)
for a in (-1,1):
    def pt(x,y): return (1024+a*x,768+y)
    d.line([pt(125+i,28-.00165*i*i) for i in range(171)],mint,6)
    for j in range(4):
        x=153+j*38
        y=28-.00165*(x-125)**2
        for side in (-1,1):
            d.polygon([pt(x+u*35,y+side*37*u+k*10*sin(u*pi)-u*9)
                       for k in (1,-1) for u in [i/12 for i in (range(13) if k==1 else range(12,-1,-1))]],cream if j==3 else mint)
    star(*pt(352,-8),18)
im.resize((1024,512),Image.Resampling.LANCZOS).save(out/'cosecha.png')
