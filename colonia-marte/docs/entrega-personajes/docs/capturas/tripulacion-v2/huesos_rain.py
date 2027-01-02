"""Where each deforming bone of Rain is, in the same pose as rain-partes.blend: the joints of Tess come from the studio, not from a guess.
blender -b --disable-autoexec rain_v34.blend -P huesos_rain.py -- <out folder>      writes huesos-def.json. Rain (c) Blender Foundation, CC BY 4.0"""
import sys, json; from pathlib import Path
s = (Path(__file__).resolve().parents[1]/'tripulacion-v1'/'rain_partes.py').read_text(encoding='utf8')
s = s[:s.index('hue = {')]; exec(compile(s, 'pose', 'exec'))
W = r.matrix_world; out = {b.name: dict(h=list(W @ b.head), t=list(W @ b.tail), p=b.parent.name if b.parent else None) for b in r.pose.bones if b.name.startswith('DEF')}
for n in ('FK-Toes.L', 'FK-Toe.L', 'FK-Foot.L', 'FK-Shin.L', 'FK-Thigh.L', 'FK-Hips', 'FK-Head'):
    if n in r.pose.bones: out[n] = dict(h=list(W @ r.pose.bones[n].head), t=list(W @ r.pose.bones[n].tail), p=None)
json.dump(out, open(S+'/huesos-def.json', 'w')); print('BONES', len(out))
