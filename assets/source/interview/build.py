"""Window seat overlooking the bay. Same desktop and lens for all eighteen experts."""

from math import sin, cos, pi
from random import Random
from pathlib import Path
import sys
import bpy

source = Path(__file__).resolve().parent
sys.dont_write_bytecode = True
sys.path.insert(0, str(source.parent / "campus"))
from geometry import group, locate, box, cylinder, pipe, mark, assemble, mesh, blob, TAU
from studio import studio
from mathutils import Vector

temp = source.parents[2] / ".cache" / "art"
temp.mkdir(exist_ok=True, parents=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
rng = Random(1570)


def pigment_panel(coords, colors):
    from geometry import parts, rgb, transform, layer

    points, faces, tones = parts[(layer, "Matte")]
    i = len(points)
    points.extend(transform(point) for point in coords)
    faces.append((i, i + 1, i + 2, i + 3))
    tones.extend(rgb(c) for c in colors)


def leaf(x, y, z, angle, length, spread, width, color):
    root = Vector((x, y, z))
    axis = Vector((cos(angle), sin(angle), 0))
    side = Vector((-sin(angle), cos(angle), 0))
    verts = []
    faces = []
    for i in range(9):
        t = i / 8
        s = sin(pi * (t**1.5)) ** 0.68
        center = (
            root
            + axis * spread * t**1.55
            + Vector((0, 0, length * (t + 0.32 * sin(pi * t))))
        )
        for j in (-1, 0, 1):
            verts.append(
                center + side * j * width * s + Vector((0, 0, -0.04 * abs(j) * s))
            )
        if i:
            for j in [0, 1]:
                a = (i - 1) * 3 + j
                faces.extend([(a, a + 3, a + 4, a + 1), (a + 1, a + 4, a + 3, a)])
    mesh(verts, faces, color)


with group("Window"):
    pigment_panel(
        [(-4, 7, -1), (4, 7, -1), (4, 7, 3), (-4, 7, 3)],
        ["edf5c5", "e4f6d0", "60cce5", "70afe7"],
    )
    # The far bank seen through the panes.
    for x in range(12):
        i = x * 0.46 - 2.61
        h = rng.uniform(0.32, 0.732)
        blob(
            i,
            6.5,
            rng.uniform(-0.11, 0.04),
            0.614,
            0.12,
            h,
            rng.choice(["669fa3", "86b6b9", "448c91"]),
            9,
        )
    box(0, 5.51, -0.513, 7.8, 0.12, 1.12, "59afbc")
    for i in range(28):
        box(
            rng.uniform(-2.4, 2.4),
            5.49,
            rng.uniform(-0.31, 0.01),
            rng.uniform(0.044, 0.317),
            0.115,
            0.009,
            "b5ecda",
        )
    for i in range(19):
        z = rng.uniform(0.11, 0.414)
        x = 1.254 - 0.185 * i
        box(x, 4.91, z * 0.5, 0.151, 0.135, z, "5c859a" if i % 2 else "adc9cf", 0.009)
        if i % 3 == 0:
            box(x, 4.915, z + 0.035, 0.095, 0.076, 0.096, "83b8cd", 0.012)
        for k in range(2):
            for j in range(int(z / 0.081)):
                box(
                    x + (0.036 if k else -0.036),
                    4.839,
                    0.067 + 0.077 * j,
                    0.04,
                    0.02,
                    0.026,
                    "d7e8d3" if j % 3 else "7289a4",
                )
    for axis in [-1.827, -1.085]:
        for s in [-1, 1]:
            box(axis + s * 0.075, 4.15, 0.452, 0.043, 0.14, 1.20, "c7583e")
        for z in (0.307, 0.58, 0.811):
            box(axis, 4.15, z, 0.155, 0.08, 0.045, "c7583e")
    box(-1.82, 4.15, 0.284, 2.859, 0.136, 0.067, "944735")

    def wire(i):
        t = i / 8 - 2
        height = 0.418 + 0.58 * (t * t if abs(t) <= 1 else (2 - abs(t)) ** 2)
        return -1.456 + 0.371 * t, 4.12, height

    for i in range(32):
        pipe(wire(i), wire(i + 1), 0.012, "c26947", 8)
        if i % 2:
            pipe(wire(i), (wire(i)[0], 4.122, 0.30), 0.007, "aa654b", 6)
    for x in (-2.283, -0.912, 0.602, 1.907):
        box(x, 2.061, 1.225, 0.079, 0.135, 3.61, "slate", 0.012)
        box(x - 0.033, 1.989, 1.211, 0.014, 0.039, 3.627, "trim", 0.003)
    box(-0.38, 2.08, -0.39, 5.155, 0.26, 1.153, "cedar")
    box(-0.38, 1.986, 0.217, 5.213, 0.398, 0.109, "oak", 0.016, b=0.013)
    box(-0.38, 1.965, 2.363, 5.194, 0.213, 0.231, "iron", 0.021)
    for i in range(5):
        box(
            -0.38,
            1.886,
            2.171 - i * 0.086,
            5.208,
            0.185,
            0.058,
            "c9a784",
            0.007,
            b=0.007,
        )
    for x in (-1.833, 0.361):
        pipe((x, 1.88, 2.368), (x, 1.882, 1.787), 0.013, "cedar", 9)
    for z in (1.831, 1.751, 1.667, 1.586, 1.52, 1.449, 1.38):
        cylinder(-1.89, 1.765, z, 0.017, 0.064, "warm", 10)
    cylinder(-1.89, 1.765, 1.31, 0.033, 0.092, "oak", 10)
    # Slatted window pillar, upholstered chair and open shelf.
    box(1.755, 1.64, 1.127, 1.51, 0.43, 3.326, "203847", 0.044)
    for x in (1.025, 2.295):
        box(x, 1.359, 1.188, 0.116, 0.752, 3.45, "walnut", 0.021)
        box(x, 1.001, 1.124, 0.078, 0.066, 3.314, "oak", 0.01)
    for z in (0.381, 1.167, 1.949, 2.386):
        box(1.663, 1.228, z, 1.208, 0.53, 0.081, "cedar", 0.017, b=0.013)
        box(1.663, 0.973, z + 0.005, 1.208, 0.052, 0.044, "oak", 0.012)
    for i in range(8):
        x = 1.159 + i * 0.138
        size = 0.411 + rng.uniform(0.033, 0.209)
        box(
            x,
            1.209,
            0.424 + size * 0.5,
            0.129,
            0.321,
            size,
            [
                "slate",
                "417d82",
                "5ca599",
                "e4b878",
                "e47f45",
                "teal",
                "shell",
                "violet",
            ][i],
            0.016,
            b=0.014,
        )
        box(x, 1.042, 0.497, 0.098, 0.019, 0.029, "warm")
        box(x, 1.043, size + 0.311, 0.061, 0.018, 0.071, "shell")
    box(1.627, 1.182, 1.514, 0.865, 0.136, 0.586, "gold", 0.031, b=0.019)
    box(1.627, 1.108, 1.516, 0.813, 0.045, 0.526, "teal", 0.017)
    # A framed harbour sunset above the books.
    pipe((1.733, 1.07, 1.577), (1.733, 1.088, 1.577), 0.133, "lemon", 24)
    box(1.627, 1.068, 1.417, 0.799, 0.021, 0.286, "bay")
    box(1.68, 1.052, 1.536, 0.288, 0.01, 0.027, "warm")
    box(1.757, 1.052, 1.48, 0.171, 0.01, 0.019, "gold")
    for z, w, c in [
        (2.054, 0.614, "ink"),
        (2.152, 0.707, "teal"),
        (2.25, 0.627, "oak"),
    ]:
        box(1.548, 1.19, z, w, 0.292, 0.093, c, 0.016, b=0.011)
        box(1.545, 1.04, z, w - 0.05, 0.039, 0.062, "shell", 0.008)
    box(0, 0.491, 0.304, 1.622, 0.309, 1.483, "midnight", 0.113, b=0.125)
    box(0, 0.387, 0.323, 1.589, 0.344, 1.511, "slate", 0.125, b=0.119)
    for i in [-1, 1]:
        box(i * 0.716, 0.349, 0.279, 0.235, 0.345, 1.358, "iron", 0.107, b=0.115)
    box(-1.628, 1.31, -0.066, 1.251, 1.216, 0.135, "oak", 0.041, b=0.029)
    box(-1.628, 1.31, -0.553, 1.194, 1.115, 0.916, "walnut", 0.041, b=0.014)
    for i in range(2):
        box(
            -1.628,
            0.745,
            -0.344 - 0.387 * i,
            1.095,
            0.05,
            0.325,
            "cedar",
            0.022,
            b=0.015,
        )
        box(
            -1.628,
            0.69,
            -0.346 - 0.387 * i,
            0.283,
            0.071,
            0.058,
            "gold",
            0.017,
            b=0.009,
        )
    # Foliage sits behind the desk, clear of every hairstyle.
    cylinder(-1.735, 1.161, 0.036, 0.216, 0.074, "flag", 32, bevel=0.019)
    cylinder(-1.735, 1.163, 0.25, 0.29, 0.386, "shell", 36, bevel=0.051, taper=1.124)
    cylinder(-1.735, 1.163, 0.462, 0.331, 0.106, "chalk", 36, bevel=0.028)
    cylinder(-1.735, 1.163, 0.515, 0.26, 0.021, "walnut", 36)
    for i in range(15):
        a = i * TAU / 15
        leaf(
            -1.735,
            1.163,
            0.513,
            a,
            rng.uniform(0.245, 0.86),
            rng.uniform(0.274, 0.608),
            rng.uniform(0.083, 0.154),
            rng.choice(["fir", "28765b", "4c9c6f", "99c968", "449e8d"]),
        )
    for i in range(7):
        leaf(
            -1.735,
            1.16,
            0.545,
            i * TAU / 7,
            rng.uniform(0.61, 0.94),
            rng.uniform(0.119, 0.304),
            0.093,
            rng.choice(["mint", "248965", "73b05d"]),
        )

with group("ShelfLight"):
    for z in (1.117, 1.9, 2.342):
        box(1.626, 1.08, z, 1.053, 0.069, 0.018, "lemon", 0.022)

with group("Desk"):
    box(0, -1.581, -0.145, 5.051, 2.254, 0.212, "b37c55", 0.091, b=0.043)
    box(0, -2.6, -0.619, 5.018, 0.214, 0.886, "94623e", 0.032, b=0.011)
    for i in range(21):
        box(
            -2.302 + i * 0.232,
            -2.713,
            -0.53,
            0.159,
            0.11,
            0.571,
            "c98f5e",
            0.018,
            b=0.016,
        )
    # Felt desk mat, notebook, pen, laptop and a mug.
    box(0, -1.557, -0.024, 2.903, 1.822, 0.037, "255952", 0.161, b=0.011)
    box(0, -1.557, -0.009, 2.848, 1.771, 0.024, "28765f", 0.141, b=0.011)
    with locate(-0.429, -1.832, 0, 0.093):
        box(0, 0, 0.054, 1.218, 0.782, 0.092, "c76b45", 0.04, b=0.014)
        for side in (-1, 1):
            box(0.301 * side, 0, 0.118, 0.589, 0.742, 0.081, "ffe9bd", 0.029, b=0.014)
            for i in range(6):
                box(
                    0.303 * side,
                    0.235 - i * 0.1,
                    0.161,
                    0.439 if i != 4 else 0.208,
                    0.018,
                    0.004,
                    "99aaae",
                    0.009,
                )
        pipe((-0.483, -0.407, 0.202), (-0.158, 0.266, 0.202), 0.037, "slate", 12)
        pipe((-0.158, 0.266, 0.202), (-0.118, 0.34, 0.202), 0.038, "gold", 12, 0.18)
    with locate(1.056, -1.17, 0, -0.156):
        box(0, 0, 0.066, 1.48, 1.061, 0.123, "alloy", 0.068, b=0.023)
        box(0, 0.176, 0.131, 1.32, 0.569, 0.022, "ink", 0.039, b=0.007)
        for i in range(11):
            for j in range(4):
                box(
                    -0.588 + i * 0.117,
                    0.371 - j * 0.13,
                    0.148,
                    0.095,
                    0.092,
                    0.026,
                    "iron",
                    0.014,
                )
        box(0, -0.269, 0.133, 0.534, 0.248, 0.018, "steel", 0.029)
        box(0, -0.502, 0.513, 1.489, 0.088, 0.89, "445872", 0.035, b=0.028)
        box(0, -0.555, 0.515, 1.428, 0.034, 0.817, "526d85", 0.011, b=0.013)
        mark(0, -0.579, 0.524, 0.276, "cyan")
        cylinder(0.697, -0.576, 0.112, 0.023, 0.022, "mint", 10)
    with locate(-1.409, -1.272):
        cylinder(0, 0, -0.003, 0.353, 0.078, "walnut", 32, bevel=0.011)
        cylinder(0, 0, 0.291, 0.265, 0.532, "a15c36", 36, bevel=0.045)
        cylinder(0, 0, 0.314, 0.263, 0.472, "orange", 36, bevel=0.015)
        cylinder(0, 0, 0.568, 0.27, 0.046, "warm", 36, bevel=0.014)
        cylinder(0, 0, 0.592, 0.229, 0.015, "5c3022", 36)

        def handle(i):
            a = pi * (i / 14 - 0.5)
            return -0.193 - 0.207 * cos(a), 0, 0.304 + 0.185 * sin(a)

        for i in range(14):
            pipe(handle(i), handle(i + 1), 0.04, "orange", 10)

assemble()
bpy.ops.export_scene.gltf(
    filepath=str(temp / "interview-source.glb"),
    export_format="GLB",
    export_vertex_color="ACTIVE",
    export_normals=True,
    export_yup=True,
    export_animations=False,
    export_tangents=False,
    export_extras=False,
    export_texcoords=False,
)
scene = studio(temp / "interview", (0, 0, 0.91), (0, -1, 0.145), 4.22, 844, 648, 20)
for i in range(2):
    for obj in scene.objects:
        if obj.type == "MESH":
            obj.hide_render = obj.name.startswith("Desk") != (i == 1)
    scene.render.filepath = str(temp / ("interview-" + str(i + 1) + ".png"))
    bpy.ops.render.render(write_still=True)
