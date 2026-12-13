"""Original miniature team portraits. Blender geometry only, no photographs or scans."""

import sys
from contextlib import nullcontext
from pathlib import Path
from math import pi, sin, cos, radians
from random import Random
import bpy
from mathutils import Vector, Euler

source = Path(__file__).resolve().parent
sys.path.insert(0, str(source.parent / "campus"))
sys.dont_write_bytecode = True
from geometry import group, locate, assemble, mesh, mark
from studio import studio

temp = source.parents[2] / ".cache" / "art"
temp.mkdir(exist_ok=True, parents=True)
live = "--interview" in sys.argv
tau = 2 * pi
dark = "291b24"
black = "231f29"
snow = "fff6e6"
# Skin, blush, lip.
skin_palette = [
    ("ffb389", "ee745b", "98463e"),
    ("cf7952", "c4593d", "652c28"),
    ("98533f", "9d493a", "492227"),
    ("ffcc9e", "f48f72", "9a503f"),
    ("ed9a6d", "dd7356", "813b36"),
    ("834336", "853832", "3f2021"),
]


def sign(x, exp):
    return (1 if x >= 0 else -1) * abs(x) ** exp


def loft(rings, color, exponent=0.85, n=40):
    # (z, radius x, radius y, y offset)
    vertices = []
    faces = []
    for j, (z, w, d, y) in enumerate(rings):
        for i in range(n):
            a = tau * i / n
            vertices.append(
                (w * sign(sin(a), exponent), y - d * sign(cos(a), exponent), z)
            )
            if j:
                q = (j - 1) * n + i
                m = (j - 1) * n + (i + 1) % n
                faces.append((q, m, m + n, q + n))
    faces.append(tuple(reversed(range(n))))
    faces.append(tuple(range(len(vertices) - n, len(vertices))))
    mesh(vertices, faces, color, finish="Ceramic")


def bead(x, y, z, w, d, h, color, tilt=0, turn=0, lean=0, k=1, n=22):
    # Smooth rotated super-ellipsoid.
    matrix = Euler((radians(lean), radians(tilt), radians(turn))).to_matrix()
    vertices = []
    faces = []
    if live:
        n = min(n, 12 if max(w, d, h) < 0.1 else 17)
    steps = (7 if max(w, d, h) < 0.1 else 10) if live else 14
    for j in range(steps + 1):
        a = pi * ((j + 0.002) / (steps + 0.004) - 0.5)
        for i in range(n):
            b = i * tau / n
            u = Vector(
                (
                    w * sign(cos(a) * cos(b), k),
                    d * sign(cos(a) * sin(b), k),
                    h * sign(sin(a), k),
                )
            )
            vertices.append(Vector((x, y, z)) + matrix @ u)
            if j > 0:
                p = i + (j - 1) * n
                q = (i + 1) % n + (j - 1) * n
                faces.append((p, q, q + n, p + n))
    mesh(vertices, faces, color, finish="Ceramic")


def stroke(points, width, color, closed=False, thin=False):
    pts = [Vector(p) for p in points]
    if closed:
        pts.append(pts[0])
    vertices = []
    faces = []
    n = 7 if live else 9
    for i, p in enumerate(pts):
        prev = pts[i - 1] if i > 0 else pts[-2] if closed else p
        nxt = pts[i + 1] if i + 1 < len(pts) else pts[1] if closed else p
        axis = (nxt - prev).normalized()
        right = axis.cross(
            Vector((0, -1, 0)) if abs(axis.y) < 0.95 else Vector((0, 0, 1))
        ).normalized()
        down = axis.cross(right)
        r = width * (0.21 + 0.79 * sin(pi * i / (len(pts) - 1)) ** 0.53 if thin else 1)
        for j in range(n):
            a = j * tau / n
            vertices.append(p + (right * cos(a) + down * sin(a)) * r)
            if i:
                m = j + (i - 1) * n
                k = (j + 1) % n + (i - 1) * n
                faces.append((m, k, k + n, m + n))
    mesh(vertices, faces, color, finish="Ceramic")


