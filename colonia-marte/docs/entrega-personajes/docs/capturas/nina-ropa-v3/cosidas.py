# Runs inside exploradora.py, before the trousers become a part. What is sewn on them has no shape of its own: each of its points is a place on the net (column and ring) and a height over it, so it goes wherever the cloth goes, with the same shares of bone and the same folds.
RED = np.load(SAL+'/red.npz'); LEG_, TOR_ = RED['pierna'], RED['torso']; NC_ = int(RED['N']); COSIDAS = []
def franja_():                                                     # centimetres round the leg from the line of its outer side, for the stripe: it is that line, from waist to hem
    o = np.full(len(PJ), 9.); paso = lambda a, b: np.linalg.norm(PJ[a]-PJ[b], axis=-1)*100
    for filas, cs in ((LEG_[0], (0,)), (LEG_[1], (0,)), (TOR_, [int(np.flatnonzero(TOR_[0] == LEG_[l, -1, 0])[0]) for l in (0, 1)])):
        for c in cs:
            o[filas[:, c]] = 0
            for g in (1, -1):
                d = np.zeros(len(filas))
                for k in range(1, 7): a, b = filas[:, (c+g*(k-1)) % filas.shape[1]], filas[:, (c+g*k) % filas.shape[1]]; d = d+paso(a, b); o[b] = np.minimum(o[b], d)
    return o
def en_red(l, c, r):                                               # four points of the net and their shares, for column c and ring r with fractions
    c0, r0 = int(np.floor(c)), int(np.clip(np.floor(r), 0, LEG_.shape[1]-2)); u, v = c-c0, r-r0; return [LEG_[l, r0, c0 % NC_], LEG_[l, r0, (c0+1) % NC_], LEG_[l, r0+1, (c0+1) % NC_], LEG_[l, r0+1, c0 % NC_]], [(1-u)*(1-v), u*(1-v), u*v, (1-u)*v]
def cose_(P, N_, q, w, h): n = np.einsum('vk,vki->vi', w, N_[q]); n /= np.linalg.norm(n, axis=1, keepdims=True); return np.einsum('vk,vki->vi', w, P[q])+n*h[:, None], n
def cosida(n, l, col, z, a, b, m, alto, xs, ys, surco=None):        # centre: column and height; a x b half sizes along the cloth, metres
    col_ = PJ[LEG_[l, :, int(round(col)) % NC_]]; largo = np.r_[0, np.cumsum(np.linalg.norm(np.diff(col_, axis=0), axis=1))]; s0 = np.interp(z, col_[:, 2], largo); rc = int(round(np.interp(z, col_[:, 2], np.arange(len(col_))))); k = np.arange(-4, 5); an = LEG_[l, rc][(int(round(col))+k) % NC_]; ancho = np.linalg.norm(np.diff(PJ[an], axis=0), axis=1).mean(); q, w, h = [], [], []
    for y in ys:
        for x in xs:
            e = max(abs(x), abs(y)); i, j = en_red(l, col+x*np.sqrt(1-.35*y*y)*a/ancho, np.interp(s0+y*np.sqrt(1-.35*x*x)*b, largo, np.arange(len(largo)))); q.append(i); w.append(j); h.append(np.interp(e, [0, .80, .93, .985, 1], [alto*1.05, alto, alto*.86, alto*.45, -.0016])-(surco or 0)*max(0, 1-abs(abs(y)-.36)/.05)*(e < .9))
    q, w, h = np.array(q), np.array(w), np.array(h); co, _ = cose_(PJ, normals(PJ, FJ)[0]*SIG_, q, w, h); k = len(xs); part(n, co, [(i*k+j, i*k+j+1, (i+1)*k+j+1, (i+1)*k+j) for i in range(len(ys)-1) for j in range(k-1)], m, np.einsum('vk,vkj->vj', w, R_['pantalon|w'][q])); COSIDAS.append((n, q, w, h))
SIG_ = np.sign((normals(PJ, FJ)[0]*(PJ-bj)).sum()); XS_ = [-1, -.985, -.93, -.80, -.42, 0, .42, .80, .93, .985, 1]; YS_ = [-1, -.985, -.93, -.80, -.60, -.41, -.36, -.31, 0, .31, .36, .41, .60, .80, .93, .985, 1]; YC_ = [-1, -.985, -.93, -.80, -.4, 0, .4, .80, .93, .985, 1]
def recose_():                                                     # on the finished cloth, at the very end
    global nn
    cu = {}; a0 = tr_['Pantalon'][0][0]; N_ = norm_tela()
    for n, q, w, h in COSIDAS:
        k = cu.get(n, 0); cu[n] = k+1; r0, r1 = tr_[n][k]; q = q+a0; VS[r0:r1], no = cose_(VS, N_, q, w, h); D_ = np.einsum('vk,vkij->vij', w, DV[q]); D_[:, :3] += D_[:, 3:]*h[:, None, None]; DV[r0:r1] = D_; WG[r0:r1] = np.einsum('vk,vkj->vj', w, WG[q]); SV[r0:r1] = np.einsum('vk,vk->v', w, SV[q]); fs = [[i-r0 for i in f] for f in FS if r0 <= f[0] < r1]; m = bpy.data.meshes.new('n'); m.from_pydata(VS[r0:r1].tolist(), [], fs); e = np.empty((r1-r0)*3); m.vertices.foreach_get('normal', e); e = e.reshape(-1, 3); nn[r0:r1] = e*np.sign((e*no).sum())
    print('SEWN on the net', cu)
