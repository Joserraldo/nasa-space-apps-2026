"""Perseverance para Jezero, a partir del modelo gratis de NASA (public/models/jezero/perseverance.*).
blender -b --factory-startup -P tools/perseverance.py -- <25042_Perseverance.glb> <carpeta de salida>
Modelo: https://science.nasa.gov/resource/mars-perseverance-rover-3d-model/ (NASA/JPL-Caltech).
Separa lo que se mueve (ruedas, balancines, bogies, cuello, cabeza), baja los triangulos, quita los logotipos y pinta
color, desgaste, sombra de rincones y polvo en una sola imagen. Las seis ruedas son una sola, repetida."""
import sys
from math import radians
import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

ORIGEN, SALIDA = sys.argv[-2:]
COLOR = 4096
# Triangulos de cada pieza al terminar. La rueda cuenta seis veces.
METAS = {"cuerpo": 47000, "rueda": 5200, "balancin_i": 2700, "balancin_d": 2700, "bogie_i": 2100, "bogie_d": 2100, "cuello": 1500, "cabeza": 5200}
CABEZA = ("head", "lens", "Mastcam_Z_cams", "microphones.001", "NavCams")
# Ejes en metros, ya girado: el frente mira a +y de Blender, que es -z en el juego. `_i` es x < 0.
EJE = {"balancin": (.72, .21, .885), "bogie": (.90, -.54, .665), "cuello": (.545, .71, 1.69), "cabeza": (.545, .71, 1.84)}

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=ORIGEN)
escena = bpy.context.scene


def tapar(nombre, *cajas):
    """Cubre un logotipo con el color de la chapa que tiene al lado."""
    im = bpy.data.images[nombre]
    w, h = im.size
    a = np.array(im.pixels[:], "f").reshape(h, w, 4)
    for x0, y0, x1, y1 in cajas:
        a[h - y1:h - y0, x0:x1] = a[h - y0 + 1, x0 - 3]
    im.pixels = a.ravel()
    im.update()
    im.pack()


tapar("blade", (18, 164, 153, 209), (890, 399, 1022, 511))
tapar("arm_graphics", (104, 270, 292, 340))
tapar("mars_2020_03", (178, 884, 288, 942), (388, 836, 474, 890))

# --- una malla por pieza ------------------------------------------------------------------------------------------
GIRO = Matrix.Rotation(radians(180), 4, "Z")
bpy.context.view_layer.update()
mallas = [o for o in bpy.data.objects if o.type == "MESH"]
for o in mallas:
    m = GIRO @ o.matrix_world
    o.data = o.data.copy()
    o.data.transform(m)
    if m.determinant() < 0:
        o.data.flip_normals()
for o in mallas:
    o.parent = None
    o.matrix_world = Matrix()


def islas(o):
    """Trozos sueltos: caras y caja de cada uno. Los vertices partidos por glTF se unen por posicion."""
    m = o.data
    p = list(range(len(m.vertices)))

    def raiz(a):
        while p[a] != a:
            p[a] = p[p[a]]
            a = p[a]
        return a
    visto = {}
    for v in m.vertices:
        k = tuple(round(c, 5) for c in v.co)
        if k in visto:
            p[raiz(v.index)] = raiz(visto[k])
        else:
            visto[k] = v.index
    for e in m.edges:
        p[raiz(e.vertices[0])] = raiz(e.vertices[1])
    g = {}
    for q in m.polygons:
        g.setdefault(raiz(q.vertices[0]), []).append(q.index)
    for caras in g.values():
        c = np.array([m.vertices[i].co for f in caras for i in m.polygons[f].vertices])
        yield caras, c.min(0), c.max(0)


def de_suspension(a, b):
    c = (a + b) / 2
    lado = "_i" if c[0] < 0 else "_d"
    x0, x1 = min(abs(a[0]), abs(b[0])), max(abs(a[0]), abs(b[0]))
    if x1 < .5 or a[0] * b[0] < 0 or (x1 <= .68 and a[2] > 1.0):
        return "cuerpo"                                              # barra del diferencial y sus bieletas
    if c[1] < -.9 or (c[1] < -.02 and x0 >= .845 and b[2] < .80):
        return "bogie" + lado
    return "balancin" + lado


def de_rueda(a, b):
    c = (a + b) / 2
    return "rueda" if c[0] < 0 and c[1] > .6 else None               # basta una: la delantera izquierda


