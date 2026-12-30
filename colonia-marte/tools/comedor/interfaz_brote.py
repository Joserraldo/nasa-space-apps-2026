"""Componer únicamente el HUD sobre la salida de Cycles a 1600 × 900."""
from pathlib import Path
import sys
import numpy as np
from PIL import Image

folder = Path(__file__).parents[2]/'docs/identidad/brote3d-v2'
ui = Image.open(sys.argv[1]).convert('RGBA').resize((1600,900),Image.Resampling.LANCZOS)
rect = (1060,404,1302,506)
hint = ui.crop(rect)
ui.paste((0,0,0,0),rect)
sheet = Image.new('RGB',(720,1215))
for i,(name,x,y) in enumerate([('cajon',1029,579),('ventana',633,629),('pasaje',0,0)]):
    raw = Image.open(folder/(name+'.png')).convert('RGB')
    grain = np.random.default_rng(31).normal(0,2,(900,1600,1))
    frame = Image.fromarray(np.clip(np.asarray(raw)+grain,0,255).astype('uint8')).convert('RGBA')
    if x:
        frame.alpha_composite(ui)
        frame.alpha_composite(hint,(x-111-(98 if name=='cajon' else 0),y-93))
    frame.convert('RGB').save(folder/(name+'-vista.png'))
    sheet.paste(frame.resize((720,405)),(0,405*i))
sheet.save(folder/'revision.jpg',quality=94)
