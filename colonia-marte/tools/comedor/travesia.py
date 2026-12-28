"""JZ-03: bastidor, suspensión, acceso y estación de observación de C03."""
from math import radians
import runpy

alloy=paint('Magnesio',(.36,.325,.312))
chalk=paint('Basalto claro',(.72,.624,.525))
red=paint('Arcilla',(.57,.112,.046))
dust=paint('Polvo',(.197,.093,.065))
steel=paint('Acero',(.14,.124,.168))
def patina(mat,dark,bright,scale):
    nodes=mat.node_tree.nodes
    links=mat.node_tree.links
    noise=nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value=scale
    ramp=nodes.new('ShaderNodeValToRGB')
    for elem,color,at in zip(ramp.color_ramp.elements,(dark,bright),(.23,.71)):
        elem.position=at
        elem.color=(*color,1)
    links.new(noise.outputs[0],ramp.inputs[0])
    links.new(ramp.outputs[0],nodes.get('Principled BSDF').inputs['Base Color'])
patina(rub,(.023,.019,.041),(.19,.087,.052),6)
patina(chalk,(.651,.527,.412),(.803,.719,.59),16)
patina(alloy,(.235,.21,.214),(.355,.33,.306),20)
def link(n,m,a,b,r,k=10):
    return rod(n,m,p(*a),p(*b),r,k)
def pivot(name,pos):
    o=add(name,None)
    o.location=p(*pos)
    o.rotation_euler.z=A
    o.empty_display_size=.07
    return o
def attach(parent,parts):
    inv=(Matrix.Translation(parent.location)@Matrix.Rotation(A,4,'Z')).inverted()
    for o in parts:
        o.parent=parent
        o.matrix_parent_inverse=inv
def keys(o,prop,index,values):
    for frame,value in values:
        getattr(o,prop)[index]=value
        o.keyframe_insert(data_path=prop,index=index,frame=frame)
    getattr(o,prop)[index]=values[0][1]

start=set(group.objects)
body('Viga cajón',ink,-.12,0,.865,3.52,.68,.222,.047)
body('Escudo inferior',steel,-.52,0,.755,2.76,.72,.063)
body('Bodega aislada',chalk,-.91,0,1.241,2.09,1.23,.567,.076)
body('Bastidor de carga',steel,-.866,0,1.557,2.19,1.314,.09)
body('Tapa de carga',iv,-.866,0,1.62,2.116,1.226,.044)
for j in (-1,1):
    body('Punto de izado',ochre,-.866,j*.607,1.648,.157,.099,.049)
    body('Banda reflectante',red,-.91,j*.617,1.073,1.88,.013,.047)
    body('Caja de filtros',steel,-1.514,j*.644,1.318,.63,.14,.367,.039)
    for k in range(8):
        flap=body('Disipador',alloy,-1.767+.072*k,j*.719,1.32,.033,.073,.293,.004)
        flap.rotation_euler.y=.17
    for z in (1.21,1.39):
        link('Ida y retorno',alloy,(-1.208,j*.666,z),(-.842,j*.666,z),.028)
        for x in (-1.165,-.921):
            link('Racor',ochre,(x,j*.666,z),(x+.041,j*.666,z),.04,8)
    body('Registro de baterías',steel,-.417,j*.637,1.311,.91,.086,.371,.028)
    body('Tapa de baterías',chalk,-.417,j*.687,1.311,.844,.026,.313)
    label('JEZERO   /   03',p(-.418,j*.702,1.314),.095,ink,A if j<0 else A+pi)
    for x in (-.786,-.048):
        body('Pasador',red,x,j*.713,1.315,.048,.03,.16)

