"""Santa Coder - SILHOUETTE BLOCKOUT (pre-approval phase).

Rayman-style low-poly game character: programmer in a Santa outfit.
Floating hands and boots, static torso, flat-shaded, extremely low poly.

This file only builds the silhouette blockout with simple flat readability tints.
No UVs, production materials, rig, or export happen here.
"""
import bpy
import bmesh
import math
import os
from mathutils import Vector, Matrix, Euler

ROOT = "/home/m/projects/web-games/santa-coder"
COL_NAME = "SantaCoder_SILHOUETTE"
BLEND_PATH = os.path.join(ROOT, "santa_coder_silhouette.blend")

# ---------------------------------------------------------------------------
# helpers
# ---------------------------------------------------------------------------

def srgb_hex(h):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255.0 for i in (0, 2, 4)]
    lin = [(v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4) for v in c]
    return (*lin, 1.0)


def make_flat_mat(name, hex_col, roughness=0.75, metallic=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    col = srgb_hex(hex_col)
    bsdf.inputs["Base Color"].default_value = col
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    m.diffuse_color = col
    return m


# simple flat readability tints (NOT production materials)
TINTS = {
    "red": ("#B52A2E", 0.78, 0.0),
    "red_dark": ("#7C1C21", 0.80, 0.0),
    "white": ("#EDE6DA", 0.85, 0.0),
    "coal": ("#272321", 0.65, 0.0),
    "skin": ("#D7A07B", 0.80, 0.0),
    "nose": ("#C7735C", 0.80, 0.0),
    "gold": ("#D6A13D", 0.42, 0.55),
    "slate": ("#3A4650", 0.55, 0.15),
    "screen": ("#9CC2CB", 0.30, 0.0),
    "mug": ("#A9272B", 0.65, 0.0),
    "coffee": ("#40261A", 0.55, 0.0),
    "beard": ("#6E452A", 0.82, 0.0),
    "eye": ("#191513", 0.42, 0.0),
}

MATS = {}
COL = None


def setup():
    global COL, MATS
    # remove everything from the current scene (we are rebuilding the blockout)
    for ob in list(bpy.data.objects):
        bpy.data.objects.remove(ob, do_unlink=True)
    for col in list(bpy.data.collections):
        bpy.data.collections.remove(col)
    for datablocks in (bpy.data.meshes, bpy.data.cameras, bpy.data.lights, bpy.data.materials):
        for b in list(datablocks):
            if b.users == 0:
                datablocks.remove(b)
    MATS = {k: make_flat_mat("BLK_" + k, hexv, r, m) for k, (hexv, r, m) in TINTS.items()}
    COL = bpy.data.collections.new(COL_NAME)
    bpy.context.scene.collection.children.link(COL)


def finish(name, bm, mat, xform=None, recalc=True):
    if xform is not None:
        bm.transform(xform)
    if recalc:
        bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    bm.normal_update()
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    for p in me.polygons:
        p.use_smooth = False
    me.materials.append(MATS[mat] if isinstance(mat, str) else mat)
    ob = bpy.data.objects.new(name, me)
    COL.objects.link(ob)
    return ob


def R(z, rx, ry, cx=0.0, cy=0.0, ryf=None, ryb=None):
    return dict(z=z, rx=rx, ry=ry, cx=cx, cy=cy, ryf=ryf, ryb=ryb)


def default_phase(sides):
    return -math.pi / 2.0 + math.pi / sides


def lathe(name, mat, rings, sides=8, phase=None, cap_bottom=True, cap_top=True,
          tip=None, xform=None):
    """Faceted solid of revolution around Z. rings: list of R(...)."""
    if phase is None:
        phase = default_phase(sides)
    bm = bmesh.new()
    loops = []
    for ring in rings:
        loop = []
        for j in range(sides):
            a = phase + 2.0 * math.pi * j / sides
            s, c = math.sin(a), math.cos(a)
            ryf = ring["ryf"] if ring["ryf"] is not None else ring["ry"]
            ryb = ring["ryb"] if ring["ryb"] is not None else ring["ry"]
            y = ring["cy"] + (ryf if s < 0 else ryb) * s
            x = ring["cx"] + ring["rx"] * c
            loop.append(bm.verts.new((x, y, ring["z"])))
        loops.append(loop)
    for i in range(len(rings) - 1):
        for j in range(sides):
            k = (j + 1) % sides
            bm.faces.new((loops[i][j], loops[i][k], loops[i + 1][k], loops[i + 1][j]))
    if cap_bottom:
        bm.faces.new(list(reversed(loops[0])))
    if tip is not None:
        tv = bm.verts.new(tip)
        last = loops[-1]
        for j in range(sides):
            bm.faces.new((last[j], last[(j + 1) % sides], tv))
    elif cap_top:
        bm.faces.new(loops[-1])
    return finish(name, bm, mat, xform=xform)


def band(name, mat, section, sides=8, phase=None, xform=None):
    """Open band. section: list of (rx, ry, z) from inner-bottom around outer to inner-top."""
    if phase is None:
        phase = default_phase(sides)
    bm = bmesh.new()
    loops = []
    for (rx, ry, z) in section:
        loop = []
        for j in range(sides):
            a = phase + 2.0 * math.pi * j / sides
            loop.append(bm.verts.new((rx * math.cos(a), ry * math.sin(a), z)))
        loops.append(loop)
    for i in range(len(section) - 1):
        for j in range(sides):
            k = (j + 1) % sides
            bm.faces.new((loops[i][j], loops[i][k], loops[i + 1][k], loops[i + 1][j]))
    return finish(name, bm, mat, xform=xform)


def partial_shell(name, mat, rings, theta_start, theta_end, steps, xform=None):
    """Open faceted shell around Z covering only an arc (used for the hair at the back)."""
    bm = bmesh.new()
    loops = []
    for ring in rings:
        loop = []
        for j in range(steps + 1):
            a = theta_start + (theta_end - theta_start) * j / steps
            loop.append(bm.verts.new((ring["rx"] * math.cos(a),
                                      ring["cy"] + ring["ry"] * math.sin(a),
                                      ring["z"])))
        loops.append(loop)
    for i in range(len(rings) - 1):
        for j in range(steps):
            bm.faces.new((loops[i][j], loops[i][j + 1], loops[i + 1][j + 1], loops[i + 1][j]))
    return finish(name, bm, mat, xform=xform)


def box(name, mat, center, size, euler=(0.0, 0.0, 0.0), xform=None):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    m = (Matrix.Translation(Vector(center))
         @ Euler(euler, "XYZ").to_matrix().to_4x4()
         @ Matrix.Diagonal(Vector((size[0], size[1], size[2], 1.0))))
    bm.transform(m)
    return finish(name, bm, mat, xform=xform)


def ico(name, mat, center, radii, subdiv=1, euler=(0.0, 0.0, 0.0), xform=None):
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=subdiv, radius=1.0)
    m = (Matrix.Translation(Vector(center))
         @ Euler(euler, "XYZ").to_matrix().to_4x4()
         @ Matrix.Diagonal(Vector((radii[0], radii[1], radii[2], 1.0))))
    bm.transform(m)
    return finish(name, bm, mat, xform=xform)


