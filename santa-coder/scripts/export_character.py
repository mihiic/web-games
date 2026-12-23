"""Export the LIGHT variant (mesh + armature only) to GLB and FBX.

Run inside Blender on santa_coder_light_final.blend (after finalize_character.py).
"""
import bpy
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GLB = os.path.join(ROOT, "santa_coder_light.glb")
FBX = os.path.join(ROOT, "santa_coder_light.fbx")

mesh_ob = bpy.data.objects["SantaCoder"]
rig = bpy.data.objects["SantaCoder_Rig"]

# rest pose
for pb in rig.pose.bones:
    pb.location = (0.0, 0.0, 0.0)
    pb.rotation_mode = "XYZ"
    pb.rotation_euler = (0.0, 0.0, 0.0)
    pb.scale = (1.0, 1.0, 1.0)
bpy.context.view_layer.update()

# only the character goes into the exports (no studio, no lights, no cameras)
bpy.ops.object.select_all(action="DESELECT")
mesh_ob.select_set(True)
rig.select_set(True)
bpy.context.view_layer.objects.active = rig


def filter_kwargs(op, kwargs):
    valid = {p.identifier for p in op.get_rna_type().properties}
    good = {k: v for k, v in kwargs.items() if k in valid}
    skipped = sorted(set(kwargs) - set(good))
    if skipped:
        print("skipped unsupported args:", skipped)
    return good


gltf_kwargs = dict(
    filepath=GLB,
    export_format="GLB",
    use_selection=True,
    export_apply=False,
    export_yup=True,
    export_texcoords=True,
    export_normals=True,
    export_materials="EXPORT",
    export_cameras=False,
    export_lights=False,
    export_animations=False,
    export_skins=True,
    export_morph=False,
    export_extras=True,
    export_def_bones=False,
    export_rest_position_armature=True,
    export_try_sparse_sk=False,
)
bpy.ops.export_scene.gltf(**filter_kwargs(bpy.ops.export_scene.gltf, gltf_kwargs))
print("GLB exported:", GLB, os.path.getsize(GLB), "bytes")

fbx_kwargs = dict(
    filepath=FBX,
    use_selection=True,
    object_types={"ARMATURE", "MESH"},
    use_mesh_modifiers=False,
    add_leaf_bones=False,
    mesh_smooth_type="FACE",
    use_triangles=True,
    bake_anim=False,
    apply_scale_options="FBX_SCALE_ALL",
    use_custom_props=True,
    axis_forward="-Z",
    axis_up="Y",
    use_space_transform=True,
    bake_space_transform=False,
    path_mode="AUTO",
    embed_textures=False,
)
bpy.ops.export_scene.fbx(**filter_kwargs(bpy.ops.export_scene.fbx, fbx_kwargs))
print("FBX exported:", FBX, os.path.getsize(FBX), "bytes")

# leave selection on the mesh for convenience
bpy.ops.object.select_all(action="DESELECT")
mesh_ob.select_set(True)
bpy.context.view_layer.objects.active = mesh_ob
print("EXPORT DONE")
