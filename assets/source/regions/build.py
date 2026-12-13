"""Three independent regional data centre dioramas for the leasing desk."""

import sys
from math import cos, sin, pi
from pathlib import Path
from random import Random
import bpy

source = Path(__file__).resolve().parent
sys.path.insert(0, str(source.parent / "campus"))
sys.dont_write_bytecode = True
from geometry import (
    assemble,
    box,
    group,
    locate,
    mark,
    pipe,
    cylinder,
    blob,
    annulus,
    mesh,
)
from studio import studio

out = source.parents[2] / ".cache" / "art"
out.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
turn = pi * 2


def base(terrain, signal):
    for height, w, d, h, c in [
        (-0.36, 7.05, 4.53, 0.41, "ink"),
        (-0.29, 7.29, 4.78, 0.18, "alloy"),
        (-0.19, 7.3, 4.79, 0.072, signal),
        (-0.115, 7.32, 4.81, 0.125, "steel"),
        (-0.037, 7.37, 4.87, 0.133, terrain),
    ]:
        box(0, 0, height, w, d, h, c, 0.46, b=0.03)
    for i in range(5):
        box(2.31 + i * 0.118, -2.412, -0.126, 0.066, 0.037, 0.102, signal, 0.012)
    box(-2.13, -2.445, -0.075, 1.339, 0.073, 0.159, "iron", 0.04)
    for i in range(6):
        box(
            -2.65 + 0.185 * i,
            -2.484,
            -0.054,
            0.121,
            0.018,
            0.068,
            "ice" if not i % 2 else "mint",
        )


def fan(x, y, z, r):
    cylinder(x, y, z, r, 0.083, "iron", 28, bevel=0.022)
    cylinder(x, y, z + 0.052, r * 0.875, 0.05, "ink", 28)
    annulus(x, y, z + 0.083, r * 0.941, r * 0.068, "steel")
    for j in range(7):
        with locate(x, y, z + 0.089, j * turn / 7):
            box(r * 0.455, 0, 0, r * 0.69, r * 0.212, 0.035, "alloy", r * 0.087)
    cylinder(x, y, z + 0.11, r * 0.22, 0.047, "shell", 14)


def pod(x, y, z, w, d, h, accent, badge=False):
    box(x, y, z + h * 0.5, w, d, h, "dark", 0.073, b=0.037)
    box(x, y, z + 0.033, w + 0.146, d + 0.136, 0.094, "walk", 0.076, b=0.024)
    box(x, y, z + h - 0.147, w + 0.04, d + 0.04, 0.071, accent, 0.069)
    box(x, y, z + h - 0.014, w + 0.138, d + 0.113, 0.135, "chalk", 0.098, b=0.03)
    box(x, y, z + h + 0.079, w - 0.092, d - 0.093, 0.104, "trim", 0.073)
    for i in range(int(w / 0.132)):
        xc = x - w * 0.5 + 0.113 + i * 0.132
        if xc > x + w * 0.5 - 0.081:
            break
        box(
            xc,
            y - d * 0.5 - 0.037,
            z + h * 0.495,
            0.06,
            0.121,
            h * 0.717,
            "shell",
            0.023,
            b=0.011,
        )
    for j in range(int(d / 0.478)):
        yc = y - d * 0.5 + 0.31 + j * 0.478
        box(x + w * 0.5 + 0.01, yc, z + h * 0.521, 0.043, 0.37, h * 0.521, "pane")
        box(x + w * 0.5 + 0.04, yc, z + h * 0.61, 0.031, 0.33, 0.071, accent)
    if badge:
        box(x, y - d * 0.5 - 0.12, z + h * 0.563, 0.94, 0.082, 0.607, "ink", 0.05)
        mark(x, y - d * 0.5 - 0.166, z + h * 0.56, 0.54, accent)


