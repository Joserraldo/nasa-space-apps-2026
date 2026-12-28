"""Trazos originales para el letrero del comedor, en coordenadas de la tablilla."""
from pathlib import Path
from random import Random
from PIL import Image, ImageDraw
import numpy as np

out=Path(__file__).resolve().parents[2]/'docs/identidad'
r=Random(31)
im=Image.new('RGB',(2400,480),(49,45,69))
d=ImageDraw.Draw(im)
def stroke(points,width=6,colour=(255,226,169)):
    # Curva que pasa por cada uno de los puntos de apoyo del lápiz.
    p=[points[0]]+points+[points[-1]]
    line=[]
    for a,b,c,e in zip(p,p[1:],p[2:],p[3:]):
        for k in range(25):
            t=k/25
            line.append(tuple(2*(2*j+(l-i)*t+(2*i-5*j+4*l-m)*t*t+(3*j-i-3*l+m)*t**3) for i,j,l,m in zip(a,b,c,e)))
    for _ in range(width*7):
        dx,dy=r.uniform(-width,width),r.uniform(-width,width)
        tint=tuple(min(255,int(v*r.uniform(.92,1.06))) for v in colour)
        d.line([(x+dx+r.gauss(0,1.3),y+dy+r.gauss(0,1.3)) for x,y in line],tint,2)
strokes=[
[(245,48),(244,35),(219,27),(190,40),(173,71),(185,90),(218,81),(235,59),(228,83),(211,108),(177,116),(171,106),(195,87),(242,68),(258,67)],
[(282,62),(272,55),(257,62),(250,78),(258,86),(272,78),(284,57),(280,80),(292,81),(315,58),(328,26),(318,27),(302,68),(307,85),(322,79),(341,52),(352,22),(342,26),(330,68),(336,84),(358,77),(376,60),(366,54),(354,65),(355,83),(373,85),(391,71),(400,52),(394,73),(401,83),(422,53),(413,88),(398,112),(380,113),(388,99),(434,77)],
[(167,128),(225,123),(298,122),(358,124)]]
for pts in strokes:
    stroke([(x-22,y-9) for x,y in pts],5 if len(pts)>4 else 2)
for pts in [[(47,66),(72,71),(117,67),(106,86),(80,94),(58,86),(47,66)],
            [(65,99),(99,99)],[(80,64),(75,44),(57,33),(62,48),(77,54)],
            [(79,58),(94,33),(114,29),(104,44),(85,51)]]:
    stroke(pts,4,(238,167,99))
noise=np.random.default_rng(1).normal(0,10,(480,2400,1))
Image.fromarray(np.clip(np.array(im)+noise,0,255).astype('uint8')).crop((0,0,1820,480)).save(out/'galley-lapiz.png')