def quitar_oculto(objetos):
    """Fuera lo que no se ve desde ningun lado: parte del modelo queda dentro de la carroceria."""
    puntos, caras, de = [], [], []
    for o in objetos:
        n = len(puntos)
        puntos += [v.co.copy() for v in o.data.vertices]
        for q in o.data.polygons:
            caras.append([n + i for i in q.vertices])
            de.append((o, q.index))
    arbol, rayos = BVHTree.FromPolygons(puntos, caras), []
    for i in range(40):                                              # direcciones repartidas por igual en la esfera
        z, a = 1 - (2 * i + 1) / 40, i * 2.399963
        r = (1 - z * z) ** .5
        rayos.append(Vector((r * np.cos(a), r * np.sin(a), z)))
    fuera, antes = {}, len(caras)
    for vs, (o, i) in zip(caras, de):
        q = o.data.polygons[i]
        n, esq = q.normal, [puntos[v] for v in vs]
        # Una chapa grande puede tener delante un brazo y verse por los lados: se mira desde varios de sus puntos.
        sitios = [q.center] + [q.center.lerp(e, .85) for e in esq] + [q.center.lerp((e + g) / 2, .6) for e, g in zip(esq, esq[1:] + esq[:1])]
        # Las chapas finas se ven por los dos lados. El suelo tapa lo que mira desde abajo.
        if not any(d.z > -.35 and arbol.ray_cast(c + (n if d.dot(n) > 0 else -n) * .0006 + d * .0004, d)[0] is None for c in sitios for d in rayos):
            fuera.setdefault(o, set()).add(i)
    for o, malas in fuera.items():
        bm = bmesh.new()
        bm.from_mesh(o.data)
        bm.faces.ensure_lookup_table()
        bmesh.ops.delete(bm, geom=[bm.faces[i] for i in malas], context="FACES")
        bm.to_mesh(o.data)
        bm.free()
    print("OCULTAS", sum(map(len, fuera.values())), "de", antes)


def separar(o, regla):
    grupos = {}
    for caras, a, b in islas(o):
        grupos.setdefault(regla(a, b), set()).update(caras)
    for pieza, caras in grupos.items():
        if pieza is None:
            continue
        n = o.copy()
        n.data = o.data.copy()
        escena.collection.objects.link(n)
        bm = bmesh.new()
        bm.from_mesh(n.data)
        bm.faces.ensure_lookup_table()
        bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.index not in caras], context="FACES")
        bm.to_mesh(n.data)
        bm.free()
        n["pieza"] = pieza
    bpy.data.objects.remove(o)


for o in mallas:
    o["pieza"] = "cabeza" if o.name in CABEZA else "cuello" if o.name == "top" else "cuerpo"
separar(bpy.data.objects["suspension"], de_suspension)
separar(bpy.data.objects["Wheels_objs"], de_rueda)
for o in [o for o in bpy.data.objects if o.type != "MESH"]:
    bpy.data.objects.remove(o)

quitar_oculto([o for o in bpy.data.objects if o["pieza"] != "rueda"])   # la rueda gira: se ve entera
for o in [o for o in bpy.data.objects if not o.data.polygons]:
    bpy.data.objects.remove(o)

piezas = {}
for nombre, meta in METAS.items():
    suyas = [o for o in bpy.data.objects if o.get("pieza") == nombre]
    # Cada objeto baja segun su detalle: lo muy fino (camaras de peligro, generador, torreta) baja mas.
    total = sum(len(o.data.polygons) for o in suyas)
    pesos = {o: len(o.data.polygons) ** .6 for o in suyas}
    k = min(1, meta / total)
    for o in suyas:
        bpy.ops.object.select_all(action="DESELECT")
        o.select_set(True)
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.mode_set(mode="EDIT")
        bpy.ops.mesh.select_all(action="SELECT")
        bpy.ops.mesh.remove_doubles(threshold=.00004)
        bpy.ops.object.mode_set(mode="OBJECT")
        if o.data.has_custom_normals:
            bpy.ops.mesh.customdata_custom_splitnormals_clear()
        razon = min(1, meta * pesos[o] / sum(pesos.values()) / len(o.data.polygons)) if k < 1 else 1
        if razon < .98:
            d = o.modifiers.new("menos", "DECIMATE")
            d.ratio = razon
            bpy.ops.object.modifier_apply(modifier="menos")
        bpy.ops.object.shade_smooth_by_angle(angle=radians(38))
    bpy.ops.object.select_all(action="DESELECT")
    for o in suyas:
        o.select_set(True)
        for i, uv in enumerate(o.data.uv_layers):
            uv.name = "UVMap" if i == 0 else f"otra{i}"
        if not o.data.uv_layers:
            o.data.uv_layers.new(name="UVMap")
    bpy.context.view_layer.objects.active = suyas[0]
    if len(suyas) > 1:
        bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active
    o.name = o.data.name = nombre
    for uv in [u.name for u in o.data.uv_layers if u.name != "UVMap"]:
        o.data.uv_layers.remove(o.data.uv_layers[uv])
    piezas[nombre] = o
    print("PIEZA", nombre, total, "->", len(o.data.polygons), [round(c, 2) for c in o.dimensions])

