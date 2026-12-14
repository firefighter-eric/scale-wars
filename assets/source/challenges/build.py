"""Six tabletop vignettes for the short management challenges."""

from pathlib import Path
from math import pi, sin, cos, radians, tau
import sys
import bpy
from mathutils import Vector

source = Path(__file__).resolve().parent
sys.path[:0] = [str(source.parent), str(source.parent / "campus")]
sys.dont_write_bytecode = True
from geometry import (
    box,
    pipe,
    cylinder,
    annulus,
    mark,
    mesh,
    group,
    locate,
    assemble,
    materials,
)
from portraits.build import face, haircut, outfit, roster, skin_palette, bead

from studio import studio

out = source.parents[2] / ".cache" / "art"
out.mkdir(exist_ok=True, parents=True)
bpy.ops.wm.read_factory_settings(use_empty=True)


def rod(path, width, color):
    for a, b in zip(path, path[1:]):
        pipe(a, b, width, color, 12)
    for p in path[1:-1]:
        bead(*p, width, width, width, color, n=10)


def forward(x, y, z, r, d, c, n=32):
    pipe((x, y + d / 2, z), (x, y - d / 2, z), r, c, n)


def disk(x, y, z, r, d, c, **kw):
    cylinder(x, y, z, r, d, c, 48, bevel=min(0.025, 0.3 * d), **kw)


def pedestal(c):
    # Three enamel inlays sit below the deck of each die-cast plinth.
    for z, w, d, h, col, rounding in [
        (-0.12, 3.9, 2.38, 0.19, "ink", 0.27),
        (-0.025, 4.01, 2.5, 0.17, "iron", 0.27),
        (0.055, 4.016, 2.506, 0.045, c, 0.27),
        (0.132, 3.98, 2.47, 0.125, "slate", 0.26),
        (0.209, 3.8, 2.29, 0.071, "dark", 0.22),
        (0.25, 3.72, 2.21, 0.042, "465f75", 0.19),
    ]:
        box(0, 0, z, w, d, h, col, rounding, b=0.022)
    for x in [-1.67, 1.67]:
        for y in [-0.91, 0.91]:
            disk(x, y, 0.273, 0.061, 0.02, "ink")
            disk(x, y, 0.286, 0.037, 0.017, "gold")
    for x in [-1, 1]:
        box(x, -1.249, -0.023, 1.27, 0.017, 0.035, "ink", 0.001)
        box(x, -1.259, -0.023, 0.94, 0.009, 0.017, c, 0.001)
    for j in [-1, 0, 1]:
        forward(j * 0.127, -1.252, -0.027, 0.036, 0.012, "gold")


