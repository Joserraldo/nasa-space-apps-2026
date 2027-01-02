"""The pattern of the sweater, in metres: a front and a back in the shape of a T, as in the tutorial that Maria Paula sent, sewn at the shoulders, along the sleeves and down the sides. It is sewn with the arms out and then she lowers them; the cuffs are pushed up the forearm, and that is where the folds of the sleeve come from.
python patron_sueter.py <folder>      needs esqueleto.json; writes patron-sueter.npz for suelta.py"""
import sys, json, numpy as np
S = sys.argv[1]; J = {k: np.array(v) for k, v in json.load(open(S+'/esqueleto.json'))['juntas'].items()}; ss = lambda a, b, x: (lambda t: t*t*(3-2*t))(np.clip((x-a)/(b-a), 0, 1))
PASO, ABRE, PUJA = .0072, 50., .046                                              # size of the net; how far the arms are lifted; how far the cuffs are pushed
HEM, W, WR, HN, HS, AXI, CN = .884, .176, .197, 1.316, 1.282, 1.122, .061        # hem, half width, half width of the rib, neck, shoulder, armpit, half width of the neck
LM, CU, TH = .268, .049, np.radians(16)                                          # sleeve: length, half width at the cuff, slope
NA = round((HS-AXI)/PASO); NB = round((AXI-HEM)/PASO); NZ = NA+NB; NU = 2*round(W/PASO); NM = round(LM/PASO); u = np.linspace(-1, 1, NU+1)
CIN = .134                                                                       # half width at the waist: darts at the sides, so that it follows her there and opens again on the hips
ancho = lambda z: np.where(z < 1.034, CIN+(WR-CIN)*(1-ss(HEM+.044, 1.034, z)), CIN+(W-CIN)*ss(1.036, 1.118, z))+0.      # as wide as her hips where it sits on them: narrower, the rib stood out like a tray
def frente_z(z, f):                                                             # how far out the cloth starts, before or behind her
    return np.interp(z, [.9, 1.2, 1.24, 1.27, 1.30, 1.321], [-.128, -.128, -.108, -.090, -.056, .004]) if f == 0 else np.interp(z, [.9, 1.0, 1.27, 1.30, 1.321], [.086, .076, .074, .058, .004])
V0, VF, UV, F, CO = [], [], [], [], []; G = {}; n = 0; rib = []; pin = []; zonas = []; brz = []
for f in (0, 1):
    sg = -1 if f == 0 else 1; zc = 1.270 if f == 0 else 1.303; fl = np.zeros((NZ+1, NU+1, 2)); st = np.zeros((NZ+1, NU+1, 3))
    for i, x in enumerate(u):
        for j in range(NZ+1):
            zb = HEM+(AXI-HEM)*j/NB if j <= NB else AXI; b = ancho(zb)*x; arriba = zc+(HN-zc)*abs(b/CN)**2.2 if abs(b) < CN else HN+(HS-HN)*((abs(b)-CN)/(W-CN))**1.7; z = zb if j <= NB else AXI+(arriba-AXI)*(j-NB)/NA; fl[j, i] = b, z; zs = .927+(z-HEM)*(1.321-.927)/(HN-HEM); fi = x*np.pi/2; a = np.interp(zs, [.92, 1.0, 1.10, 1.2], [.140, .122, .136, .142]); yc = -.030+.032*ss(1.08, 1.25, zs); c = np.cos(fi)**.6 if abs(x) < 1 else 0.; y = yc+(frente_z(zs, f)-yc)*c
            if j > NB: r = 2*(j-NB)/NA-1; y += sg*.050*np.sqrt(max(0, 1-r*r))*abs(x)**6*(1-c*.8)
            st[j, i] = a*np.sin(fi)*(1+.10*ss(1.05, 1.16, zs)), y, zs
    g = np.arange(n, n+fl.shape[0]*fl.shape[1]).reshape(NZ+1, NU+1); n += g.size; G[f, 0] = g; V0.append(st.reshape(-1, 3)); q = fl.reshape(-1, 2); UV.append(q+[f*1.1, 0]); VF.append(np.c_[q[:, 0]+f*1.1, 0*q[:, 0], q[:, 1]]); brz.append(0*q[:, 0]); rib.append(.11*(1-ss(HEM+.022, HEM+.036, q[:, 1]))+.05*(np.arange(len(q)) >= NZ*(NU+1))*(np.abs(q[:, 0]) < CN)); pin.append(0*q[:, 0]); zonas.append(np.where(q[:, 1] < HEM+.030, 1, 0))
    caras = lambda g, d: [(a, b, c, e) if d else (e, c, b, a) for a, b, c, e in zip(g[:-1, :-1].ravel(), g[:-1, 1:].ravel(), g[1:, 1:].ravel(), g[1:, :-1].ravel())]; F += caras(g, f == 0)
    for lado, sx in ((0, -1), (1, 1)):
        l = 'I' if sx > 0 else 'D'; h, c_, m_ = J['brazo'+l], J['ante'+l], J['mano'+l]; an = np.radians(ABRE); ro = lambda p: h+np.array([np.cos(an)*(p-h)[0]-sx*np.sin(an)*(p-h)[2], (p-h)[1], sx*np.sin(an)*(p-h)[0]+np.cos(an)*(p-h)[2]])
        La = np.linalg.norm(c_-h); Lb = np.linalg.norm(m_-c_); eje = lambda s: ro(h+(c_-h)*s/La if s < La else c_+(m_-c_)*(s-La)/Lb); i0 = 0 if sx < 0 else NU; bf, b0 = fl[NB:, i0], st[NB:, i0]; gm = np.zeros((NA+1, NM+1), int); gm[:, 0] = g[NB:, i0]; gm[:, 1:] = np.arange(n, n+(NA+1)*NM).reshape(NA+1, NM); n += (NA+1)*NM; mf = np.zeros((NA+1, NM, 2)); ms = np.zeros((NA+1, NM, 3)); ce = np.array([sx*(W+LM*np.cos(TH)), (HS+AXI)/2-LM*np.sin(TH)]); up = np.array([sx*np.sin(TH), np.cos(TH)]); R_ = []; P_ = []; Z_ = []
        for k in range(1, NM+1):
            t = k/NM; s = .050+t*LM; e1, e2 = eje(s-.01), eje(s+.01); ax = (e2-e1)/np.linalg.norm(e2-e1); arr = np.array([0, 0, 1.])-ax*ax[2]; arr /= np.linalg.norm(arr); ade = np.cross(ax, arr); ade *= np.sign(-ade[1]); puno = ss(1-.034/LM, 1-.028/LM, t)
            for j in range(NA+1):
                r = 2*j/NA-1; f1 = ce+up*CU*r; rec = 1-(1-t)**1.25; mf[j, k-1] = bf[j]*(1-rec)+f1*rec; anc = (.5*(HS-AXI)*(1-rec)+CU*rec); rad = max(2*anc/np.pi, np.interp(s, [.05, .15, .27, .4], [.050, .042, .0375, .030])); rad = rad if t < 1-1.5/NM else .0345; psi = r*np.pi/2; p = eje(s)+rad*(np.sin(psi)*arr-sg*np.cos(psi)*ade); w = ss(0, .22, t); ms[j, k-1] = b0[j]*(1-w)+p*w
                R_.append(0.); P_.append(0.); Z_.append(0)
        R_ = np.tile(.0*np.arange(1, NM+1), NA+1); t_ = np.tile(np.arange(1, NM+1)/NM, NA+1); P_ = np.where(t_ > 1-1.5/NM, 1., 0.); Z_ = np.where(t_ > 1-.031/LM, 2, 0); V0.append(ms.reshape(-1, 3)); q = mf.reshape(-1, 2); UV.append(q+[f*1.1, 0]); VF.append(np.c_[q[:, 0]+f*1.1, 0*q[:, 0], q[:, 1]]); rib.append(.08*(t_ > 1-.031/LM)); pin.append(P_); brz.append(np.full(len(P_), sx)); zonas.append(Z_); G[f, 1+lado] = gm; F += caras(gm, (f == 0) == (sx > 0))