# Par trasero solidario de un balancín. Las horquillas delanteras giran
# alrededor del perno interior; la rueda gira sobre un segundo eje local.
tires=[]
for j in (-1,1):
    rocker=pivot('Balancín',(-.831,j*.806,.704))
    link('Pivote transversal',alloy,(-.831,j*.29,.843),(-.831,j*.806,.704),.104)
    for x in (-1.503,-.159,1.454):
        front=x>0
        if front:
            for u in (-1,1):
                link('Triángulo',steel,(x+u*.313,j*.272,.858),(x,j*.812,.578),.061)
            link('Camisa',red,(x-.352,j*.367,.972),(x-.132,j*.754,.758),.071)
            link('Vástago',alloy,(x-.132,j*.754,.758),(x,j*.821,.59),.041)
            body('Yugo',steel,x,j*.816,.57,.132,.089,.28)
            for z in (.455,.685):
                body('Oreja',steel,x,j*.889,z,.116,.182,.041)
                link('Perno de dirección',alloy,(x,j*.935,z-.034),(x,j*.935,z+.034),.026)
            fork=pivot('Dirección',(x,j*.935,.57))
        else:
            fork=rocker
            arm=link('Brazo de balancín',steel,(-.831,j*.806,.704),(x,j*.853,.57),.079)
            attach(rocker,[arm])
        axle=link('Eje motriz',alloy,(x,j*(.91 if front else .846),.57),(x,j*1.29,.57),.081)
        motor=link('Motor de cubo',steel,(x,j*1.066,.57),(x,j*1.185,.57),.178,16)
        attach(fork,[axle,motor])
        spin=pivot('Rodadura',(x,j*1.275,.57))
        prior=set(group.objects)
        # Sección anular, con hueco central y asiento interior de la llanta.
        rings=[(.286,1.105),(.46,1.105),(.514,1.16),(.514,1.39),(.46,1.445),(.286,1.445)]
        pts=[p(x+r*sin(i*pi/16),j*u,.57+r*cos(i*pi/16)) for i in range(32) for r,u in rings]
        faces=[]
        for i in range(32):
            a,b=i*6,(i+1)%32*6
            for k in range(6):
                h=(k+1)%6
                faces.append((a+k,b+k,b+h,a+h)[::j])
        mesh('Banda anular',rub,pts,faces)
        v=[];f=[]
        for i in range(24):
            base=len(v)
            for u in (1.092,1.277,1.458):
                for r,off in ((.483,-.076),(.57,-.049),(.57,.049),(.483,.076)):
                    t=i*pi/12+off+(.049 if u==1.277 else -.049)
                    v.append(p(x+r*sin(t),j*u,.57+r*cos(t)))
            for a in (base,base+4):
                f.extend((a+k,a+(k+1)%4,a+4+(k+1)%4,a+4+k)[::j] for k in range(4))
            f.extend([tuple(range(base,base+4))[::-j],tuple(range(base+8,base+12))[::j]])
        tires.append(mesh('Garra de regolito',rub,v,f))
        for r,u,w,m in [(.295,1.152,1.402,alloy),(.241,1.403,1.414,steel),(.135,1.412,1.444,alloy),(.077,1.444,1.463,ink)]:
            link('Cubierta de motor',m,(x,j*u,.57),(x,j*w,.57),r,24)
        for k in range(10):
            a=k*pi/5
            for side in (1.139,1.422):
                link('Nervadura radial',alloy,(x+.124*sin(a),j*side,.57+.124*cos(a)),(x+.254*sin(a),j*side,.57+.254*cos(a)),.024,6)
            link('Bulón',dust,(x+.106*sin(a),j*1.441,.57+.106*cos(a)),(x+.106*sin(a),j*1.458,.57+.106*cos(a)),.018,6)
        attach(spin,set(group.objects)-prior)
        attach(fork,[spin])
        if front:
            keys(fork,'rotation_euler',2,[(1,A),(12,A+radians(13 if j>0 else 11)),(23,A)])

# Planos de la cápsula y escotilla lateral con bisagra longitudinal.
glass=paint('Visor ahumado',(.135,.24,.32))
nodes=glass.node_tree.nodes
links=glass.node_tree.links
mix=nodes.new('ShaderNodeMixShader')
mix.inputs[0].default_value=.52
clear=nodes.new('ShaderNodeBsdfTransparent')
clear.inputs[0].default_value=(.94,.83,.73,1)
bs=nodes.get('Principled BSDF')
bs.inputs['Roughness'].default_value=.2
bs.inputs['Metallic'].default_value=.52
links.new(bs.outputs[0],mix.inputs[1])
links.new(clear.outputs[0],mix.inputs[2])
links.new(mix.outputs[0],nodes.get('Material Output').inputs[0])
def face(n,m,pts):
    mesh(n,m,[p(*v) for v in pts],[tuple(range(len(pts)))])
profile=[(.17,.957),(1.66,.957),(1.93,1.233),(2.075,1.877),(1.961,2.014),(.17,2.014)]
for i,(x,z) in enumerate(profile):
    u,w=profile[(i+1)%len(profile)]
    face('Visor frontal' if i==2 else 'Casco',glass if i==2 else chalk if i==4 else ink,[(x,-.55,z),(x,.55,z),(u,.55,w),(u,-.55,w)])
    link('Sello',ink,(x,-.55,z),(x,.55,z),.035)
    for j in (-1,1):
        link('Jaula',ink,(x,j*.55,z),(u,j*.55,w),.031)
