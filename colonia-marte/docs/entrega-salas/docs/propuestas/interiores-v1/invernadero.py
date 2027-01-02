"""The greenhouse of the colony seen by a girl of 1.12 m: plants on both sides, on two floors, and round the end.
Every piece is pointed at in a photograph (INVERNADERO.md): white trays, red valves, white return pipe with black hoses, filters and pierced sheet of NASA Kennedy's chamber
(KSC-391c6479-21, -10, KSC-388c2096-08); ruler on the posts, labels by hand and strings of CHAPEA (jsc2026e409148, jsc2026e403177). Building: colonia-exterior-v1, 6.5 x 11 m.
X across, Y along, Z up, floor at 0, metres.
blender -b -P invernadero.py -- <girl.glb> <sky.png> <sheets.png> <out.png> <width> <samples> [cam=x,y,z,tx,ty,tz,lens] [save] [norender]"""
import sys; from pathlib import Path
AQ = Path(__file__).resolve().parent; CN = AQ.parents[1]/'capturas/casa-nido-v1'; src = (CN/'nido.py').read_text(encoding='utf8'); exec(src[:src.index("# ---- the shell: quilted")])
import numpy as np, json
q = Random(5); UP = V((0, 0, 1))
def cosa(n): [o.__setitem__('cosa', n) for o in sc.objects if o.type in ('MESH', 'CURVE') and 'cosa' not in o]
tela = mat('Tela', '#efe2cb', '#dfcdb0', rough=.85, esc=1.6, fino=520, rel=.25, suc=.55); correa = mat('Correa', '#b98a58', '#9d7143', fino=500, rel=.4); blan = mat('Plastico', '#f1ece0', '#e2dac9', rough=.42, esc=5, rel=.05, suc=.55); pvc = mat('Cano', '#ece5d6', '#dcd2bf', rough=.35, esc=5, rel=.04, suc=.55)
alu = mat('Aluminio', '#b3aca6', '#98908b', rough=.42, metal=.6, esc=8, rel=.08); chapa = mat('Chapa', '#a79a90', '#877a72', rough=.46, metal=.55, esc=2.4, rel=.14, suc=.8); chapa2 = mat('Chapa estriada', '#8f8279', '#75695f', rough=.5, metal=.5, esc=3, rel=.14, suc=.8); dorada = mat('Chapa dorada', '#c99a5e', '#b3824a', rough=.42, metal=.45, esc=3, rel=.06)
negro = mat('Goma', '#2f2a35', '#3a3442', rough=.6, suc=.3); rojo = mat('Llave', '#c23a26', '#a72e1d', rough=.45, esc=5, rel=.05); azul = mat('Azul', '#33599a', '#294a83', rough=.45, esc=5, rel=.05); amar = mat('Regla', '#e6b83e', '#d9a72d', rough=.6, rel=.05); tinta = mat('Tinta', '#39324a', suc=0); papel = mat('Papel', '#f8f1e0', '#eee4cf', rel=.05, suc=.2); filtro = mat('Filtro', '#efe9dd', '#d9cfbf', rough=1, esc=14, fino=300, rel=.9); madera = mat('Madera', '#b67c46', '#94602f', rough=.55, esc=5, fino=70, rel=.25); hueco = mat('Hueco', '#4a3a3c', suc=0)
led = mat('Lampara', '#ffdca0', luz=7.5); raiz = mat('Raiz', '#eadfc2', '#d6c7a0', esc=30, rel=.2); hilo = mat('Hilo', '#efe4cc', suc=0); flor = mat('Petalo', '#fff8ec', pasa=.3, suc=.2); cen_ = mat('Centro', '#e8b73a', suc=.2); fresa = mat('Frutilla', '#cf2f2a', '#b3241f', rough=.35, esc=40, rel=.3, suc=.35); tomate = [mat(f'Tomate {i}', a, b, rough=.28, esc=6, rel=.03, suc=.35) for i, (a, b) in enumerate((('#d63a22', '#c02f1b'), ('#e98a35', '#dc7424'), ('#a3b355', '#8ba146')))]; tallo = mat('Tallo', '#86a24c', '#6b8a3b', suc=.3)
def verde_(n):
    """Leaves: their colour is painted on each point; light goes through them and comes out yellower."""
    m = bpy.data.materials.new(n); m.use_nodes = True; t = m.node_tree; N, L = t.nodes.new, t.links.new; p = t.nodes['Principled BSDF']; a = N('ShaderNodeAttribute'); a.attribute_name = 'Col'; L(a.outputs[0], p.inputs['Base Color']); p.inputs['Roughness'].default_value = .5
    tr = N('ShaderNodeBsdfTranslucent'); mu = N('ShaderNodeMix'); mu.data_type = 'RGBA'; mu.blend_type = 'MULTIPLY'; mu.inputs[0].default_value = 1; L(a.outputs[0], mu.inputs[6]); mu.inputs[7].default_value = (1.5, 1.45, .55, 1); L(mu.outputs[2], tr.inputs[0]); ms = N('ShaderNodeMixShader'); ms.inputs[0].default_value = .38; L(p.outputs[0], ms.inputs[1]); L(tr.outputs[0], ms.inputs[2]); L(ms.outputs[0], t.nodes['Material Output'].inputs[0]); return m
hojas = verde_('Hojas')

# ---- plants -------------------------------------------------------------------------------------------------------------------------------
def junta_hojas(nombre, partes, extra=()):
    """Many leaves, one mesh: [(points, faces, colours)]. `extra`: more pieces with their own material."""
    v, f, c, n = [], [], [], 0
    for p, ca, co in partes: v.append(p); f += [tuple(i+n for i in x) for x in ca]; c.append(co); n += len(p)
    v = np.concatenate(v); c = np.concatenate(c); d = bpy.data.meshes.new(nombre); d.from_pydata(v.tolist(), [], f); at = d.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); at.data.foreach_set('color', np.c_[c, np.ones(len(c))].astype('f4').ravel()); d.materials.append(hojas); d.polygons.foreach_set('use_smooth', [True]*len(f)); return d