def face(skin, blush, lip, hair, eyewear, detail, i):
    head = [
        (0.674, 0.07, 0.16, -0.104),
        (0.681, 0.195, 0.24, -0.097),
        (0.714, 0.307, 0.322, -0.087),
        (0.783, 0.428, 0.39, -0.053),
        (0.867, 0.508, 0.452, -0.012),
        (0.986, 0.557, 0.491, 0),
        (1.154, 0.577, 0.506, 0),
        (1.32, 0.584, 0.509, 0),
        (1.471, 0.568, 0.496, 0.008),
        (1.616, 0.514, 0.455, 0.029),
        (1.762, 0.397, 0.396, 0.038),
        (1.84, 0.232, 0.25, 0.042),
        (1.879, 0.03, 0.04, 0.04),
    ]
    loft(head, skin, 0.81)
    iris = "201925" if i % 4 != 3 else "2d2529"
    brow = "593732" if hair in ["e0d3c2", "ce8953", "b7bfd0"] else hair
    for signum in [-1, 1]:
        s = signum
        bead(0.569 * s, -0.04, 1.081, 0.094, 0.078, 0.145, skin, tilt=s * 8)
        bead(0.582 * s, -0.105, 1.086, 0.044, 0.017, 0.078, blush, tilt=s * 9)
        with group("Eyes" + str(i), (0, 0, 1.15)) if live else nullcontext():
            bead(0.225 * s, -0.487, 1.15, 0.047, 0.022, 0.077, iris, turn=15 * s)
            bead(0.216 * s, -0.51, 1.18, 0.014, 0.006, 0.018, snow)
            if detail == "lashes":
                stroke(
                    [
                        (0.23 * s, -0.507, 1.21),
                        (0.269 * s, -0.5, 1.2),
                        (0.304 * s, -0.493, 1.225),
                    ],
                    0.012,
                    dark,
                    thin=True,
                )
        eyebrow = []
        for j in range(12):
            t = j / 11
            x = 0.117 + t * 0.219
            z = 1.308 + 0.034 * sin(t * 2.98) + (i % 4 - 1) * 0.015 * (0.5 - t)
            eyebrow.append((x * s, -0.511 + 0.554 * (x - 0.076) ** 2, z))
        stroke(eyebrow, 0.023 if i % 3 else 0.03, brow, thin=True)
        bead(0.333 * s, -0.431, 0.979, 0.071, 0.008, 0.026, blush, turn=23 * s)
        if detail == "freckles":
            for m in range(3):
                bead(
                    (0.265 + 0.042 * m) * s,
                    -0.464 + 0.016 * m,
                    1.038 - (m % 2) * 0.023,
                    0.009,
                    0.009,
                    0.009,
                    lip,
                )
        if detail in ["earring", "lashes", "hoops"]:
            bead(s * 0.603, -0.116, 0.989, 0.03, 0.028, 0.034, "lemon")
            if detail == "hoops":
                stroke(
                    [
                        (
                            s * 0.611 + 0.053 * cos(a * tau / 28),
                            -0.099,
                            0.942 + 0.069 * sin(a * tau / 28),
                        )
                        for a in range(28)
                    ],
                    0.011,
                    "amber",
                    closed=True,
                )
    bead(0, -0.505, 1.051, 0.051, 0.049, 0.059, skin)
    if detail in ["beard", "stubble"]:
        chin = hair if detail == "beard" else "654035"
        # Offset a shell from the jaw profile, with a shallow cupid's bow at the chin.
        points = []
        faces = []
        n = 72
        for j in range(12):
            for m in range(n):
                a = m * tau / n
                high = 0.798 + 0.313 * (1 - max(0, cos(a))) ** 1.21
                z = 0.674 + (high - 0.674) * j / 11
                k = next(k for k, r in enumerate(head) if r[0] >= z and k)
                lo, hi = head[k - 1 : k + 1]
                t = (z - lo[0]) / (hi[0] - lo[0])
                w, d, v = [(1 - t) * lo[q] + t * hi[q] for q in (1, 2, 3)]
                delta = 0.023 if detail == "stubble" else 0.043
                points.append(
                    (
                        (w + delta) * sign(sin(a), 0.81),
                        v - (d + delta) * sign(cos(a), 0.81),
                        z - delta * (1 - j / 11),
                    )
                )
                if j:
                    u = m + (j - 1) * n
                    b = (m + 1) % n + (j - 1) * n
                    faces.append((u, b, b + n, u + n))
        mesh(points, faces, chin, finish="Ceramic")
        if detail == "beard":
            for s in [-1, 1]:
                bead(0.079 * s, -0.489, 0.954, 0.095, 0.025, 0.029, chin, tilt=10 * s)
    mouth = []
    for j in range(17):
        t = (j - 8) / 8
        mouth.append(
            (
                t * (0.098 + 0.014 * (i % 3)),
                -0.473 + 0.007 * t * t,
                0.881 + 0.045 * t * t + 0.011 * t * (i % 2),
            )
        )
    stroke(mouth, 0.015, lip, thin=True)
    if eyewear:
        rim = (
            "6c3835"
            if eyewear == "red"
            else "d29e51"
            if eyewear == "gold"
            else "242534"
        )
        for s in [-1, 1]:
            pts = []
            for j in range(42):
                a = j * tau / 42
                rect = eyewear in ["square", "red"]
                x = 0.215 + (0.184 if rect else 0.157) * sign(
                    cos(a), 0.54 if rect else 1
                )
                z = 1.15 + (0.122 if rect else 0.153) * sign(
                    sin(a), 0.59 if rect else 1
                )
                pts.append((s * x, -0.551 + 0.22 * x * x, z))
            stroke(pts, 0.012 if eyewear == "gold" else 0.019, rim, closed=True)
            stroke(
                [
                    ((0.398 if rect else 0.37) * s, -0.52, 1.187),
                    (0.427 * s, -0.474, 1.192),
                    (0.597 * s, -0.108, 1.14),
                    (0.609 * s, 0.055, 1.126),
                ],
                0.014,
                rim,
            )
        stroke(
            [(-0.062, -0.552, 1.167), (0, -0.565, 1.182), (0.062, -0.552, 1.167)],
            0.014,
            rim,
        )
    if detail == "headset":
        for s in (-1, 1):
            bead(0.624 * s, -0.059, 1.123, 0.104, 0.151, 0.184, "ink")
            bead(0.688 * s, -0.063, 1.12, 0.067, 0.13, 0.152, "slate")
            bead(0.741 * s, -0.064, 1.125, 0.022, 0.089, 0.108, "aqua")
        stroke(
            [
                (0.684 * cos(a * pi / 32), 0, 1.16 + 0.832 * sin(a * pi / 32))
                for a in range(33)
            ],
            0.04,
            "ink",
        )
        stroke(
            [
                (0.674, -0.13, 1.07),
                (0.616, -0.3, 0.934),
                (0.479, -0.435, 0.868),
                (0.306, -0.53, 0.859),
            ],
            0.017,
            "dark",
        )
        bead(0.29, -0.54, 0.858, 0.059, 0.031, 0.032, "iron")