B = np.load(S+'/cinturilla.npy'); ab, rb = np.arctan2(B[:, 1]+.018, B[:, 0]), np.hypot(B[:, 0], B[:, 1]+.018)
V0, VF, UV, rib, pin, zonas = map(np.concatenate, (V0, VF, UV, rib, pin, zonas)); cose = lambda a, b: CO.extend(zip(a, b)); g0, g1 = G[0, 0], G[1, 0]; b = np.abs(VF[g0[NZ], 0]) >= CN-.0035; cose(g0[NZ][b], g1[NZ][b])                       # shoulders
for i in (0, NU): cose(g0[:NB+1, i], g1[:NB+1, i])                                # the sides
for l in (1, 2): cose(G[0, l][0, 1:], G[1, l][0, 1:]); cose(G[0, l][NA, 1:], G[1, l][NA, 1:])                                     # each sleeve, below and above
for f in (0, 1):                                                                 # the rib holds on to the outside of the waistband, as elastic does; what is above it is free to fall over
    for j in range(4):
        q = G[f, 0][j]; fi = u*np.pi/2; an = np.arctan2((-1 if f == 0 else 1)*np.cos(fi), np.sin(fi)); r = np.array([rb[np.abs((ab-a+np.pi) % (2*np.pi)-np.pi) < .12].max() for a in an])+.0024; V0[q] = np.stack([np.cos(an)*r, -.018+np.sin(an)*r, np.full(len(q), .9225+j*PASO*.95)], -1); pin[q] = (1, 1, .6, 0)[j]; rib[q] = 0
CO = np.array(CO); mid = (V0[CO[:, 0]]+V0[CO[:, 1]])/2; V0[CO[:, 0]], V0[CO[:, 1]] = mid, mid
cuello = [*G[0, 0][NZ][np.abs(VF[g0[NZ], 0]) < CN+.0035], *G[1, 0][NZ][np.abs(VF[g0[NZ], 0]) < CN+.0035]]
np.savez(S+'/patron-sueter.npz', V0=V0, VF=VF, UV=UV, F=np.array(F), C=CO, pin=pin, encoge=rib, zona=zonas, abre=ABRE, puja=PUJA, brazo=np.concatenate(brz), axila=(W, AXI), cuello=cuello, NA=NA, NB=NB, **{f'g{f}{l}': g for (f, l), g in G.items()}); e = np.array([(f[i], f[(i+1) % 4]) for f in F for i in range(4)]); a = np.linalg.norm(V0[e[:, 0]]-V0[e[:, 1]], axis=1)/np.linalg.norm(VF[e[:, 0]]-VF[e[:, 1]], axis=1); print('points', len(V0), 'quads', len(F), 'seams', len(CO), '| stretch at the start', np.percentile(a, [1, 50, 99]).round(2), 'edge mm', np.percentile(np.linalg.norm(VF[e[:, 0]]-VF[e[:, 1]], axis=1)*1000, [1, 50, 99]).round(1))
