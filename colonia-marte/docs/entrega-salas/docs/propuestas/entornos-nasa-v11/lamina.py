"""The colony with its numbers, and for each building what it is for, what is good and what it costs. python lamina.py <picture> <out> n=x,y ...  (x, y from 0 to 1 over the picture)"""
import sys; from PIL import Image, ImageDraw, ImageFont
F = lambda n, b=False: ImageFont.truetype('C:/Windows/Fonts/'+('segoeuib.ttf' if b else 'segoeui.ttf'), n); W = 1500; TI, TX, SI, NO, AC = '#3b2018', '#5c4338', '#2f7a4f', '#a3341f', '#b5522b'
L = [('Casa', 'Vivir y dormir. Aire y tierra gruesa.', 'La que menos radiación deja: 104 por año.', 'Pesa mucho: pide suelo firme.'),
     ('Torre de ciencia', 'Control y laboratorio arriba; refugio abajo.', 'El agua del techo baja sola y frena radiación.', 'Arriba protege poco: no se duerme ahí.'),
     ('Hangar', 'Rovers, taller y los exploradores reales.', 'Sin aire adentro: el techo solo carga su peso.', 'Hay que entrar con traje.'),
     ('Invernaderos', 'Comida: 40 a 50 m² de cultivo por persona.', 'Entra luz del día y se ahorra energía.', 'El techo es lo que más gasta el Sol.'),
     ('Planta de aire', 'Saca oxígeno del aire de Marte y lo guarda.', 'Respiramos sin esperar a la Tierra.', 'Es lo que más energía pide.'),
     ('Energía', 'Un reactor, a 1 km, con tierra alrededor.', 'Anda de noche y con tormenta.', 'Necesita un cable largo.'),
     ('Próximo anillo', 'Otra casa igual, para más gente.', 'Se repite lo que ya se sabe hacer.', 'Robots trabajando mucho tiempo.'),
     ('Pista de aterrizaje', 'Llegan naves y salen viajes más lejos.', 'A más de 1 km, para no tirar piedras.', 'Hay que ir en rover.')]
im = Image.open(sys.argv[1]).convert('RGB'); im = im.resize((W, round(im.height*W/im.width)), Image.LANCZOS); d = ImageDraw.Draw(im)
def num(d, x, y, n, r=25): d.ellipse([x-r, y-r, x+r, y+r], fill=AC, outline='#fbf5ea', width=3); d.text((x, y), str(n), font=F(30, True), fill='#fff', anchor='mm')
for a in sys.argv[3:]: n, v = a.split('='); x, y = (float(k) for k in v.split(',')); num(d, x*W, y*im.height, n)
CW, H_ = 702, 262; A = Image.new('RGB', (W, im.height+180+4*(H_+18)+140), '#f4ead9'); A.paste(im, (0, 0)); d = ImageDraw.Draw(A); y0 = im.height; d.text((36, y0+26), 'La colonia: una sola familia de edificios', font=F(50, True), fill=TI); d.text((36, y0+96), 'Mismas tejas, mismos arcos y mismas ventanas hondas. Se llega a todo por pasillos cubiertos.', font=F(30), fill=TX)
for i, (t, p, s, n) in enumerate(L):
    x, y = 36+(i % 2)*(CW+24), y0+160+(i//2)*(H_+18); d.rounded_rectangle([x, y, x+CW, y+H_], 14, fill='#fbf5ea'); num(d, x+50, y+48, i+1); d.text((x+90, y+24), t, font=F(36, True), fill=TI); d.text((x+28, y+88), p, font=F(28), fill=TX)
    for k, (c, e, tt) in enumerate(((SI, 'A favor: ', s), (NO, 'En contra: ', n))): yy = y+142+k*54; d.text((x+28, yy), e, font=F(27, True), fill=c); d.text((x+28+d.textlength(e, font=F(27, True)), yy), tt, font=F(27), fill=c); assert d.textlength(e, font=F(27, True))+d.textlength(tt, font=F(27)) < CW-40, tt
    assert d.textlength(p, font=F(28)) < CW-40, p
d.text((36, A.height-112), 'De Mars X-House tomé razones, no la forma: cintura angosta, red que abraza el muro, ventanas hondas y agua arriba.', font=F(26), fill='#6a4a40'); d.text((36, A.height-66), 'Cuentas gruesas de Claude, para elegir y no para construir. Las fuentes están en NOTAS.md.', font=F(26), fill='#6a4a40'); A.save(sys.argv[2], quality=90); print(A.size)