def haircut(style, color, i):
    rng = Random(91 + i)
    # A continuous hairline following the temples and the nape.
    vertices = []
    faces = []
    n = 54
    for j in range(17):
        for m in range(n):
            a = tau * m / n
            top = 1.595 if style in ("fade", "curls", "crew") else 1.51
            edge = 0.77 + (top - 0.77) * ((cos(a) + 1) / 2) ** 1.27 + 0.039 * sin(2 * a)
            z = edge + (1.936 - edge) * sin(pi * j / 32)
            size = max(0.0000001, 1 - ((z - 1.308) / 0.628) ** 2) ** 0.381
            if z < 1.286:
                size = 0.965
            vertices.append(
                (
                    0.625 * size * sign(sin(a), 0.77),
                    0.024 - 0.563 * size * sign(cos(a), 0.77),
                    z,
                )
            )
            if j:
                p = (j - 1) * n + m
                q = (j - 1) * n + (m + 1) % n
                faces.append((p, q, q + n, p + n))
    mesh(vertices, faces, color, finish="Ceramic")
    for s in [-1, 1]:
        bead(0.545 * s, -0.165, 1.402, 0.062, 0.143, 0.246, color, tilt=s * 7)
    if style in ("bob", "wave", "pony", "bun", "braid", "long"):
        bead(0, 0.25, 1.115, 0.654, 0.425, 0.636, color, k=0.675)
    if style in ("wave", "bob", "long", "braid"):
        for s in (-1, 1):
            bead(
                0.556 * s,
                -0.032,
                1.156,
                0.137,
                0.267,
                0.57 if style == "bob" else 0.706,
                color,
                tilt=-6 * s,
                k=0.71,
            )
            if style == "long":
                bead(0.556 * s, -0.112, 0.717, 0.115, 0.194, 0.421, color, tilt=16 * s)
    if style == "braid":
        for j in range(5):
            bead(
                -0.573 + (j % 2) * 0.049,
                -0.147 - j * 0.064,
                0.877 - j * 0.12,
                0.115 - j * 0.009,
                0.095,
                0.113,
                color,
                tilt=(-1) ** j * 32,
            )
        bead(-0.537, -0.429, 0.33, 0.071, 0.091, 0.036, "aqua")
    if style in ("curls", "fro", "twists"):
        for step in range(4):
            for j in range(12):
                a = (j + step * 0.43) * tau / 12
                x = (0.521 - step * 0.117) * sin(a)
                y = -(0.441 - step * 0.096) * cos(a) + 0.031
                z = 1.52 + step * 0.116 + 0.092 * cos(a) + rng.uniform(-0.068, 0.049)
                r = rng.uniform(0.139, 0.21)
                if style == "fro":
                    x *= 1.16
                    z += 0.038
                    r *= 1.22
                if style == "twists":
                    r *= 0.65
                bead(
                    x,
                    y,
                    z,
                    r,
                    r,
                    r * (1.69 if style == "twists" else 1),
                    color,
                    tilt=sin(a) * 26,
                )
    elif style in ("part", "wave", "long", "pony", "braid", "bun"):
        bead(-0.214, -0.279, 1.708, 0.456, 0.274, 0.242, color, tilt=-21)
        bead(0.397, -0.241, 1.608, 0.213, 0.226, 0.285, color, tilt=-34)
        bead(-0.321, -0.411, 1.598, 0.343, 0.14, 0.147, color, tilt=-27)
        if style == "wave":
            for s in [-1, 1]:
                for j in range(5):
                    bead(
                        s * (0.582 - 0.048 * cos(j * 2)),
                        -0.211,
                        1.451 - j * 0.181,
                        0.115,
                        0.173,
                        0.204,
                        color,
                        tilt=s * 14 * sin(j * 2),
                    )
        if style in ("pony", "bun"):
            for s in [1, -1] if style == "bun" else [-1]:
                bead(0.428 * s, 0.272, 1.739, 0.288, 0.27, 0.289, color)
                bead(0.489 * s, 0.215, 1.572, 0.16, 0.17, 0.077, "orange", tilt=-24 * s)
            if style == "pony":
                bead(-0.61, 0.324, 1.27, 0.217, 0.243, 0.573, color, tilt=-19)
    elif style in ("quiff", "fade", "sweep", "pixie"):
        for j in range(5):
            bead(
                -0.375 + 0.155 * j,
                -0.302 - j * 0.022,
                1.759 + 0.049 * sin(j * 1.2),
                0.242,
                0.183,
                0.139 + 0.013 * j,
                color,
                tilt=18 - 7 * j,
                lean=20,
            )
        if style in ("pixie", "sweep"):
            bead(0.182, -0.449, 1.567, 0.425, 0.115, 0.125, color, tilt=20)
            bead(-0.42, -0.28, 1.563, 0.17, 0.171, 0.248, color, tilt=24)
        if style == "quiff":
            bead(-0.041, -0.193, 1.873, 0.481, 0.333, 0.177, color, tilt=-10)
    elif style in ("bob", "fringe"):
        for j in range(7):
            bead(
                -0.424 + j * 0.141,
                -0.485 + 0.076 * ((j - 3) / 3) ** 2,
                1.596 + 0.038 * cos(j * 1.1),
                0.123,
                0.107,
                0.155,
                color,
                tilt=7,
                k=0.67,
            )
    elif style == "beanie":
        bead(0, 0.044, 1.775, 0.628, 0.587, 0.406, "rust", tilt=-8)
        bead(0, 0.037, 1.574, 0.671, 0.61, 0.139, "orange", tilt=-6, k=0.56)
        bead(0.316, -0.574, 1.584, 0.071, 0.014, 0.068, snow, tilt=-7, k=0.38)
    elif style == "cap":
        bead(0, 0.059, 1.694, 0.631, 0.57, 0.342, "blue")
        bead(0, -0.448, 1.577, 0.592, 0.307, 0.039, "teal", lean=7)
        mark(0, -0.537, 1.742, 0.188, "ice")


