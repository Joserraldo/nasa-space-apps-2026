"""Her builder again, now with trousers on a net of their own (red.py) and everything sewn on them tied to that net (cosidas.py). The changes of nina-ropa-v2/arma.py that are still needed are taken from there.
blender -b --disable-autoexec <SpaceAdventureKit.blend> -P arma.py -- <human_base_meshes_bundle.blend> <nina_juego.npz> <out folder> <cuerpo_nina.npz>      reads in the out folder ropa.npz, red.npz and pose_*.npz"""
import os, sys
_A = os.path.dirname(os.path.abspath(__file__)); _2 = os.path.join(_A, '..', 'nina-ropa-v2', 'arma.py'); _s = open(_2, encoding='utf8').read(); __file__ = _2; exec(compile(_s[:_s.index('for porque, viejo, nuevo in CAMBIOS')], _2, 'exec'))
CAMBIOS = [c for c in CAMBIOS if not c[0].startswith(('the stripe', 'the knee pad', 'its lower corners', 'bent, the cloth'))]
def costura_():
    t = open(AQUI+'/costura.py', encoding='utf8').read()
    for a, b in (("if not sel(f): nf.append(f); nm.append(m)", "if not sel(f): nf.append(f); (tela_[f[0]] and propias.add(len(nf)-1)); nm.append(m)"),              # the trousers are not divided: their squares are already the right size
                 ("dividir(lambda f: tela_[f[0]])", "PANT_ = slice(*tr_['Pantalon'][0]); dividir(lambda f: CAMP[f[0]] > 0)"),
                 ("mueve = es & ~orilla", "mueve = es & ~orilla; mueve[PANT_] = False"),                                                                             # nor smoothed: they come out of the cloth as they are
                 (", (('Rodilla', 'Bolsillo', 'Tapa'), .0012))", ")"),
                 ("bpy.data.objects.remove(ob); mats_", "recose_(); bpy.data.objects.remove(ob); mats_")): assert t.count(a) == 1, a; t = t.replace(a, b)
    return t
_i, _j = _t.index("k = np.array(J['pierna'+q]); parche('Rodilla'"), _t.index("# ---- life support on her back")
_t = _t[:_i]+"""l_q = 0 if s < 0 else 1; cosida('Rodilla', l_q, NC_/4, J['pierna'+q].z+RODILLA, .0300, .0370, 'Refuerzo', .0050, XS_, YS_, surco=.0016)
    if s > 0: cosida('Bolsillo', l_q, 0, J['muslo'+q].z-.112, .0300, .0350, 'Cargo', .0070, XS_, YC_); cosida('Tapa', l_q, 0, J['muslo'+q].z-.0875, .0325, .0125, 'Refuerzo', .0100, XS_, YC_)
"""+_t[_j:]
CAMBIOS += [("the trousers come with their net", "part('Pantalon', PJ, FJ, 'Cargo', R_['pantalon|w'], tono=np.c_[np.full(len(z), -9.), fu, lat])", "exec(compile(open(COS_, encoding='utf8').read(), 'cosidas.py', 'exec')); part('Pantalon', PJ, FJ, 'Cargo', R_['pantalon|w'], tono=np.c_[np.full(len(z), -9.), np.full(len(z), 9.), franja_()])"),
            ("the sewing of the trousers changes", "exec(compile(open(AQUI+'/costura.py', encoding='utf8').read(), 'costura.py', 'exec'))", "exec(compile(costura_(), 'costura.py', 'exec'))")]
COS_ = os.path.join(_A, 'cosidas.py')
for porque, viejo, nuevo in CAMBIOS: assert _t.count(viejo) == 1, porque; _t = _t.replace(viejo, nuevo); print('CHANGE', porque)
__file__ = _v4; exec(compile(_t, _v4, 'exec'))
