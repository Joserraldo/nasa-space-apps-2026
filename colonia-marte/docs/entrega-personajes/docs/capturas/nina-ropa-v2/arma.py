"""Builds her again with the cloth of simula.py and aprende.py: the builder of personaje-v4 runs untouched, except for the lines named here. Face, hair, hands, colours, bones and names of the pieces come out of the same code.
blender -b --disable-autoexec <SpaceAdventureKit.blend> -P arma.py -- <human_base_meshes_bundle.blend> <nina_juego.npz> <out folder> <cuerpo_nina.npz>      reads in the out folder ropa.npz and pose_*.npz, already the new ones"""
import os, sys
_v4 = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'personaje-v4', 'exploradora.py'); _t = open(_v4, encoding='utf8').read()
RODILLA = float(os.environ.get('RODILLA', -.012))                               # metres from the joint to the middle of the knee pad
CAMBIOS = [
    ("the stripe down the side ended in a point at the knee: it goes on to the boot", "fu = np.minimum((np.abs(bj[:, 0])-np.interp(z, [.17, .30, .45, .60], [J['pieD'].x, J['piernaD'].x, .055, .05]))*100, (z-.288)*100)", "fu = (np.abs(bj[:, 0])-np.interp(z, [.17, .30, .45, .60], [J['pieD'].x, J['piernaD'].x, .055, .05]))*100"),
    ("the knee pad was sewn over the thigh: bent, it has to be on the point of the knee", "parche('Rodilla', V3((k[0], k[1], k[2]+.004))", f"parche('Rodilla', V3((k[0], k[1], k[2]+({RODILLA})))"),
    ("its lower corners fell into a fold of the cloth and came out as a spike: it is laid on the cloth without its small folds, it is a hair narrower, as the leg is there, and its side goes straight into the cloth, so that no fold nibbles the edge", ".0300, .0370, 'Refuerzo', .0072, JT, forma=3.2, borde=.09,", ".0275, .0360, 'Refuerzo', .0052, arbol(relax(PJ.copy(), FJ, 14), FJ), forma=3.2, canto=True, filo=-.0060,"),
    ("bent, the cloth came up through the knee pad: it lies deeper under it", "exec(compile(open(AQUI+'/costura.py', encoding='utf8').read(), 'costura.py', 'exec'))", "exec(compile(open(AQUI+'/costura.py', encoding='utf8').read().replace(\"(('Rodilla', 'Bolsillo', 'Tapa'), .0012)\", \"(('Rodilla',), .0052), (('Bolsillo', 'Tapa'), .0012)\"), 'costura.py', 'exec'))"),
    ("folds of less than half a millimetre weigh in the file and are not seen", "data.foreach_set('vector', yy_(DV[:, i]))", "data.foreach_set('vector', yy_(DV[:, i] if 'NPiel' not in MS else corta_(DV[:, i], i)))"),
]
_t = '''def corta_(d, i):                                                  # only on the cloth; on the skin these same slots keep the closed eye and the lips, and stay as they are
    d = d.copy(); m = tela_v; x = d[m]; l = np.linalg.norm(x, axis=1, keepdims=True); d[m] = np.round(x*np.clip((l-.0004)/.0006, 0, 1), 4) if i < 3 else np.round(x*np.clip((l-.03)/.04, 0, 1)*64)/64; return d
'''+_t
CAMBIOS.append(("which points are cloth", "yy_ = lambda v: np.c_", "tela_v = np.zeros(len(VS), bool); [tela_v.__setitem__(list(f), True) for f, k in zip(FS, MI) if MS[k] in ('Campera', 'Cargo', 'Correa', 'Cano', 'Refuerzo', 'Luna', 'Punto')]\nyy_ = lambda v: np.c_"))
if os.environ.get('PUESTA'): CAMBIOS.append(("only asked for the jacket as it lies under the straps, for tela.py", "WC = relax(WC, FC, 4); WC /= WC.sum(1, keepdims=True)", "WC = relax(WC, FC, 4); WC /= WC.sum(1, keepdims=True); np.savez(SAL+'/campera-puesta.npz', r=PC_, w=WC); print('DONE jacket'); sys.exit()"))
for porque, viejo, nuevo in CAMBIOS: assert _t.count(viejo) == 1, porque; _t = _t.replace(viejo, nuevo); print('CHANGE', porque)
__file__ = _v4; exec(compile(_t, _v4, 'exec'))
