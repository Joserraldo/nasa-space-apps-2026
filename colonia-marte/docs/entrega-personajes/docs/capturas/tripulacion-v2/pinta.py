"""What each cloth looks like, painted on its flat pattern and measured in metres: weave, seams, stitches, wear and dust. Writes the colour and a relief (height in millimetres) that hornea.py adds to the folds.
python pinta.py <folder> [garment ...]"""
import sys, numpy as np; from PIL import Image; from scipy.ndimage import gaussian_filter, zoom; from pathlib import Path
S = sys.argv[1]; PR = sys.argv[2:] or ['pantalon', 'sueter', 'franela']; src = (Path(__file__).resolve().parent/'liviana.py').read_text(encoding='utf8'); exec(src[src.index('ATLAS = {'):].split('\n')[0]); rng = np.random.default_rng(7)
c = lambda h: np.array([int(h[k:k+2], 16) for k in (1, 3, 5)], 'f4')/255; ss = lambda a, b, x: (lambda t: t*t*(3-2*t))(np.clip((x-a)/(b-a), 0, 1))
def ruido(f, paso, oct_=3):                                                     # soft noise between 0 and 1, with lumps of `paso` pixels
    o = np.zeros(f, 'f4'); w = 0
    for k in range(oct_): p = max(1, paso/2**k); n = (int(f[0]/p)+4, int(f[1]/p)+4); a = zoom(rng.random(n).astype('f4'), (f[0]/(n[0]-3), f[1]/(n[1]-3)), order=3)[:f[0], :f[1]]; o += a*.5**k; w += .5**k
    o /= w; return np.clip((o-.5)*1.7+.5, 0, 1)
mez = lambda a, b, k: a+(b-a)*np.clip(k, 0, 1)[..., None]
class Lienzo:
    def __init__(s, n): s.n = n; x0, z0, s.k, s.W, s.H = ATLAS[n]; s.x0, s.z0 = x0, z0; s.f = (s.H, s.W); i, j = np.mgrid[0:s.H, 0:s.W].astype('f4'); s.x = x0+(j+.5)/s.k; s.z = z0+(i+.5)/s.k; s.C = np.zeros((*s.f, 3), 'f4'); s.h = np.zeros(s.f, 'f4')      # rows go up, like the map
    def puntada(s, d, lar, hilo, fuera=None, d0=0., largo=.0052, grueso=.00055, alto=.30):      # a row of stitches at d0 from a line
        r = 1-ss(grueso*.7, grueso*1.5, np.abs(d-d0)); p = ss(.14, .24, .5-np.abs((lar/largo) % 1-.5)); q = r*p; q = q if fuera is None else q*fuera; s.C = mez(s.C, hilo, q*.95); hun = 1-ss(0, .0022, np.abs(d-d0)); hun = hun if fuera is None else hun*fuera; s.h += q*alto-hun*.28; s.C = mez(s.C, s.C*.72, hun*.45*(1-q))
    def guarda(s): Image.fromarray((np.clip(s.C, 0, 1)*255+.5).astype('u1')[::-1]).save(f'{S}/{s.n}-color0.png'); np.save(f'{S}/{s.n}-alto.npy', s.h.astype('f4')); Image.fromarray((np.clip(s.h/2+.5, 0, 1)*255).astype('u1')[::-1]).save(f'{S}/{s.n}-relieve0.png'); print('PAINTED', s.n, s.f)
