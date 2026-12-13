"""The bay. Buildings sit at z=0 and water at z=-1.27."""

from math import pi, cos, sin, atan2, hypot
from random import Random
from geometry import (
    box,
    cylinder,
    extrude,
    mesh,
    annulus,
    blob,
    pipe,
    group,
    locate,
    TAU,
)
from campus import tree, planter, rail, panel_array, bench

shorelines = []
rng = Random(2017)
pick = rng.choice
rand = rng.uniform


def light(x, y, z, a=0, h=2.1):
    with locate(x, y, z, a):
        cylinder(0, 0, h * 0.5, 0.045, h, "iron", 6, taper=0.75)
        box(0, -0.235, h, 0.114, 0.626, 0.09, "slate")
        box(0, -0.31, h - 0.056, 0.122, 0.41, 0.061, "light")


def vehicle(x, y, z, color="chalk", a=0, van=False):
    with locate(x, y, z, a):
        for u in [-0.64, 0.64]:
            pipe((u, -0.471, 0.196), (u, 0.471, 0.196), 0.186, "ink", 9)
            for s in [-1, 1]:
                pipe((u, s * 0.47, 0.196), (u, s * 0.486, 0.196), 0.093, "trim", 8)
        box(0, 0, 0.368, 1.94, 0.903, 0.396, color, 0.133, 0.076)
        box(-0.088, 0, 0.703, 1.252, 0.846, 0.383, "bay", 0.11, 0.045, taper=0.76)
        box(-0.115, 0, 0.908, 0.906, 0.656, 0.07, color, 0.067)
        for s in [-1, 1]:
            box(0.034, s * 0.385, 0.739, 0.053, 0.089, 0.28, "iron")
            box(0.967, 0.271 * s, 0.419, 0.041, 0.231, 0.092, "light")
            box(-0.969, 0.271 * s, 0.423, 0.043, 0.207, 0.091, "sun")
        if van:
            box(-0.518, 0, 0.846, 1.239, 0.977, 1.021, "shell", 0.089, 0.046)


def person(x, y, z, c="flag", a=0):
    with locate(x, y, z, a):
        for i in [-1, 1]:
            pipe((i * 0.073, 0.03 * i, 0), (i * 0.063, 0, 0.39), 0.059, "ink", 5)
        cylinder(0, 0, 0.513, 0.156, 0.349, c, 6, taper=0.81)
        cylinder(0, 0, 0.79, 0.126, 0.212, "oak", 7)
        cylinder(0, 0, 0.866, 0.135, 0.095, pick(["ink", "walnut", "gold", "iron"]), 7)
        for i in [-1, 1]:
            pipe((i * 0.143, 0, 0.57), (i * 0.171, -0.049 * i, 0.315), 0.049, c, 6)


