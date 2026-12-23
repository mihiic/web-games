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

# worktree-safe paths: scripts live in <santa-coder>/scripts/
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
COL_NAME = "SantaCoder_SILHOUETTE"
# gray head-variant copy; the main-branch Santa Coder files are left untouched
BLEND_PATH = os.path.join(ROOT, "santa_coder_fade_silhouette.blend")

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
    "white": ("#EDE6DA", 0.85, 0.0),
    "coal": ("#272321", 0.65, 0.0),   # belt, buckle inset, feet, EYES, MOUSTACHE
    "skin": ("#D7A07B", 0.80, 0.0),
    "nose": ("#C7735C", 0.80, 0.0),
    "gold": ("#D6A13D", 0.42, 0.55),
    "hair_dark": ("#3D2B22", 0.82, 0.0),   # long top hair + eyebrows
    "hair_fade": ("#8E7767", 0.90, 0.0),   # short faded sides / back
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


def hair_cap(name, mat, center, radii, sides=12, front_deg=44.0, side_deg=84.0,
             back_deg=122.0, levels=(0.36, 0.72, 1.0)):
    """Faceted hair cap on a head ellipsoid. The hairline sits high on the forehead
    (front_deg), drops past the temples (side_deg) and reaches the nape (back_deg)."""
    cx, cy, cz = center
    rx, ry, rz = radii
    bm = bmesh.new()
    top = bm.verts.new((cx, cy, cz + rz))
    rings = []
    for t in levels:
        loop = []
        for j in range(sides):
            theta = -math.pi / 2.0 + 2.0 * math.pi * j / sides
            f = -math.sin(theta)              # +1 at the front (-Y), -1 at the back (+Y)
            if f >= 0.0:
                phi_max = math.radians(side_deg + (front_deg - side_deg) * f)
            else:
                phi_max = math.radians(side_deg + (back_deg - side_deg) * (-f))
            phi = t * phi_max
            sp, cp = math.sin(phi), math.cos(phi)
            loop.append(bm.verts.new((cx + rx * sp * math.cos(theta),
                                      cy + ry * sp * math.sin(theta),
                                      cz + rz * cp)))
        rings.append(loop)
    for j in range(sides):
        bm.faces.new((top, rings[0][j], rings[0][(j + 1) % sides]))
    for k in range(len(rings) - 1):
        for j in range(sides):
            j2 = (j + 1) % sides
            bm.faces.new((rings[k][j], rings[k + 1][j], rings[k + 1][j2], rings[k][j2]))
    # close the open hairline with a hidden fan tucked inside the head, so the
    # mesh stays watertight (0 non-manifold edges) for game-engine use
    inner = bm.verts.new((cx, cy, cz + 0.04))
    last = rings[-1]
    for j in range(sides):
        bm.faces.new((last[j], last[(j + 1) % sides], inner))
    return finish(name, bm, mat)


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

    # ---------------- GIANT HEAD — FADE VARIANT (#1 proportions) ----------------
    # RULE: only the head changes; body, hands, feet and proportions stay identical.
    # Reference: normal men's haircut — long dark textured top, tight faded
    # sides/back (skin fade), clean-shaven face, no glasses, no moustache.
    # face parts are modelled in the old reference coordinates and scaled up together
    M_head = (Matrix.Translation((0.0, 0.0, 1.150)) @ Matrix.Scale(1.58, 4)
              @ Matrix.Translation((0.0, 0.0, -1.620)))
    objs.append(ico("Head", "skin", (0.0, 0.0, 1.620), (0.290, 0.270, 0.280), subdiv=2, xform=M_head))
    objs.append(ico("Nose", "nose", (0.0, -0.300, 1.603), (0.068, 0.082, 0.062), subdiv=1, xform=M_head))

    # NO beard, NO moustache, NO glasses: clean-shaven bare lower face.

    # 1) FADE: short stubble shell that hugs the head on the sides and back;
    #    at the front it ends high, hidden underneath the long top hair.
    objs.append(hair_cap("Hair_Fade", "hair_fade", (0.0, 0.0, 1.150), (0.508, 0.478, 0.490),
                         front_deg=24.0, side_deg=82.0, back_deg=108.0, levels=(0.55, 1.0)))
    # 2) TOP: longer dark hair, high skin-fade hairline on the sides and back,
    #    slightly thicker shell so it reads as volume on top.
    objs.append(hair_cap("Hair_Top", "hair_dark", (0.0, 0.0, 1.150), (0.526, 0.498, 0.530),
                         front_deg=43.0, side_deg=50.0, back_deg=70.0, levels=(0.42, 0.74, 1.0)))
    # 3) textured top: brushed-up front quiff + one shorter tuft behind it
    objs.append(prism("Hair_Quiff", "hair_dark", (0.0, -0.28, 1.570), (0.035, -0.110, 1.740),
                      0.155, 0.060, sides=4, phase=math.pi / 4, aspect=1.05, up_ref=(0, 0, 1)))
    objs.append(prism("Hair_TopTuft", "hair_dark", (0.0, 0.03, 1.65), (-0.04, 0.14, 1.720),
                      0.085, 0.034, sides=4, phase=math.pi / 4, aspect=1.10, up_ref=(0, 0, 1)))

    # eyes: faceted black diamonds (no glasses in this variant)
    objs.append(octa("Eye_L", "coal", (0.118, -0.258, 1.675), (0.038, 0.026, 0.042), xform=M_head))
    objs.append(octa("Eye_R", "coal", (-0.118, -0.258, 1.675), (0.038, 0.026, 0.042), xform=M_head))

    # dark eyebrows (asymmetric for a curious expression); no moustache
    objs.append(box("Brow_L", "hair_dark", (0.128, -0.218, 1.772), (0.150, 0.058, 0.050),
                    euler=(0.0, math.radians(-7.0), 0.0), xform=M_head))
    objs.append(box("Brow_R", "hair_dark", (-0.128, -0.218, 1.772), (0.150, 0.058, 0.050),
                    euler=(0.0, math.radians(4.0), 0.0), xform=M_head))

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
scene["character_stage"] = "FADE VARIANT silhouette blockout - head-only variant: men's fade haircut, no beard, no moustache, no glasses - awaiting user approval"
scene["character_name"] = "Santa Coder"
scene["character_tri_count"] = TOTAL_TRIS

# deselect everything, save
for ob in bpy.context.selected_objects:
    ob.select_set(False)
bpy.context.view_layer.objects.active = OBJECTS[0]
os.makedirs(ROOT, exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=BLEND_PATH)
print("SAVED:", BLEND_PATH)