if 'pantalon' in PR:
    L = Lienzo('pantalon'); D = np.load(S+'/patron-pantalon.npz'); zj, AN = D['zj'][::-1], D['AN'][:, ::-1]; x, z = L.x, L.z; k = np.clip(((x+.03)/.34).astype(int), 0, 3); xl = x-.34*k; fr = (k % 2) == 0; W = np.where(fr, np.interp(z, zj, AN[0]), np.interp(z, zj, AN[1])); hilo = c('#f3e2bd'); px = L.k
    b, cl, os_ = c('#bd8536'), c('#d8a95c'), c('#8c5c24'); L.C[:] = b; man = ruido(L.f, 150, 4); L.C = mez(L.C, cl, ss(.45, .95, man)*.40); L.C = mez(L.C, os_, ss(.55, .05, man)*.22); dg = (x+z)*2*np.pi/.0030; tw = np.sin(dg); hi = ruido(L.f, 2.2, 2); L.C = mez(L.C, os_, (.5-.5*tw)*.14+(.6-hi)*.16); L.h += tw*.045+(hi-.5)*.08
    ds, di = xl, W-xl; dh = z-.172
    gas = ss(.25, .8, ruido(L.f, 26, 3)); rod = np.exp(-((z-.455)/.085)**2-((xl-W*.5)/.075)**2)*fr; L.C = mez(L.C, cl*1.04, rod*.30*gas); L.C = mez(L.C, cl, ss(.006, .0, np.minimum(np.abs(dh), 1))*.5)
    bulto = lambda d, a=.0075: ss(-.001, .0015, d)*(1-ss(a, a+.0012, d))*.55
    vu = dh < .0325; L.C = mez(L.C, c('#cf9c52'), vu*.55); L.C = mez(L.C, os_*.55, (1-ss(0, .0020, np.abs(dh-.0325)))*.75); L.h += vu*1.0
    L.h += bulto(ds)*fr+bulto(di)*fr+bulto(ds, .002)*.4+bulto(dh, .004)*.3; L.puntada(ds, z, hilo, fr*1., .0020); L.puntada(ds, z, hilo, fr*1., .0082); L.puntada(di, z, hilo, fr*(z < .80), .0070); L.puntada(dh, x, hilo, None, .0272); L.puntada(dh, x, hilo, None, .0055); L.C = mez(L.C, os_*.8, (1-ss(0, .0016, np.abs(ds)))*.55+(1-ss(0, .0016, np.abs(di)))*.55)
    # the slanted pocket of each front
    p0, p1 = (.108, .936), (.0, .800); t = np.clip(((xl-p0[0])*(p1[0]-p0[0])+(z-p0[1])*(p1[1]-p0[1]))/((p1[0]-p0[0])**2+(p1[1]-p0[1])**2), 0, 1); d = ((xl-p0[0])*(p1[1]-p0[1])-(z-p0[1])*(p1[0]-p0[0]))/np.hypot(p1[0]-p0[0], p1[1]-p0[1]); m = fr*(z > .800)*(xl > -.002); L.h += m*(ss(-.0005, .0008, d)*.9-.45)*(1-ss(.03, .05, np.abs(d))); L.C = mez(L.C, os_*.55, m*(1-ss(0, .0016, np.abs(d+.0006)))*.8); L.puntada(d, t*.16, hilo, m*1., .0040); L.puntada(d, t*.16, hilo, m*1., .0095)
    def parche(x0, x1, z0, z1, r, base, claro, dentro, doble=True, paso=.0052, ancho=.00055, alza=.9):
        cx, cz = (x0+x1)/2, (z0+z1)/2; qx, qz = np.abs(xl-cx)-(x1-x0)/2+r, np.abs(z-cz)-(z1-z0)/2+r; d = r-np.hypot(np.maximum(qx, 0), np.maximum(qz, 0))-np.minimum(np.maximum(qx, qz), 0); d = np.where(dentro, d, -1.); q = ss(-.0004, .0004, d); tono = mez(mez(np.broadcast_to(base, L.C.shape), claro, ss(.35, .9, man2)*.5), claro*1.05, gas*.25+(1-ss(0, .0035, d))*.5); tono = mez(tono, base*.6, (.5-.5*np.sin((xl-z)*2*np.pi/.0034))*.16+(.6-hi)*.2); L.C = mez(L.C, tono, q); L.C = mez(L.C, os_*.45, (1-ss(0, .0022, np.abs(d+.0008)))*.55*(d < .0002)); L.h += q*alza; ang = np.where(qx > qz, z, xl); L.puntada(d, ang, hilo, q, .0045, paso, ancho); doble and L.puntada(d, ang, hilo, q, .0095, paso, ancho); return d
    man2 = ruido(L.f, 90, 3); wr = np.interp(.45, zj, AN[0]); parche(.026, wr-.030, .345, .560, .012, c('#a8742c'), c('#c8954a'), fr)      # the knees are double
    parche(.058, .112, .455, .514, .003, c('#7d4a30'), c('#99614a'), k == 2, False, .0074, .0009)                                       # one she mended herself
    parche(.062, .172, .742, .868, .010, c('#b07a30'), c('#cf9c4e'), ~fr)                                                                  # the pockets behind, half hidden by the shirt
    pol = (1-ss(.172, .300, z))*ss(.25, .75, ruido(L.f, 60, 4)); L.C = mez(L.C, c('#b0744c'), pol*.42); L.C = mez(L.C, c('#3d3028'), ss(.80, .90, ruido(L.f, 34, 3))*np.exp(-((z-.60)/.13)**2)*fr*.07)      # red dust low down, a little grease on the thigh
    L.guarda()