def promenade():
    # Layered revetment. The road continues across the suspension bridge to the west.
    profile = [
        (-23, -6.88),
        (-21, -9),
        (-21, -12.8),
        (-17, -16.8),
        (8.38, -16.8),
        (9.53, -15.66),
        (18.3, -15.66),
        (21.89, -12.06),
        (21.89, -6.381),
        (22.85, -5.33),
        (22.85, 10.2),
        (18.13, 15.081),
        (5.87, 15.081),
        (3.47, 16.977),
        (-13.14, 16.977),
        (-22.99, 7.226),
    ]
    shorelines.append(profile)
    extrude(profile, -1.77, -0.83, "iron", taper=0.991)
    extrude(profile, -0.87, -0.654, "trim", taper=0.989)
    extrude(profile, -0.668, -0.109, "slate", taper=0.985)

    extrude(profile, -0.166, 0.006, "walk", bevel=0.109)
    # Grooves in large concrete slabs, drainage gaps, tide lights.
    for u, v in zip(profile, profile[1:] + profile[:1]):
        dx = v[0] - u[0]
        dy = v[1] - u[1]
        length = hypot(dx, dy)
        with locate(*u, 0, atan2(dy, dx)):
            box(length / 2, 0.167, 0.022, length, 0.247, 0.097, "curb")
            box(length / 2, -0.011, -0.347, length, 0.061, 0.069, "steel")
            for i in range(1, round(length / 0.985)):
                d = i * length / round(length / 0.985)
                box(d, -0.027, -0.56, 0.144, 0.227, 1.11, "alloy")
                if i % 3 == 1:
                    box(d, -0.052, -0.219, 0.244, 0.31, 0.125, "lemon")
        if length > 5 and u[0] != -22.99:
            with locate(*u, 0, atan2(dy, dx)):
                if u[1] > -15.6:
                    rail(length / 2, 0.293, 0.077, length - 0.33)
    for y in [
        -15.334,
        -14.282,
        -13.23,
        -12.178,
        -11.126,
        -10.074,
        -9.022,
        -7.97,
        -6.918,
        -1.78,
        -0.684,
        0.412,
    ]:
        box(0, y, 0.01, 33, 0.027, 0.009, "trim")
    for x in range(-17, 20, 2):
        box(x, 0, 0.013, 0.024, 30, 0.012, "trim")
    # Dark road with painted edges, bilingual-free crossing symbols and drop-off.
    road = -4.36
    box(-3.445, road, 0.035, 39.68, 3.22, 0.049, "road")
    for s in [-1, 1]:
        box(-3.53, road + 1.655 * s, 0.074, 39.088, 0.103, 0.098, "curb")
        box(-4.23, road + 1.398 * s, 0.066, 37.645, 0.043, 0.015, "line")
    for i in range(22):
        u = -22.44 + i * 1.62
        if all(abs(u - j) > 0.82 for j in [-15.61, -4.274, 2.63, 11.16]):
            box(u, road, 0.073, 0.861, 0.046, 0.017, "warm")
    for x in [-15.61, -4.274, 2.63, 11.16]:
        for i in range(9):
            box(x, road - 1.25 + i * 0.3125, 0.078, 0.95, 0.153, 0.026, "line")
        for s in [-1, 1]:
            box(x + s * 0.816, road + s * 0.69, 0.073, 0.066, 1.095, 0.021, "line")
    cylinder(16.544, -4.87, 0.055, 2.867, 0.074, "road", 32)
    annulus(16.544, -4.87, 0.096, 2.003, 0.044, "line")
    cylinder(16.544, -4.87, 0.17, 1.425, 0.244, "curb")
    cylinder(16.544, -4.87, 0.303, 1.227, 0.112, "fern")
    tree(16.544, -4.87, 0.325, 2.74, "gold")
    for i in range(5):
        a = TAU * i / 5
        blob(
            16.544 + 0.833 * cos(a),
            -4.87 + 0.833 * sin(a),
            0.447,
            0.364,
            0.391,
            0.32,
            "shrub",
            5,
        )
    box(17.933, -9.266, 0.033, 2.625, 6.705, 0.054, "road")
    box(14.66, -10.896, 0.041, 10.34, 4.904, 0.061, "road", 0.87)
    for i in range(6):
        x = 10.5 + i * 1.011
        box(x, -11.87, 0.092, 0.044, 2.118, 0.025, "line")
        if i in [0, 2, 3, 4]:
            vehicle(
                x + 0.53,
                -11.718,
                0.082,
                ["chalk", "sun", "trim", "red", "bay"][i],
                pi / 2,
            )
    for i in [11.18, 15.45]:
        box(i, -10.72, 0.726, 0.16, 0.21, 1.395, "slate")
    panel_array(13.14, -11.571, 1.488, 5, 2)
    # Small work vans and staff use named, independently positioned nodes.
    for i, (x, y, tint) in enumerate(
        [(-10, -5.026, "flag"), (7, -3.576, "chalk"), (-31, -5.026, "lamp")]
    ):
        with group("Shuttle" + str(i), (x, y, 0.089)):
            vehicle(x, y, 0.089, tint, 0 if i != 1 else pi, i == 1)
    for i, x in enumerate([-12.11, -1.01, 7.21, 13.36]):
        y = -6.54 if i % 2 == 0 else -2.17
        with group("Staff" + str(i), (x, y, 0.062)):
            person(x, y, 0.062, ["flag", "chalk", "violet", "aqua"][i])
    for i, x in enumerate([-21, -13.387, -6.371, 0.128, 6.03, 13.72]):
        light(x, -6.187, 0.103, pi, 2.07)
        light(x - 0.87, -2.492, 0.103, 0, 2.08)
    for x in [-17.11, -12.52, -8.418, 7.194, 12.99]:
        bench(x, -6.834, 0.047, pi)
    for p in [
        (-4.868, -1.874, 0.293),
        (-4.262, -2.336, 0.026),
        (-14.992, -1.992, 0.06),
        (10.27, -2.058, 0.061),
        (3.419, 1.253, 0.066),
        (-11.15, -15.55, 0.06),
        (5.012, -13.7, 0.078),
        (0.631, -13.023, 0.07),
        (6.318, -9.426, 0.078),
        (-11.899, -0.815, 0.036),
        (-13.28, -6.653, 0.045),
    ]:
        person(*p, pick(["chalk", "flag", "violet", "shell", "blue", "iron"]))


