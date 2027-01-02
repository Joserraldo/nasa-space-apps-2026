"""The first house, inside, built round the parachute that brought its load: one still, to choose the direction.
Same shell as outside (tela.ts): radius 1.72, straight 4.2, dome 1.45. Y goes from the door (0) to the dome, floor at Z 0, metres.
Message of the cloth: five gores a letter, white 0, orange 1, A = 1, one word a ring, as on Perseverance (jpl.nasa.gov, PIA24431).
blender -b -P nido.py -- <girl.glb> <sky.png> <sheets.png> <out.png> <width> <samples> [cam=x,y,z,tx,ty,tz,lens] [save]"""
import bpy, bmesh, sys
from math import sin, cos, pi, sqrt, acos, radians, atan2, hypot
from mathutils import Vector as V, Matrix, Quaternion, noise
from random import Random
arg = sys.argv[sys.argv.index('--')+1:]; NINA, CIELO, LAMI, OUT, W_, S_ = arg[:6]; q = Random(7)
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
def lin(h): return tuple((lambda c: c/12.92 if c <= .04045 else ((c+.055)/1.055)**2.4)(int(h[i:i+2], 16)/255) for i in (1, 3, 5))
def mat(n, a, b=None, rough=.85, esc=5., rel=.25, fino=0., luz=0., pasa=0., metal=0., suc=.75):
    """Stained colour, relief of its own and shade in the corners. `fino`: threads per metre. `pasa`: how much light goes through."""
    m = bpy.data.materials.new(n); m.use_nodes = True; t = m.node_tree; N, L = t.nodes.new, t.links.new; p = t.nodes['Principled BSDF']; A = lin(a); B = lin(b) if b else tuple(c*.78 for c in A)
    if luz: p.inputs['Base Color'].default_value = (*A, 1); p.inputs['Emission Color'].default_value = (*A, 1); p.inputs['Emission Strength'].default_value = luz; return m
    co = N('ShaderNodeNewGeometry'); z = N('ShaderNodeTexNoise'); z.inputs['Scale'].default_value = esc; z.inputs['Detail'].default_value = 7; L(co.outputs['Position'], z.inputs['Vector'])
    r = N('ShaderNodeValToRGB'); r.color_ramp.elements[0].position, r.color_ramp.elements[1].position = .36, .64; r.color_ramp.elements[0].color, r.color_ramp.elements[1].color = (*B, 1), (*A, 1); L(z.outputs[0], r.inputs[0])
    ao = N('ShaderNodeAmbientOcclusion'); ao.inputs['Distance'].default_value = .16; ao.samples = 6; mr = N('ShaderNodeMapRange'); mr.inputs[1].default_value = .15; mr.inputs[2].default_value = .9; mr.inputs[3].default_value = 1-suc; L(ao.outputs[1], mr.inputs[0])
    mx = N('ShaderNodeMix'); mx.data_type = 'RGBA'; L(mr.outputs[0], mx.inputs[0]); mx.inputs[6].default_value = (A[0]*.34, A[1]*.22, A[2]*.24, 1); L(r.outputs[0], mx.inputs[7]); L(mx.outputs[2], p.inputs['Base Color'])
    f = N('ShaderNodeTexNoise'); f.inputs['Scale'].default_value = fino or esc*11; f.inputs['Detail'].default_value = 3; L(co.outputs['Position'], f.inputs['Vector']); b_ = N('ShaderNodeBump'); b_.inputs['Strength'].default_value = rel; b_.inputs['Distance'].default_value = .006; L(f.outputs[0], b_.inputs['Height']); L(b_.outputs[0], p.inputs['Normal'])
    p.inputs['Roughness'].default_value = rough; p.inputs['Metallic'].default_value = metal
    if pasa: tr = N('ShaderNodeBsdfTranslucent'); L(mx.outputs[2], tr.inputs[0]); L(b_.outputs[0], tr.inputs[1]); ms = N('ShaderNodeMixShader'); ms.inputs[0].default_value = pasa; L(p.outputs[0], ms.inputs[1]); L(tr.outputs[0], ms.inputs[2]); L(ms.outputs[0], t.nodes['Material Output'].inputs[0])
    return m
def malla(n, v, f, m, liso=True, ms=None, idx=None):
    d = bpy.data.meshes.new(n); d.from_pydata([tuple(p) for p in v], [], f); [d.materials.append(x) for x in (ms or [m])]; o = bpy.data.objects.new(n, d); sc.collection.objects.link(o)
    for k, p in enumerate(d.polygons): p.use_smooth = liso; p.material_index = idx[k] if idx else 0
    return o
def red(n, f, nu, nv, m, ms=None, cual=None, grosor=0):
    o = malla(n, [f(i/nu, j/nv) for i in range(nu+1) for j in range(nv+1)], [(i*(nv+1)+j, i*(nv+1)+j+1, (i+1)*(nv+1)+j+1, (i+1)*(nv+1)+j) for i in range(nu) for j in range(nv)], m, True, ms, [cual((i+.5)/nu, (j+.5)/nv) for i in range(nu) for j in range(nv)] if cual else None)
    if grosor: s = o.modifiers.new('G', 'SOLIDIFY'); s.thickness = grosor; s.offset = 0
    return o
def bisel(o, w, s=3): b = o.modifiers.new('B', 'BEVEL'); b.width = w; b.segments = s; b.limit_method = 'ANGLE'; b.angle_limit = radians(32); return o
def caja(c, t, m, w=.01, rz=0):
    M = Matrix.Rotation(rz, 3, 'Z'); return bisel(malla('Caja', [V(c)+M@V((a*t[0]/2, b*t[1]/2, d*t[2]/2)) for a in (-1, 1) for b in (-1, 1) for d in (-1, 1)], [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], m), min(w, min(t)*.48))
def torno(pf, m, a, eje=(0, 0, 1), n=56):
    a = V(a); Q = V(eje).to_track_quat('Z', 'Y').to_matrix(); v = [a+Q@V((r*cos(2*pi*i/n), r*sin(2*pi*i/n), h)) for r, h in pf for i in range(n)]
    o = malla('Torno', v, [(j*n+i, j*n+(i+1) % n, (j+1)*n+(i+1) % n, (j+1)*n+i) for j in range(len(pf)-1) for i in range(n)], m); s = o.modifiers.new('E', 'EDGE_SPLIT'); s.split_angle = radians(40); return o
def tubo(p, r, m, n=10, cierra=False):
    p = [V(x) for x in p]; k = len(p); v, f, ref = [], [], None
    for i in range(k):
        d = ((p[(i+1) % k]-p[i-1]) if cierra else p[min(i+1, k-1)]-p[max(i-1, 0)]).normalized(); ref = (ref-ref.dot(d)*d).normalized() if ref else d.orthogonal().normalized(); w = d.cross(ref); v += [p[i]+r*(cos(2*pi*j/n)*ref+sin(2*pi*j/n)*w) for j in range(n)]
    for i in range(k if cierra else k-1): f += [(i*n+j, i*n+(j+1) % n, ((i+1) % k)*n+(j+1) % n, ((i+1) % k)*n+j) for j in range(n)]
    if not cierra: f += [tuple(reversed(range(n))), tuple(range((k-1)*n, k*n))]
    return malla('Tubo', v, f, m)