def recruitment():
    pedestal("ffa46f")
    with locate(-0.785, 0.26, 0.274, radians(27)):
        disk(0, 0, 0.105, 0.737, 0.21, "dark")
        disk(0, 0, 0.209, 0.766, 0.037, "orange")
        disk(0, 0, 0.265, 0.713, 0.09, "teal")
        disk(0, 0, 0.318, 0.656, 0.029, "mint")
        with locate(0, 0, 0.33, 0):
            tone, style, hair, frames, detail, apparel, shade, rim = roster[1]
            skin, blush, lip = skin_palette[tone]
            outfit(apparel, shade, skin, rim)
            with locate(0, 0, 0, radians(-0.8)):
                face(skin, blush, lip, hair, frames, detail, 1)
                haircut(style, hair, 1)
    with locate(0.795, 0.237, 0, radians(-6)):
        # Bound contract and retaining clip. Lines and signatures are geometry.
        box(0, 0.13, 0.429, 1.34, 0.54, 0.28, "walnut", 0.07, b=0.039)
        box(0, 0.04, 1.24, 1.34, 0.16, 1.797, "amber", 0.071, b=0.046)
        box(0, -0.058, 1.24, 1.175, 0.083, 1.67, "warm", 0.023, b=0.025)
        box(0, -0.107, 1.24, 1.135, 0.045, 1.587, "chalk", 0.018, b=0.017)
        for x in [-0.171, 0.171]:
            box(x, -0.135, 2.021, 0.059, 0.113, 0.21, "gold", 0.015, b=0.016)
        box(0, -0.165, 1.967, 0.58, 0.11, 0.128, "steel", 0.024, b=0.018)
        box(0, -0.229, 1.992, 0.42, 0.027, 0.048, "shell", 0.007)
        for j, length in enumerate([0.43, 0.842, 0.782, 0.862, 0.77, 0.61]):
            box(
                -0.424 + length / 2,
                -0.134,
                1.697 - 0.128 * j,
                length,
                0.022,
                0.065 if not j else 0.034,
                "teal" if j == 0 else "cloud",
                0.008,
                b=0.008,
            )
        rod(
            [
                (-0.418, -0.149, 0.828),
                (-0.239, -0.149, 0.938),
                (-0.351, -0.149, 0.723),
                (-0.144, -0.149, 0.855),
                (-0.209, -0.149, 0.741),
                (0.023, -0.149, 0.787),
            ],
            0.018,
            "pane",
        )
        box(-0.19, -0.145, 0.66, 0.46, 0.02, 0.025, "trim", 0.007)
        forward(0.295, -0.159, 0.781, 0.186, 0.072, "rust")
        forward(0.295, -0.204, 0.781, 0.14, 0.025, "flag")
        mark(0.295, -0.223, 0.781, 0.156, "gold")
    # Fountain pen and ink pot
    disk(-1.384, -0.592, 0.352, 0.219, 0.167, "bay")
    disk(-1.384, -0.592, 0.445, 0.189, 0.067, "amber")
    disk(-1.384, -0.592, 0.493, 0.154, 0.064, "dark")
    disk(-1.384, -0.592, 0.538, 0.171, 0.045, "ink")
    with locate(0.14, -0.795, 0.387, radians(-7)):
        pipe((-1.05, 0, 0), (0.799, 0, 0), 0.099, "ink", 24)
        for x, l, col in [
            (-1.08, 0.109, "gold"),
            (-0.529, 0.063, "amber"),
            (0.693, 0.045, "gold"),
        ]:
            pipe((x, 0, 0), (x + l, 0, 0), 0.115, col, 24)
        pipe((0.796, 0, 0), (1.094, 0, 0), 0.101, "amber", 18, tip=0.19)
        pipe((-0.957, -0.068, 0.082), (-0.597, -0.068, 0.082), 0.021, "gold", 10)


