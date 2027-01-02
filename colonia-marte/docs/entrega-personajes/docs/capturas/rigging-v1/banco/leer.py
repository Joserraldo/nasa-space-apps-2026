"""What the bench gives, in the axes of Blender: x to her right, y ahead, z up.   D(folder) -> joints of the model of the game, parents, pieces"""
import json, numpy as np
def b(v): v = np.asarray(v, float).reshape(-1, 3); return np.c_[v[:, 0], -v[:, 2], v[:, 1]]
class D:
    def __init__(s, c):
        d = json.load(open(c+'/datos.json')); s.J = {k: b(v)[0] for k, v in d['H'].items()}; s.padres = d['padres']; s.nombres = d['nombres']; s.p = {}
        for q in d['piezas']: s.p.setdefault(q['n'], []).append((b(q['X']), np.array(q['ix']).reshape(-1, 3), np.array(q['I']).reshape(-1, 4), np.array(q['W']).reshape(-1, 4)))
