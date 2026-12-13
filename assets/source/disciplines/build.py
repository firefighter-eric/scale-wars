"""Research collectibles. Miniature physical exhibits on a luminous pedestal."""

import sys
from contextlib import nullcontext
from pathlib import Path
from math import sin, cos, pi
import bpy
from mathutils import Vector, Euler

source = Path(__file__).resolve().parent
sys.path.insert(0, str(source.parent / "campus"))
sys.dont_write_bytecode = True
from geometry import (
    cylinder,
    box,
    annulus,
    pipe,
    mesh,
    locate,
    group,
    assemble,
    mark,
    transform,
)
from studio import studio

temp = source.parents[2] / ".cache" / "art"
temp.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
tau = 2 * pi
live = "--prototypes" in sys.argv


def joint(name, pivot=(0, 0, 0)):
    # Preserve the poster geometry exactly. Moving parts have true local origins in live models.
    if not live:
        return nullcontext()
    return group(f"Exhibit{index}Part{name}", transform(pivot))


def ball(x, y, z, r, c, shape=(1, 1, 1)):
    v = []
    f = []
    n = 24
    for j in range(15):
        a = (j / 14 - 0.5) * pi
        for i in range(n):
            b = tau * i / n
            v.append(
                (
                    x + cos(b) * cos(a) * r * shape[0],
                    y + sin(b) * cos(a) * r * shape[1],
                    z + sin(a) * r * shape[2],
                )
            )
            if j:
                k = (j - 1) * n + i
                m = (j - 1) * n + (i + 1) % n
                f.append((k, m, m + n, k + n))
    mesh(v, f, c, finish="Glaze")


def badge(points, y, depth, c):
    n = len(points)
    v = [(x, y + offset, z) for offset in (-depth / 2, depth / 2) for x, z in points]
    f = [tuple(range(n)), tuple(reversed(range(n, 2 * n)))]
    if (
        sum(x * w - z * u for (x, z), (u, w) in zip(points, points[1:] + points[:1]))
        < 0
    ):
        badge(list(reversed(points)), y, depth, c)
        return
    for i in range(n):
        j = (i + 1) % n
        f.append((i, i + n, j + n, j))
    mesh(v, f, c)


def line(points, r, c):
    for a, b in zip(points, points[1:]):
        pipe(a, b, r, c, 12)
    for p in points:
        ball(*p, r, c)


def disc(c):
    cylinder(0, 0, 0.041, 1.64, 0.246, "iron", 56, bevel=0.04)
    cylinder(0, 0, 0.141, 1.679, 0.123, c, 56, bevel=0.03)
    cylinder(0, 0, 0.236, 1.655, 0.161, "alloy", 56, bevel=0.046)
    cylinder(0, 0, 0.323, 1.503, 0.087, "dark", 56, bevel=0.022)
    annulus(0, 0, 0.372, 1.422, 0.034, c, 56)
    for j in range(16):
        a = j * tau / 16
        with locate(cos(a) * 1.58, sin(a) * 1.58, 0.32, a):
            box(0, 0, 0, 0.099, 0.058, 0.032, "shell" if j % 4 else c, 0.008)


def stack():
    for j in range(3):
        for s in [-1, 1]:
            for t in [-1, 1]:
                cylinder(0.75 * s, 0.75 * t, 0.696 + j * 0.64, 0.07, 0.57, "aqua")
        with joint("Layer" + str(j)):
            z = 0.672 + j * 0.651
            box(0, 0, z, 2.24, 2.24, 0.242, "chalk", 0.18, b=0.075)
            box(0, 0, z + 0.125, 2.1, 2.1, 0.102, "teal", 0.16)
            box(0, 0, z + 0.171, 1.94, 1.94, 0.059, "pool", 0.14)
            for k in range(4):
                box(-0.74 + k * 0.19, -1.13, z, 0.1, 0.022, 0.078, "dark")
            box(0.62, -1.139, z, 0.59, 0.03, 0.046, "aqua")
    with joint("Graph", (0, 0, 2.22)):
        nodes = [(-0.59, -0.54), (0.59, -0.54), (-0.56, 0.54), (0.56, 0.54)]
        for x, y in nodes:
            pipe((x, y, 2.22), (0, 0, 2.46), 0.045, "cyan")
            ball(x, y, 2.22, 0.15, "ink")
            ball(x, y, 2.266, 0.146, "lamp")
        ball(0, 0, 2.47, 0.287, "light")


