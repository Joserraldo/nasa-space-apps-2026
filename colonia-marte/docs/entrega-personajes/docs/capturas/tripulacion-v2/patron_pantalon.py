"""The pattern of the trousers, in metres: two fronts and two backs, each flat with its curve for the seat, and where each point starts round the body. A straight leg that falls over the boot and touches nothing at the hem, so nothing can crumple there.
python patron_pantalon.py <folder>      needs pantalon-datos.npz (the body and the boots); writes patron-pantalon.npz for suelta.py"""
import sys, numpy as np; from scipy.spatial import ConvexHull
S = sys.argv[1]; D = np.load(S+'/pantalon-datos.npz'); PB = np.r_[D['P'], D['P2']]; ss = lambda a, b, x: (lambda t: t*t*(3-2*t))(np.clip((x-a)/(b-a), 0, 1))
ZT, ZH, CAE, PASO = .936, .172, .438, .0080                                     # waist, hem, width round the hem, size of the net
m = (np.abs(D['P'][:, 0]) < .004) & (D['P'][:, 2] < .85); ZC = float(D['P'][m][:, 2].min())-.020; NZ = round((ZT-ZH)/PASO); zj = np.linspace(ZT, ZH, NZ+1); JC = int(np.argmin(np.abs(zj-ZC))); ZC = zj[JC]; NU = 32; FI = np.linspace(0, 2*np.pi, 181)[:-1]
def corte(z, s=0):                                                              # outline of a slice: its length, its middle and how far it is all round
    P = PB[(np.abs(PB[:, 2]-z) < .008) & ((s*PB[:, 0] > 0) if s else True)][:, :2]; h = P[ConvexHull(P).vertices]; c = (h.min(0)+h.max(0))/2; L = np.linalg.norm(h-np.roll(h, -1, 0), axis=1).sum(); d = np.stack([np.cos(FI), np.sin(FI)], -1); n = np.roll(h, -1, 0)-h; nn = np.stack([n[:, 1], -n[:, 0]], -1); nn /= np.linalg.norm(nn, axis=1)[:, None]; b = ((h-c)*nn).sum(1); t = d@nn.T; return L, c, np.where(t > 1e-6, b/np.maximum(t, 1e-6), 9).min(1)
HI = [corte(z) for z in zj[:JC+1]]; PI = {s: [corte(max(z, .215), s) for z in zj] for s in (-1, 1)}; muslo = PI[1][JC][0]+.030
LP = np.array([max(PI[1][j][0]+.034, muslo+(CAE-muslo)*ss(ZC, .36, zj[j]) if zj[j] < ZC else muslo) for j in range(NZ+1)])
for _ in range(6): LP = np.r_[LP[0], (LP[:-2]+2*LP[1:-1]+LP[2:])/4, LP[-1]]
cua = np.array([HI[min(j, JC)][0] for j in range(NZ+1)])/4+.0055; cua[0:3] = [HI[j][0]/4+.0045 for j in range(3)]
for _ in range(4): cua = np.r_[cua[0], (cua[:-2]+2*cua[1:-1]+cua[2:])/4, cua[-1]]
def ancho(j, f):                                                                # a quarter of the hips, and the hook of the seat as it comes to the legs
    q, p = cua[j]*(.965 if f == 0 else 1.035), LP[j]*(.47 if f == 0 else .53)
    if j >= JC: return p
    t = (zj[j]-ZC)/(.075 if f == 0 else .115); return q+(LP[JC]*(.47 if f == 0 else .53)-cua[JC]*(.965 if f == 0 else 1.035))*max(0, 1-t)**2.1
