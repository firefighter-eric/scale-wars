"""Buildings, research equipment and small-scale landscape architecture."""

from random import Random
from geometry import (
    box,
    cylinder,
    mesh,
    annulus,
    blob,
    pipe,
    mark,
    group,
    locate,
    sin,
    cos,
    pi,
    TAU,
)

rng = Random(1701)
pick = rng.choice
rand = rng.uniform


def tree(x, y, z=0, h=2.5, kind="tree"):
    with locate(x, y, z):
        if kind == "pine":
            cylinder(0, 0, h * 0.21, h * 0.044, h * 0.42, "bark", 6)
            dark = pick(["fir", "12554a", "teal", "1e6457"])
            for i, c in enumerate(
                [
                    dark,
                    pick(["pine", "167159", "teal"]),
                    pick(["36845c", "30996e", "fern"]),
                ]
            ):
                cylinder(
                    0,
                    0,
                    h * (0.42 + 0.2 * i),
                    h * (0.235 - 0.036 * i),
                    h * (0.49 - 0.032 * i),
                    c,
                    7,
                    taper=0.04,
                    soil=0.6,
                )
            return
        cylinder(0, 0, h * 0.29, h * 0.041, h * 0.58, "bark", 6, taper=0.68)
        tints = pick(
            [
                ["pine", "shrub", "fern"],
                ["fern", "grass", "lawn"],
                ["608947", "83ac48", "b6ce56"],
                ["teal", "35a571", "62c47d"],
            ]
        )
        if kind == "cherry":
            tints = pick(
                [["de6462", "blossom", "peach"], ["e67c85", "f29399", "petals"]]
            )
        if kind == "gold":
            tints = ["d77d38", "f39a3d", "ffcb5f"]
        a = rand(0, TAU)
        for i in range(2):
            u = cos(a + pi * i) * h * 0.17
            v = sin(a + pi * i) * h * 0.17
            pipe((0, 0, h * 0.32), (u, v, h * 0.58), h * 0.026, "bark", 5, 0.75)
            blob(
                u,
                v,
                h * (0.57 + 0.08 * i),
                h * 0.235,
                h * 0.235,
                h * 0.218,
                tints[i],
                6,
            )
        blob(0, 0, h * 0.79, h * 0.24, h * 0.248, h * 0.29, tints[2], 7)


def planter(x, y, z, w, d, with_trees=True, leaf="tree"):
    box(x, y, z + 0.17, w, d, 0.34, "shell", 0.14, 0.04)
    box(x, y, z + 0.352, w - 0.13, d - 0.13, 0.12, "pine", 0.12)
    if with_trees:
        n = max(1, int(max(w, d) / 2.18))
        for k in range(n):
            f = (k + 0.5) / n - 0.5
            tree(
                x + f * w if w > d else x,
                y + f * d if d > w else y,
                z + 0.4,
                rand(1.54, 2.38),
                leaf,
            )
    for k in range(int((w + d) / 0.66)):
        blob(
            x + rand(-0.33, 0.33) * w,
            y + rand(-0.33, 0.33) * d,
            z + 0.43,
            0.31,
            0.35,
            rand(0.16, 0.44),
            pick(["grass", "shrub", "sage", "fern"]),
            5,
        )


def bench(x, y, z=0, a=0):
    with locate(x, y, z, a):
        for u in [-0.44, 0.44]:
            box(u, 0, 0.13, 0.1, 0.42, 0.26, "iron")
        for v in [-0.14, 0, 0.14]:
            box(0, v, 0.29, 1.27, 0.12, 0.07, "oak")
        box(0, 0.205, 0.47, 1.27, 0.07, 0.25, "table")


def rail(x, y, z, w, a=0, h=0.53):
    with locate(x, y, z, a):
        n = max(2, int(w / 1.45))
        for i in range(n + 1):
            box(w * (i / n - 0.5), 0, h / 2, 0.052, 0.052, h, "alloy")
        box(0, 0, h, w + 0.06, 0.072, 0.071, "trim")
        box(0, 0, h * 0.47, w, 0.029, 0.032, "steel")


