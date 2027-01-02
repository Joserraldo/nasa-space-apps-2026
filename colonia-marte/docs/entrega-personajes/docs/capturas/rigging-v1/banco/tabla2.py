import json,sys,numpy as np
for a in sys.argv[1:]:
    for c,F in json.load(open(a+'/datos.json')).items():
        print('==',c)
        for z in ('musloI','musloD','piernaI','piernaD','brazoI','brazoD','anteI','anteD'):
            v={m:np.array([f[m][z] for f in F]) for m in('juego','three','repartido')}; k=v['juego'].argmax(); g=F[k]['g'].get(z); print(f"  {z:8s} peor cuadro {F[k]['k']:4d} giro {g} | cm2 juego {v['juego'][k]:5.1f} three {v['three'][k]:5.1f} repartido {v['repartido'][k]:5.1f} | medio {v['juego'].mean():5.1f} {v['three'].mean():5.1f} {v['repartido'].mean():5.1f}")