def caras(S, T): return [(j*(T+1)+i, j*(T+1)+i+1, (j+1)*(T+1)+i+1, (j+1)*(T+1)+i) for j in range(S) for i in range(T)]
C3 = lambda h: np.array(lin(h)); ss = lambda a, b, x: (lambda k: k*k*(3-2*k))(np.clip((x-a)/(b-a), 0, 1))
def hoja_lechuga(L, abre, curl, sag, edad, sem, giro, S=18, T=10):
    """The same leaf the game draws (lechuga.ts): base to tip `s`, across `t`; the edge is longer than its way, so it curls."""
    s = np.repeat((np.arange(S+1)/S)**.92, T+1); t = np.tile(np.sign(np.linspace(-1, 1, T+1))*np.abs(np.linspace(-1, 1, T+1))**.82, S+1); se = sem*40; r = np.zeros_like(s); y = np.zeros_like(s); ds = s/8
    for i in range(8): u = (i+.5)*ds; a = abre+curl*u*u+sag*(1-(1-u)**3); r += np.sin(a)*ds; y += np.cos(a)*ds
    a = abre+curl*s*s+sag*(1-(1-s)**3); nx, ny = -np.cos(a), np.sin(a); b = np.abs(t); la = np.where(t >= 0, 1., -1.); qq = np.maximum(0, (s-.6)/.402); an = (.095+(.43-.095)*ss(0, .6, s))*np.sqrt(np.maximum(.0025, 1-qq*qq))*(.8+.2*ss(0, .5, edad))
    d = 1+.035*np.sin(s*19+se*la)*ss(.6, 1, b); cu = (.5-.34*ss(0, .55, s))*(1-.4*edad); ri = b**1.9*ss(.16, .5, s)*(.35+.65*ss(.1, .6, edad)); w1, w2, w3 = np.sin(s*22+se*la+1.7*la), np.sin(s*43+se*1.7-la), np.sin(s*7+se*.7)
    al = b*b*an*cu+ri*(.085*w1+.060*w2+.030*w3); co = ri*.022*np.cos(s*22+se*la+1.7*la); x = t*an*d*(1-.16*cu*b)+ri*.014*w2*la; r = r+nx*al+np.sin(a)*co; y = y+ny*al+np.cos(a)*co; x = x*np.cos(giro*s)+.10*giro*s*s
    p = np.c_[x*L, r*L+.0015+.0075*ss(0, .5, edad), y*L+.004+.010*(1-edad)]; h = p[:, 2]-(.0035+.012*sem); p[:, 2] = .0035+.012*sem+.5*(h+np.sqrt(h*h+1e-4*ss(.02, .05, np.hypot(p[:, 0], p[:, 1])))); return p, s, b, w2
def lechuga(k, dia, roja=False):
    z = Random(100+k); nueva, vieja, nerv = (C3('#9a5a48'), C3('#6a2a3c'), C3('#b9c27e')) if roja else (C3('#a9cb52'), C3('#4f9138'), C3('#e2ebbd')); P = []; F = caras(18, 10)
    for n in range(26):
        ed = dia-3.5-n*.8
        if ed <= 0: continue
        al = z.random(); L = (.012*min(1, ed/1.5)+(.080+.100*min(1, n/7))*(1-.012*max(0, n-9))/(1+2.71828**(-(ed-8.5)/2.1)))*(.9+.2*al)
        if L < .012: continue
        ab = (.03+.84*(1-2.71828**(-ed/11)))*(.92+.16*z.random()); sag = min(2.5, 3.71*(L/.2)**3*sin(min(1.5, ab+.25))*.52/7.5); edad = min(1, ed/20); p, s, b, w = hoja_lechuga(L, ab+sag*.22, .12+.34*min(1, L/.15)*(.6+.8*al), sag, edad, z.random(), (al-.5)*.5)
        j = np.clip(.25+.75*(1-ss(.05, .62, np.array(edad)))+.25*ss(.6, 1, b)+.10*w*b, 0, 1)[:, None]; c = vieja*(1-j)+nueva*j; ve = np.maximum(1-ss(0, .30-.24*ss(0, .62, s), b), 0)[:, None]; c = c*(1-ve*.8)+nerv*ve*.8; g = n*2.39996+k; cg, sg = cos(g), sin(g); P.append((np.c_[p[:, 0]*cg-p[:, 1]*sg, p[:, 0]*sg+p[:, 1]*cg, p[:, 2]], F, c))
    return junta_hojas('Lechuga', P)
def foliolo(a, d, n, L, W, z, c1, c2, cae=.5, S=8, T=6):
    """A leaflet: from `a` along `d`, its face towards `n`, folded along the rib and with teeth on its edge."""
    d = np.array(d, float); d /= np.linalg.norm(d); n = np.array(n, float); n -= d*n.dot(d); n /= np.linalg.norm(n); l = np.cross(n, d); s = np.repeat(np.arange(S+1)/S, T+1); t = np.tile(np.linspace(-1, 1, T+1), S+1); an = W*np.sin(np.pi*np.clip(s*.97+.015, 0, 1)**.72)**.85*(1+.10*np.sign(np.sin(s*40))*(np.abs(t) > .9)); h = .22*np.abs(t)*an-cae*L*s*s*.5+.010*np.sin(s*17+z.random()*6)*np.abs(t)
    p = np.array(a)+d*(s*L)[:, None]+l*(t*an)[:, None]+n*h[:, None]; j = np.clip(.45+.4*np.abs(t)+.35*(np.sin(s*26)*np.abs(t)), 0, 1)[:, None]; c = c1*(1-j)+c2*j; ve = (1-ss(0, .16, np.abs(t)))[:, None]; return p, caras(S, T), c*(1-.35*ve)+C3('#cfdc9a')*.35*ve
