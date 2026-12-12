"""Build the original runner cast and street-market props in Blender."""
import bpy, math, random
from mathutils import Vector
from pathlib import Path
from math import sin, cos, pi
random.seed(31)
b=bpy
b.ops.wm.read_factory_settings(use_empty=True)
dest=Path(__file__).resolve().parents[1]/'assets'
materials={}
def paint(hexcol,metal=0):
    if (hexcol,metal) not in materials:
        rgb=[int(hexcol[i:i+2],16)/255 for i in (0,2,4)]
        m=b.data.materials.new(hexcol); m.diffuse_color=tuple(x**2.2 for x in rgb)+(1,)
        m.use_nodes=True; p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=m.diffuse_color;p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=.42
        materials[hexcol,metal]=m
    return materials[hexcol,metal]
def group(name,parent=None,loc=(0,0,0)):
    o=b.data.objects.new(name,None);b.context.collection.objects.link(o);o.parent=parent;o.location=loc;return o
def finish(p,c,loc,scale,metal=0):
    o=b.context.object;o.parent=p;o.location=loc;o.scale=scale;o.data.materials.append(paint(c,metal));return o
def egg(p,c,loc,size,metal=0):
    b.ops.mesh.primitive_uv_sphere_add(segments=16,ring_count=10);o=finish(p,c,loc,size,metal)
    for f in o.data.polygons:f.use_smooth=True
    return o
def cone(p,c,loc,r1,r2,h,metal=0):
    b.ops.mesh.primitive_cone_add(vertices=28,radius1=r1,radius2=r2,depth=h);return finish(p,c,loc,(1,1,1),metal)
def stick(p,c,a,z,r,r2=None):
    a,z=Vector(a),Vector(z);o=cone(p,c,(a+z)/2,r,r if r2 is None else r2,(z-a).length);o.rotation_euler=(z-a).to_track_quat('Z','Y').to_euler();return o
def coinface(p,c,text,loc,size):
    b.ops.object.text_add();o=b.context.object;o.data.body=text;o.data.align_x='CENTER';o.data.align_y='CENTER';o.data.size=size;o.data.extrude=.008;o.rotation_euler.x=pi/2;o.parent=p;o.location=loc;o.data.materials.append(paint(c,.5));b.ops.object.convert(target='MESH')
def sculpt(p,c,rings):
    """Anatomical cross sections ordered from the hem or chin up."""
    steps=24
    vertices=[(rx*cos(2*pi*j/steps),offset+ry*sin(2*pi*j/steps),z)
              for z,rx,ry,offset in rings for j in range(steps)]
    faces=[(k*steps+j,k*steps+(j+1)%steps,(k+1)*steps+(j+1)%steps,(k+1)*steps+j)
           for k in range(len(rings)-1) for j in range(steps)]
    faces.extend([tuple(reversed(range(steps))),tuple(range(len(vertices)-steps,len(vertices)))])
    mesh=b.data.meshes.new('Contour');mesh.from_pydata(vertices,[],faces);mesh.update()
    obj=b.data.objects.new('Sculpt',mesh);b.context.collection.objects.link(obj);obj.parent=p
    mesh.materials.append(paint(c))
    for face in mesh.polygons:face.use_smooth=True
def coin():
    p=group('coin');stick(p,'C69943',(0,-.065,0),(0,.065,0),.43);stick(p,'E5D8B3',(0,-.072,0),(0,.072,0),.338)
    for i in range(32):
        t=i*pi/16;egg(p,'F6E4AF',(.389*cos(t),-.069,.389*sin(t)),(.011,.009,.011))
    coinface(p,'7C694B','50',(0,-.081,.045),.35);coinface(p,'887551','KURUŞ',(0,-.081,-.139),.089)
coin()
p=group('kebap');stick(p,'B5854B',(-.49,0,-.29),(.56,0,.42),.025)
for i in range(6):
    x=i*.14-.36;egg(p,'A34A22',(x,0,x*.68),(.165,.145,.14))
    for j in range(4):egg(p,'592C1D',(x+.08*cos(j),-.108,x*.68+.075*sin(j)),(.049,.025,.03))
