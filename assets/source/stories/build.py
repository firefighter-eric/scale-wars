"""Tabletop laboratories for management decisions, authored in Blender metres."""

import sys
from pathlib import Path
from math import sin, cos, pi, radians
from random import Random
import bpy
from mathutils import Vector, Euler

source = Path(__file__).resolve().parent
sys.path.insert(0, str(source.parent / "campus"))
sys.dont_write_bytecode = True
from geometry import (
    cylinder,
    annulus,
    box,
    pipe,
    group,
    locate,
    mesh,
    assemble,
    mark,
    materials,
)
from studio import studio

out = source.parents[2] / ".cache" / "art"
out.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
turn = pi * 2


def gem(x, y, z, w, d, h, c, tilt=0, roll=0, twist=0):
    rotation = Euler((radians(roll), radians(tilt), radians(twist))).to_matrix()
    points = []
    faces = []
    sides = 20
    for j in range(13):
        b = (j / 12 - 0.5) * pi
        for i in range(sides):
            a = i * turn / sides
            p = rotation @ Vector(
                (w * cos(b) * cos(a), d * cos(b) * sin(a), h * sin(b))
            )
            points.append(Vector((x, y, z)) + p)
            if j:
                k = (j - 1) * sides + i
                n = (j - 1) * sides + (i + 1) % sides
                faces.append((k, n, n + sides, k + sides))
    mesh(points, faces, c, finish="Glaze")


def path(points, r, c):
    for p, q in zip(points, points[1:]):
        pipe(p, q, r, c, 10)
    for p in points[1:-1]:
        gem(*p, r, r, r, c)


def base(color):
    for z, w, d, h, c in [
        (-0.17, 6.34, 3.57, 0.31, "dark"),
        (-0.08, 6.46, 3.65, 0.13, color),
        (0.025, 6.51, 3.68, 0.17, "shell"),
        (0.126, 6.36, 3.53, 0.12, "slate"),
    ]:
        box(0, 0, z, w, d, h, c, 0.31, b=0.032)
    for j in range(4):
        for i in range(7):
            box(
                (i - 3) * 0.89,
                (j - 1.5) * 0.86,
                0.189,
                0.883,
                0.853,
                0.044,
                "alloy" if i and (i + j) % 2 else "steel",
                0.04,
            )
    for i in (-1, 1):
        for j in range(5):
            box(
                i * (2.77 - j * 0.18),
                -1.814,
                0.038,
                0.125,
                0.12,
                0.072,
                "teal" if j % 2 else color,
                0.02,
            )
        box(i * 3.218, 0, 0.03, 0.095, 1.32, 0.1, "iron", 0.017)
        box(i * 3.27, 0, 0.03, 0.02, 1.07, 0.061, color)
    box(0, -1.833, 0.04, 1.52, 0.08, 0.18, "ink", 0.039, b=0.015)
    box(0, -1.885, 0.04, 1.147, 0.032, 0.038, color)


def worker(x, y, z, c, angle=0, pose=0, skin="f2ad82", hair="3a2524"):
    with locate(x, y, z, angle):
        for s in (-1, 1):
            box(0.103 * s, -0.044, 0.059, 0.155, 0.247, 0.115, "ink", 0.054, b=0.03)
            pipe((0.103 * s, 0, 0.102), (0.09 * s, 0, 0.425), 0.078, "dark", 10)
            end = (
                0.25 * s,
                -0.14 if pose else -0.03,
                0.66 if pose and s > 0 else 0.395,
            )
            path([(0.15 * s, 0, 0.619), (0.235 * s, -0.03, 0.516), end], 0.069, c)
            gem(*end, 0.063, 0.064, 0.074, skin)
        box(0, 0, 0.543, 0.384, 0.285, 0.35, c, 0.125, b=0.075)
        box(0.068, -0.15, 0.591, 0.082, 0.021, 0.112, "chalk", 0.008)
        cylinder(0, 0, 0.702, 0.095, 0.124, skin)
        gem(0, 0, 0.864, 0.195, 0.182, 0.212, skin)
        gem(0, 0.026, 0.948, 0.205, 0.192, 0.159, hair)
        gem(-0.136, -0.089, 0.954, 0.078, 0.118, 0.091, hair)
        for s in (-1, 1):
            gem(s * 0.064, -0.171, 0.868, 0.014, 0.019, 0.024, "ink")
            gem(s * 0.18, 0, 0.835, 0.034, 0.042, 0.049, skin)


