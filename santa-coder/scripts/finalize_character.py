"""Finalize Santa Coder LIGHT variant: approved head-only variant -> game-ready mesh.

Run INSIDE Blender after build_silhouette.py (light worktree version: the same men's fade
haircut as Fade, but in lighter hair tones; no beard, no moustache, no glasses;
body identical to the base character).

Steps (post-approval production phase):
  1. replace blockout tints with the final material set (8 mats: M_HairLight +
     M_HairFadeLight replace M_EyeBlack + M_HairGray; eyes share M_Charcoal)
  2. assign rigid vertex groups, join into one game-ready mesh
  3. normals / cleanup / triangulation
  4. UV unwrap (Smart UV Project; flat colours need no texture atlas)
  5. build the Rayman-style float rig and rigid-skin the mesh
  6. verify weights + run a rigid deformation check
  7. save santa_coder_light_final.blend
"""
import bpy
import bmesh
import math
import os
from collections import defaultdict
from mathutils import Vector, Matrix

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FINAL_BLEND = os.path.join(ROOT, "santa_coder_light_final.blend")
SIL_COL = "SantaCoder_SILHOUETTE"

# ---------------------------------------------------------------------------
# final material palette (warm faceted style reference; 8 materials total)
# ---------------------------------------------------------------------------
FINAL_MATS = {
    # key: (final name, hex, roughness, metallic)
    "red":       ("M_CoatRed",  "#A9272C", 0.82, 0.00),
    "white":     ("M_FurCream", "#EDE4D5", 0.92, 0.00),
    "skin":      ("M_SkinWarm", "#D49B75", 0.76, 0.00),
    "nose":      ("M_NoseRose", "#C36C56", 0.76, 0.00),
    "coal":      ("M_Charcoal", "#241F1C", 0.62, 0.00),  # belt, feet, eyes
    "gold":      ("M_Brass",    "#D2A045", 0.36, 0.55),
    "hair_dark": ("M_HairLight",     "#9C7752", 0.82, 0.00),  # light-brown top hair + eyebrows
    "hair_fade": ("M_HairFadeLight", "#C6AE95", 0.90, 0.00),  # light faded sides / back
}

BODY_PARTS = {"Torso_Cube", "Coat_HemTrim", "Belt", "Belt_Buckle", "Belt_BuckleInset", "Coat_Collar"}
SPECIAL_GROUPS = {
    "Hand_L_Ball": "Hand.L",
    "Hand_R_Ball": "Hand.R",
    "Foot_L_Ball": "Foot.L",
    "Foot_R_Ball": "Foot.R",
}

# name, head, tail, parent
BONES = [
    ("Root",   (0.0, 0.0, 0.000), (0.0, 0.0, 0.170), None),
    ("Body",   (0.0, 0.0, 0.340), (0.0, 0.0, 0.640), "Root"),
    ("Head",   (0.0, 0.0, 0.740), (0.0, 0.0, 1.300), "Body"),
    ("Hand.L", (0.292, -0.015, 0.490), (0.292, -0.015, 0.570), "Body"),
    ("Hand.R", (-0.292, -0.015, 0.465), (-0.292, -0.015, 0.545), "Body"),
    ("Foot.L", (0.120, -0.025, 0.096), (0.120, -0.025, 0.176), "Body"),
    ("Foot.R", (-0.120, -0.025, 0.096), (-0.120, -0.025, 0.176), "Body"),
]


def srgb_hex(h):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255.0 for i in (0, 2, 4)]
    lin = [(v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4) for v in c]
    return (*lin, 1.0)


def make_final_mat(name, hex_col, roughness, metallic):
    m = bpy.data.materials.get(name)
    if m is not None:
        bpy.data.materials.remove(m)
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    col = srgb_hex(hex_col)
    bsdf.inputs["Base Color"].default_value = col
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    m.diffuse_color = col
    m.roughness = roughness
    m.metallic = metallic
    # all fade-variant hair shells are closed (hidden inner closure)
    m.use_backface_culling = True
    return m


def tri_count(me):
    return sum(len(p.vertices) - 2 for p in me.polygons)


