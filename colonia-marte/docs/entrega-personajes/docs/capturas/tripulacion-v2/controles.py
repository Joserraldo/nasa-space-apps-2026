"""Handles to pose Tess by hand, as in the tutorial Maria Paula sent (XMc-qO_DaFE): a foot or a hand that drags its limb, a knee and an elbow that point, fingers that close together and one master. They move no skin, and do not go to the game. One dial turns them on: Huesos['controles'] from 0 (the recorded walk) to 1.
Imported by the scripts that save the finished file: controles.pon(R)"""
import bpy; from math import radians; from mathutils import Vector as V
def pon(R):
    A = R.data; bpy.context.view_layer.objects.active = R; bpy.ops.object.mode_set(mode='EDIT'); e = A.edit_bones
    def nuevo(n, h, t, p=None): b = e.new(n); b.head, b.tail = V(h), V(t); b.use_deform = False; b.parent = e[p] if p else None; return b
    nuevo('ctrl_maestro', (0, 0, 0), (0, -.25, 0)); nuevo('ctrl_cadera', e['cadera'].head, e['cadera'].head+V((0, -.16, 0)), 'ctrl_maestro')
    for l, s in (('I', '.L'), ('D', '.R')):
        nuevo('ctrl_pie'+s, e['pie'+l].head, e['pie'+l].tail, 'ctrl_maestro').roll = e['pie'+l].roll; nuevo('ctrl_mano'+s, e['mano'+l].head, e['mano'+l].tail, 'ctrl_maestro').roll = e['mano'+l].roll
        k, c = e['pierna'+l].head.copy(), e['ante'+l].head.copy(); nuevo('ctrl_rodilla'+s, k+V((0, -.35, 0)), k+V((0, -.42, 0)), 'ctrl_maestro'); nuevo('ctrl_codo'+s, c+V((0, .30, 0)), c+V((0, .37, 0)), 'ctrl_maestro')
        m = e['mano'+l]; lado = V((.07 if l == 'I' else -.07, 0, 0)); nuevo('ctrl_dedos'+s, m.tail+lado, m.tail+lado+V((0, 0, -.05)), 'mano'+l)
    bpy.ops.object.mode_set(mode='OBJECT'); R['controles'] = 0.; R.id_properties_ui('controles').update(min=0., max=1., description='0: the recorded walk. 1: posed by hand'); P = R.pose.bones
    def gira(c, pr='influence'): d = c.driver_add(pr).driver; d.type = 'AVERAGE'; v = d.variables.new(); v.targets[0].id = R; v.targets[0].data_path = '["controles"]'
    def pone(b, tipo, sub, **k):
        c = P[b].constraints.new(tipo); c.target = R; c.subtarget = sub
        for a, x in k.items(): setattr(c, a, x)
        return c
    def polo(b, c):                                                            # the angle of the pole that leaves the limb exactly as it was
        a = P[b].parent.bone; h, k = a.head_local, a.tail_local; fin = P[b].bone.tail_local; d = R.data.bones[c].head_local-h; n = (fin-h); u = n.cross(d).cross(k-h); x = a.matrix_local.to_3x3().col[0]; g = x.angle(u); return -g if x.cross(u).dot(k-h) > 0 else g
    gira(pone('cadera', 'CHILD_OF', 'ctrl_cadera'))
    for l, s in (('I', '.L'), ('D', '.R')):
        for b, c, p in (('pierna', 'pie', 'rodilla'), ('ante', 'mano', 'codo')): i = pone(b+l, 'IK', f'ctrl_{c}{s}', chain_count=2, use_stretch=False); i.pole_target = R; i.pole_subtarget = f'ctrl_{p}{s}'; i.pole_angle = polo(b+l, f'ctrl_{p}{s}'); gira(i); gira(pone(c+l, 'COPY_ROTATION', f'ctrl_{c}{s}'))
        for i in range(4):
            for k in range(3): c = pone(f'd{i}{k}{l}', 'TRANSFORM', 'ctrl_dedos'+s, target_space='LOCAL', owner_space='LOCAL', map_from='SCALE', map_to='ROTATION'); c.from_min_y_scale, c.from_max_y_scale = .3, 1; c.map_to_x_from = 'Y'; c.to_min_x_rot, c.to_max_x_rot = radians((55, 75, 55)[k]), 0; gira(c)      # the handle made short closes the hand
    ho = [b.name for b in A.bones if b.name.startswith('ctrl_')]; g = A.collections.new('Controles'); [g.assign(A.bones[n]) for n in ho]; h = A.collections.new('Huesos del juego'); [h.assign(b) for b in A.bones if b.name not in ho]
    for b in P: b.rotation_mode = 'QUATERNION'
    return ho
def prueba(R):                                                                  # with the handles on and untouched nothing may move; a hand lifted must arrive
    P = R.pose.bones; u = bpy.context.view_layer; R['controles'] = 0.; R.update_tag(); u.update(); a = {b.name: (R.matrix_world @ b.head).copy() for b in P if not b.name.startswith('ctrl_')}; R['controles'] = 1.; R.update_tag(); u.update(); d = {n: ((R.matrix_world @ P[n].head)-p).length*1000 for n, p in a.items()}; x = max(d, key=d.get); print('HANDLES on: moves at most mm', round(d[x], 2), x)
    for c, h, m in (('ctrl_pie.L', 'pieI', V((0, -.18, .22))), ('ctrl_mano.R', 'manoD', V((-.05, -.25, .30)))): b = P[c]; b.matrix = b.matrix.__class__.Translation(m) @ b.matrix; u.update(); print('REACH', c, 'off mm', round(((P[h].head)-P[c].head).length*1000, 1)); b.matrix_basis.identity()
    R['controles'] = 0.; R.update_tag(); u.update()
