"""The face of Tess: brows that grow out of the skin, hair by hair, and an iris with the tones of a real hazel eye. Used by hornea.py.
Rejected on 1 Jan 2027, «Laz cejas estan raras y los ojos el color hmmm»: the brow was a solid piece laid on the forehead and the iris one bright amber."""
import numpy as np
ss = lambda a, b, x: (lambda t: t*t*(3-2*t))(np.clip((x-a)/(b-a), 0, 1))
XS = [.0195, .0265, .034, .042, .050, .057, .065, .073, .0815]; ZS = [1.5052, 1.5078, 1.5102, 1.5117, 1.5122, 1.5115, 1.5095, 1.5066, 1.5030]; HS = [.0078, .0104, .0108, .0100, .0090, .0078, .0062, .0042, .0014]      # where the brow runs, and how tall it is
def cejas(C, P, color=(.060, .027, .018), n=210):                               # C: picture of the skin, linear; P: where each of its points is on her. Returns C painted
    rng = np.random.default_rng(11); C = C.copy(); pie = np.array(color)
    for lado in (-1, 1):
        q = (P[..., 0]*lado > .012) & (P[..., 0]*lado < .092) & (P[..., 2] > 1.488) & (P[..., 2] < 1.530) & (P[..., 1] < -.10); i, j = np.nonzero(q); x, z = P[i, j, 0]*lado, P[i, j, 2]; zc, h = np.interp(x, XS, ZS), np.interp(x, XS, HS); v = (z-zc)/(h/2); t = (x-XS[0])/(XS[-1]-XS[0])
        base = (1-ss(.40, 1.15, np.abs(v)))*ss(-.02, .16, t)*(1-ss(.93, 1.02, t)); cub = base*.74; tono = np.ones(len(x))
        for k in range(n):                                                      # each hair: it stands up near the nose and lies down towards the temple
            u = rng.random()**.92; x0 = XS[0]+.0005+u*(XS[-1]-XS[0]-.004); hh = np.interp(x0, XS, HS); z0 = np.interp(x0, XS, ZS)+hh*(-.50+.62*rng.random()); a = np.radians(np.interp(u, [0, .12, .35, .7, 1], [84, 62, 34, 8, -16])+rng.normal(0, 6)-26*(z0 > np.interp(x0, XS, ZS))); L = np.interp(u, [0, .2, .7, 1], [.0050, .0072, .0075, .0052])*(.8+.4*rng.random()); cur = np.radians(-22); s = np.linspace(0, 1, 9); an = a+cur*s; px = x0+np.r_[0, np.cumsum(np.cos(an[:-1]))]*L/8; pz = z0+np.r_[0, np.cumsum(np.sin(an[:-1]))]*L/8; c = (x > px.min()-.001) & (x < px.max()+.001) & (z > pz.min()-.001) & (z < pz.max()+.001)
            if not c.any(): continue
            d = np.full(c.sum(), 9.); w = np.zeros(c.sum())
            for m in range(8):
                ax, az = px[m], pz[m]; bx, bz = px[m+1]-ax, pz[m+1]-az; r = np.clip(((x[c]-ax)*bx+(z[c]-az)*bz)/(bx*bx+bz*bz), 0, 1); e = np.hypot(x[c]-ax-bx*r, z[c]-az-bz*r); g = e < d; d = np.where(g, e, d); w = np.where(g, (m+r)/8, w)
            an_ = .00058*(1-.75*w); k_ = (1-ss(an_*.55, an_*1.35, d))*(.90-.30*w); cub[c] = 1-(1-cub[c])*(1-k_); tono[c] = np.where(k_ > .3, .75+.6*rng.random(), tono[c])
        cub = np.clip(cub, 0, .94)[:, None]; C[i, j] = C[i, j]*(1-cub)+pie*tono[:, None]*cub
    return C
