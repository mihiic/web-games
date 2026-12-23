"""Compose the final README sheets (turnaround + rig pose tests) from Workbench renders."""
from PIL import Image, ImageDraw, ImageFont
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PREV = os.path.join(ROOT, "previews")

SHEET_BG = (239, 232, 220)
INK = (42, 36, 32)
MUTED = (112, 98, 86)
ACCENT = (164, 40, 44)
LINE = (208, 197, 182)
FONT_BOLD = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
FONT_MONO = "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf"
FONT_REG = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"

TURN_TILES = [
    ("fade_front.png", "FRONT"),
    ("fade_threequarter.png", "THREE-QUARTER"),
    ("fade_side.png", "SIDE"),
    ("fade_back.png", "BACK"),
    ("fade_silhouette_front.png", "PURE SILHOUETTE  /  FRONT"),
    ("fade_silhouette_threequarter.png", "PURE SILHOUETTE  /  THREE-QUARTER"),
]
POSE_TILES = [
    ("fade_pose_A.png", "A  ·  HANDS OUT + HEAD TURN"),
    ("fade_pose_B.png", "B  ·  FEET APART / KICK + HAND OFFSET"),
    ("fade_pose_C.png", "C  ·  BODY LEAN + HAND WAVE"),
]


def make_sheet(out_name, title, suffix, subtitle, tiles, tile_w, tile_h, cols, rows,
               margin=50, gap=24, header_h=128, caption_h=50, bottom=44, label_size=19):
    W = margin * 2 + cols * tile_w + (cols - 1) * gap
    H = header_h + rows * (tile_h + caption_h) + (rows - 1) * gap + bottom
    sheet = Image.new("RGB", (W, H), SHEET_BG)
    d = ImageDraw.Draw(sheet)
    f_title = ImageFont.truetype(FONT_BOLD, 46)
    f_sub = ImageFont.truetype(FONT_MONO, 19)
    f_label = ImageFont.truetype(FONT_BOLD, label_size)
    f_small = ImageFont.truetype(FONT_REG, 17)
    d.text((margin, 34), title, font=f_title, fill=INK)
    tw = d.textlength(title, font=f_title)
    d.text((margin + tw + 22, 58), suffix, font=f_sub, fill=ACCENT)
    d.text((margin, 96), subtitle, font=f_small, fill=MUTED)
    d.line([(margin, header_h - 10), (W - margin, header_h - 10)], fill=LINE, width=2)
    for i, (fname, caption) in enumerate(tiles):
        r, c = divmod(i, cols)
        x = margin + c * (tile_w + gap)
        y = header_h + r * (tile_h + caption_h + gap)
        im = Image.open(os.path.join(PREV, fname)).convert("RGB").resize((tile_w, tile_h), Image.LANCZOS)
        sheet.paste(im, (x, y))
        d.rectangle([x, y, x + tile_w - 1, y + tile_h - 1], outline=LINE, width=1)
        cw = d.textlength(caption, font=f_label)
        d.text((x + (tile_w - cw) / 2, y + tile_h + 15), caption, font=f_label, fill=INK)
    out_path = os.path.join(PREV, out_name)
    sheet.save(out_path, optimize=True)
    print("wrote", out_path, sheet.size)


make_sheet(
    "fade_turnaround.png",
    "SANTA CODER  /  FADE",
    "final asset  ·  head-only variant",
    "436 triangles  ·  257 vertices  ·  8 flat materials  ·  7-bone rigid float rig  ·  men's fade haircut (dark top + faded sides/back)  ·  no beard  ·  no moustache  ·  no glasses  ·  body identical to Santa Coder",
    TURN_TILES, 600, 800, 3, 2,
)

make_sheet(
    "fade_rig_poses.png",
    "SANTA CODER  /  FADE",
    "rig test  ·  rigid 1.0 weights  ·  1 bone per island",
    "Body moves the whole puppet; Head, Hand.L, Hand.R, Foot.L and Foot.R follow Body. No vertex is shared between islands, so there is no stretching, collapsing or pinching.",
    POSE_TILES, 600, 750, 3, 1, label_size=17,
)
