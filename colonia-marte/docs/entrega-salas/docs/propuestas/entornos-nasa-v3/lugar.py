"""Where everything stands. She is at the start of the road; the camera is at the height of her eyes, 1.12 m with hair, looking level. Runs inside exterior.py."""
CAMARA = (0, 0, 1.12, 0, 50, 1.12, 19); SUBE, GIRO = .144, 0.; SOL = (.80, .42, -.39); NINA2 = (-1.55, 5.3, 9); LIM = ((-60, 60), (0, 120))
def ejes3(c, a, b):                                                          # the step grows with the distance to where she stands
    v = [c]
    for s, fin_ in ((1, b), (-1, a)):
        x = c
        while (x-fin_)*s < 0: d = abs(x-c); x += s*(min(.30, max(.024, .020*d)) if d < 75 else min(9, .30+(d-75)*.035)); v.append(x)
    return np.array(sorted(v))
def PISADAS(X, Y):
    z = np.zeros(X.shape)
    for i in range(16): x, y = -1.32-.08*sin(i*.7)+(.085 if i % 2 else -.085)+.0*i, 5.0-.36*i; u, v = (X-x)/.052, (Y-y)/.105; r = np.hypot(u, v); z += -.020*(1/(1+np.exp((r-1)*9)))+.007*np.exp(-((r-1.35)/.22)**2)
    return z
def ONDAS(X, Y): f = X*.55+Y*1.0+.5*np.sin(X*.8)+.3*np.sin(Y*.5+X*.3); w = np.sin(f*2*pi/.62); return .014*(1-np.abs(w))**1.0*np.clip(.5+.5*np.sin(X*.23+Y*.31), 0, 1)
def luz_dentro(x, y, z, w=900, col=(1, .66, .34), s=1.5): L_ = bpy.data.lights.new('L', 'POINT'); L_.energy = w; L_.color = col; L_.shadow_soft_size = s; o = bpy.data.objects.new('L', L_); o.location = (x, y, z); sc.collection.objects.link(o)
def TERR(x, y):
    """The edge of an old delta: a step of layers behind the town, cut by channels, open towards the port."""
    b = 300+55*noise.noise(V((x*.006, 1, 0)))+24*noise.noise(V((x*.021, 5, 0))); al = 62+16*noise.noise(V((x*.004, 3, 0))); t = min(1, max(0, (y-b)/95)); e = t+.045*sin(t*2*pi*5); g = min(1, abs(x+.6*y)/(60+.06*y)); return al*max(0, e)*(t > 0)*g*g*(3-2*g)
pon('torre_huerta', 9, 86, 0, 0, 'torre'); huella(9, 86, 13.5)
XA = lambda y: 17.2+(y-25)*.10; ga = -degrees(atan2(.10, 1))
def fila(d): e = V((.10, 1, 0)).normalized(); return 17.2+e.x*d, 25+e.y*d
x, y = fila(8.9); pon('alto', x, y, 0, ga, 'casa alta 1'); pon('alto_puerta', x, y, 0, ga, 'casa alta 1'); huella(x, y-5, 5.0); huella(x, y+5, 5.0); a, b = fila(-1.4); huella(a-6, b, 2.2); huella(a-11, b, 2.6)
x, y = fila(8.9+8.85+1.35); pon('fuelle_alto', x, y, 0, ga, 'paso 1'); x, y = fila(20.2+6.65); pon('alto_rojo', x, y, 0, ga, 'casa alta 2'); huella(x, y, 9); x, y = fila(33.7+1.15); pon('fuelle_alto', x, y, 0, ga, 'paso 2'); x, y = fila(36.0+8.85); pon('alto', x, y, 0, ga, 'casa alta 3'); huella(x, y-4, 5.4); huella(x, y+5, 5.4)
nucleo(-10, 56)
RAD = [(-35.6, 44), (-40.0, 68), (-43.4, 92), (-49.5, 112.5)]; gd = degrees(atan2(3.5, 24))
for i, (x, y) in enumerate(RAD): pon('radiador', x, y, 0, -24, f'radiador {i+1}'); huella(x, y, 5.5)
DU = lambda d: (-27.6-3.5*d/24.25, 40+24*d/24.25)
for i in range(6): x, y = DU(6+12*i); pon('ducto', x, y, 0, gd, 'ductos'); huella(x, y, 3.4); huella(*DU(12*i), 3.4)
x, y = DU(-2.3); pon('bombas', x, y, 0, gd, 'ductos'); huella(x, y, 3.6); x, y = DU(74.3); pon('bombas', x, y, 0, gd+180, 'ductos', (-1, 1, 1)); huella(x, y, 3.6)
pon('gran_salon', -40, 139, 0, 0, 'gran salon'); huella(-40, 139, 24); luz_dentro(-40, 139, 8, 26000, s=6)
for h in range(4):
    r = 22.7-.32*h; n = int(2*pi*r/.98)
    for i in range(n): a = 2*pi*(i+.5*(h % 2))/n; o = pon(f'saco{(i+h) % 3}', -40+cos(a)*r, 139+sin(a)*r, h*.262, degrees_(a)+90+q.uniform(-3, 3), 'gran salon'); o.scale = (1.05, 1.4, 1.0)
