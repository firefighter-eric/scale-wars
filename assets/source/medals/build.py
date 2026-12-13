"""Sixteen enamel awards for a single lab's history. Made of beveled metal and inlaid glass."""

import sys
from math import cos, sin, pi
from pathlib import Path
import bpy

source = Path(__file__).resolve().parent
sys.path.insert(0, str(source.parent / "campus"))
sys.dont_write_bytecode = True
from geometry import mesh, group, assemble, box, extrude, materials, locate
from studio import studio

out = source.parents[2] / ".cache" / "art"
out.mkdir(exist_ok=True, parents=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
tau = pi * 2
cream = "fff8d7"
gold = "ffc758"
palettes = [
    ("123841", "138d83", "6ffacb"),
    ("382445", "b7597b", "ffb598"),
    ("192956", "5444b0", "bcadff"),
    ("522c16", "d77f1f", "ffe075"),
]


def path(x, y, r, n=48, a=0):
    return [
        (x + cos(j * tau / n + a) * r, y + sin(j * tau / n + a) * r) for j in range(n)
    ]


def plate(points, z0, z1, c, bevel=0.02, metal=False):
    extrude(points, z0, z1, c, bevel, finish="Metal" if metal else "Inlay")


def band(x, y, r, width, h, z, c, n=48, a=0):
    v = []
    for rr, zz in [
        (r - width, z),
        (r, z),
        (r, z + h * 0.68),
        (r - 0.024, z + h),
        (r - width + 0.012, z + h),
        (r - width, z + h * 0.7),
    ]:
        v.extend([(u, w, zz) for u, w in path(x, y, rr, n, a)])
    f = []
    for k in range(5):
        for j in range(n):
            m = k * n + j
            b = k * n + (j + 1) % n
            f.append((m, b, b + n, m + n))
    mesh(v, f, c, finish="Metal")


def circle(x, y, r, c=cream, h=0.49):
    plate(path(x, y, r), 0.312, h, c, min(0.024, r * 0.34), True)


def block(x, y, w, d, c=cream, h=0.48):
    box(
        x,
        y,
        (0.32 + h) / 2,
        w,
        d,
        h - 0.32,
        c,
        r=min(0.05, d * 0.25, w * 0.25),
        b=0.017,
        finish="Metal",
    )


def star(x, y, r, c=cream, h=0.53, n=5):
    points = [
        (
            x + cos(pi / 2 + j * pi / n) * r * (0.54 if j % 2 else 1),
            y + sin(pi / 2 + j * pi / n) * r * (0.54 if j % 2 else 1),
        )
        for j in range(n * 2)
    ]
    plate(points, h - 0.10, h, c, min(0.025, 0.1 * r), True)


def base(family, grade):
    dark, tone, light = palettes[family]
    n = [6, 48, 8, 10][family]
    a = pi / 2 if n != 8 else pi / 8
    # Tall beveled outer edge, alternating highlights, a recessed color field.
    plate(path(0, 0, 1.42, n, a), 0, 0.21, "794826", 0.048, True)
    plate(path(0, 0, 1.385, n, a), 0.16, 0.305, "faae40", 0.033, True)
    plate(path(0, 0, 1.25, n, a), 0.261, 0.34, dark, 0.018)
    band(0, 0, 1.393, 0.105, 0.10, 0.272, "ffd580", n, a)
    band(0, 0, 1.184, 0.045, 0.063, 0.32, light, n, a)
    plate(path(0, 0.04, 0.969), 0.292, 0.34, tone, 0.015)
    for i in range(32):
        a = i * tau / 32
        part = [
            (cos(ang) * r, 0.04 + sin(ang) * r)
            for ang, r in [(a, 0.41), (a, 0.955), (a + 0.091, 0.955)]
        ]
        plate(part, 0.33, 0.345, dark, 0)
    circle(0, 0.051, 0.747, dark, 0.356)
    for sign in [-1, 1]:
        plate(path(sign * 1.063, 0, 0.126, 4), 0.34, 0.476, gold, 0.017, True)
    for i in range(grade + 1):
        star((i - grade / 2) * 0.285, -0.914, 0.155, "ffe287", 0.499)
    star(0, 1, 0.105, cream, 0.483, 4)


def craft(i):
    dark, tone, bright = palettes[i // 4]
    if i == 0:
        # Flask
        plate(
            [
                (-0.602, -0.434),
                (-0.147, 0.25),
                (-0.147, 0.685),
                (0.147, 0.685),
                (0.147, 0.25),
                (0.602, -0.434),
                (0.485, -0.56),
                (-0.485, -0.56),
            ][::-1],
            0.345,
            0.465,
            cream,
            0.022,
            True,
        )
        block(0, 0.649, 0.54, 0.138, cream, 0.51)
        plate(
            [(-0.417, -0.436), (0.417, -0.436), (0.186, -0.089), (-0.174, -0.04)],
            0.448,
            0.513,
            bright,
            0.018,
        )
        circle(-0.083, -0.203, 0.076, cream, 0.547)
        circle(0.447, 0.397, 0.09, bright)
    elif i == 1:
        for a in range(4):
            with locate(0, 0, 0, a * pi / 2):
                block(0, 0.323, 0.144, 0.57)
                circle(0, 0.588, 0.178, bright, 0.528)
        circle(0, 0, 0.318)
        circle(0, 0, 0.163, tone, 0.538)
    elif i == 2:
        for s in [-1, 1]:
            for up in [-1, 1]:
                with locate(0.433 * s, 0.155 * up, 0.0, -s * up * 0.86):
                    block(0, 0, 0.165, 0.54)
        with locate(0, 0, 0, -0.32):
            block(0, 0, 0.148, 1.21, bright)
    elif i == 3:
        for j in range(3):
            with locate(0, 0.043, 0, pi * j / 3):
                points = [
                    (
                        0.757 * cos(a * tau / 48),
                        0.297 * sin(a * tau / 48),
                        0.455 + j * 0.006,
                    )
                    for a in range(48)
                ]
                from geometry import pipe

                for p, q in zip(points, points[1:] + points[:1]):
                    pipe(p, q, 0.048, cream, 10)
        circle(0, 0.043, 0.182, bright, 0.56)
    elif i in [4, 6]:
        for sign in [-1, 1, 0] if i == 6 else [0]:
            r = 0.64 if sign else 0.76 if i == 6 else 1
            with locate(0.463 * sign, 0.085 * abs(sign), 0):
                circle(
                    0,
                    0.305 * r,
                    r * 0.268,
                    bright if sign else cream,
                    0.472 if sign else 0.53,
                )
                plate(
                    [
                        (-0.488 * r, -0.45 * r),
                        (0.488 * r, -0.45 * r),
                        (0.451 * r, -0.174 * r),
                        (0.18 * r, -0.04 * r),
                        (-0.18 * r, -0.04 * r),
                        (-0.451 * r, -0.174 * r),
                    ],
                    0.36,
                    0.489 if sign else 0.534,
                    bright if sign else cream,
                    0.034,
                    True,
                )
    elif i == 5:
        for s in [-1, 1]:
            with locate(0.293 * s, -0.146, 0, 0.221 * s):
                block(0, 0, 0.516, 0.648)
                for j in range(2):
                    block(0, j * 0.17, 0.362, 0.035, tone, 0.507)
        star(0, 0.475, 0.308, bright)
    elif i == 7:
        for j in [-1, 0, 1]:
            block(
                0.389 * j,
                -0.251 if j else -0.12,
                0.306,
                0.523 if j else 0.781,
                bright if j else cream,
            )
        star(0, 0.508, 0.262, gold)
    elif i == 8:
        for j in [-1, 0, 1]:
            block(0, 0.381 * j, 1.154, 0.287)
            block(-0.199, 0.381 * j, 0.537, 0.069, tone, 0.517)
            circle(0.358, 0.381 * j, 0.071, dark, 0.522)
    elif i == 9:
        band(0, 0, 0.657, 0.106, 0.134, 0.366, cream)
        block(0, 0, 1.26, 0.084, bright)
        block(0, 0, 0.089, 1.26)
        for j in range(3):
            a = 0.23 + j * tau / 3
            circle(cos(a) * 0.586, sin(a) * 0.586, 0.149, gold, 0.544)
    elif i == 10:
        block(0, 0, 0.94, 0.94)
        for j in [-1, 0, 1]:
            block(0, j * 0.27, 1.334, 0.101, bright, 0.435)
            block(j * 0.27, 0, 0.101, 1.334, bright, 0.435)
        block(0, 0, 0.598, 0.598, tone, 0.518)
        star(0, 0, 0.286, cream, 0.56, 4)
    elif i == 11:
        for s in [-1, 0, 1]:
            block(0.457 * s, 0, 0.343, 1.109, bright if s else cream)
            for y in [-0.261, 0.0, 0.261]:
                block(0.457 * s, y, 0.223, 0.102, dark, 0.526)
    elif i == 12:
        plate(
            [
                (-0.241, -0.236),
                (0.241, -0.236),
                (0.214, 0.38),
                (0, 0.738),
                (-0.214, 0.38),
            ],
            0.346,
            0.508,
            cream,
            0.027,
            True,
        )
        for s in [-1, 1]:
            with locate(0.299 * s, -0.153, 0, 0.459 * s):
                block(0, 0, 0.182, 0.468, bright)
        circle(0, 0.217, 0.121, tone, 0.532)
        star(0, -0.452, 0.201, bright, 0.532, 4)
    elif i == 13:
        for j in range(3):
            with locate(0, 0.437 - j * 0.390, 0):
                plate(
                    [
                        (-0.593, 0.026),
                        (-0.593, -0.21),
                        (0, -0.021),
                        (0.593, -0.21),
                        (0.593, 0.026),
                        (0, 0.246),
                    ],
                    0.365,
                    0.512,
                    bright if j else cream,
                    0.023,
                    True,
                )
    elif i == 14:
        for k in range(3):
            h = 0.277 + k * 0.257
            block(-0.39 + 0.39 * k, -0.52 + h / 2, 0.295, h)
        with locate(-0.079, 0.384, 0, 0.481):
            block(0, 0, 1.13, 0.127, bright)
        star(0.421, 0.586, 0.196, gold, 0.545, 4)
    else:
        for s in [-1, 1]:
            band(0.369 * s, 0.194, 0.278, 0.088, 0.103, 0.368, bright)
        block(0, -0.275, 0.139, 0.46)
        block(0, -0.516, 0.752, 0.144)
        plate(
            [
                (-0.383, 0.563),
                (-0.291, 0.016),
                (0, -0.218),
                (0.291, 0.016),
                (0.383, 0.563),
            ],
            0.406,
            0.52,
            cream,
            0.026,
            True,
        )
        star(0, 0.243, 0.223, tone, 0.572)


for i in range(16):
    with group("Honor" + str(i)):
        base(i // 4, i % 4)
        craft(i)
assemble()
metal = materials["Metal"].node_tree.nodes.get("Principled BSDF")
metal.inputs["Metallic"].default_value = 0.53
metal.inputs["Roughness"].default_value = 0.325
for obj in bpy.context.scene.objects:
    i = int(obj.name.split("_")[0][5:])
    obj.location = (i % 4 * 3.4, i // 4 * 3.5, 0)
scene = studio(out / "medals", (0, 0, 0.21), (0.29, -0.48, 1), 3.189, 324, 324, 12)
for i in range(16):
    for obj in scene.objects:
        if obj.type == "MESH":
            obj.location = (0, 0, 0)
            obj.hide_render = obj.name.split("_")[0] != "Honor" + str(i)
    scene.render.filepath = str(out / ("medals-" + str(i + 1) + ".png"))
    bpy.ops.render.render(write_still=True)
