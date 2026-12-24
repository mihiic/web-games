#!/usr/bin/env python3
"""Generates all pixel-art PNG assets for the Phaser game into public/assets."""
from __future__ import annotations

import math
import random
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "assets"
OUT.mkdir(parents=True, exist_ok=True)
FONT_PATH = ROOT / "src" / "assets" / "fonts" / "press-start-2p.ttf"

TRANSPARENT = (0, 0, 0, 0)


def hex_rgba(value: str | tuple, alpha: int = 255) -> tuple[int, int, int, int]:
    if isinstance(value, tuple):
        return value if len(value) == 4 else (*value, alpha)
    value = value.lstrip("#")
    return (int(value[0:2], 16), int(value[2:4], 16), int(value[4:6], 16), alpha)


def render_rows(rows: list[str], palette: dict[str, str]) -> Image.Image:
    width = len(rows[0])
    for y, row in enumerate(rows):
        if len(row) != width:
            raise ValueError(f"row {y} has length {len(row)}, expected {width}: {row!r}")
    img = Image.new("RGBA", (width, len(rows)), TRANSPARENT)
    px = img.load()
    for y, row in enumerate(rows):
        for x, ch in enumerate(row):
            if ch in palette:
                px[x, y] = hex_rgba(palette[ch])
            elif ch != ".":
                raise ValueError(f"unknown palette char {ch!r} at {x},{y}")
    return img


# ---------------------------------------------------------------------------
# Eva (16x24 frames, 3 columns x 4 rows: down/left/right/up)
# ---------------------------------------------------------------------------

CHAR_TOP_DOWN = [
    "................",
    ".......ww.......",
    "......rrrr......",
    ".....rrrrrr.....",
    "....rrrrrrrr....",
    "....wwwwwwww....",
    "...khhsssshhk...",
    "...khsesseshk...",
    "...khcsssschk...",
    "...kyyyyyyyyk...",
    "..kGgggwwgggGk..",
    ".kgGggGwwGggGgk.",
    ".kgGggGyyGggGgk.",
    ".kgGggGggGggGgk.",
    ".kyGggGggGggGyk.",
    "..kGgggwwgggGk..",
    "..kwwwwwwwwwwk..",
]

CHAR_TOP_UP = [
    "................",
    ".......ww.......",
    "......rrrr......",
    ".....rrrrrr.....",
    "....rrrrrrrr....",
    "....wwwwwwww....",
    "...khhhhhhhhk...",
    "...kHhhhhhhHk...",
    "...khhhhhhhhk...",
    "...kyyyyyyyyk...",
    "..kGggggggggGk..",
    ".kgGggggggggGgk.",
    ".kgGggggggggGgk.",
    ".kgGggggggggGgk.",
    ".kyGggggggggGyk.",
    "..kGggggggggGk..",
    "..kwwwwwwwwwwk..",
]

CHAR_TOP_SIDE = [
    "............",
    ".ww.........",
    ".rrrrr......",
    "rrrrrrr.....",
    "rrrrrrrr....",
    "wwwwwwww....",
    "kssesshhk...",
    "kscsshhhk...",
    ".kssshhk....",
    ".kyyyyyk....",
    ".kgggGk.....",
    "kggggGGk....",
    "kygggGGk....",
    ".kgggGGk....",
    ".kGggGGk....",
    ".kGggGGk....",
    ".kwwwwwwk...",
]

LEGS_DOWN = {
    "idle": [
        "....ppp..ppp....",
        "....ppp..ppp....",
        "....ppp..ppp....",
        "....ppp..ppp....",
        "...bbbb..bbbb...",
        "...bbbb..bbbb...",
        "...BBBB..BBBB...",
    ],
    "a": [
        "....ppp..ppp....",
        "....ppp..ppp....",
        "....ppp..ppp....",
        "....bbb..ppp....",
        "....bbb..ppp....",
        "....BBB..bbb....",
        ".........BBB....",
    ],
    "b": [
        "....ppp..ppp....",
        "....ppp..ppp....",
        "....ppp..ppp....",
        "....ppp..bbb....",
        "....ppp..bbb....",
        "....bbb..BBB....",
        "....BBB.........",
    ],
}

LEGS_SIDE = {
    "idle": [
        "..ppppp.....",
        "..ppppp.....",
        "..ppppp.....",
        "..ppppp.....",
        ".bbbbbb.....",
        ".bbbbbb.....",
        ".BBBBBB.....",
    ],
    "a": [
        "..ppppp.....",
        "..ppppp.....",
        "..ppppp.....",
        ".bbbbppp....",
        ".bbbb.ppp...",
        ".BBBB.bbb...",
        "......BBB...",
    ],
    "b": [
        "..ppppp.....",
        "..ppppp.....",
        "..ppppp.....",
        "..pppbbbb...",
        "..ppp.bbbb..",
        "..bbb.BBBB..",
        "..BBB.......",
    ],
}

EVA_PALETTE = {
    "k": "#2b1b2f",
    "r": "#d93a3a",
    "w": "#fff6e6",
    "h": "#f4c95d",
    "H": "#cf9c3b",
    "s": "#f4c9a4",
    "e": "#2b1b2f",
    "c": "#f29a9a",
    "g": "#2f8f5b",
    "G": "#226b45",
    "y": "#ffd45e",
    "p": "#3b3f63",
    "b": "#7a4a2b",
    "B": "#57331d",
}

def build_character_sheet(palette: dict[str, str]) -> Image.Image:
    sheet = Image.new("RGBA", (16 * 3, 24 * 4), TRANSPARENT)
    keys = ["idle", "a", "b"]

    for col, key in enumerate(keys):
        down = render_rows(CHAR_TOP_DOWN + LEGS_DOWN[key], palette)
        up = render_rows(CHAR_TOP_UP + LEGS_DOWN[key], palette)
        side = Image.new("RGBA", (16, 24), TRANSPARENT)
        side.alpha_composite(render_rows(CHAR_TOP_SIDE + LEGS_SIDE[key], palette), (2, 0))
        right = side.transpose(Image.Transpose.FLIP_LEFT_RIGHT)

        for row, img in enumerate((down, side, right, up)):
            sheet.alpha_composite(img, (col * 16, row * 24))

    return sheet


