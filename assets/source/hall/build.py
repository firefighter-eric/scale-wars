"""Machine room. Mesh kit and five views rendered by Cycles, including empty raised floor bays."""

import sys
from pathlib import Path
from math import cos, sin, pi
import bpy

source = Path(__file__).resolve().parent
sys.path.insert(0, str(source.parent / "campus"))
sys.dont_write_bytecode = True
from geometry import box, cylinder, annulus, locate, pipe, group, assemble, mark, blob
from studio import studio

temp = source.parents[2] / ".cache" / "art"
temp.mkdir(exist_ok=True, parents=True)
bpy.ops.wm.read_factory_settings(use_empty=True)


def duct(path, radius, c):
    for a, b in zip(path, path[1:]):
        pipe(a, b, radius, c, 12)
    for x, y, z in path[1:-1]:
        blob(x, y, z, radius * 1.06, radius * 1.06, radius * 1.06, c, 10)


def enclosure():
    box(0, 0, -0.36, 13, 5.5, 0.55, "iron", 0.38, b=0.06)
    box(0, 0, -0.21, 13.02, 5.51, 0.065, "aqua", 0.39)
    box(0, 0, -0.03, 13, 5.5, 0.24, "shell", 0.38, b=0.055)
    box(0, 0, 0.075, 12.6, 5.1, 0.05, "ink", 0.24)
    for i in range(14):
        for j in range(6):
            box(
                -5.85 + i * 0.9,
                -2.07 + j * 0.83,
                0.114,
                0.885,
                0.815,
                0.044,
                "steel" if j > 1 else "trim",
                0.015,
                b=0.007,
            )
    for i in range(22):
        box(i * 0.55 - 5.78, -2.757, -0.42, 0.4, 0.042, 0.115, "dark", 0.02)
    for sign in (-1, 1):
        box(sign * 6.24, -2.68, -0.29, 0.20, 0.1, 0.52, "alloy", 0.03)
        box(sign * 6.24, -2.735, -0.29, 0.061, 0.02, 0.35, "lamp")
    # Back wall. A separate rail keeps the hot and cold loops distinct.
    box(0, 2.53, 1.58, 12.45, 0.32, 3.28, "slate", 0.07, b=0.03)
    box(0, 2.53, 3.22, 12.55, 0.43, 0.18, "shell", 0.07, b=0.03)
    box(0, 2.30, 3.04, 12.3, 0.09, 0.07, "lamp")
    for i in range(10):
        x = i * 1.24 - 5.58
        box(x, 2.38, 1.53, 1.185, 0.13, 2.83, "steel", 0.025)
        for z in (1.0, 1.41, 1.8):
            box(x, 2.28, z, 0.85, 0.12, 0.195, "iron")
        box(x, 2.26, 2.39, 0.95, 0.14, 0.65, "dark")
        for z in range(6):
            box(x, 2.18, 2.17 + z * 0.085, 0.78, 0.06, 0.035, "alloy")
    for i, c in enumerate(("orange", "aqua")):
        z = 2.91 - i * 0.28
        duct(
            [
                (-5.94, 2, 0.2),
                (-5.94, 2, z - 0.17),
                (-5.77, 2, z),
                (5.73, 2, z),
                (5.95, 2, z - 0.22),
                (5.95, 2, 0.2),
            ],
            0.099,
            c,
        )
        for j in range(-5, 6):
            pipe((j - 0.045, 2, z), (j + 0.045, 2, z), 0.121, "iron", 12)
    for j in (-4.7, -2.75, -0.8, 1.15, 3.1, 5.05):
        box(j, 2.24, 2.75, 0.1, 0.5, 0.72, "chalk", 0.025)
        box(j, 1.96, 2.76, 0.04, 0.05, 0.42, "steel")
    # Substation with backlit sign and touch screen.
    box(-6.23, 0.83, 1.68, 0.45, 3.68, 3.14, "chalk", 0.1, b=0.07)
    box(-5.97, 0.85, 1.67, 0.12, 3.47, 2.81, "iron", 0.04)
    box(-5.875, 0.77, 1.77, 0.07, 2.03, 1.99, "dark")
    mark(-5.83, 0.77, 2.13, 1.35, "cyan", True)
    for k in range(3):
        box(-5.82, 0.76, 1.45 - k * 0.16, 0.06, 1.25, 0.034, "aqua")
    box(-5.72, -0.66, 0.77, 0.67, 0.73, 1.3, "shell", 0.06, b=0.045)
    box(-5.71, -1.04, 0.86, 0.51, 0.054, 0.77, "ink")
    for k in range(3):
        box(-5.71, -1.076, 1.08 - 0.13 * k, 0.33, 0.04, 0.063, "lamp" if k else "lemon")
    box(-5.78, 0.67, 0.49, 0.65, 2.25, 0.72, "trim", 0.07, b=0.045)
    # Twin heat exchangers, safety rail and service hatch.
    for fan, y in enumerate((-0.22, 1.03)):
        with locate(5.42, y):
            box(0, 0, 0.93, 1.5, 1.15, 1.62, "shell", 0.13, b=0.05)
            box(0, 0, 1.38, 1.52, 1.17, 0.1, "orange", 0.13)
            box(0, -0.581, 0.77, 1.18, 0.06, 0.71, "ink")
            for k in range(7):
                box(0, -0.62, 0.47 + k * 0.094, 1.06, 0.045, 0.044, "slate")
            for k in range(7):
                box(0.752, 0, 0.47 + k * 0.094, 0.045, 0.79, 0.044, "alloy")
            cylinder(0, 0, 1.77, 0.55, 0.15, "iron", 32)
            cylinder(0, 0, 1.852, 0.49, 0.02, "ink", 32)
            with group("Fan" + str(fan), (5.42, y, 1.87)):
                for k in range(7):
                    a = 2 * pi * k / 7
                    with locate(cos(a) * 0.294, sin(a) * 0.294, 0, a - 0.42):
                        box(0, 0, 1.87, 0.31, 0.128, 0.03, "steel", 0.052)
            annulus(0, 0, 1.91, 0.54, 0.044, "trim")
            cylinder(0, 0, 1.905, 0.144, 0.08, "shell", 16)
            cylinder(0, 0, 1.96, 0.07, 0.06, "alloy", 12)
            for z in (0.54, 0.89):
                pipe((4.98 - 5.42, -0.56, z), (-0.85, -0.56, z), 0.055, "amber")
    for x in (-5.23, -3.94, -2.64, 2.65, 3.95, 5.25):
        box(x, -2.3, 0.487, 0.061, 0.068, 0.71, "rust")
    for side in (-1, 1):
        for h in (0.51, 0.82):
            box(3.95 * side, -2.3, h, 2.74, 0.073, 0.068, "amber", 0.027)