def panel_array(x, y, z, cols, rows):
    with locate(x, y, z):
        for j in range(rows):
            for i in range(cols):
                u = (i - (cols - 1) * 0.5) * 1.13
                v = (j - (rows - 1) * 0.5) * 0.95
                box(u, v, 0.074, 0.96, 0.16, 0.15, "slate")
                box(u, v, 0.18, 1.09, 0.91, 0.1, "alloy")
                box(
                    u,
                    v,
                    0.24,
                    1.024,
                    0.846,
                    0.034,
                    pick(["solar", "284777", "203a6d", "284875"]),
                )
                box(u, v, 0.263, 0.026, 0.84, 0.02, "steel")
                box(u, v, 0.263, 1.02, 0.019, 0.019, "steel")


def fan(x, y, z, r=0.54, spin=None):
    cylinder(x, y, z + 0.058, r, 0.125, "steel", 16)
    cylinder(x, y, z + 0.133, r * 0.87, 0.045, "ink", 16)

    def blades():
        for i in range(5):
            with locate(x, y, z + 0.161, i * TAU / 5):
                mesh(
                    [
                        (0.08, -0.065, 0),
                        (r * 0.76, -0.05, 0.02),
                        (r * 0.67, 0.18, 0.04),
                        (0.12, 0.078, 0.035),
                    ],
                    [(0, 1, 2, 3)],
                    "trim",
                )

    if spin:
        with group(spin, (x, y, z + 0.16)):
            blades()
    else:
        blades()
    cylinder(x, y, z + 0.201, r * 0.21, 0.066, "dark", 10)
    annulus(x, y, z + 0.213, r * 0.75, r * 0.045, "alloy", 20)


def climate(x, y, z, w=2.34, d=1.35):
    box(x, y, z + 0.23, w, d, 0.46, "trim", 0.06, 0.04)
    for j in range(3):
        box(x, y - d / 2 - 0.014, z + 0.125 + j * 0.095, w - 0.2, 0.03, 0.047, "slate")
        box(x + w / 2 + 0.015, y, z + 0.125 + j * 0.095, 0.03, d - 0.2, 0.047, "slate")
    for i in [-1, 1]:
        fan(x + w * i / 4, y, z + 0.463, w * 0.206)


def mast(x, y, z, h=3):
    cylinder(x, y, z + 0.14, 0.27, 0.28, "steel", 10)
    cylinder(x, y, z + h / 2, 0.074, h, "alloy", 8, taper=0.45)
    for i in [-1, 1]:
        box(x + i * 0.145, y, z + h * 0.61, 0.2, 0.12, h * 0.32, "chalk", 0.03)
    cylinder(x, y, z + h * 0.92, 0.048, 0.23, "flag", 8)
    blob(x, y, z + h, 0.084, 0.084, 0.11, "sun", 6)


def windows(w, d, z, h, shade=0, wood=False):
    # Set back the glazing behind the continuous white floor plates.
    box(0, 0, z + h * 0.5, w - 0.18, d - 0.18, h, "bay", 0.39)
    for side, (length, offset) in enumerate([(w, d), (d, w), (w, d), (d, w)]):
        face = side < 2
        with locate(0, 0, 0, side * pi / 2):
            v = -offset / 2
            count = round((length - 0.72) / 0.70)
            step = (length - 0.72) / count
            wall = (
                ["bay", "blue", "pane", "34718d", "397897"]
                if shade == 0
                else ["1e445e", "1e3e59", "pane", "396181"]
            )
            for i in range(count):
                u = (i + 0.5) * step - (length - 0.72) / 2
                tint = pick(wall)
                lit = rng.random() < (0.32 if wood else 0.115)
                if lit:
                    tint = pick(["amber", "gold", "ead6a7", "e9ba82"])
                box(
                    u,
                    v + 0.061,
                    z + h * 0.5,
                    step - 0.034,
                    0.056,
                    h - 0.13,
                    tint,
                    soil=0.51,
                    finish="Window"
                    if lit or (i + side + round(z * 10)) % 6 in (2, 3)
                    else "Matte",
                )
                if face and (i + side) % 3 == 0:
                    box(
                        u + 0.04,
                        v + 0.028,
                        z + h * 0.77,
                        step * 0.63,
                        0.018,
                        0.054,
                        "light" if lit else "cloud",
                    )
                if lit and face:
                    box(u, v + 0.02, z + h * 0.24, step * 0.77, 0.06, 0.14, "cedar")
                box(
                    u + step * 0.5,
                    v,
                    z + h * 0.5,
                    0.087 if wood else 0.043,
                    0.16 if wood else 0.084,
                    h,
                    "oak" if wood else "iron",
                )
            box(0, v - 0.024, z + 0.16, length - 0.7, 0.055, 0.074, "dark")
            if shade == 0 and not wood:
                box(0, v - 0.028, z + h * 0.71, length - 0.79, 0.054, 0.046, "alloy")
            for sign in [-1, 1]:
                box(
                    sign * (length / 2 - 0.37),
                    v,
                    z + h * 0.5,
                    0.13,
                    0.15,
                    h,
                    "shell" if not wood else "cedar",
                )


