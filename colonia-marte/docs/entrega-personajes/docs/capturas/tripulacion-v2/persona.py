"""The recorded person drawn as a plain figure, at the size of Tess, with the same camera and the same frames as video.py, to be put beside her.   python persona.py <folder> <name> <degrees> <first> <last>      reads persona.json (graba.py); frames come out as <folder>/v/<name>-0001.png"""
import sys, json, numpy as np; from PIL import Image, ImageDraw
S, NOM, G, A, Z = sys.argv[1:6]; G = np.radians(float(G)); P = {k: np.array(v) for k, v in json.load(open(S+'/persona.json')).items()}; W, H, K = 640, 960, 2; LENTE, SENSOR = 85., float(sys.argv[6]) if len(sys.argv) > 6 else 24.
ca = json.load(open(S+'/camina.json'))['cuadros']; GR, AZ, TR, NA = (158, 164, 176), (52, 66, 96), (96, 110, 136), (196, 100, 62)
for f in range(int(A), int(Z)+1):
    i = 30+2*f; y0 = ca[i]['pos'][1]; d = np.array([np.sin(G), -np.cos(G), .10]); d /= np.linalg.norm(d); t = np.array([0, y0, .84]); D = 1.86/(SENSOR/LENTE); o = t+d*D; r = np.cross(-d, [0, 0, 1.]); r /= np.linalg.norm(r); u = np.cross(r, -d)
    def pr(p): q = p-o; z = -(q@d); e = H*K/(z*SENSOR/LENTE); return W*K/2+q@r*e, H*K/2-q@u*e, e
    im = Image.new('RGB', (W*K, H*K), (151, 156, 163)); dr = ImageDraw.Draw(im); hz = pr(np.array([*(t-d*60)[:2], 0]))[1]; dr.rectangle([0, hz, W*K, H*K], fill=(186, 182, 177))
    for k in np.arange(np.floor(y0)-4, y0+5, .5):                               # the same half metre slabs: a foot that slides would show
        for a, b in (((-3, k, 0), (3, k, 0)), ((k-y0//1, y0-4, 0), (k-y0//1, y0+4, 0))):
            a, b = np.array(a, float), np.array(b, float); q = [x for x in np.linspace(a, b, 40) if -(x-o)@d > .3]; len(q) > 1 and dr.line([pr(x)[:2] for x in q], fill=(168, 163, 157), width=2)
    X = {k: v[i] for k, v in P.items()}
    def hu(a, b, g, c): (x0, y0_, e0), (x1, y1, e1) = pr(X[a]), pr(X[b]); w = g*(e0+e1)/2; dr.line([(x0, y0_), (x1, y1)], fill=c, width=int(w)); [dr.ellipse([x-w/2, y-w/2, x+w/2, y+w/2], fill=c) for x, y in ((x0, y0_), (x1, y1))]
    lados = sorted('ID', key=lambda l: -(X['muslo'+l]-o)@d, reverse=True)
    for n, l in enumerate(lados):
        c, c2 = (GR, GR) if n == 0 and abs(np.sin(G)) > .5 else ((AZ, NA) if l == 'I' else (TR, TR))
        if n == 1: hu('cadera', 'pecho', .20, TR); hu('pecho', 'cuello', .15, TR); hu('brazoI', 'brazoD', .09, TR); x, y, e = pr(X['cabeza']+np.array([0, -.02, .09])); dr.ellipse([x-.085*e, y-.12*e, x+.085*e, y+.12*e], fill=TR)
        hu('muslo'+l, 'pierna'+l, .115, c); hu('pierna'+l, 'pie'+l, .085, c); hu('pie'+l, 'punta'+l, .065, c); hu('brazo'+l, 'ante'+l, .070, c2); hu('ante'+l, 'mano'+l, .058, c2)
    im.resize((W, H), Image.LANCZOS).save(f'{S}/v/{NOM}-{f:04d}.png')
print('DRAWN', NOM)