def court():
    # Sculpture plaza and a public garden leading down to the marina.
    x, y = 2.551, -10.313
    cylinder(x, y, 0.098, 3.551, 0.157, "curb", 40, bevel=0.044)
    cylinder(x, y, 0.171, 3.179, 0.094, "shell", 40)
    annulus(x, y, 0.224, 2.899, 0.07, "steel", 48)
    for i in range(12):
        a = i * pi / 6
        with locate(x + cos(a) * 2.554, y + sin(a) * 2.554, 0.232, a):
            box(0, 0, 0.008, 0.625, 0.04, 0.017, "trim")
    cylinder(x, y, 0.353, 2.221, 0.279, "trim", 40, bevel=0.046)
    cylinder(x, y, 0.512, 2.042, 0.058, "pool", 40)
    annulus(x, y, 0.551, 1.98, 0.071, "foam", 40)
    cylinder(x, y, 0.602, 0.912, 0.208, "slate", 24)
    cylinder(x, y, 0.752, 0.788, 0.122, "ink", 24)
    annulus(x, y, 0.836, 0.728, 0.093, "cyan", 24)
    with group("Orbit", (x, y, 1.968)):
        for j in range(3):
            a = j * TAU / 3

            def point(t):
                u = 1.226 * cos(t)
                v = 0.292 * sin(t)
                return (
                    x + u * cos(a) - v * sin(a),
                    y + u * sin(a) + v * cos(a),
                    2.232 + 1.187 * sin(t),
                )

            for i in range(24):
                pipe(
                    point(i * TAU / 24),
                    point((i + 1) * TAU / 24),
                    0.069,
                    "cyan" if j == 2 else "chalk",
                    6,
                )
        blob(x, y, 2.234, 0.502, 0.502, 0.502, "sun", 8)
    for i in [0, 1, 3, 5, 7, 9]:
        a = (i + 0.4) * TAU / 10
        bench(x + 3.219 * cos(a), y + 3.219 * sin(a), 0.173, a - pi / 2)
    planter(-1.658, -10.812, 0.039, 1.486, 5.339, True, "cherry")
    planter(7.58, -9.027, 0.035, 1.769, 4.23, True, "tree")
    planter(7.584, -12.941, 0.034, 1.62, 2.626, True, "cherry")
    planter(11.561, -7.209, 0.027, 4.378, 1.099, False)
    for i in [-1, 1]:
        bench(11.588 + 1.08 * i, -7.98, 0.037)
    for x in [-1.78, 1.41, 5.55, 11.23, 15.775]:
        light(x, -15.267 if x < 9 else -14.431, 0.035, pi, 1.554)
    for x in [-1.25, 4.61, 11.27]:
        planter(x, -14.786, 0.011, 3.378, 0.961, False)
    # West gardens, northern cooling strip, east service area.
    for x, y, w, d, c in [
        (-19.85, -9.68, 1.333, 4.32, "pine"),
        (-17.632, -12.238, 1.507, 4.221, "tree"),
        (-18.716, -7.114, 3.481, 1.108, "tree"),
        (-21.643, 2.507, 1.38, 7.939, "pine"),
        (20.748, -5.855, 1.128, 6.168, "pine"),
        (21.701, 3.981, 1.319, 8.199, "tree"),
        (19.143, 10.731, 2.046, 1.328, "tree"),
        (-11.042, 6.091, 0.809, 5.253, "pine"),
        (3.297, 8.623, 0.914, 4.832, "pine"),
        (3.298, 0.507, 0.911, 3.427, "cherry"),
    ]:
        planter(x, y, 0.05, w, d, True, c)
    for x, y, w, d in [
        (-6.71, 12.875, 20.949, 4.823),
        (12.14, 13.545, 11.578, 1.96),
        (-16.637, 9.051, 5.84, 3.268),
        (17.247, -14.15, 3.35, 1.854),
    ]:
        box(x, y, 0.131, w, d, 0.218, "grass", 0.6, 0.067)
        for i in range(int(w * d * 0.261) + 2):
            tree(
                x + rand(-0.468, 0.459) * w,
                y + rand(-0.403, 0.403) * d,
                0.23,
                rand(2.12, 4.493),
                pick(["pine", "pine", "pine", "tree"]),
            )
    for x, y in [(5.79, -1.936), (16.263, -1.992), (-11.293, -1.477)]:
        cylinder(x, y, 0.287, 0.508, 0.555, "shell", 9)
        tree(x, y, 0.554, rand(1.63, 2.097))
    for x in [-7.815, 0.87, 6.22]:
        y = -16.419
        rail(x, y, 0.028, 3.127)
    # Traffic control booth, striped gate, raised canopy.
    box(-20.06, -1.332, 0.736, 1.574, 1.682, 1.377, "shell", 0.146)
    box(-20.06, -1.332, 1.105, 1.594, 1.728, 0.568, "bay", 0.126)
    box(-20.06, -1.332, 1.577, 1.957, 2.129, 0.257, "chalk", 0.146, 0.044)
    box(-20.076, -2.396, 0.571, 0.239, 0.265, 1.034, "flag")
    pipe((-20.076, -2.396, 1.014), (-20.076, -2.851, 2.99), 0.063, "chalk", 6)
    for i in range(3):
        pipe(
            (-20.076, -2.446 - 0.119 * i, 1.27 + 0.51 * i),
            (-20.076, -2.514 - 0.119 * i, 1.564 + 0.51 * i),
            0.066,
            "flag",
            6,
        )


