"""Shared by the scripts that open Blender: the poses of Tess and the weights of what she wears."""
import bpy, json, numpy as np; from math import *; from mathutils import Vector as V, Quaternion as Q, Matrix; from mathutils.kdtree import KDTree
import os; ABRE = float(os.environ.get('ABRE', 13))
class Cuerpo:
    """Writes poses as the game does: the turn of each joint in the frame of the person, measured from rest."""
    def __init__(s, R, S):
        s.R = R; s.S = S; s.E = json.load(open(S+'/esqueleto.json')); s.J, s.P = s.E['juntas'], s.E['padres']; s.r = {b.name: b.matrix_local.to_quaternion() for b in R.data.bones}; s.orden = []; [s._baja(n) for n in s.J]; s.F = json.load(open(S+'/camina.json'))['cuadros']; s.ult = {}; s.abre = json.load(open(S+'/camina.json')).get('abre', ABRE)
        for b in R.pose.bones: b.rotation_mode = 'QUATERNION'
    def _baja(s, n):
        if n in s.orden: return
        s.P[n] and s._baja(s.P[n]); s.orden.append(n)
    def pon(s, Qs, cad, f=None):                                                # Qs: turns from rest; cad: where the pelvis is
        for n in s.orden:
            b = s.R.pose.bones[n]; g = Qs.get(n, Q()); p = Qs.get(s.P[n], Q()) if s.P[n] else Q(); q = s.r[n].inverted() @ (p.inverted() @ g) @ s.r[n]
            if n in s.ult and q.dot(s.ult[n]) < 0: q.negate()
            s.ult[n] = q.copy(); b.rotation_quaternion = q; f is not None and b.keyframe_insert('rotation_quaternion', frame=f)
        b = s.R.pose.bones['cadera']; b.location = s.r['cadera'].inverted() @ (V(cad)-V(s.J['cadera'])); f is not None and b.keyframe_insert('location', frame=f)
    def paso(s, i):                                                             # frame i of the walk, 60 each second
        c = s.F[max(0, min(len(s.F)-1, i))]; o = {n: Q(q) for n, q in c['Q'].items()}
        for l, sg in (('I', -1), ('D', 1)):                                     # the walk was made for a girl with no hips: a grown woman carries her arms further out, or the hands go through her thighs
            g = Q((0, 1, 0), radians(s.abre)*sg)
            for n in o:
                if n.endswith(l) and (n.startswith(('brazo', 'ante', 'mano')) or n[0] in 'dp' and n[1].isdigit()): o[n] = g @ o[n]
        return o, V(c['c'])+V(c['pos'])
    def brazos(s, grados):                                                      # at rest, with the arms lifted to the sides by so many degrees
        o = {n: Q() for n in s.orden}
        for l, sg in (('I', -1), ('D', 1)):
            q = Q((0, 1, 0), radians(grados)*sg)
            for n in s.orden:
                if n.endswith(l) and (n.startswith(('brazo', 'ante', 'mano')) or n[0] in 'dp' and n[1].isdigit()): o[n] = q
        return o
def escapula(C, o):                                                             # the clavicle goes with the arm, but little: the shoulder of Rain hardly rises with the arm level. A third, as first tried, made Tess shrug (Maria Paula, 1 Jan 2027: «Se dobla super raro»)
    pe = o['pecho']; o = dict(o)
    for l, sg in (('I', 1), ('D', -1)):
        d0 = (V(C.J['ante'+l])-V(C.J['brazo'+l])).normalized(); d = (pe.inverted() @ o['brazo'+l]) @ d0; e = max(0., degrees(d.angle(V((0, 0, -1))))-degrees(d0.angle(V((0, 0, -1))))-6); h = V((d.x*sg, -d.y)); h = h.normalized() if h.length > 1e-4 else V((1, 0)); lado, frente = max(0, h.x), h.y
        sube = min(8, e*(.09*lado+.05*abs(frente))); gira = min(8, e*.09*max(0, frente)); g = Q((0, 0, 1), radians(-gira*sg)) @ Q((0, 1, 0), radians(-sube*sg)); o['hombro'+l] = pe @ g
    return o
def alza(C, tipo, k):                                                           # the poses the clothes learn: arms to the side, arms to the front, seated. k from 0 to 1
    o = {n: Q() for n in C.orden}
    def pon(raiz, q):
        hijos = {raiz}; [hijos.add(n) for n in C.orden if C.P[n] in hijos]
        for n in hijos: o[n] = q @ o[n]
    if tipo in ('lado', 'frente'):
        for l, sg in (('I', -1), ('D', 1)): pon('brazo'+l, Q((0, 1, 0), radians(66*k)*sg) if tipo == 'lado' else Q((0, 1, 0), radians(-8*k)*sg) @ Q((1, 0, 0), radians(-80*k)))
        o = escapula(C, o)
    if tipo == 'codo':                                                          # hands up to the chest, elbows by the body
        for l, sg in (('I', -1), ('D', 1)): pon('brazo'+l, Q((1, 0, 0), radians(-18*k))); pon('ante'+l, Q((1, 0, 0), radians(-92*k)))
    if tipo in ('zancadaI', 'zancadaD'):                                        # a long step: one leg ahead with the knee bent, the other behind
        a, b = tipo[-1], 'D' if tipo[-1] == 'I' else 'I'; pon('muslo'+a, Q((1, 0, 0), radians(-44*k))); pon('pierna'+a, Q((1, 0, 0), radians(50*k))); pon('muslo'+b, Q((1, 0, 0), radians(20*k))); pon('pierna'+b, Q((1, 0, 0), radians(14*k)))
    if tipo == 'sentada':                                                       # seated, the pelvis rolls back and the waist takes it up: the hip bends less than it seems
        o['cadera'] = Q((1, 0, 0), radians(-16*k)); o['cintura'] = Q((1, 0, 0), radians(-7*k))
        for l in 'ID': pon('musloX'.replace('X', l), Q((1, 0, 0), radians(-82*k))); pon('piernaX'.replace('X', l), Q((1, 0, 0), radians(88*k)))
    return o
