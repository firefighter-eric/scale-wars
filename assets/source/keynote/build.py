"""Small press auditorium. The flat screen receives a live canvas texture in the client."""

import sys
from pathlib import Path
from math import sin, cos, pi, atan
from mathutils import Vector
import bpy

source = Path(__file__).resolve().parent
sys.path.insert(0, str(source.parent / "campus"))
sys.dont_write_bytecode = True
from geometry import box, cylinder, mesh, group, locate, pipe, mark, assemble
from studio import studio

out = source.parents[2] / ".cache" / "art"
out.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)


def bead(x, y, z, a, b, c, color, n=14, m=9):
    points = []
    faces = []
    for j in range(m + 1):
        t = pi * (j / m - 0.5)
        for i in range(n):
            angle = 2 * pi * i / n
            points.append(
                (
                    x + a * cos(angle) * cos(t),
                    y + b * sin(angle) * cos(t),
                    z + c * sin(t),
                )
            )
            if j:
                k = (j - 1) * n + i
                l = (j - 1) * n + (i + 1) % n
                faces.append((k, l, l + n, k + n))
    mesh(points, faces, color, finish="Glaze")


# Soft-corner carrying case, smoked floor, wood rostrum, steps, and small metal trim.
with group("Theatre"):
    for z, w, d, h, c in [
        (-0.29, 9.83, 5.19, 0.24, "ink"),
        (-0.14, 9.98, 5.32, 0.18, "slate"),
        (-0.046, 10.02, 5.36, 0.08, "shell"),
        (0.049, 9.99, 5.32, 0.129, "dark"),
    ]:
        box(0, 0, z, w, d, h, c, 0.51, b=0.036)
    for i in [-1, 1]:
        for j in range(6):
            x = i * (4.15 - j * 0.19)
            box(x, -2.669, -0.13, 0.103, 0.031, 0.062, "steel", 0.013)
        for x in [-3.95, 3.95]:
            cylinder(x, 1.99 * i, -0.463, 0.224, 0.134, "midnight", 16)
    box(0, 0.715, 0.32, 9.73, 3.58, 0.42, "iron", 0.37, b=0.075)
    box(0, 0.715, 0.568, 9.68, 3.58, 0.072, "trim", 0.34, b=0.019)
    for i in range(11):
        box(
            (i - 5) * 0.839,
            0.686,
            0.616,
            0.826,
            3.359,
            0.045,
            "deck" if i % 3 else "table",
            0.02,
            b=0.008,
        )
    for i in range(3):
        box(
            1.263,
            -1.462 + 0.18 * i,
            0.214 + i * 0.124,
            3.01,
            0.438,
            0.165,
            "slate",
            0.07,
            b=0.022,
        )
        box(
            1.263,
            -1.462 + 0.18 * i,
            0.302 + i * 0.124,
            3.019,
            0.448,
            0.034,
            "shell",
            0.058,
        )
    box(0, 1.925, 2.639, 7.58, 0.343, 4.112, "slate", 0.086, b=0.063)
    box(0, 1.747, 2.682, 7.437, 0.074, 3.934, "midnight", 0.033, b=0.025)
    for i in [-1, 1]:
        # Acoustic fins with staggered luminous strips and a twin driver array.
        for j in range(3):
            x = i * (3.932 + 0.33 * j)
            h = 3.737 - 0.292 * j
            y = 1.839 - 0.21 * j
            box(x, y, 0.63 + h / 2, 0.265, 0.47, h, "iron", 0.084, b=0.039)
            box(
                x,
                y - 0.24,
                0.644 + h / 2,
                0.106,
                0.066,
                h - 0.246,
                "lamp" if j == 1 else "blue",
                0.026,
            )
            box(x, y, h + 0.65, 0.228, 0.411, 0.053, "light", 0.036)
        x = i * 4.06
        with locate(x, 0.14, 0.646, -0.15 * i):
            box(0, 0, 0.737, 0.848, 0.733, 1.48, "midnight", 0.13, b=0.065)
            box(0, -0.371, 0.739, 0.736, 0.071, 1.353, "slate", 0.024, b=0.02)
            for z, r in [(0.424, 0.311), (1.04, 0.245)]:
                for k, (c, s) in enumerate(
                    [("ink", 1), ("alloy", 0.85), ("dark", 0.71), ("midnight", 0.45)]
                ):
                    y = -0.403 - k * 0.043
                    pipe((0, y, z), (0, y - 0.051, z), r * s, c, 32)
                bead(0, -0.59, z, 0.1, 0.052, 0.1, "steel")
            box(0.21, -0.42, 1.334, 0.144, 0.023, 0.045, "cyan", 0.011)
    # Overhead truss with alternating braces and theatre housings.
    for x in [-3.65, 3.65]:
        for y in [1.05, 1.44]:
            pipe((x, y, 0.7), (x, y, 4.88), 0.058, "steel", 12)
        for i in range(11):
            z = 0.743 + i * 0.376
            pipe(
                (x, 1.05 + (i % 2) * 0.39, z),
                (x, 1.44 - (i % 2) * 0.39, z + 0.376),
                0.042,
                "alloy",
                9,
            )
    for y, z in [(1.05, 4.89), (1.45, 4.89), (1.25, 5.17)]:
        pipe((-3.84, y, z), (3.84, y, z), 0.056, "alloy", 12)
    for i in range(20):
        x = -3.82 + i * 0.382
        pipe((x, 1.05, 4.89), (x + 0.191, 1.25, 5.17), 0.034, "steel", 8)
        pipe((x + 0.191, 1.25, 5.17), (x + 0.382, 1.05, 4.89), 0.034, "steel", 8)