def plant():
    pedestal("lamp")
    # Two open rows of training hardware. Ducts route the coolant over the frame.
    for i in range(2):
        with locate(-1.273 + i * 0.906, 0.24, 0.28):
            box(0, 0, 1.05, 0.868, 1.094, 2.09, "midnight", 0.064, b=0.034)
            box(0, 0, 2.052, 0.883, 1.127, 0.161, "iron", 0.066, b=0.035)
            box(0, 0, 0.085, 0.889, 1.127, 0.16, "steel", 0.059, b=0.026)
            for x in [-0.397, 0.397]:
                box(x, -0.542, 1.024, 0.057, 0.103, 1.835, "alloy", 0.018, b=0.019)
            for j in range(9):
                y = -0.552 - (0.48 if (i, j) == (1, 1) else 0)
                z = 0.275 + 0.191 * j
                box(
                    0,
                    y + 0.292,
                    z,
                    0.689,
                    0.69,
                    0.169,
                    "slate" if j % 2 else "iron",
                    0.017,
                    b=0.012,
                )
                box(0, y - 0.054, z, 0.666, 0.021, 0.12, "ink", 0.013)
                for p in range(7):
                    box(-0.228 + p * 0.052, y - 0.068, z, 0.016, 0.009, 0.084, "slate")
                for p in range(2):
                    forward(
                        0.171 + p * 0.067,
                        y - 0.072,
                        z,
                        0.018,
                        0.017,
                        "cyan" if (p + i + j) % 3 else "sun",
                        10,
                    )
                if i == 1 and j == 1:
                    for x in (-0.18, 0.18):
                        box(
                            x,
                            y + 0.277,
                            z + 0.088,
                            0.298,
                            0.452,
                            0.048,
                            "mint",
                            0.03,
                            b=0.015,
                        )
                        box(x, y + 0.277, z + 0.117, 0.209, 0.268, 0.028, "dark", 0.018)
                        box(x, y + 0.277, z + 0.137, 0.144, 0.21, 0.023, "shell", 0.017)
            box(0, -0.57, 1.959, 0.663, 0.041, 0.039, "lamp")
            for k in range(9):
                box(0, -0.372 + k * 0.093, 2.14, 0.572, 0.034, 0.011, "ink")
    # Twin impellers and a pulsing amber service light
    with locate(0.995, -0.05, 0.274, 0.14):
        box(0, 0, 1.075, 1.265, 0.742, 2.156, "chalk", 0.124, b=0.065)
        box(0, -0.376, 1.068, 1.159, 0.092, 2.062, "alloy", 0.053, b=0.027)
        for n in [0, 1]:
            z = 0.575 + n * 0.985
            forward(0, -0.436, z, 0.474, 0.08, "lamp")
            forward(0, -0.477, z, 0.436, 0.059, "ink")
            for j in range(7):
                pts = []
                for a, r in [
                    (0.12, 0.109),
                    (-0.15, 0.289),
                    (0.14, 0.38),
                    (0.443, 0.403),
                    (0.472, 0.31),
                    (0.35, 0.117),
                ]:
                    angle = a + j * tau / 7
                    pts.append(
                        (
                            r * cos(angle),
                            -0.537 - 0.031 * sin(a * 6),
                            z + r * sin(angle),
                        )
                    )
                mesh(pts, [(0, 1, 2, 3, 4, 5)], "cloud" if j % 2 else "steel")
            forward(0, -0.556, z, 0.135, 0.089, "shell")
            forward(0, -0.612, z, 0.087, 0.026, "dark")
            forward(0, -0.628, z, 0.041, 0.018, "cyan")
        for j in range(6):
            box(0.644, 0.011, 0.24 + 0.259 * j, 0.025, 0.493, 0.12, "slate", 0.008)
        box(0.62, 0.02, 1.888, 0.077, 0.483, 0.259, "orange", 0.023, b=0.019)
        disk(0.276, -0.08, 2.18, 0.179, 0.063, "ink")
        disk(0.276, -0.08, 2.299, 0.132, 0.173, "sun")
        bead(0.276, -0.08, 2.38, 0.133, 0.132, 0.109, "orange")
    for j, color in enumerate(["flag", "aqua"]):
        y = 0.897 + 0.071 * j
        start = -1.363 + 0.909 * j
        end = 0.432 + 0.317 * j
        high = 2.76 - 0.164 * j
        rod(
            [
                (start, 0.539, 2.379),
                (start, 0.539, high - 0.102),
                (start + 0.02, 0.616, high),
                (start + 0.177, y, high),
                (end - 0.117, y, high),
                (end, y, high - 0.105),
                (end, y, 1.457),
                (end, 0.227, 1.457),
            ],
            0.077,
            color,
        )
        for x in (start + 0.179, end - 0.13):
            pipe((x - 0.048, y, high), (x + 0.053, y, high), 0.094, "warm", 14)
    for k in range(2):
        with locate(0.735 + k * 0.293, -0.871, 0.283, radians(20)):
            box(0, 0, 0, 0.149, 0.389, 0.02, "orange", 0.012)