RECORRIDOS = {'sueter': ('lado', 'frente', 'codo'), 'pantalon': ('zancadaI', 'zancadaD', 'sentada')}      # what the clothes learn from, in the order it is simulated
CLAVES = {'Sueter': ('ladoI', 'ladoD', 'frenteI', 'frenteD', 'codoI', 'codoD'), 'Pantalon': ('caderaI', 'caderaD', 'rodillaI', 'rodillaD', 'atrasI', 'atrasD'), 'Franela': ('caderaI', 'caderaD'), 'Cosas': ('caderaI', 'caderaD', 'rodillaI', 'rodillaD', 'atrasI', 'atrasD')}
def claves(C, o):                                                               # how much of each learned shape of the cloth a pose calls for
    v = {}; pe, ca = o['pecho'].inverted(), o['cadera'].inverted(); ab = V((0, 0, -1)); un = lambda x: max(0., min(1., x))
    for l, sg in (('I', 1), ('D', -1)):
        d0 = (V(C.J['ante'+l])-V(C.J['brazo'+l])).normalized(); d = pe @ o['brazo'+l] @ d0; e = degrees(d.angle(ab))-degrees(d0.angle(ab)); h = V((max(0, d.x*sg), max(0, -d.y))); h = h.normalized() if h.length > 1e-4 else V((0, 0)); s = ss(6, 30, e); v['lado'+l] = un(e/66)*h.x**2*s; v['frente'+l] = un(e/62)*h.y**2*s
        c0 = (V(C.J['mano'+l])-V(C.J['ante'+l])).normalized(); v['codo'+l] = un((degrees(((o['brazo'+l].inverted() @ o['ante'+l]) @ c0).angle(c0))-8)/80)
        m0 = (V(C.J['pierna'+l])-V(C.J['muslo'+l])).normalized(); m = ca @ o['muslo'+l] @ m0; v['cadera'+l] = un((degrees(m.angle(ab))-8)/72) if m.y < 0 else 0.; v['atras'+l] = un(degrees(m.angle(ab))/22) if m.y > 0 else 0.; p0 = (V(C.J['pie'+l])-V(C.J['pierna'+l])).normalized(); q = (o['muslo'+l].inverted() @ o['pierna'+l]) @ p0; v['rodilla'+l] = un((degrees(q.angle(p0))-8)/78)
    return v
def mezcla(a, b, k): return {n: a[n].slerp(b[n] if a[n].dot(b[n]) >= 0 else -b[n], k) for n in a}
ss = lambda a, b, x: (lambda t: t*t*(3-2*t))(max(0, min(1, (x-a)/(b-a))))
def copia_pesos(o, cuerpo, lado=None, k=6, suaviza=0, solo=None, max4=True):
    """Clothes copy the weights of the skin under them (the Data Transfer of Blender, nearest): automatic weights tear the sleeve from the arm. lado: -1, 0, 1 for each point, so that one leg never follows the other."""
    d = cuerpo.data; nom = [g.name for g in cuerpo.vertex_groups]; W = [{nom[g.group]: g.weight for g in v.groups} for v in d.vertices]; arb = {}
    for s in (-1, 0, 1):
        ids = [v.index for v in d.vertices if (s == 0 or v.co.x*s > -.001) and (solo is None or solo(W[v.index]))]; t = KDTree(len(ids)); [t.insert(d.vertices[i].co, i) for i in ids]; t.balance(); arb[s] = t
    L = []
    for i, v in enumerate(o.data.vertices):
        w = {}; m = arb[0 if lado is None else int(lado[i])].find_n(v.co, k); r0 = m[0][2]+.002
        for _, j, r in m:
            for n, x in W[j].items(): w[n] = w.get(n, 0)+x*exp(-((r/r0)**2))
        t = sum(w.values()); L.append({n: x/t for n, x in w.items()})
    nombres = sorted({n for w in L for n in w}); ix = {n: i for i, n in enumerate(nombres)}; M = np.zeros((len(L), len(nombres)))
    for i, w in enumerate(L):
        for n, x in w.items(): M[i, ix[n]] = x
    return M, nombres
def escribe_pesos(o, M, nombres):
    M = M.copy(); q = np.sort(M, 1)[:, -4] if M.shape[1] > 4 else np.zeros(len(M)); M[M < q[:, None]] = 0; M[M < .004] = 0; M /= M.sum(1, keepdims=True)
    for n in nombres: n in o.vertex_groups and o.vertex_groups.remove(o.vertex_groups[n])
    for j, n in enumerate(nombres):
        i = np.nonzero(M[:, j])[0]
        if len(i): g = o.vertex_groups.new(name=n); [g.add([int(a)], float(M[a, j]), 'REPLACE') for a in i]
    return M
def suaviza_pesos(M, E, n):                                                     # along the edges: cloth spans what the skin folds
    a, b = np.asarray(E).T; c = np.zeros(len(M)); np.add.at(c, a, 1); np.add.at(c, b, 1)
    for _ in range(n): s = np.zeros_like(M); np.add.at(s, a, M[b]); np.add.at(s, b, M[a]); M = .5*M+.5*s/np.maximum(c, 1)[:, None]
    return M/M.sum(1, keepdims=True)