def processor():
    box(0, 0, 0.61, 2.43, 2.4, 0.3, "blue", 0.21, b=0.071)
    box(0, 0, 0.779, 2.22, 2.22, 0.12, "pane", 0.162)
    for j in range(4):
        with locate(0, 0, 0, j * pi / 2):
            for k in range(8):
                x = (k - 3.5) * 0.236
                box(x, -1.124, 0.82, 0.095, 0.481, 0.126, "gold", 0.024)
                box(x, -0.832, 1.02, 0.081, 0.121, 0.43, "amber", 0.024)
    box(0, 0, 1.077, 1.91, 1.91, 0.582, "ink", 0.167, b=0.045)
    with joint("Carrier"):
        box(0, 0, 1.381, 1.971, 1.971, 0.17, "aqua", 0.128, b=0.028)
        box(0, 0, 1.512, 1.965, 1.965, 0.17, "iron", 0.128, b=0.051)
    with joint("Dies"):
        for s in [-1, 1]:
            for t in [-1, 1]:
                box(
                    0.441 * s,
                    0.441 * t,
                    1.762,
                    0.813,
                    0.813,
                    0.306,
                    "shell",
                    0.086,
                    b=0.05,
                )
                box(
                    0.441 * s,
                    0.441 * t,
                    1.945,
                    0.711,
                    0.711,
                    0.134,
                    "639cff",
                    0.052,
                    b=0.03,
                )
                for j in range(3):
                    box(
                        0.441 * s,
                        0.441 * t + (j - 1) * 0.192,
                        2.019,
                        0.53,
                        0.082,
                        0.028,
                        "lamp",
                    )
    for i in range(3):
        ball(-0.24 + i * 0.236, -0.963, 1.127, 0.058, "lemon")


def rewards():
    cylinder(0, 0, 0.486, 0.485, 0.179, "amber", 36, bevel=0.048)
    cylinder(0, 0, 0.683, 0.29, 0.252, "gold", 24, bevel=0.058)
    cylinder(0, 0, 1.395, 0.128, 1.584, "amber", 24)
    cylinder(0, 0, 1.355, 0.146, 0.878, "lemon", 24)
    with joint("Beam", (0, 0, 2.051)):
        pipe((-1.161, 0, 2.051), (1.161, 0, 2.051), 0.094, "gold", 12)
    ball(0, 0, 2.087, 0.194, "rust")
    for x in [-1, 1]:
        with joint("LeftPan" if x < 0 else "RightPan", (x, 0, 2.051)):
            for j in range(3):
                a = tau * j / 3
                pipe(
                    (x, 0, 2.043),
                    (x + 0.478 * sin(a), 0.478 * cos(a), 1.073),
                    0.026,
                    "amber",
                )
            cylinder(x, 0, 1.035, 0.538, 0.145, "gold", 36, bevel=0.03)
            cylinder(x, 0, 0.931, 0.408, 0.094, "amber", 32)
            ball(x, 0, 2.062, 0.098, "lemon")
            box(
                x,
                0,
                1.24,
                0.5,
                0.52,
                0.308,
                "violet" if x < 0 else "fern",
                0.09,
                b=0.059,
            )
    with joint("Star"):
        star = []
        for j in range(10):
            a = tau * j / 10
            r = 0.53 if j % 2 == 0 else 0.277
            star.append((r * sin(a), 2.458 + r * cos(a)))
        badge(star, -0.171, 0.129, "orange")
        badge(
            [(x * 0.83, 2.458 + (z - 2.458) * 0.83) for x, z in star],
            -0.249,
            0.058,
            "lemon",
        )