def prism(name, mat, p1, p2, r1, r2, sides=4, phase=None, aspect=1.0,
          up_ref=(0.0, 0.0, 1.0), xform=None):
    """Tapered n-gon prism from p1 to p2. Cross-section x-axis = up_ref x axis."""
    if phase is None:
        phase = (math.pi / 4.0) if sides == 4 else 0.0
    p1, p2 = Vector(p1), Vector(p2)
    zax = (p2 - p1).normalized()
    up = Vector(up_ref)
    xax = up.cross(zax)
    if xax.length < 1e-6:
        xax = Vector((1.0, 0.0, 0.0)).cross(zax)
    xax.normalize()
    yax = zax.cross(xax).normalized()
    bm = bmesh.new()
    loops = []
    for p, r in ((p1, r1), (p2, r2)):
        loop = []
        for j in range(sides):
            a = phase + 2.0 * math.pi * j / sides
            loop.append(bm.verts.new(p + xax * (r * math.cos(a)) + yax * (r * aspect * math.sin(a))))
        loops.append(loop)
    for j in range(sides):
        k = (j + 1) % sides
        bm.faces.new((loops[0][j], loops[0][k], loops[1][k], loops[1][j]))
    bm.faces.new(list(reversed(loops[0])))
    bm.faces.new(loops[1])
    return finish(name, bm, mat, xform=xform)