FR = []                                                                     # pieces with other materials: (prototype, [(kind, position, size)])
def frutilla(k):
    z = Random(300+k); P, X, c1, c2 = [], [], C3('#3f8a3a'), C3('#6fae4b')
    for n in range(15):
        g = n*2.39996+k; ab = .25+.75*(n/14)+z.uniform(-.08, .08); L = .10+.065*z.random(); u = np.array((cos(g)*sin(ab), sin(g)*sin(ab), cos(ab))); tip = u*L; X.append(('tallo', [(0, 0, .004), tuple(tip*.5+np.array((0, 0, .008))), tuple(tip)], .0019))
        for w in (-1, 0, 1): e = np.array((cos(g+w*1.25), sin(g+w*1.25), .28-.25*ab)); P.append(foliolo(tip, e, (cos(g)*.3, sin(g)*.3, 1), .062+.016*z.random(), .028, z, c1, c2))
    return junta_hojas('Frutilla', P), X
def tomatera(k, alto):
    """Kept to a string, as the peppers in CHAPEA: one stem that leans from side to side, compound leaves, and bunches that ripen from below."""
    z = Random(500+k); P, X, c1, c2 = [], [], C3('#3c7d36'), C3('#6fa545'); eje = [(.018*sin(h*11+k)*min(1, h*4), .018*cos(h*9+k*2)*min(1, h*4), h) for h in [alto*i/16 for i in range(17)]]; X.append(('tallo', eje, .0052))
    for n in range(13):
        h = .10+(alto-.10)*n/13; b = np.array(eje[min(16, int(h/alto*16))]); g = n*2.39996+k*1.3; Lr = (.19-.07*n/13)*z.uniform(.9, 1.12); u = np.array((cos(g), sin(g), 0)); ra = [b+u*Lr*s+np.array((0, 0, .09*s-.16*s*s))*1. for s in (0, .25, .5, .75, 1)]; X.append(('tallo', [tuple(x) for x in ra], .0022)); l = np.array((-sin(g), cos(g), 0))
        for s, e in ((1., 0), (.72, 1), (.72, -1), (.42, 1), (.42, -1)): c = ra[0]*(1-s)+ra[4]*s+np.array((0, 0, .10*s*(1-s)+.0)); P.append(foliolo(c, u*(.55 if e else 1)+l*e*.9+np.array((0, 0, -.25)), (0, 0, 1), (.088 if not e else .066)*z.uniform(.9, 1.1), .027, z, c1, c2, .7))
    for n in range(4):
        h = .17+.20*n
        if h > alto-.12: break
        g = k*1.7+n*2.1; b = np.array(eje[int(h/alto*16)]); u = np.array((cos(g), sin(g), 0)); pu = [b+u*.085*s+np.array((0, 0, .02*s-.085*s*s)) for s in (0, .33, .66, 1)]; X.append(('tallo', [tuple(x) for x in pu], .0024))
        for i in range(6): s = .35+.13*i; c = b+u*.085*min(1, s)+np.array((0, 0, .02*s-.085*s*s-.016)); w = (-1, 1)[i % 2]*.017; X.append(('tomate', tuple(c+np.array((-sin(g)*w, cos(g)*w, 0))), .0145+.003*z.random(), min(2, max(0, n-1+(1 if z.random() > .7 else 0)))))
    return junta_hojas('Tomatera', P), X
def rabano(k):
    z = Random(700+k); P = []
    for n in range(8): g = n*2.39996+k; ab = .18+.45*n/8; u = np.array((cos(g)*sin(ab), sin(g)*sin(ab), cos(ab))); P.append(foliolo((0, 0, .006), u, (-cos(g)*cos(ab), -sin(g)*cos(ab), sin(ab)), .12+.05*z.random(), .026, z, C3('#4b953f'), C3('#86bd52'), -.35))
    return junta_hojas('Rabano', P)
LV = [lechuga(k, d) for k, d in enumerate((28, 27, 29, 28, 26))]; LR = [lechuga(20+k, d, True) for k, d in enumerate((28, 27, 29))]; LJ = [lechuga(40+k, d) for k, d in enumerate((15, 16, 14))]; FT = [frutilla(k) for k in range(4)]; TM = [tomatera(k, a) for k, a in enumerate((.86, .92, .80, .89))]; RB = [rabano(k) for k in range(4)]
def planta(d, p, g, e=1.): o = bpy.data.objects.new(d.name, d); sc.collection.objects.link(o); o.location = p; o.rotation_euler = (0, 0, g); o.scale = (e, e, e); return o
def con_extra(pr, p, g):
    d, X = pr; planta(d, p, g); M = Matrix.Translation(p) @ Matrix.Rotation(g, 4, 'Z')
    for x in X:
        if x[0] == 'tallo': tubo([M@V(k) for k in x[1]], x[2], tallo, 6)
        elif x[0] == 'tomate': c = M@V(x[1]); bola(c, x[2], tomate[x[3]], (1, 1, .92), 2)

# ---- the building: cloth between straps, lit from inside --------------------------------------------------------------------------------------
A, ALTO, LC, LF, NB, BA = 3.20, 3.30, 4.0, 1.5, 9, -.325
def sec(y): k = 1. if abs(y) < LC else max(.02, 1-((abs(y)-LC)/LF)**2.6)**.5; return k
def piel(a, y, mas=0.):
    """A point of the liner: `a` goes round from one side of the floor to the other."""
    k = sec(y); c, s = cos(a), sin(a); w = (y+LC)/(2*LC)*NB; b = .10*abs(sin(pi*w))**.55*abs(sin(4*a))**.25 if abs(y) < LC else .09*abs(sin(8*a))**.6; r = 1+(b+mas)/A; x = abs(c)**.86*(1 if c > 0 else -1)*A*(.30+.70*k)*r; z = BA+max(0, s)**.92*ALTO*(.42+.58*k)*r; ar = .010*noise.noise(V((a*6, y*4, 2))); return V((x, y, z+ar))