if 'sueter' in PR:
    L = Lienzo('sueter'); x, z = L.x, L.z; D = np.load(S+'/patron-sueter.npz'); HEM, AXI, HS, W_, TH, LM = .884, float(D['axila'][1]), 1.282, float(D['axila'][0]), np.radians(16), .268; cla, som, cre = c('#ece2cb'), c('#a8946f'), c('#ddd0b6'); atras = z > 1.345; zl = np.where(atras, z-.475, z); ax = np.abs(x); s_ = (ax-W_)*np.cos(TH)-(zl-(HS+AXI)/2)*np.sin(TH); w_ = (ax-W_)*np.sin(TH)+(zl-(HS+AXI)/2)*np.cos(TH); man = ss(.02, .05, zl-AXI+.03)*(ax > W_); es = (ax > W_) & (zl > AXI-.13) & (s_ > -.02); u = np.where(es, w_, x); v = np.where(es, s_, zl); cue = z > 1.800
    def punto(u, v, r=.0062, q=.0048):                                          # fisherman's knit: cords that stand, each made of little v's
        a = (u/r) % 1-.5; cor = np.cos(a*2*np.pi)*.5+.5; vv = np.sin((v/q+np.abs(a)*1.6)*2*np.pi)*.5+.5; return cor, vv
    cor, vv = punto(u, v); bor = (~es & (zl < HEM+.027)) | (es & (s_ > LM-.031)); cor2, vv2 = punto(np.where(cue, x, u), np.where(cue, z, v), .0084, .0044); bor = bor | cue; cor = np.where(bor, cor2, cor); vv = np.where(bor, vv2, vv); L.h += cor*np.where(bor, 1.25, .62)+vv*cor*.30; L.C[:] = cre; L.C = mez(L.C, cla, cor*.75+.1*vv); L.C = mez(L.C, som, (1-cor)*(.62+.25*bor)*(.75+.25*vv)); L.C = mez(L.C, som, (1-vv)*cor*.10); mn = ruido(L.f, 130, 4); L.C = mez(L.C, c('#cdbd9c'), ss(.55, .95, mn)*.25); fi = ruido(L.f, 2.0, 2); L.C *= (1+(fi-.5)*.10)[..., None]; L.h += (fi-.5)*.22
    linea = lambda d: (1-ss(.0003, .0022, np.abs(d))); corte = linea(zl-HEM-.027)*~es*~cue+linea(s_-LM+.031)*es+linea(ax-W_)*(zl > AXI)*(zl < HS+.004)*~cue; L.h -= corte*.9; L.C = mez(L.C, som*.8, corte*.45); gr = ss(.80, .92, ruido(L.f, 40, 3))*(es & (s_ > LM-.10)); L.C = mez(L.C, c('#8d7a62'), gr*.09); L.guarda()
