"""Puts Tess together for the game: light garments with the folds of the fine ones baked as relief, one picture for everything small, the body only where it is seen, bones and weights.
blender -b tess-huesos.blend -P termina.py -- <folder>      after liviana.py and pinta.py; writes tess-juego.blend (meshes Piel, Ojos, Cosas, Pantalon, Sueter, Franela) and their pictures"""
import bpy, bmesh, sys, time, numpy as np; from pathlib import Path; AQ = Path(__file__).resolve().parent; sys.path.insert(0, str(AQ)); from mueve import *; from mathutils.bvhtree import BVHTree as BT
S = sys.argv[sys.argv.index('--')+1]; sc = bpy.context.scene; ob = bpy.data.objects; R = ob['Huesos']; t0 = time.time(); src = (AQ/'liviana.py').read_text(encoding='utf8'); exec(src[src.index('ATLAS = {'):].split('\n')[0]); cue = ob['Cuerpo entero']
nom_ = lambda o: o.name.split('.')[0]; NADA = ('Pantalon', 'Camisa', 'Camisa atada', 'Manga de la camisa', 'Cuello de la camisa', 'Cuello', 'Puno', 'Puno de la camisa', 'Tapeta', 'Rodillera', 'Remiendo', 'Bolsillo de atras', 'Bolsillo de adelante')
def borra(o): bpy.data.objects.remove(o)
viejo = ob['Pantalon']; VP = BT.FromPolygons([tuple(v.co) for v in viejo.data.vertices], [tuple(p.vertices) for p in viejo.data.polygons])
for o in list(sc.objects):
    if o.type in ('LIGHT', 'CAMERA') or o.type == 'MESH' and (nom_(o).startswith('Fondo') or nom_(o) in NADA or any(m and m.name.startswith('Boton') for m in o.data.materials)): o is not viejo and borra(o)
borra(viejo)
# ---- garments
def malla(n, D, F, fina=False):
    i = D['id']; u, inv = np.unique(i[F], return_inverse=True); inv = inv.reshape(F.shape); C = [[int(x) for k, x in enumerate(f) if x not in f[:k]] for f in inv]; me = bpy.data.meshes.new(n); me.from_pydata(D['X'][u].tolist(), [], C); x0, z0, k, W, H = ATLAS[n.split('-')[0].lower()]; l = me.uv_layers.new(name='UVMap'); uv = []
    for f, c in zip(F, inv): uv += [D['UV'][f[a]] for a in range(4) if c[a] not in c[:a]]
    uv = (np.array(uv)-[x0, z0])*k/[W, H]; l.data.foreach_set('uv', uv.astype('f4').ravel()); me.shade_smooth(); me.update(); at = me.attributes.new('crudo', 'INT', 'POINT'); at.data.foreach_set('value', u.astype('i4')); o = ob.new(n, me); sc.collection.objects.link(o); return o, u
G = {}
for n in ('Pantalon', 'Sueter', 'Franela'):
    D = dict(np.load(f'{S}/{n.lower()}-juego.npz')); alto, _ = malla(n+'-alto', D, D['FA']); bajo, u = malla(n, D, D['F']); m = alto.modifiers.new('S', 'SUBSURF'); m.levels = m.render_levels = 1; G[n] = (alto, bajo, D, u)
E_ = lambda o: [e.vertices[:] for e in o.data.edges]; brazo = lambda w: sum(x for k, x in w.items() if k[:-1] in ('brazo', 'ante', 'mano') or k[0] in 'dp' and k[1].isdigit())
pa = G['Pantalon'][1]; X = np.array([v.co for v in pa.data.vertices]); M, N = copia_pesos(pa, cue, np.where(np.abs(X[:, 0]) < .0015, 0, np.sign(X[:, 0])), solo=lambda w: brazo(w) < .1); M = suaviza_pesos(M, E_(pa), 7); k = np.array([1-ss(.200, .225, z) for z in X[:, 2]])
for l, sg in (('I', 1), ('D', -1)): q = X[:, 0]*sg > 0; T_ = np.zeros(len(N)); T_[N.index('pierna'+l)] = 1; M[q] = M[q]*(1-k[q])[:, None]+T_*k[q][:, None]
import os
def aprende(o, n, M, N):                                                        # keeps the copied weights for ajusta.py, and uses what it learned from the cloth if it is there and of the same net
    cr = np.empty(len(o.data.vertices), 'i4'); o.data.attributes['crudo'].data.foreach_get('value', cr); nb = np.load(f'{S}/patron-{n}.npz')['V0'].shape[0]; K = KDTree(len(cr)); [K.insert(o.data.vertices[i].co, i) for i in np.flatnonzero(cr < nb)]; K.balance(); de = np.array([i if cr[i] < nb else K.find(o.data.vertices[i].co)[1] for i in range(len(cr))]); np.savez(f'{S}/copia-{n}.npz', X=np.array([v.co for v in o.data.vertices]), propio=cr < nb, crudo=cr[de], M=M, nombres=N, E=np.array([e.vertices[:] for e in o.data.edges]))
    f = f'{S}/pesos-{n}.npz'
    if os.path.exists(f):
        D = np.load(f, allow_pickle=True)
        if len(D['M']) == len(cr): print('LEARNED weights for', n); return D['M'], [str(x) for x in D['nombres']]
    return M, N