def plant(x, y, z, s=1):
    with locate(x, y, z):
        cylinder(
            0, 0, s * 0.19, s * 0.272, s * 0.38, "chalk", 28, taper=1.22, bevel=0.035
        )
        cylinder(0, 0, s * 0.389, s * 0.29, 0.035, "walnut", 24)
        for i in range(9):
            a = turn * i / 9
            r = 0.214 if i % 2 else 0.117
            gem(
                cos(a) * r * s,
                sin(a) * r * s,
                s * (0.596 + 0.12 * (i % 3)),
                0.116 * s,
                0.065 * s,
                s * 0.362,
                ["teal", "mint", "fern"][i % 3],
                tilt=34 if i % 2 else 16,
                twist=360 * i / 9,
            )


def screen(x, y, z, w, d=0, tag=0):
    with locate(x, y, z, d):
        h = w * 0.58
        box(0, 0, 0, w, 0.145, h, "chalk", 0.07, b=0.018)
        box(0, -0.079, 0, w * 0.964, 0.05, h * 0.937, "ink", 0.022)
        if tag:
            for i in range(7):
                p = 0.087 + 0.295 * ((41 * i + tag * 29) % 19) / 19
                box(
                    w * (i / 8 - 0.374),
                    -0.12,
                    w * (p / 2 - 0.19),
                    w * 0.07,
                    0.021,
                    w * p,
                    ("aqua", "cyan", "violet", "sun")[(i + tag) % 4],
                )
            box(0, -0.117, 0.204 * w, 0.865 * w, 0.025, 0.023 * w, "blue")
        else:
            mark(0, -0.126, 0, w * 0.42)
            for i in range(5):
                for j in (-1, 1):
                    box(
                        j * w * 0.355,
                        -0.118,
                        w * (i - 2) * 0.061,
                        w * (0.081 + 0.033 * ((i + 1) % 3)),
                        0.012,
                        0.014 * w,
                        "blue" if i % 2 else "aqua",
                    )


def roundel(x, y, z, size, tint):
    for r, h, f, c in [
        (1, 0.155, 0.076, "dark"),
        (0.975, 0.095, 0.175, tint),
        (0.99, 0.175, 0.294, "iron"),
        (0.9, 0.061, 0.396, "dark"),
    ]:
        cylinder(x, y, z + f, size * r, h, c, 64, bevel=0.019)
    annulus(x, y, z + 0.43, size * 0.836, 0.027, tint, 64)
    for n in range(24):
        with locate(x, y, z + 0.442, n * pi / 12):
            box(0.719 * size, 0, 0, 0.101, 0.049, 0.014, "shell" if n % 3 else tint)


