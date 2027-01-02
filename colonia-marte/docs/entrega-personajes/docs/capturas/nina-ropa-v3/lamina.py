"""The sheet for Maria Paula. python lamina.py <work folder> <folder with red-nina-*.jpg, the old net> <out.jpg>"""
import sys, os; from PIL import Image, ImageDraw, ImageFont
N, V, O = sys.argv[1:4]; FU = lambda s, b=False: ImageFont.truetype('C:/Windows/Fonts/'+('segoeuib.ttf' if b else 'segoeui.ttf'), s); W, M = 1800, 40; L = Image.new('RGB', (W, 5000), (245, 240, 232)); d = ImageDraw.Draw(L); y = 36
def titulo(t, s): global y; d.text((M, y), t, font=FU(40, True), fill=(35, 32, 30)); d.text((M, y+52), s, font=FU(27), fill=(110, 104, 98)); y += 104
def fila(fs, alto, notas=None):
    global y; n = len(fs); w = (W-2*M-14*(n-1))//n
    for i, f in enumerate(fs):
        im = Image.open(f); k = max(w/im.width, alto/im.height); im = im.resize((round(im.width*k), round(im.height*k)), Image.LANCZOS); a, b = (im.width-w)//2, (im.height-alto)//2; L.paste(im.crop((a, b, a+w, b+alto)), (M+i*(w+14), y))
        if notas and notas[i]: t = notas[i]; x0 = M+i*(w+14)+10; q = d.textlength(t, font=FU(25, True)); d.rectangle((x0, y+10, x0+q+20, y+50), fill=(245, 240, 232)); d.text((x0+10, y+12), t, font=FU(25, True), fill=(35, 32, 30))
    y += alto+40
titulo('Antes: la malla que tiene Luna hoy', 'Rodillera en espiral, torcida. El pantalón usa la red de su cuerpo.'); fila([f'{V}/red-nina-pierna.jpg', f'{V}/red-nina-rodilla.jpg'], 760)
titulo('1. Se diseña: simple y espejado', 'Liso, sin un solo pliegue. Todo en cuadrados.'); fila([f'{N}/corte-{i}.jpg' for i in (1, 2, 3)], 760)
titulo('2. Se suelta: la física hace los pliegues', 'Choca con el cuerpo, con las botas y consigo misma.'); fila([f'{N}/caida-{i}.jpg' for i in (1, 2, 4)], 760); fila([f'{N}/liso-{i}.jpg' for i in (1, 2, 3)], 760)
P = [(f'{N}/p-{m}-{i}.jpg', t) for m, i, t in (('junto', 2, 'Agachada'), ('sube', 2, 'Subiendo'), ('pasoI', 2, 'Dando un paso'))]
if all(os.path.exists(p) for p, _ in P) and '--sin-poses' not in sys.argv: titulo('3. Se dobla, todavía en Blender', 'El cuerpo se mueve y la tela choca con él.'); fila([p for p, _ in P], 760, [t for _, t in P])
d.text((M, y), 'Solo el pantalón, en color de prueba. Todavía no está en el juego.', font=FU(25), fill=(110, 104, 98)); y += 60; L.crop((0, 0, W, y)).save(O, quality=90); print(O, y)