def tube_path(name, mat, points, radii, sides=8, up_ref=(0.0, 1.0, 0.0),
              phase=None, cap_start=True, cap_end=True, xform=None):
    """Faceted tube along a polyline with per-point radius."""
    if phase is None:
        phase = default_phase(sides)
    pts = [Vector(p) for p in points]
    n = len(pts)
    bm = bmesh.new()
    loops = []
    for i, p in enumerate(pts):
        if i == 0:
            t = (pts[1] - pts[0]).normalized()
        elif i == n - 1:
            t = (pts[-1] - pts[-2]).normalized()
        else:
            t = (pts[i + 1] - pts[i - 1]).normalized()
        up = Vector(up_ref)
        xax = up.cross(t)
        if xax.length < 1e-6:
            xax = Vector((1.0, 0.0, 0.0)).cross(t)
        xax.normalize()
        yax = t.cross(xax).normalized()
        r = radii[i]
        loop = []
        for j in range(sides):
            a = phase + 2.0 * math.pi * j / sides
            loop.append(bm.verts.new(p + xax * (r * math.cos(a)) + yax * (r * math.sin(a))))
        loops.append(loop)
    for i in range(n - 1):
        for j in range(sides):
            k = (j + 1) % sides
            bm.faces.new((loops[i][j], loops[i][k], loops[i + 1][k], loops[i + 1][j]))
    if cap_start:
        bm.faces.new(list(reversed(loops[0])))
    if cap_end:
        bm.faces.new(loops[-1])
    return finish(name, bm, mat, xform=xform)


def rect_ring(name, mat, center, w, h, bar, depth, xform=None):
    """Closed rectangular picture-frame (used for the square coder glasses)."""
    cx, cy, cz = center
    hw, hh = w / 2.0, h / 2.0
    iw, ih = hw - bar, hh - bar
    bm = bmesh.new()

    def rect_loop(x_ext, z_ext, y):
        # bottom-left, bottom-right, top-right, top-left
        return [bm.verts.new((cx + sx * x_ext, y, cz + sz * z_ext))
                for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))]

    yf, yb = cy - depth / 2.0, cy + depth / 2.0
    of = rect_loop(hw, hh, yf)
    inf = rect_loop(iw, ih, yf)
    ob = rect_loop(hw, hh, yb)
    inb = rect_loop(iw, ih, yb)
    for j in range(4):
        k = (j + 1) % 4
        bm.faces.new((of[j], of[k], inf[k], inf[j]))      # front face
        bm.faces.new((ob[k], ob[j], inb[j], inb[k]))      # back face
        bm.faces.new((of[j], ob[j], ob[k], of[k]))        # outer wall
        bm.faces.new((inf[j], inf[k], inb[k], inb[j]))    # inner wall
    return finish(name, bm, mat, xform=xform)


def octa(name, mat, center, radii, xform=None):
    bm = bmesh.new()
    verts = [bm.verts.new((sx * radii[0], 0.0, 0.0)) for sx in (-1, 1)] + \
            [bm.verts.new((0.0, sy * radii[1], 0.0)) for sy in (-1, 1)] + \
            [bm.verts.new((0.0, 0.0, sz * radii[2])) for sz in (-1, 1)]
    xm, xp, ym, yp, zm, zp = verts
    faces = [(xm, ym, zp), (ym, xp, zp), (xp, yp, zp), (yp, xm, zp),
             (ym, xm, zm), (xp, ym, zm), (yp, xp, zm), (xm, yp, zm)]
    for f in faces:
        bm.faces.new(f)
    m = Matrix.Translation(Vector(center))
    return finish(name, bm, mat, xform=(xform @ m) if xform is not None else m)


