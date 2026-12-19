"""Original outdoor Derailed switch stand. Run in a new Blender scene.
Clears scene. Writes railway_switch_stand.glb to DERAILED_EXPORT_DIR or Desktop.
"""
import bpy, math, os
from pathlib import Path
from mathutils import Vector
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
def mat(name,c,metal=0,rough=.7):
    m=bpy.data.materials.new(name);m.diffuse_color=(*c,1);m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*c,1);p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=rough
    return m
iron=mat('Oxidised cast iron',(.075,.087,.072),.38,.82)
dark=mat('Greased iron',(.033,.042,.035),.52,.72)
steel=mat('Worn steel',(.24,.25,.22),.65,.53)
rust=mat('Muted oxide red',(.28,.075,.053),.18,.78)
wood=mat('Weathered timber',(.15,.108,.068),.10,.84)
brass=mat('Tarnished brass',(.24,.19,.10),.44,.73)
def finish(o,name,m,bev=0):
    o.name=name;o.data.materials.append(m)
    bpy.ops.object.transform_apply(location=False,rotation=True,scale=True)
    if bev:
        md=o.modifiers.new('Cast edges','BEVEL');md.width=bev;md.segments=2;bpy.ops.object.modifier_apply(modifier=md.name)
        md=o.modifiers.new('Surface normals','WEIGHTED_NORMAL');bpy.ops.object.modifier_apply(modifier=md.name)
    return o
def box(name,m,loc,dim,bev=.012):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc);o=bpy.context.object;o.dimensions=dim;return finish(o,name,m,bev)
def cylinder(name,m,loc,r,d,axis='z',v=24):
    rot={'x':(0,math.pi/2,0),'y':(math.pi/2,0,0),'z':(0,0,0)}[axis]
    bpy.ops.mesh.primitive_cylinder_add(vertices=v,radius=r,depth=d,location=loc,rotation=rot)
    return finish(bpy.context.object,name,m)
def rod(name,m,a,b,r):
    a,b=Vector(a),Vector(b);delta=b-a;bpy.ops.mesh.primitive_cylinder_add(vertices=16,radius=r,depth=delta.length,location=(a+b)/2)
    o=bpy.context.object;o.rotation_euler=delta.to_track_quat('Z','Y').to_euler();return finish(o,name,m)
def join(name,objects,origin):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objects:o.select_set(True)
    bpy.context.view_layer.objects.active=objects[0];bpy.ops.object.join()
    o=bpy.context.object;o.name=name;bpy.context.scene.cursor.location=origin;bpy.ops.object.origin_set(type='ORIGIN_CURSOR');return o
# Base is sunk onto the old concrete/timber plinth. Lever pivot is y=.22 in glTF.
box('Timber foundation',wood,(0,0,.045),(.76,.59,.09),.027)
box('Base casting',iron,(0,0,.111),(.64,.48,.082),.025)
box('Gear cover',iron,(0,.05,.187),(.39,.31,.12),.036)
for y in [-.135,.135]:
    box('Bearing cheek',dark,(0,y,.21),(.24,.073,.19),.022)
    cylinder('Pivot bearing',iron,(0,y,.22),.125,.055,'y')
    cylinder('Bearing cap',steel,(0,y*1.34,.22),.066,.035,'y')
for x in [-.252,.252]:
    for y in [-.168,.168]:
        cylinder('Anchor washer',dark,(x,y,.159),.047,.012,'z',16)
        cylinder('Anchor bolt',steel,(x,y,.176),.027,.036,'z',6)
for side in [-1,1]:
    # shallow stop blocks at both ends of the throw
    box('Throw stop',iron,(side*.245,0,.18),(.115,.12,.10),.015)
    cylinder('Stop pin',steel,(side*.245,0,.241),.024,.035)
box('Bearing plate',brass,(0,-.169,.17),(.12,.010,.048),.006)
# Low clevis on the track-side of the fixed housing matches the existing point rod.
rod('Point link',steel,(-.38,0,.08),(-.13,0,.15),.027)
cylinder('Link pin',iron,(-.32,0,.089),.047,.06,'y')
base=join('SwitchStand',list(bpy.context.scene.objects),(0,0,0))
before=set(bpy.context.scene.objects)
# Arm rests vertically in the exported file. Three.js rotates the pivot around Z.
rod('Operating lever',dark,(0,0,.22),(0,0,.945),.039)
rod('Worn lever face',steel,(0,-.018,.35),(0,-.018,.855),.022)
cylinder('Lever collar',iron,(0,0,.895),.055,.092)
bpy.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=12,radius=1,location=(0,0,1.02))
o=bpy.context.object;o.scale=(.092,.077,.081);finish(o,'Oxblood handle',rust)
for polygon in o.data.polygons: polygon.use_smooth=True
cylinder('Handle retaining pin',steel,(0,0,1.02),.021,.159,'y',12)
arm=join('SwitchArm',[o for o in bpy.context.scene.objects if o not in before],(0,0,.22))
bpy.ops.object.select_all(action='SELECT');bpy.context.view_layer.objects.active=base
folder=Path(os.environ.get('DERAILED_EXPORT_DIR') or (Path(bpy.data.filepath).parent if bpy.data.filepath else Path.home()/'Desktop'));folder.mkdir(parents=True,exist_ok=True)
bpy.ops.export_scene.gltf(filepath=str(folder/'railway_switch_stand.glb'),export_format='GLB',use_selection=True,export_yup=True)