def slot(x):
    with locate(x, 0.22):
        box(0, 0, 0.17, 2.19, 2.42, 0.081, "dark", 0.095, b=0.019)
        box(0, 0, 0.213, 2.12, 2.35, 0.044, "steel", 0.08)
        box(0, 0, 0.24, 2.04, 2.28, 0.037, "iron", 0.046)
        for i in range(5):
            box(0, -0.775 + 0.39 * i, 0.268, 1.79, 0.171, 0.022, "dark", 0.025)
        for sign in (-1, 1):
            box(sign * 1.025, 0, 0.27, 0.021, 2, 0.017, "amber")
            box(sign * 0.813, -1.09, 0.28, 0.265, 0.045, 0.036, "lemon")
        box(0, -1.43, 0.169, 1.15, 0.26, 0.077, "slate", 0.025)
        for i in range(10):
            box(-0.479 + 0.107 * i, -1.43, 0.219, 0.048, 0.185, 0.031, "dark")
        for i in range(6):
            with locate(-0.72 + 0.277 * i, -2, 0, 0.34):
                box(0, 0, 0.146, 0.155, 0.27, 0.02, "gold")
        for i, c in enumerate(("orange", "aqua")):
            x0 = -0.9 + i * 0.24
            duct(
                [
                    (x0, 1.85, 2.71),
                    (x0, 1.7, 2.5),
                    (x0, 1.7, 0.32),
                    (x0, 1.61, 0.21),
                    (x0, 0.94, 0.21),
                ],
                0.067,
                c,
            )