def circuit(x, y, w, d, hue):
    box(x, y, 0.049, w, d, 0.081, "slate", 0.125)
    for i in range(int(w / 0.48)):
        box(x - w / 2 + 0.23 + 0.469 * i, y, 0.101, 0.31, 0.045, 0.034, hue, 0.02)
    for i in range(2):
        box(x, y + (-0.5 + i) * (d - 0.163), 0.102, w - 0.122, 0.034, 0.044, "chalk")


def cooling(x, y, z, accent):
    for j in range(3):
        u = x + j * 0.47
        cylinder(u, y, z + 0.399, 0.196, 0.79, "shell", 24, bevel=0.043)
        cylinder(u, y, z + 0.55, 0.203, 0.126, accent)
        cylinder(u, y, z + 0.825, 0.126, 0.097, "steel")
        pipe((u, y, z + 0.829), (u, y + 0.68, z + 0.829), 0.05, "alloy")
    pipe((x, y - 0.18, z + 0.315), (x + 0.95, y - 0.18, z + 0.315), 0.041, "steel")


def van(x, y, z, c):
    box(x, y, z + 0.18, 0.53, 0.271, 0.255, c, 0.048, b=0.03)
    box(x + 0.25, y, z + 0.136, 0.22, 0.278, 0.203, "chalk", 0.046, b=0.026)
    box(x + 0.294, y - 0.009, z + 0.209, 0.149, 0.268, 0.082, "pane", 0.024)
    for u in (-0.188, 0.22):
        pipe(
            (x + u, y - 0.153, z + 0.064),
            (x + u, y + 0.153, z + 0.064),
            0.076,
            "ink",
            12,
        )


def spruce(x, y, h):
    cylinder(x, y, 0.33 * h, 0.068, 0.65 * h, "walnut", 8)
    for i in range(3):
        z = h * (0.32 + i * 0.232)
        cylinder(
            x,
            y,
            z,
            (0.244 - 0.046 * i) * h,
            0.436 * h,
            ["fir", "pine", "teal"][i],
            9,
            taper=0.055,
        )
        cylinder(
            x,
            y,
            z + 0.076 * h,
            (0.184 - 0.031 * i) * h,
            0.321 * h,
            "chalk",
            9,
            taper=0.041,
        )


def volcano(x, y, z, w, d, h, seed):
    rng = Random(seed)
    nodes = []
    n = 10
    for k, (height, r) in enumerate(
        [(0, 1), (0.43, 0.581), (0.65, 0.439), (0.867, 0.22), (0.981, 0.095)]
    ):
        for i in range(n):
            a = turn * i / n
            dx, dy = w * cos(a), d * sin(a)
            v = 0.86 + rng.random() * 0.3
            nodes.append(
                (
                    x + dx * r * v + height * 0.123 * w,
                    y + dy * r * v,
                    z + h * height * rng.uniform(0.88, 1.083),
                )
            )
        if k:
            for i in range(n):
                p = (k - 1) * n + i
                q = (k - 1) * n + (i + 1) % n
                color = (
                    rng.choice(["rock", "steel", "slate"])
                    if k < 3
                    else rng.choice(["shell", "chalk", "ice"])
                )
                mesh(
                    [nodes[j] for j in (p, q, q + n, p + n)],
                    [(0, 1, 2), (0, 2, 3)],
                    color,
                )
    mesh(nodes[-n:], [tuple(range(n))], "chalk")


def rotor(x, y, h, phase):
    cylinder(x, y, h / 2 + 0.04, 0.105, h, "chalk", 12, taper=0.47)
    cylinder(x, y, 0.12, 0.155, 0.23, "slate", 14)
    pipe((x, y + 0.169, h), (x, y - 0.215, h), 0.126, "warm", 12)
    for i in range(3):
        t = phase + i * turn / 3
        for a, b, w, col in [
            (0.077, 0.837, 0.098, "chalk"),
            (0.837, 0.962, 0.044, "flag"),
        ]:
            pipe(
                (x + cos(t) * a, y - 0.175, h + sin(t) * a),
                (x + cos(t) * b, y - 0.175, h + sin(t) * b),
                w,
                col,
                7,
                0.44,
            )