# ---------------------------------------------------------------------------
# Grinch (20x24, 2 run frames side by side: 40x24)
# ---------------------------------------------------------------------------

GRINCH_TOP = [
    ".......wwwwww.......",
    "......wwwwwwww......",
    ".....rrrrrrrrrr.....",
    "....rrrrrrrrrrrr....",
    "....rrrrrrrrrrrr....",
    "....wwwwwwwwwwww....",
    "..kkkkkkkkkkkkkkkk..",
    "..kggggggggggggggk..",
    "..kgllggggggggllgk..",
    "..kggyyyggggyyyggk..",
    "..kggyyeggggyyeggk..",
    "..kgglgggggggglggk..",
    "..kgllggggggggllgk..",
    "..kggggkkkkkkggggk..",
    "..krrrrrrrrrrrrrrk..",
    "..krrrrrrrrrrrrrrk..",
    "..kggggggggggggggk..",
    ".kggggggggggggggggk.",
    ".kggllggggggggllggk.",
    "..kggggggggggggggk..",
]

GRINCH_LEGS = {
    0: [
        "...pppppp..pppppp...",
        "...pppppp..pppppp...",
        "...pppppp..pppppp...",
        "..bbbbbbb..bbbbbbb..",
        "..bbbbbbb..bbbbbbb..",
        "..kkkkkkk..kkkkkkk..",
    ],
    1: [
        "...pppppp..pppppp...",
        "...pppppp..pppppp...",
        "...bbbbbb..pppppp...",
        "...bbbbbb..pppppp...",
        "...kkkkkk..bbbbbbb..",
        "...........kkkkkkk..",
    ],
}

GRINCH_PALETTE = {
    "k": "#10261b",
    "g": "#3c9a4a",
    "G": "#2c7538",
    "l": "#62bd68",
    "y": "#ffe14a",
    "e": "#16201a",
    "w": "#fff8ee",
    "r": "#c93434",
    "p": "#243c2b",
    "b": "#1d1d24",
}


def build_grinch_sheet() -> Image.Image:
    sheet = Image.new("RGBA", (40, 24), TRANSPARENT)
    for col in (0, 1):
        frame = render_rows(GRINCH_TOP + GRINCH_LEGS[col], GRINCH_PALETTE)
        sheet.alpha_composite(frame, (col * 20, 0))
    return sheet


# ---------------------------------------------------------------------------
# Santa (16x27) and sack (12x14)
# ---------------------------------------------------------------------------

SANTA_ROWS = [
    ".......ww.......",
    "......wwww......",
    ".....rrrrrr.....",
    "....rrrrrrrr....",
    "....rrrrrrrr....",
    "....wwwwwwww....",
    "...kwwwwwwwwk...",
    "...kssssssssk...",
    "...ksessssesk...",
    "...kswwwwwwsk...",
    "...kwwwwwwwwk...",
    "..kwwwwwwwwwwk..",
    ".krrwwwwwwwwrrk.",
    ".krrrwwwwwwrrrk.",
    ".krrrrwwwwrrrrk.",
    ".krrrrrwwrrrrrk.",
    ".krrrrrrrrrrrrk.",
    ".krrrrrrrrrrrrk.",
    "..kBBBBByBBBBk..",
    "..krrrrrrrrrrk..",
    ".krrrrrrrrrrrrk.",
    ".krrrrk..krrrrk.",
    "..krrrk..krrrk..",
    "..kkkkk..kkkkk..",
    "..kkkkk..kkkkk..",
    "..kkkkk..kkkkk..",
]

SANTA_PALETTE = {
    "k": "#2b1b2f",
    "r": "#d93a3a",
    "w": "#fffaf0",
    "s": "#f4c9a4",
    "e": "#2b1b2f",
    "B": "#2b1b2f",
    "y": "#ffd45e",
}

SACK_ROWS = [
    "...wwww.....",
    "..wwwwww....",
    "...kssk.....",
    "..kssssk....",
    ".kssssssk...",
    ".ksSsssSk...",
    ".kssssssk...",
    ".kssSsssk...",
    ".kssssssk...",
    ".kssssssk...",
    ".ksSssSsk...",
    "..kssssk....",
    "...kkkk.....",
]

SACK_PALETTE = {
    "k": "#3a2618",
    "s": "#b9824a",
    "S": "#8f6235",
    "w": "#ffe6a8",
}


def build_santa() -> Image.Image:
    return render_rows(SANTA_ROWS, SANTA_PALETTE)


def build_sack() -> Image.Image:
    return render_rows(SACK_ROWS, SACK_PALETTE)


# ---------------------------------------------------------------------------
# Gifts (3 variants, 12x12 frames in a 36x12 strip)
# ---------------------------------------------------------------------------

GIFT_ROWS = [
    "...yy..yy...",
    "..yYYyyYYy..",
    "..yYYyyYYy..",
    "...yyYYyy...",
    ".RRRRyyRRRR.",
    ".RrrryyrrrR.",
    ".RrrryyrrrR.",
    ".RrrryyrrrR.",
    ".RrrryyrrrR.",
    ".RrrryyrrrR.",
    ".RrrryyrrrR.",
    ".RRRRyyRRRR.",
]

GIFT_PALETTES = [
    {"r": "#d94a4a", "R": "#a33036", "y": "#ffd45e", "Y": "#d6a23a"},  # red box, gold ribbon
    {"r": "#3da36a", "R": "#2b7450", "y": "#e04a4a", "Y": "#b02f35"},  # green box, red ribbon
    {"r": "#4f82d9", "R": "#385fa8", "y": "#ffd45e", "Y": "#d6a23a"},  # blue box, gold ribbon
]


