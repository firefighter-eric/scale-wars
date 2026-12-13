"""Modular decks and working machinery. Pivots stay in the same world space as the site."""

from math import cos, pi, sin

from campus import floor
from geometry import annulus, box, cylinder, group, locate, mesh, pipe, TAU


def institute():
    # Fit the expansion between the podium and the existing two-storey overhang.
    with group("Gallery"):
        floor(-4.14, 4.62, 7.95, 10.79, 7.64, 1.74, 1)
        for j in range(5):
            x = -8.63 + 1.744 * j
            with locate(x, 0.59, 8.105):
                pipe((0, 0, 0), (0.92, 0, 1.412), 0.073, "chalk", 6)
                pipe((0.92, 0, 1.412), (1.744, 0, 0), 0.073, "chalk", 6)
        for j in range(4):
            y = 1.34 + j * 1.575
            pipe((1.473, y, 8.057), (1.473, y + 1.174, 9.514), 0.075, "shell", 6)
        box(-4.21, 0.493, 8.007, 9.887, 0.1, 0.106, "ice")
        box(1.49, 4.65, 8.007, 0.124, 6.872, 0.104, "ice")
    with group("Library"):
        floor(-11.03, -10.15, 4.068, 9.64, 5.32, 1.823, 0, True)
        for j in range(7):
            box(-15.5 + j * 0.47, -12.98, 4.94, 0.092, 0.411, 1.68, "oak")
        for j in range(5):
            box(-6.13, -12.41 + 0.638 * j, 4.94, 0.197, 0.113, 1.59, "warm")
        box(-11, -13.093, 5.639, 8.878, 0.073, 0.092, "sun")


def observatory():
    # A ring of individual laboratory windows below the moving dome.
    x, y = -15.73, 3.03
    with group("Survey"):
        cylinder(x, y, 4.568, 3.293, 1.45, "dark", 32, bevel=0.044)
        cylinder(x, y, 5.211, 3.734, 0.198, "chalk", 32, bevel=0.054)
        cylinder(x, y, 3.973, 3.613, 0.212, "trim", 32)
        annulus(x, y, 5.333, 3.434, 0.135, "cyan", 36)
        cylinder(x, y, 5.089, 3.61, 0.085, "ice", 32)
        for i in range(32):
            a = i * TAU / 32
            with locate(x + 3.31 * sin(a), y - 3.31 * cos(a), 4.592, a):
                box(
                    0,
                    0,
                    0,
                    0.579,
                    0.11,
                    0.871,
                    ["pane", "34818d", "gold", "blue"][i % 4],
                )
                box(-0.302, -0.041, 0, 0.072, 0.296, 1.135, "shell")
                if i % 3 == 0:
                    box(0, -0.076, -0.302, 0.413, 0.048, 0.071, "lemon")

    # A parabolic receiver, with its support tower and actuator on a shared base.
    x, y = -13.48, 10.61
    with group("Receiver"):
        cylinder(x, y, 0.22, 2.094, 0.426, "trim", 20, bevel=0.04)
        for height, width, hue in [
            (0.59, 1.523, "chalk"),
            (1.031, 1.064, "alloy"),
            (1.238, 0.952, "ice"),
        ]:
            cylinder(x, y, height, width, 0.366, hue, 16)
        cylinder(x, y, 2.239, 0.725, 2.143, "shell", 10, taper=0.52)
        for i in range(5):
            a = i * TAU / 5
            pipe(
                (x + 1.18 * cos(a), y + 1.18 * sin(a), 0.78),
                (x, y, 3.1),
                0.097,
                "steel",
            )
        cylinder(x, y, 3.097, 0.624, 0.32, "iron", 12)
        cylinder(x, y, 3.274, 0.579, 0.125, "sun", 12)
    z = 3.354
    with group("Dish", (x, y, z)):

        def pole(u, v, w):
            # Face the bay and tilt the aperture up from the horizon.
            return (
                x + 0.894 * u - 0.274 * v + 0.354 * w,
                y + 0.447 * u + 0.548 * v - 0.708 * w,
                z + 0.792 * v + 0.614 * w,
            )

        def curve(r, a):
            return pole(r * cos(a), r * sin(a), 0.208 * r * r)

        for i in range(24):
            a = i * TAU / 24
            b = (i + 1) * TAU / 24
            for j in range(4):
                r = j * 0.469
                u = r + 0.469
                mesh(
                    [curve(r, a), curve(u, a), curve(u, b), curve(r, b)],
                    [(0, 1, 2, 3) if j else (0, 1, 2)],
                    "chalk" if i % 4 else "shell",
                )
            pipe(curve(1.876, a), curve(1.876, b), 0.058, "steel", 5)
            if i % 6 == 0:
                pipe(curve(1.662, a), pole(0, 0, 1.707), 0.044, "alloy", 5)
                pipe(pole(0, 0, -0.19), curve(1.876, a), 0.06, "trim", 5)
        pipe(pole(0, 0, 1.55), pole(0, 0, 1.938), 0.197, "flag", 10)
        pipe((x, y, z), pole(0, 0, -0.24), 0.284, "slate", 10)