def floor(x, y, z, w, d, h=1.74, shade=0, wood=False):
    with locate(x, y, z):
        box(
            0,
            0,
            0.1,
            w + 0.3,
            d + 0.3,
            0.23,
            "shell" if not wood else "warm",
            0.5,
            0.042,
        )
        windows(w, d, 0.18, h - 0.36, shade, wood)
        box(0, 0, h - 0.22, w + 0.53, d + 0.53, 0.235, "chalk", 0.57, 0.038)
        box(0, 0, h - 0.05, w + 0.4, d + 0.4, 0.107, "trim", 0.52)
        if not shade:
            box(0, -d / 2 - 0.285, h - 0.245, w * 0.71, 0.047, 0.05, "ice")


def hq():
    with group("Institute"):
        box(-3.87, 4, 0.2, 13.8, 10.8, 0.4, "walk", 0.8, 0.09)
        # Lobby, podium and cantilevered upper floors.
        floor(-3.8, 4, 0.38, 12.33, 9.27, 2.24, 1)
        floor(-3.8, 4, 2.62, 12.94, 9.49, 1.83)
        floor(-4.53, 4.93, 4.45, 10.75, 7.98, 1.75, 1)
        floor(-4.53, 4.93, 6.2, 10.75, 7.98, 1.75, 1)
        for x in [-9.18, -8.71, -8.24, -7.77, -7.3]:
            box(x, 0.832, 6.2, 0.1, 0.45, 3.42, "trim")
        with group("Crown"):
            floor(-3.6, 4.54, 7.95, 11.1, 7.86, 1.74)
            floor(-3.6, 4.54, 9.69, 11.1, 7.86, 1.74)
            box(-3.6, 4.54, 11.48, 11.69, 8.42, 0.18, "chalk", 0.56, 0.072)
            box(-3.6, 4.54, 11.583, 10.94, 7.78, 0.05, "trim", 0.39)
            # Ceramic sun fins and the illuminated observatory sign.
            for x in [-8.82, -8.35, -7.88, -7.41, -6.94]:
                box(x, 0.474, 9.61, 0.11, 0.45, 3.46, "shell")
            for y in [5.77, 6.25, 6.73, 7.21]:
                box(2.043, y, 9.6, 0.48, 0.138, 3.52, "chalk")
            box(-2.7, 0.36, 9.72, 4.1, 0.43, 3.59, "ink", 0.14, 0.045)
            box(-2.7, 0.115, 9.72, 3.86, 0.08, 3.35, "dark")
            box(2.02, 2.86, 9.72, 0.39, 3.49, 3.59, "ink", 0.14)
            # Side elevation continues the window rhythm instead of a second sign.
            for i in range(4):
                box(2.23, 1.56 + i * 0.84, 9.73, 0.13, 0.73, 3.47, "pane")
                box(2.31, 1.13 + i * 0.84, 9.72, 0.11, 0.09, 3.5, "shell")
            box(2.32, 2.83, 9.72, 0.1, 3.49, 0.18, "shell")
        with group("Identity"):
            mark(-2.7, 0.059, 9.71, 2.61)
            # Edge lights are recoloured together with the crest in the real-time scene.
            box(-3.6, 0.323, 11.376, 10.62, 0.033, 0.082, "cyan")
            box(2.247, 4.54, 11.376, 0.04, 7.14, 0.082, "cyan")
            box(-3.6, 8.744, 11.376, 10.62, 0.033, 0.082, "cyan")
            box(-9.449, 4.54, 11.376, 0.04, 7.14, 0.082, "cyan")
        for x in [-9.68, -0.03, 1.99]:
            box(x, -0.784, 2.33, 0.175, 0.21, 3.93, "shell")
        # Entrance stairs, planters and cantilever awning.
        for i in range(4):
            box(
                -4.28,
                -1.97 + i * 0.254,
                0.055 + i * 0.098,
                4.5 - i * 0.12,
                0.32,
                0.115,
                "chalk",
            )
        box(-4.29, -1.09, 0.39, 4.22, 0.65, 0.14, "trim")
        for i in range(4):
            box(
                -5.47 + i * 0.79,
                -0.704,
                1.277,
                0.733,
                0.164,
                1.78,
                "blue" if i in (1, 2) else "dark",
            )
        for x in [-6.48, -2.08]:
            cylinder(x, -1.84, 1.12, 0.067, 2.13, "steel", 8)
        box(-4.28, -1.56, 2.163, 5.1, 2.04, 0.21, "chalk", 0.2, 0.04)
        box(-4.28, -2.58, 2.15, 4.77, 0.035, 0.063, "aqua")
        planter(-8.24, -1.33, 0.035, 2.65, 1.03, True, "cherry")
        planter(0.06, -1.37, 0.035, 2.51, 0.98)
        planter(-3.7, 0.095, 4.45, 7.07, 0.8, True)
        planter(1.58, 5.84, 4.45, 0.73, 5.44, False)
        with group("Crown"):
            # Mechanical penthouse, solar canopy, roof garden.
            box(-6.14, 5.55, 12.08, 4.62, 4.36, 1.0, "shell", 0.25, 0.05)
            box(-6.14, 5.55, 12.58, 4.77, 4.5, 0.16, "chalk", 0.27, 0.04)
            panel_array(-6.14, 5.45, 12.67, 4, 4)
            for j in range(3):
                box(-3.819, 5.44, 11.91 + j * 0.17, 0.05, 3.62, 0.081, "slate")
            mast(-2.39, 7.46, 11.6, 3.47)
            climate(-0.45, 6.52, 11.6)
            for j in range(2):
                pipe(
                    (-3.89, 5.73 + j * 0.3, 11.83),
                    (-1.34, 5.73 + j * 0.3, 11.83),
                    0.072,
                    "chalk",
                )
            box(-0.638, 2.84, 11.633, 3.98, 3.51, 0.13, "table", 0.21)
            for j in range(8):
                box(-0.66, 1.39 + 0.409 * j, 11.705, 3.83, 0.045, 0.021, "walnut")
            planter(-2.2, 2.78, 11.72, 0.77, 3.25, True, "gold")
            planter(-5.99, 1.53, 11.62, 4.79, 1.17)
            rail(-2.7, 0.779, 11.61, 7.92)
            rail(1.845, 3.13, 11.61, 4.38, pi / 2)
            for y in [2.2, 3.6]:
                cylinder(-0.29, y, 11.977, 0.48, 0.09, "warm", 10)
                cylinder(-0.29, y, 11.83, 0.08, 0.27, "iron", 8)
                for x in [-1.04, 0.46]:
                    cylinder(x, y, 11.89, 0.2, 0.29, "chalk", 8)
        # Glass passage to the compute wing.
        box(3.24, 4.43, 2.46, 4.22, 1.42, 0.23, "shell")
        box(3.24, 4.43, 3.14, 4.17, 1.16, 1.23, "pane")
        for x in [2.53, 3.21, 3.89, 4.57]:
            box(x, 4.43, 3.14, 0.085, 1.31, 1.32, "iron")
        box(3.24, 4.43, 3.82, 4.25, 1.6, 0.21, "chalk", 0.12)
        box(3.24, 3.688, 2.46, 4, 0.035, 0.054, "cyan")