AN = np.array([[ancho(j, f) for j in range(NZ+1)] for f in (0, 1)]); u = np.arange(NU+1)/NU; V0, VF, UV, F, PZ = [], [], [], [], []; I_ = {}; n = 0
for s, sg in ((0, -1), (1, 1)):
    for f in (0, 1):
        g = np.arange(n, n+(NU+1)*(NZ+1)).reshape(NZ+1, NU+1); I_[s, f] = g; n += g.size; F += [(a, b, c, d) if (sg > 0) == (f == 0) else (d, c, b, a) for a, b, c, d in zip(g[:-1, :-1].ravel(), g[:-1, 1:].ravel(), g[1:, 1:].ravel(), g[1:, :-1].ravel())]
        for j in range(NZ+1):
            alto = zj[j]+(.012 if f else -.012)*u**2*ss(ZC-.02, ZC+.13, zj[j]); fl = np.stack([u*AN[f, j], np.broadcast_to(alto, u.shape)], -1); fr = -1 if f == 0 else 1     # the back is longer in the middle: the seat needs it
            if j < JC: _, c, r = HI[j]; a = fr*u*np.pi/2; h = .008
            else: _, c, r = PI[sg][j]; a = fr*u*np.pi; h = max(.006, AN[:, j].sum()/(2*np.pi)-r.mean())
            ang = a if sg > 0 else np.pi-a; rr = np.interp(ang % (2*np.pi), np.r_[FI, 2*np.pi], np.r_[r, r[0]])+h
            if j < 2: rr += .0050-h
            q = np.stack([c[0]+np.cos(ang)*rr, c[1]+np.sin(ang)*rr, np.full(NU+1, zj[j])], -1)
            if j >= JC: q[:, 0] = sg*np.maximum(.0035, sg*q[:, 0])
            V0.append(q); k = (s*2+f)*.34; VF.append(np.stack([fl[:, 0]*sg*(1 if f == 0 else -1)+k*2, np.zeros(NU+1), fl[:, 1]], -1)); UV.append(fl+[k, 0]); PZ += [s*2+f]*(NU+1)
V0, VF, UV = map(np.concatenate, (V0, VF, UV)); CO = []; cose = lambda a, b: CO.extend(zip(a, b))
for s in (0, 1): cose(I_[s, 0][:, 0], I_[s, 1][:, 0]); cose(I_[s, 0][JC:, NU], I_[s, 1][JC:, NU])                                   # the sides; between the legs
for f in (0, 1): cose(I_[0, f][:JC+1, NU], I_[1, f][:JC+1, NU])                                                                   # down the middle
CO = np.array(CO); mid = (V0[CO[:, 0]]+V0[CO[:, 1]])/2; k = np.abs(mid[:, 0]) < .006; fila = np.tile(np.repeat(np.arange(NZ+1), NU+1), 4); V0[CO[:, 0]], V0[CO[:, 1]] = mid, mid
pin = np.where(fila <= 1, 1., np.where(fila == 2, .5, 0.)); bo = np.load(S+'/botas.npz'); dob = fila >= NZ-4      # where the trousers meet the boot: the turned hem goes round its collar, two millimetres off, and moves with it
for l, sg in (('I', 1), ('D', -1)):
    b = bo[l][bo[l][:, 2] > .155]; c = (b.max(0)+b.min(0))[:2]/2; rb, ab = np.hypot(*(b[:, :2]-c).T), np.arctan2(b[:, 1]-c[1], b[:, 0]-c[0]); q = np.flatnonzero((fila >= NZ-9) & (V0[:, 0]*sg > 0)); d = V0[q, :2]-c; a = np.arctan2(d[:, 1], d[:, 0]); r = np.array([rb[np.abs((ab-x+np.pi) % (2*np.pi)-np.pi) < .25].max() for x in a])+.0032; k = ss(NZ-9, NZ-4, fila[q].astype(float)); r = np.hypot(d[:, 0], d[:, 1])*(1-k)+r*k; V0[q, :2] = c+np.stack([np.cos(a), np.sin(a)], -1)*r[:, None]
pin = np.where(dob, 1., pin); pin = np.where(fila == NZ-5, .5, pin); pierna = np.where(dob | (fila == NZ-5), np.sign(V0[:, 0]), 0); np.savez(S+'/patron-pantalon.npz', V0=V0, VF=VF, UV=UV, F=np.array(F), C=CO, pin=pin, pieza=np.array(PZ), zj=zj, AN=AN, JC=JC, NU=NU, NZ=NZ, encoge=np.zeros(len(V0)), pierna=pierna); print('points', len(V0), 'quads', len(F), 'seams', len(CO), '| thigh', round(muslo, 3), 'hem', CAE, 'crotch', round(ZC, 3))