RT = 1.00; ZP = 1.02; YP = 5.34                                            # the way to the common room: round, 2 m wide
ys = [-LC-.9+(2*LC+.9+1.5)*i/300 for i in range(301)]; na = 130; an = [pi*(.012+.976*j/na) for j in range(na+1)]
v = [piel(a, y) for y in ys for a in an]; f = [(i*(na+1)+j, i*(na+1)+j+1, (i+1)*(na+1)+j+1, (i+1)*(na+1)+j) for i in range(300) for j in range(na)]; malla('Pared', v, f, tela)
fin = [piel(a, ys[-1]) for a in an]; ce = V((0, ys[-1], ZP)); ar = [V((RT*1.02*cos(a), YP, ZP+RT*1.02*sin(a))) for a in [pi*1.0-0 for _ in ()]]
ho = []                                                                     # the end wall, a ring of cloth from the liner to the frame of the passage
for a in an: p = fin[an.index(a)]; d = V((p.x, 0, p.z-ZP)); d.normalize(); ho.append((p, V((d.x*(RT+.08), YP+.02, ZP+d.z*(RT+.08)))))
malla('Testero', [p*(1-t)+r*t+V((0, .10*sin(pi*t), 0)) for p, r in ho for t in [i/8 for i in range(9)]], [(i*9+j, i*9+j+1, (i+1)*9+j+1, (i+1)*9+j) for i in range(na) for j in range(8)], tela)
for j in range(NB+1):
    y = -LC+2*LC*j/NB; ps = [piel(a, y)-V((0, 0, 0)) for a in an]; c0 = V((0, y, .6)); malla('Correa', [p+(c0-p).normalized()*.014+V((0, s*.045, 0)) for p in ps for s in (-1, 1)], [(2*i, 2*i+1, 2*i+3, 2*i+2) for i in range(na)], correa).modifiers.new('G', 'SOLIDIFY').thickness = .010
for a in [pi*k/8 for k in range(1, 8)]:
    ps = [piel(a, -LC+2*LC*i/180) for i in range(181)]; n_ = V((-cos(a), 0, -sin(a))); t_ = V((-sin(a), 0, cos(a))); malla('Correa', [p+n_*.018+t_*s*.030 for p in ps for s in (-1, 1)], [(2*i, 2*i+1, 2*i+3, 2*i+2) for i in range(180)], correa).modifiers.new('G', 'SOLIDIFY').thickness = .007
def aro(c, n, r, an_, m, h=.10): torno([(r, -h), (r, h*.6), (r+an_*.25, h), (r+an_*.8, h), (r+an_, h*.6), (r+an_, -h), (r, -h)], m, c, n, 96)
aro(V((0, YP, ZP)), V((0, -1, 0)), RT, .17, blan, .12); [torno([(.0135, 0), (.0135, .009), (0, .012)], alu, V(((RT+.085)*cos(g), YP-.118, ZP+(RT+.085)*sin(g))), (0, -1, 0), 10) for g in [2*pi*i/28 for i in range(28)]]
torno([(RT+.03+.045*abs(sin(pi*i/8)), i*.055) for i in range(57)], tela, V((0, YP+.05, ZP)), (0, 1, 0), 80); torno([(RT+.1, 0), (0, 0)], mat('Sala comun', '#ffcf96', luz=1.1), V((0, YP+3.1, ZP)), (0, -1, 0), 60)
# the floor: closed. Smooth plates that lift by a handle, over the pipes, and ribbed sheet at the sides (KSC-391c6479-21)
def losa(x0, x1, y0, y1, m): caja(((x0+x1)/2, (y0+y1)/2, -.02), (x1-x0-.006, y1-y0-.006, .04), m, .006)
for i in range(8):
    y0 = -4.9+1.3*i; y1 = min(y0+1.3, 5.25); losa(-.56, .56, y0, y1, chapa)
    for yy in (y0+.16,): tubo(curva([(-.075, yy, .002), (-.07, yy, .020), (-.05, yy, .026), (.05, yy, .026), (.07, yy, .020), (.075, yy, .002)], 6), .0065, alu, 8)
    for sx in (-1, 1): [torno([(.011, 0), (.011, .003), (0, .004)], alu, (sx*.50, yy, 0), (0, 0, 1), 10) for yy in (y0+.07, y1-.07)]; losa(min(sx*.56, sx*3.05), max(sx*.56, sx*3.05), y0, y1, chapa2)
ro, rf = [], []
for sx in (-1, 1):
    for i in range(0, 34):
        for j in range(0, 200):
            x, y = .60+.045*i, -4.85+.05*j; g = radians(45 if (i+j) % 2 else -45); u, w = V((cos(g), sin(g), 0)), V((-sin(g), cos(g), 0)); c = V((sx*x, y, 0)); n0 = len(ro); ro += [c-u*.017, c+w*.005+UP*.0022, c+u*.017, c-w*.005+UP*.0022, c-w*.0055, c+w*.0055]; rf += [(n0, n0+4, n0+3), (n0, n0+3, n0+1), (n0, n0+1, n0+5), (n0+2, n0+1, n0+3), (n0+2, n0+3, n0+4), (n0+2, n0+5, n0+1)]