def mixture():
    pedestal("cyan")
    disk(0, 0, 0.368, 1.02, 0.18, "dark")
    disk(0, 0, 0.46, 0.916, 0.06, "cyan")
    disk(0, 0, 0.503, 0.912, 0.088, "teal")
    disk(0, 0, 0.56, 0.81, 0.065, "ink")
    for j in range(3):
        angle = (j - 1) * 0.119
        with locate(0, 0, 0.735 + 0.442 * j, angle):
            for x in [-0.568, 0.568]:
                for y in [-0.468, 0.468]:
                    disk(x, y, -0.198, 0.052, 0.41, "amber")
            box(0, 0, 0, 1.741, 1.409, 0.222, "chalk", 0.18, b=0.048)
            box(0, 0, 0.115, 1.673, 1.322, 0.066, "aqua", 0.167, b=0.023)
            box(0, 0, 0.177, 1.56, 1.246, 0.076, "teal", 0.127, b=0.029)
            for i in range(6):
                box(
                    -0.36 + 0.146 * i,
                    -0.709,
                    -0.024,
                    0.067,
                    0.026,
                    0.101,
                    "gold",
                    0.012,
                )
            for i in range(4):
                box(
                    0.872,
                    -0.306 + 0.202 * i,
                    -0.006,
                    0.035,
                    0.092,
                    0.078,
                    "iron",
                    0.011,
                )
            for x in [-0.621, 0.621]:
                for y in [-0.474, 0.474]:
                    disk(x, y, 0.217, 0.045, 0.018, "gold")
    box(0, 0, 1.881, 0.834, 0.805, 0.156, "ink", 0.118, b=0.045)
    disk(0, 0, 1.961, 0.331, 0.043, "mint")
    # A top gate distributes tokens to four small accelerator stacks.
    origin = Vector((0, 0, 2.466))
    pipe((0, 0, 1.97), origin, 0.086, "aqua", 14)
    for s in [-1, 1]:
        for j, y in enumerate([-0.567, 0.566]):
            x = s * 1.391
            h = 0.871 + j * 0.45
            for i in range(3):
                box(
                    x,
                    y,
                    0.339 + i * 0.107,
                    0.618,
                    0.62,
                    0.105,
                    ["dark", "mint", "teal"][i],
                    0.093,
                    b=0.023,
                )
            disk(x, y, 0.617, 0.245, 0.05, "iron")
            pipe((x, y, 0.63), (x, y, h), 0.043, "gold", 10)
            tip = Vector((x, y, h))
            control = Vector((x * 1.317, y * 1.193, 2.49 + 0.14 * j))
            path = [
                origin * (1 - t) ** 2 + 2 * t * (1 - t) * control + tip * t * t
                for t in [i / 23 for i in range(24)]
            ]
            rod(path, 0.021, "cyan" if j else "amber")
            for k in [5 + (s + 1), 13 + j * 4, 21]:
                bead(*path[k], 0.071, 0.071, 0.071, "ice" if j else "lemon")
            bead(x, y, h, 0.173, 0.173, 0.173, "aqua" if j else "orange")
    bead(*origin, 0.324, 0.324, 0.324, "gold")
    annulus(0, 0, 2.456, 0.45, 0.032, "lemon", 60)