egg(p,'C83019',(.43,0,.31),(.12,.13,.12));stick(p,'658337',(-.41,-.11,-.18),(.04,-.14,.15),.082,.022)
p=group('salgam');cone(p,'501535',(0,0,0),.19,.195,.45);cone(p,'692044',(0,0,.275),.195,.095,.12);cone(p,'701B44',(0,0,.39),.09,.09,.13);cone(p,'E95F4C',(0,0,.49),.103,.103,.083);cone(p,'F5CCA0',(0,0,-.045),.196,.196,.22);coinface(p,'822942','ŞALGAM',(0,-.198,-.042),.074)
p=group('bici');cone(p,'40ADAD',(0,0,-.08),.16,.36,.26);cone(p,'F4D3AC',(0,0,.052),.37,.37,.035)
for i in range(31):
    t=random.random()*2*pi;r=random.random()**.5*.26;egg(p,random.choice(['F899AC','FFF2DE','DB4668']),(r*cos(t),r*sin(t),.09+.14*(1-r/.26)),(.09,.08,.074))
stick(p,'DFB77A',(.1,.09,.06),(.3,.1,.46),.024)
p=group('sirdan')
for i in range(6):
    t=i/5;egg(p,'CB984E',(-.14+t*.43,0,-.11+t*t*.37),(.22-.11*t,.17-.08*t,.16-.06*t))