def observatory():
    x, y = -15.73, 3.03
    with group("Observatory"):
        cylinder(x, y, 0.24, 4.63, 0.45, "trim", 36, bevel=0.075)
        for j in range(2):
            z = 0.47 + 1.61 * j
            cylinder(x, y, z + 0.12, 4.13 - j * 0.27, 0.2, "chalk", 36)
            cylinder(x, y, z + 0.81, 3.86 - j * 0.27, 1.27, "bay", 36)
            for i in range(36):
                a = i * TAU / 36
                r = 3.85 - j * 0.27
                with locate(x + r * sin(a), y - r * cos(a), z, a):
                    box(
                        0,
                        0,
                        0.82,
                        0.61,
                        0.075,
                        1.04,
                        pick(["pane", "blue", "cloud", "blue", "gold", "bay"]),
                        finish="Window" if i % 4 == 0 else "Matte",
                    )
                    box(0.327, -0.096, 0.8, 0.059, 0.22, 1.19, "shell")
            cylinder(x, y, z + 1.472, 4.25 - j * 0.27, 0.29, "chalk", 36, bevel=0.052)
            cylinder(x, y, z + 1.306, 4.12 - j * 0.27, 0.048, "aqua", 36)
        cylinder(x, y, 3.72, 3.37, 0.25, "dark", 36)
        annulus(x, y, 3.86, 3.25, 0.075, "cyan", 36)
        with group("Telescope", (x, y, 3.85)):
            cylinder(x, y, 4.12, 2.65, 0.58, "alloy", 32)
            # Split dome with a recessed observation slot, individually clad panels.
            for band in range(7):
                a = band * pi / 14
                b = (band + 1) * pi / 14
                for k in range(24):
                    if k in (20, 21, 8, 9):
                        continue
                    u = k * TAU / 24
                    v = u + TAU / 24

                    def vertex(i, j):
                        return (
                            x + 2.69 * cos(i) * cos(j),
                            y + 2.69 * cos(i) * sin(j),
                            4.39 + 2.69 * sin(i),
                        )

                    pts = [vertex(a, u), vertex(a, v), vertex(b, v), vertex(b, u)]
                    mesh(
                        pts,
                        [(0, 1, 2, 3) if band < 6 else (0, 1, 2)],
                        "shell" if k % 3 == 0 else "chalk",
                    )
            blob(x, y, 4.48, 2.44, 2.44, 2.38, "ink", 16)
            axis = (0.47, -0.69, 0.57)

            def point(s):
                return tuple(q + k * s for q, k in zip((x, y, 4.37), axis))

            pipe(point(0.3), point(3.72), 0.56, "steel", 20)
            pipe(point(3.29), point(3.84), 0.721, "chalk", 20)
            pipe(point(3.845), point(3.89), 0.57, "dark", 20)
            pipe(point(3.892), point(3.922), 0.42, "aqua", 20)
        for j in [0, 1]:
            mast(-18.83 + j * 2.68, 7.53, 0.04, 3.23 + j)
        for i in range(3):
            box(x, -1.833 + i * 0.221, 0.077 + i * 0.145, 2.76, 0.25, 0.15, "shell")
        box(x, -1.12, 1.98, 2.96, 1.3, 0.22, "shell", 0.18)


