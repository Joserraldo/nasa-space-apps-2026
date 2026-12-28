"""Contrato físico de la revisión de alimentos, sobre el GLB entregado."""
import bpy
import sys
from pathlib import Path
from mathutils import Vector

assert bpy.app.background
folder=Path(sys.argv[-1])
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(folder/'canteen-habitat.glb'))
def bounds(name):
    obj=bpy.data.objects.get(name)
    assert obj, f'Falta {name}'
    points=[obj.matrix_world@Vector(p) for p in obj.bound_box]
    return tuple((min(p[i] for p in points),max(p[i] for p in points)) for i in range(3))

plate=bounds('Bandeja_Ceramica')
sizes=set()
for name in ['Rojo','Pinton','Verde','Dorado']:
    fruit=bounds('Fruta_'+name)
    assert abs(fruit[2][0]-plate[2][1])<.001
    sizes.add(round(fruit[0][1]-fruit[0][0],3))
assert len(sizes)==4
for part in ['Agua_Azul','Raices_Marfil','Puerta_Titanio','Hojas_Salvia','Maduro_Cobre',
             'Arte_Agua','Arte_Huerto','Semillas_Marfil','Rabanos_Rosado']:
    bounds(part)
assert abs(bounds('Surtidor_Titanio')[2][0]-.924)<.001
assert abs(bounds('Bandeja_Ceramica')[2][0]-.88)<.001

# Rayos sobre los apoyos reales, no sobre figuras auxiliares del visor.
def altura(nombre,x,d,h,signo):
    obj=bpy.data.objects[nombre]
    inv=obj.matrix_world.inverted()
    hit,p,_,_=obj.ray_cast(inv@Vector((x,-d,h)),inv.to_3x3()@Vector((0,0,signo)))
    assert hit,(nombre,x,d,h)
    return (obj.matrix_world@p).z


for x,d,material in [(5,2.36,'Ceramica'),(4.58,2.19,'Ceramica'),(5.84,2.01,'Aluminio')]:
    mesa=altura('Mesa_Fresno',x,d,.85,-1)
    base=altura('Servicio_'+material,x,d,.8,1)
    assert abs(base-mesa)<.0001
for x in [5,7]:
    assert abs(altura('Tapiceria_Aluminio',x,3.2,-.1,1))<.0001
    assert abs(altura('Tapiceria_Aluminio',x,3.2,.39,-1)-altura('Tapiceria_Goma',x,3.2,.34,1))<.011
for x in [4.69,7.31]:
    assert abs(altura('Mesa_Goma',x,2.1,2.71,-1)-altura('Mesa_Aluminio',x,2.1,2.68,1))<.0001
    assert abs(altura('Mesa_Aluminio',x,2.1,3.31,-1)-3.28)<.0001
bpy.ops.import_scene.gltf(filepath=str(folder/'canteen-cosecha.glb'))
assert abs(bounds('Caja_Ceramica')[2][0])<.001
for name in ['Lima','Salvia','Albahaca']:
    assert .015<=bounds('Caja_'+name)[2][0]<=.028
print('ALIMENTOS OK',len(sizes),'diámetros distintos, apoyos y nodos interactivos')