def serving():
    for i in range(2):
        z = 0.68 + i * 0.49
        box(0, 0.22, z, 2.42, 1.53, 0.444, "chalk", 0.142, b=0.061)
        box(0, -0.529, z, 2.15, 0.17, 0.303, "ink", 0.08)
        for j in range(6):
            box(0.073 + j * 0.146, -0.631, z, 0.057, 0.044, 0.173, "alloy")
        box(-0.543, -0.63, z, 0.624, 0.039, 0.081, "aqua")
    with joint("Arrows"):
        for x in [-0.458, 0.266]:
            pts = [
                (x - 0.44, 1.44),
                (x - 0.015, 1.44),
                (x + 0.473, 2.132),
                (x - 0.015, 2.847),
                (x - 0.44, 2.847),
                (x + 0.027, 2.132),
            ]
            badge(pts, -0.022, 0.418, "teal")
            badge(pts, -0.261, 0.091, "cyan" if x < 0 else "mint")
    with joint("Trails"):
        for z in (1.819, 2.17, 2.514):
            pipe((-1.26, -0.328, z), (-0.891, -0.328, z), 0.041, "aqua", 8)


def plant():
    for i in range(2):
        x = -0.916 + 0.675 * i
        box(x, 0.202, 1.37, 0.65, 1.424, 1.95, "iron", 0.054, b=0.043)
        box(x, 0.195, 2.341, 0.609, 1.365, 0.112, "slate", 0.081)
        for j in range(5):
            box(x, 0.203 + (j - 2) * 0.207, 2.416, 0.458, 0.073, 0.056, "dark")
        for k in range(7):
            z = 0.663 + k * 0.226
            box(x, -0.53, z, 0.54, 0.137, 0.172, "ink")
            box(x - 0.054, -0.623, z, 0.274, 0.048, 0.045, "cyan" if k % 3 else "lamp")
            box(x + 0.18, -0.626, z, 0.052, 0.041, 0.057, "lemon")
    cylinder(0.72, 0.052, 1.129, 0.572, 1.482, "shell", 36, bevel=0.06)
    for z in [0.656, 1.62]:
        cylinder(0.72, 0.052, z, 0.597, 0.13, "orange", 36)
    cylinder(0.72, 0.052, 1.891, 0.516, 0.15, "iron", 36)
    cylinder(0.72, 0.052, 1.981, 0.453, 0.072, "ink", 36)
    with joint("Rotor", (0.72, 0.052, 2.04)):
        for j in range(7):
            a = tau * j / 7
            with locate(0.72 + 0.269 * cos(a), 0.052 + 0.269 * sin(a), 0, a + 0.38):
                box(0, 0, 2.04, 0.304, 0.114, 0.051, "steel", 0.054)
        cylinder(0.72, 0.052, 2.087, 0.139, 0.115, "chalk", 24)
    for i in range(2):
        z = 0.589 + i * 0.273
        line(
            [
                (-0.952, -0.567, z),
                (-0.952, -0.939, z),
                (0.512, -0.939, z),
                (0.703, -0.742, z),
                (0.703, -0.444, z),
            ],
            0.063,
            "sun" if i else "aqua",
        )


def data():
    for j in range(3):
        with joint("Disk" + str(j), (-0.241, 0.18, 0.702 + j * 0.618)):
            z = 0.702 + j * 0.618
            cylinder(-0.241, 0.18, z, 0.983, 0.506, "pane", 40, bevel=0.04)
            cylinder(-0.241, 0.18, z + 0.213, 1.015, 0.108, "chalk", 40, bevel=0.025)
            cylinder(-0.241, 0.18, z - 0.177, 0.993, 0.086, "cloud", 40)
            cylinder(-0.241, 0.18, z + 0.27, 0.913, 0.05, "blue", 36)
            for k in range(3):
                ball(
                    -0.437 + k * 0.201,
                    -0.795,
                    z + 0.063,
                    0.058,
                    "aqua" if k else "lemon",
                )
    with joint("Readout"):
        annulus(-0.241, 0.18, 2.234, 0.681, 0.04, "lamp", 32)
        annulus(-0.241, 0.18, 2.234, 0.475, 0.04, "cyan", 30)
        cylinder(-0.241, 0.18, 2.247, 0.257, 0.05, "lamp", 32)
    with joint("Index"):
        with locate(0.696, -0.77, 0, -0.106):
            box(0, 0, 1.211, 1.054, 0.27, 1.301, "gold", 0.063, b=0.06)
            box(0, -0.142, 1.27, 0.945, 0.087, 1.075, "chalk", 0.046)
            for j in range(4):
                w = 0.613 - 0.102 * (j % 3)
                box(-0.301 + w / 2, -0.204, 1.52 - j * 0.164, w, 0.029, 0.064, "iron")
            box(0, -0.177, 1.771, 0.434, 0.085, 0.233, "amber", 0.047)