malla('Estrias', ro, rf, chapa2, False)
for x, y in ((.30, -1.72), (-.30, -1.72)): torno([(.050, 0), (.050, .004), (.044, .006), (0, .006)], blan, (x, y, 0), (0, 0, 1), 32); [caja((x, y+d, .0066), (.055, .006, .0012), hueco, 0.0004) for d in (-.02, 0, .02)]
# the duct of cloth that brings the air, hung from the straps
DZ, DR = 2.52, .17; n = 200; malla('DuctoTela', [V(((DR-.010*abs(cos(pi*i/10))**6)*cos(2*pi*j/32), -4.6+9.75*i/n, DZ+(DR-.010*abs(cos(pi*i/10))**6)*sin(2*pi*j/32))) for i in range(n+1) for j in range(32)], [(i*32+j, i*32+(j+1) % 32, (i+1)*32+(j+1) % 32, (i+1)*32+j) for i in range(n) for j in range(32)], filtro).name = 'Aire'
for j in range(NB+1): y = -LC+2*LC*j/NB; torno([(DR-.006, -.014), (DR+.009, -.012), (DR+.009, .012), (DR-.006, .014)], alu, (0, y, DZ), (0, 1, 0), 40); tubo([(0, y, DZ+DR+.004), (0, y, piel(pi/2, y).z-.008)], .006, alu, 8)
torno([(DR+.01, -.12), (DR+.01, .08), (DR+.05, .09), (DR+.05, -.12)], blan, (0, 5.16, DZ), (0, -1, 0), 40)
cosa('casa')

# ---- a rack: posts with their ruler, trays, lamps, pipes. `o`: its middle on the floor; `F`: towards the aisle -----------------------------------------
W, D2 = 1.02, .235; Z1, Z2 = .50, 1.06
ESP = dict(R=[], L=[], T=[])
def estante(o, F, cuales, regla=False, tanque=False, extremo=(False, False), vacios=()):
    """`cuales`: what grows on the low and on the high tray: V green lettuce, R red, J young, F strawberry, B radish, T tomato (low tray only, with no tray above)."""
    o = V((*o, 0)); F = V((*F, 0)).normalized(); U = UP.cross(F)*-1; g = atan2(U.y, U.x); P = lambda u, f, z: o+U*u+F*f+UP*z
    def cj(u, f, z, t, m, w=.004): caja(P(u, f, z), t, m, w, g)
    alto = 1.66; lado = [s for s, e in zip((-1, 1), extremo) if e] or []
    for s in (-1, 1):
        for d in (-D2, D2):
            cj(s*(W/2-.022), d, alto/2+.01, (.036, .036, alto-.02), alu); torno([(.028, 0), (.030, .004), (.030, .012), (.012, .018), (.012, .03)], negro, P(s*(W/2-.022), d, 0), n=20)
        for z in (.10 if not tanque else .345, 1.64): cj(s*(W/2-.022), 0, z, (.030, 2*D2-.036, .030), alu)
    if regla: cj(-W/2+.022, D2+.0195, .86, (.022, .002, 1.45), amar, .0005); [cj(-W/2+.022-.006*(i % 5 != 0)*.5, D2+.0208, .15+.02*i, (.016 if i % 5 == 0 else .009, .0008, .0022), tinta, .0002) for i in range(71)]
    for z in (1.64,): [cj(0, d, z, (W-.08, .030, .030), alu) for d in (-D2, D2)]
    cosa('estantes')
    for nivel, (ZR, k) in enumerate(((Z1, cuales[0]), (Z2, cuales[1]))):
        if not k: continue
        [cj(0, d, ZR-.135, (W-.08, .030, .034), alu) for d in (-D2, D2)]; [cj(s*(W/2-.022), 0, ZR-.135, (.030, 2*D2-.036, .034), alu) for s in (-1, 1)]; [cj(s*.25, 0, ZR-.129, (.030, 2*D2-.030, .022), alu) for s in (-1, 1)]; cosa('estantes')
        # tray: a tub that narrows down, with a lip, and a lid with its holes
        B = [(-1, -1), (1, -1), (1, 1), (-1, 1)]; a_, b_ = .445, .200; cue = lambda e, z: [P(x*(a_-e), y*(b_-e), z) for x, y in B]; n4 = lambda j: [(j*4+i, j*4+(i+1) % 4, (j+1)*4+(i+1) % 4, (j+1)*4+i) for i in range(4)]
        bisel(malla('Cubeta', cue(.030, ZR-.118)+cue(.0, ZR-.006), [(3, 2, 1, 0)]+n4(0)+[(4, 5, 6, 7)], blan), .018, 4); cj(0, 0, ZR, (2*a_+.030, 2*b_+.030, .012), blan, .005)
        etiq = D2-.006-.010; cj(-.27, b_+.0165, ZR-.035, (.085, .0016, .026), papel, .0006); [tubo([P(-.30+.011*i, b_+.0180, ZR-.040+.006*((i*7+nivel*3) % 3)), P(-.294+.011*i, b_+.0180, ZR-.030-.004*((i*5) % 2))], .0009, tinta, 5) for i in range(6)]
        HU = [(x, y) for x in (-.30, 0, .30) for y in (-.100, .100)] if k != 'T' else [(-.28, 0), (0, 0), (.28, 0)]
        for h, (x, y) in enumerate(HU):
            c = P(x, y, ZR+.006); torno([(.033, 0), (.031, .005), (.026, .006), (.025, .0)], alu, c, n=28); torno([(0, .0008), (.0255, .0008)], hueco if (nivel, h) in vacios else raiz, c, n=24)
        cosa('bandejas')
        for h, (x, y) in enumerate(HU):
            if (nivel, h) in vacios: continue
            c = P(x+q.uniform(-.008, .008), y+q.uniform(-.008, .008), ZR+.008); gi = q.uniform(0, 6.28)
            if k in 'VRJ': planta(q.choice(dict(V=LV, R=LR, J=LJ)[k]), c, gi, q.uniform(.92, 1.06))
            elif k == 'B': planta(q.choice(RB), c, gi, q.uniform(.95, 1.15))
            elif k == 'F': con_extra(FT[(h+nivel) % 4], c, gi)
            elif k == 'T': con_extra(TM[(h+int(abs(o.y)*3)) % 4], c, gi)
        if k == 'F':                                                       # the fruit hangs over the lip, where she can see it
            for i in range(9):
                x = -.40+.10*i+q.uniform(-.02, .02); la = q.uniform(.055, .125); p0, p1, p2 = P(x*.9, .12, ZR+.05), P(x, b_+.045, ZR+.055), P(x+.004, b_+.062, ZR-la); tubo(curva([p0, p1, P(x, b_+.060, ZR+.02), p2], 6), .0015, tallo, 6)
                if i % 4 == 3: bola(p2, .004, cen_, sub=2); [foliolo_(p2, r_*1.2566, F) for r_ in range(5)]
                else: torno([(0, -.030), (.006, -.027), (.0125, -.016), (.0155, -.006), (.0130, .002), (.005, .005), (0, .005)], fresa if i % 4 else tomate[1], p2, n=18); [tubo([p2+UP*.004, p2+V((cos(w)*.012, sin(w)*.012, .002))], .0018, tallo, 5) for w in (0, 1.26, 2.5, 3.8, 5)]
        if k == 'T': [tubo([P(x, 0, ZR+.02), P(x, 0, 1.63)], .0012, hilo, 5) for x in (-.28, 0, .28)]; cj(0, 0, 1.64, (W-.1, .020, .020), alu)
        cosa('plantas')
        # lamp: a flat bar that hangs from the posts; the high one slides
        ZL = (Z2-.165) if nivel == 0 and cuales[1] else 1.60 if k == 'T' else 1.475
        if k != 'T': cj(0, -.02, ZL, (.86, .30, .020), alu, .004); cj(0, -.02, ZL-.0115, (.83, .27, .004), led, .001); [cj(s*.455, -.02, ZL, (.060, .05, .016), alu) for s in (-1, 1)]; [cj(s*(W/2-.022), d, ZL, (.046, .046, .034), negro) for s in (-1, 1) for d in (-D2, D2)]; [cj(s*(W/2-.022), 0, ZL, (.018, 2*D2-.04, .016), alu) for s in (-1, 1)]
        else: [cj(0, d, ZL, (.86, .10, .020), alu, .004) for d in (-.13, .13)]; [cj(0, d, ZL-.0115, (.83, .08, .004), led, .001) for d in (-.13, .13)]; [cj(s*.455, 0, ZL, (.10, .34, .014), alu) for s in (-1, 1)]; [cj(s*(W/2-.022), 0, ZL, (.018, 2*D2-.03, .016), alu) for s in (-1, 1)]
        cosa('lamparas'); luz('AREA', P(0, -.02, ZL-.02), P(0, -.02, 0), 7.5 if nivel else 6., (1, .78, .44), .8, .26)
        # water: it goes up by the thin black hose, past the red valve; it comes back by the white pipe
        zc, fc = ZR-.215, D2+.075; r_ = .034; x0, x1 = -W/2, W/2
        tubo([P(x0, fc, zc), P(x1, fc, zc)], r_, pvc, 22); tubo([P(x0, fc-.005, zc-.058), P(x1, fc-.005, zc-.058)], .011, pvc, 12); ESP['T'].append((P(x0, fc, zc), P(x1, fc, zc), U, r_))
        xd = .16; tubo([P(xd, fc, zc+r_*.6), P(xd, fc, ZR-.118), P(xd, fc-.03, ZR-.080), P(xd, b_-.02, ZR-.075)], .0165, pvc, 14); torno([(.0225, -.016), (.0240, -.013), (.0240, .013), (.0225, .016), (.016, .016)], negro, P(xd, fc, zc+.062), n=22); torno([(.0215, 0), (.0215, .016), (.016, .018)], pvc, P(xd, fc, zc+.030), n=22)
        xv = -.06; cj(xv, b_+.050, ZR-.038, (.060, .030, .030), pvc, .007); torno([(.019, -.012), (.019, .012)], negro, P(xv-.034, b_+.050, ZR-.038), U, 16); tubo([P(xv+.028, b_+.050, ZR-.038), P(xv+.060, b_+.050, ZR-.038), P(xv+.072, b_+.040, ZR-.036), P(xv+.072, b_-.01, ZR-.036)], .0095, pvc, 10); torno([(.010, 0), (.010, .018), (0, .020)], rojo, P(xv, b_+.050, ZR-.024)); cj(xv-.022, b_+.050, ZR-.002+.0, (.062, .014, .010), rojo, .003)
        tubo(curva([P(xv-.040, b_+.050, ZR-.038), P(xv-.062, b_+.056, ZR-.046), P(xv-.072, b_+.064, ZR-.085), P(xv-.066, fc+.040, ZR-.17), P(xv-.062, fc+.034, zc-.030), P(xv-.060, fc+.004, zc-.056)], 8), .0070, negro, 10); torno([(.0155, -.014), (.0155, .014)], negro, P(xv-.060, fc-.005, zc-.058), U, 16)
        cosa('canos')
    return P, g
