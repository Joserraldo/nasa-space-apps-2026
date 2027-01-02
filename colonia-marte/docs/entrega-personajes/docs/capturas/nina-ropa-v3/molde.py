"""What the trousers fall on: her body under the clothes and her boots, as the builder has them.
blender -b --disable-autoexec <SpaceAdventureKit.blend> -P molde.py -- <human_base_meshes_bundle.blend> <nina_juego.npz> <out folder> <cuerpo_nina.npz>      writes cuerpo.npz"""
import os, numpy as np
_r = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'personaje-v4', 'tela_real.py'); _q = open(_r, encoding='utf8').read(); __file__ = _r; exec(compile(_q[:_q.index('def tela(n, P, F, pin')], _r, 'exec'))
def tri(F): return np.array([list(f)+[f[-1]]*(4-len(f)) for f in F])
bv = np.array([v.co for v in za.data.vertices]); np.savez(SAL+'/cuerpo.npz', P=P1, F=tri(F1_), W=W1, N=N1, bota=bv, botaF=tri([list(p.vertices) for p in za.data.polygons]), H=np.array(H)); print('BODY', len(P1), P1.min(0).round(3), P1.max(0).round(3), 'BOOT top', bv[:, 2].max().round(3))
for z in (.10, .125, .15, .165): q = bv[(bv[:, 0] > 0) & (np.abs(bv[:, 2]-z) < .008)]; len(q) and print('boot at', z, 'centre', ((q.max(0)+q.min(0))/2).round(3), 'size', np.ptp(q, 0).round(3))