def cabinet(x, i):
    with locate(x, 0.2):
        box(0, 0, 0.39, 2.05, 1.85, 0.27, "ink", 0.073, b=0.057)
        for side in (-1, 1):
            with locate(0.491 * side, 0):
                box(0, 0, 1.64, 0.94, 1.75, 2.37, "dark", 0.058, b=0.025)
                box(0, -0.877, 1.61, 0.817, 0.124, 2.29, "midnight", 0.022)
                for j in range(10):
                    z = 0.68 + 0.194 * j
                    box(
                        0,
                        -0.957,
                        z,
                        0.74,
                        0.067,
                        0.143,
                        "slate" if j % 3 == 1 else "iron",
                    )
                    box(-0.082, -0.997, z, 0.41, 0.043, 0.086, "ink")
                    box(
                        -0.08,
                        -1.024,
                        z,
                        0.39,
                        0.016,
                        0.028,
                        "cyan" if (i + j) % 3 else "aqua",
                    )
                    for k in range(2):
                        box(
                            0.224 + 0.071 * k,
                            -1.003,
                            z,
                            0.044,
                            0.022,
                            0.045,
                            "lamp" if (i + j + k) % 4 else "sun",
                        )
                box(0, -0.979, 2.58, 0.75, 0.07, 0.081, "cyan")
                box(0.406, -0.931, 1.57, 0.036, 0.045, 2, "blue")
                box(0, 0, 2.845, 0.93, 1.71, 0.095, "alloy", 0.04, b=0.023)
                box(0, 0, 2.9, 0.76, 1.52, 0.033, "ink", 0.033)
                for k in range(10):
                    box(0, -0.59 + k * 0.133, 2.935, 0.56, 0.055, 0.04, "slate")
                box(0, -0.71, 2.94, 0.61, 0.069, 0.054, "aqua")
                box(0.47, 0, 1.61, 0.029, 1.41, 2.11, "iron")
                box(0.495, -0.62, 1.62, 0.024, 0.043, 1.93, "aqua")
                box(0.497, 0.61, 1.62, 0.021, 0.061, 1.95, "orange")
                for k in range(4):
                    box(0.51, 0.0, 1.1 + k * 0.123, 0.02, 0.81, 0.061, "ink")
            for j, c in enumerate(("aqua", "rust")):
                duct(
                    [
                        (0.45 * side, 0.62, 2.68),
                        (0.45 * side, 1.27, 2.68),
                        (0.45 * side, 1.43, 2.48),
                        (0.45 * side, 1.43, 0.39),
                    ],
                    0.054,
                    c,
                )
        box(0, -1.021, 0.439, 1.93, 0.044, 0.059, "cyan")
        box(0, -1.032, 0.341, 1.94, 0.048, 0.055, "steel")


def engineer():
    with locate(0.38, -1.94, 0, -0.24):
        for s in (-1, 1):
            box(s * 0.108, 0.038, 0.225, 0.156, 0.274, 0.18, "dark", 0.041)
            pipe((s * 0.102, 0, 0.295), (s * 0.074, 0, 0.667), 0.074, "ink", 9, 1.2)
        cylinder(0, 0, 0.84, 0.213, 0.414, "orange", 10)
        cylinder(0, 0, 0.82, 0.216, 0.067, "chalk", 10)
        for s in (-1, 1):
            pipe(
                (s * 0.148, 0, 0.978), (s * 0.269, 0.084, 0.74), 0.092, "amber", 9, 0.8
            )
            pipe(
                (s * 0.269, 0.084, 0.74),
                (s * 0.178, 0.319, 0.895),
                0.07,
                "dark",
                9,
                0.76,
            )
        cylinder(0, 0, 1.168, 0.177, 0.276, "bark", 12)
        blob(0, 0, 1.311, 0.232, 0.225, 0.164, "chalk", 12)
        cylinder(0, 0.022, 1.283, 0.246, 0.061, "shell", 16)
        box(0, 0.331, 0.93, 0.44, 0.086, 0.26, "iron", 0.03, b=0.015)
        box(0, 0.275, 0.93, 0.405, 0.036, 0.226, "lamp")


with group("Service"):
    enclosure()
with group("Engineer", (0.38, -1.94, 0)):
    engineer()
for slot_id in range(4):
    x = -3.91 + 2.425 * slot_id
    with group("Service"):
        slot(x)
    with group("Pod" + str(slot_id), (x, 0, 0)):
        cabinet(x, slot_id)
