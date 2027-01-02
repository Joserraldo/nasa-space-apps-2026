"""The skeleton of Tess: the joints the girl of the game has, with the same names, at the places the rig of Rain gives.
python esqueleto.py <folder>      reads huesos-def.json, writes esqueleto.json in metres, Blender axes (x to her left, -y ahead, z up)"""
import sys, json; S = sys.argv[1]; D = json.load(open(S+'/huesos-def.json')); h = lambda n: D[n]['h']; t = lambda n: D[n]['t']
J = {'cadera': [0, -.019, .856], 'cintura': [0, -.025, .955], 'pecho': [0, -.029, 1.085], 'cuello': h('DEF-Neck'), 'cabeza': h('DEF-Head'), 'pelo': [0, -.028, 1.58]}
P = {'cadera': None, 'cintura': 'cadera', 'pecho': 'cintura', 'cuello': 'pecho', 'cabeza': 'cuello', 'pelo': 'cabeza'}; C = {'pelo': [0, -.028, 1.66]}
for l, s in (('I', 'L'), ('D', 'R')):                                           # I, izquierda: her left
    for n, q, p in (('muslo', h('DEF-Thigh1.'+s), 'cadera'), ('pierna', h('DEF-Shin1.'+s), 'muslo'+l), ('pie', h('DEF-Foot.'+s), 'pierna'+l), ('punta', h('DEF-Toe.'+s), 'pie'+l), ('hombro', h('DEF-Clavicle.'+s), 'pecho'), ('brazo', h('DEF-Upperarm1.'+s), 'hombro'+l), ('ante', h('DEF-Forearm1.'+s), 'brazo'+l), ('mano', h('DEF-Hand.'+s), 'ante'+l)): J[n+l] = q; P[n+l] = p
    for n in ('ojo', 'parpado'): J[n+l] = h('DEF-Eye.'+s); P[n+l] = 'cabeza'; C[n+l] = t('DEF-Eye.'+s)
    C['punta'+l] = t('DEF-Toe.'+s); C['mano'+l] = t('DEF-Hand.'+s)
    for i, d in enumerate(('Index', 'Middle', 'Ring', 'Pinky')):
        for k in range(3): n = f'd{i}{k}{l}'; J[n] = h(f'DEF-{d}{k+2}.{s}'); P[n] = f'd{i}{k-1}{l}' if k else 'mano'+l; C[n] = t(f'DEF-{d}{k+2}.{s}')
    for k in range(3): n = f'p{k}{l}'; J[n] = h(f'DEF-Thumb{k+1}.{s}'); P[n] = f'p{k-1}{l}' if k else 'mano'+l; C[n] = t(f'DEF-Thumb{k+1}.{s}')
CO = {'cadera': 'cintura', 'cintura': 'pecho', 'pecho': 'cuello', 'cuello': 'cabeza', 'cabeza': 'pelo', **{a+l: b+l for l in 'ID' for a, b in (('muslo', 'pierna'), ('pierna', 'pie'), ('pie', 'punta'), ('hombro', 'brazo'), ('brazo', 'ante'), ('ante', 'mano'))}}
for n in J: C.setdefault(n, J[CO[n]] if n in CO else J[n])
json.dump(dict(juntas=J, padres=P, colas=C), open(S+'/esqueleto.json', 'w'), indent=1); print(len(J), 'joints')