def bola(c, r, m, s=(1, 1, 1), sub=3):
    b = bmesh.new(); bmesh.ops.create_icosphere(b, subdivisions=sub, radius=r); d = bpy.data.meshes.new('Bola'); b.to_mesh(d); b.free(); d.materials.append(m); [setattr(p, 'use_smooth', True) for p in d.polygons]; o = bpy.data.objects.new('Bola', d); sc.collection.objects.link(o); o.location = c; o.scale = s; return o
def cojin(c, t, m, gira=(0, 0, 0), arruga=.012, n=26):
    """A stuffed cushion: fat in the middle, thin at the seam, pinched at the corners, with a piping."""
    from mathutils import Euler; M = Matrix.Translation(V(c)) @ Euler([radians(g) for g in gira]).to_matrix().to_4x4(); a, b, h = t[0]/2, t[1]/2, t[2]/2; se = q.random()*50
    def pt(u, w, s): x, y = u*2-1, w*2-1; k = max(0, (1-x**4)*(1-y**4))**.42; en = 1-.07*(1-abs(y)**2)*abs(x)**6; e2 = 1-.07*(1-abs(x)**2)*abs(y)**6; return M @ V((x*a*en, y*b*e2, s*h*k+arruga*k*noise.noise(V((x*2.2+se, y*2.2, s*3)))*2))
    for s in (-1, 1): red('Cojin', lambda u, w: pt(u, w, s), n, n, m)
    bo = [(i/n, 0) for i in range(n)]+[(1, i/n) for i in range(n)]+[(1-i/n, 1) for i in range(n)]+[(0, 1-i/n) for i in range(n)]; tubo([pt(u, w, 1) for u, w in bo], .006, m, 6, True)
def curva(p, n=8):
    p = [V(x) for x in p]; z = [p[0]*2-p[1]]+p+[p[-1]*2-p[-2]]; return [.5*((2*z[i])+(z[i+1]-z[i-1])*t+(2*z[i-1]-5*z[i]+4*z[i+1]-z[i+2])*t*t+(3*z[i]-z[i-1]-3*z[i+1]+z[i+2])*t**3) for i in range(1, len(z)-2) for t in [j/n for j in range(n)]]+[p[-1]]
def redondo(cy, cz, a, b, r, n=9): return [(cy+sx*(a/2-r)+r*cos(g0+pi/2*k/n), cz+sz*(b/2-r)+r*sin(g0+pi/2*k/n)) for sx, sz, g0 in ((1, 1, 0), (-1, 1, pi/2), (-1, -1, pi), (1, -1, 3*pi/2)) for k in range(n+1)]
def plancha(fuera, huecos, x, grueso, m, bi=.018):
    """A board that stands along Y, with holes cut in it."""
    c = bpy.data.curves.new('Plancha', 'CURVE'); c.dimensions = '2D'; c.fill_mode = 'BOTH'; c.extrude = grueso/2-bi; c.bevel_depth = bi; c.bevel_resolution = 3; c.materials.append(m)
    for ps in [fuera]+huecos:
        s = c.splines.new('POLY'); s.points.add(len(ps)-1); s.use_cyclic_u = True
        for p, (y, z) in zip(s.points, ps): p.co = (y, z, 0, 1)
    o = bpy.data.objects.new('Plancha', c); sc.collection.objects.link(o); o.matrix_world = Matrix(((0, 0, 1, x), (1, 0, 0, 0), (0, 1, 0, 0), (0, 0, 0, 1))); return o
def luz(tipo, c, hacia, w, col, tam=.3, tam2=None):
    l = bpy.data.lights.new('L', tipo); l.energy = w; l.color = col; o = bpy.data.objects.new('L', l); sc.collection.objects.link(o); o.location = c; o.rotation_euler = (V(hacia)-V(c)).to_track_quat('-Z', 'Y').to_euler()
    if tipo == 'AREA':
        l.size = tam
        if tam2: l.shape = 'RECTANGLE'; l.size_y = tam2
    else:
        l.shadow_soft_size = tam
        if tipo == 'SPOT': l.spot_size = 2.5; l.spot_blend = .9
    return o
# ---- cloth, cork, board
forro = mat('Forro', '#d9c7ad', '#c9b395', esc=3, fino=420, rel=.35); panel = mat('Panel', '#e3d2b8', '#cfb997', rough=.88, esc=4.5, fino=330, rel=.55); corcho = mat('Corcho', '#a98460', '#8d6a49', rough=.82, esc=26, fino=150, rel=.55)
junta = mat('Junta', '#5b4334'); blanco = mat('Aro', '#ece6dc', '#d9d1c4', rough=.42, esc=6, rel=.08); acero = mat('Acero', '#a9a6a4', '#8b8886', rough=.35, metal=.8, esc=9, rel=.06); cuerda = mat('Cuerda', '#e9dcc3', '#cbb894', fino=700, rel=.5)
nar = mat('Paracaidas naranja', '#f0672b', '#de5520', esc=2.2, fino=900, rel=.12, pasa=.62, suc=.35); bla = mat('Paracaidas blanco', '#fbf1df', '#efe0c6', esc=2.2, fino=900, rel=.12, pasa=.62, suc=.35)
azul = mat('Azul noche', '#2d3f66', '#24345a', fino=520, rel=.5); oxido = mat('Oxido', '#b8492c', '#9e3b23', fino=520, rel=.5); crema = mat('Crema', '#efe0c4', '#dccaa8', fino=520, rel=.5); mosta = mat('Mostaza', '#dca03c', '#c58a2c', fino=520, rel=.5); verde = mat('Salvia', '#7d9a78', '#69866a', fino=520, rel=.5); lila = mat('Lila', '#8a7cae', '#756798', fino=520, rel=.5)
hoja = [mat(f'Hoja {i}', a, b, rough=.5, esc=20, rel=.15, pasa=.3, suc=.4) for i, (a, b) in enumerate((('#5c9a48', '#477f38'), ('#86b85a', '#6da047'), ('#3f7a44', '#336638')))]; tierra = mat('Sustrato', '#5b4031'); carton = mat('Carton', '#c0925c', '#a97d4a', fino=300, rel=.2); papel = mat('Papel', '#f6eedd', '#ebe0ca', rel=.05)
calida = mat('Lampara', '#ffd9a0', luz=9); tenue = mat('Cultivo', '#ffe3c8', luz=2.2); negro = mat('Goma', '#2b2730')
R, EJE, L_, H_ = 1.66, .83, 4.2, 1.45
def radio(y):
    if y <= L_: return R
    s = min(1, (y-L_)/H_)**(1/.92); return R*max(0, cos(asin_(s)))**.8