def marina():
    def jetty(x, y, w, d):
        box(x, y, -0.498, w, d, 0.363, "walnut")
        n = round(w / 0.41)
        for i in range(n):
            box(
                x + w * ((i + 0.5) / n - 0.5),
                y,
                -0.232,
                w / n * 0.931,
                d,
                0.16,
                "deck" if i % 3 else "table",
            )
        for i in range(1 + round(w / 2)):
            for s in [-1, 1]:
                u = x + w * (i / round(w / 2) - 0.5)
                cylinder(u, y + s * (d / 2 - 0.094), -0.743, 0.128, 1.51, "bark", 7)
                cylinder(u, y + s * (d / 2 - 0.094), -0.092, 0.144, 0.154, "warm", 7)

    jetty(3.054, -17.91, 10.426, 1.973)
    jetty(7.689, -21.034, 1.246, 4.96)
    jetty(0.671, -19.918, 1.173, 2.387)
    for x in [1.714, 4.772, 6.758]:
        cylinder(x, -18.68, 0.129, 0.134, 0.661, "iron", 8)
        cylinder(x, -18.68, 0.482, 0.144, 0.116, "lemon", 8)
    for i in range(3):
        box(2.526, -17.178 + i * 0.246, -0.113 + 0.053 * i, 2.441, 0.247, 0.061, "warm")
    lifebuoy = (7.696, -21.427)
    for i in range(12):
        a = i * TAU / 12
        with locate(
            lifebuoy[0] + 0.301 * cos(a), lifebuoy[1] + 0.301 * sin(a), -0.09, a
        ):
            box(0, 0, 0, 0.142, 0.162, 0.15, "chalk" if i % 3 == 0 else "flag")
    boat(4.452, -20.506, 0.083, "flag", "Ferry0")
    boat(-13.56, -22.993, -0.116, "blue", "Ferry1")
    boat(26.343, -4.012, 1.681, "amber", "Ferry2", True)
    boat(-26.532, 9.292, -0.33, "rust", "Ferry3", True)


def boat(x, y, a, hull, name, sail=False):
    with group(name, (x, y, -1.18)), locate(x, y, -1.18, a):
        outline = [
            (-2.093, -0.72),
            (0.566, -0.789),
            (1.384, -0.643),
            (2.333, 0),
            (1.384, 0.643),
            (0.566, 0.789),
            (-2.093, 0.72),
        ]
        extrude(outline, -0.248, 0.367, hull, taper=1.06)
        extrude(outline, 0.367, 0.512, "chalk", taper=0.97)
        box(-0.37, 0, 0.572, 3.246, 1.205, 0.145, "oak", 0.23)
        if sail:
            cylinder(0.02, 0, 2.812, 0.047, 4.57, "alloy", 6)
            for s in [1, -1]:
                a = [
                    (s * 0.091, 0.01, 0.951),
                    (s * 1.821, 0.01, 0.975),
                    (0.083 * s, 0.01, 4.85 if s < 0 else 4.28),
                ]
                mesh(a, [(0, 1, 2), (0, 2, 1)], "chalk" if s > 0 else hull)
        else:
            box(0.076, 0, 0.905, 1.682, 1.065, 0.643, "shell", 0.21, 0.066)
            box(0.014, 0, 1.192, 1.522, 1.099, 0.52, "bay", 0.18, 0.042, taper=0.753)
            box(-0.065, 0, 1.493, 1.521, 1.198, 0.144, "chalk", 0.171)
            pipe((-0.517, 0, 1.51), (-0.517, 0, 2.169), 0.052, "slate")
            cylinder(-0.52, 0, 2.153, 0.111, 0.16, "sun", 8)
            box(-1.489, 0, 0.724, 0.67, 0.883, 0.203, "chalk", 0.103)
        for s in [-1, 1]:
            box(-0.57, s * 0.772, 0.277, 2.621, 0.133, 0.166, "dark")
            for k in range(3):
                pipe(
                    (-1.602, s * (1.066 + 0.413 * k), -0.059),
                    (-2.73 - k * 0.662, s * (1.457 + 0.491 * k), -0.051),
                    0.072,
                    "foam",
                    4,
                    0.184,
                )