with group("Cue"):
    for s in [-1, 1]:
        box(s * 3.695, 1.69, 2.698, 0.04, 0.018, 3.771, "cyan")
        box(0, 1.686, 2.682 + s * 1.902, 7.31, 0.024, 0.052, "cyan")
        box(4.918 * s, -0.51, -0.13, 0.09, 2.785, 0.042, "aqua", 0.017)
    box(0, -2.666, -0.103, 4.806, 0.041, 0.049, "cyan", 0.015)
    box(0, -1.082, 0.495, 8.98, 0.042, 0.046, "cyan", 0.014)
    for i in [-1, 1]:
        for j in range(5):
            box(
                i * (3.09 + j * 0.282), -1.082, 0.29, 0.189, 0.043, 0.065, "aqua", 0.012
            )

for n, x in enumerate([-3.02, -1.18, 1.18, 3.02]):
    pivot = (x, 1.063, 4.863)
    with group("Spot" + str(n), pivot), locate(*pivot):
        pipe((0, 0, 0.03), (0, -0.114, -0.16), 0.091, "ink", 12)
        direction = Vector((-x * 0.098, -0.68, -0.68)).normalized()
        center = Vector((0, -0.021, -0.089))
        for tone, r, length, span in [
            ("dark", 0.223, 0, 0.37),
            ("steel", 0.237, 0.312, 0.089),
            ("light", 0.189, 0.4, 0.022),
        ]:
            pipe(
                center + direction * length,
                center + direction * (length + span),
                r,
                tone,
                22,
            )