def outfit(style, color, skin, rim):
    loft(
        [
            (-0.55, 0.977, 0.383, 0.011),
            (-0.019, 0.965, 0.394, 0.006),
            (0.167, 0.912, 0.388, 0.013),
            (0.284, 0.832, 0.357, 0.01),
            (0.38, 0.697, 0.326, 0.012),
            (0.465, 0.481, 0.271, 0.021),
            (0.514, 0.244, 0.186, 0.021),
        ],
        color,
        0.872,
    )
    bead(0, 0.014, 0.687, 0.232, 0.231, 0.338, skin, k=0.6)
    if style in ("hood", "puffer"):
        bead(0, 0.165, 0.449, 0.656, 0.446, 0.239, color, k=0.76)
        for s in (-1, 1):
            bead(s * 0.308, -0.153, 0.437, 0.332, 0.179, 0.132, color, tilt=-s * 23)
            if style == "hood":
                stroke(
                    [
                        (s * 0.192, -0.322, 0.378),
                        (s * 0.179, -0.377, 0.227),
                        (s * 0.198, -0.409, 0.092),
                    ],
                    0.019,
                    snow,
                )
                bead(0.198 * s, -0.41, 0.078, 0.018, 0.016, 0.048, "dark")
            else:
                for j in range(2):
                    bead(
                        0.518 * s,
                        -0.022,
                        0.189 - j * 0.248,
                        0.399,
                        0.321,
                        0.138,
                        color,
                        tilt=s * 7,
                        k=0.708,
                    )
    if style in ("highneck", "puffer"):
        bead(0, 0, 0.49, 0.303, 0.307, 0.182, color, k=0.551)
        bead(0, 0, 0.565, 0.313, 0.32, 0.036, rim, k=0.631)
    if style in ("lab", "suit"):
        bead(0, -0.198, 0.189, 0.289, 0.208, 0.341, rim, k=0.79)
        for s in (-1, 1):
            bead(
                0.239 * s,
                -0.316,
                0.193,
                0.107,
                0.073,
                0.418,
                color,
                tilt=s * 23,
                k=0.467,
            )
            bead(
                0.362 * s,
                -0.265,
                0.403,
                0.141,
                0.085,
                0.181,
                color,
                tilt=s * 44,
                k=0.467,
            )

    if style == "crew":
        bead(0, -0.053, 0.446, 0.324, 0.259, 0.104, rim, k=0.705)
        bead(0, -0.053, 0.515, 0.253, 0.22, 0.086, skin, k=0.695)
    if style == "puffer":
        stroke(
            [(0, -0.38, 0.463), (0, -0.406, 0.166), (0, -0.403, -0.261)], 0.026, "alloy"
        )
        bead(0.008, -0.425, 0.282, 0.033, 0.01, 0.076, rim, k=0.38)
    if live:
        # Seated forearms rest behind the notebook and keyboard. The hands
        # stay with the torso as the head turns to follow the speaker.
        for s in (-1, 1):
            bead(
                0.798 * s,
                -0.083,
                0.116,
                0.207,
                0.286,
                0.229,
                color,
                k=0.84,
                tilt=21 * s,
            )
            bead(
                0.798 * s,
                -0.426,
                0.143,
                0.203,
                0.432,
                0.164,
                color,
                k=0.85,
                turn=-9 * s,
            )
            bead(
                0.689 * s,
                -0.747,
                0.154,
                0.163,
                0.149,
                0.14,
                color,
                k=0.754,
                turn=25 * s,
            )
            bead(
                0.635 * s,
                -0.843,
                0.144,
                0.156,
                0.054,
                0.127,
                rim if style == "crew" else color,
                k=0.77,
                turn=-28 * s,
            )
            if s < 0:
                bead(
                    -0.512, -0.971, 0.126, 0.185, 0.176, 0.107, skin, k=0.926, turn=-26
                )
                bead(-0.401, -0.974, 0.194, 0.066, 0.11, 0.052, skin, turn=-23)
                for finger in range(4):
                    bead(
                        -0.565 + finger * 0.065,
                        -1.087 - 0.018 * sin(finger),
                        0.097,
                        0.044,
                        0.112,
                        0.067,
                        skin,
                        turn=29,
                    )
            else:
                bead(0.566, -0.92, 0.22, 0.119, 0.141, 0.083, skin, k=0.93, turn=24)
                for finger in range(4):
                    bead(
                        0.432 + finger * 0.063,
                        -1.054,
                        0.208,
                        0.039,
                        0.118,
                        0.055,
                        skin,
                        turn=-19,
                    )
    with locate(0.491, -0.35, 0.212, 0.368):
        mark(0, 0, 0, 0.165, "ice" if color != "chalk" else "teal")