def machine_hall():
    # Server blades are visible through the front windows. Deck depth aligns with MachineHall.
    x, y = 11.47, 5.68
    with group("BladeDeck"):
        box(x, y, 2.647, 14.04, 13.51, 0.223, "chalk", 0.36, 0.036)
        box(x, y, 3.407, 13.536, 12.93, 1.443, "ink", 0.35)
        box(x, y, 4.179, 13.914, 13.236, 0.221, "alloy", 0.41)
        for j in range(4):
            u = 6.92 + j * 3.03
            box(u, -0.847, 3.442, 2.87, 0.221, 1.294, "midnight")
            box(u - 1.477, -0.844, 3.413, 0.122, 0.292, 1.409, "steel")
            for i in range(4):
                for k in range(4):
                    v = u - 1.044 + i * 0.697
                    z = 2.963 + k * 0.313
                    box(v, -0.966, z, 0.614, 0.118, 0.238, "slate")
                    box(
                        v,
                        -1.033,
                        z,
                        0.509,
                        0.05,
                        0.089,
                        "lemon" if (k + i + j) % 6 == 0 else "cyan",
                    )
        for j in range(12):
            v = 0.063 + j * 1.019
            box(18.32, v, 3.397, 0.249, 0.853, 1.365, "bay")
            for i in range(3):
                box(18.465, v, 3.08 + i * 0.362, 0.087, 0.753, 0.134, "steel")
        box(18.498, 5.661, 4.041, 0.128, 12.51, 0.083, "cyan")
        box(x, -0.969, 4.178, 12.77, 0.075, 0.118, "ice")
        for sign in [-1, 1]:
            box(x + 6.485 * sign, -0.764, 3.406, 0.497, 0.603, 1.541, "shell", 0.093)
            box(x + 6.485 * sign, -1.069, 3.406, 0.207, 0.045, 1.443, "flag")


def crane():
    # A fixed tower, rotating truss and separate suspended load.
    x, y = 19.613, 0.936
    with group("Construction"), locate(x, y):
        box(0, 0, 0.206, 2.198, 2.126, 0.382, "steel", 0.211, 0.057)
        box(0, 0, 0.511, 1.727, 1.687, 0.25, "flag", 0.118)
        for j in range(4):
            with locate(0, 0, 0, j * pi / 2):
                box(0.464, 0.464, 5.739, 0.139, 0.139, 10.384, "ffac31")
                for i in range(9):
                    z = 0.695 + i * 1.135
                    s = (-1) ** i
                    pipe(
                        (-0.46 * s, -0.46, z),
                        (0.46 * s, -0.46, z + 1.127),
                        0.049,
                        "ffa423",
                        5,
                    )
                    box(0, -0.47, z, 1.007, 0.079, 0.075, "ffc367")
        box(0, 0, 10.788, 1.52, 1.52, 0.247, "iron")
        cylinder(0, 0, 11.006, 0.684, 0.237, "slate", 16)

    with group("Jib", (x, y, 11.13)), locate(x, y, 11.13):
        box(0, 0, 0.148, 1.936, 1.865, 0.293, "ffac31", 0.111)
        box(-0.824, -0.497, 0.876, 1.184, 0.937, 1.166, "warm", 0.111)
        box(-0.893, -0.536, 1.03, 1.161, 0.938, 0.559, "bay", 0.103)
        box(-0.724, -0.485, 1.485, 1.453, 1.108, 0.117, "flag", 0.09)
        for side in [-1, 1]:
            pipe((-0.31, side * 0.589, 0.278), (0, 0, 3.261), 0.095, "ffb533", 6)
            pipe(
                (-0.237, side * 0.336, 2.87),
                (-8.227, side * 0.391, 1.167),
                0.037,
                "iron",
                5,
            )
            pipe((0, 0, 3.134), (2.397, side * 0.37, 0.235), 0.057, "slate", 5)
            box(-4.54, side * 0.389, 0.772, 10.498, 0.119, 0.138, "ffab2e")
            for i in range(11):
                u = -9.681 + i * 0.851
                for a in [0.0, 0.846]:
                    pipe(
                        (u + a, side * 0.37, 0.771),
                        (u + 0.423, 0, 1.453),
                        0.052,
                        "ffac31",
                        5,
                    )
        cylinder(0, 0, 3.293, 0.175, 0.253, "sun", 8)
        box(-4.54, 0, 1.493, 10.538, 0.121, 0.126, "ffcc60")
        box(-9.77, 0, 1.101, 0.191, 0.963, 0.953, "rust")
        box(1.608, 0, 0.324, 2.733, 1.064, 0.203, "ffa423")
        for i in range(3):
            box(1.85 + i * 0.39, 0, -0.053, 0.35, 1.139, 1.129, "steel")
        box(-5.862, 0, 0.635, 0.88, 0.913, 0.355, "ink")
        box(-5.862, 0, 0.439, 0.763, 0.813, 0.059, "sun")

    # Two guide wires. Scale along local vertical about the trolley pivot.
    with group("Cables", (x - 5.862, y, 11.569)), locate(x - 5.862, y, 11.569):
        for s in [-1, 1]:
            box(0, s * 0.292, -0.5, 0.042, 0.043, 1.0, "dark")
    with group("Delivery", (x - 5.862, y, 9.959)), locate(x - 5.862, y, 9.959):
        box(0, 0, -0.118, 0.413, 0.729, 0.253, "ffab2e")
        for j in [-1, 1]:
            for s in [-1, 1]:
                pipe(
                    (0, s * 0.25, -0.156),
                    (0.815 * j, s * 0.506, -0.831),
                    0.035,
                    "iron",
                    5,
                )
        box(0, 0, -1.197, 1.899, 1.22, 0.854, "e97e30", 0.042, 0.025)
        box(0, 0, -0.756, 1.941, 1.262, 0.143, "ffcf77", 0.064)
        for j in [-1, 1]:
            box(0.711 * j, 0, -1.179, 0.135, 1.258, 0.9, "shell")
        for i in range(4):
            box(-0.438 + i * 0.29, -0.618, -1.183, 0.122, 0.088, 0.528, "c45422")


def extensions():
    institute()
    observatory()
    machine_hall()
    crane()