# Speaker station. The visiting researcher and resident host share the same stance.
with group("Theatre"):
    with locate(-1.73, 0.1, 0.634):
        for s in [-1, 1]:
            pipe((s * 0.222, 0, 0.119), (s * 0.216, 0, 0.697), 0.15, "ink", 14)
            box(s * 0.222, -0.046, 0.089, 0.312, 0.349, 0.164, "dark", 0.103, b=0.046)
        box(0, -0.651, 0.537, 1.96, 0.392, 1.061, "iron", 0.14, b=0.044)
        box(0, -0.853, 0.563, 1.75, 0.041, 0.85, "midnight", 0.017)
        mark(0, -0.884, 0.568, 0.853)
        for s in [-1, 1]:
            for x in [0.642, 0.741]:
                box(x * s, -0.896, 0.582, 0.041, 0.019, 0.635, "aqua")
        box(0, -0.647, 1.088, 2.137, 0.538, 0.102, "chalk", 0.106, b=0.029)
        box(0, -0.646, 1.154, 2.105, 0.492, 0.042, "steel", 0.085, b=0.018)
        pipe((0.657, -0.595, 1.163), (0.657, -0.578, 1.441), 0.036, "ink", 10)
        pipe((0.657, -0.578, 1.441), (0.384, -0.429, 1.642), 0.033, "ink", 10)
        pipe((0.48, -0.48, 1.562), (0.338, -0.401, 1.677), 0.067, "dark", 12)
        # Manuscript, water glass and small confidence screen.
        box(-0.158, -0.64, 1.195, 0.684, 0.358, 0.031, "chalk", 0.018)
        cylinder(-0.784, -0.596, 1.333, 0.125, 0.301, "bay", 18)
        cylinder(-0.784, -0.596, 1.477, 0.127, 0.045, "foam", 18)
        cylinder(-0.784, -0.596, 1.53, 0.082, 0.073, "chalk", 18)
    with locate(1.73, 0.104, 0.644, 0.19):
        box(0, 0, 0.088, 1.01, 0.542, 0.16, "slate", 0.134, b=0.048)
        pipe((0, 0, 0.107), (0, 0, 0.54), 0.057, "ink", 10)
        box(0, 0, 0.721, 1.02, 0.135, 0.57, "ink", 0.066, b=0.033)
        box(0, -0.079, 0.726, 0.92, 0.024, 0.464, "bay")
        for j in range(4):
            box(
                -0.098 * (j % 2),
                -0.101,
                0.843 - 0.077 * j,
                0.72 - 0.193 * (j % 2),
                0.016,
                0.027,
                "ice" if not j else "aqua",
            )

with group("Host"), locate(-1.73, 0.1, 1.73):
    box(0, 0, -0.039, 1.209, 0.666, 1.035, "blue", 0.295, b=0.169)
    for s in [-1, 1]:
        bead(s * 0.557, -0.029, 0.006, 0.246, 0.318, 0.41, "blue")
    cylinder(0, 0, 0.55, 0.218, 0.369, "dca07c", 22)
    box(0, -0.331, 0.169, 0.283, 0.031, 0.483, "chalk", 0.012)
    box(0.305, -0.332, 0.147, 0.151, 0.023, 0.18, "amber", 0.01)
with group("HostFace", (-1.73, 0.1, 2.235)), locate(-1.73, 0.1, 2.235):
    bead(0, 0, 0.446, 0.589, 0.53, 0.631, "f1b489", 26, 18)
    bead(0, 0.092, 0.787, 0.637, 0.514, 0.424, "302e3a", 26, 16)
    bead(-0.283, -0.186, 0.923, 0.434, 0.354, 0.246, "3b3847", 20, 11)
    for s in [-1, 1]:
        bead(s * 0.552, 0.023, 0.414, 0.108, 0.091, 0.147, "eaa27b")
        bead(s * 0.211, -0.508, 0.449, 0.051, 0.028, 0.082, "ink")
        bead(s * 0.214, -0.478, 0.606, 0.134, 0.032, 0.026, "463130")
        bead(s * 0.274, -0.466, 0.321, 0.091, 0.021, 0.043, "ea8d76")
        bead(s * 0.479, -0.128, 0.733, 0.135, 0.291, 0.182, "302e3a")
    for i in range(8):
        t = i / 8
        line = lambda v: (0.26 * v - 0.13, -0.506, 0.232 + 0.042 * (2 * v - 1) ** 2)
        pipe(line(t), line(t + 0.125), 0.015, "854d47", 8)