def asin_(x): from math import asin; return asin(max(-1, min(1, x)))
piso_x = sqrt(R*R-EJE*EJE)
lm = mat('Laminas', '#ffffff', rel=.05); t_ = lm.node_tree; im_ = t_.nodes.new('ShaderNodeTexImage'); im_.image = bpy.data.images.load(LAMI); [t_.links.new(im_.outputs[0], x.inputs[7]) for x in t_.nodes if x.type == 'MIX']
def lamina(c, nor, lado, i, rol=0.):
    n = V(nor).normalized(); x = V((0, 0, 1)).cross(n).normalized(); y = n.cross(x); M = Matrix.Rotation(rol, 3, n); x, y = M@x, M@y; N_ = 8; P_ = lambda u, w: V(c)+x*lado*(u-.5)+y*lado*(w-.5)+n*(.004+.016*(2*u-1)**4*(1-w)); o = malla('Lamina', [P_(a/N_, b/N_) for a in range(N_+1) for b in range(N_+1)], [(a*(N_+1)+b, (a+1)*(N_+1)+b, (a+1)*(N_+1)+b+1, a*(N_+1)+b+1) for a in range(N_) for b in range(N_)], lm); uv = o.data.uv_layers.new()
    for p in o.data.polygons:
        for li, vi in zip(p.loop_indices, p.vertices): a, b = divmod(vi, N_+1); uv.data[li].uv = ((i % 4+.02+.96*a/N_)/4, 1-(i//4+1-.02-.96*b/N_)/4)
    caja(P_(.5, .97), (.05, .012, .022), mosta, .003, atan2(n.y, n.x)+pi/2)
# ---- the shell: quilted cloth, full of air between its straps
YV = 5.33; RV = radio(YV)
def casco(u, w): y = -.4+w*(YV+.4); a = -.62+u*(pi+1.24); r = radio(y); k = abs(sin(pi*y/.62))**.6*abs(sin((a+.62)/(pi+1.24)*pi*13))**.6; r += .035*k*min(1, r/R); return V((r*cos(a), y, EJE+r*sin(a)))
red('Casco', casco, 260, 230, forro)
for k in range(20): a = 2*pi*k/20+.157; tubo([(lambda rr, y: V((rr*cos(a), y, EJE+rr*sin(a))))(radio(y)-.006, y) for y in [4.35+j*(YV-.02-4.35)/30 for j in range(31)]], .010, cuerda, 6)
for rr_ in (4.95, 5.22): tubo([V(((radio(rr_)-.006)*cos(2*pi*k/90), rr_, EJE+(radio(rr_)-.006)*sin(2*pi*k/90))) for k in range(90)], .007, cuerda, 6, True)
for z_ in (.62, .86): tubo([(sqrt(1.655**2-(z_-EJE)**2), y_*.1+.02, z_) for y_ in range(0, 41)], .008, cuerda, 6)
for y_ in (.62, 1.24, 1.86, 2.48, 3.10, 3.72): tubo([(1.655*cos(a_*.02-.42), y_, EJE+1.655*sin(a_*.02-.42)) for a_ in range(0, 36)], .008, cuerda, 6)
# ---- floor of cork boards
for i in range(7):
    for j in range(-2, 3):
        x0, x1 = max(-piso_x-.02, j*.62-.31), min(piso_x+.02, j*.62+.31)
        if x1-x0 > .05: caja(((x0+x1)/2, i*.8-.05, -.02), (x1-x0-.008, .792, .04), corcho, .006)
caja((0, 2.3, -.05), (2.9, 6, .03), junta, 0)
# ---- the round window, in the hole every parachute has at its centre
yv = YV-.02; ring = lambda r0, r1, y0, y1, m: torno([(r0, 0), (r1, 0), (r1, y1-y0), (r0, y1-y0), (r0, 0)], m, (0, y0, EJE), (0, 1, 0), 96)
RO = .56; ring(RO, RV+.10, yv-.05, yv+.05, blanco); bisel(ring(RO-.03, RO+.055, yv-.09, yv-.03, acero), .01); ring(RO-.012, RO+.02, yv-.10, yv+.06, negro)
for k in range(24): g = 2*pi*k/24; torno([(.013, 0), (.013, .010), (.008, .014), (0, .014)], acero, (cos(g)*(RO+.085), yv-.05, EJE+sin(g)*(RO+.085)), (0, -1, 0), 10)
vid = bpy.data.materials.new('Vidrio'); vid.use_nodes = True; t = vid.node_tree; tr = t.nodes.new('ShaderNodeBsdfTransparent'); gl = t.nodes.new('ShaderNodeBsdfGlossy'); gl.inputs['Roughness'].default_value = .03; ms = t.nodes.new('ShaderNodeMixShader'); ms.inputs[0].default_value = .05; t.links.new(tr.outputs[0], ms.inputs[1]); t.links.new(gl.outputs[0], ms.inputs[2]); t.links.new(ms.outputs[0], t.nodes['Material Output'].inputs[0])
torno([(0, 0), (RO, 0)], vid, (0, yv+.04, EJE), (0, 1, 0), 64)
cm = bpy.data.materials.new('Cielo'); cm.use_nodes = True; t = cm.node_tree; im = t.nodes.new('ShaderNodeTexImage'); im.image = bpy.data.images.load(CIELO); e = t.nodes.new('ShaderNodeEmission'); e.inputs[1].default_value = 1.5; t.links.new(im.outputs[0], e.inputs[0]); t.links.new(e.outputs[0], t.nodes['Material Output'].inputs[0])
o = malla('Cielo', [(-3.2, 9.4, -1.0), (3.2, 9.4, -1.0), (3.2, 9.4, 2.6), (-3.2, 9.4, 2.6)], [(0, 1, 2, 3)], cm, False); uv = o.data.uv_layers.new(); [setattr(uv.data[i], 'uv', c) for i, c in enumerate(((0, 0), (1, 0), (1, 1), (0, 1)))]
# ---- the parachute: 25 gores, three rings, one word in each
PAL = ('HOLA', 'DESDE', 'MARTE'); BIT = [[int(b) for c in p.ljust(5) for b in format(max(0, ord(c)-64), '05b')] for p in PAL]; XF_ = -.60; NG = 25; A0, A1 = radians(21), radians(171); RY = (5.26, 3.86, 2.16, -.38)
def vela(u, w):
    """Hung from the net of the shell by its cords: it sinks between them."""
    a = A1+(A0-A1)*u; y = RY[0]+(RY[3]-RY[0])*w; k = abs(sin(pi*u*NG)); an = next(i for i in range(3) if y >= RY[i+1]-1e-6); s = (RY[an]-y)/(RY[an]-RY[an+1]); r = radio(y)-.105-.017*k**1.3*min(1, .25+radio(y)/R)-.016*abs(sin(pi*s))*min(1, .3+radio(y)/R)
    r += .016*noise.noise(V((a*5, y*2.2, 0)))+.0035*noise.noise(V((a*26, y*3, 4))); fr = 0; return V((r*cos(a), y+fr, EJE+r*sin(a)))
pc = red('Paracaidas', vela, NG*10, 180, nar, [bla, nar], lambda u, w: BIT[next(i for i in range(3) if RY[0]+(RY[3]-RY[0])*w >= RY[i+1])][min(NG-1, int(u*NG))])
tapa = lambda p: p.x < XF_+.01 and p.y < 4.06
bm = bmesh.new(); bm.from_mesh(pc.data); bmesh.ops.delete(bm, geom=[f for f in bm.faces if tapa(f.calc_center_median())], context='FACES'); bm.to_mesh(pc.data); bm.free()
def cordon(ps, r):
    ps = [p for p in ps if not tapa(p)]
    if len(ps) > 3: tubo(ps, r, cuerda, 6)
for g in range(NG+1): cordon([vela(g/NG, w/90)-(vela(g/NG, w/90)-V((0, vela(g/NG, w/90).y, EJE))).normalized()*.004 for w in range(91)], .0030)
for y in RY[1:]: w = (RY[0]-y)/(RY[0]-RY[3]); cordon([vela(i/(NG*8), w)-(vela(i/(NG*8), w)-V((0, y, EJE))).normalized()*.004 for i in range(NG*8+1)], .0045)
for y, a in [(y, a) for y in (4.7, 3.4, 2.0, .6) for a in (34, 62, 90, 118, 152)]: g = radians(a); r = radio(y)-.012; luz('AREA', (r*cos(g), y, EJE+r*sin(g)), (0, y, EJE), (3.2 if y < 4.5 else 1.5)*(.35 if a in (34, 152) else 1), (1, .72, .43), .60, 1.35)
# ---- four beds, four caves: rounded holes in one thick soft wall, each with its own light
XF = -.60; Y_B, Y_E = .12, 4.02; cu = [(1.10, .66, 1.70, .72, -1.36), (3.04, .66, 1.70, .72, -1.36), (1.10, 1.46, 1.70, .58, -1.20), (3.04, 1.46, 1.70, .58, -1.20)]; ro = lambda c, e=0: redondo(c[0], c[1], c[2]+e, c[3]+e, .25+e/2)
techo = EJE+sqrt(1.50**2-XF**2)-.10; plancha(redondo((Y_B+Y_E)/2, techo/2+.01, Y_E-Y_B, techo-.02, .14), [ro(c) for c in cu], XF, .09, panel, .03)
turq = mat('Turquesa', '#3f9a9c', '#2f8286', fino=520, rel=.5); col = [(turq, crema, mosta), (oxido, crema, azul), (azul, mosta, oxido), (mosta, crema, verde)]     # Nia, Vera, Teo and Tess, each with the colour they have in the game
for i, c in enumerate(cu):
    ps = ro(c); n = len(ps); X = [XF, XF-.03, c[4]]
    malla('Cueva', [(x, y, z) for x in X for y, z in ps], [(k*n+j, k*n+(j+1) % n, (k+1)*n+(j+1) % n, (k+1)*n+j) for k in range(2) for j in range(n)]+[tuple(range(2*n, 3*n))], forro); tubo([(XF+.047, y, z) for y, z in ro(c, .03)], .013, col[i][0], 10, True)
    b0 = c[1]-c[3]/2; w = XF-.05-c[4]; xm = (XF-.05+c[4])/2; cojin((xm, c[0], b0+.05), (w, c[2]-.06, .15), crema, arruga=.004)
    ten = col[i]; zz = b0+.125; L2 = c[2]*.66
    red('Manta', lambda u, v_: (lambda x, y: V((x, y, zz+.045*sin(pi*min(1, v_*1.02))**.4*(1-.35*u)+.022*noise.noise(V((x*6, y*4.5, i*3)))+.010*noise.noise(V((x*17, y*13, i)))-(max(0, u-.80)/.20)**1.5*.125)))(c[4]+.03+(w+.035)*u, c[0]-c[2]/2+.07+L2*v_), 60, 90, ten[0], [ten[0], ten[1]], lambda u, v_: 1 if .80 < v_ < .90 else 0, .018)
    cojin((xm, c[0]+c[2]/2-.27, b0+.185), (w*.86, .36, .15), ten[1], (0, -8, 4))
    yl = c[0]+c[2]/2-.10; zl = c[1]+c[3]/2-.10; tubo(curva([(c[4]+.01, yl-.16, zl+.03), (c[4]+.08, yl-.16, zl+.06), (c[4]+.13, yl-.16, zl+.02)]), .006, acero, 8); torno([(.012, .045), (.022, .035), (.052, -.030), (.048, -.030), (.018, .028)], ten[0], (c[4]+.135, yl-.16, zl-.02), n=28); bola((c[4]+.135, yl-.16, zl-.028), .022, calida, sub=2); luz('SPOT', (c[4]+.135, yl-.16, zl-.055), (c[4]+.20, yl-.22, 0), 5.0, (1, .66, .34), .05)
    lamina((c[4]+.008, c[0]+.20, c[1]+.13), (1, 0, 0), .20, (4, 1, 5, 6)[i], .05); lamina((c[4]+.008, c[0]-.06, c[1]+.10), (1, 0, 0), .17, (0, 7, 2, 3)[i], -.07)
for yy in (Y_B+.09, 2.07-.125, 2.07+.125, Y_E-.09): tubo([(XF+.047, yy, .30+k*(techo-.42)/30) for k in range(31)], .0035, cuerda, 6)
tubo([(XF+.047, Y_B+.09+k*(Y_E-Y_B-.18)/60, 1.095) for k in range(61)], .0035, cuerda, 6)
def repisa(c, i):
    y = c[0]+c[2]/2-.075; z = c[1]+.115; xm = (XF-.05+c[4])/2-.05; caja((xm, y, z), (.40, .11, .014), corcho, .004); caja((xm, y-.052, z+.018), (.40, .008, .024), acero, .002); k = z+.007
    if i == 0: tubo(curva([(xm-.14, y, k+.012), (xm-.10, y+.02, k+.05), (xm-.03, y, k+.075), (xm+.02, y-.02, k+.03), (xm-.05, y-.03, k+.012), (xm-.11, y-.02, k+.012)]), .0055, negro, 8); torno([(.022, 0), (.022, .010), (.012, .016), (0, .016)], acero, (xm-.115, y-.022, k), n=24); [(torno([(.018, 0), (.018, .050), (.010, .058), (.010, .072), (0, .072)], m, (xm+.08+.045*j, y, k), n=20)) for j, m in enumerate((oxido, blanco, mosta))]   # Nia, the doctor
    if i == 1: [caja((xm-.13+.030*j, y, k+h/2), (.024, .085, h), m, .003) for j, (m, h) in enumerate(((oxido, .10), (azul, .12), (mosta, .095), (crema, .115), (verde, .10)))]; o_ = caja((0, 0, 0), (.024, .085, .11), lila, .003); o_.matrix_world = Matrix.Translation((xm+.052, y, k+.055)) @ Matrix.Rotation(.38, 4, 'Y'); tubo([(xm+.13+.022*cos(a*pi/10), y-.02, k+.024+.022*sin(a*pi/10)) for a in range(20)], .003, negro, 6, True); tubo([(xm+.18+.022*cos(a*pi/10), y-.02, k+.024+.022*sin(a*pi/10)) for a in range(20)], .003, negro, 6, True)   # Vera, who reads
    if i == 2: tubo([(xm-.06+.055*cos(a*pi/12), y, k+.045+.055*sin(a*pi/12)) for a in range(13)], .006, negro, 8); [torno([(.026, 0), (.026, .016), (.018, .022), (0, .022)], oxido, (xm-.06+s_*.055, y, k+.030), (-s_, 0, 0), 24) for s_ in (-1, 1)]; caja((xm+.10, y, k+.035), (.12, .05, .07), mosta, .008); [torno([(.018, 0), (.018, .004), (0, .004)], negro, (xm+.075+.05*j, y-.026, k+.032), (0, -1, 0), 24) for j in (0, 1)]; tubo([(xm+.15, y, k+.07), (xm+.19, y, k+.15)], .002, acero, 6)   # Teo and his radio
    if i == 3: tubo([(xm-.15, y, k+.010), (xm-.02, y-.01, k+.010)], .008, acero, 10); tubo([(xm-.16+.018*cos(a), y+.018*sin(a), k+.010) for a in [radians(40+28*j) for j in range(11)]], .006, acero, 8); torno([(.012, 0), (.012, .016), (.034, .016), (.034, 0), (.012, 0)], acero, (xm+.05, y-.03, k+.036), (0, 1, 0), 24); [caja((xm+.05+.037*cos(a), y-.022, k+.036+.037*sin(a)), (.010, .016, .010), acero, .001) for a in [j*pi/5 for j in range(10)]]; torno([(.020, 0), (.020, .055), (.014, .060), (0, .060)], turq, (xm+.14, y, k), n=24)   # Tess, the engineer
for i, c in enumerate(cu): repisa(c, i)
# how tall they are, marked on the wall by the steps; the star is hers, 1.12
for k in range(13): z = .40+.10*k; caja((XF+.0475, 2.07-.088+(.020 if k % 5 else .0)/2, z), (.004, .040 if k % 5 else .060, .005), azul, .001)
for z, m in ((.98, mosta), (1.05, mosta), (1.44, turq), (1.50, oxido)): tubo([(XF+.049, 2.07+.03+.007*j, z+.004*sin(j*2.1)) for j in range(9)], .0032, m, 6)
e_ = [(.030*(1 if k % 2 == 0 else .45)*sin(pi*k/5), .030*(1 if k % 2 == 0 else .45)*cos(pi*k/5)) for k in range(10)]; bisel(malla('Marca', [(XF+.046, 2.07+.062+a, 1.12+b) for a, b in e_]+[(XF+.054, 2.07+.062+a, 1.12+b) for a, b in e_], [tuple(range(10))[::-1], tuple(range(10, 20))]+[(k, (k+1) % 10, 10+(k+1) % 10, 10+k) for k in range(10)], oxido, False), .001)
# drawers under them, with a strap to pull
for i in range(6): y = Y_B+.36+i*.636; caja((XF+.050, y, .135), (.018, .585, .19), corcho, .008); tubo([(XF+.062, y-.07+.14*k/12, .165-.022*sin(pi*k/12)) for k in range(13)], .008, oxido, 8)
# steps between the caves
for z in (.42, .72, 1.02, 1.32): tubo([(XF+.03, 2.07-.075, z), (XF+.11, 2.07-.070, z), (XF+.12, 2.07-.05, z), (XF+.12, 2.07+.05, z), (XF+.11, 2.07+.070, z), (XF+.03, 2.07+.075, z)], .014, mosta, 10)
# ---- right side. Nothing here that has no use: a wall of water, two seats face to face, a table that folds, her helmet, the air and the light
agua = mat('Bolsa de agua', '#7fb3c4', '#5f9ab0', rough=.22, esc=5, fino=30, rel=.10, pasa=.35, suc=.6)
def pared(z): return sqrt(max(.01, 1.645**2-(z-EJE)**2))
def bolsa(y0, y1, z0, z1):                                                 # flat bags, full, sewn to the wall: water stops the radiation
    def pt(u, w):
        x_, z_ = u*2-1, w*2-1; k = max(0, (1-x_**6)*(1-z_**6))**.45; y, z = y0+(y1-y0)*u, z0+(z1-z0)*w; g = atan2(z-EJE, pared(z)); h = .004+.062*k*(1-.16*z_)+.006*noise.noise(V((y*8, z*8, 3)))*k; return V((pared(z)-h*cos(g), y, z-h*sin(g)))
    red('Bolsa', pt, 26, 22, agua)
for i in range(6):
    for z0, z1 in ((.44, .80), (.83, 1.20)):
        if i == 4 and z0 > .8: continue                                        # here goes the air
        y0 = .34+i*.605; bolsa(y0, y0+.575, z0, z1); tubo([(pared(z1-.02)-.012, y0+.29+.035*cos(k*pi/6), z1-.035+.018*sin(k*pi/6)) for k in range(12)], .004, cuerda, 6, True)
tubo([(pared(1.225)-.03, y, 1.225) for y in (.30, 1.2, 2.4, 3.98)], .012, acero); [torno([(.020, 0), (.020, .02), (.012, .024), (.012, .05)], acero, (pared(1.225)+.005, y, 1.225), (-1, 0, 0), 20) for y in (.34, 1.55, 2.76, 3.95)]
for y0, y1, m in ((1.30, 1.96, azul), (2.94, 3.60, azul)):                    # two seats, a drawer in each
    ym = (y0+y1)/2; caja((1.17, ym, .165), (.60, y1-y0, .29), panel, .03); caja((.863, ym, .165), (.018, y1-y0-.10, .19), corcho, .008); tubo([(.850, ym-.07+.14*k/12, .195-.022*sin(pi*k/12)) for k in range(13)], .008, oxido, 8); cojin((1.17, ym, .355), (.60, y1-y0+.02, .12), m, arruga=.005)
caja((1.13, 2.45, .600), (.66, .80, .028), panel, .012); caja((1.13, 2.45, .5815), (.60, .74, .012), corcho, .004); tubo([(1.02, 2.45, .58), (1.02, 2.45, .02)], .017, acero, 14); torno([(.075, 0), (.075, .010), (.030, .018), (0, .018)], acero, (1.02, 2.45, .0), n=32)     # table at her height, 61 cm, on one leg
caja((.803, 2.45, .600), (.012, .74, .020), oxido, .005)
def hoja_en(x, y, lado, i, g):
    c_, s_ = cos(g), sin(g); q_ = [(-1, -1), (1, -1), (1, 1), (-1, 1)]; o = malla('Lamina', [(x+lado/2*(a*c_-b*s_), y+lado/2*(a*s_+b*c_), .6155) for a, b in q_], [(0, 1, 2, 3)], lm, False); uv = o.data.uv_layers.new(); [setattr(uv.data[k], 'uv', ((i % 4+.02+.96*(a+1)/2)/4, 1-(i//4+1-.02-.96*(b+1)/2)/4)) for k, (a, b) in enumerate(q_)]
hoja_en(1.02, 2.36, .235, 3, -1.35)                                        # the drawing of today is still on the table
for k, m in enumerate((oxido, azul, mosta, verde)): a = -1.9+.5*k; x, y = .93+.05*k, 2.60+.03*(k % 2); d_ = V((cos(a), sin(a), 0)); torno([(0, 0), (.0025, .006), (.007, .016), (.007, .066), (0, .066)], m, V((x, y, .622)), d_, 14)
torno([(.030, 0), (.040, .004), (.043, .058), (.043, .066), (.038, .070), (0, .070)], oxido, (1.27, 2.64, .614), n=36); torno([(.012, .070), (.012, .080), (0, .082)], crema, (1.27, 2.64, .614), n=20); tubo([(1.27-.041, 2.64, .614+.054), (1.27-.066, 2.64, .614+.046), (1.27-.066, 2.64, .614+.026), (1.27-.041, 2.64, .614+.016)], .0065, oxido, 8)     # a mug with its lid
tubo(curva([(1.60, 2.45, 1.10), (1.52, 2.45, 1.20), (1.36, 2.45, 1.18), (1.27, 2.45, 1.08)]), .009, acero, 10); torno([(.014, .055), (.026, .045), (.066, -.035), (.061, -.035), (.022, .036)], oxido, (1.26, 2.45, 1.05), n=32); bola((1.26, 2.45, 1.035), .026, calida, sub=2); luz('SPOT', (1.26, 2.45, 1.00), (1.12, 2.45, .6), 8, (1, .74, .44), .05)
# her helmet, on its peg by the bed, always at hand
def casco_(c, g):
    M = Matrix.Translation(V(c)) @ Matrix.Rotation(g, 4, 'Z') @ Matrix.Rotation(.10, 4, 'Y'); P = lambda *a: M @ V(a); R3 = M.to_3x3()
    vi = bpy.data.materials.new('Burbuja'); vi.use_nodes = True; t = vi.node_tree; tr = t.nodes.new('ShaderNodeBsdfTransparent'); tr.inputs[0].default_value = (.90, .96, .98, 1); gl = t.nodes.new('ShaderNodeBsdfGlossy'); gl.inputs['Roughness'].default_value = .06; fz = t.nodes.new('ShaderNodeLayerWeight'); fz.inputs[0].default_value = .32; ms = t.nodes.new('ShaderNodeMixShader'); t.links.new(fz.outputs['Facing'], ms.inputs[0]); t.links.new(tr.outputs[0], ms.inputs[1]); t.links.new(gl.outputs[0], ms.inputs[2]); t.links.new(ms.outputs[0], t.nodes['Material Output'].inputs[0])
    torno([(.145*sin(a), .118-.145*cos(a)) for a in [radians(38+k*142/30) for k in range(31)]], vi, P(0, 0, 0), R3@V((0, 0, 1)), 56); torno([(.082, -.022), (.106, -.022), (.110, -.008), (.106, .008), (.088, .010), (.082, 0), (.082, -.022)], celm, P(0, 0, 0), R3@V((0, 0, 1)), 56); torno([(.090, .008), (.104, .008), (.100, .020), (.092, .020)], blanco, P(0, 0, 0), R3@V((0, 0, 1)), 56)
    for sy in (-1, 1): o = caja((0, 0, 0), (.050, .024, .080), blanco, .008); o.matrix_world = M @ Matrix.Translation((0, sy*.148, .118)); [bola(P(0, sy*.161, .118+.022*(1-k)), .0075, (oxido, mosta, tealm)[k], sub=2) for k in range(3)]
    tubo(curva([P(0, -.150, .150), P(0, -.178, .19), P(-.01, -.190, .245), P(-.01, -.182, .300)]), .0045, acero, 8); bola(P(-.01, -.182, .308), .015, oxido, sub=3)
celm = mat('Aro casco', '#8fc3cf', '#76aebd', rough=.4, rel=.05, suc=.35); tealm = mat('Verde boton', '#2f8f91')
caja((1.36, 3.80, .600), (.34, .30, .022), corcho, .008); tubo([(1.50, 3.80, .59), (1.58, 3.80, .47)], .010, acero); torno([(.070, 0), (.070, .02), (.062, .026), (0, .026)], negro, (1.33, 3.80, .611), n=36); casco_((1.33, 3.80, .658), 2.6)
# the air comes in here: the ribbon tells that it moves. Under it, the light of the house: day, dusk, night
ya, za = 3.05, 1.01; na = V((-1, 0, .0)); xa = pared(za)-.085; torno([(.105, 0), (.105, .030), (.094, .038), (.086, .038), (.086, .012), (0, .012)], blanco, (xa+.03, ya, za), na, 48); [caja((xa-.002, ya, za-.066+.022*k), (.010, 2*sqrt(max(0, .084**2-(-.066+.022*k)**2)), .006), acero, .002) for k in range(7)]
for s_ in (-1, 0, 1): red('Cinta', lambda u, w, s_=s_: V((xa-.012-.17*u+.02*u*u, ya+s_*.035+(w-.5)*.014+.012*sin(u*7+s_*2)*u, za+.02-.10*u*u+.018*sin(u*9+s_)*u)), 24, 2, (oxido, mosta, oxido)[s_+1], grosor=.0012)
# her stones, with the page where she writes them down; socks of different colours, drying
for k, (m, r_) in enumerate(((oxido, .030), (acero, .026), (junta, .034), (mosta, .022), (verde, .025))):
    o = bola((1.415+.012*(k % 2), 2.14+.075*k, .614+r_*.62), r_, m, (1, 1.15, .72), 3); [setattr(v, 'co', v.co*(1+.28*noise.cell(v.co*38+V((k, 0, 0)))-.14)) for v in o.data.vertices]
hoja_en(1.22, 2.24, .19, 11, -1.75)
def media(y, m, m2, la):
    x0 = pared(1.225)-.034; p_ = curva([(x0, y, 1.232), (x0-.004, y, 1.18), (x0-.010, y+.002, 1.232-la), (x0-.016, y+.022, 1.232-la-.034), (x0-.018, y+.070, 1.232-la-.048)]); o = tubo(p_, .024, m, 14); [setattr(v.co, 'x', x0-.008+(v.co.x-x0+.008)*.42) for v in o.data.vertices]; bola((x0-.012, y+.074, 1.232-la-.048), .024, m2, (.42, 1, 1)); caja((x0-.002, y, 1.236), (.016, .012, .034), corcho, .002)
media(1.72, mosta, oxido, .10); media(1.86, turq, crema, .105)
# worlds over her bed: Mars near, the Earth far and small
def cuelga(x, y, z, r_, m, techo_=2.02): tubo([(x, y, z+r_), (x, y, techo_)], .0016, cuerda, 5); return bola((x, y, z), r_, m)
marte_ = mat('Marte', '#c9603a', '#8f3b24', esc=14, rel=.4); tierra_ = mat('Tierra', '#3f7fb8', '#6f9a55', esc=22, rel=.2); cuelga(-.34, 4.42, 1.60, .070, marte_); cuelga(.10, 4.60, 1.72, .036, tierra_); cuelga(.20, 4.60, 1.77, .012, blanco)
for x, y, z, r_ in ((-.10, 4.50, 1.84, .036), (.40, 4.52, 1.66, .042), (-.58, 4.56, 1.78, .030)): e_ = [(r_*(1 if k % 2 == 0 else .45)*sin(pi*k/5), r_*(1 if k % 2 == 0 else .45)*cos(pi*k/5)) for k in range(10)]; tubo([(x, y, z+r_), (x, y, 2.05)], .0016, cuerda, 5); malla('Estrella', [(x+a, y-.004, z+b) for a, b in e_]+[(x+a, y+.004, z+b) for a, b in e_], [tuple(range(10)), tuple(range(10, 20))[::-1]]+[(k, 10+k, 10+(k+1) % 10, (k+1) % 10) for k in range(10)], mosta, False)
# ---- a round rug, plaited with the lines of the parachute
for k in range(17): r = .66-k*.0395; m = (oxido, crema, crema, azul, mosta, crema)[k % 6]; tubo([(.17+(r+.004*sin(g*pi/90*46))*cos(g*pi/90), 2.62+(r+.004*sin(g*pi/90*46))*sin(g*pi/90), .014+.004*sin(g*pi/90*46+k)) for g in range(180)], .021, m, 8, True)
# ---- the nest: her bed under the window, in the hollow of the dome
YN = 3.98; ZN = .26
def borde(y): return sqrt(max(.02, (radio(y)-.02)**2-(EJE-ZN)**2))
ys = [YN+.10+k*(5.36-YN-.10)/20 for k in range(21)]; con = [(-.50, YN+.02)]+[(borde(y), y) for y in ys]+[(-borde(y), y) for y in ys[::-1] if y > 4.05]
pl = [(-.52, YN+.06), (.98, YN+.06)]+[(borde(y), y) for y in ys[1:]]+[(-borde(y), y) for y in ys[::-1] if y > 4.12]; n = len(pl); bisel(malla('Tarima', [(x, y, 0) for x, y in pl]+[(x, y, ZN) for x, y in pl], [tuple(range(n))[::-1], tuple(range(n, 2*n))]+[(i, (i+1) % n, n+(i+1) % n, n+i) for i in range(n)], panel, False), .02)
[caja((.23+s*.40, YN+.045, .135), (.60, .018, .18), corcho, .008) for s in (-1, 1)]
[torno([(.045, 0), (.045, .012), (.030, .012), (.030, 0)], negro, (.23+s*.40, YN+.036, .135), (0, -1, 0), 24) for s in (-1, 1)]
CO = [azul, crema, oxido, mosta]
def edred(u, w):
    y = YN+.10+w*(5.24-YN-.10); b = min(1.20, borde(y)+.02); x = -b+2*b*u; k = (max(0, 1-(2*u-1)**6)*max(0, 1-(2*w-1)**8))**.4
    z = ZN+.03+.15*k+.030*noise.noise(V((x*3.2, y*3.4, 2)))*k+.013*noise.noise(V((x*9, y*8, 5)))*k-.010*(1-min(1, 4*min(abs((x+3)/.21 % 1-.5), abs(y/.21 % 1-.5)) if 0 else 1)); fx, fy = (x+3) % .215/.215, y % .215/.215; z += .012*(sin(pi*fx)*sin(pi*fy))**.5; return V((x, y, z))
red('Edredon', edred, 150, 80, azul, CO, lambda u, w: (lambda p: (lambda i, j: (i*3+j*5+(i*j) % 3) % 4)(int((p.x+3)//.215), int(p.y//.215)))(edred(u, w)))
for c, t_, m, g in (((-1.02, 4.58, .56), (.44, .40, .18), crema, (62, 0, 66)), ((-.74, 4.86, .54), (.42, .38, .17), oxido, (58, 0, 40)), ((.62, 4.92, .53), (.40, .36, .17), mosta, (56, 0, -32)), ((-.52, 4.56, .49), (.34, .32, .14), mosta, (24, -8, 34))): cojin(c, t_, m, g)
for x, z, i, rl in ((-.68, 1.30, 0, .07), (.70, 1.27, 9, -.06), (-.42, 1.58, 4, -.05), (.42, 1.58, 8, .04)): lamina((x, yv-.056, z), (0, -1, 0), .25 if i == 8 else .21, i, rl)
# her rabbit, and the cardboard rocket of the first night
def conejo(c, s, rz):
    M = Matrix.Translation(V(c)) @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Scale(s, 4); P = lambda *a: M @ V(a); [bola(P(*p), r*s, m, e_) for p, r, m, e_ in (((0, 0, .10), .10, crema, (1, .9, 1.05)), ((0, -.02, .25), .075, crema, (1, .95, .95)), ((-.075, -.05, .13), .035, crema, (.8, 1, 1.6)), ((.075, -.05, .13), .035, crema, (.8, 1, 1.6)), ((-.055, -.10, .03), .042, crema, (.9, 1.6, .8)), ((.055, -.10, .03), .042, crema, (.9, 1.6, .8)), ((0, -.088, .238), .012, oxido, (1.2, .7, .9)), ((-.028, -.082, .262), .0085, negro, (1, 1, 1)), ((.028, -.082, .262), .0085, negro, (1, 1, 1)))]
    for sx, cae in ((-1, 0), (1, 1)): tubo([P(sx*.030, 0, .31), P(sx*.040, .005, .38), P(sx*(.045+.03*cae), .01, .44-.02*cae), P(sx*(.05+.075*cae), .01, .49-.09*cae)], .021*s, crema, 10); bola(P(sx*(.05+.075*cae), .01, .49-.09*cae), .021*s, crema)
conejo((-.22, 4.66, .43), 1.0, .35)
# a line with her drawings, over the beds of the nest
# ---- small life: slippers, a cup, a book left open
# ---- the girl
antes = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=NINA); nuevos = [o for o in bpy.data.objects if o not in antes]; arm = next(o for o in nuevos if o.type == 'ARMATURE'); print('GIRL', [(o.name, o.type) for o in nuevos][:9])
[bpy.data.objects.remove(o) for o in nuevos if o.name.startswith('Icosphere')]; ni = next(o for o in bpy.data.objects if o.name == 'Exploradora')
TON = {'Mano': '#c58a6c', 'Campera': '#bf3f28', 'Cargo': '#2b3a6b', 'Cano': '#222a56', 'Mochila': '#ddd0bd', 'Refuerzo': '#d9973a', 'Aro': '#d9d4e6', 'Luz': '#8ff0d8', 'Pelo': '#4b2a17', 'Lid': '#c88c6c', 'Pestana': '#2a1510', 'CejaViva': '#553019', 'Borde': '#c98c70', 'Luna': '#ffe2a0', 'Diente': '#fff6ea', 'Lengua': '#d8705c', 'Correa': '#2a2347', 'Punto': '#3f3590'}
for i, sl in enumerate(ni.data.materials):
    k = sl.name.split('.')[0]
    if k in TON: ni.data.materials[i] = mat('Nia '+k, TON[k], fino=600 if k in ('Campera', 'Cargo', 'Cano') else 90, rel=.35 if k != 'Mano' else .05, rough=.45 if k == 'Aro' else .85, esc=9, suc=.45)
    elif sl.use_nodes:
        pr_ = sl.node_tree.nodes['Principled BSDF']; tx = next((n for n in sl.node_tree.nodes if n.type == 'TEX_IMAGE' and 'ormal' not in n.image.name), None)
        if tx: sl.node_tree.links.new(tx.outputs[0], pr_.inputs[0]); pr_.inputs['Roughness'].default_value = .6
AQ_ = __import__('pathlib').Path(__file__).resolve().parent; exec((AQ_/'traje_blando.py').read_text(encoding='utf8')); ropa_casa(ni, arm); sin_ceja(ni, str(AQ_/'piel-sin-ceja.png'))
arm.rotation_mode = 'XYZ'; arm.location = (.46, 2.93, .036); arm.rotation_euler = (0, 0, radians(28)); bpy.context.view_layer.update()
import json
from pathlib import Path
# as a real person stands (postura.mjs takes it from the game): each bone turns what it turns there. glTF is Y up, here Z.
GI = json.loads((Path(__file__).resolve().parent/'postura.json').read_text())['giros']; EJES = Matrix(((1, 0, 0), (0, 0, -1), (0, 1, 0)))
def orden(b): return [b]+[x for h in b.children for x in orden(h)]
for b in [x for r0 in arm.pose.bones if not r0.parent for x in orden(r0)]:
    if b.name not in GI: continue
    x, y, z, w = GI[b.name]; b.rotation_mode = 'QUATERNION'; D = EJES @ Quaternion((w, x, y, z)).to_matrix() @ EJES.transposed(); l = b.matrix.to_translation(); b.matrix = Matrix.Translation(l) @ (D @ b.bone.matrix_local.to_3x3()).to_4x4(); bpy.context.view_layer.update()
def gira(h, eje, g):                                                       # turns a bone about an axis of the room
    b = arm.pose.bones[h]; M = arm.matrix_world @ b.matrix; l = M.to_translation(); b.matrix = arm.matrix_world.inverted() @ Matrix.Translation(l) @ Matrix.Rotation(radians(g), 4, V(eje)) @ Matrix.Translation(-l) @ M; bpy.context.view_layer.update()
fr = V((-sin(radians(28)), cos(radians(28)), 0)); de = fr.cross(V((0, 0, 1))); AR = V((0, 0, 1))
# her weight on the left leg: the hip goes over that foot and rises on its side, the trunk comes back, the other knee gives and that foot rests ahead, turned out
JT = lambda h: arm.matrix_world @ arm.pose.bones[h].head
def meta(h, mas, abre): M = arm.matrix_world @ arm.pose.bones[h].matrix; return M.to_translation()+mas, Matrix.Rotation(radians(abre), 3, 'Z') @ M.to_3x3()
def poner(h, M3): b = arm.pose.bones[h]; b.matrix = arm.matrix_world.inverted() @ (Matrix.Translation(JT(h)) @ M3.to_4x4()); bpy.context.view_layer.update()
def lleva(h, de_, a_): M = arm.matrix_world @ arm.pose.bones[h].matrix; poner(h, de_.rotation_difference(a_).to_matrix() @ M.to_3x3())
def pierna(l, T, hacia):                                                   # hip to ankle with the knee where it bends, and the sole as it was
    H, K, A = JT('muslo'+l), JT('pierna'+l), JT('pie'+l); l1, l2 = (K-H).length, (A-K).length; u = T[0]-H; d = min(u.length, (l1+l2)*.9995); u.normalize(); x = (l1*l1-l2*l2+d*d)/(2*d); n = (hacia-u*hacia.dot(u)).normalized(); K2 = H+u*x+n*sqrt(max(0, l1*l1-x*x))
    lleva('muslo'+l, K-H, K2-H); K, A = JT('pierna'+l), JT('pie'+l); lleva('pierna'+l, A-K, H+u*d-K); poner('pie'+l, T[1])
MD, MI = meta('pieD', fr*.045+de*.020, -18), meta('pieI', de*.004, 5)
cb = arm.pose.bones['cadera']; M = arm.matrix_world @ cb.matrix; cb.matrix = arm.matrix_world.inverted() @ Matrix.Translation(-de*.026-AR*.007) @ M; bpy.context.view_layer.update()
gira('cadera', fr, 4.5); gira('cadera', AR, -4); gira('cintura', fr, -4); gira('pecho', fr, -3.5); gira('pecho', AR, 3); gira('cuello', fr, 1.5); gira('cabeza', fr, 3.5)
pierna('D', MD, fr+de*.28); pierna('I', MI, fr-de*.05)
gira('brazoD', de, 5); gira('anteD', de, 15); gira('anteD', AR, 16); gira('brazoI', de, -5); gira('anteI', de, 2)
gira('cuello', de, 5); gira('cabeza', de, 9); gira('cabeza', AR, 12)
print('KNEES', [[round(x, 3) for x in arm.matrix_world.inverted() @ arm.matrix_world @ arm.pose.bones[h].head] for h in ('musloD', 'piernaD', 'pieD', 'musloI', 'piernaI', 'pieI')])
pisa = lambda: min((o.matrix_world @ v.co).z for o in sc.objects if o.parent == arm and o.type == 'MESH' and o.name.startswith('Suela') for v in o.evaluated_get(bpy.context.evaluated_depsgraph_get()).data.vertices); arm.location.z += .040-pisa(); bpy.context.view_layer.update(); print('HANDS', [[round(x, 3) for x in arm.matrix_world.inverted() @ arm.matrix_world @ arm.pose.bones[h].head] for h in ('brazoD', 'anteD', 'manoD', 'brazoI', 'anteI', 'manoI')], 'FLOOR', round(pisa(), 3))
# ---- light: dusk outside, lamps inside
w = bpy.data.worlds.new('W'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.30, .20, .34, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .08
luz('AREA', (0, yv-.13, EJE+.05), (0, 3.0, .45), 26, (.26, .52, 1), .95); luz('AREA', (.45, .10, 1.9), (.1, 3.2, .5), 5, (1, .74, .50), .8); luz('AREA', (.3, 2.3, 1.95), (.3, 2.7, 0), 6, (1, .72, .44), .6)
cam = bpy.data.objects.new('Cam', bpy.data.cameras.new('Cam')); sc.collection.objects.link(cam); sc.camera = cam; cc = [a for a in arg if a.startswith('cam=')]; v = [float(x) for x in cc[0][4:].split(',')] if cc else (.26, -.30, 1.16, .02, 4.6, .98, 21); cam.location = v[:3]; cam.rotation_euler = (V(v[3:6])-V(v[:3])).to_track_quat('-Z', 'Y').to_euler(); cam.data.lens = v[6]; cam.data.clip_start = .03
r = sc.render; r.engine = 'CYCLES'; r.resolution_x = int(W_); r.resolution_y = int(W_)*9//16; pr = bpy.context.preferences.addons['cycles'].preferences
for k in ('OPTIX', 'CUDA'):
    try: pr.compute_device_type = k; break
    except TypeError: pass
pr.get_devices(); [setattr(d, 'use', True) for d in pr.devices]; sc.cycles.device = 'GPU'; sc.cycles.samples = int(S_); sc.cycles.use_denoising = True; sc.cycles.denoiser = 'OPENIMAGEDENOISE'; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = .62; r.image_settings.file_format = 'PNG'; r.filepath = OUT; bpy.ops.render.render(write_still=True); print('DONE', len(sc.objects), sum(len(o.data.polygons) for o in sc.objects if o.type == 'MESH'))
if 'capas' in arg:
    def plain(nm, build): m = bpy.data.materials.new(nm); m.use_nodes = True; t = m.node_tree; e = t.nodes.new('ShaderNodeEmission'); build(t, e); t.links.new(e.outputs[0], t.nodes['Material Output'].inputs[0]); return m
    def hondo(t, e): c = t.nodes.new('ShaderNodeCameraData'); m = t.nodes.new('ShaderNodeMapRange'); m.inputs[2].default_value = 8; t.links.new(c.outputs['View Z Depth'], m.inputs[0]); t.links.new(m.outputs[0], e.inputs[0])
    def cara(t, e): g = t.nodes.new('ShaderNodeNewGeometry'); a = t.nodes.new('ShaderNodeVectorMath'); a.operation = 'MULTIPLY_ADD'; a.inputs[1].default_value = a.inputs[2].default_value = (.5, .5, .5); t.links.new(g.outputs['Normal'], a.inputs[0]); t.links.new(a.outputs[0], e.inputs[0])
    sc.view_settings.view_transform = 'Raw'; sc.view_settings.look = 'None'; sc.view_settings.exposure = 0; sc.cycles.samples = 12; sc.cycles.use_denoising = False; r.image_settings.color_depth = '16'
    for tag, b in (('z', hondo), ('n', cara)): bpy.context.view_layer.material_override = plain(tag, b); r.filepath = OUT.replace('.png', f'-{tag}.png'); bpy.ops.render.render(write_still=True)
if 'save' in arg: bpy.ops.wm.save_as_mainfile(filepath=OUT.replace('.png', '.blend'))