def expansion():
    pedestal("lemon")
    # Golden curved market ticker and stacked coins surround a latitude and longitude globe.
    with locate(-0.85, 0.22, 0):
        disk(0, 0, 0.374, 0.605, 0.164, "ink")
        disk(0, 0, 0.48, 0.489, 0.062, "gold")
        disk(0, 0, 0.544, 0.34, 0.075, "table")
        disk(0, 0, 0.651, 0.166, 0.315, "amber")
        bead(0, 0, 1.513, 0.759, 0.759, 0.759, "2a79aa", n=52)
        for i in range(6):
            a = pi * i / 6
            points = [
                (
                    0.766 * cos(a) * cos(b * tau / 64),
                    0.766 * sin(a) * cos(b * tau / 64),
                    1.513 + 0.766 * sin(b * tau / 64),
                )
                for b in range(65)
            ]
            for p, q in zip(points, points[1:]):
                pipe(p, q, 0.011, "cloud", 6)
        for i in range(-3, 4):
            annulus(
                0,
                0,
                1.513 + 0.768 * sin(i * pi / 8),
                0.768 * cos(i * pi / 8) + 0.015,
                0.02,
                "lamp" if not i else "cloud",
                64,
            )
        # Abstract continent tiles
        for lat, row in enumerate(
            [
                "....XX......X...",
                "...XXXXX...XXXX.",
                "..XXXXX..XXXXXXX",
                "...XX....XXXXX..",
                "....XXX..XXXX.X.",
                "......XX...X....",
                ".....XX......XX.",
                ".....X.......XX.",
            ]
        ):
            for lon, b in enumerate(row):
                if b != "X":
                    continue
                a = (lon / 16 - 0.45) * pi
                angle = (3.5 - lat) * 0.269
                v = Vector((sin(a) * cos(angle), -cos(a) * cos(angle), sin(angle)))
                pipe(
                    Vector((0, 0, 1.513)) + v * 0.738,
                    Vector((0, 0, 1.513)) + v * 0.818,
                    0.102,
                    "mint",
                    6,
                )
        ring = [
            (0.936 * cos(i * pi / 48), 0, 1.513 + 0.936 * sin(i * pi / 48))
            for i in range(23, 75)
        ]
        rod(ring, 0.042, "amber")
        disk(0, 0, 2.384, 0.063, 0.217, "gold")
    for i in range(3):
        h = 0.637 + i * 0.388
        x = 0.174 + i * 0.539
        box(
            x,
            0.355,
            0.269 + h / 2,
            0.442,
            0.583,
            h,
            ["teal", "aqua", "mint"][i],
            0.069,
            b=0.024,
        )
        box(x, 0.355, 0.267 + h, 0.471, 0.609, 0.072, "ice", 0.063, b=0.025)
        box(x, -0.01, 0.448, 0.189, 0.025, 0.048, "teal", 0.007)
    arrow = [
        (-0.064, -0.097, 1.314),
        (0.388, -0.097, 1.778),
        (0.749, -0.097, 1.714),
        (1.52, -0.097, 2.422),
    ]
    rod(arrow, 0.064, "orange")
    pipe(arrow[-1], (1.765, -0.097, 2.679), 0.17, "amber", 4, tip=0)
    for x, y, n in [
        (-0.14, -0.634, 4),
        (0.414, -0.713, 3),
        (0.979, -0.555, 7),
        (1.472, -0.601, 2),
    ]:
        for j in range(n):
            z = 0.325 + 0.092 * j
            disk(x, y, z, 0.252, 0.086, "amber" if j % 2 else "orange")
            disk(x, y, z + 0.025, 0.246, 0.05, "gold")
        disk(x, y, z + 0.049, 0.193, 0.014, "orange")
        annulus(x, y, z + 0.057, 0.146, 0.017, "lemon")
        box(x, y, z + 0.058, 0.048, 0.186, 0.017, "gold", 0.017)