def build_gifts() -> Image.Image:
    sheet = Image.new("RGBA", (36, 12), TRANSPARENT)
    for i, palette in enumerate(GIFT_PALETTES):
        sheet.alpha_composite(render_rows(GIFT_ROWS, palette), (i * 12, 0))
    return sheet


# ---------------------------------------------------------------------------
# Effects
# ---------------------------------------------------------------------------

def build_snow_dot() -> Image.Image:
    img = Image.new("RGBA", (5, 5), TRANSPARENT)
    px = img.load()
    for y in range(5):
        for x in range(5):
            d = math.hypot(x - 2, y - 2)
            if d <= 1.1:
                px[x, y] = (255, 255, 255, 255)
            elif d <= 2.0:
                px[x, y] = (255, 255, 255, 150)
    return img


def build_spark() -> Image.Image:
    img = Image.new("RGBA", (7, 7), TRANSPARENT)
    px = img.load()
    for i in range(7):
        px[3, i] = (255, 236, 150, 255)
        px[i, 3] = (255, 236, 150, 255)
    for x, y in ((2, 2), (4, 2), (2, 4), (4, 4), (3, 3)):
        px[x, y] = (255, 250, 220, 255)
    return img


def build_puff() -> Image.Image:
    img = Image.new("RGBA", (7, 7), TRANSPARENT)
    px = img.load()
    for y in range(7):
        for x in range(7):
            d = math.hypot(x - 3, y - 3)
            if d <= 2.1:
                px[x, y] = (255, 255, 255, 235)
            elif d <= 3.2:
                px[x, y] = (222, 237, 252, 150)
    return img



# ---------------------------------------------------------------------------
# Low-level pixel helpers
# ---------------------------------------------------------------------------

WHITE = (250, 252, 255, 255)
SNOW_WHITE = "#f8fbff"
SNOW_LIGHT = "#e2eefb"
SNOW_MID = "#c9dcf0"
SNOW_DEEP = "#b3cae3"
DARK = "#1e2638"
OUTLINE = "#1d2433"


def rr(draw: ImageDraw.ImageDraw, box, radius: int, fill) -> None:
    draw.rounded_rectangle(box, radius=radius, fill=hex_rgba(fill) if isinstance(fill, str) else fill)


def ell(draw: ImageDraw.ImageDraw, cx: float, cy: float, rx: float, ry: float, fill) -> None:
    draw.ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=hex_rgba(fill) if isinstance(fill, str) else fill)


def rect(draw: ImageDraw.ImageDraw, x0, y0, x1, y1, fill) -> None:
    draw.rectangle([x0, y0, x1, y1], fill=hex_rgba(fill) if isinstance(fill, str) else fill)


def poly(draw: ImageDraw.ImageDraw, pts, fill) -> None:
    draw.polygon(pts, fill=hex_rgba(fill) if isinstance(fill, str) else fill)


# ---------------------------------------------------------------------------
# Searchable props (base pixel art, displayed at 2x in game)
# ---------------------------------------------------------------------------