def bridge():
    cy = -4.36
    with group("Bridge"):
        box(-41.53, cy, -0.218, 37.671, 3.948, 0.482, "iron")
        box(-41.53, cy, 0.035, 37.672, 3.288, 0.052, "road")
        for i in range(24):
            box(-23.817 - i * 1.592, cy, 0.073, 0.875, 0.056, 0.026, "warm")
        for s in [-1, 1]:
            box(-41.53, cy + 1.682 * s, 0.08, 37.671, 0.344, 0.191, "trim")
            box(-41.53, cy + 1.398 * s, 0.066, 37.672, 0.047, 0.013, "line")
            box(-41.53, cy + 1.852 * s, -0.174, 37.671, 0.382, 0.306, "red")
            rail(-41.533, cy + 1.809 * s, 0.159, 37.554, h=0.369)
        towers = [-30.772, -48.04]
        for x in towers:
            box(x, cy, -0.899, 1.822, 5.243, 0.927, "slate", 0.16)
            for z in [4.964, 7.612, 8.698]:
                box(x, cy, z, 0.383, 4.919, 0.352, "rust")
            for side in [-1, 1]:
                box(x, cy + side * 2.216, 4.13, 0.662, 0.563, 9.762, "red", taper=0.777)
                box(x, cy + side * 2.216, 8.999, 0.551, 0.465, 0.214, "light")
                box(x, cy + side * 2.216, 0.314, 1.009, 0.949, 1.678, "rust")
        for s in [-1, 1]:
            v = cy + s * 2.224
            for l, r, start, end in [
                (-23, towers[0], 0, 1),
                (*towers, 1, -1),
                (towers[1], -56.28, 1, 0),
            ]:
                n = round(abs(r - l) / 0.866)
                p = None
                for j in range(n + 1):
                    u = l + (r - l) * j / n
                    t = start + (end - start) * j / n
                    z = (
                        (1.919 + 6.809 * t * t)
                        if start * end
                        else (0.3 + 8.428 * abs(t) ** 1.35)
                    )
                    if p:
                        pipe(p, (u, v, z), 0.083, "flag", 6)
                    if j > 0 and j < n:
                        pipe((u, v, 0.369), (u, v, z), 0.029, "rust", 5)
                    p = (u, v, z)


def island():
    with group("Shore"):
        promenade()
        court()
        marina()
    bridge()


def islet(x, y, w, d, height, trees, rocks=12):
    # Offset rock strata, dark waterline and irregular shore.
    border = []
    for k in range(19):
        a = k * TAU / 19
        f = rand(0.85, 1.12)
        border.append((x + cos(a) * f * w, y + sin(a) * f * d))

    def profile(s):
        return [(x + (i - x) * s, y + (j - y) * s) for i, j in border]

    shorelines.append(profile(1.028))
    extrude(profile(1.147), -1.71, -1.212, "reef", taper=0.937)
    extrude(profile(1.044), -1.31, -0.915, "shadow", taper=0.947)
    extrude(profile(0.988), -0.991, height * 0.624, "cliff", taper=0.929)
    extrude(profile(0.937), height * 0.612, height, "rock", taper=0.875)
    extrude(profile(0.825), height - 0.025, height + 0.217, "pine", taper=0.94)
    for k in range(rocks):
        a = rand(0, TAU)
        r = rand(0.267, 0.962)
        blob(
            x + cos(a) * w,
            y + sin(a) * d,
            -1.195 + r * 0.264,
            r,
            r * 0.843,
            r,
            pick(["rock", "cliff", "stone"]),
            5,
        )
    for k in range(trees):
        a = rand(0, TAU)
        r = rand(0.251, 0.701)
        h = rand(1.37, 4.79) * (1.15 - r * 0.5)
        px = x + cos(a) * r * w
        py = y + sin(a) * r * d
        for i, c in enumerate(
            [pick(["fir", "184c4c", "225453"]), pick(["pine", "267165", "345d52"])]
        ):
            cylinder(
                px,
                py,
                height + 0.13 + h * (0.31 + 0.351 * i),
                h * (0.241 - 0.053 * i),
                h * 0.661,
                c,
                6,
                taper=0.024,
                soil=0.612,
            )