def tizne(C, P, color=(.055, .038, .030)):                                     # grease: two fingers that wiped her cheek, strong where they began and gone at the end
    C = C.copy(); rng = np.random.default_rng(4)
    for (x0, z0), (x1, z1), an, fu in (((-.0500, 1.4075), (-.0815, 1.4230), .0036, .46), ((-.0555, 1.4020), (-.0790, 1.4128), .0028, .34)):
        q = (P[..., 1] < -.05) & (P[..., 0] < min(x0, x1)*-0+.0-.040) & (P[..., 0] > -.095) & (P[..., 2] > 1.39) & (P[..., 2] < 1.435); i, j = np.nonzero(q); x, z = P[i, j, 0], P[i, j, 2]; d = np.array([x1-x0, z1-z0]); L = np.hypot(*d); d /= L; s = ((x-x0)*d[0]+(z-z0)*d[1])/L; v = -(x-x0)*d[1]+(z-z0)*d[0]+.0016*np.sin(s*3.0); k = (1-ss(.30, 1.0, np.abs(v)/(an*(1-.35*np.clip(s, 0, 1)))))*ss(-.06, .10, s)*(1-ss(.35, 1.02, s))
        for _ in range(7): f = rng.uniform(.5, 1.5)*an; k = k*(1-.35*np.exp(-((v-rng.uniform(-1, 1)*an)/(.16*an))**2)*ss(.1, .6, s))      # the lines the skin leaves
        k = (k*fu)[:, None]; C[i, j] = C[i, j]*(1-k)+np.array(color)*k
    return C
def iris(m, lin):                                                               # the material of the eye (tess.py of tripulacion-v1), with other tones
    t = m.node_tree; L = t.links.new; rp = next(n for n in t.nodes if n.type == 'VALTORGB'); el = rp.color_ramp.elements
    while len(el) > 1: el.remove(el[-1])
    for k, (p, h) in enumerate(((0, '#070505'), (.375, '#070505'), (.400, '#2f1a0e'), (.470, '#6a4320'), (.580, '#8f6a3a'), (.670, '#7d6a42'), (.735, '#4d432c'), (.785, '#1b130d'), (.806, '#1b130d'), (.840, '#e9e2dc'), (1, '#e9e2dc'))):
        e = el[0] if k == 0 else el.new(p); e.position = p; e.color = (*lin(h), 1)
    P = next(n for n in t.nodes if n.type == 'BSDF_PRINCIPLED'); col = P.inputs['Base Color'].links[0].from_socket; tc = next(n for n in t.nodes if n.type == 'TEX_COORD'); sx = t.nodes.new('ShaderNodeSeparateXYZ'); L(tc.outputs['Object'], sx.inputs[0])
    def op(o, a, b=None):
        n = t.nodes.new('ShaderNodeMath'); n.operation = o
        for i, x in enumerate((a, b)):
            if x is not None: L(x, n.inputs[i]) if hasattr(x, 'links') else setattr(n.inputs[i], 'default_value', x)
        return n.outputs[0]
    def sua(x, a, b, c=0., d=1.): n = t.nodes.new('ShaderNodeMapRange'); n.interpolation_type = 'SMOOTHSTEP'; L(x, n.inputs[0]); [setattr(n.inputs[i+1], 'default_value', y) for i, y in enumerate((a, b, c, d))]; return n.outputs[0]
    def mez(f, a, b, modo='MIX'):
        n = t.nodes.new('ShaderNodeMix'); n.data_type = 'RGBA'; n.blend_type = modo; L(f, n.inputs[0]) if hasattr(f, 'links') else setattr(n.inputs[0], 'default_value', f)
        for i, x in ((6, a), (7, b)): L(x, n.inputs[i]) if hasattr(x, 'links') else setattr(n.inputs[i], 'default_value', (*x, 1))
        return n.outputs[2]
    subs = [n for n in t.nodes if n.type == 'MATH' and n.operation == 'SUBTRACT' and not n.inputs[1].links]; cx, cz = subs[0].inputs[1].default_value, subs[1].inputs[1].default_value
    parp = sua(sx.outputs[2], cz+.002, cz+.019, 0., .55); col = mez(parp, col, (.06, .04, .035))                # the upper lid throws its shadow on the ball
    for s in (-1, 1):                                                           # the light of the window, on the same side of both eyes
        d = op('SQRT', op('ADD', op('POWER', op('SUBTRACT', sx.outputs[0], s*cx-.0052), 2.), op('POWER', op('SUBTRACT', sx.outputs[2], cz+.0058), 2.))); col = mez(op('SUBTRACT', 1., sua(d, .0016, .0024)), col, (.95, .96, 1.))
    L(col, P.inputs['Base Color'])