def snow_blob(draw: ImageDraw.ImageDraw, cx: int, cy: int, w: int, h: int) -> None:
    """Small lumpy snow cap with a cool underside shadow."""
    rr(draw, [cx - w // 2, cy - h // 2 + 1, cx + w // 2, cy + h // 2 + 1], max(1, h // 2), SNOW_MID)
    rr(draw, [cx - w // 2, cy - h // 2, cx + w // 2, cy + h // 2], max(1, h // 2), SNOW_WHITE)


def build_pine() -> Image.Image:
    img = Image.new("RGBA", (32, 44), TRANSPARENT)
    d = ImageDraw.Draw(img)

    # Trunk.
    rect(d, 14, 34, 17, 43, "#6b452c")
    rect(d, 16, 35, 17, 43, "#4c2f1d")
    rect(d, 13, 42, 18, 43, "#4c2f1d")

    # Three branch tiers: dark base, lighter lit left side.
    tiers = [
        (16, 0, 6, 18, 26, 18),     # apex_x, apex_y, left, base_y, right, base_y
        (16, 9, 2, 31, 30, 31),
        (16, 19, 0, 39, 32, 39),
    ]
    for ax, ay, lx, by, rx, _ in tiers:
        poly(d, [(ax, ay), (lx, by), (rx, by)], "#1f5140")
    for ax, ay, lx, by, rx, _ in tiers:
        mid = ax - 2
        poly(d, [(ax, ay), (lx, by), (mid, by)], "#2c6b55")
        poly(d, [(ax, ay + 1), (lx + 3, by - 1), (lx + 7, by - 1), (ax - 1, ay + 5)], "#388264")

    # Branch bottom notches (pixel tiers).
    for i, (lx, by, rx) in enumerate([(7, 19, 25), (3, 32, 29), (1, 40, 31)]):
        rect(d, lx - 1, by + 1, lx + 2, by + 2, "#1f5140")
        rect(d, rx - 2, by + 1, rx + 1, by + 2, "#173f32")

    # Snow resting on each tier.
    for cx, cy, w, h in [
        (16, 5, 8, 5),
        (11, 17, 9, 4), (18, 19, 10, 4), (24, 18, 5, 3),
        (8, 30, 10, 4), (18, 31, 12, 4), (26, 29, 6, 3),
        (7, 39, 12, 4), (18, 40, 11, 4), (27, 38, 6, 3),
    ]:
        snow_blob(d, cx, cy, w, h)

    # A few crisp snow sparkles.
    for x, y in ((12, 14), (20, 26), (10, 36), (23, 35), (16, 21)):
        d.point((x, y), fill=(255, 255, 255, 235))

    return img


def build_snowman() -> Image.Image:
    img = Image.new("RGBA", (16, 22), TRANSPARENT)
    d = ImageDraw.Draw(img)

    # Soft ground shadow.
    ell(d, 8, 21, 6.5, 1.5, "#b6cde6")

    # Stick arms (behind body).
    d.line([(4, 11), (1, 8)], fill=hex_rgba("#5a3a22"), width=1)
    d.line([(1, 8), (1, 6)], fill=hex_rgba("#5a3a22"), width=1)
    d.line([(12, 11), (15, 8)], fill=hex_rgba("#5a3a22"), width=1)
    d.line([(15, 8), (15, 6)], fill=hex_rgba("#5a3a22"), width=1)

    # Body snowballs.
    ell(d, 8, 17, 6, 4.6, SNOW_WHITE)
    ell(d, 6.5, 19.5, 5, 2.2, SNOW_MID)
    ell(d, 8, 17, 5, 3.6, SNOW_WHITE)
    ell(d, 8, 11.2, 4.4, 3.6, SNOW_WHITE)
    ell(d, 9.5, 12.6, 2.8, 1.8, SNOW_MID)
    ell(d, 8, 11.2, 3.8, 2.9, SNOW_WHITE)
    ell(d, 8, 6.3, 3.6, 3.3, SNOW_WHITE)
    ell(d, 9.3, 7.5, 2.2, 1.8, SNOW_MID)
    ell(d, 8, 6.2, 3.0, 2.7, SNOW_WHITE)

    # Hat.
    rect(d, 5, 0, 10, 3, "#232a3a")
    rect(d, 5, 3, 10, 3, "#d93a3a")
    rect(d, 4, 4, 11, 4, "#232a3a")
    rect(d, 5, 0, 7, 0, "#3b4760")

    # Face.
    rect(d, 6, 6, 6, 6, "#1b2233")
    rect(d, 9, 6, 9, 6, "#1b2233")
    rect(d, 10, 7, 12, 7, "#ef8a24")
    rect(d, 12, 7, 12, 7, "#c96b16")
    rect(d, 7, 8, 8, 8, "#3a2a2a")

    # Scarf.
    rect(d, 4, 9, 11, 10, "#d93a3a")
    rect(d, 5, 9, 8, 9, "#ef5a52")
    rect(d, 10, 11, 11, 12, "#b02a30")

    # Buttons.
    rect(d, 7, 13, 8, 14, "#2b3042")
    rect(d, 7, 16, 8, 17, "#2b3042")

    return img


def build_bush() -> Image.Image:
    img = Image.new("RGBA", (20, 14), TRANSPARENT)
    d = ImageDraw.Draw(img)

    ell(d, 10, 13, 8, 1.6, "#b6cde6")
    ell(d, 5, 9, 4.5, 4.2, "#1f5740")
    ell(d, 10, 8, 5.5, 5.2, "#246347")
    ell(d, 15, 9, 4.5, 4.2, "#1f5740")
    ell(d, 6, 7, 3.8, 3.0, "#33805c")
    ell(d, 11, 6, 4.2, 3.2, "#3a8d66")
    ell(d, 14, 8, 3.0, 2.4, "#2f7655")

    # Snow on top.
    snow_blob(d, 4, 4, 7, 5)
    snow_blob(d, 10, 2, 9, 5)
    snow_blob(d, 16, 4, 6, 4)

    # Berries.
    for x, y in ((4, 9), (9, 10), (15, 9), (12, 11)):
        rect(d, x, y, x + 1, y + 1, "#d93a3a")
        d.point((x, y), fill=hex_rgba("#ff7a70"))
    return img


def build_snowpile() -> Image.Image:
    img = Image.new("RGBA", (22, 14), TRANSPARENT)
    d = ImageDraw.Draw(img)

    ell(d, 11, 12, 10, 1.9, "#b6cde6")
    ell(d, 11, 9.5, 10, 4.4, "#cddff2")
    ell(d, 8, 8.2, 6.5, 5.0, SNOW_WHITE)
    ell(d, 14, 8.5, 6.5, 4.6, "#f2f8ff")
    ell(d, 11, 7.0, 6.0, 4.0, SNOW_WHITE)
    ell(d, 7.5, 6.4, 4.0, 2.8, "#ffffff")
    # Small lumps.
    ell(d, 3, 10.2, 2.6, 2.0, SNOW_WHITE)
    ell(d, 19, 10.4, 2.4, 1.8, "#eef6ff")
    # Sparkles.
    for x, y in ((6, 5), (13, 6), (16, 8), (9, 9)):
        d.point((x, y), fill=hex_rgba("#ffffff"))
    return img


def build_sled() -> Image.Image:
    img = Image.new("RGBA", (24, 14), TRANSPARENT)
    d = ImageDraw.Draw(img)

    ell(d, 12, 12.5, 11, 1.6, "#b6cde6")

    # Runners.
    d.line([(2, 10), (19, 10)], fill=hex_rgba("#7a4a2b"), width=2)
    d.line([(19, 10), (21, 9), (22, 7), (23, 5)], fill=hex_rgba("#7a4a2b"), width=2)
    d.line([(2, 10), (3, 11)], fill=hex_rgba("#4f2e1b"), width=1)
    d.line([(3, 9), (19, 9)], fill=hex_rgba("#a56a42"), width=1)

    # Supports.
    for x in (5, 16):
        rect(d, x, 7, x + 1, 10, "#5c3822")
        rect(d, x, 7, x, 9, "#9a623c")

    # Slats.
    rect(d, 4, 4, 18, 5, "#d94a4a")
    rect(d, 4, 4, 18, 4, "#f06a62")
    rect(d, 4, 7, 18, 8, "#b5353b")
    rect(d, 5, 6, 17, 6, "#a33036")
    for x in (7, 13):
        rect(d, x, 4, x + 1, 8, "#8f272b")

    # Rope.
    d.line([(0, 6), (1, 5), (2, 5)], fill=hex_rgba("#d6b07a"), width=1)
    d.point((0, 6), fill=hex_rgba("#ffdca8"))
    return img


# ---------------------------------------------------------------------------
# Title backdrop (360x640, smoothly shaded night sky)
# ---------------------------------------------------------------------------

def build_title_bg() -> Image.Image:
    W, H = 360, 640
    S = 2
    big = Image.new("RGB", (W * S, H * S))
    draw = ImageDraw.Draw(big)
    stops = [
        (0.0, (5, 11, 28)),
        (0.42, (14, 33, 72)),
        (0.74, (10, 25, 54)),
        (1.0, (6, 13, 30)),
    ]
    for y in range(H * S):
        t = y / (H * S - 1)
        for (t0, c0), (t1, c1) in zip(stops, stops[1:]):
            if t0 <= t <= t1:
                k = (t - t0) / (t1 - t0)
                col = tuple(int(c0[i] + (c1[i] - c0[i]) * k) for i in range(3))
                break
        draw.line([(0, y), (W * S, y)], fill=col)

    def radial_glow(cx, cy, radius, rgb, peak_alpha):
        # low-res layer then upscale bilinear for a smooth falloff
        gw, gh = W // 2, H // 2
        layer = Image.new("RGBA", (gw, gh), (0, 0, 0, 0))
        px = layer.load()
        for yy in range(gh):
            for xx in range(gw):
                dx = (xx + 0.5) * 2 - cx
                dy = (yy + 0.5) * 2 - cy
                t = 1.0 - math.hypot(dx, dy) / radius
                if t > 0:
                    px[xx, yy] = (*rgb, int(peak_alpha * (t ** 1.35)))
        layer = layer.resize((W * S, H * S), Image.Resampling.BICUBIC)
        big.paste(Image.alpha_composite(big.convert("RGBA"), layer).convert("RGB"), (0, 0))

    radial_glow(W * 0.5, H * 0.33, W * 0.72, (255, 196, 95), 78)
    radial_glow(W * 0.80, H * 0.13, W * 0.30, (156, 198, 255), 110)

    # Moon.
    overlay = Image.new("RGBA", (W * S, H * S), (0, 0, 0, 0))
    od = ImageDraw.Draw(overlay)
    mx, my, mr = 0.80 * W * S, 0.13 * H * S, 0.055 * W * S
    od.ellipse([mx - mr, my - mr, mx + mr, my + mr], fill=(238, 245, 255, 242))
    od.ellipse([mx - mr * 0.62, my - mr * 0.5, mx - mr * 0.22, my - mr * 0.1], fill=(200, 217, 244, 130))
    od.ellipse([mx + mr * 0.12, my + mr * 0.08, mx + mr * 0.48, my + mr * 0.44], fill=(200, 217, 244, 115))
    big = Image.alpha_composite(big.convert("RGBA"), overlay).convert("RGB")

    # Snowdrifts at the bottom.
    for (cx, cy, rx, ry, rgb, alpha) in [
        (0.12 * W, 1.06 * H, 0.80 * W, 0.18 * H, (191, 220, 255), 23),
        (0.92 * W, 1.08 * H, 0.72 * W, 0.16 * H, (212, 232, 255), 28),
        (0.42 * W, 1.12 * H, 0.95 * W, 0.15 * H, (234, 244, 255), 36),
    ]:
        layer = Image.new("RGBA", (W * S, H * S), (0, 0, 0, 0))
        ld = ImageDraw.Draw(layer)
        ld.ellipse(
            [(cx - rx) * S, (cy - ry) * S, (cx + rx) * S, (cy + ry) * S],
            fill=(*rgb, alpha),
        )
        big = Image.alpha_composite(big.convert("RGBA"), layer).convert("RGB")

    out = big.resize((W, H), Image.Resampling.LANCZOS)

    # Crisp little stars.
    rnd = random.Random(11)
    stars = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    sd = ImageDraw.Draw(stars)
    for _ in range(26):
        x = rnd.randint(4, W - 5)
        y = rnd.randint(4, int(H * 0.62))
        a = rnd.randint(70, 190)
        size = 1 if rnd.random() < 0.82 else 2
        sd.rectangle([x, y, x + size - 1, y + size - 1], fill=(255, 255, 255, a))
    out = Image.alpha_composite(out.convert("RGBA"), stars).convert("RGB")
    return out


# ---------------------------------------------------------------------------
# Village map (720x1040 top-down pixel village)
# ---------------------------------------------------------------------------

WORLD_W, WORLD_H = 720, 1040


def draw_house(img: Image.Image, cx: int, base_y: int, w: int, wall_h: int, roof_h: int,
               wall: str, wall_shade: str, roof: str, roof_dark: str, door: str) -> list[tuple[int, int]]:
    d = ImageDraw.Draw(img)
    left = cx - w // 2
    right = left + w
    wall_top = base_y - wall_h
    peak_y = wall_top - roof_h
    trim = "#6b452b"
    trim_dark = "#4b2e1d"
    outline = "#241a22"
    windows: list[tuple[int, int]] = []

    # Wall.
    rect(d, left, wall_top, right, base_y, wall)
    for yy in range(wall_top + 11, base_y, 10):
        rect(d, left + 5, yy, right - 5, yy, wall_shade)
    # Corner beams and top beam.
    rect(d, left, wall_top, left + 5, base_y, trim)
    rect(d, right - 5, wall_top, right, base_y, trim)
    rect(d, left, wall_top - 2, right, wall_top + 3, trim_dark)
    rect(d, left, wall_top - 1, left + 5, wall_top + 2, trim)
    rect(d, right - 5, wall_top - 1, right, wall_top + 2, trim)

    # Roof.
    roof_pts = [(left - 12, wall_top + 3), (cx, peak_y), (right + 12, wall_top + 3)]
    poly(d, roof_pts, roof)
    poly(d, [(cx, peak_y), (right + 12, wall_top + 3), (cx, wall_top + 3)], roof_dark)
    # Shingle rows on the shaded half.
    for i in range(1, 5):
        yy = peak_y + int((wall_top + 2 - peak_y) * i / 5)
        half = int((right + 10 - cx) * (i / 5))
        d.line([(cx, yy), (cx + half, yy)], fill=hex_rgba(roof_dark), width=1)
        d.line([(cx, yy + 1), (cx + max(2, half - 8), yy + 1)], fill=hex_rgba(outline), width=1)
    # Roof eave beam.
    rect(d, left - 14, wall_top + 1, right + 14, wall_top + 6, trim)
    rect(d, left - 14, wall_top + 5, right + 14, wall_top + 6, trim_dark)
    # Roof edge outline.
    d.line(roof_pts + [roof_pts[0]], fill=hex_rgba(outline), width=2)

    # Thick snow cap on the roof, with a lumpy lower edge.
    snow_pts = [
        (left - 13, wall_top + 2), (cx, peak_y - 4), (right + 13, wall_top + 2),
        (right + 8, wall_top + 6), (right - 4, wall_top + 3), (right - 14, wall_top + 8),
        (right - 28, wall_top + 4), (right - 40, wall_top + 8), (cx + 18, wall_top + 5),
        (cx + 4, wall_top + 8), (cx - 10, wall_top + 5), (left + 30, wall_top + 8),
        (left + 16, wall_top + 4), (left + 4, wall_top + 8), (left - 5, wall_top + 4),
    ]
    poly(d, snow_pts, "#f7fbff")
    # Blue shadow line under the snow edge.
    d.line([(left + 4, wall_top + 9), (left + 16, wall_top + 5), (left + 30, wall_top + 9),
            (cx - 10, wall_top + 6), (cx + 4, wall_top + 9), (cx + 18, wall_top + 6),
            (right - 40, wall_top + 9), (right - 28, wall_top + 5), (right - 14, wall_top + 9),
            (right - 4, wall_top + 4)], fill=hex_rgba("#c3d7ee"), width=1)
    # Snow highlights.
    for i in range(0, 4):
        yy = peak_y + 2 + i * 4
        if yy < wall_top:
            rect(d, cx - 2 - i * 2, yy, cx - 1 - i * 2, yy + 1, "#ffffff")

    # Chimney (right of center), rising from the roof and capped with snow.
    ch_x = cx + int(w * 0.24)
    ch_top = peak_y - 6
    rect(d, ch_x, ch_top, ch_x + 14, wall_top - 4, "#8b4a3b")
    rect(d, ch_x + 9, ch_top, ch_x + 14, wall_top - 4, "#6c352c")
    rect(d, ch_x - 2, ch_top - 3, ch_x + 16, ch_top, "#f7fbff")
    rect(d, ch_x - 2, ch_top, ch_x + 16, ch_top + 2, "#c3d7ee")
    rect(d, ch_x - 2, ch_top - 3, ch_x + 16, ch_top - 3, "#ffffff")
    # Chimney smoke in pixel puffs.
    for dx, dy, rr_ in [(-2, -10, 4), (-8, -18, 5), (-15, -27, 6)]:
        ell(d, ch_x + 4 + dx, ch_top + dy, rr_, rr_, (236, 242, 250, 190))
    ell(d, ch_x + 4, ch_top - 10, 2.2, 2.2, (250, 252, 255, 220))

    # Windows.
    win_w, win_h = 24, 26
    win_y = wall_top + 24
    for wx in (cx - 40, cx + 16):
        rect(d, wx - 4, win_y - 4, wx + win_w + 4, win_y + win_h + 4, trim)
        rect(d, wx - 3, win_y - 3, wx + win_w + 2, win_y + win_h + 2, trim_dark)
        rect(d, wx, win_y, wx + win_w, win_y + win_h, "#ffd66b")
        rect(d, wx + 1, win_y + 1, wx + win_w - 2, win_y + 7, "#ffe8a6")
        rect(d, wx + 1, win_y + win_h - 6, wx + win_w - 2, win_y + win_h - 2, "#f5b846")
        # Frames.
        rect(d, wx + win_w // 2 - 1, win_y, wx + win_w // 2 + 1, win_y + win_h, trim)
        rect(d, wx, win_y + win_h // 2 - 1, wx + win_w, win_y + win_h // 2 + 1, trim)
        rect(d, wx - 3, win_y + win_h + 3, wx + win_w + 3, win_y + win_h + 6, "#f7fbff")
        rect(d, wx - 4, win_y + win_h + 6, wx + win_w + 4, win_y + win_h + 7, "#c3d7ee")
        windows.append((wx + win_w // 2, win_y + win_h // 2))

    # Door with frame and steps.
    door_w, door_h = 24, 40
    dx = cx - door_w // 2
    dy = base_y - door_h
    rect(d, dx - 4, dy - 4, dx + door_w + 4, base_y, trim)
    rect(d, dx - 2, dy - 2, dx + door_w + 2, base_y, trim_dark)
    rect(d, dx, dy, dx + door_w, base_y, door)
    rect(d, dx + 4, dy + 4, dx + door_w - 4, dy + 14, "#e7c9a2")
    rect(d, dx + 4, dy + 19, dx + door_w - 4, dy + 34, "#e7c9a2")
    rect(d, dx + 5, dy + 5, dx + door_w - 5, dy + 13, door)
    rect(d, dx + 5, dy + 20, dx + door_w - 5, dy + 33, door)
    rect(d, dx + door_w - 6, dy + 20, dx + door_w - 5, dy + 22, "#ffd45e")  # knob

    # Wreath on the door.
    wc_x, wc_y = dx + door_w // 2, dy + 12
    # (wreath drawn over the upper panel)
    ell(d, wc_x, wc_y, 8, 8, "#1f6b46")
    ell(d, wc_x, wc_y, 4.5, 4.5, door)
    ell(d, wc_x - 2, wc_y - 2, 2.6, 2.6, "#2f8f5b")
    for bx, by in ((wc_x - 6, wc_y - 3), (wc_x + 5, wc_y - 4), (wc_x, wc_y + 6), (wc_x + 6, wc_y + 3)):
        rect(d, bx, by, bx + 1, by + 1, "#d93a3a")
    rect(d, wc_x - 2, wc_y - 8, wc_x + 1, wc_y - 6, "#d93a3a")

    # Snow drift hugging the wall corners.
    ell(d, left + 20, base_y - 2, 28, 7, "#f7fbff")
    ell(d, right - 20, base_y - 2, 28, 7, "#f7fbff")
    ell(d, left + 22, base_y + 1, 24, 4, "#c3d7ee")
    ell(d, right - 22, base_y + 1, 24, 4, "#c3d7ee")
    ell(d, left + 22, base_y - 3, 24, 5, "#f7fbff")
    ell(d, right - 22, base_y - 3, 24, 5, "#f7fbff")

    return windows


def draw_lamp(d: ImageDraw.ImageDraw, x: int, base_y: int) -> tuple[int, int]:
    # Post.
    rect(d, x - 2, base_y - 46, x + 2, base_y, "#2b3345")
    rect(d, x - 1, base_y - 45, x - 1, base_y - 2, "#4a5670")
    rect(d, x - 5, base_y - 4, x + 5, base_y, "#2b3345")
    rect(d, x - 7, base_y - 2, x + 7, base_y, "#3b465c")
    # Lantern.
    rect(d, x - 7, base_y - 66, x + 7, base_y - 48, "#2b3345")
    rect(d, x - 5, base_y - 63, x + 5, base_y - 51, "#ffe08a")
    rect(d, x - 3, base_y - 61, x + 2, base_y - 56, "#fff2c2")
    rect(d, x - 1, base_y - 66, x + 1, base_y - 64, "#ffd45e")
    poly(d, [(x - 9, base_y - 66), (x, base_y - 73), (x + 9, base_y - 66)], "#1e2638")
    rect(d, x - 9, base_y - 66, x + 9, base_y - 65, "#3b465c")
    # Snow cap on lantern.
    rect(d, x - 8, base_y - 72, x + 8, base_y - 69, "#f7fbff")
    ell(d, x, base_y - 74, 6, 3, "#f7fbff")
    return (x, base_y - 57)


def draw_fence(d: ImageDraw.ImageDraw, x0: int, x1: int, y: int) -> None:
    wood = "#8b5d3b"
    dark = "#5e3d26"
    snow = "#f7fbff"
    rect(d, x0, y - 3, x1, y - 2, dark)
    rect(d, x0, y - 12, x1, y - 11, dark)
    for x in range(x0 + 4, x1, 12):
        rect(d, x, y - 17, x + 3, y, wood)
        rect(d, x + 2, y - 17, x + 3, y, dark)
        rect(d, x - 1, y - 19, x + 4, y - 17, snow)
        rect(d, x - 1, y - 17, x + 4, y - 16, "#c3d7ee")


def draw_pine_on(img: Image.Image, pine: Image.Image, cx: int, base_y: int, scale: float) -> None:
    w = max(1, int(round(pine.width * scale)))
    h = max(1, int(round(pine.height * scale)))
    tree = pine.resize((w, h), Image.Resampling.NEAREST)
    img.alpha_composite(tree, (int(cx - w // 2), int(base_y - h)))


def build_village_bg(pine: Image.Image) -> Image.Image:
    rnd = random.Random(24)
    img = Image.new("RGBA", (WORLD_W, WORLD_H), hex_rgba("#e8f1fb"))

    # --- Snow speckles ---
    d = ImageDraw.Draw(img)
    for _ in range(520):
        x, y = rnd.randint(0, WORLD_W - 2), rnd.randint(0, WORLD_H - 2)
        col = rnd.choice(["#f4f9ff", "#f4f9ff", "#dce9f7", "#dce9f7", "#ffffff"])
        w = rnd.choice([1, 1, 2, 2, 3])
        d.rectangle([x, y, x + w, y], fill=hex_rgba(col))

    # --- Soft snow dunes behind the houses ---
    ell(d, 180, 60, 240, 80, "#dbe9f7")
    ell(d, 560, 55, 260, 85, "#d5e5f5")
    ell(d, 370, 25, 300, 55, "#e2eefb")

    # --- Background pines behind and between houses ---
    for cx, base, sc in [(22, 170, 1.5), (55, 130, 1.2), (205, 110, 1.2), (232, 232, 1.45),
                         (472, 232, 1.45), (510, 115, 1.1), (688, 160, 1.55)]:
        draw_pine_on(img, pine, cx, base, sc)

    # --- Houses ---
    windows: list[tuple[int, int]] = []
    windows += draw_house(img, 120, 228, 126, 72, 58, "#e9d5b3", "#d9c19b", "#b83a3a", "#8e2a2e", "#8b3a2c")
    windows += draw_house(img, 356, 236, 148, 86, 68, "#efdcba", "#dcc5a0", "#2f7a58", "#215b41", "#2f5f8f")
    windows += draw_house(img, 598, 230, 130, 76, 60, "#e6cfae", "#d3b993", "#3e5a86", "#2d4266", "#a83a32")

    # Fresh snow line under the village row.
    ell(d, 360, 238, 380, 12, "#f8fbff")
    ell(d, 360, 246, 390, 8, "#d3e3f3")

    # --- Paths ---
    paths = [
        [(360, 232), (360, 300), (352, 400), (360, 470), (360, 560), (364, 640), (360, 760), (360, 880), (360, 1020)],
        [(360, 470), (440, 500), (510, 545), (575, 575), (592, 660), (585, 760), (560, 820), (492, 900), (420, 930), (360, 900)],
        [(360, 590), (290, 600), (220, 620), (150, 640)],
        [(360, 760), (290, 790), (230, 810), (175, 850), (150, 895), (96, 960)],
    ]
    pd = ImageDraw.Draw(img)
    for pts in paths:
        pd.line(pts, fill=hex_rgba("#c7d9ee"), width=46, joint="curve")
        for p in (pts[0], pts[-1]):
            ell(pd, p[0], p[1], 23, 23, "#c7d9ee")
    for pts in paths:
        pd.line(pts, fill=hex_rgba("#d5e3f4"), width=36, joint="curve")
        for p in (pts[0], pts[-1]):
            ell(pd, p[0], p[1], 18, 18, "#d5e3f4")
    # Footprints and trodden snow flecks on the paths.
    for pts in paths:
        for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
            dist = math.hypot(x1 - x0, y1 - y0)
            steps = int(dist // 16)
            for i in range(steps):
                t = (i + 0.5) / max(1, steps)
                px = x0 + (x1 - x0) * t + rnd.uniform(-10, 10)
                py = y0 + (y1 - y0) * t + rnd.uniform(-10, 10)
                if rnd.random() < 0.55:
                    col = rnd.choice(["#bed2e9", "#b6cbe4", "#e6effa"])
                    d.rectangle([px, py, px + 2, py + 1], fill=hex_rgba(col))
                    d.rectangle([px + 2, py + 2, px + 4, py + 3], fill=hex_rgba(col))

    # --- Frozen pond (left middle) ---
    ell(d, 108, 490, 72, 40, "#f8fbff")
    ell(d, 108, 490, 68, 36, "#a6d0ee")
    ell(d, 108, 492, 62, 31, "#b4dbf3")
    ell(d, 100, 486, 48, 21, "#c0e2f6")
    for x0, y0, x1, y1 in [(70, 482, 100, 474), (86, 500, 124, 496), (126, 476, 146, 480), (120, 508, 144, 502)]:
        d.line([(x0, y0), (x1, y1)], fill=hex_rgba("#e9f7ff"), width=2)
    for x, y in [(88, 490), (132, 492), (115, 480)]:
        d.line([(x, y), (x + 4, y - 2)], fill=(255, 255, 255, 190), width=1)
    # Snow tufts on the rim.
    for cx, cy, rx, ry in [(46, 480, 8, 5), (160, 507, 11, 5), (138, 460, 10, 4)]:
        ell(d, cx, cy, rx, ry, "#f8fbff")

    # --- Snowy firs framing the left and right edges ---
    edge_pines = [
        (12, 380, 1.3), (14, 560, 1.45), (10, 724, 1.25), (15, 890, 1.4), (8, 1012, 1.25),
        (709, 392, 1.35), (705, 566, 1.25), (711, 726, 1.5), (704, 884, 1.3), (712, 1008, 1.3),
    ]
    for cx, base, sc in edge_pines:
        draw_pine_on(img, pine, cx, base, sc)

    # --- Lamps at the top of the main path, fence bits, signpost ---
    lamp_glows = [draw_lamp(d, 322, 300), draw_lamp(d, 398, 300)]
    draw_fence(d, 30, 150, 276)
    draw_fence(d, 570, 700, 276)

    # Small 2D Ferezani signpost at the village entrance.
    sx, sy = 456, 300
    rect(d, sx - 2, sy - 28, sx + 2, sy, "#5f6c80")
    rect(d, sx - 2, sy - 28, sx - 1, sy, "#9eaabd")
    rect(d, sx - 43, sy - 55, sx + 43, sy - 25, "#3d4554")
    rect(d, sx - 41, sy - 53, sx + 41, sy - 27, "#ffd21c")
    d.rounded_rectangle([sx - 38, sy - 50, sx + 38, sy - 30], radius=4, outline=hex_rgba("#141414"), width=2)
    font = ImageFont.truetype(str(FONT_PATH), 8)
    d.text((sx, sy - 40), "FEREZANI", font=font, fill=hex_rgba("#141414"), anchor="mm")
    # Snow on top edge of the little sign and at the base of the post.
    rect(d, sx - 44, sy - 57, sx + 44, sy - 55, "#f8fbff")
    ell(d, sx, sy, 16, 5, "#f8fbff")
    ell(d, sx, sy + 1, 14, 3, "#c3d7ee")

    # --- Bottom snow bank ---
    ell(d, 160, 1048, 250, 34, "#f8fbff")
    ell(d, 560, 1052, 270, 38, "#f8fbff")
    ell(d, 360, 1058, 400, 28, "#eef6ff")
    ell(d, 360, 1068, 420, 26, "#c9dcef")

    # --- Soft warm glows from windows and lanterns ---
    glow = Image.new("RGBA", (WORLD_W, WORLD_H), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    for wx, wy in windows + lamp_glows:
        rad = 46 if (wx, wy) in lamp_glows else 36
        gd.ellipse([wx - rad, wy - rad, wx + rad, wy + rad], fill=(255, 196, 88, 58))
    glow = glow.filter(ImageFilter.GaussianBlur(14))
    img = Image.alpha_composite(img, glow)

    return img.convert("RGB")


def main() -> None:
    build_character_sheet(EVA_PALETTE).save(OUT / "eva.png")
    build_grinch_sheet().save(OUT / "grinch.png")
    build_santa().save(OUT / "santa.png")
    build_sack().save(OUT / "sack.png")
    build_gifts().save(OUT / "gifts.png")
    build_snow_dot().save(OUT / "snow-dot.png")
    build_spark().save(OUT / "spark.png")
    build_puff().save(OUT / "puff.png")

    pine = build_pine()
    pine.save(OUT / "pine.png")
    build_snowman().save(OUT / "snowman.png")
    build_bush().save(OUT / "bush.png")
    build_snowpile().save(OUT / "snowpile.png")
    build_sled().save(OUT / "sled.png")

    build_title_bg().save(OUT / "title-bg.png")
    build_village_bg(pine).save(OUT / "village-bg.png")
    print("Wrote all assets to", OUT)


if __name__ == "__main__":
    main()
