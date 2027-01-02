"""Layer 4, the whole body: who takes part in each gesture, what jumps from one frame to the next, feet that turn while they carry her, and where her weight falls.   python cuerpo_entero.py <juego.json>"""
import sys, numpy as np; from scipy.spatial.transform import Rotation as R
import mide as M
I, X0 = M.I, M.X0; PARTES = ('cadera', 'cintura', 'pecho', 'cuello', 'cabeza', 'hombroI', 'brazoI', 'anteI', 'hombroD', 'brazoD', 'anteD', 'manoD')
# share of the mass and middle of each piece (Winter, adults: her own are not known)
MASA = [('cadera', 'cintura', .142, .5), ('cintura', 'cuello', .355, .5), ('cabeza', 'pelo', .081, .6)]+[(a+l, b+l, m, c) for l in 'ID' for a, b, m, c in (('brazo', 'ante', .028, .436), ('ante', 'mano', .022, .6), ('muslo', 'pierna', .1, .433), ('pierna', 'pie', .0465, .433), ('pie', 'punta', .0145, .5))]
def masa(l): return sum(m*(l[:, I[a]]*(1-c)+l[:, I[b]]*c) for a, b, m, c in MASA)/sum(m for *_, m, _ in MASA)
if __name__ == '__main__':
    for c, F in M.G['casos'].items():
        if not isinstance(F, list): continue
        F, g, l = M.serie(c); pos = np.array([f['pos'] for f in F]); ru = np.array([f['rumbo'] for f in F]); v = np.r_[0, np.linalg.norm(np.diff(pos[:, [0, 2]], axis=0), axis=1)]*60; vuela = np.array([[p[1] for p in f['pies']] for f in F]) > 0
        print(f'\n== {c}'); salto = []
        for h in M.N:
            if h[0] in 'dpgmc' and h[:2] in ('d0', 'd1', 'd2', 'd3', 'p0', 'p1', 'p2', 'gi', 'mo', 'co', 'ce') or 'parp' in h or h in ('mandibula', 'pelo'): continue
            q = R.from_quat(g[:, I[h]]); w = np.degrees((q[:-1].inv()*q[1:]).magnitude()); k = w.argmax(); salto.append((w[k], h, k+1, w[max(0, k-1)], w[min(len(w)-1, k+1)]))
        print('  turns in one frame, degrees (frame; before, after):', ', '.join(f'{h} {a:.0f} ({k}; {b:.0f}, {d:.0f})' for a, h, k, b, d in sorted(salto, reverse=True)[:5]))
        for s, lado in enumerate('ID'):
            p = np.array([f['pies'][s] for f in F]); q = ~vuela[:, s]; q = q[1:] & q[:-1]; dr = np.degrees(np.abs((np.diff(p[:, 0])+np.pi) % (2*np.pi)-np.pi)); print(f'  foot {lado} carrying her turns on the floor {dr[q].sum():.0f} degrees in all, {dr[q].max():.1f} at most in a frame')
        # still, both feet down: her weight against the soles, in her own frame (ahead is -z)
        q = (v < .02) & ~vuela.any(1)
        if q.sum() > 10:
            cm = masa(l); R_ = np.c_[np.cos(ru), np.sin(ru)]; z = []
            for s in (0, 1): d = np.array([[f['pies'][s][2]-f['pos'][0], f['pies'][s][4]-f['pos'][2]] for f in F]); z.append(d[:, 0]*np.sin(ru)+d[:, 1]*np.cos(ru))
            z = np.array(z); punta, talon = z.min(0)-.14, z.max(0)+.055; fuera = np.maximum(punta-cm[:, 2], cm[:, 2]-talon)[q]*100; print(f'  standing with both feet down {q.sum()/60:.1f} s: her weight is {-fuera.max():.1f} cm inside the soles at worst (minus: outside, she would fall)')
            g0 = {h: R.from_quat(g[q][:, I[h]]) for h in PARTES}; w = {h: np.degrees((r*r.mean().inv()).magnitude()) for h, r in g0.items()}; print('  while she stands, degrees each part moves round its middle (half the time more than):', ', '.join(f'{h} {np.percentile(x, 50):.0f}' for h, x in w.items()))
