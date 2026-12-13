"""A spiral-bound calendar and a brass clock, modelled flat and folded into place."""

from math import sin, cos, radians, pi
from pathlib import Path
import sys
import bpy

source = Path(__file__).resolve().parent
sys.dont_write_bytecode = True
sys.path.insert(0, str(source.parent / "campus"))
from geometry import group, locate, box, pipe, cylinder, assemble, materials
from studio import studio

out = source.parents[2] / ".cache" / "art"
out.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)

with group("Pages"):
    box(0, 1.27, -0.07, 3.25, 2.62, 0.21, "teal", 0.19, b=0.05)
    for i in range(5):
        box(
            0,
            1.32,
            0.048 + i * 0.035,
            3.07,
            2.32,
            0.036,
            "chalk" if i % 2 == 0 else "trim",
            0.12,
            b=0.008,
        )
    box(0, 2.221, 0.226, 3.1, 0.566, 0.084, "209682", 0.08, b=0.016)
    # The small grid echoes the four quarters in the interactive panel.
    for j in range(3):
        for i in range(4):
            c = "61b4ab" if i == 3 else "8da7c2"
            if (j, i) == (1, 2):
                c = "flag"
            x, y = (i - 1.5) * 0.665, 1.56 - j * 0.486
            box(x, y, 0.232, 0.49, 0.34, 0.081, c, 0.073, b=0.022)
            if c == "flag":
                pipe(
                    (x - 0.145, y, 0.29),
                    (x - 0.033, y - 0.076, 0.29),
                    0.039,
                    "chalk",
                    12,
                )
                pipe(
                    (x - 0.058, y - 0.072, 0.29),
                    (x + 0.134, y + 0.084, 0.29),
                    0.04,
                    "chalk",
                    12,
                )
    for x in [-1.18, -0.84, 0.84, 1.18]:
        cylinder(x, 2.269, 0.272, 0.118, 0.022, "ink", 24)

        def point(i):
            a = i * pi / 24
            return x, 2.523 + 0.3 * sin(a), 0.009 + 0.297 * cos(a)

        for i in range(48):
            pipe(point(i), point(i + 1), 0.049, "gold", 12)
    for i in range(3):
        box((i - 1) * 0.185, 2.24, 0.271, 0.111, 0.111, 0.022, "cyan", 0.053)

with group("Back"):
    box(0, 1.27, -0.05, 3.25, 2.61, 0.16, "fir", 0.18, b=0.041)

with group("Base"):
    box(-0.64, 0.174, 0.029, 3.33, 1.667, 0.188, "teal", 0.116, b=0.041)
    for i in (-1, 1):
        with locate(1.174 + i * 0.46, -0.707, 0, -i * 0.191):
            box(0, 0, 0.176, 0.25, 0.511, 0.36, "cedar", 0.1, b=0.065)
            box(0, 0, 0.062, 0.272, 0.519, 0.106, "gold", 0.1, b=0.024)

with group("Clock"):
    for z, r, h, c in [
        (-0.169, 0.887, 0.402, "rust"),
        (-0.034, 0.98, 0.37, "orange"),
        (0.155, 0.972, 0.154, "gold"),
        (0.215, 0.89, 0.093, "cedar"),
        (0.273, 0.836, 0.062, "warm"),
        (0.292, 0.784, 0.032, "fff5d7"),
    ]:
        cylinder(0, 0, z, r, h, c, 64, bevel=0.021)
    for i in range(12):
        with locate(0, 0, 0, i * pi / 6):
            box(
                0,
                0.696,
                0.331,
                0.061,
                0.141 if i % 3 == 0 else 0.077,
                0.06,
                "sun" if i % 3 else "dark",
                0.022,
                b=0.015,
            )
    for angle, length, z, c, w in [
        (54, 0.415, 0.348, "dark", 0.102),
        (-63, 0.596, 0.379, "dark", 0.078),
        (-162, 0.683, 0.41, "red", 0.037),
    ]:
        with locate(0, 0, 0, radians(angle)):
            box(
                0,
                (length - 0.099) * 0.5,
                z,
                w,
                length + 0.099,
                0.046,
                c,
                w * 0.456,
                b=0.011,
            )
    cylinder(0, 0, 0.421, 0.107, 0.138, "flag", 24, bevel=0.02)
    cylinder(0, 0, 0.499, 0.058, 0.046, "lemon", 24, bevel=0.012)
    pipe((0, 0.9, 0), (0, 1.1, 0), 0.083, "cedar", 18)
    pipe((0, 1.01, 0), (0, 1.149, 0), 0.193, "gold", 24)

assemble()
for obj in bpy.context.scene.objects:
    if obj.name.startswith("Pages"):
        obj.location = (-0.64, -0.455, 0.067)
        obj.rotation_euler.x = radians(75)
    if obj.name.startswith("Back"):
        obj.location = (-0.64, 0.845, 0.061)
        obj.rotation_euler.x = radians(105)
    if obj.name.startswith("Clock"):
        obj.location = (1.175, -0.702, 1.056)
        obj.rotation_euler = (radians(78), 0, radians(29))
materials["Matte"].node_tree.nodes.get("Principled BSDF").inputs[
    "Roughness"
].default_value = 0.433
scene = studio(
    out / "calendar-1", (-0.127, -0.1, 1.252), (0.45, -1, 0.418), 5.342, 688, 512, 20
)
bpy.ops.render.render(write_still=True)