def compute():
    with group("Compute"):
        x, y = 11.47, 5.68
        box(x, y, 0.25, 14.34, 13.82, 0.52, "slate", 0.65, 0.1)
        box(x, y, 0.64, 13.94, 13.42, 0.36, "shell", 0.54, 0.055)
        box(x, y, 1.64, 13.5, 12.84, 1.97, "iron", 0.27)
        # Forward ventilated facade and side heat exchangers.
        for i in range(16):
            u = 5.55 + i * 0.79
            box(u, -0.774, 1.72, 0.69, 0.11, 1.65, "ink")
            for k in range(3):
                box(u, -0.846, 1.23 + 0.426 * k, 0.57, 0.066, 0.066, "steel")
        for i in range(16):
            v = -0.28 + 0.8 * i
            box(18.251, v, 1.76, 0.135, 0.65, 1.59, "bay")
            box(18.321, v - 0.35, 1.76, 0.157, 0.12, 1.77, "trim")
        with group("MachineHall"):
            box(x, y, 2.677, 13.93, 13.36, 0.31, "trim", 0.37, 0.068)
            box(x, y, 2.839, 13.41, 12.92, 0.068, "dark", 0.29)
            box(x, -1.06, 2.636, 12.87, 0.075, 0.119, "aqua")
            # Recessed open machine floor, raised utility wall and cable trays.
            box(11.48, 3.58, 2.91, 12.89, 8.31, 0.08, "alloy")
            for i in range(7):
                box(5.33 + 2.06 * i, 3.58, 2.958, 0.06, 7.94, 0.024, "shell")
            for j in range(5):
                box(x, 0.1 + 1.73 * j, 2.955, 12.64, 0.072, 0.018, "slate")
            box(x, 9.98, 3.94, 13.19, 4.24, 2.26, "shell", 0.3)
            box(x, 7.83, 4, 12.45, 0.1, 1.77, "slate")
            for j in range(3):
                pipe(
                    (5.45, 7.68, 3.27 + 0.44 * j),
                    (17.48, 7.68, 3.27 + 0.44 * j),
                    0.117,
                    "flag" if j == 2 else "steel",
                )
            box(x, 10.05, 5.09, 13.47, 4.57, 0.16, "chalk", 0.26, 0.04)
            box(x, 10.05, 5.189, 12.91, 3.99, 0.055, "alloy", 0.23)
            for i in range(5):
                u = 6.62 + i * 2.427
                fan(u, 10.43, 5.247, 1.09, "Chiller" + str(i))
                for j in range(3):
                    box(u, 8.44 + j * 0.23, 5.282, 1.99, 0.115, 0.148, "ink")
            for side in [4.82, 18.13]:
                box(side, 3.79, 3.97, 0.399, 8.98, 2.44, "shell", 0.11)
                box(side, 3.79, 5.239, 0.61, 9.39, 0.24, "chalk", 0.14)
                for i in range(7):
                    box(
                        side + 0.21, 0.135 + 1.161 * i, 4.09, 0.085, 0.84, 1.77, "alloy"
                    )
                box(side + 0.291, 3.79, 4.88, 0.09, 8.63, 0.126, "cyan")
            # Front drop-away wall leaves the individual racks visible at the play camera angle.
            box(x, -0.664, 3.271, 13.29, 0.44, 0.74, "shell", 0.1)
            box(x, -0.932, 3.275, 12.63, 0.11, 0.4, "ink")
            for i in range(3):
                box(6.39 + i * 3.91, -1.002, 3.271, 2.81, 0.05, 0.086, "lamp")
            for i in range(4):
                u = 6.92 + i * 3.03
                box(u, 3.72, 2.994, 2.21, 7.55, 0.078, "ink")
                for s in [-1, 1]:
                    box(u + 1.01 * s, 3.718, 3.043, 0.042, 7.24, 0.022, "sun")
                for step in range(4):
                    for sign in [-1, 1]:
                        box(
                            u + sign * 0.81,
                            0.631 + step * 1.875,
                            3.04,
                            0.089,
                            1.17,
                            0.068,
                            "steel",
                        )
                    box(u, 0.852 + step * 1.875, 3.033, 1.318, 0.621, 0.062, "dark")
                    for k in range(3):
                        box(
                            u - 0.326 + k * 0.326,
                            0.852 + step * 1.875,
                            3.067,
                            0.08,
                            0.527,
                            0.024,
                            "alloy",
                        )
                # Each capacity bank has a separate origin for expansion animation.
                with group("Bank" + str(i), (u, 3.618, 2.99)):
                    for j in range(5):
                        v = 0.664 + j * 1.491
                        box(u, v, 3.98, 1.84, 1.149, 1.94, "midnight", 0.08, 0.05)
                        box(u, v, 4.977, 1.68, 1.076, 0.103, "steel", 0.047)
                        box(u, v, 5.046, 1.42, 0.85, 0.054, "dark")
                        for k in range(3):
                            box(
                                u,
                                v - 0.598,
                                3.568 + k * 0.443,
                                1.61,
                                0.069,
                                0.319,
                                "slate",
                            )
                            box(
                                u + 0.421,
                                v - 0.641,
                                3.57 + k * 0.443,
                                0.56,
                                0.043,
                                0.066,
                                "cyan" if k != 1 else "lemon",
                            )
                            box(
                                u + 0.93,
                                v,
                                3.574 + k * 0.443,
                                0.047,
                                0.82,
                                0.072,
                                "blue",
                            )
                        box(u, v + 0.25, 5.085, 1.16, 0.112, 0.03, "aqua")
                        box(u, v - 0.202, 5.085, 1.16, 0.112, 0.03, "alloy")
                        box(u + 0.94, v - 0.415, 4.01, 0.059, 0.058, 1.69, "aqua")
        for i in range(3):
            u = 8.9 + i * 2.51
            box(u, -1.16, 1.27, 2.24, 0.56, 1.97, "trim", 0.083)
            box(u, -1.445, 1.23, 1.82, 0.119, 1.66, "dark")
            for j in range(4):
                box(u, -1.519, 0.741 + j * 0.33, 1.68, 0.036, 0.061, "steel")
            box(u, -1.631, 2.26, 2.31, 0.97, 0.13, "flag")
        for i in range(4):
            v = 3.24 + i * 2.318
            cylinder(19.91, v, 1.84, 0.81, 3.68, "trim", 14, bevel=0.12)
            cylinder(19.91, v, 3.23, 0.83, 0.272, "flag", 14)
            cylinder(19.91, v, 3.73, 0.531, 0.21, "steel", 12)
            pipe((18.139, v, 3.89), (19.923, v, 3.89), 0.116, "shell")
        mast(17.648, 12.078, 2.839, 3.81)


