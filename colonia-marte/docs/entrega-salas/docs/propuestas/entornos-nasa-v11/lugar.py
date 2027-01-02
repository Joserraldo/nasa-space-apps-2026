"""Where each building stands. Runs inside exterior.py, after familia.py."""
from math import acos
_l = (AQ3/'lugar.py').read_text(encoding='utf8'); exec(_l[:_l.index("pon('torre_huerta'")]); exec(_l[_l.index('def CIELO'):])
JUNTOS = []; NT[0] = 0; CAMARA = (0, 0, 1.12, 0, 50, 1.12, 18.6); SUBE = .12; GIRO = 0.; NINA2 = (-1.2, 6.2, -6)
ang = lambda a, b: atan2(b[1]-a[1], b[0]-a[0]); va = lambda p, g, d: (p[0]+cos(g)*d, p[1]+sin(g)*d); gd = degrees
import hashlib, time as tiempo
def hacer_c(cuales):
    """Each part is kept in a file beside the output, so that it is made again only when its text changes."""
    fa = (AQ11/'familia.py').read_text(encoding='utf8'); an_ = (AQ10/'anillo.py').read_text(encoding='utf8')+(AQ10/'seccion.py').read_text(encoding='utf8'); D_ = HECHAS.parent/'piezas'; D_.mkdir(exist_ok=True)
    for n in cuales:
        t0 = tiempo.time(); i = fa.find(f'def _{n}('); j = min([k for k in (fa.find('\ndef ', i+5), fa.find('\n# ----', i+5), len(fa)) if k > 0]); tx = (fa[i:j]+fa[fa.index('def tejado'):fa.index('# ---- the tower')]+(an_ if n == 'torre10' else '') if i >= 0 else an_ if f'def _{n}(' in an_ else n); f = D_/f"{n}-{int(BORR)}-{hashlib.md5(tx.encode()).hexdigest()[:10]}.blend"
        if f.exists():
            with bpy.data.libraries.load(str(f)) as (a, b): b.meshes = [n]
            PROTO[n] = b.meshes[0]
        else: hacer([n]); PROTO[n].name = n; bpy.data.libraries.write(str(f), {PROTO[n]}, fake_user=True)
        print('PIEZA_', n, round(tiempo.time()-t0, 1), len(PROTO[n].polygons), flush=True)
hacer_c(['tejas', 'arco', 'pared', 'arco_e', 'entrada10', 'sala10', 'huerta10', 'cuarto10', 'cupula', 'subida10', 'mastil10', 'pie10', 'loseta', 'cavador', 'poste', 'reactor', 'torre10', 'hangar10', 'huerto10', 'paso10', 'nudo10', 'suelto10', 'impresora', 'abanico', 'aleta', 'bomba', 'esfera', 'planta', 'grua'])
def paso(pts, n_):
    """A covered way through these points, with a round room where it turns."""
    for (a, b) in zip(pts, pts[1:]):
        L_ = hypot(b[0]-a[0], b[1]-a[1]); k = max(1, round(L_/3)); g = ang(a, b)
        for i in range(k): x, y = va(a, g, L_*(i+.5)/k); pon('paso10', x, y, 0, gd(g)-90, n_, (1, L_/k/3, 1)); huella(x, y, 3.4)
    for a in pts[1:-1]: pon('nudo10', *a, 0, 0, n_); huella(*a, 5)
CE = (11.5, 43.0); K_ = 'casa'; GE = radians(-113); GS = GE-3*pi/4; B = [GS+pi/4*k for k in range(8)]
pon('tejas', *CE, 0, gd(GS), K_); pon('cupula', *CE, 0, gd(GS), K_)
for k, g in enumerate(B):
    pon('arco_e' if k == SE.KE else 'arco', *CE, 0, gd(g), K_)
    if k == SE.KE: pon('entrada10', *CE, 0, gd(g), K_)
    else: pon('pared', *CE, 0, gd(g), K_); pon({4: 'sala10', 5: 'huerta10', 6: 'cuarto10', 7: 'cuarto10'}.get(k, 'sala10'), *CE, 0, gd(g), K_); luz_dentro(*va(CE, g, 10.3), 3.9, 420, (1, .70, .42), .5)
