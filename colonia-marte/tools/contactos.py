"""Hojas de revisión de los escenarios editables."""
from pathlib import Path
import sys
from PIL import Image, ImageDraw, ImageFont

folder = Path(__file__).resolve().parents[1]/'docs/capturas/escenarios'/('salas-v3' if 'v3' in sys.argv else 'salas-v2' if 'salas' in sys.argv else 'v1')
font = ImageFont.truetype('arial.ttf',21)
def source(key):
    revision=folder.parent/'salas-v3b'/(key+'.png')
    return revision if 'v3b' in sys.argv and revision.exists() else folder/(key+'.png')

dest=folder.parent/'salas-v3b' if 'v3b' in sys.argv else folder
for page, keys in {
    '01-base':'nw-08 nw-09 nw-12 nw-13 nw-01 nw-10 nw-07 ap nw-14',
    '02-viaje':'nw-15 nw-16 nw-17 nw-18 nw-05 nw-06 nw-03 nw-04 nw-19',
    '03-superficie':'c2-inicio c3 c4 c5 final c5-polar energy-field shelter-bunker comms-array'
}.items():
    if not all(source(k).exists() for k in keys.split()):
        continue
    sheet = Image.new('RGB',(1952,1208),'#19182e')
    draw = ImageDraw.Draw(sheet)
    for i,key in enumerate(keys.split()):
        x,y = 8+i%3*648,8+i//3*400
        with Image.open(source(key)) as im:
            sheet.paste(im.resize((640,360),Image.Resampling.LANCZOS),(x,y))
        draw.text((x+5,y+364),key.upper(),fill='#ffe7c1',font=font)
    sheet.save(dest/(page+'.jpg'),quality=94)
    sheet.resize((976,604)).save(dest/(page+'-mini.jpg'),quality=91)
