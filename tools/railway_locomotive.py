"""Derailed's original compact diesel locomotive. Blender 3.6/4.x.
Run in a NEW Blender file: this script clears the scene.
Export: beside the saved .blend file (Desktop if unsaved), or DERAILED_EXPORT_DIR.
Blender axes X cross-track, Y rearwards, Z up; GLB front faces +Z.
"""
import bpy, math, os
from mathutils import Vector
from pathlib import Path

bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
for m in list(bpy.data.materials):
    if m.users == 0: bpy.data.materials.remove(m)

def mat(name, rgba, metal=0, rough=.75, emission=0):
    m=bpy.data.materials.new(name); m.diffuse_color=(*rgba,1);m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value=(*rgba,1)
    p.inputs['Metallic'].default_value=metal
    p.inputs['Roughness'].default_value=rough
    if emission:
        e=p.inputs.get('Emission Color') or p.inputs.get('Emission')
        if e is not None: e.default_value=(*rgba,1)
        s=p.inputs.get('Emission Strength')
        if s is not None: s.default_value=emission
    return m

paint=mat('Weathered olive enamel',(.105,.132,.105),.26,.73)
edge=mat('Faded sage trim',(.19,.215,.17),.25,.7)
dark=mat('Charcoal iron',(.045,.052,.045),.45,.78)
roof=mat('Sooted roof',(.065,.077,.069),.25,.82)
glass=mat('Smoked blue-green glazing',(.039,.083,.087),.28,.31)
rubber=mat('Window seals and vents',(.022,.028,.026),.1,.88)
brass=mat('Tarnished ochre',(.32,.25,.11),.36,.69)
steel=mat('Wheel rims',(.19,.20,.18),.62,.55)
lamp=mat('Warm headlight',(.98,.86,.60),.0,.36,3.0)
tail=mat('Dark red marker glass',(.24,.035,.023),.05,.47,.25)

def finish(o,name,m,bev=0,smooth=False):
    o.name=name;o.data.materials.append(m)
    if bev:
        bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
        mod=o.modifiers.new('Rounded edges','BEVEL');mod.width=bev;mod.segments=2
        bpy.ops.object.modifier_apply(modifier=mod.name)
        mod=o.modifiers.new('Weighted surface normals','WEIGHTED_NORMAL')
        bpy.ops.object.modifier_apply(modifier=mod.name)
    if smooth:
        for p in o.data.polygons:p.use_smooth=True
    return o

def box(name,m,loc,dim,bev=.015):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc);o=bpy.context.object;o.dimensions=dim
    return finish(o,name,m,bev)

def cyl(name,m,loc,r,depth,axis='z',vertices=24):
    rot={'x':(0,math.pi/2,0),'y':(math.pi/2,0,0),'z':(0,0,0)}[axis]
    bpy.ops.mesh.primitive_cylinder_add(vertices=vertices,radius=r,depth=depth,location=loc,rotation=rot)
    return finish(bpy.context.object,name,m)

def rod(name,m,a,b,r=.027):
    a,b=Vector(a),Vector(b);v=b-a
    bpy.ops.mesh.primitive_cylinder_add(vertices=10,radius=r,depth=v.length,location=(a+b)/2)
    o=bpy.context.object;o.rotation_euler=v.to_track_quat('Z','Y').to_euler()
    return finish(o,name,m)

def join_group(name,objects,origin=None):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objects:o.select_set(True)
    bpy.context.view_layer.objects.active=objects[0]
    bpy.ops.object.join();o=bpy.context.object;o.name=name
    if origin is not None:
        bpy.context.scene.cursor.location=origin
        bpy.ops.object.origin_set(type='ORIGIN_CURSOR')
    return o