# A short tier of seated attendees, two people taking notes and an unmanned broadcast camera.
with group("Theatre"):
    for idx in range(9):
        x = (idx - 4) * 0.921 - 0.238
        y = -2.114 - (idx % 2) * 0.04
        suit = [
            "rust",
            "steel",
            "plum",
            "teal",
            "blue",
            "violet",
            "yellow",
            "slate",
            "pine",
        ][idx]
        suit = {"plum": "875571", "yellow": "d79b47"}.get(suit, suit)
        hair = [
            "302929",
            "75431d",
            "484148",
            "373745",
            "5b3637",
            "d69c56",
            "3c434d",
            "202337",
            "582d20",
        ][idx]
        skin = [
            "f1b591",
            "a6634e",
            "e1ab80",
            "8d5148",
            "fcc076",
            "f3ae73",
            "925242",
            "f4af93",
            "dfa184",
        ][idx]
        with locate(x, y, 0.132, pi + atan(x / 3.72) * 0.59):
            box(0, 0, 0.27, 0.747, 0.624, 0.234, "dark", 0.089, b=0.076)
            box(0, 0.254, 0.506, 0.718, 0.143, 0.602, "solar", 0.063, b=0.049)
            for s in [-1, 1]:
                cylinder(s * 0.235, 0, 0.124, 0.046, 0.277, "alloy", 9)
                box(s * 0.286, -0.071, 0.571, 0.183, 0.377, 0.212, suit, 0.082, b=0.059)
            box(0, 0, 0.572, 0.527, 0.352, 0.489, suit, 0.147, b=0.117)
            bead(0, 0, 0.952, 0.279, 0.278, 0.291, skin)
            bead(0, 0.044, 1.061, 0.298, 0.284, 0.243, hair)
            if idx in [0, 4, 7]:
                bead(0, 0.18, 1.286, 0.14, 0.141, 0.118, hair)
                bead(0, 0.234, 0.94, 0.228, 0.118, 0.157, hair)
            elif idx in [3, 6]:
                bead(0, 0.072, 1.226, 0.187, 0.192, 0.13, hair)
            else:
                bead(0.129, 0.064, 1.194, 0.186, 0.201, 0.104, hair)
            if idx in [1, 5]:
                box(0, -0.285, 0.557, 0.572, 0.263, 0.044, "chalk", 0.026)
                box(0.057, -0.385, 0.731, 0.454, 0.032, 0.334, "iron", 0.014)
                box(0.057, -0.358, 0.731, 0.402, 0.018, 0.277, "pane")
            box(0, 0.341, 0.595, 0.157, 0.025, 0.058, "trim", 0.009)
    with locate(4.257, -2.067, 0.12, 0.604):
        for i in range(3):
            a = pi * 2 * i / 3
            pipe((0.414 * cos(a), 0.414 * sin(a), 0), (0, 0, 1.059), 0.038, "alloy", 9)
        box(0, 0, 1.239, 0.446, 0.58, 0.393, "midnight", 0.078, b=0.05)
        box(0, -0.312, 1.22, 0.328, 0.065, 0.207, "bay", 0.021)
        box(0, 0, 1.469, 0.243, 0.285, 0.064, "alloy", 0.023)
        pipe((0, 0.199, 1.249), (0, 0.485, 1.249), 0.155, "iron", 16)
        pipe((0, 0.389, 1.249), (0, 0.52, 1.249), 0.163, "dark", 16)
        bead(0.121, -0.311, 1.381, 0.027, 0.028, 0.024, "sun", 9, 6)

# This screen art is only visible in the baked fallback.
with group("ScreenPrint"):
    mark(0.988, 1.66, 2.791, 2.526)
    for k in range(13):
        x = -3.319 + 0.218 * k
        h = 0.24 + 1.38 * (0.76 + 0.75 * sin(k * 0.639 - 1.79))
        box(x, 1.68, 2.796, 0.133, 0.028, h, "teal" if k % 3 else "cyan")
    for i in range(5):
        box(
            2.484 + 0.21 * i,
            1.687,
            2.77,
            0.109,
            0.037,
            0.43 + 1.141 * sin(i * 0.72),
            "aqua",
        )
assemble()
for obj in bpy.context.scene.objects:
    if obj.name.endswith("_Glaze"):
        obj.data.polygons.foreach_set("use_smooth", [True] * len(obj.data.polygons))
    obj.select_set(not obj.name.startswith("ScreenPrint"))
bpy.ops.export_scene.gltf(
    filepath=str(out / "keynote-source.glb"),
    export_format="GLB",
    use_selection=True,
    export_vertex_color="ACTIVE",
    export_normals=True,
    export_yup=True,
    export_animations=False,
    export_tangents=False,
    export_extras=False,
    export_texcoords=False,
)
scene = studio(out / "keynote", (0, 0, 2.13), (0.258, -1, 0.307), 12.54, 1072, 664, 18)
scene.render.filepath = str(out / "keynote-1.png")
bpy.ops.render.render(write_still=True)
