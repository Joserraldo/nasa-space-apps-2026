"""One picture of the outside, from the eyes of a girl of 1.12 m, with the machines that keep the town alive in sight. Ground, light and approved parts come from entornos-nasa-v2 (colonia.py, piezas.py); the great parts are in gigantes.py.
blender -b -P exterior.py -- vista <full path out.png> <width> <samples> <folder with casa.glb and nina_traje.blend> [save] [cam=x,y,z,tx,ty,tz,lens]"""
import sys
from pathlib import Path
AQ3 = Path(__file__).resolve().parent; V2 = AQ3.parent/'entornos-nasa-v2'; _c = (V2/'colonia.py').read_text(encoding='utf8')
def cambia(a, b):
    global _c
    assert _c.count(a) >= 1, a[:70]; _c = _c.replace(a, b)
cambia("AQ2 = Path(__file__).resolve().parent;", f"AQ2 = Path(r'{V2}');")
cambia("def huella(x, y, r)", "exec((AQ3/'gigantes.py').read_text(encoding='utf8'))\ndef huella(x, y, r)")
cambia("+dict(calle=['tramo', 'tapa_calle'], ladera=['fachada', 'cabina'], plaza=[])[IDEA]", ""); cambia("_LISTA = ['mando', 'huerta', 'casas', 'salon', 'cafeteria', 'ciencia', 'estante', 'garaje', 'rover', 'tanques', 'torre', 'panel', 'impresora', 'nave', 'banda_salud', 'baliza', 'cajas']", "_LISTA = ['rover', 'tanques', 'panel', 'nave', 'baliza', 'cajas', 'torre_huerta', 'alto', 'alto_rojo', 'alto_puerta', 'fuelle_alto', 'radiador', 'planta', 'esfera', 'gran_salon', 'ducto', 'bombas', 'obra', 'grua', 'mastil']")
cambia("exec((AQ2/'ideas.py').read_text(encoding='utf8')); globals()['idea_'+IDEA]()", "exec((AQ3/'lugar.py').read_text(encoding='utf8'))")
# ground: fine where she stands, coarse far away; tracks with their bars; her steps
cambia("xs, ys = ejes(*LIM[0], .30, 2600), ejes(*LIM[1], .30, 2600);", "xs, ys = ejes3(CAMARA[0]-.6, -2600, 2600), ejes3(CAMARA[1]+4.2, -90, 2600);")
cambia("cam_ = np.minimum(cam_, d)", "largo = np.where(d < cam_, acum+t*sqrt(l2), largo); acum += sqrt(l2); cam_ = np.minimum(cam_, d)"); cambia("    ps = [tuple(p) for p in curva([(a, b, 0) for a, b in ps], 10)]\n", "    ps = [tuple(p) for p in curva([(a, b, 0) for a, b in ps], 10)]; acum = 0.\n"); cambia("rod = np.full(X.shape, 1e9)", "rod = np.full(X.shape, 1e9); largo = np.zeros(X.shape)")
cambia("nl-.035*(1-sm(.12, .40, rod))-.002", "nl-(.035+.016*np.sin(largo*2*pi/.24)*(np.hypot(X-CAMARA[0], Y-CAMARA[1]) < 26))*(1-sm(.17, .30, rod))+.018*np.exp(-((rod-.36)/.09)**2)-.002+PISADAS(X, Y)+ONDAS(X, Y)*sm(.0, 1.2, np.minimum(libre+.6, cam_-2.1))")
cambia("lej = sm(60, 400, np.hypot(X, Y))", "lej = sm(120, 500, np.hypot(X, Y))"); cambia("-1/2300", "-1/1150"); cambia("while n < 900:", "while n < 2600:"); cambia("q.uniform(LIM[0][0]-30, LIM[0][1]+30), q.uniform(LIM[1][0]-10, LIM[1][1]+45)", "q.uniform(-1, 1)*(12+n*.05), q.uniform(3, 20+n*.07)"); cambia("r = q.choice((.12, .16, .2, .3, .45, .8))", "r = q.choice((.03, .045, .06, .09, .14, .2, .32)) if y < 24 else q.choice((.12, .16, .2, .3, .45, .8))"); cambia("hypot(x-CAMARA[0], y-CAMARA[1]) > 14", "hypot(x-CAMARA[0], y-CAMARA[1]) > (3 if r < .1 else 9)")
cambia("exec(_t[i0:i1].replace('(.46, .36, .66, 1)', '(.42, .33, .72, 1)').replace('S.energy = 4.7', 'S.energy = 5.2').replace('(.86, .42, -.44)', '(.86, .44, -.40)'))", "exec(_t[i0:i1].replace('(.46, .36, .66, 1)', '(.42, .33, .72, 1)').replace('S.energy = 4.7', 'S.energy = 7.2').replace('b2.inputs[1].default_value = .62', 'b2.inputs[1].default_value = .50').replace('(.86, .42, -.44)', str(SOL)))")
cambia("cam.data.clip_end = 5000", "cam.data.clip_end = 6000; (cc or (setattr(cam.data, 'shift_y', SUBE), setattr(cam, 'rotation_euler', (pi/2, 0, radians(GIRO)))))"); cambia(".replace('.86)', '.5)')", ".replace('.86)', '.625)')")
cambia("dict(garaje=.20, nave=.6).get(c, .09)", "dict(nave=.6, mastil=2., torre=.5).get(c.split(' ')[0], .32)")
_c = _c.replace("cc = [a for a in arg if a.startswith('cam=')]; v =", "CIELO()\ncc = [a for a in arg if a.startswith('cam=')]; v =")
cambia("q.random()*360, 'suelo', (r, r, r))\ndef niebla", "q.random()*360, 'suelo', (r, r*q.uniform(.6, 1), r*q.uniform(.5, .9)))\ndef niebla")
cambia("in ('paneles', 'antena')", "in ('paneles', 'antena', 'grua', 'tanque 1', 'tanque 2', 'torre nueva', 'planta de aire')"); cambia("and cam_[i, j] > 2.7", "and cam_[i, j] > 2.7 and y < 110"); cambia("T['lin']('#8a5a44')", "T['lin']('#a06a4e')")
cambia("default_value = .14; p_", "default_value = .10; p_"); cambia('exposure = .10', 'exposure = -.02')
exec(compile(_c, str(V2/'colonia.py'), 'exec'))