def nordic():
    base("shell", "cyan")
    volcano(-2.58, 1.19, 0, 0.92, 0.938, 1.56, 24)
    volcano(-1.44, 1.51, 0, 1.03, 0.722, 2.28, 63)
    volcano(0.15, 1.586, 0, 1.039, 0.661, 1.479, 77)
    for x, y in [
        (-2.9, 0.2),
        (-3, -0.276),
        (-2.5, 0.72),
        (3.14, -0.71),
        (2.834, -0.99),
        (-3.07, -1.83),
        (-2.54, -2.08),
        (3.3, -1.81),
    ]:
        spruce(x, y, 0.643 + abs(sin(x * y)) * 0.694)
    circuit(0, -1.504, 6.97, 0.644, "lamp")
    van(-1.84, -1.7, 0.1, "flag")
    pod(-0.72, -0.239, 0.039, 3.51, 1.643, 1.257, "cyan", True)
    for j in range(4):
        fan(-1.943 + j * 0.814, -0.619, 1.451, 0.3)
    for i in range(18):
        box(
            -2.309 + i * 0.187, 0.059, 1.539, 0.14, 0.613, 0.14, "chalk", 0.021, b=0.026
        )
    cooling(1.425, -0.86, 0.05, "aqua")
    rotor(1.225, 1.465, 2.93, 0.209)
    rotor(2.715, 0.852, 2.269, 0.651)
    for x in [-0.9, -0.66, 0, 1.183]:
        blob(x, -2.068, 0.119, 0.173, 0.204, 0.147, "rock")
        blob(x, -2.068, 0.215, 0.173, 0.204, 0.087, "chalk")
    for i in range(2):
        x = 1.23 + i * 0.317
        pipe((x, 0.18, 0.39), (x, -0.66, 0.387), 0.073, "steel")
        pipe((x, 0.151, 0.39), (0.983, 0.151, 0.39), 0.071, "aqua")
    for i in range(7):
        box(-1.66 + i * 0.48, -2.224, 0.063, 0.351, 0.13, 0.08, "aqua", 0.054)


def palm(x, y, h):
    pipe((x, y, 0.043), (x + 0.117, y, h), 0.057, "bark", 9, 0.75)
    for i in range(9):
        a = i * turn / 9
        size = 0.461 + i % 3 * 0.064
        with locate(x + 0.117, y, h, a):
            z = 0.238 if i % 2 else 0.125
            mesh(
                [
                    (0, 0, 0),
                    (size * 0.6, 0.122, z - 0.044),
                    (size, 0, z - 0.159),
                    (size * 0.6, -0.122, z - 0.044),
                    (size * 0.48, 0, z),
                ],
                [(0, 4, 1), (1, 4, 2), (4, 3, 2), (0, 3, 4)],
                ["fern", "pine", "lawn"][i % 3],
            )