pon('planta', 39, 118, 0, 14, 'planta de aire'); huella(39, 118, 11); pon('esfera', 58, 126, 0, 20, 'tanque 1'); huella(58, 126, 9); pon('esfera', 76, 136, 0, 60, 'tanque 2'); huella(76, 136, 9)
pon('obra', -14, 196, 0, 0, 'torre nueva'); huella(-14, 196, 24); pon('grua', 2.5, 196, 0, 180, 'grua'); huella(2.5, 196, 4)
pon('rover', 6.9, 46.5, 0, -21, 'rover'); huella(6.9, 46.5, 3.4)
for x, y in ((-735, 1130), (-705, 1240), (-655, 1130)): pon('mastil', x, y, 0, 20, f'mastil {x}')
pon('nave', -694, 1155, 0, 0, 'nave')
CAMINOS.extend([[(1.4, -12), (1.2, 2), (.9, 14), (1.2, 26), (4.5, 40), (10, 54), (12.0, 64)], [(1.0, 22), (-4, 30), (-9.4, 38)], [(12, 62), (22, 84), (30, 110), (34, 170), (30, 230)]])
CABLES.append([(-23.5, 35.5), (-20.5, 33.5), (-17, 37), (-14.6, 42.6)])
def PERMISOS(M):
    per = lambda a, b, m, p: permite(a, b, m, p)
    for a, b in (('casa alta 1', 'paso 1'), ('casa alta 2', 'paso 1'), ('casa alta 2', 'paso 2'), ('casa alta 3', 'paso 2')): per(a, b, .45, 'la boca del paso entra en el marco de la casa')
    [per(f'radiador {i+1}', 'suelo', .50, 'el cimiento del muro va enterrado') for i in range(4)]
    per('grua', 'torre nueva', .30, 'la boquilla apoya en la ultima capa que imprime'); per('gran salon', 'suelo', .32, 'las bolsas de tierra apoyan en el suelo')
    for i in range(4): per(f'radiador {i+1}', 'ductos', .10, 'el ducto llega a la bomba')
    per('ductos', 'gran salon', .30, 'los ductos llegan al pie del salon')

def CIELO():
    """The sky of a dusty afternoon: light near the Sun, at the left; mauve away from it; long thin bands of dust."""
    t = sc.world.node_tree; L = t.links.new; N_ = t.nodes.new; bg = t.nodes['Background']; c0 = bg.inputs[0].links[0].from_socket; ge = next(n for n in t.nodes if n.type == 'TEX_COORD')
    def mezc(f, a, b): x = N_('ShaderNodeMix'); x.data_type = 'RGBA'; L(f, x.inputs[0]); L(a, x.inputs[6]); x.inputs[7].default_value = (*T['lin'](b), 1); return x.outputs[2]
    def rango(s, a, b, c, d): r = N_('ShaderNodeMapRange'); r.interpolation_type = 'SMOOTHSTEP'; L(s, r.inputs[0]); [setattr(r.inputs[i+1], 'default_value', v) for i, v in enumerate((a, b, c, d))]; return r.outputs[0]
    def punto(v): d = N_('ShaderNodeVectorMath'); d.operation = 'DOT_PRODUCT'; L(ge.outputs['Generated'], d.inputs[0]); d.inputs[1].default_value = V(v).normalized(); return d.outputs[1]
    c = mezc(rango(punto((1, .5, 1.1)), .45, 1., 0, .60), c0, '#9a7484'); c = mezc(rango(punto((-.86, .30, .30)), .45, 1., 0, .95), c, '#ffdca6')
    mp = N_('ShaderNodeMapping'); L(ge.outputs['Generated'], mp.inputs[0]); mp.inputs['Scale'].default_value = (1.1, 1.1, 6.); mp.inputs['Rotation'].default_value = (0, radians(9), 0); no = N_('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = 2.1; no.inputs['Detail'].default_value = 7; no.inputs['Roughness'].default_value = .55; no.inputs['Distortion'].default_value = .6; L(mp.outputs[0], no.inputs['Vector']); c = mezc(rango(no.outputs[0], .52, .80, 0, .34), c, '#f3cda6'); L(c, bg.inputs[0])