# --- una sola imagen para todo --------------------------------------------------------------------------------------
bpy.ops.object.select_all(action="DESELECT")
for o in piezas.values():
    o.select_set(True)
    n = o.data.uv_layers.new(name="atlas")
    o.data.uv_layers.active = n
    o.data.uv_layers["UVMap"].active_render = True
bpy.ops.object.mode_set(mode="EDIT")
bpy.ops.mesh.select_all(action="SELECT")
bpy.ops.uv.smart_project(angle_limit=radians(62), island_margin=.0002, area_weight=.4)
bpy.ops.uv.select_all(action="SELECT")
bpy.ops.uv.average_islands_scale()
bpy.ops.uv.pack_islands(rotate=True, margin_method="FRACTION", margin=.0003)
bpy.ops.object.mode_set(mode="OBJECT")


# --- pintura: color del modelo, bordes gastados, rincones y polvo donde el polvo cae --------------------------------
def pintar(m, rueda):
    t = m.node_tree
    N, L = t.nodes, t.links
    p = next(n for n in N if n.type == "BSDF_PRINCIPLED")
    base, metal = p.inputs["Base Color"], p.inputs["Metallic"]
    es_metal = .8 if metal.links else metal.default_value

    def nodo(tipo, **v):
        n = N.new(tipo)
        for k, x in v.items():
            setattr(n, k, x)
        return n

    def cuenta(op, a, b=0., c=0., recorta=False):
        n = nodo("ShaderNodeMath", operation=op, use_clamp=recorta)
        for i, x in enumerate((a, b, c)):
            if isinstance(x, bpy.types.NodeSocket):
                L.new(x, n.inputs[i])
            else:
                n.inputs[i].default_value = x
        return n.outputs[0]

    def tramo(x, a, b, c=0., d=1.):
        n = nodo("ShaderNodeMapRange", interpolation_type="SMOOTHSTEP")
        L.new(x, n.inputs["Value"])
        for k, v in (("From Min", a), ("From Max", b), ("To Min", c), ("To Max", d)):
            n.inputs[k].default_value = v
        return n.outputs["Result"]

    def mezcla(f, a, b, modo="MIX"):
        n = nodo("ShaderNodeMix", data_type="RGBA", blend_type=modo)
        for k, x in ((0, f), (6, a), (7, b)):
            if isinstance(x, bpy.types.NodeSocket):
                L.new(x, n.inputs[k])
            else:
                n.inputs[k].default_value = x
        return n.outputs[2]

    geo, lugar = nodo("ShaderNodeNewGeometry"), nodo("ShaderNodeTexCoord")
    ejes, sitio = nodo("ShaderNodeSeparateXYZ"), nodo("ShaderNodeSeparateXYZ")
    L.new(geo.outputs["Normal"], ejes.inputs[0])
    L.new(geo.outputs["Position"], sitio.inputs[0])

    def ruido(escala, detalle=4.):
        n = nodo("ShaderNodeTexNoise")
        L.new(geo.outputs["Position"], n.inputs["Vector"])
        n.inputs["Scale"].default_value, n.inputs["Detail"].default_value = escala, detalle
        return n.outputs["Fac"]

    ancho, fino = ruido(3.1), ruido(38., 6.)
    color = base.links[0].from_socket if base.links else tuple(base.default_value)
    # El metal vive de reflejos que aqui no hay: se pinta con el tono con que se lo ve, no con el de su reflejo.
    if es_metal > .5:
        color = mezcla(1., color, (.80, .80, .82, 1), "MULTIPLY")
    # Blanco con meses de Marte encima: ni nuevo ni quemado por el Sol.
    color = mezcla(1., color, (.74, .70, .66, 1), "MULTIPLY")
    color = mezcla(1., color, (.032, .029, .031, 1), "LIGHTEN")
    color = mezcla(.55, color, mezcla(1., color, mezcla(tramo(ancho, .3, .7), (.84, .82, .84, 1), (1.08, 1.08, 1.06, 1)), "MULTIPLY"))
    # Bordes: el roce deja ver el aluminio.
    bisel = nodo("ShaderNodeBevel", samples=6)
    bisel.inputs["Radius"].default_value = .004
    punto = nodo("ShaderNodeVectorMath", operation="DOT_PRODUCT")
    L.new(bisel.outputs[0], punto.inputs[0])
    L.new(geo.outputs["Normal"], punto.inputs[1])
    ao = nodo("ShaderNodeAmbientOcclusion", samples=16, only_local=False)
    ao.inputs["Distance"].default_value = .22
    abierto = ao.outputs["AO"]
    filo = cuenta("MULTIPLY", tramo(punto.outputs["Value"], .985, .90), cuenta("MULTIPLY", tramo(fino, .42, .60), tramo(abierto, .55, .85)))
    color = mezcla(cuenta("MULTIPLY", filo, .60 if rueda else .34), color, (.44, .42, .42, 1))
    if rueda:
        # Por donde rueda, la arena ha gastado el anodizado y ha quedado metida entre los tacos.
        polvo = cuenta("ADD", tramo(ancho, .30, .72, .20, .46), cuenta("MULTIPLY", tramo(abierto, .85, .45), .30), recorta=True)
    else:
        arriba = cuenta("MULTIPLY", tramo(ejes.outputs["Z"], .30, .96), tramo(ancho, .28, .70, .34, .80))
        bajo = cuenta("MULTIPLY", tramo(sitio.outputs["Z"], 1.05, .35), tramo(fino, .30, .65, .14, .40))
        polvo = cuenta("ADD", cuenta("MAXIMUM", arriba, bajo), .07, recorta=True)
        polvo = cuenta("MULTIPLY", polvo, tramo(fino, .22, .55, .72, 1.))
    color = mezcla(polvo, color, mezcla(tramo(fino, .35, .65), (.42, .185, .080, 1), (.56, .285, .145, 1)))
    color = mezcla(1., color, mezcla(tramo(abierto, .10, .92), (.44, .36, .40, 1), (1, 1, 1, 1)), "MULTIPLY")
    luz = nodo("ShaderNodeEmission")
    L.new(color, luz.inputs[0])
    sale = next(n for n in N if n.type == "OUTPUT_MATERIAL" and n.is_active_output)
    return luz, sale