def training():
    base("cyan")
    # Independently cooled memory stacks surround a floating, optically linked core.
    with locate(0, 0.17, 0.21):
        roundel(0, 0, 0, 1.322, "cyan")
        cylinder(0, 0, 0.576, 0.74, 0.29, "slate", 48, bevel=0.05)
        annulus(0, 0, 0.723, 0.67, 0.209, "cyan", 48)
        for j in range(3):
            with locate(0, 0, 1.091 + j * 0.496, 0.14 + j * 0.047):
                box(0, 0, 0, 1.46, 1.46, 0.221, "dark", 0.114, b=0.039)
                box(0, 0, 0.118, 1.39, 1.39, 0.067, "aqua", 0.105)
                box(0, 0, 0.17, 1.43, 1.43, 0.073, "shell", 0.101, b=0.015)
                for s in (-1, 1):
                    for i in range(8):
                        box(
                            s * 0.739,
                            (i - 3.5) * 0.139,
                            0,
                            0.057,
                            0.069,
                            0.099,
                            "gold",
                            0.009,
                        )
                        box(
                            (i - 3.5) * 0.139,
                            s * 0.739,
                            0,
                            0.069,
                            0.057,
                            0.099,
                            "gold",
                            0.009,
                        )
                    for t in (-1, 1):
                        cylinder(0.482 * s, 0.482 * t, -0.195, 0.041, 0.227, "lamp", 10)
        box(0, 0, 2.368, 0.945, 0.945, 0.156, "bay", 0.12, b=0.04)
        box(0, 0, 2.444, 0.742, 0.742, 0.068, "cyan", 0.078)
        gem(0, 0, 2.827, 0.236, 0.236, 0.236, "aqua")
        for i in range(6):
            with locate(0, 0, 0, turn * i / 6):
                pipe((0, 0, 2.851), (0.61, 0, 2.89 + 0.21 * (i % 2)), 0.014, "ice", 8)
                gem(0.61, 0, 2.89 + 0.21 * (i % 2), 0.068, 0.068, 0.068, "ice")
    for s in (-1, 1):
        for j in range(2):
            with locate(1.666 * s + j * 0.763 * s, 1, 0.211):
                box(0, 0, 0.931, 0.65, 0.866, 1.86, "iron", 0.07, b=0.025)
                box(0, 0, 1.865, 0.628, 0.848, 0.06, "shell", 0.072)
                for i in range(8):
                    box(0, -0.419, 0.197 + i * 0.194, 0.579, 0.121, 0.128, "ink", 0.012)
                    box(
                        0.151,
                        -0.482,
                        0.197 + i * 0.194,
                        0.131,
                        0.024,
                        0.039,
                        "cyan" if i % 3 else "sun",
                    )
                pipe((0.216, 0, 1.868), (0.216, 0, 2.451), 0.02, "trim")
                cylinder(0.216, 0, 2.451, 0.054, 0.108, "lemon" if j else "cyan")
        box(2.18 * s, -0.502, 0.574, 1.14, 0.49, 0.705, "trim", 0.097, b=0.04)
        screen(2.18 * s, -0.48, 1.37, 1.42, -0.209 * s, 2 if s == 1 else 3)
        plant(2.81 * s, -1.251, 0.21, 0.694)
        worker(1.756 * s, -1.147, 0.211, "amber" if s < 0 else "chalk", s * 2.52, 1)
    for s in (-1, 1):
        for j in range(2):
            path(
                [
                    (1.96 * s, 0.527, 0.238),
                    (1.96 * s, 0.326 - j * 0.147, 0.238),
                    (1.13 * s, 0.326 - j * 0.147, 0.238),
                ],
                0.048,
                "aqua" if j else "orange",
            )