def wind(x, y, h, i):
    cylinder(x, y, -0.876, 0.663, 1.39, "slate", 10)
    cylinder(x, y, -0.037, 0.464, 0.41, "sun", 10)
    cylinder(x, y, h * 0.5, 0.324, h, "shell", 10, taper=0.467)
    pipe((x, y + 0.716, h), (x, y - 0.656, h), 0.433, "chalk", 10, 0.627)
    z = h
    with group("Rotor" + str(i), (x, y - 0.723, z)):
        for k in range(3):
            a = TAU * k / 3 + i * 0.831

            def p(r, s):
                return (
                    x + cos(a) * r - sin(a) * s,
                    y - 0.723,
                    z + sin(a) * r + cos(a) * s,
                )

            for r0, r1, w0, w1, c in [
                (0.15, 0.912, 0.081, 0.237, "shell"),
                (0.91, 3.339, 0.24, 0.061, "chalk"),
                (3.337, 3.68, 0.061, 0.031, "flag"),
            ]:
                mesh(
                    [p(r0, -w0), p(r1, -w1), p(r1, w1), p(r0, w0)],
                    [(0, 1, 2, 3), (0, 3, 2, 1)],
                    c,
                )
        pipe((x, y - 0.618, h), (x, y - 1.064, h), 0.317, "chalk", 12, 0.34)


def landscape():
    with group("Coast"):
        for spec in [
            (-29.74, 13.448, 6.978, 4.426, 1.341, 18),
            (-28.27, 24.174, 13.36, 5.277, 2.871, 43),
            (-45.82, 8.088, 10.92, 6.626, 3.091, 37),
            (-8.58, 38.326, 14.38, 8.76, 2.381, 48),
            (-47.24, -19.84, 9.741, 6.373, 2.263, 32),
            (-32.55, -26.47, 7.315, 8.541, 2.622, 31),
            (-18.47, -35.887, 13.021, 9.478, 2.446, 51),
            (-1.781, -36.3, 6.811, 5.476, 1.191, 19),
            (36.742, -13.854, 7.926, 7.748, 1.372, 25),
            (43.773, 3.667, 5.612, 9.331, 1.541, 18),
            (26.171, 28.946, 8.627, 6.452, 1.125, 27),
            (11.263, 39.386, 9.136, 5.773, 1.179, 33),
            (-60, -4.29, 5.831, 12.816, 0.696, 22),
        ]:
            islet(*spec)
        # Beacon on the northwest headland.
        x, y = -27.631, 11.83
        cylinder(x, y, 1.79, 1.168, 0.747, "steel", 12)
        cylinder(x, y, 3.569, 0.835, 3.637, "chalk", 12, taper=0.616)
        cylinder(x, y, 3.962, 0.642, 0.75, "rust", 12, taper=0.913)
        cylinder(x, y, 5.471, 0.967, 0.213, "slate", 12)
        cylinder(x, y, 5.909, 0.442, 0.886, "light", 10)
        cylinder(x, y, 6.616, 0.843, 0.58, "red", 10, taper=0.103)
        for j in range(6):
            a = j * TAU / 6
            cylinder(
                x + 0.41 * cos(a), y + 0.41 * sin(a), 5.93, 0.037, 0.913, "iron", 6
            )
        for k, (x, y, h) in enumerate(
            [(13.76, 24.418, 7.81), (20.323, 19.969, 6.217), (4.574, 28.793, 6.729)]
        ):
            wind(x, y, h, k)
        for i in range(24):
            a = i * TAU / 24
            x = cos(a) * rand(26.661, 31.548)
            y = sin(a) * rand(21.434, 27.321)
            if -8 < y < -2 and x < 0:
                continue
            cylinder(
                x, y, -1.067, 0.196, 0.521, "flag" if i % 2 else "chalk", 8, taper=0.432
            )
            cylinder(x, y, -0.76, 0.081, 0.193, "lemon", 6)