def video():
    box(0, 0.02, 1.256, 2.373, 1.423, 1.675, "violet", 0.203, b=0.13)
    box(0, 0.02, 1.899, 2.381, 1.433, 0.347, "lilac", 0.211, b=0.065)
    box(-0.526, 0.109, 2.154, 0.977, 0.754, 0.314, "iron", 0.09, b=0.073)
    box(0.683, -0.176, 2.153, 0.422, 0.448, 0.137, "rust", 0.091)
    box(0.715, -0.702, 1.902, 0.519, 0.069, 0.157, "ice", 0.039)
    ball(-0.857, -0.703, 1.843, 0.091, "sun")
    with joint("Lens", (0, -0.665, 1.322)):
        for z, d, r, c in [
            (0, 0.181, 0.692, "shell"),
            (0.184, 0.152, 0.608, "iron"),
            (0.331, 0.071, 0.532, "aqua"),
            (0.41, 0.063, 0.461, "ink"),
            (0.461, 0.05, 0.384, "bay"),
        ]:
            pipe((0, -0.665 - z, 1.322), (0, -0.665 - z - d, 1.322), r, c, 36)
        ball(-0.081, -1.191, 1.464, 0.116, "lamp", (1, 0.277, 1))
        ball(0.163, -1.195, 1.274, 0.061, "cyan", (1, 0.277, 1))
    for j, h in enumerate([0.37, 0.62, 0.925, 0.54, 0.35]):
        pipe(
            (1.213, -0.481 + j * 0.25, 1.167 - h / 2),
            (1.213, -0.481 + j * 0.25, 1.167 + h / 2),
            0.047,
            "light",
            8,
        )


def bot():
    ball(0, 0, 0.878, 0.656, "chalk", (1.161, 1, 0.932))
    box(0, -0.622, 1.016, 0.595, 0.194, 0.344, "bay", 0.082, b=0.034)
    mark(0, -0.727, 1.011, 0.276, "aqua")
    for s in [-1, 1]:
        ball(s * 0.819, 0, 0.927, 0.247, "alloy", (1, 1.08, 1.446))
        ball(s * 0.959, -0.005, 0.792, 0.223, "chalk", (1, 1.114, 1.445))
        ball(s * 0.358, -0.498, 0.557, 0.245, "slate", (1, 1.24, 0.651))
    with joint("Head", (0, 0, 1.371)):
        box(0, 0, 1.994, 1.951, 1.499, 1.324, "chalk", 0.307, b=0.164)
        box(0, -0.669, 1.973, 1.644, 0.371, 0.926, "iron", 0.173, b=0.141)
        box(0, -0.811, 1.979, 1.45, 0.195, 0.779, "midnight", 0.097, b=0.096)
        for s in [-1, 1]:
            ball(s * 0.316, -0.91, 1.975, 0.107, "cyan", (1, 0.519, 1.669))
            pipe(
                (s * 0.827, 0.021, 1.971), (s * 1.151, 0.021, 1.971), 0.323, "amber", 26
            )
            pipe(
                (s * 1.039, 0.021, 1.971), (s * 1.182, 0.021, 1.971), 0.231, "lemon", 26
            )
        cylinder(0, 0, 2.731, 0.041, 0.362, "iron", 14)
        ball(0, 0, 2.963, 0.137, "orange")