M, N = aprende(pa, 'pantalon', M, N); Mp = escribe_pesos(pa, M, N); Np = N; Xp = X
su = G['Sueter'][1]; X = np.array([v.co for v in su.data.vertices]); DS = np.load(S+'/patron-sueter.npz'); bz = np.zeros(len(G['Sueter'][2]['X'])); bz[:len(DS['brazo'])] = DS['brazo']; zo = G['Sueter'][2]['zona']; u = G['Sueter'][3]; es = bz[u] != 0; r0 = np.array([ob['Huesos'].data.bones['brazo'+('I' if x > 0 else 'D')].head_local for x in X[:, 0]]); manga = es | ((np.abs(X[:, 0]) > .165) & (X[:, 2] < 1.15)); lejos = np.linalg.norm(X-r0, axis=1)
M1, N1 = copia_pesos(su, cue, solo=lambda w: brazo(w) < .25); M2, N2 = copia_pesos(su, cue, np.sign(X[:, 0]), solo=lambda w: brazo(w) > .55); N = sorted(set(N1) | set(N2)); M = np.zeros((len(X), len(N)))
for A, Q_, q in ((M1, N1, ~manga), (M2, N2, manga)): M[np.ix_(q, [N.index(n) for n in Q_])] = A[q]
M = suaviza_pesos(M, E_(su), 15); M, N = aprende(su, 'sueter', M, N); escribe_pesos(su, M, N)
fr = G['Franela'][1]; X = np.array([v.co for v in fr.data.vertices]); K = KDTree(len(Xp)); [K.insert(p, i) for i, p in enumerate(Xp)]; K.balance(); KZ = .908; extra = ['faldon', 'puntas']; N = sorted(set(Np) | {'cadera'})+extra; M = np.zeros((len(X), len(N))); pz = np.full(len(G['Franela'][2]['X']), 9); DF = np.load(S+'/patron-franela.npz'); pz[:len(DF['pieza'])] = DF['pieza']; fil = np.full(len(pz), 99); fil[:len(DF['fila'])] = DF['fila']; u = G['Franela'][3]; pz, fil = pz[u], fil[u]
for i, p in enumerate(X):
    baja = KZ-p[2]
    if pz[i] in (2, 3) and fil[i] >= 58 and p[2] < KZ-.004: k = ss(.0, .05, baja); M[i, N.index('puntas')] = k; M[i, N.index('cadera')] = 1-k; continue
    w = np.zeros(len(N)); s = 0
    for _, j, r in K.find_n(p, 4): g = 1/(r+.004); w[[N.index(n) for n in Np]] += Mp[j]*g; s += g
    w /= s; atras = ss(.02, .07, p[1]); k = ss(-.012, .040, baja); w *= k; w[N.index('cadera')] += 1-k; f = atras*ss(.02, .14, baja)*.80*(abs(p[0]) < .125); w *= 1-f; w[N.index('faldon')] += f; M[i] = w
M = suaviza_pesos(M, E_(fr), 3)
bpy.context.view_layer.objects.active = R; bpy.ops.object.mode_set(mode='EDIT'); e = R.data.edit_bones
for n, h, t in (('faldon', (0, .062, .905), (0, .075, .70)), ('puntas', (0, -.135, .905), (0, -.130, .76))): b = e.new(n); b.head, b.tail = h, t; b.parent = e['cadera']
bpy.ops.object.mode_set(mode='OBJECT'); escribe_pesos(fr, M, N)
# ---- the small things move a little, to rest on the new trousers
VN = BT.FromPolygons([tuple(p) for p in Xp], [tuple(p.vertices) for p in pa.data.polygons]); RAD = {}
for s in (-1, 1):
    O_ = np.zeros((2, 30, 72))
    for k in range(30):
        z = .470+.01*k; c = V((s*.080, -.018, z))
        for m in range(72):
            a = 2*pi*m/72; d = V((s*sin(a), -cos(a), 0)); L_ = min(.2, abs(c.x)/max(1e-3, -s*d.x)*.98) if s*d.x < -.05 else .2
            for t, B_ in enumerate((VP, VN)): h = B_.ray_cast(c+d*L_, -d, L_)[0]; O_[t, k, m] = (h-c).length if h else np.nan
    for t in (0, 1):
        for k in range(30): v = O_[t, k]; ok = ~np.isnan(v); O_[t, k] = np.interp(np.arange(72), np.arange(72)[ok], v[ok], period=72)
        A = O_[t]; A = np.max([np.roll(np.roll(A, i, 1), j, 0) for i in (-1, 0, 1) for j in (-1, 0, 1)], 0)
        for _ in range(10): A = (np.roll(A, 1, 1)+2*A+np.roll(A, -1, 1))/4; A[1:-1] = (A[:-2]+2*A[1:-1]+A[2:])/4
        O_[t] = A
    RAD[s] = O_[1]-O_[0]
