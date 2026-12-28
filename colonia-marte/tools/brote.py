"""Acabado de gouache de El primer brote sobre la separación de color SVG."""
from pathlib import Path
import sys
import numpy as np
from PIL import Image, ImageFilter

source = Image.open(sys.argv[1]).convert("RGB")
delivery = len(sys.argv) == 3
size = w,h = source.size if delivery else (2160,1350)
src = source.resize(size, Image.Resampling.LANCZOS)
rng = np.random.default_rng(127)
y,x = np.indices((h,w), dtype=np.float32)

def paper(a,b):
    noise = rng.standard_normal((b,a), dtype=np.float32)
    return np.asarray(Image.fromarray(noise).resize(size,Image.Resampling.BICUBIC))

def wash(cx,cy,rx,ry):
    return np.exp(-((x/1.5-cx)/rx)**2-((y/1.5-cy)/ry)**2)

def tooth():
    return 1.35*paper(103,95)+.75*paper(560,370)+.48*paper(w,h)

if delivery:
    focus = np.maximum.reduce([wash(962,310,295,110),wash(1520,755,430,250),
                               wash(924,904,288,160),wash(1788,378,377,180)])
else:
    focus = np.maximum(wash(829,460,125,112),wash(477,429,134,96))
def edge(v,maxval):
    return np.clip(np.rint(v+tooth()*(1-.83*focus)),0,maxval-1).astype(int)

pixels = np.asarray(src)[edge(y,h),edge(x,w)]
base = Image.fromarray(pixels)
def blur(r):
    return np.asarray(base.filter(ImageFilter.GaussianBlur(r)),dtype=np.float32)

light = blur(28)
color = pixels*.75+blur(1.5)*.25
dry = paper(93,500)
color += (blur(7)-color)*np.clip(.12+.18*dry-.24*focus,0,.6)[:,:,None]
color += np.maximum(light-152,0)*[.21,.18,.15]
sun = wash(309,490,354,309) if delivery else wash(587,430,238,250)
color += sun[:,:,None]*[23,14,4]
shade = np.clip(((x-w/2)/(w*1160/2160))**2+((y-h*682/1350)/(h*.6))**2-.28,0,1)
color *= 1-shade[:,:,None]*[.41,.38,.22]
grain = paper(19,15)*3+paper(68,56)*2+dry*2+paper(980,740)*3+paper(w,h)*5
color += grain[:,:,None]
for _ in range(72):
    a,b = rng.uniform(368,1110),rng.uniform(130,908)
    r = rng.uniform(.5,3.6)
    j,i = int(b),int(a)
    box = np.s_[j-10:j+11,i-10:i+11]
    dust = np.exp(-((x[box]-a)**2+(y[box]-b)**2)/r**2)
    color[box] += dust[:,:,None]*[63,56,29]
out = Image.fromarray(np.clip(color,0,255).astype('uint8'))
if delivery:
    ui = Image.open(sys.argv[2]).convert('RGBA')
    out.paste(ui, (0,0), ui)
name = 'entrega' if delivery else 'brote'
out.save(Path(__file__).resolve().parents[1]/'docs/identidad'/f'{name}.png')
out.thumbnail((1120,630) if delivery else (864,540),Image.Resampling.LANCZOS)
out.save(Path(sys.argv[1]).with_name(f'muestra-{name}.png'))
