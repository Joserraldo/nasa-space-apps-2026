"""The sheet for Maria Paula.   python lamina.py <folder>      after foto.py (names: fin, gri, mal), dobla.py and rain_foto.py"""
import sys; from PIL import Image, ImageDraw, ImageFont; from pathlib import Path
S = sys.argv[1]; A = Path(__file__).resolve().parent; W = 1800; F = lambda n, b=False: ImageFont.truetype('C:/Windows/Fonts/segoeui%s.ttf' % ('b' if b else ''), n); PA, TI, GR = (244, 239, 231), (42, 36, 32), (120, 110, 98); L = Image.new('RGB', (W, 6000), PA); D = ImageDraw.Draw(L); y = 40; M = 40
def titulo(t, s=None):
    global y
    D.text((M, y), t, font=F(44, True), fill=TI); y += 62
    if s: D.text((M, y-4), s, font=F(28), fill=GR); y += 44
def fila(ims, h, pies=None, sep=14):
    global y
    ims = [Image.open(i).convert('RGB') if isinstance(i, (str, Path)) else i for i in ims]; an = (W-2*M-sep*(len(ims)-1))/len(ims); x = M
    for k, i in enumerate(ims):
        r = max(an/i.width, h/i.height); j = i.resize((round(i.width*r), round(i.height*r)), Image.LANCZOS); ox, oy = (j.width-an)/2, (j.height-h)/2; L.paste(j.crop((round(ox), round(oy), round(ox)+round(an), round(oy)+h)), (round(x), y)); pies and D.text((x+2, y+h+6), pies[k], font=F(26), fill=TI); x += an+sep
    y += h+(52 if pies else 20)
titulo('Tess, la mecánica', 'Saco, pantalón y camisa: tela cortada en molde, cosida y soltada con la gravedad de Marte.'); fila([f'{S}/fin-{i}.png' for i in range(3)], 1020); fila([f'{S}/fin-{i}.png' for i in (3, 4)], 840); fila([f'{S}/fin-{i}.png' for i in (5, 6, 7)], 560)
titulo('En gris y en malla', 'Así se juzgan los pliegues y se ve la red que va al juego.'); fila([f'{S}/gri-0.png', f'{S}/gri-1.png', f'{S}/mal-0.png', f'{S}/mal-1.png'], 760)
titulo('Cómo se mueve la ropa', 'Aprendió de la tela simulada en todo el recorrido: brazo, codo, paso largo y sentada.'); fila([f'{S}/re-{k}-3.png' for k in ('lado', 'frente', 'codo')], 540); fila([f'{S}/re-{k}.png' for k in ('zancadaI-2', 'zancadaI-3', 'sentada-3')], 540)
ni = Image.open(A.parent/'personaje-v4'/'exploradora.jpg').convert('RGB'); k = ni.width/1900; ni = ni.crop((round(30*k), round(95*k), round(440*k), round(880*k))); fo = Image.new('RGB', (600, 1050), ni.getpixel((8, 8))); h = round(1050*1.12/1.78*1.08); q = ni.resize((round(ni.width*h/ni.height), h), Image.LANCZOS); fo.paste(q, ((600-q.width)//2, 1050-h-14))
titulo('De dónde sale y con quién va'); fila([f'{S}/rain-0.png', f'{S}/fin-0.png', fo], 960, ['Rain, de Blender Studio: la base', 'Tess', 'La niña del juego, a su altura'])
for t in ('Rain © Blender Foundation, CC BY 4.0, modificada. La niña: «Space Adventure», LowPolyBoy, CC BY 4.0, modificada.', 'Es la malla del juego. Falta verla adentro del juego, con su luz y su acabado.'): D.text((M, y), t, font=F(24), fill=GR); y += 36
L = L.crop((0, 0, W, y+24)); L.save(A/'tess-lamina.jpg', quality=88); print(L.size)