def victory():
    pedestal("lilac")
    for x in [-1.406, 1.406]:
        for y in (0.565, 0.073):
            disk(x, y, 0.346, 0.17, 0.147, "iron")
            h = 1.66 + 0.43 * y
            disk(x, y, h / 2 + 0.394, 0.075, h, "alloy")
            disk(x, y, h / 2 + 0.394, 0.057, h + 0.06, "lilac")
            box(x, y, h + 0.373, 0.33, 0.245, 0.178, "violet", 0.049, b=0.037)
            box(x, y - 0.13, h + 0.371, 0.208, 0.04, 0.106, "lamp", 0.029, b=0.014)
        box(x, 0.216, 0.431, 0.566, 1.067, 0.312, "dark", 0.064, b=0.026)
        box(x, 0.225, 0.539, 0.61, 1.08, 0.056, "violet", 0.064, b=0.026)
        for j in range(3):
            forward(x, -0.322, 0.444 + j * 0.344, 0.149, 0.236, "ink")
            forward(x, -0.45, 0.444 + j * 0.344, 0.117, 0.028, "steel")
            forward(
                x, -0.473, 0.444 + j * 0.344, 0.074, 0.021, "lamp" if j == 2 else "dark"
            )
    with locate(0, -0.048, 0, radians(14)):
        for z, r, h, col in [
            (0.357, 0.811, 0.198, "ink"),
            (0.448, 0.827, 0.072, "violet"),
            (0.528, 0.757, 0.131, "slate"),
            (0.621, 0.681, 0.065, "lilac"),
            (0.696, 0.464, 0.129, "amber"),
            (0.787, 0.314, 0.12, "orange"),
            (0.949, 0.171, 0.366, "gold"),
            (1.155, 0.33, 0.185, "amber"),
        ]:
            disk(0, 0, z, r, h, col)
        profile = [
            (0.186, 1.124),
            (0.451, 1.232),
            (0.597, 1.401),
            (0.691, 1.61),
            (0.752, 1.916),
            (0.76, 2.09),
            (0.695, 2.09),
            (0.665, 1.883),
            (0.589, 1.693),
            (0.442, 1.515),
            (0.008, 1.42),
        ]
        verts = [
            (r * cos(j * tau / 64), r * sin(j * tau / 64), z)
            for r, z in profile
            for j in range(64)
        ]
        mesh(
            verts,
            [
                (
                    64 * i + j,
                    64 * i + (j + 1) % 64,
                    64 * (i + 1) + (j + 1) % 64,
                    64 * (i + 1) + j,
                )
                for i in range(len(profile) - 1)
                for j in range(64)
            ],
            "eeb24e",
            finish="Brass",
        )
        disk(0, 0, 2.091, 0.791, 0.098, "gold", finish="Brass")
        disk(0, 0, 2.147, 0.695, 0.02, "amber")
        for s in (-1, 1):
            rod(
                [
                    (s * 0.745, 0, 1.95),
                    (s * 0.983, 0, 1.971),
                    (s * 1.051, 0, 1.88),
                    (s * 1.019, 0, 1.664),
                    (s * 0.871, 0, 1.472),
                    (s * 0.491, 0, 1.363),
                ],
                0.063,
                "amber",
            )
            bead(s * 0.757, 0, 1.94, 0.104, 0.097, 0.101, "gold")
        forward(0, -0.701, 1.714, 0.313, 0.115, "gold")
        forward(0, -0.763, 1.714, 0.254, 0.049, "iron")
        mark(0, -0.793, 1.715, 0.33, "lemon")
        # A suspended faceted crystal catches the stage light above the cup.
        crown = [
            (0.324 * cos(j * tau / 7), 0.324 * sin(j * tau / 7), 2.562)
            for j in range(7)
        ]
        points = (
            crown + [(x * 0.7, y * 0.7, 2.733) for x, y, z in crown] + [(0, 0, 2.213)]
        )
        for i in range(7):
            n = (i + 1) % 7
            mesh(
                points,
                [(i, 14, n), (i, n, n + 7, i + 7)],
                ["b295ff", "f6e9ff", "9e86ed"][i % 3],
            )
        mesh(points, [tuple(range(7, 14))], "ice")
        annulus(0, 0, 2.235, 0.415, 0.025, "lemon", 54)
        for s in [-1, 1]:
            for k in range(3):
                x = s * (0.549 + 0.134 * k)
                z = 2.299 + 0.248 * (k % 2) + 0.098 * (s > 0)
                bead(
                    x,
                    0,
                    z,
                    0.045,
                    0.063,
                    0.074,
                    "lemon" if k == 1 else "lilac",
                    tilt=-13 * s,
                )