def market():
    base("lamp")
    with locate(-0.12, 0, 0.216):
        roundel(0, 0, 0, 1.311, "lamp")
        # Latitude bands, stepping longitudes and illuminated cities form the service globe.
        z = 1.866
        r = 1.22
        gem(0, 0, z, r, r, r, "blue")

        def at(lon, lat, scale=1):
            v = r * scale
            return (cos(lon) * cos(lat) * v, sin(lon) * cos(lat) * v, z + sin(lat) * v)

        for i in range(12):
            pts = [at(i * pi / 6, j * pi / 32) for j in range(-16, 17)]
            for a, b in zip(pts, pts[1:]):
                pipe(a, b, 0.011, "aqua")
        for i in range(-4, 5):
            pts = [at(j * turn / 48, i * pi / 10) for j in range(49)]
            for a, b in zip(pts, pts[1:]):
                pipe(a, b, 0.011, "aqua")
        rng = Random(20)
        for lon, lat, w, h in [
            (-1.64, 0.48, 0.362, 0.326),
            (-0.496, 0.428, 0.777, 0.25),
            (-1.05, -0.02, 0.226, 0.43),
            (-0.61, 0.027, 0.123, 0.259),
            (0.12, -0.53, 0.317, 0.212),
        ]:
            for _ in range(112):
                a = rng.uniform(0, turn)
                p = rng.uniform(0.1, 1)
                loc = at(lon + w * sin(a) * p, lat + h * cos(a) * p, 1.008)
                gem(*loc, 0.027, 0.027, 0.027, rng.choice(["chalk", "cyan", "mint"]))
        for i, (a, b) in enumerate(
            [
                ((-1.839, 0.402), (-0.176, 0.706)),
                ((-1.888, 0.48), (-0.96, -0.47)),
                ((-0.706, 0.35), (0.158, -0.34)),
                ((0.25, 0.52), (-1.45, 0.23)),
            ]
        ):
            color = "lemon" if i % 2 else "ice"
            points = []
            for j in range(31):
                t = j / 30
                p = at(
                    a[0] + (b[0] - a[0]) * t,
                    a[1] + (b[1] - a[1]) * t + 0.14 * sin(pi * t),
                    1.021 + 0.26 * sin(pi * t),
                )
                points.append(p)
                if j in [0, 30]:
                    gem(*p, 0.075, 0.075, 0.075, color)
            for u, v in zip(points, points[1:]):
                pipe(u, v, 0.015, color)
    for s in (-1, 1):
        with locate(2.16 * s, 0.573, 0.21, -0.32 * s):
            box(0, 0, 0.17, 1.548, 0.672, 0.344, "iron", 0.112, b=0.037)
            box(0, 0, 0.526, 0.122, 0.212, 0.524, "trim")
            screen(0, 0, 1.301, 1.694, 0, 1 if s == 1 else 0)
            for i in range(3):
                h = 0.776 + i * 0.36
                x = (i - 1) * 0.32 * s
                box(
                    x,
                    0.64,
                    h / 2,
                    0.27,
                    0.29,
                    h,
                    "violet" if s == -1 else "mint",
                    0.035,
                    b=0.024,
                )
                box(x, 0.64, h, 0.268, 0.292, 0.081, "ice", 0.024)
        plant(s * 2.773, -1.076, 0.21, 0.834)
        worker(2.014 * s, -0.614, 0.21, "orange" if s == 1 else "mint", s * -1.41, 1)
        worker(1.553 * s, -1.24, 0.21, "chalk", s * -1.6, 1, skin="b87058", hair="ink")


def coin(x, y, z, r, n):
    for k in range(n):
        level = z + 0.059 + k * 0.109
        cylinder(x, y, level, r, 0.109, "bb6722", 38, bevel=0.017)
        cylinder(x, y, level + 0.033, r * 1.008, 0.053, "gold", 38, bevel=0.014)
    annulus(x, y, level + 0.064, r * 0.95, 0.041, "lemon")
    with locate(x, y, level + 0.072, -0.431):
        for i in (-1, 0, 1):
            box(i * r * 0.27, 0, 0, r * 0.17, r * (0.58 + 0.17 * i), 0.035, "gold")


