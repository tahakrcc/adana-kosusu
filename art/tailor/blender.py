"""Run in Blender with: blender -b -t 2 --factory-startup -P art/tailor/blender.py"""
from pathlib import Path
import bpy
root=Path(__file__).resolve().parents[2]
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.unit_settings.system='METRIC'
scene.name='Adana • Karakter Atölyesi'
bpy.ops.import_scene.gltf(filepath=str(root/'art/raw/Adana-Atolye.glb'), import_pack_images=True)
for idx,name in enumerate(['genc','teyze','dayi','hamam','usta']):
    parent=bpy.data.objects[name]
    parent.location.x=(idx-2)*1.22
    col=bpy.data.collections.new(['01 • Mahallenin kekosu','02 • Teyze','03 • Dayı','04 • Hamam Can','05 • Kebap Ustası'][idx])
    scene.collection.children.link(col)
    for part in [parent,*parent.children_recursive]:
        for old in list(part.users_collection):old.objects.unlink(part)
        col.objects.link(part)
        if part.type=='EMPTY':part.empty_display_size=.045
    print(name,len(parent.children_recursive))
bpy.ops.object.select_all(action='DESELECT')
for area in (bpy.context.screen.areas if bpy.context.screen else []):
    if area.type=='VIEW_3D':
        view=area.spaces.active
        view.region_3d.view_location=(0,0,1)
        view.region_3d.view_distance=5
        view.region_3d.view_rotation=(.7071,.7071,0,0)
        view.region_3d.view_perspective='ORTHO'
        view.shading.type='MATERIAL'
        view.overlay.show_overlays=False
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=str(root/'art/Adana-Atolye.blend'),compress=True)
