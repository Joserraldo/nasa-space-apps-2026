"""The sheet for a phone: four questions, one picture each.   python banco/lamina.py"""
from PIL import Image, ImageDraw, ImageFont
F = lambda n, b=False: ImageFont.truetype('C:/Windows/Fonts/'+('segoeuib.ttf' if b else 'segoeui.ttf'), n); W = 1080; L = Image.new('RGB', (W, 2390), '#f4f1ec'); d = ImageDraw.Draw(L); M = 36
def foto(f, caja, x, y, w, h): i = Image.open('fotos/'+f if '/' not in f else f); i = i.crop(caja) if caja else i; k = max(w/i.width, h/i.height); i = i.resize((round(i.width*k+.5), round(i.height*k+.5)), Image.LANCZOS); a, b = (i.width-w)//2, (i.height-h)//2; L.paste(i.crop((a, b, a+w, b+h)), (x, y))
def titulo(y, t, s, color): d.rectangle((0, y, W, y+4), fill='#d8d2c8'); d.text((M, y+20), t, font=F(42, 1), fill=color); d.text((M, y+76), s, font=F(30), fill='#3a3631', spacing=8)
def pie(x, y, t, color='#3a3631'): d.text((x, y), t, font=F(27, 1), fill=color)
ROJO, VERDE = '#b3261e', '#2c6e3f'
d.text((M, 26), 'Por qué se deforma Luna', font=F(56, 1), fill='#231f20')
y = 120; titulo(y, '1. Huesos: bien ubicados', 'Piernas y brazos: a 1,1 cm o menos del centro del cuerpo.', VERDE); foto('huesos-frente.jpg', (90, 20, 610, 980), M, y+130, 320, 400); foto('huesos-costado.jpg', (90, 20, 610, 980), M+344, y+130, 320, 400); foto('huesos-atras.jpg', (90, 20, 610, 980), M+688, y+130, 320, 400)
y = 690; titulo(y, '2. Faltan huesos de torsión', 'Todo el giro de la pierna cae en la ingle (rojo: tela estirada).', ROJO); foto('ingle-hoy.jpg', (110, 40, 420, 330), M, y+130, 492, 400); foto('ingle-con-torsion.jpg', (110, 40, 420, 330), M+516, y+130, 492, 400); pie(M, y+538, 'Hoy', ROJO); pie(M+516, y+538, 'Prueba: giro repartido', VERDE)
y = 1290; titulo(y, '3. Al girar, el pie queda clavado', 'El cuerpo gira y la pierna se retuerce 42°. Una persona: 23° como mucho.', ROJO)
for k, (f, t) in enumerate((('giro-016.jpg', 'El cuerpo ya giró'), ('giro-036.jpg', 'Se retuerce'), ('giro-044.jpg', 'Se acomoda'))): foto(f, (60, 110, 360, 420), M+k*344, y+130, 320, 330); pie(M+k*344, y+468, t)
y = 1820; titulo(y, '4. Al cepillarse, solo se mueve un brazo', 'Ese brazo: 30°. Tronco y cadera: 1°. El otro brazo: menos de 4°.', ROJO); foto('../personaje-pruebas/fotos/cepillo-0.jpg', (150, 40, 430, 560), M, y+130, 492, 430) if 0 else None
for k in (0, 2): foto(f'../personaje-pruebas/fotos/cepillo-{k}.jpg', (150, 130, 450, 400), M+(k//2)*516, y+130, 492, 430)
L.save('lamina.jpg', quality=90)
