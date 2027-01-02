"""python lamina-transfer.py <work folder> <folder of the run that passes> <out.jpg>"""
import sys; from PIL import Image, ImageDraw, ImageFont
N, A, O = sys.argv[1:4]; FU = lambda s, b=False: ImageFont.truetype('C:/Windows/Fonts/'+('segoeuib.ttf' if b else 'segoeui.ttf'), s); W, M = 1800, 40; L = Image.new('RGB', (W, 4000), (245, 240, 232)); d = ImageDraw.Draw(L); y = 36
for t, s, p in (('Dando un paso: pasa', 'Transfer del cuerpo a la ropa y la física encima. Ningún choque.', f'{A}/paso'), ('Subiendo: todavía no pasa', 'Solo el transfer, sin física. Falta acomodar ingle y rodilla.', f'{N}/solo-sube'), ('Agachada: todavía no pasa', 'Solo el transfer, sin física.', f'{N}/solo-junto')):
    d.text((M, y), t, font=FU(40, True), fill=(35, 32, 30)); d.text((M, y+52), s, font=FU(27), fill=(110, 104, 98)); y += 104
    for i in range(3): im = Image.open(f'{p}-{i+1}.jpg').resize((564, 782)).crop((0, 0, 564, 640)); L.paste(im, (M+i*578, y))
    y += 680
L.crop((0, 0, W, y)).save(O, quality=90)