def duel():
    """Two competing labs on a brass mechanical match clock."""
    pedestal("fb795b")
    with locate(0, 0.13, 0.278, radians(12)):
        for x in [-1.12, 1.12]:
            box(x, 0, 0.15, 0.55, 0.66, 0.29, "ink", 0.08, b=0.04)
            box(x, 0, 0.069, 0.61, 0.69, 0.051, "gold", 0.055, b=0.02)
        box(0, 0, 1.105, 3.44, 0.92, 1.84, "ink", 0.19, b=0.115)
        box(0, -0.06, 1.1, 3.48, 0.42, 1.88, "gold", 0.125, b=0.064)
        box(0, -0.345, 1.094, 3.448, 0.391, 1.81, "244560", 0.138, b=0.083)
        box(0, -0.549, 1.11, 0.04, 0.015, 1.55, "gold", 0.005)
        for side in [-1, 1]:
            x = side * 0.845
            hue = "fa684b" if side == -1 else "3fd7bd"
            forward(x, -0.57, 1.106, 0.759, 0.123, "ink", 64)
            forward(x, -0.646, 1.106, 0.72, 0.119, "gold", 64)
            forward(x, -0.709, 1.106, 0.656, 0.037, hue, 64)
            forward(x, -0.731, 1.106, 0.602, 0.028, "fff0cf", 64)
            for j in range(24):
                a = j * tau / 24
                radius = 0.45 if j % 6 == 0 else 0.508
                pipe((x + radius*sin(a), -0.748, 1.106 + radius*cos(a)),
                     (x + 0.568*sin(a), -0.748, 1.106 + 0.568*cos(a)),
                     0.024 if j % 6 == 0 else 0.014, "ink", 8)
            for angle, length, c, width in [(side*1.15,0.305,"ink",0.04),(-side*0.35,0.49,"c74431",0.032)]:
                pipe((x,-0.761,1.106),(x+length*sin(angle),-0.761,1.106+length*cos(angle)),width,c,12)
            forward(x, -0.784, 1.106, 0.078, 0.08, "ink")
            forward(x, -0.832, 1.106, 0.042, 0.035, "gold")
            height = 2.316 if side < 0 else 2.18
            disk(x, 0, 2.047, 0.333, 0.093, "iron")
            disk(x, 0, 2.126, 0.18, 0.273, "gold", finish="Brass")
            disk(x, 0, height-0.032, 0.341, 0.084, "ink")
            disk(x, 0, height+0.031, 0.317, 0.129, hue)
            disk(x, 0, height+0.089, 0.249, 0.027, "ffa37c" if side<0 else "adf6d9")
            for j in range(3):
                z=0.78+j*0.245
                box(side*1.727,0.228,z,0.048,0.34,0.081,"iron",0.012)
            for j in range(2):
                box(side*(1.39-j*.247),-0.977,.028,.158,.11,.049,hue,.041,b=.014)
        for wall in [-1,1]:
            for j in range(5):
                forward(wall*(0.206+j*0.109), -0.532, 1.914, 0.024, 0.044, "lamp")
        # Four ivory counter tabs represent the last four monthly settlements.
        for i in range(4):
            box((i-1.5)*.319,-.953,.072,.267,.218,.108,"chalk",.032,b=.022)
            box((i-1.5)*.319,-.953,.132,.123,.048,.019,"f16a45" if i==3 else "teal",.012)
        disk(0,0,2.071,.175,.081,"iron")
        disk(0,0,2.122,.103,.106,"amber")


models = [recruitment, plant, mixture, expansion, victory, duel]
for index, build in enumerate(models):
    with group("Piece" + str(index)):
        build()
assemble()
for obj in bpy.context.scene.objects:
    if obj.name.endswith(("_Ceramic", "_Brass")):
        obj.data.polygons.foreach_set("use_smooth", [True] * len(obj.data.polygons))
    i = int(obj.name.split("_")[0][5:])
    obj.location.x = i * 5.4
for name, rough, metal in [("Ceramic", 0.37, 0.0), ("Brass", 0.31, 0.42)]:
    m = materials[name].node_tree.nodes.get("Principled BSDF")
    m.inputs["Roughness"].default_value = rough
    m.inputs["Metallic"].default_value = metal
scene = studio(out / "challenges", (0, 0, 1.21), (0.448, -1, 0.496), 5.91, 904, 688, 18)
for i in range(len(models)):
    if "--last" in sys.argv and i != len(models)-1:
        continue
    for obj in scene.objects:
        if obj.type == "MESH":
            obj.location = (0, 0, 0)
            obj.hide_render = obj.name.split("_")[0] != "Piece" + str(i)
    scene.render.filepath = str(out / ("challenges-" + str(i + 1) + ".png"))
    bpy.ops.render.render(write_still=True)