import cabeza; cabeza.rehace(ob['Cuerpo'])
MUS = ('Funda', 'Funda, bolsillos', 'Correa de pierna', 'Bolsillo', 'Tapa'); cosas = [o for o in sc.objects if o.type == 'MESH' and o not in (cue, ob['Cuerpo']) and nom_(o)[:8] not in ('Pantalon', 'Sueter', 'Franela', 'Sueter-a') and not o.name.endswith('-alto')]; LUG = {}
for o in cosas:
    c = sum((v.co for v in o.data.vertices), V())/len(o.data.vertices); s = 1 if c.x > 0 else -1; z = c.z
    if .48 < z < .78 and abs(c.x) < .235:
        LUG[o.name] = 'muslo'+('I' if s > 0 else 'D'); D_ = RAD[s]
        def dl(p): a = atan2(s*(p.x-s*.080), -(p.y+.018)) % (2*pi); return D_[max(0, min(29, round((p.z-.470)/.01))), int(a/(2*pi)*72) % 72]
        if nom_(o) in MUS: m = [dl(v.co) for v in o.data.vertices]
        else: m = [dl(c)]*len(o.data.vertices)
        for v, x in zip(o.data.vertices, m): d = V((v.co.x-s*.080, v.co.y+.018, 0)).normalized() if nom_(o) in MUS else V((c.x-s*.080, c.y+.018, 0)).normalized(); v.co += d*(x+.0006)
    elif z < .22: LUG[o.name] = 'bota'+('I' if s > 0 else 'D')
    elif z > 1.3: LUG[o.name] = 'cabeza'
    elif abs(c.x) > .2: LUG[o.name] = 'ante'+('I' if s > 0 else 'D')
    else: LUG[o.name] = 'cadera'
for o in cosas:
    if nom_(o) == 'Placa' and LUG.get(o.name) == 'musloD': c = sum((v.co for v in o.data.vertices), V())/len(o.data.vertices); d = V((c.x+.080, c.y+.018, 0)).normalized(); [setattr(v, 'co', v.co+d*.0026) for v in o.data.vertices]      # the buckles stood inside their strap
GR = {'funda': [o for o in cosas if LUG.get(o.name) == 'musloD' and nom_(o) != 'Correa de pierna' and nom_(o) != 'Placa'], 'medidor': [o for o in cosas if LUG.get(o.name) == 'musloI']}       # each set comes to rest on the cloth as one thing
for n, L_ in GR.items():
    P_ = [v.co for o in L_ if nom_(o) in ('Funda', 'Bolsillo') for v in o.data.vertices]; h = sorted((lambda q: (p-q[0]).dot(q[1]))(VN.find_nearest(p)) for p in P_); c = sum(P_, V())/len(P_); s = 1 if c.x > 0 else -1; d = V((c.x-s*.080, c.y+.018, 0)).normalized(); m = h[len(h)//8]-.0010; [setattr(v, 'co', v.co-d*m) for o in L_ for v in o.data.vertices]; print('RESTS', n, 'was off the cloth mm', round(h[len(h)//8]*1000, 1), 'middle', round(h[len(h)//2]*1000, 1))
print('THINGS', {k: sum(v == k for v in LUG.values()) for k in set(LUG.values())}, '| trousers moved them mm', round(float(np.abs(RAD[1]).mean())*1000, 1), round(float(np.abs(RAD[-1]).mean())*1000, 1), '|', round(time.time()-t0), 's', flush=True)
import json; json.dump(LUG, open(S+'/lugares.json', 'w')); sc['cosas'] = json.dumps([o.name for o in cosas]); bpy.ops.wm.save_as_mainfile(filepath=S+'/tess-armada.blend', compress=True); print('SAVED', round(time.time()-t0), 's')