def foliolo_(p, a, F): u = V((cos(a), sin(a), .15)).normalized()*.011; l = UP.cross(u).normalized()*.006; malla('Petalo', [p, p+u*.5+l, p+u, p+u*.5-l], [(0, 1, 2, 3)], flor)
YS = [-2.62+W*k for k in range(6)]; XR = 1.44
IZ = [('V', 'V'), ('V', 'V'), ('V', 'R'), ('V', 'V'), ('J', 'V'), ('V', 'V')]; DE = [('V', 'F'), ('B', 'F'), ('V', 'F'), ('T', None), ('T', None), ('V', 'V')]
for k, y in enumerate(YS):
    estante((-XR, y), (1, 0), IZ[k], regla=k in (1, 3), vacios=((0, 1), (0, 3)) if k == 2 else ()); estante((XR, y), (-1, 0), DE[k], regla=k in (1, 3, 4))
# the two that close the end, over the tanks
for s in (-1, 1):
    a = radians(40); P, g = estante((s*1.30, 3.62), (-s*cos(a), -sin(a)), (None, 'V' if s < 0 else 'R'), tanque=True)
    cj = lambda u, f, z, t, m, w=.004: caja(P(u, f, z), t, m, w, g)
    bisel(malla('Tanque', [P(x*(.40-e), y*(.19-e*.5), z) for e, z in ((.02, .004), (0, .25)) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))], [(3, 2, 1, 0), (4, 5, 6, 7)]+[(i, (i+1) % 4, 4+(i+1) % 4, 4+i) for i in range(4)], blan), .022, 4); cj(0, 0, .258, (.84, .41, .018), azul, .006); torno([(.055, 0), (.055, .014), (.048, .018), (0, .018)], negro, P(-.15, .02, .267), n=32); cj(.24, .1945, .13, (.10, .0015, .05), papel, .0005); [cj(.30, .1948, .05+.025*i, (.030 if i % 2 == 0 else .018, .001, .003), tinta, .0003) for i in range(7)]; cosa('tanques')
    torno([(.046, 0), (.046, .09), (.030, .10), (.030, .12), (0, .12)], azul, P(.10, .0, .313), U_ := UP.cross(V((-s*cos(a), -sin(a), 0)))*-1, 28); cj(.16, 0, .2745, (.10, .08, .015), alu); cosa('tanques')
    cj(0, D2+.030, 1.30, (.20, .05, .15), azul, .008); [(cj(x, D2+.0560, 1.315, (.075, .002, .060), papel, .001), tubo([P(x, D2+.0585, 1.295), P(x+.014*t_, D2+.0585, 1.333)], .0013, rojo, 5), torno([(.005, 0), (.005, .003)], negro, P(x, D2+.0565, 1.293), V((-s*cos(a), -sin(a), 0)), 12)) for x, t_ in ((-.046, .6), (.046, -.4))]; [torno([(.006, 0), (.006, .004), (0, .005)], m, P(x, D2+.055, 1.248), V((-s*cos(a), -sin(a), 0)), 14) for x, m in ((-.05, tallo), (0, cen_), (.05, rojo))]; cj(0, D2+.0, 1.30, (W-.08, .022, .030), alu); cosa('caja de agujas')