# Body, narrow running boards, chamfered cab and longitudinal engine housing.
box('Main chassis',dark,(0,5.45,.78),(2.40,10.95,.39),.06)
box('Engine housing',paint,(0,6.92,1.64),(2.12,7.70,1.42),.13)
box('Hood cap',roof,(0,6.92,2.37),(2.15,7.72,.16),.05)
box('Driving cab',paint,(0,1.82,1.98),(2.22,3.52,2.25),.13)
box('Cab roof',roof,(0,1.82,3.15),(2.39,3.69,.21),.1)
box('Front apron',dark,(0,.04,.58),(2.22,.32,.43),.045)
box('Rear apron',dark,(0,10.94,.58),(2.22,.26,.43),.035)
box('Fuel tank',dark,(0,5.42,.49),(1.65,2.76,.47),.10)
box('Exhaust base',dark,(0,4.4,2.48),(.54,.64,.16),.03)
box('Exhaust stack',roof,(0,4.4,2.65),(.32,.38,.36),.03)
for side in (-1,1):
    x=side
    box('Running board',dark,(x*1.13,5.47,.99),(.22,10.88,.13),.025)
    box('Faded lower stripe',brass,(x*1.125,1.82,1.14),(.024,3.34,.065),.007)
    box('Hood trim',edge,(x*1.065,6.92,1.11),(.025,7.48,.055),.008)
    # Large cab side windows (opaque dark glass, not transparent).
    for yy in (.82,1.98):
        box('Cab side gasket',rubber,(x*1.111,yy,2.65),(.038,.97,.69),.045)
        box('Cab side pane',glass,(x*1.137,yy,2.65),(.021,.86,.58),.029)
    box('Cab access panel',edge,(x*1.12,2.69,1.61),(.032,.70,.87),.025)
    box('Access panel inset',paint,(x*1.14,2.69,1.61),(.024,.62,.79),.02)
    rod('Cab door handle',steel,(x*1.165,2.49,1.58),(x*1.165,2.49,1.82),.022)
    for yy in (4.55,6.3,8.05,9.8):
        box('Engine access plate',edge,(x*1.066,yy,1.75),(.023,1.48,1.00),.025)
        box('Engine access inset',paint,(x*1.083,yy,1.75),(.022,1.41,.93),.025)
        for k in range(5):
            box('Vent slat',rubber,(x*1.102,yy,1.53+k*.115),(.025,1.13,.052),.008)
    # Front glazing, brass-painted surrounds, recessed headlamps.
    box('Windscreen gasket',rubber,(x*.55,.047,2.65),(.93,.065,.72),.045)
    box('Windscreen glass',glass,(x*.55,.009,2.65),(.82,.035,.60),.035)
    rod('Wiper',dark,(x*.22,-.018,2.43),(x*.70,-.018,2.74),.014)
    cyl('Headlamp housing',dark,(x*.78,-.008,1.85),.183,.16,'y')
    cyl('Tarnished lamp bezel',brass,(x*.78,-.101,1.85),.159,.035,'y')
    cyl('Headlamp lens',lamp,(x*.78,-.124,1.85),.126,.025,'y')
    box('Front stripe',brass,(x*.52,.035,1.13),(.97,.045,.085),.012)
    cyl('Front buffer stalk',dark,(x*.78,-.16,.65),.095,.25,'y')
    cyl('Front buffer plate',steel,(x*.78,-.29,.65),.15,.055,'y')
    cyl('Rear marker',tail,(x*.78,10.85,1.78),.10,.055,'y')
    # Handrails and end steps.
    for yy in (.35,3.22,10.48):
        rod('Grab rail',steel,(x*1.16,yy,1.06),(x*1.16,yy,1.76),.023)
    for yy in (.38,10.50):
        for zz in (.53,.73):
            box('Footstep',dark,(x*1.13,yy,zz),(.30,.40,.075),.012)
box('Front coupler',dark,(0,-.24,.49),(.32,.50,.21),.03)
box('Rear coupler',dark,(0,11.15,.49),(.32,.43,.21),.03)
body=join_group('LocomotiveBody',list(bpy.context.scene.objects),(0,0,0))

# Rail head is y=.197 in glTF, centers +/- .55. Wheel radius .42.
# Independent bogies and axles are exported with meaningful local pivots.
for i,yy in enumerate((2.05,8.65)):
    before=set(bpy.context.scene.objects)
    box('Bogie frame',dark,(0,yy,.57),(1.52,2.12,.38),.05)
    for side in (-1,1):
        for d in (-.67,.67):
            box('Axle housing',dark,(side*.72,yy+d,.615),(.20,.35,.29),.035)
        for d in (-.27,.27):
            cyl('Suspension spring',steel,(side*.71,yy+d,.72),.095,.32,'z',16)
    bogie=join_group('Bogie'+str(i),[o for o in bpy.context.scene.objects if o not in before],(0,yy,0))
    for j,d in enumerate((-.67,.67)):
        y=yy+d;before=set(bpy.context.scene.objects)
        cyl('Axle',dark,(0,y,.617),.105,1.26,'x')
        for side in (-1,1):
            x=side*.55
            cyl('Wheel tread',steel,(x,y,.617),.42,.145,'x',32)
            cyl('Wheel flange',dark,(x-side*.075,y,.617),.447,.043,'x',32)
            cyl('Wheel face',dark,(x+side*.079,y,.617),.338,.024,'x',32)
            cyl('Wheel hub',steel,(x+side*.105,y,.617),.127,.055,'x',20)
            for k in range(6):
                a=k*math.tau/6
                cyl('Wheel bolt',steel,(x+side*.10,y+math.cos(a)*.235,.617+math.sin(a)*.235),.032,.038,'x',10)
        axle=join_group(f'Axle{i}_{j}',[o for o in bpy.context.scene.objects if o not in before],(0,y,.617))
        mw=axle.matrix_world.copy();axle.parent=bogie;axle.matrix_world=mw

bpy.context.scene.cursor.location=(0,0,0)
bpy.ops.object.select_all(action='DESELECT')
for o in bpy.context.scene.objects:o.select_set(True)
bpy.context.view_layer.objects.active=body
folder=Path(os.environ.get('DERAILED_EXPORT_DIR') or (Path(bpy.data.filepath).parent if bpy.data.filepath else Path.home()/'Desktop'))
folder.mkdir(parents=True,exist_ok=True)
bpy.ops.export_scene.gltf(filepath=str(folder/'railway_locomotive.glb'),export_format='GLB',use_selection=True,export_yup=True)
print('Derailed locomotive exported:',folder/'railway_locomotive.glb')