def capital():
    base("sun")
    # Vault, coinage, stacks of treasury certificates and a private meeting space.
    with locate(-0.464, 0.42, 0.214, 0.083):
        box(0, 0.23, 1.324, 3.02, 1.76, 2.654, "dark", 0.227, b=0.151)
        box(0, 0.052, 1.32, 2.954, 1.718, 2.611, "trim", 0.19, b=0.131)
        box(0, -0.787, 1.321, 2.614, 0.283, 2.366, "iron", 0.122, b=0.056)
        for i in (-1, 1):
            for j in (-1, 1):
                pipe(
                    (1.14 * i, -0.928, 1.32 + j * 0.973),
                    (1.14 * i, -0.988, 1.32 + j * 0.973),
                    0.075,
                    "chalk",
                    8,
                )
            box(
                -1.303,
                -0.879,
                1.32 + i * 0.54,
                0.215,
                0.344,
                0.436,
                "gold",
                0.053,
                b=0.018,
            )
        for i, (r, c) in enumerate(
            [
                (1.113, "shell"),
                (1.04, "steel"),
                (0.936, "ink"),
                (0.888, "amber"),
                (0.802, "slate"),
            ]
        ):
            pipe((0, -0.912 - i * 0.068, 1.32), (0, -1.004 - i * 0.068, 1.32), r, c, 64)
        for i in range(10):
            a = i * turn / 10
            x = 0.691 * cos(a)
            z = 1.32 + 0.691 * sin(a)
            pipe((x, -1.256, z), (x, -1.303, z), 0.046, "chalk", 9)
            if i % 2 == 0:
                pipe(
                    (0, -1.337, 1.32),
                    (0.805 * x, -1.337, 1.32 + 0.805 * (z - 1.32)),
                    0.061,
                    "gold",
                    10,
                )
                gem(
                    0.805 * x,
                    -1.337,
                    1.32 + 0.805 * (z - 1.32),
                    0.101,
                    0.087,
                    0.095,
                    "sun",
                )
        pipe((0, -1.317, 1.32), (0, -1.453, 1.32), 0.201, "gold", 32)
        pipe((0, -1.453, 1.32), (0, -1.479, 1.32), 0.14, "iron", 32)
        mark(0, -1.491, 1.32, 0.166)
        box(0, 0.15, 2.653, 1.041, 0.199, 0.129, "slate", 0.047)
        box(0, 0.058, 2.665, 0.856, 0.042, 0.076, "sun")
    for x, y, n, r in [
        (1.211, 0.654, 14, 0.472),
        (2.302, 0.867, 19, 0.531),
        (2.47, -0.182, 10, 0.455),
        (1.677, -0.616, 7, 0.379),
        (2.271, -1.012, 3, 0.373),
        (-2.429, -0.317, 8, 0.438),
        (-2.4, -1.05, 4, 0.354),
        (-1.642, -1.19, 2, 0.361),
    ]:
        coin(x, y, 0.214, r, n)
    for j in [0, 1, 2, 3]:
        with locate(1.174, -1.153, 0.292 + j * 0.164, -0.9 + 0.093 * j):
            box(0, 0, 0, 0.876, 0.488, 0.134, "fern", 0.031, b=0.031)
            box(0, 0, 0.035, 0.883, 0.497, 0.035, "mint", 0.022)
            box(0, 0, 0.008, 0.141, 0.542, 0.161, "bone", 0.013, b=0.017)
    plant(-2.547, 0.997, 0.212, 1.17)
    worker(2.814, -0.775, 0.21, "chalk", -1.303, 1)


def launch():
    base("cyan")
    # A recessed LED wall, spotlight strips, a mic and the launch day audience.
    with locate(0, 0.29, 0.209):
        box(0, 0.796, 1.585, 4.56, 0.317, 2.927, "midnight", 0.096, b=0.069)
        box(0, 0.623, 1.585, 4.387, 0.042, 2.689, "bay", 0.017)
        box(0, 0.579, 1.59, 4.329, 0.031, 2.612, "ink", 0.016)
        mark(0, 0.526, 1.684, 1.85)
        for j in (-1, 1):
            for i in range(9):
                x = j * (1.021 + 0.118 * i)
                h = 0.222 + 0.836 * (1 + sin(i / 1.6))
                box(x, 0.526, 1.587, 0.072, 0.045, h, "teal" if i % 3 else "aqua")
            box(0, 0.52, 1.583 + 1.29 * j, 4.326, 0.034, 0.048, "cyan")
            for i in range(3):
                z = 2.721 - i * 0.408
                x = j * (2.379 + 0.218 * i)
                box(x, 0.839, z / 2, 0.151, 0.244, z, "slate", 0.044, b=0.032)
                box(
                    x,
                    0.698,
                    z / 2,
                    0.061,
                    0.081,
                    z - 0.151,
                    "violet" if i % 2 else "lamp",
                )
                box(x, 0.84, z, 0.13, 0.29, 0.151, "light", 0.035)
            box(j * 2.16, 0, 0.75, 0.423, 0.49, 1.485, "dark", 0.088, b=0.027)
            for z in [0.315, 0.785, 1.219]:
                pipe((j * 2.16, -0.197, z), (j * 2.16, -0.314, z), 0.181, "steel", 20)
                pipe((j * 2.16, -0.31, z), (j * 2.16, -0.35, z), 0.128, "ink", 20)
        for i, c in enumerate(["dark", "aqua", "iron"]):
            box(
                0,
                -0.38,
                0.055 + i * 0.123,
                3.812 - i * 0.134,
                1.764 - i * 0.08,
                0.135,
                c,
                0.22,
                b=0.012,
            )
        worker(-0.216, -0.46, 0.375, "chalk", 0.318, 1)
        box(0.08, -0.817, 0.674, 0.705, 0.282, 0.613, "dark", 0.043, b=0.016)
        box(0.08, -0.813, 0.989, 0.752, 0.333, 0.072, "shell", 0.046, b=0.012)
        mark(0.079, -0.963, 0.738, 0.4)
        path(
            [(0.34, -0.818, 1), (0.34, -0.818, 1.189), (0.171, -0.797, 1.284)],
            0.02,
            "ink",
        )
    for i in range(9):
        worker(
            (i - 4) * 0.605,
            -1.246 + 0.197 * (i % 2),
            0.215,
            ["amber", "violet", "chalk", "mint", "blue"][i % 5],
            pi + 0.12 * (i - 5),
            0,
            hair=["walnut", "bark", "ink", "amber"][i % 4],
        )


