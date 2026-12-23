"""Fast Workbench previews + rig pose tests for the LIGHT variant final asset.

No look-dev: plain, accurate Workbench renders used for the README turnaround
and the rigid-skin proof sheet. Does NOT modify the saved final .blend.
"""
import bpy
import math
import os
from mathutils import Vector

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "previews")
os.makedirs(OUT, exist_ok=True)
TECH_COL = "PREVIEW_FinalTech"
BG_HEX = "#E8DFD1"

scene = bpy.context.scene
mesh_ob = bpy.data.objects["SantaCoder"]
rig = bpy.data.objects["SantaCoder_Rig"]


def srgb_hex(h):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255.0 for i in (0, 2, 4)]
    lin = [(v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4) for v in c]
    return (*lin, 1.0)


def reset_pose():
    for pb in rig.pose.bones:
        pb.location = (0.0, 0.0, 0.0)
        pb.rotation_mode = "XYZ"
        pb.rotation_euler = (0.0, 0.0, 0.0)
        pb.scale = (1.0, 1.0, 1.0)
    bpy.context.view_layer.update()


def apply_pose(pose):
    reset_pose()
    for bone, (loc, rot_deg) in pose.items():
        pb = rig.pose.bones[bone]
        pb.rotation_mode = "XYZ"
        pb.location = loc
        pb.rotation_euler = [math.radians(a) for a in rot_deg]
    bpy.context.view_layer.update()


# temporary technical camera collection
old = bpy.data.collections.get(TECH_COL)
if old is not None:
    for ob in list(old.objects):
        data = ob.data
        bpy.data.objects.remove(ob, do_unlink=True)
        if data is not None and data.users == 0:
            bpy.data.cameras.remove(data)
    bpy.data.collections.remove(old)
tech = bpy.data.collections.new(TECH_COL)
scene.collection.children.link(tech)
cam_data = bpy.data.cameras.new("TechCam")
cam = bpy.data.objects.new("TechCam", cam_data)
tech.objects.link(cam)
cam_data.type = "ORTHO"
cam_data.clip_start = 0.1
cam_data.clip_end = 60.0
scene.camera = cam


def set_camera(loc, target, ortho):
    cam.location = Vector(loc)
    cam.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    cam_data.ortho_scale = ortho


# render config
scene.render.engine = "BLENDER_WORKBENCH"
scene.render.resolution_x = 900
scene.render.resolution_y = 1200
scene.render.resolution_percentage = 100
scene.render.film_transparent = False
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGB"
scene.render.image_settings.color_depth = "8"
scene.render.image_settings.compression = 25
scene.display.render_aa = "16"
try:
    scene.view_settings.view_transform = "Standard"
    scene.view_settings.look = "None"
except Exception as exc:
    print("view settings warning:", exc)
scene.view_settings.exposure = 0.0
scene.view_settings.gamma = 1.0

sh = scene.display.shading
sh.background_type = "VIEWPORT"
sh.background_color = srgb_hex(BG_HEX)[:3]


def setup_clay():
    sh.light = "STUDIO"
    sh.studio_light = "paint.sl"
    sh.color_type = "MATERIAL"
    sh.show_shadows = True
    sh.shadow_intensity = 0.28
    sh.show_cavity = True
    sh.cavity_type = "BOTH"
    sh.cavity_ridge_factor = 0.65
    sh.cavity_valley_factor = 1.15
    sh.curvature_ridge_factor = 0.65
    sh.curvature_valley_factor = 1.0
    sh.show_specular_highlight = False
    sh.show_object_outline = False
    sh.studiolight_rotate_z = math.radians(-15.0)


def setup_silhouette():
    sh.light = "FLAT"
    sh.color_type = "SINGLE"
    sh.single_color = (0.010, 0.009, 0.008)
    sh.show_shadows = False
    sh.show_cavity = False
    sh.show_specular_highlight = False
    sh.show_object_outline = False


CENTER = Vector((0.0, -0.055, 0.91))
VIEWS = {
    "front": dict(loc=(0.0, -9.0, 0.91), target=CENTER, ortho=2.12),
    "threequarter": dict(loc=(5.10, -7.80, 2.60), target=CENTER, ortho=2.16),
    "side": dict(loc=(9.0, -0.055, 0.91), target=CENTER, ortho=2.12),
    "back": dict(loc=(0.0, 9.0, 0.91), target=CENTER, ortho=2.12),
    "silhouette_front": dict(loc=(0.0, -9.0, 0.91), target=CENTER, ortho=2.12),
    "silhouette_threequarter": dict(loc=(5.10, -7.80, 2.60), target=CENTER, ortho=2.16),
}

reset_pose()

# --- turnaround / silhouette views -----------------------------------------
setup_clay()
for name in ("front", "threequarter", "side", "back"):
    set_camera(**VIEWS[name])
    scene.render.filepath = os.path.join(OUT, f"light_{name}.png")
    bpy.ops.render.render(write_still=True)
    print("rendered", scene.render.filepath)

setup_silhouette()
for name in ("silhouette_front", "silhouette_threequarter"):
    set_camera(**VIEWS[name])
    scene.render.filepath = os.path.join(OUT, f"light_{name}.png")
    bpy.ops.render.render(write_still=True)
    print("rendered", scene.render.filepath)

# --- rig pose tests (Workbench, 3/4) ----------------------------------------
POSES = {
    "pose_A": {
        "Hand.L": ((0.24, 0.20, 0.0), (0.0, 25.0, 0.0)),
        "Hand.R": ((-0.24, 0.14, 0.0), (0.0, -20.0, 0.0)),
        "Head": ((0.0, 0.0, 0.0), (0.0, 14.0, 9.0)),
    },
    "pose_B": {
        "Foot.L": ((0.10, 0.10, 0.0), (28.0, 0.0, 0.0)),
        "Foot.R": ((-0.10, 0.03, 0.0), (-24.0, 0.0, 0.0)),
        "Hand.L": ((0.0, 0.10, 0.0), (0.0, -15.0, 0.0)),
        "Hand.R": ((0.0, -0.03, 0.0), (0.0, 15.0, 0.0)),
        "Head": ((0.0, 0.0, 0.0), (0.0, -10.0, -6.0)),
    },
    "pose_C": {
        "Body": ((0.0, 0.05, 0.0), (0.0, -14.0, 12.0)),
        "Head": ((0.0, 0.0, 0.0), (8.0, 16.0, 0.0)),
        "Hand.R": ((-0.18, 0.20, 0.0), (0.0, -30.0, 0.0)),
        "Hand.L": ((0.0, 0.06, 0.0), (0.0, 20.0, 0.0)),
        "Foot.L": ((0.03, 0.06, 0.0), (22.0, 0.0, 0.0)),
        "Foot.R": ((0.03, 0.10, 0.0), (-18.0, 0.0, 0.0)),
    },
}

setup_clay()
scene.render.resolution_x = 720
scene.render.resolution_y = 900
POSE_CENTER = Vector((0.0, -0.055, 0.98))
set_camera((5.10, -7.80, 2.64), POSE_CENTER, 2.32)
for name, pose in POSES.items():
    apply_pose(pose)
    scene.render.filepath = os.path.join(OUT, f"light_{name}.png")
    bpy.ops.render.render(write_still=True)
    print("rendered", scene.render.filepath)

# --- cleanup: rest pose, remove temp camera/collection ----------------------
reset_pose()
scene.camera = None
bpy.data.objects.remove(cam, do_unlink=True)
bpy.data.cameras.remove(cam_data)
bpy.data.collections.remove(tech)
print("TECH RENDERS DONE (final .blend not modified)")
