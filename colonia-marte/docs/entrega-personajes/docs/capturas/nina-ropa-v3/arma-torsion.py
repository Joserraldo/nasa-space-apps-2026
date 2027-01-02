"""Her model with four bones more, asked for by Animaciones: musloGiroI/D and brazoGiroI/D hold the end of thigh and upper arm next to the trunk, and hand over to the old bone little by little down to knee and elbow. They hang from muslo and brazo and sit on the same joint: a game that does not know them moves her exactly as before; one that does gives them the swing without the turn.
Everything else is the builder of nina-ropa-v2. Same arguments."""
import os, sys
_A = os.path.dirname(os.path.abspath(__file__)); _2 = os.path.join(_A, '..', 'nina-ropa-v2', 'arma.py'); _s = open(_2, encoding='utf8').read(); __file__ = _2; exec(compile(_s[:_s.index('for porque, viejo, nuevo in CAMBIOS')], _2, 'exec'))
CAMBIOS += [("four bones more", "'cejaD': 'cabeza'}", "'cejaD': 'cabeza', 'musloGiroI': 'musloI', 'musloGiroD': 'musloD', 'brazoGiroI': 'brazoI', 'brazoGiroD': 'brazoD'}"),
            ("they sit on hip and shoulder", "J['mochila'] = V3((0, -.088, .775))", "J['mochila'] = V3((0, -.088, .775))\nfor q in 'ID': J['musloGiro'+q] = J['muslo'+q].copy(); J['brazoGiro'+q] = J['brazo'+q].copy()"),
            ("and take their share just before her bones are written", "q = np.argsort(-WG, 1)[:, :4]", """for a_, b_ in (('muslo', 'pierna'), ('brazo', 'ante')):
    for l_ in 'ID':
        o_, e_ = np.array(J[a_+l_]), np.array(J[b_+l_]); t_ = np.clip((VS-o_)@(e_-o_)/((e_-o_)@(e_-o_)), 0, 1); w_ = WG[:, IX[a_+l_]]*(1-t_); WG[:, IX[a_+l_]] -= w_; WG[:, IX[a_+'Giro'+l_]] += w_; print('TURN BONE', a_+'Giro'+l_, 'points', int((w_ > .01).sum()), 'most', round(float(w_.max()), 2))
sobran_ = np.sort(WG, 1)[:, :-4].sum(1); print('MORE THAN FOUR BONES: points that lose over 2 %', int((sobran_ > .02).sum()), 'worst', round(float(sobran_.max()), 3)); q = np.argsort(-WG, 1)[:, :4]""")]
for porque, viejo, nuevo in CAMBIOS: assert _t.count(viejo) == 1, (porque, _t.count(viejo)); _t = _t.replace(viejo, nuevo); print('CHANGE', porque)
__file__ = _v4; exec(compile(_t, _v4, 'exec'))