def boot_foot(name, mat, profile, xform, cap_material=None):
    """Extruded side profile. profile: list of (y, z, half_width)."""
    bm = bmesh.new()
    left, right = [], []
    for (y, z, hw) in profile:
        left.append(bm.verts.new((-hw, y, z)))
        right.append(bm.verts.new((hw, y, z)))
    n = len(profile)
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new((left[i], left[j], right[j], right[i]))
    bm.faces.new(list(reversed(left)))
    bm.faces.new(right)
    return finish(name, bm, mat, xform=xform)


# ---------------------------------------------------------------------------
# character build
# ---------------------------------------------------------------------------

def build():
    objs = []

    # ---------------- TINY CUBE TORSO / COAT ----------------
    # #1 chibi proportions: the body is a small box; trim, belt and collar are flush overlays
    objs.append(box("Torso_Cube", "red", (0.0, 0.000, 0.480), (0.360, 0.270, 0.360)))
    objs.append(box("Coat_HemTrim", "white", (0.0, 0.000, 0.3375), (0.368, 0.278, 0.075)))
    objs.append(box("Belt", "coal", (0.0, 0.000, 0.520), (0.370, 0.280, 0.065)))
    objs.append(box("Belt_Buckle", "gold", (0.0, -0.142, 0.520), (0.086, 0.022, 0.070)))
    objs.append(box("Belt_BuckleInset", "coal", (0.0, -0.157, 0.520), (0.044, 0.010, 0.034)))
    objs.append(box("Coat_Collar", "white", (0.0, 0.000, 0.690), (0.290, 0.215, 0.075)))

    # ---------------- GIANT BALD HEAD (#1 proportions) ----------------
    # face parts are modelled in the old reference coordinates and scaled up together
    M_head = (Matrix.Translation((0.0, 0.0, 1.150)) @ Matrix.Scale(1.58, 4)
              @ Matrix.Translation((0.0, 0.0, -1.620)))
    objs.append(ico("Head", "skin", (0.0, 0.0, 1.620), (0.290, 0.270, 0.280), subdiv=2, xform=M_head))
    objs.append(ico("Nose", "nose", (0.0, -0.300, 1.603), (0.068, 0.082, 0.062), subdiv=1, xform=M_head))

    # big faceted BROWN beard (shortened so the tiny belt/buckle stay readable)
    beard_rings = [
        R(1.665, 0.250, 0.240, cy=0.015, ryf=0.240, ryb=0.235),
        R(1.575, 0.300, 0.270, cy=-0.015, ryf=0.300, ryb=0.265),
        R(1.450, 0.250, 0.235, cy=-0.055, ryf=0.305, ryb=0.215),
        R(1.370, 0.145, 0.145, cy=-0.070, ryf=0.225, ryb=0.135),
    ]
    objs.append(lathe("Beard", "beard", beard_rings, sides=8, cap_bottom=True, cap_top=True,
                      tip=(0.0, -0.170, 1.280), xform=M_head))
    # NOTE: side beard tufts ("horns") and moustache (brkovi) were intentionally
    # removed at the user's request. Do not add them back - see README.md.

    # eyes: faceted black diamonds
    objs.append(octa("Eye_L", "eye", (0.118, -0.258, 1.675), (0.038, 0.026, 0.042), xform=M_head))
    objs.append(octa("Eye_R", "eye", (-0.118, -0.258, 1.675), (0.038, 0.026, 0.042), xform=M_head))

    # bushy brown eyebrows (asymmetric for a curious coder expression)
    objs.append(box("Brow_L", "beard", (0.128, -0.218, 1.772), (0.150, 0.058, 0.050),
                    euler=(0.0, math.radians(-7.0), 0.0), xform=M_head))
    objs.append(box("Brow_R", "beard", (-0.128, -0.218, 1.772), (0.150, 0.058, 0.050),
                    euler=(0.0, math.radians(4.0), 0.0), xform=M_head))

    # square coder glasses
    gy = -0.335
    gz = 1.680
    objs.append(rect_ring("Glasses_Rim_L", "coal", (0.128, gy, gz), 0.175, 0.135, 0.022, 0.030, xform=M_head))
    objs.append(rect_ring("Glasses_Rim_R", "coal", (-0.128, gy, gz), 0.175, 0.135, 0.022, 0.030, xform=M_head))
    objs.append(box("Glasses_Bridge", "coal", (0.0, gy, gz + 0.018), (0.060, 0.030, 0.022), xform=M_head))
    objs.append(prism("Glasses_Temple_L", "coal", (0.214, gy + 0.005, gz + 0.022), (0.276, -0.035, gz + 0.014),
                      0.012, 0.012, sides=4, phase=math.pi / 4, aspect=1.15, xform=M_head))
    objs.append(prism("Glasses_Temple_R", "coal", (-0.214, gy + 0.005, gz + 0.022), (-0.276, -0.035, gz + 0.014),
                      0.012, 0.012, sides=4, phase=math.pi / 4, aspect=1.15, xform=M_head))

    # ---------------- FLOATING HANDS: TWO SMALL WHITE BALLS ----------------
    objs.append(ico("Hand_L_Ball", "white", (0.292, -0.015, 0.490), (0.068, 0.068, 0.068), subdiv=1))
    objs.append(ico("Hand_R_Ball", "white", (-0.292, -0.015, 0.465), (0.068, 0.068, 0.068), subdiv=1))

    # ---------------- FLOATING FEET: TWO SMALL DARK SHOE BALLS ----------------
    # radius 0.096 (a touch bigger than v3's 0.085), bottom stays exactly on z=0
    objs.append(ico("Foot_L_Ball", "coal", (0.120, -0.025, 0.096), (0.096, 0.096, 0.096), subdiv=1))
    objs.append(ico("Foot_R_Ball", "coal", (-0.120, -0.025, 0.096), (0.096, 0.096, 0.096), subdiv=1))

    return objs