for j in (-1,1):
    def panel(m,poly,y=.55):
        face('Panel lateral',m,[(x,j*y,z) for x,z in poly][::(-j)])
    panel(chalk,[(.17,.957),(.298,.957),(.298,2.014),(.17,2.014)])
    panel(chalk,[(1.055,.957),(1.66,.957),(1.93,1.233),(1.055,1.463)])
    panel(glass,[(1.055,1.463),(1.93,1.233),(2.075,1.877),(1.961,2.014),(1.055,2.014)])
    link('Marco oblicuo',ink,(1.055,j*.55,1.463),(1.93,j*.55,1.233),.028)
    for x in (.298,1.055):
        link('Jamba de cabina',ink,(x,j*.55,.966),(x,j*.55,2.014),.023)
    door=pivot('Escotilla',(.676,j*.626,2.012))
    body('Dintel de escotilla',ink,.676,j*.539,1.967,.72,.053,.104)
    old=set(group.objects)
    body('Hoja aislada',chalk,.676,j*.592,1.226,.732,.046,.472)
    panel(glass,[(.329,1.456),(1.023,1.456),(1.023,1.929),(.329,1.929)],.595)
    for x in (.326,1.026):
        body('Marco del vidrio',ink,x,j*.592,1.69,.032,.041,.475)
    for z in (1.46,1.929):
        body('Burlete',ink,.676,j*.592,z,.729,.043,.033)
    body('Franja',red,.676,j*.617,1.375,.718,.009,.048)
    body('Pulsador',ink,.885,j*.625,1.257,.18,.031,.069)
    body('Tirador',ochre,.885,j*.651,1.257,.131,.036,.024)
    for x in (.384,.968):
        body('Patilla móvil',steel,x,j*.616,1.965,.054,.036,.078)
        link('Nudo',alloy,(x-.031,j*.626,2.012),(x+.031,j*.626,2.012),.027)
    attach(door,set(group.objects)-old)
    for x in (.384,.968):
        for u in (-.051,.051):
            link('Bisagra',alloy,(x+u-.017,j*.626,2.012),(x+u+.017,j*.626,2.012),.027)
            body('Anclaje superior',steel,x+u,j*.586,2.012,.034,.079,.043)
    if j==-1:
        keys(door,'rotation_euler',0,[(1,0),(24,0),(41,-1.69),(55,-1.69),(71,0)])
    body('Faro empotrado',lamp,1.892,j*.372,1.182,.043,.237,.047)
    body('Asiento',red,.382,j*.25,1.415,.127,.401,.722,.053)
    body('Cojín',ink,.593,j*.235,1.139,.476,.391,.11,.038)
    body('Base del asiento',steel,.591,j*.235,1.018,.365,.321,.137)
    for u in (-.103,.103):
        link('Arnés',ink,(.456,j*.235+u,1.688),(.458,j*.235+u*.45,1.221),.021)
    body('Consola',steel,1.55,j*.26,1.322,.302,.485,.193,.045)
    body('Lectura',led,1.392,j*.26,1.342,.014,.241,.083)
    link('Mando',ink,(1.43,j*.26,1.29),(1.19,j*.26,1.46),.032)
    link('Volante',alloy,(1.19,j*.39,1.46),(1.19,j*.13,1.46),.024)
light('Interior de cabina',p(1.02,0,1.937),p(.59,0,1.23),13,(1,.52,.247),.56)
link('Antena',steel,(.207,.386,2),(.137,.386,2.497),.027)
body('Cabezal estéreo',chalk,.137,.386,2.519,.145,.353,.125)
for y in (.29,.479):
    link('Lente',ink,(.205,y,2.519),(.238,y,2.519),.048)
link('Radio',ink,(-1.83,.459,1.637),(-1.956,.459,2.248),.01)
for x in (.494,.847):
    link('Soporte de escalera',alloy,(x,-.314,.86),(x,-.933,.731),.037)
    link('Guía telescópica',steel,(x,-.933,.731),(x,-.933,.467),.03)
    for h in (.51,.632):
        body('Soporte lateral',steel,x,-.993,h,.055,.122,.038)
        for j in (-1,1):
            body('Patín',alloy,x+j*.029,-1.078,h,.017,.071,.038)
for z in (.725,.49):
    body('Peldaño fijo',alloy,.67,-.929,z,.407,.212,.044)
slide=pivot('Extensión de acceso',(.67,-.93,.236))
old=set(group.objects)
for x in (.494,.847):
    link('Corredera',alloy,(x,-1.078,.236),(x,-1.078,.655),.018)
body('Peldaño inferior',ochre,.67,-1.072,.236,.399,.175,.036)
attach(slide,set(group.objects)-old)
keys(slide,'location',2,[(1,Z+.431),(24,Z+.431),(36,Z+.236),(58,Z+.236),(71,Z+.431)])
for o in set(group.objects)-start:
    o['rover']=True
light('Rebote frío',p(3.47,-2.9,2.74),p(.71,0,.85),223,(.62,.76,1),2.9)
runpy.run_path(str(Path(__file__).with_name('mirador_muelle.py')),init_globals=globals())