def exchange():
    base("pool", "lamp")
    for i in range(5):
        box(
            -2.518 + i * 0.694,
            -2.052 + (i % 3) * 0.175,
            0.04,
            0.319,
            0.056,
            0.018,
            "foam",
            0.026,
        )
    box(-0.128, 0.331, 0.158, 6.794, 3.816, 0.308, "slate", 0.26, b=0.053)
    box(-0.128, 0.331, 0.339, 6.793, 3.814, 0.101, "walk", 0.26, b=0.032)
    for x in (-2.925, -1.33, 0.07, 1.443, 2.773):
        cylinder(x, -1.561, 0.227, 0.081, 0.318, "dark", 9)
        cylinder(x, -1.561, 0.398, 0.09, 0.081, "lemon", 9)
    for i, (x, y, w, d, h) in enumerate(
        [
            (-2.18, 0.94, 1.374, 1.774, 2.14),
            (-0.627, 0.943, 1.339, 1.671, 2.971),
            (0.915, 1.255, 1.306, 1.38, 1.952),
        ]
    ):
        for j in range(3):
            z = 0.388 + h / 3 * j
            box(x, y, z + h / 6, w, d, h / 3, "pane", 0.23, b=0.05)
            for offset in [-0.215, -0.079, 0.076, 0.21]:
                box(
                    x,
                    y,
                    z + h / 6 + offset,
                    w + 0.038,
                    d + 0.029,
                    0.077,
                    "cloud" if (j + i) % 2 else "teal",
                    0.21,
                )
            box(
                x,
                y,
                z + h / 3 - 0.036,
                w + 0.142,
                d + 0.126,
                0.132,
                "shell",
                0.241,
                b=0.033,
            )
        box(x - 0.128, y, h + 0.492, w - 0.394, d - 0.391, 0.176, "sage", 0.175)
        for k in range(3):
            blob(
                x - 0.412 + k * 0.217,
                y + 0.27,
                h + 0.607,
                0.166,
                0.193,
                0.178,
                ["fern", "shrub", "lawn"][k],
            )
    pipe((-0.157, 1.064, 3.25), (-0.157, 1.064, 4.102), 0.033, "steel")
    cylinder(-0.157, 1.064, 4.071, 0.069, 0.107, "sun", 8)
    pod(-0.714, -0.717, 0.41, 2.996, 1.061, 1.096, "lemon", True)
    for i in range(4):
        fan(-1.792 + 0.711 * i, -0.751, 1.66, 0.275)
    for x, y, h in [
        (-2.873, -0.701, 1.155),
        (1.036, -0.764, 1.39),
        (2.818, 1.608, 0.945),
        (2.852, -0.958, 1.07),
    ]:
        palm(x, y, 0.44 + h)
    for j in range(3):
        x = 2.036
        y = -0.541 + j * 0.795
        cylinder(x, y, 1.103, 0.356, 1.377, "chalk", 28, bevel=0.072)
        cylinder(x, y, 1.402, 0.358, 0.203, "teal")
        cylinder(x, y, 1.692, 0.382, 0.073, "lemon")
        fan(x, y, 1.825, 0.324)
        pipe((x + 0.349, y, 0.763), (2.655, y, 0.763), 0.076, "aqua", 10)
    pipe((2.655, -0.73, 0.759), (2.655, 1.055, 0.759), 0.072, "aqua", 10)
    for i in range(5):
        box(2.54 + i * 0.159, -1.961, 0.065, 0.075, 0.03, 0.02, "foam", 0.01)
    box(1.911, -1.932, 0.145, 0.831, 0.411, 0.197, "rust", 0.158, b=0.022)
    box(1.928, -1.932, 0.247, 0.73, 0.382, 0.102, "shell", 0.122)
    box(1.833, -1.932, 0.324, 0.401, 0.32, 0.101, "bay", 0.06)
    box(1.833, -1.932, 0.397, 0.431, 0.331, 0.047, "chalk", 0.06)


def blossom(x, y, h, c):
    pipe((x, y, 0.045), (x, y, h), 0.092, "walnut", 7, 0.6)
    blob(x, y, h, 0.417, 0.391, 0.397, c, 9)
    blob(x - 0.19, y - 0.158, h - 0.123, 0.274, 0.25, 0.205, c)
    blob(x + 0.263, y + 0.067, h - 0.155, 0.296, 0.219, 0.219, c)