pon('subida10', *CE, 0, gd(B[4]+pi/8), K_); pon('mastil10', *va(CE, B[1]+.2, 8.9), 0, 20, K_); pon('pie10', *CE, 0, gd(B[3]+pi/8), K_); luz_dentro(*CE, 8.8, 2600, (.93, 1, .62), 1.5); huella(*CE, 17.6); [luz_dentro(*va(CE, B[k], 13.9), 3.1, 120, (1, .78, .5), .6) for k in (2, 4, 5)]; luz_dentro(*va(CE, GE, 18.2), 3.4, 95, (1, .78, .5), .6); p = va(CE, GE, 21.5); huella(*p, 3.2); huella(*va(CE, GE, 25.), 2.4)
TO = (-12.5, 62.); gt = ang(TO, (0, 0)); pon('torre10', *TO, 0, gd(gt), 'torre'); huella(*TO, 13); luz_dentro(*TO, 21.3, 900, (.9, .97, 1), .8); [luz_dentro(*va(TO, gt+k*pi/4, 9.6), 3.0, 150, (1, .78, .5), .5) for k in (-1, 0, 1)]
HA = (-41., 43.); gh = 12.; pon('hangar10', *HA, 0, gh+0, 'hangar'); hv = lambda x, y: (HA[0]+cos(radians(gh))*x-sin(radians(gh))*y, HA[1]+sin(radians(gh))*x+cos(radians(gh))*y); [huella(*hv(0, y_), 16) for y_ in range(0, 52, 8)]; huella(*hv(0, -7), 8)
pon('rover', *hv(-2.6, 11.5), .05, gh+8, 'rover adentro'); pon('rover', *hv(2.9, 20.), .05, gh-4, 'rover adentro 2'); pon('cavador', *hv(3.3, 7.2), .05, gh+150, 'cavador adentro'); [luz_dentro(*hv(x, y_), 8.8, 2200, (1, .84, .62), 1.2) for x, y_ in ((0, 9), (0, 18), (0, 27))]
GR = [(37.5, 47.), (52., 52.5)]
for i, c in enumerate(GR): pon('huerto10', *c, 0, 20, f'huerto {i+1}'); [huella(c[0]-sin(radians(20))*y_, c[1]+cos(radians(20))*y_, 7.4) for y_ in range(-2, 30, 5)]; [luz_dentro(c[0]-sin(radians(20))*y_, c[1]+cos(radians(20))*y_, 3.6, 700, (1, .46, .74), .8) for y_ in (4, 13, 22)]
g0 = B[0]; n1 = va(CE, g0, 22.); paso([va(CE, g0, 13.2), n1, va(TO, ang(TO, n1), 7.6)], 'paso 1'); hq = hv(13.2, 15.); paso([va(TO, ang(TO, hq), 7.6), hq], 'paso 2')
fin = lambda c: (c[0]-sin(radians(20))*30.0, c[1]+cos(radians(20))*30.0)             # back door of each garden
e2, e3 = fin(GR[0]), fin(GR[1]); n2 = (e2[0]-sin(radians(20))*7.5, e2[1]+cos(radians(20))*7.5); n3 = (e3[0]-sin(radians(20))*7.0, e3[1]+cos(radians(20))*7.0); paso([n1, (17, 70), n2, n3], 'paso 1'); pon('nudo10', *n3, 0, 0, 'paso 1'); huella(*n3, 5); paso([n2, e2], 'paso 3'); paso([n3, e3], 'paso 4')
# what keeps it alive: air and fuel, heat, power; and what comes next
pon('esfera', 96, 124, 0, 20, 'tanque 1'); huella(96, 124, 9); pon('planta', 83, 138, 0, 14, 'planta de aire'); huella(83, 138, 11)
NX = (-64, 138); pon('suelto10', *NX, 0, 0, 'anillo nuevo'); huella(*NX, 18); pon('impresora', NX[0]+13, NX[1]-20, 0, 130, 'impresora'); huella(NX[0]+13, NX[1]-20, 3.2); pon('grua', NX[0]+24, NX[1]+8, 0, 180, 'grua'); huella(NX[0]+24, NX[1]+8, 4)
for i in range(7): x, y = 56+3.1*i, 92+1.2*i; pon('aleta', x, y, 0, 21, 'radiador'); huella(x, y, 2.2)
for s_ in (-1, 7): x, y = 56+3.1*s_, 92+1.2*s_; pon('bomba', x, y, 0, 21+(180 if s_ > 0 else 0), 'radiador'); huella(x, y, 2)
pon('reactor', -540, 900, 0, 0, 'reactor'); huella(-540, 900, 10)
for x, y in ((-735, 1130), (-705, 1240), (-655, 1130)): pon('mastil', x, y, 0, 20, f'mastil {x}')
pon('nave', -694, 1155, 0, 0, 'nave')
for i in range(-20, 21):
    for j in range(-22, 23):
        x, y = (i+.5*(j % 2))*.985, j*.853; d = hypot(x, y); a = atan2(y, x)
        if d > 15.9+.7*noise.noise(V((cos(a)*3, sin(a)*3, 1)))+float(SE.e_de(np.array(a-GS)))*(float(SE.borde(SE.u_de(np.array(a-GS)), 1.)[0])-14.75) or d < 12.9: continue
        if (abs(((a-GE+pi) % (2*pi))-pi)*d < 1.25) or (abs(float(SE.u_de(np.array(a-GS)))) > .74 and d < 15.5) or abs(((a-g0+pi) % (2*pi))-pi)*d < 3: continue
        pon('loseta', CE[0]+x, CE[1]+y, -.035, 30, 'piso de placas')