def decision():
    base("lemon")
    for s in (-1, 1):
        plant(s * 2.661, 1.075, 0.21, 1.45 if s == 1 else 1)
        with locate(2.52 * s, 0.066, 0.212, -0.215 * s):
            box(0, 0, 0.76, 0.619, 0.281, 1.521, "shell", 0.062, b=0.07)
            screen(0, 0, 1.93, 1.44, 0, 1 if s == 1 else 0)
        worker(2.578 * s, -1.015, 0.214, "amber" if s == 1 else "chalk", -s * 1.313, 1)
    # Walnut boardroom, five seats, binders and guest cards.
    box(0, -0.155, 0.646, 2.858, 0.67, 0.866, "walnut", 0.109, b=0.022)
    box(0, -0.155, 1.079, 3.712, 1.413, 0.172, "oak", 0.427, b=0.049)
    for i in range(-2, 3):
        x = i * 0.85
        box(x, 1.24, 0.82, 0.796, 0.296, 1.257, "ink", 0.127, b=0.068)
        box(x, 1.24, 1.256, 0.799, 0.298, 0.081, "steel", 0.129)
        worker(
            x,
            0.871,
            0.629,
            ["iron", "chalk", "teal", "orange", "violet"][i + 2],
            0.074 - i * 0.148,
            1,
            hair=["dark", "walnut", "ink", "bark", "iron"][i + 2],
        )
        box(x, 0.233, 1.203, 0.421, 0.264, 0.045, "chalk", 0.022)
    for i in range(-1, 2):
        box(i * 1.151, -1.188, 0.637, 0.738, 0.656, 0.159, "ink", 0.143, b=0.038)
        box(i * 1.151, -1.415, 0.86, 0.801, 0.177, 1.179, "bay", 0.08, b=0.068)
        cylinder(i * 1.151, -1.188, 0.395, 0.071, 0.452, "steel")
        cylinder(i * 1.151, -1.188, 0.24, 0.292, 0.056, "ink")
        box(i * 1.151, -0.535, 1.21, 0.483, 0.295, 0.046, "iron", 0.016)
        box(i * 1.151, -0.535, 1.236, 0.429, 0.25, 0.014, "cyan", 0.012)
    with locate(0.03, -0.115, 1.212, 0.24):
        box(0, 0, 0, 0.834, 0.519, 0.083, "rust", 0.038, b=0.022)
        box(0, 0, 0.052, 0.752, 0.458, 0.042, "bone", 0.021)
        for i in range(4):
            box(-0.101, 0.139 - i * 0.086, 0.083, 0.401, 0.045, 0.021, "steel")
        cylinder(0.224, -0.015, 0.12, 0.095, 0.07, "red", 32)