def report(objs):
    total_tris = 0
    total_verts = 0
    rows = []
    for ob in objs:
        me = ob.data
        tris = sum(len(p.vertices) - 2 for p in me.polygons)
        total_tris += tris
        total_verts += len(me.vertices)
        rows.append((tris, ob.name, len(me.polygons), len(me.vertices)))
    print("SILHOUETTE OBJECTS:", len(objs))
    for tris, name, polys, verts in sorted(rows, reverse=True):
        print(f"  {tris:4d} tris  {polys:3d} faces  {verts:3d} verts  {name}")
    print("TOTAL TRIS:", total_tris, "| TOTAL VERTS:", total_verts)
    return total_tris


# ---------------------------------------------------------------------------
# run
# ---------------------------------------------------------------------------
setup()
OBJECTS = build()
TOTAL_TRIS = report(OBJECTS)

# scene settings (silhouette presentation only)
scene = bpy.context.scene
scene.unit_settings.system = "METRIC"
scene.unit_settings.scale_length = 1.0
scene["character_stage"] = "SILHOUETTE_BLOCKOUT v3 - chibi #1 proportions: giant bald head, tiny cube body, brown beard, ball hands, ball feet, no props - awaiting user approval"
scene["character_name"] = "Santa Coder"
scene["character_tri_count"] = TOTAL_TRIS

# deselect everything, save
for ob in bpy.context.selected_objects:
    ob.select_set(False)
bpy.context.view_layer.objects.active = OBJECTS[0]
os.makedirs(ROOT, exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=BLEND_PATH)
print("SAVED:", BLEND_PATH)