pon('rover', -17., 25.5, 0, -50, 'rover'); huella(-17., 25.5, 3.4); pon('cavador', 24.5, 20.5, 0, 118, 'cavador'); huella(24.5, 20.5, 1.5)
CAMINOS.clear(); CABLES.clear(); CAMINOS.extend([[(1.6, -12), (1.0, 0), (-1.5, 10), (-10, 21), (-20, 29), hv(0, -7)], [(.8, 6), (5, 13), (18, 17), (33, 30), (46, 42), (62, 70), (74, 108)]])
def PERMISOS(M):
    [permite(a, 'suelo', m, p_) for a, m, p_ in ((K_, .6, 'los pies van enterrados'), ('torre', .6, 'los pies van enterrados'), ('hangar', .6, 'los pies van enterrados'), ('piso de placas', .32, 'las placas van asentadas en la tierra'), ('reactor', .6, 'va dentro de un anillo de tierra'), ('anillo nuevo', .6, 'los pies van enterrados'), ('paso 1', .5, 'la base va enterrada'), ('paso 2', .5, 'la base va enterrada'), ('paso 3', .5, 'la base va enterrada'), ('paso 4', .5, 'la base va enterrada'), ('huerto 1', 1.4, 'la base va enterrada'), ('huerto 2', 1.4, 'la base va enterrada'))]
    [permite(a, b, m, p_) for a, b, m, p_ in ((K_, 'paso 1', 4.5, 'el pasillo entra en el arco de la casa'), ('paso 1', 'torre', 4.5, 'el pasillo entra en el arco de la torre'), ('paso 2', 'torre', 4.5, 'el pasillo entra en el arco de la torre'), ('hangar', 'paso 2', 4.5, 'el pasillo entra en el hangar'), ('huerto 2', 'paso 4', 1.5, 'el pasillo llega a la puerta'), ('paso 1', 'paso 4', 4.5, 'los pasillos se juntan en un cuarto redondo'), ('huerto 1', 'paso 3', 1.5, 'el pasillo llega a la puerta'), ('paso 1', 'paso 3', 4.5, 'los pasillos se juntan en un cuarto redondo'), ('paso 1', 'piso de placas', .5, 'apoya en el piso de placas'), (K_, 'piso de placas', .34, 'apoya en el piso de placas'), ('hangar', 'rover adentro', .1, 'las ruedas apoyan en el piso'), ('hangar', 'rover adentro 2', .1, 'las ruedas apoyan en el piso'), ('cavador adentro', 'hangar', .1, 'apoya en el piso'))]