def cup():
    with locate(0, 0, 0, 0.294):
        roundel(0, 0, 0.109, 1.619, "sun")
        cylinder(0, 0, 0.745, 0.79, 0.421, "iron", 48, bevel=0.036)
        cylinder(0, 0, 0.909, 0.838, 0.142, "amber", 48, bevel=0.047)
        mark(0, -0.796, 0.712, 0.29, "lemon")
        cylinder(0, 0, 1.014, 0.679, 0.116, "gold", 48, bevel=0.047)
        pipe((0, 0, 1.01), (0, 0, 1.53), 0.428, "amber", 40, 0.53)
        gem(0, 0, 1.579, 0.299, 0.299, 0.166, "gold")
        for s in (-1, 1):
            path(
                [
                    (s * 0.778, 0, 2.758),
                    (s * 1.225, 0, 2.852),
                    (s * 1.455, 0, 2.744),
                    (s * 1.365, 0, 2.323),
                    (s * 1.055, 0, 2.021),
                    (s * 0.581, 0, 1.912),
                ],
                0.103,
                "amber",
            )
        for a, b, r, s, c in [
            (1.658, 1.771, 0.256, 0.564, "amber"),
            (1.771, 1.949, 0.564, 0.798, "gold"),
            (1.949, 2.152, 0.798, 0.917, "gold"),
            (2.152, 2.855, 0.917, 0.997, "gold"),
            (2.855, 2.979, 1.082, 1.082, "amber"),
            (2.978, 3.049, 1.051, 1.051, "gold"),
        ]:
            pipe((0, 0, a), (0, 0, b), r, c, 64, s / r)
        annulus(0, 0, 3.051, 0.981, 0.975, "ba6321", 64)
        annulus(0, 0, 3.056, 1.042, 0.108, "lemon", 64)
        mark(0, -1.011, 2.445, 0.798, "bone")
        for s in (-1, 1):
            curve = [
                (s * (1.127 + 1.152 * sin(i * pi / 24)), 0, 0.27 + 1.744 * i / 12)
                for i in range(13)
            ]
            path(curve, 0.033, "gold")
            for i in range(2, 13):
                x, y, z = curve[i]
                for j in (-1, 1):
                    gem(
                        x + 0.135 * s * j,
                        0,
                        z,
                        0.102,
                        0.082,
                        0.243,
                        "ffce53" if j == 1 else "ec962a",
                        tilt=s * j * 48,
                    )
        rand = Random(19)
        for s in (-1, 1):
            for i in range(24):
                with locate(
                    s * rand.uniform(1.54, 2.673),
                    rand.uniform(-0.6, 1.16),
                    rand.uniform(1.975, 3.038),
                    rand.uniform(0, 3),
                ):
                    gem(
                        0,
                        0,
                        0,
                        0.094,
                        0.034,
                        0.041,
                        rand.choice(["gold", "cyan", "violet", "lamp", "sun", "amber"]),
                        tilt=rand.uniform(-70, 70),
                    )


chapters = [training, market, capital, launch, decision, cup]
for i, fn in enumerate(chapters):
    with group("Scene" + str(i)):
        fn()
assemble()
for obj in bpy.context.scene.objects:
    if obj.name.endswith("_Glaze"):
        obj.data.polygons.foreach_set("use_smooth", [True] * len(obj.data.polygons))
    i = int(obj.name.split("_")[0][5:])
    obj.location.x = (i % 3) * 8
    obj.location.y = (i // 3) * 6
materials["Glaze"].node_tree.nodes.get("Principled BSDF").inputs[
    "Roughness"
].default_value = 0.355
scene = studio(out / "stories", (0, 0, 1.445), (0.486, -1, 0.506), 8.48, 768, 524, 10)
for i in range(len(chapters)):
    for obj in scene.objects:
        if obj.type == "MESH":
            obj.location = (0, 0, 0)
            obj.hide_render = obj.name.split("_")[0] != "Scene" + str(i)
    scene.render.filepath = str(out / ("stories-" + str(i + 1) + ".png"))
    bpy.ops.render.render(write_still=True)