# the pipes of each row, one end closed with its cap, the other into the tank
for s in (-1, 1):
    a = radians(40); F = V((-s*cos(a), -sin(a), 0)); U2 = UP.cross(F)*-1; o = V((s*1.30, 3.62, 0)); fin_ = V((s*(XR-D2-.075), YS[-1]+W/2, 0)); ini = V((s*(XR-D2-.075), YS[0]-W/2, 0))
    for zc, ab in ((Z1-.215, 1), (Z2-.215, 1)):
        torno([(.0345, 0), (.046, .002), (.046, .050), (.040, .070), (.022, .084), (0, .088)], pvc, ini+UP*zc+V((0, .006, 0)), (0, -1, 0), 28); torno([(.011, 0), (.017, .002), (.017, .022), (0, .028)], pvc, ini+V((s*.005, .004, zc-.058)), (0, -1, 0), 14)
        if zc > .6: m0 = o+F*(D2+.075)+U2*(-s*-1*W/2 if False else 0); e_ = min((o+F*(D2+.075)+U2*h*W/2 for h in (-1, 1)), key=lambda p: (p-fin_).length)+UP*zc; tubo(curva([fin_+UP*zc-V((0, .004, 0)), fin_+UP*zc+V((0, .07, 0)), (fin_+UP*zc+V((0, .11, 0)))*.5+(e_+(e_-o-UP*zc-F*(D2+.075)).normalized()*.10)*.5, e_+(e_-o-UP*zc-F*(D2+.075)).normalized()*.05, e_-(e_-o-UP*zc-F*(D2+.075)).normalized()*.004], 8), .034, pvc, 22)
        if zc > .6: f2 = o+F*(D2+.075)+U2*((-1 if (o+F*(D2+.075)-U2*W/2+UP*zc-e_).length > .1 else 1)*W/2)+UP*zc; di = (f2-o-UP*zc-F*(D2+.075)).normalized(); tubo(curva([f2-di*.004, f2+di*.05, f2+di*.085-UP*.04, f2+di*.085-UP*.30, f2+di*.075-F*.06-UP*.44, f2+di*.0-F*.16-UP*.47, o+di*.34+UP*.30, o+di*.34+UP*.262], 8), .030, pvc, 20)
        else: tubo(curva([fin_+UP*zc-V((0, .004, 0)), fin_+UP*zc+V((0, .10, .0)), o+F*.10-U2*0+UP*(zc+.02)+((fin_-o).normalized()*.30), o+(fin_-o).normalized()*.28+F*.02+UP*(zc+.01), o+(fin_-o).normalized()*.28+F*.0+UP*.262], 8), .030, pvc, 20)
cosa('canos')
# ---- where the air goes back: pierced sheet and white filters in their frames, beside the passage
def perforada(c, U_, n, w, h, m):
    """A sheet with rows of round holes, drawn as dark discs a hair in front of it."""
    c = V(c); pi_, fi = [], []
    for j in range(int(h/.036)):
        for i in range(int(w/.040)):
            x, z = -w/2+.022+.040*i+.020*(j % 2), -h/2+.02+.036*j
            if abs(x) > w/2-.016: continue
            n0 = len(pi_); pi_ += [c+U_*(x+.0135*cos(pi*t/6))+UP*(z+.0135*sin(pi*t/6))+n*.0112 for t in range(12)]; fi.append(tuple(range(n0, n0+12)))
    caja(c, (w, .020, h), m, .003, atan2(U_.y, U_.x)); malla('Agujeros', pi_, fi, hueco, False)