# These are fictional role portraits keyed to the numeric art fields in the content table.
roster = [
    (3, "bob", "202539", "round", "earring", "lab", "chalk", "336199"),
    (2, "quiff", "27202b", "", "headset", "hood", "1e9da4", "orange"),
    (0, "bun", "4b2d3b", "gold", "lashes", "suit", "284165", "fff2bd"),
    (4, "fade", "2a2130", "square", "beard", "highneck", "424e68", "amber"),
    (5, "fro", "271e2c", "gold", "hoops", "lab", "chalk", "de6b42"),
    (3, "sweep", "76412d", "", "freckles", "puffer", "ed6947", "gold"),
    (0, "part", "b7bfd0", "round", "stubble", "suit", "2d3b58", "8ebffc"),
    (1, "wave", "432732", "", "lashes", "crew", "228282", "light"),
    (3, "pixie", "542e60", "red", "earring", "hood", "6651a4", "lilac"),
    (0, "beanie", "56313a", "round", "freckles", "highneck", "284362", "iron"),
    (4, "pony", "201d32", "", "earring", "suit", "993f55", "chalk"),
    (5, "twists", "251f26", "square", "stubble", "hood", "355a95", "alloy"),
    (3, "braid", "913c28", "gold", "freckles", "lab", "chalk", "teal"),
    (1, "cap", "251b29", "", "beard", "puffer", "387f91", "aqua"),
    (2, "curls", "513033", "", "hoops", "highneck", "c67234", "ffda92"),
    (3, "fringe", "262338", "", "headset", "hood", "227968", "orange"),
    (0, "long", "ce8953", "red", "lashes", "suit", "423557", "f59ca5"),
    (4, "crew", "312d37", "round", "beard", "lab", "chalk", "3e4e68"),
]


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for i, (tone, style, hair, frames, detail, apparel, shade, rim) in enumerate(
        roster
    ):
        skin, blush, lip = skin_palette[tone]
        with group(("Body" if live else "Person") + str(i)):
            with locate(
                0, 0, 0, 0 if live else radians([18, -21, 19, -11, 12, -16][i % 6])
            ):
                outfit(apparel, shade, skin, rim)
                with (
                    group("Head" + str(i), (0, 0, 0.707))
                    if live
                    else locate(0, 0, 0, radians(7 if i % 5 == 2 else -4))
                ):
                    face(skin, blush, lip, hair, frames, detail, i)
                    haircut(style, hair, i)
    assemble()
    for obj in bpy.context.scene.objects:
        if obj.name.endswith("_Ceramic"):
            obj.data.polygons.foreach_set("use_smooth", [True] * len(obj.data.polygons))
        if live:
            continue
        row = int(obj.name.split("_")[0][6:])
        obj.location.x = (row % 6) * 2.8
        obj.location.y = (row // 6) * 3
    if live:
        # Body, head and eyes use separate origins at the neck and blink line. Each
        # candidate is loaded independently. The original studio plates stay intact.
        from re import search

        for i in range(len(roster)):
            for obj in bpy.context.scene.objects:
                obj.select_set(int(search(r"\d+", obj.name).group()) == i)
            bpy.ops.export_scene.gltf(
                filepath=str(temp / ("expert-" + str(i + 1) + "-source.glb")),
                use_selection=True,
                export_format="GLB",
                export_vertex_color="ACTIVE",
                export_normals=True,
                export_yup=True,
                export_animations=False,
                export_tangents=False,
                export_extras=False,
                export_texcoords=False,
            )
    else:
        scene = studio(
            temp / "portraits", (0, 0, 1.082), (0, -1, 0.141), 2.306, 444, 444, 12
        )
        for i in range(len(roster)):
            for obj in scene.objects:
                if obj.type == "MESH":
                    obj.location = (0, 0, 0)
                    obj.hide_render = obj.name.split("_")[0] != ("Person" + str(i))
            scene.render.filepath = str(temp / ("portraits-" + str(i + 1) + ".png"))
            bpy.ops.render.render(write_still=True)