def metropolis():
    base("sage", "violet")
    circuit(0.084, -1.661, 6.978, 0.795, "gold")
    van(2, -1.823, 0.11, "violet")
    van(-0.676, -1.461, 0.11, "amber")
    for x, y, h, c in [
        (-2.915, 1.619, 1.64, "peach"),
        (-2.104, 1.667, 2.258, "oak"),
        (-1.305, 1.542, 1.92, "cedar"),
        (0.089, 1.631, 2.383, "flag"),
        (0.986, 1.539, 1.796, "oak"),
        (1.856, 1.552, 1.266, "peach"),
        (2.618, 1.317, 1.686, "rust"),
    ]:
        box(x, y, h / 2, 0.672, 0.67, h, c, 0.051, b=0.017)
        box(x, y, h, 0.709, 0.69, 0.088, "warm", 0.022)
        for i in range(3):
            for j in range(int(h / 0.33)):
                box(
                    x - 0.182 + i * 0.182,
                    y - 0.331,
                    0.235 + j * 0.33,
                    0.103,
                    0.04,
                    0.188,
                    "bay",
                )
                box(
                    x + 0.337,
                    y - 0.182 + i * 0.182,
                    0.235 + j * 0.33,
                    0.051,
                    0.106,
                    0.204,
                    "pane",
                )
    for x, y, c in [
        (-2.88, -0.167, "lilac"),
        (-2.798, -0.906, "violet"),
        (3.133, 0.561, "fern"),
        (2.994, -0.719, "lilac"),
        (-2.503, 0.816, "shrub"),
        (1.53, -0.806, "lawn"),
    ]:
        blossom(x, y, 0.774 + (y + 1) * 0.189, c)
    pod(-0.572, -0.126, 0.047, 3.386, 1.859, 1.315, "lilac", True)
    pod(-0.556, 0.359, 1.458, 3.154, 1.114, 0.772, "sun")
    for j in range(3):
        fan(-1.546 + 0.99 * j, 0.327, 2.384, 0.371)
    for j in range(9):
        box(-1.919 + 0.339 * j, -0.601, 1.565, 0.267, 0.581, 0.1, "solar", 0.031)
        for k in [-0.141, 0.135]:
            box(-1.919 + 0.339 * j, -0.601 + k, 1.617, 0.256, 0.015, 0.008, "lamp")
    x, y = 2.012, 0.066
    for angle in range(4):
        with locate(x, y, 0, angle * turn / 4):
            pipe((-0.44, -0.432, 0.04), (-0.096, -0.097, 3.485), 0.046, "warm")
            for j in range(5):
                r = 0.424 - 0.065 * j
                k = r - 0.06
                z = 0.21 + j * 0.632
                pipe((-r, -r, z), (k, -k, z + 0.583), 0.029, "rust")
                pipe((-r, -r, z), (r, -r, z), 0.029, "chalk")
    for i in range(3):
        cylinder(x, y, 2.749 + i * 0.285, 0.335 - i * 0.069, 0.092, "dark", 24)
        annulus(x, y, 2.803 + i * 0.285, 0.337 - i * 0.069, 0.059, "lemon")
    pipe((x, y, 2.952), (x, y, 4.177), 0.037, "steel")
    cylinder(x, y, 4.156, 0.069, 0.113, "flag", 10)
    for i in range(3):
        x = -2.13 + i * 0.565
        cylinder(x, -2.182, 0.29, 0.043, 0.518, "steel", 8)
        cylinder(x, -2.182, 0.56, 0.065, 0.082, "lamp", 8)


regions = [nordic, exchange, metropolis]
for i, fn in enumerate(regions):
    with group("Region" + str(i)):
        fn()
assemble()
for obj in bpy.context.scene.objects:
    obj.location.x = int(obj.name.split("_")[0][6:]) * 8.6
scene = studio(out / "regions", (0, 0, 1.119), (0.584, -1, 0.651), 9.358, 888, 618, 14)
for i in range(len(regions)):
    for obj in scene.objects:
        if obj.type == "MESH":
            obj.location = (0, 0, 0)
            obj.hide_render = obj.name.split("_")[0] != "Region" + str(i)
    scene.render.filepath = str(out / ("regions-" + str(i + 1) + ".png"))
    bpy.ops.render.render(write_still=True)