if 'franela' in PR:
    L = Lienzo('franela'); x, z = L.x, L.z; f0, cl, ba, ra = [c(h) for h in ('#8f3b2b', '#a8503b', '#33404c', '#d9c4a0')]; cu = z < .262; so = (z >= .262) & (z < .365); ma = z >= .365; mi = ma & (x > .4965); a = np.where(cu, x-.445, np.where(so, x-.35, z-.385)); b = np.where(cu, z-.012, np.where(so, z-.285, x-.505*mi)); r = .058; en = lambda t, p, q, s=.012: ss(p-s, p+s, t)*(1-ss(q-s, q+s, t)); fa, fb = (a/r+.13) % 1, (b/r+.31) % 1; h1, h2 = np.sin((a+b)*2*np.pi/.0021), np.sin((a-b)*2*np.pi/.0021)
    L.C[:] = f0; L.C = mez(L.C, cl, ss(.3, .9, ruido(L.f, 110, 4))*.45); L.C = mez(L.C, ba, en(fa, .06, .46)*(.60+.10*h1)); L.C = mez(L.C, ba, en(fb, .06, .46)*(.60-.10*h1))
    for t in (fa, fb): L.C = mez(L.C, ra, en(t, .242, .275, .008)*.58); L.C = mez(L.C, ra, en(t, .722, .758, .008)*.48)
    pe = ruido(L.f, 2.4, 2); L.C = mez(L.C, c('#f1e6d2'), ss(.45, .95, pe)*.13); L.C *= (1+h1*.035)[..., None]; L.h += h1*.03+(pe-.5)*.20
    def orilla(d, lar, q): L.C = mez(L.C, ba*.8, (1-ss(0, .0020, np.abs(d)))*.5*q); L.h += (ss(-.0006, .0006, d)*(1-ss(.0066, .0076, d)))*.35*q; L.puntada(d, lar, ra, q*1., .0062, .0044, .00042, .22)
    A_ = np.abs(a); orilla(.222-.238*0+.016-b*0+(-b+.222), a, cu); orilla(.4335-A_, b, cu); orilla(A_-.222, b, cu & (b < .17)); orilla(b-.062, a, cu & (A_ < .222)); ta = cu & (A_ > .4085) & (A_ < .4335); L.h += ta*.45; L.puntada(A_-.4085, b, ra, cu*1., .0025, .0044, .00042, .2); orilla(.166-np.abs(x-.35), b, so); orilla(.345-z, x, so)
    pu = ma & (b > .440); L.h += ss(.4395, .4405, b)*ma*.9; orilla(b-.440, a, ma); orilla(.486-b, a, ma); orilla(np.abs(a-.100), b, ma & (b < .44))
    def boton(a0, b0, q, r=.0052):                                              # four holes, a rim and its shadow on the cloth
        d = np.hypot(a-a0, b-b0); k = (1-ss(r-.0004, r+.0003, d))*q; L.C = mez(L.C, ba*.55, (1-ss(r, r+.0022, d))*q*.5); L.C = mez(L.C, c('#e9dcc0'), k); L.C = mez(L.C, c('#b9a684'), k*ss(r*.60, r*.66, d)*(1-ss(r*.74, r*.80, d))*.7); L.h += k*1.3
        for sx in (-1, 1):
            for sy in (-1, 1): L.C = mez(L.C, c('#4a3c30'), (1-ss(.0005, .0009, np.hypot(a-a0-sx*.0011, b-b0-sy*.0011)))*q)
    for sg in (-1, 1): [boton(sg*.421, b0, cu*1.) for b0 in (.050, .108, .166)]
    [boton(a0, .463, ma*1., .0048) for a0 in (.014, .186)]; L.guarda()
