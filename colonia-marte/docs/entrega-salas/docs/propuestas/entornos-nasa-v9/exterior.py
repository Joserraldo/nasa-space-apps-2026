"""One building, with the ground, light and hands of ../entornos-nasa-v3. Same arguments as its exterior.py. piezas-hechas.blend, beside the output, keeps the parts that come from it."""
import sys
from pathlib import Path as _P
AQ9 = _P(__file__).resolve().parent; _v3 = AQ9.parent/'entornos-nasa-v3/exterior.py'; _s = _v3.read_text(encoding='utf8'); _a = "exec((AQ3/'lugar.py').read_text(encoding='utf8'))"; assert _s.count(_a) == 1
HECHAS = _P(sys.argv[sys.argv.index('--')+2]).parent/'piezas-hechas.blend'; SON = ['rover', 'nave', 'baliza', 'cajas', 'mastil']
def _trae():
    hacer_ = globals()['hacer']
    def hacer(cuales):
        if 'torre_huerta' not in cuales: return hacer_(cuales)
        if not HECHAS.exists(): hacer_(SON); bpy.data.libraries.write(str(HECHAS), {PROTO[n] for n in SON}, fake_user=True); return
        with bpy.data.libraries.load(str(HECHAS)) as (a, b): b.meshes = list(SON)
        PROTO.update(zip(SON, b.meshes))
    globals()['hacer'] = hacer
_s = _s.replace(_a, "exec((AQ9/'piezas.py').read_text(encoding='utf8')); exec((AQ9/('estudios2.py' if 'estudios2' in arg else 'estudios.py' if 'estudios' in arg else 'lugar.py')).read_text(encoding='utf8'))").replace("exec(compile(_c,", "cambia('; hacer(_LISTA)', '; _trae(); hacer(_LISTA)'); exec(compile(_c,")
__file__ = str(_v3); exec(compile(_s, str(_v3), 'exec'))