def shield():
    outline = [
        (0, 0.486),
        (-0.458, 0.716),
        (-0.811, 1.012),
        (-1.064, 1.534),
        (-1.142, 2.499),
        (0, 2.882),
        (1.142, 2.499),
        (1.064, 1.534),
        (0.811, 1.012),
        (0.458, 0.716),
    ]
    for y, depth, scale, c in [
        (0.119, 0.618, 1, "iron"),
        (-0.201, 0.146, 1.01, "gold"),
        (-0.308, 0.088, 0.934, "bone"),
        (-0.39, 0.087, 0.858, "teal"),
    ]:
        with joint("Shell" if c == "iron" else "Trim" if c == "gold" else "Panel"):
            badge(
                [(x * scale, 1.683 + (z - 1.683) * scale) for x, z in outline],
                y,
                depth,
                c,
            )
    with joint("Check"):
        points = [(-0.54, -0.47, 1.734), (-0.162, -0.47, 1.338), (0.542, -0.47, 2.178)]
        line(points, 0.116, "ice")
    for s in [-1, 1]:
        box(0.759 * s, 0.104, 0.573, 0.369, 0.803, 0.381, "amber", 0.07, b=0.048)
        ball(0.982 * s, -0.366, 2.376, 0.068, "light")


def atom():
    cylinder(0, 0, 0.583, 0.599, 0.433, "steel", 28, bevel=0.059)
    cylinder(0, 0, 0.724, 0.641, 0.167, "shell", 32)
    cylinder(0, 0, 0.794, 0.451, 0.113, "aqua", 28)
    ball(0, 0, 1.718, 0.361, "lemon")
    for j, c in enumerate(["cyan", "lilac", "chalk"]):
        with joint("Orbit" + str(j), (0, 0, 1.722)):
            mat = Euler((pi / 2 + 0.135, j * pi / 3 + 0.241, 0.331)).to_matrix()
            path = []
            for n in range(65):
                a = n * tau / 64
                p = mat @ Vector((1.357 * cos(a), 0.546 * sin(a), 0)) + Vector(
                    (0, 0, 1.722)
                )
                path.append(tuple(p))
            for p, q in zip(path, path[1:]):
                pipe(p, q, 0.047, c, 9)
            ball(*path[[31, 32, 0][j]], 0.159, "orange" if not j else "aqua")


items = [stack, processor, rewards, serving, plant, data, video, bot, shield, atom]
for index, fn in enumerate(items):
    with group("Exhibit" + str(index)):
        with locate(0, 0, 0, 0.128):
            disc(
                [
                    "cyan",
                    "lamp",
                    "lemon",
                    "aqua",
                    "sun",
                    "lamp",
                    "lilac",
                    "cyan",
                    "lemon",
                    "ice",
                ][index]
            )
            fn()
assemble()
for obj in bpy.context.scene.objects:
    if obj.name.endswith("_Glaze"):
        obj.data.polygons.foreach_set("use_smooth", [True] * len(obj.data.polygons))
    if not live:
        idx = int(obj.name.split("_")[0][7:])
        obj.location.x = (idx % 5) * 4.2
        obj.location.y = (idx // 5) * 5.5
if live:
    for idx in range(len(items)):
        for obj in bpy.context.scene.objects:
            obj.select_set(obj.name.startswith("Exhibit" + str(idx)))
        bpy.ops.export_scene.gltf(
            filepath=str(temp / ("prototype-" + str(idx + 1) + "-source.glb")),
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
        temp / "disciplines", (0, 0, 1.168), (0.642, -1, 0.598), 3.881, 396, 396, 9
    )
    for i in range(len(items)):
        for obj in scene.objects:
            if obj.type == "MESH":
                obj.location = (0, 0, 0)
                obj.hide_render = obj.name.split("_")[0] != "Exhibit" + str(i)
        scene.render.filepath = str(temp / ("disciplines-" + str(i + 1) + ".png"))
        bpy.ops.render.render(write_still=True)
