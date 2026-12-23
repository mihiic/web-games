"""Round-trip validation of the exported GLB and FBX inside the live Blender session.

Imports each file, inspects the result, removes the imported objects again and
writes export_validation.json. The saved .blend is never modified by this script.
"""
import bpy
import os
import json

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GLB = os.path.join(ROOT, "santa_coder_light.glb")
FBX = os.path.join(ROOT, "santa_coder_light.fbx")


def inspect(label, objects):
    meshes = [o for o in objects if o.type == "MESH"]
    arms = [o for o in objects if o.type == "ARMATURE"]
    out = {"label": label, "meshes": len(meshes), "armatures": len(arms)}
    if meshes:
        ob = meshes[0]
        me = ob.data
        out["mesh_name"] = ob.name
        out["tris"] = sum(len(p.vertices) - 2 for p in me.polygons)
        out["verts"] = len(me.vertices)
        out["materials"] = [m.name for m in me.materials if m]
        out["uv_layers"] = [u.name for u in me.uv_layers]
        out["vertex_groups"] = [g.name for g in ob.vertex_groups]
        out["modifiers"] = [(m.type, m.object.name if getattr(m, "object", None) else None) for m in ob.modifiers]
        out["dimensions"] = [round(v, 3) for v in ob.dimensions]
        out["smooth_faces"] = sum(1 for p in me.polygons if p.use_smooth)
        # world-space bounds (evaluated)
        bpy.context.view_layer.update()
        coords = [ob.matrix_world @ __import__("mathutils").Vector(c) for c in ob.bound_box]
        out["bounds_min"] = [round(min(c[i] for c in coords), 3) for i in range(3)]
        out["bounds_max"] = [round(max(c[i] for c in coords), 3) for i in range(3)]
    if arms:
        arm = arms[0]
        out["armature_name"] = arm.name
        out["bones"] = [b.name for b in arm.data.bones]
        out["bone_parents"] = {b.name: (b.parent.name if b.parent else None) for b in arm.data.bones}
    print("VALIDATION " + json.dumps(out, ensure_ascii=False))
    return out


def remove_new(before):
    for ob in list(bpy.data.objects):
        if ob not in before:
            data = ob.data
            bpy.data.objects.remove(ob, do_unlink=True)
            if data is not None and data.users == 0:
                if isinstance(data, bpy.types.Mesh):
                    bpy.data.meshes.remove(data)
    for col in list(bpy.data.collections):
        if not col.objects and not col.children:
            bpy.data.collections.remove(col)


before = set(bpy.data.objects)
# disable_bone_shape avoids the importer adding its own icosphere bone-display object
bpy.ops.import_scene.gltf(filepath=GLB, disable_bone_shape=True)
glb_objs = [o for o in bpy.data.objects if o not in before]
glb = inspect("GLB", glb_objs)
remove_new(before)

before = set(bpy.data.objects)
bpy.ops.import_scene.fbx(filepath=FBX)
fbx_objs = [o for o in bpy.data.objects if o not in before]
fbx = inspect("FBX", fbx_objs)
remove_new(before)

with open(os.path.join(ROOT, "export_validation_light.json"), "w") as f:
    json.dump({"glb": glb, "fbx": fbx}, f, indent=2, ensure_ascii=False)
print("WROTE export_validation_light.json")