def main():
    scene = bpy.context.scene
    col = bpy.data.collections.get(SIL_COL)
    if col is None:
        raise RuntimeError("Run build_silhouette.py first; collection not found: " + SIL_COL)
    # only keep the approved parts from this collection
    parts = [ob for ob in col.objects if ob.type == "MESH"]
    if any(ob.name.startswith("Glasses") for ob in parts):
        raise RuntimeError("Glasses must NOT be present in the fade variant")
    if any(ob.name == "Beard" for ob in parts):
        raise RuntimeError("Beard must NOT be present in the fade variant")
    if any(ob.name.startswith("Beard_Tuft") for ob in parts):
        raise RuntimeError("Beard side tufts (rogovi) must NOT be present")
    if any(ob.name.startswith("Moustache") for ob in parts):
        raise RuntimeError("Moustache must NOT be present in the fade variant")
    for must in ("Hair_Fade", "Hair_Top", "Hair_Quiff", "Hair_TopTuft"):
        if bpy.data.objects.get(must) is None:
            raise RuntimeError(f"Missing fade hair part: {must}")
    if not parts:
        raise RuntimeError("No parts found")

    # make sure we are in object mode with nothing selected
    if bpy.context.object is not None and bpy.context.object.mode != "OBJECT":
        bpy.ops.object.mode_set(mode="OBJECT")
    bpy.ops.object.select_all(action="DESELECT")

    # ---- 1. final materials ------------------------------------------------
    mats = {k: make_final_mat(*v) for k, v in FINAL_MATS.items()}
    for ob in parts:
        me = ob.data
        for i, slot in enumerate(ob.material_slots):
            old = slot.material.name if slot.material else ""
            key = old[4:] if old.startswith("BLK_") else old
            if key not in mats:
                raise RuntimeError(f"Unexpected blockout material {old!r} on {ob.name}")
            slot.material = mats[key]

    # ---- 2. rigid vertex groups + join ------------------------------------
    for ob in parts:
        ob.vertex_groups.clear()
        if ob.name in SPECIAL_GROUPS:
            group = SPECIAL_GROUPS[ob.name]
        elif ob.name in BODY_PARTS:
            group = "Body"
        else:
            group = "Head"
        vg = ob.vertex_groups.new(name=group)
        vg.add(list(range(len(ob.data.vertices))), 1.0, "REPLACE")

    # active object becomes the joined object, so prefer the torso cube as base
    base = bpy.data.objects.get("Torso_Cube") or parts[0]
    for ob in parts:
        ob.select_set(True)
    bpy.context.view_layer.objects.active = base
    bpy.ops.object.join()
    mesh_ob = bpy.context.view_layer.objects.active
    mesh_ob.name = "SantaCoder"
    mesh_ob.data.name = "SantaCoder_Mesh"
    me = mesh_ob.data

    # ---- 3. cleanup, normals, triangulate ----------------------------------
    bm = bmesh.new()
    bm.from_mesh(me)
    pre_verts, pre_faces = len(bm.verts), len(bm.faces)
    bmesh.ops.remove_doubles(bm, verts=list(bm.verts), dist=1e-5)
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    bmesh.ops.triangulate(bm, faces=list(bm.faces), quad_method="BEAUTY", ngon_method="BEAUTY")
    nonmanifold = [e for e in bm.edges if not e.is_manifold]
    boundary = [e for e in bm.edges if e.is_boundary]
    loose = [v for v in bm.verts if not v.link_edges]
    ngons = [f for f in bm.faces if len(f.verts) > 3]
    tris = sum(len(f.verts) - 2 for f in bm.faces)
    bm.to_mesh(me)
    bm.free()
    me.update()
    for p in me.polygons:
        p.use_smooth = False
    fixed = me.validate(verbose=False)
    # remove unused material slots (join can leave duplicates)
    bpy.context.view_layer.objects.active = mesh_ob
    mesh_ob.select_set(True)
    try:
        bpy.ops.object.material_slot_remove_unused()
    except Exception as exc:
        print("material_slot_remove_unused skipped:", exc)
    used_mats = [s.material.name for s in mesh_ob.material_slots if s.material]

    print("MESH CLEANUP:")
    print(f"  verts {pre_verts} -> {len(me.vertices)} | faces {pre_faces} -> {len(me.polygons)} | tris {tris}")
    print(f"  non-manifold edges: {len(nonmanifold)} | boundary edges: {len(boundary)} | loose verts: {len(loose)} | ngons: {len(ngons)} | validate_fixed: {fixed}")

    # ---- 4. UV unwrap ------------------------------------------------------
    if not me.uv_layers:
        me.uv_layers.new(name="UVMap")
    bpy.ops.object.select_all(action="DESELECT")
    mesh_ob.select_set(True)
    bpy.context.view_layer.objects.active = mesh_ob
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(66.0), island_margin=0.02,
                             area_weight=0.0, correct_aspect=True, scale_to_bounds=False)
    bpy.ops.object.mode_set(mode="OBJECT")
    uv = me.uv_layers.active
    uv_name = uv.name if uv else None

    # ---- 5. armature -------------------------------------------------------
    arm_data = bpy.data.armatures.new("SantaCoder_Rig")
    rig = bpy.data.objects.new("SantaCoder_Rig", arm_data)
    col.objects.link(rig)
    bpy.ops.object.select_all(action="DESELECT")
    rig.select_set(True)
    bpy.context.view_layer.objects.active = rig
    bpy.ops.object.mode_set(mode="EDIT")
    ebones = arm_data.edit_bones
    for name, head, tail, parent in BONES:
        eb = ebones.new(name)
        eb.head = Vector(head)
        eb.tail = Vector(tail)
        eb.roll = 0.0
        eb.use_deform = name != "Root"
        if parent:
            eb.parent = ebones[parent]
            eb.use_connect = False
    bpy.ops.object.mode_set(mode="OBJECT")

    # rigid skin: armature modifier + existing 1.0 vertex groups
    mesh_ob.parent = rig
    mod = mesh_ob.modifiers.new("Armature", "ARMATURE")
    mod.object = rig
    mod.use_vertex_groups = True
    mod.use_bone_envelopes = False

    # ---- 6. verify skinning + rigid deformation check ----------------------
    gidx = {vg.index: vg.name for vg in mesh_ob.vertex_groups}
    counts = defaultdict(int)
    weight_errors = 0
    for v in me.vertices:
        if len(v.groups) != 1 or abs(v.groups[0].weight - 1.0) > 1e-6:
            weight_errors += 1
        for g in v.groups:
            counts[gidx[g.group]] += 1
    print("VERTEX GROUPS (rigid 1.0):", dict(counts), "| bad weights:", weight_errors)
    assert weight_errors == 0, "all vertices must be rigidly weighted (1 group @ 1.0)"

    # quick rigid deformation test: lift left hand and twist the head, verify
    # that exactly the expected islands moved
    rig.rotation_mode = "XYZ"
    bpy.context.view_layer.objects.active = rig
    bpy.ops.object.mode_set(mode="POSE")
    pb_hand = rig.pose.bones["Hand.L"]
    pb_head = rig.pose.bones["Head"]
    pb_hand.location = (0.0, 0.25, 0.0)          # local Y = along bone (up)
    pb_head.rotation_mode = "XYZ"
    pb_head.rotation_euler = (0.0, math.radians(20.0), 0.0)
    bpy.context.view_layer.update()
    deps = bpy.context.evaluated_depsgraph_get()
    ev = mesh_ob.evaluated_get(deps)
    ev_me = ev.to_mesh()
    moved = defaultdict(int)
    for i, v in enumerate(me.vertices):
        if (v.co - ev_me.vertices[i].co).length > 1e-4:
            moved[gidx[v.groups[0].group]] += 1
    print("RIGID DEFORM TEST - moved vertices per group:", dict(moved))
    ev.to_mesh_clear()
    # reset pose
    for pb in rig.pose.bones:
        pb.location = (0.0, 0.0, 0.0)
        pb.rotation_mode = "XYZ"
        pb.rotation_euler = (0.0, 0.0, 0.0)
        pb.scale = (1.0, 1.0, 1.0)
    bpy.context.view_layer.update()
    bpy.ops.object.mode_set(mode="OBJECT")

    # confirm evaluated mesh matches rest after reset
    deps = bpy.context.evaluated_depsgraph_get()
    ev = mesh_ob.evaluated_get(deps)
    ev_me = ev.to_mesh()
    max_dev = max((v.co - e.co).length for v, e in zip(me.vertices, ev_me.vertices))
    ev.to_mesh_clear()
    print("rest-pose max deviation after reset:", round(max_dev, 8))

    # ---- 7. scene housekeeping + save --------------------------------------
    col.name = "SantaCoder"
    # delete any leftover preview objects/collections from earlier passes
    for ob in list(bpy.data.objects):
        if ob not in (mesh_ob, rig):
            bpy.data.objects.remove(ob, do_unlink=True)
    for c in list(bpy.data.collections):
        if c.name != "SantaCoder":
            bpy.data.collections.remove(c)
    # purge old blockout materials / orphan data
    for m in list(bpy.data.materials):
        if m.users == 0 or m.name.startswith("BLK_"):
            bpy.data.materials.remove(m)

    scene["character_name"] = "Santa Coder Light"
    scene["character_stage"] = "FINAL LIGHT VARIANT - head-only change: men's fade haircut in LIGHTER hair (light-brown top, light faded sides/back), no beard, no moustache, no glasses; rigid float rig"
    scene["character_tri_count"] = tri_count(me)
    scene["character_vert_count"] = len(me.vertices)
    scene["character_material_count"] = len(used_mats)
    mesh_ob["tri_count"] = tri_count(me)
    mesh_ob["style_reference"] = "See README.md - character style rules"
    rig["rig_type"] = "Rayman-style rigid float puppet (rigid 1.0 weights per part)"
    scene.unit_settings.system = "METRIC"
    scene.unit_settings.scale_length = 1.0

    bpy.ops.object.select_all(action="DESELECT")
    mesh_ob.select_set(True)
    bpy.context.view_layer.objects.active = mesh_ob
    bpy.ops.wm.save_as_mainfile(filepath=FINAL_BLEND)

    uv_ext = None
    if uv:
        us = [d.uv[0] for d in uv.data]
        vs = [d.uv[1] for d in uv.data]
        uv_ext = (round(min(us), 3), round(max(us), 3), round(min(vs), 3), round(max(vs), 3))
    print("FINAL MESH:", mesh_ob.name, "| tris", tri_count(me), "| verts", len(me.vertices),
          "| UV layer", uv_name, "| UV extents (u0,u1,v0,v1):", uv_ext)
    print("MATERIALS:", used_mats)
    print("RIG BONES:", [b.name for b in arm_data.bones])
    print("SAVED:", FINAL_BLEND)


main()