hechos = {}
for nombre, o in piezas.items():
    for h in o.material_slots:
        if h.material is None:
            h.material = bpy.data.materials.new("nada")
            h.material.use_nodes = True
        k = (h.material.name, nombre == "rueda")
        if k not in hechos:
            m = h.material.copy()
            hechos[k] = (m, pintar(m, k[1]))
        h.material = hechos[k][0]

escena.render.engine = "CYCLES"
prefs = bpy.context.preferences.addons["cycles"].preferences
for tipo in ("OPTIX", "CUDA"):
    try:
        prefs.compute_device_type = tipo
        prefs.get_devices()
        for d in prefs.devices:
            d.use = d.type == tipo
        escena.cycles.device = "GPU"
        break
    except TypeError:
        continue
escena.cycles.use_denoising = False


def hornear():
    im = bpy.data.images.new("color", COLOR, COLOR, alpha=False)
    im.generated_color = (.25, .17, .13, 1)
    for m, (luz, sale) in hechos.values():
        t = m.node_tree
        t.links.new(luz.outputs[0], sale.inputs[0])
        n = t.nodes.new("ShaderNodeTexImage")
        n.image = im
        t.nodes.active = n
    escena.cycles.samples = 12
    for nombre, o in piezas.items():
        # La rueda se pinta sola: es la misma en los seis sitios.
        for otra, q in piezas.items():
            q.hide_render = (nombre == "rueda") != (otra == "rueda")
        bpy.ops.object.select_all(action="DESELECT")
        o.select_set(True)
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.bake(type="EMIT", margin=3, use_clear=False)
    r = escena.render.image_settings
    r.file_format, r.color_mode, r.quality = "WEBP", "RGB", 82
    escena.view_settings.view_transform = "Standard"
    im.save_render(f"{SALIDA}/perseverance-color.webp", scene=escena)
    print("IMAGEN")


hornear()

# --- salida: cada pieza con su eje en el origen -----------------------------------------------------------------------
liso = bpy.data.materials.new("perseverance")
a = np.array([v.co for v in piezas["rueda"].data.vertices])
EJE["rueda"] = tuple((a.min(0) + a.max(0)) / 2)
print("RUEDA", EJE["rueda"], (a.max(0) - a.min(0)))
for nombre, o in piezas.items():
    clave = nombre.split("_")[0]
    e = Vector(EJE.get(clave, (0, 0, 0)))
    if nombre.endswith("_i"):
        e.x = -e.x
    o.data.transform(Matrix.Translation(-e))
    o.location = e
    o.data.uv_layers.remove(o.data.uv_layers["UVMap"])
    o.data.materials.clear()
    o.data.materials.append(liso)
    for c in list(o.data.color_attributes):
        o.data.color_attributes.remove(c)
    o.hide_render = False
bpy.ops.object.select_all(action="SELECT")
bpy.ops.export_scene.gltf(filepath=f"{SALIDA}/perseverance.glb", export_materials="PLACEHOLDER", export_yup=True, export_animations=False, use_selection=True)
print("TOTAL", sum(len(o.data.polygons) * (6 if n == "rueda" else 1) for n, o in piezas.items()))