def commons():
    with group("Commons"):
        # Two stepped wings frame a planted terrace and a timber louvre facade.
        box(-9.578, -10.98, 0.2, 13.36, 7.87, 0.38, "walk", 0.68, 0.067)
        floor(-9.61, -10.88, 0.395, 12.157, 6.904, 1.85, 1, True)
        floor(-11.03, -10.15, 2.245, 9.64, 5.32, 1.823, 0, True)
        with group("Terrace"):
            box(-11.02, -10.141, 4.103, 9.976, 5.732, 0.186, "warm", 0.48, 0.06)
            box(-11.044, -10.133, 4.227, 9.384, 5.117, 0.096, "grass", 0.32)
            box(-10.047, -10.14, 4.286, 6.633, 4.231, 0.117, "deck", 0.268)
            for j in range(11):
                box(-10.2, -11.929 + 0.36 * j, 4.357, 6.01, 0.037, 0.025, "walnut")
            for x in [-15.03, -13.44]:
                tree(x, -10.228 + rand(-0.82, 0.83), 4.29, rand(1.85, 2.61), "cherry")
            rail(-10.84, -12.602, 4.31, 8.52)
            rail(-6.38, -10.1, 4.31, 4.11, pi / 2)
        rail(-8.86, -14.141, 2.3, 9.91)
        rail(-3.625, -10.85, 2.3, 5.942, pi / 2)
        planter(-4.419, -9.93, 2.284, 1.439, 4.738, True)
        with group("Terrace"):
            for u in [-11.62, -8.67]:
                cylinder(u, -9.83, 4.62, 0.141, 0.56, "slate", 6)
                cylinder(u, -9.83, 4.91, 0.644, 0.098, "shell", 10)
                for j in range(4):
                    cylinder(
                        u + cos(j * pi / 2) * 0.898,
                        -9.83 + sin(j * pi / 2) * 0.898,
                        4.59,
                        0.247,
                        0.448,
                        "chalk",
                        8,
                    )
                pipe((u, -9.83, 4.876), (u, -9.83, 5.797), 0.052, "ink")
                cylinder(
                    u,
                    -9.83,
                    5.935,
                    1.207,
                    0.332,
                    "flag" if u < -10 else "warm",
                    8,
                    taper=0.065,
                )
        for i in range(8):
            box(-8.312 + 0.586 * i, -14.439, 1.296, 0.129, 0.47, 1.826, "oak")
        box(-12.434, -14.649, 2.227, 3.694, 1.517, 0.203, "chalk", 0.13)
        box(-12.431, -15.405, 2.252, 3.665, 0.067, 0.105, "sun")
        for j in range(3):
            box(
                -12.41,
                -15.319 + j * 0.233,
                0.057 + j * 0.126,
                3.442,
                0.3,
                0.129,
                "trim",
            )
        for i in range(2):
            planter(-8.6 + i * 3.34, -15.524, 0.035, 2.89, 0.94, False)


def buildings():
    hq()
    observatory()
    compute()
    commons()