for s in (-1, 1):
    a = radians(40); nn = V((-s*cos(a), -sin(a), 0)); uu = UP.cross(nn)*-1; c = V((s*1.78, 4.19, 0)); g = atan2(uu.y, uu.x)
    for h in (-.46, .46): caja(c+uu*h+UP*1.16, (.040, .050, 2.32), alu, .004, g)
    perforada(c+UP*1.98, uu, nn, .88, .30, dorada)
    for h in (-.225, .225): caja(c+uu*h+UP*2.135+UP*.0, (.45, .03, .012), alu, .003, g)
    for h in (-.222, .222):
        k = c+uu*h+UP*1.58; caja(k, (.42, .030, .44), alu, .006, g); caja(k+nn*.014, (.36, .022, .38), filtro, .008, g); caja(k+nn*.028-UP*.205, (.09, .014, .016), negro, .003, g)
    caja(c+UP*1.34, (.88, .03, .03), alu, .003, g); caja(c+UP*2.30, (.96, .05, .03), alu, .003, g)
cosa('filtros de aire')
# ---- what is being done today: she has picked two heads; they wait in the white box with their roots
CX = V((-.52, -.92, 0)); gx = radians(14); R_ = Matrix.Rotation(gx, 3, 'Z'); K = lambda x, y, z: CX+R_@V((x, y, z))
def cuenco(e, z0, z1, m): return None
ex = [(.155, .105, .004), (.165, .115, .010), (.190, .140, .150), (.204, .154, .152), (.204, .154, .160), (.184, .134, .160), (.160, .110, .016)]
def anillo(a, b, z, r=.04, n=6): return [K(sx*(a-r)+r*cos(g0+pi/2*i/n), sy*(b-r)+r*sin(g0+pi/2*i/n), z) for sx, sy, g0 in ((1, 1, 0), (-1, 1, pi/2), (-1, -1, pi), (1, -1, 3*pi/2)) for i in range(n+1)]
v = [p for a, b, z in ex for p in anillo(a, b, z)]; N_ = 28; malla('Cajon', v, [(j*N_+i, j*N_+(i+1) % N_, (j+1)*N_+(i+1) % N_, (j+1)*N_+i) for j in range(len(ex)-1) for i in range(N_)]+[tuple(range(N_))[::-1], tuple(range((len(ex)-1)*N_, len(ex)*N_))], blan); cosa('cajon de cosecha')
for i, (x, y, d) in enumerate(((-.060, .0, LV[0]), (.075, .01, LV[2]))): planta(d, K(x, y, .052), 1.1+2*i, .80); [tubo(curva([K(x, y, .058), K(x+.02*cos(w), y+.02*sin(w), .040), K(x+.05*cos(w), y+.045*sin(w), .024+.004*(w % 2)), K(x+.07*cos(w+.4), y+.06*sin(w+.4), .0185)], 5), .0016, raiz, 5) for w in [6.28*t/16 for t in range(16)]]
cosa('lechugas cortadas')
# a step of wood, to reach the high trays
BQ = V((-.72, .55, 0)); gb = radians(90); caja(BQ+UP*.205, (.42, .25, .026), madera, .007, gb); [caja(BQ+V((0, s*.165, .096)), (.024, .20, .192), madera, .005, gb) for s in (-1, 1)]; caja(BQ+UP*.10, (.306, .022, .06), madera, .004, gb); cosa('banquito')
# ---- the girl, from the sheet of the house -------------------------------------------------------------------------------------------------------
GG = -38; gi = src[src.index("# ---- the girl"):src.index("# ---- light")].replace("Path(__file__).resolve().parent", "CN").replace("__import__('pathlib').CN", "CN").replace("radians(28)", "radians(GG)").replace("(.46, 2.93, .036)", "(.34, -.98, .0)").replace(".040-pisa()", ".001-pisa()"); q = Random(7); exec(gi); cosa('nina')
# ---- light: the lamps of the plants are the light of the room; what they do not reach is violet
w_ = bpy.data.worlds.new('W'); sc.world = w_; w_.use_nodes = True; w_.node_tree.nodes['Background'].inputs[0].default_value = (.40, .28, .52, 1); w_.node_tree.nodes['Background'].inputs[1].default_value = .10
luz('AREA', (0, -.4, 2.28), (0, -.2, 0), 26, (1, .76, .50), 1.1, 5.5); luz('AREA', (0, 3.6, 2.2), (0, 0, .5), 20, (1, .72, .42), 1.0); luz('AREA', (0, 6.2, 1.5), (0, 0, .6), 46, (1, .74, .46), 1.5); luz('AREA', (-.6, -4.2, 2.0), (.1, 0, .9), 9, (.70, .62, 1), 1.4)
for o in sc.objects:
    if o.type == 'LIGHT': o.visible_camera = False
sc['permitido'] = json.dumps({'bandejas|plantas': [.035, 'la raiz entra por el agujero y la hoja se apoya en el borde'], 'canos|plantas': [.030, 'la hoja que cuelga roza el cano'], 'estantes|plantas': [.035, 'la hoja se apoya en la pata'], 'bandejas|canos': [.04, 'el agua entra y sale por la bandeja'], 'bandejas|estantes': [.02, 'la bandeja se apoya en el estante'], 'canos|tanques': [.03, 'el cano entra por la tapa del tanque'], 'estantes|lamparas': [.045, 'la lampara abraza la pata'], 'caja de agujas|estantes': [.03, 'atornillada a la pata'], 'casa|estantes': [.01, 'apoyado en el piso'], 'casa|filtros de aire': [.03, 'atornillado al piso'], 'cajon de cosecha|lechugas cortadas': [.03, 'las hojas se apoyan en el borde'], 'casa|nina': [.006, 'la suela en el piso'], 'canos|estantes': [.02, 'abrazaderas']})
i0 = src.index("cam = bpy.data.objects.new('Cam'"); fi = src[i0:].replace("(.26, -.30, 1.16, .02, 4.6, .98, 21)", "(-.10, -3.55, 1.12, .02, 1.0, .98, 20)").replace('exposure = .62', 'exposure = .35')
if 'norender' in arg: fi = fi.replace("bpy.ops.render.render(write_still=True); print('DONE'", "print('DONE'")
exec(fi)