# A telescoping maintenance rack surrounds a delivery bay and leaves the old machines online.
with group("Scaffold"):
    for x in (-1.08, 1.08):
        for y in (-0.99, 1.31):
            box(x, y, 1.7, 0.071, 0.071, 3.05, "rust", 0.014)
            for h in (0.21, 1.62, 3.12):
                box(x, y, h, 0.136, 0.136, 0.123, "gold", 0.018)
            cylinder(x, y, 3.28, 0.072, 0.116, "lemon", 12)
        for h in (1.53, 3.15):
            box(x, 0.16, h, 0.061, 2.33, 0.083, "orange", 0.016)
        for y, z, z2 in ((-0.97, 0.36, 1.48), (-0.97, 1.59, 3.09)):
            pipe((x, y, z), (x, 1.25, z2), 0.031, "amber", 8)
    for y in (-1, 1.31):
        box(0, y, 3.164, 2.21, 0.112, 0.188, "orange", 0.018)
        box(0, y - 0.063, 3.164, 1.94, 0.01, 0.106, "ink")
        for n in range(8):
            box(-0.84 + n * 0.24, y - 0.076, 3.164, 0.115, 0.02, 0.107, "gold")
    for x in (-0.77, 0.77):
        box(x, -1.292, 0.251, 0.331, 0.331, 0.141, "iron", 0.015)
        cylinder(x, -1.292, 0.453, 0.085, 0.294, "rust", 12)
        cylinder(x, -1.292, 0.475, 0.089, 0.068, "lemon", 12)

# Cased hardware waiting for installation, hidden during an in-place swap.
with group("Freight"):
    for x in (-0.48, 0.48):
        with locate(x, 0.17):
            box(0, 0, 0.433, 0.892, 1.52, 0.225, "cedar", 0.035, b=0.026)
            for i in (-0.56, -0.28, 0, 0.28, 0.56):
                box(0, i, 0.551, 0.875, 0.155, 0.041, "oak")
            box(0, 0, 1.091, 0.791, 1.222, 1.032, "alloy", 0.028, b=0.041)
            box(0, -0.622, 1.314, 0.412, 0.043, 0.229, "chalk", 0.014)
            for i in (-0.107, 0, 0.092):
                box(i, -0.651, 1.311, 0.044, 0.027, 0.144, "ink")
            for i in (-0.35, 0.35):
                box(0, i, 1.096, 0.821, 0.092, 1.049, "orange", 0.018)
            for i in (-0.225, 0.225):
                box(i, -0.632, 0.852, 0.055, 0.031, 0.374, "iron")
# Redundant equipment in the side utility bays appears one level at a time.
for level in range(6):
    with group("Relay" + str(level)):
        x = -5.641
        with locate(x, 1.68 - level * 0.354):
            box(0, 0, 1.098, 0.318, 0.311, 0.532, "trim", 0.034, b=0.026)
            box(0, 0, 1.384, 0.301, 0.292, 0.064, "orange", 0.019)
            box(0.165, 0, 1.23, 0.028, 0.191, 0.054, "lemon")
    with group("Valve" + str(level)):
        with locate(4.69 + level * 0.255, 1.89):
            cylinder(0, 0, 1.09, 0.106, 1.46, "steel", 12)
            cylinder(0, 0, 1.58, 0.115, 0.138, "aqua", 12)
            cylinder(0, 0, 1.85, 0.108, 0.093, "shell", 12)
            pipe((0, 0, 1.88), (0, 0.26, 1.88), 0.049, "ice", 8)
assemble()
bpy.ops.export_scene.gltf(
    filepath=str(temp / "hall-source.glb"),
    export_format="GLB",
    export_vertex_color="ACTIVE",
    export_normals=True,
    export_yup=True,
    export_animations=False,
    export_tangents=False,
    export_extras=False,
    export_texcoords=False,
)
for obj in bpy.context.scene.objects:
    if obj.name.startswith(("Scaffold", "Freight", "Relay", "Valve")):
        obj.hide_render = True
        obj.hide_set(True)
scene = studio(temp / "hall", (0, 0, 1.32), (0.455, -1, 0.615), 15.45, 1136, 652, 10)
for count in (0, 1, 2, 3, 4):
    for obj in scene.objects:
        if obj.name.startswith("Pod"):
            obj.hide_render = int(obj.name[3]) >= count
    scene.render.filepath = str(temp / ("hall-" + str(count) + ".png"))
    bpy.ops.render.render(write_still=True)