for i in range(6):stick(p,'996736',(-.25+i*.07,-.145,-.12),(-.20+i*.07,-.15,.00+i*.016),.012)
def character(i):
    p=group(['genc','teyze','dayi','hamam'][i]);skin=['C8875C','D69B7D','B67D58','9C592F'][i];cloth=['197E86','914269','BC8450','E57D9D'][i];pants=['24333D','62364A','484D48','72462C'][i]
    shoulder=[.33,.30,.35,.276][i];waist=[.246,.272,.29,.217][i]
    sculpt(p,cloth,[(.81,waist*.87,.164,.018),(.84,waist,.185,.012),(.91,waist+.024,.205,0),(1.03,waist,.218,0),(1.20,shoulder*.91,.225,0),(1.35,shoulder,.206,.007),(1.405,shoulder*.88,.17,.008),(1.47,.139,.116,.005)])
    egg(p,skin,(0,0,1.495),(.118,.118,.115))
    jaw=[.204,.199,.234,.161][i]
    sculpt(p,skin,[(1.466,.069,.09,-.039),(1.504,jaw*.72,.149,-.039),(1.56,jaw,.19,-.029),(1.65,.26,.228,-.013),(1.735,.285,.247,-.004),(1.84,.283,.245,.003),(1.938,.249,.218,.014),(2.007,.184,.166,.017),(2.047,.079,.076,.014)])
    if i==1:
        egg(p,'9E4062',(0,.043,1.83),(.321,.26,.31));egg(p,skin,(0,-.135,1.76),(.234,.16,.23));cone(p,'873957',(0,0,.84),.39,.27,.54)
        for j in range(16):
            t=j*pi/8;egg(p,'E8AA9D',(.31*cos(t),.04+.245*sin(t),1.86+.045*sin(t*3)),(.028,.024,.022))
        egg(p,'BB5C79',(0,.21,1.55),(.22,.09,.23))
    if i==0:
        egg(p,'272326',(0,.022,1.96),(.303,.25,.165))
        for j in range(8):egg(p,'39302F',((j-3.5)*.058,-.15,1.99+.05*cos(j)),(.086,.11,.073))
        stick(p,'EFC467',(-.155,-.18,1.44),(0,-.225,1.27),.018);stick(p,'EFC467',(0,-.225,1.27),(.155,-.18,1.44),.018)
    if i==2:
        egg(p,'4E574C',(0,.01,1.97),(.317,.266,.145));egg(p,'65705B',(0,-.17,1.92),(.30,.22,.042))
        for side in [-1,1]:egg(p,'61504A',(.075*side,-.249,1.65),(.103,.04,.038))
    for side in [-1,1]:
        sx=side*.106;egg(p,'FFF0CE',(sx,-.22,1.80),(.116 if i==3 else .062,.052,.112 if i==3 else .065));egg(p,'372E2A',(sx,-.266,1.8),(.032,.02,.044));egg(p,'FFFBDF',(sx-.012,-.281,1.819),(.01,.006,.012))
        if i!=3:egg(p,skin,(side*.275,0,1.73),(.061,.058,.089))
        else:
            stick(p,'663E2C',(sx,0,1.98),(side*.24,0,2.32),.028,.019);stick(p,'663E2C',(side*.24,0,2.32),(side*.41,-.04,2.39),.019,.009);egg(p,'B07947',(side*.42,-.04,2.39),(.032,.03,.03))
        arm=group('arm'+str(side)+'_'+str(i),p,(.30*side,0,1.38));egg(arm,cloth,(side*.055,0,-.14),(.103,.117,.191));stick(arm,skin,(side*.076,0,-.24),(side*.088,-.115,-.36),.068);egg(arm,skin,(side*.088,-.14,-.36),(.08,.09,.085))
        leg=group('leg'+str(side)+'_'+str(i),p,(.147*side,0,.84))
        egg(leg,pants,(0,.015,-.19),(.136,.139,.231))
        knee=group('knee'+str(side)+'_'+str(i),leg,(0,0,-.38))
        egg(knee,pants,(0,.016,-.135),(.105,.111,.203))
        foot=group('foot'+str(side)+'_'+str(i),knee,(0,0,-.326))
        shoe=['E1BE88','714936','6B4433','C34038'][i]
        egg(foot,shoe,(0,-.058,-.015),(.126,.207,.091))
        egg(foot,'54443C',(0,-.06,-.07),(.13,.205,.038))
        for j in range(3):
            stick(foot,'F4E1BC',(-.054,-.16+j*.032,.038),(.052,-.16+j*.032,.042),.009)

    egg(p,skin,(0,-.25,1.70),(.068,.086,.065))
    if i==3:
        for s in [-1,1]:egg(p,'824C34',(s*.105,.18,1.15),(.128,.10,.345))
    if i==0:
        stick(p,'E7C38A',(-.22,.13,1.46),(.21,.17,1.00),.029);egg(p,'D79D49',(.16,.176,1.04),(.164,.09,.125))
    # A sculpted smile, brows and textile trim keep each silhouette readable at speed.
    for side in [-1,1]:
        stick(p,'51392F',(side*.045,-.242,1.883),(side*.174,-.198,1.907 if i==0 else 1.89),.018,.012)
    egg(p,'773E38',(0,-.221,1.602),(.085,.022,.032))
    egg(p,'F4D4AE',(0,-.24,1.615),(.061,.009,.013))
    if i==0 or i==3:
        stick(p,'F5CEA0',(-.012,-.222,1.25),(-.012,-.222,1.00),.009)
        for s in [-1,1]:
            stick(p,'F2DCC3',(s*.32,-.065,1.42),(s*.385,-.09,1.22),.015)
            stick(p,'183D40' if i==0 else 'A34E70',(s*.12,-.185,1.01),(s*.235,-.15,1.09),.017)
    if i==0:
        egg(p,'AB6937',(.164,.245,1.045),(.13,.04,.079))
        stick(p,'F3D482',(-.21,.165,1.43),(.18,.23,1.02),.026)
        coinface(p,'F3D9A0','01',(-.165,-.196,1.27),.083)
    if i==2:
        for a in range(3):egg(p,'574633',(0,-.225,1.28-.085*a),(.015,.011,.015))
    # Tailored collars, hems and back details visible from the chase camera.
    if i==0:
        egg(p,'20565E',(0,.16,1.42),(.21,.135,.145))
        for side in [-1,1]:
            stick(p,'D6BB88',(side*.26,.135,1.38),(side*.32,.064,1.25),.014)
        egg(p,'233A40',(0,.012,.87),(.294,.203,.064))
    if i==1:
        for side in [-1,1]:
            for j in range(4):
                egg(p,'E9A891',(side*(.11+.023*j),.245-.013*j,1.67+.036*j),(.027,.012,.034))
        egg(p,'E2AE80',(0,.22,1.56),(.059,.036,.041))
    if i==2:
        egg(p,'6D6854',(0,.075,1.22),(.34,.19,.286))
        for side in [-1,1]:
            stick(p,'705641',(side*.19,-.15,1.41),(side*.08,-.21,1.28),.042,.024)
        egg(p,'534235',(0,0,.89),(.29,.19,.044))
    if i==3:
        for side in [-1,1]:
            stick(p,'F5B2C2',(side*.19,-.15,1.42),(side*.045,-.226,1.18),.051,.014)
            for j in range(3):
                egg(p,'AC754E',(side*(.15-.012*j),.246,1.30-j*.09),(.039,.037,.066))
for i in range(4):character(i)
# Batch rigid meshes by pivot, preserving animated limb origins.
from mathutils import Matrix
for node in [o for o in b.context.scene.objects if o.type=='EMPTY']:
    children=[o for o in node.children if o.type=='MESH']
    if not children:continue
    b.ops.object.select_all(action='DESELECT')
    for o in children:o.select_set(True)
    b.context.view_layer.objects.active=children[0];b.ops.object.join()
b.ops.export_scene.gltf(filepath=str(dest/'adana.glb'),export_format='GLB',export_yup=True)
