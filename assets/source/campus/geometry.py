"""Small mesh drafting library. Blender metres, Z up. The GLB export converts once to Y up."""

from collections import defaultdict
from contextlib import contextmanager
from functools import lru_cache
from math import cos, sin, pi
from mathutils import Vector
import bpy

TAU = 2 * pi
# Three shading families keep the mesh count low. The runtime uses COLOR_0 for all finishes.
paints = dict(
    chalk="eef4f0",
    shell="cedede",
    warm="edddc1",
    trim="9bb5c1",
    steel="748da6",
    alloy="516981",
    slate="415669",
    iron="344760",
    dark="203449",
    ink="102133",
    midnight="0a1825",
    pane="376384",
    bay="214865",
    blue="32728e",
    cloud="689fb2",
    amber="e5a059",
    gold="ffd17a",
    rust="e66740",
    red="e64b32",
    flag="fd7642",
    bone="fff1cc",
    bark="715948",
    cedar="ae7048",
    table="be875a",
    oak="dca86d",
    deck="bb8864",
    walnut="815946",
    road="435164",
    walk="a9bac0",
    curb="d2dcd7",
    grass="78ac70",
    fern="64a96f",
    lawn="96c36e",
    sage="aac870",
    shrub="579f69",
    pine="207464",
    fir="125952",
    teal="16796c",
    mint="63d4ac",
    blossom="f5897c",
    peach="ffb592",
    petals="f8b4b8",
    violet="9295e2",
    lilac="bbb6ea",
    orange="ffa33d",
    aqua="30ced0",
    cyan="6ffded",
    ice="cbfffc",
    lemon="ffd876",
    light="fff5cc",
    solar="244365",
    sun="ffab4b",
    lamp="99ebff",
    line="f3f9e8",
    stone="627589",
    rock="41536a",
    cliff="313f58",
    shadow="23344b",
    sand="cbb296",
    pool="39bec8",
    foam="95e8db",
    reef="177e91",
    surf="3ab9bd",
    sea="246385",
)
materials = {}
parts = defaultdict(lambda: [[], [], []])
pivots = {}
layer = "Island"
matrix = (0, 0, 0, 0)
glowing = {"aqua", "cyan", "ice", "lemon", "light", "lamp", "sun"}


@contextmanager
def group(name, pivot=(0, 0, 0)):
    global layer
    previous = layer
    layer = name
    pivots[name] = pivot
    try:
        yield
    finally:
        layer = previous


@contextmanager
def locate(x, y, z=0, angle=0):
    global matrix
    old = matrix
    matrix = (*transform((x, y, z)), old[3] + angle)
    try:
        yield
    finally:
        matrix = old


def transform(p):
    x, y, z, a = matrix
    return (
        x + p[0] * cos(a) - p[1] * sin(a),
        y + p[0] * sin(a) + p[1] * cos(a),
        z + p[2],
    )


@lru_cache(None)
def rgb(c):
    h = paints.get(c, c)
    return tuple((int(h[i : i + 2], 16) / 255) ** 2.2 for i in (0, 2, 4))


def mesh(vertices, faces, color, scales=None, finish=None):
    kind = finish or ("Light" if color in glowing else "Matte")
    points, indices, colors = parts[(layer, kind)]
    base = len(points)
    origin = pivots.get(layer, (0, 0, 0))
    points.extend(tuple(q - o for q, o in zip(transform(p), origin)) for p in vertices)
    indices.extend(tuple(k + base for k in face) for face in faces)
    tint = rgb(color)
    if scales is None:
        colors.extend([tint] * len(vertices))
    else:
        colors.extend(tuple(v * f for v in tint) for f in scales)


def extrude(polygon, z0, z1, color, bevel=0, taper=1, soil=0.82, finish=None):
    n = len(polygon)
    cx = sum(p[0] for p in polygon) / n
    cy = sum(p[1] for p in polygon) / n

    def level(z, t, b=0):
        return [
            (
                cx
                + (x - cx) * t
                - ((x - cx) * b / max(0.001, max(abs(i - cx) for i, j in polygon)))
                if b
                else cx + (x - cx) * t,
                cy
                + (y - cy) * t
                - ((y - cy) * b / max(0.001, max(abs(j - cy) for i, j in polygon)))
                if b
                else cy + (y - cy) * t,
                z,
            )
            for x, y in polygon
        ]

    v = level(z0, 1)
    scales = [soil] * n
    faces = [tuple(reversed(range(n)))]
    rim = (
        [(z1 - bevel, taper, 0, 1), (z1, taper, bevel, 1.07)]
        if bevel
        else [(z1, taper, 0, 1)]
    )
    for z, t, b, shade in rim:
        m = len(v)
        v.extend(level(z, t, b))
        scales.extend([shade] * n)
        faces.extend(
            (m - n + i, m - n + (i + 1) % n, m + (i + 1) % n, m + i) for i in range(n)
        )
    faces.append(tuple(range(len(v) - n, len(v))))
    mesh(v, faces, color, scales, finish)


def rect(x, y, w, d, r=0, n=3):
    a, b = w / 2, d / 2
    if not r:
        return [(x - a, y - b), (x + a, y - b), (x + a, y + b), (x - a, y + b)]
    r = min(r, a * 0.99, b * 0.99)
    vertices = []
    for i, (u, v) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1))):
        for k in range(n + 1):
            angle = (i + k / n) * pi / 2
            vertices.append(
                (x + u * (a - r) + cos(angle) * r, y + v * (b - r) + sin(angle) * r)
            )
    return vertices


def box(x, y, z, w, d, h, c, r=0, b=0, **kw):
    extrude(rect(x, y, w, d, r), z - h / 2, z + h / 2, c, min(h * 0.45, b), **kw)


def ring(x, y, r, n=24, a=0):
    return [
        (x + cos(i * TAU / n + a) * r, y + sin(i * TAU / n + a) * r) for i in range(n)
    ]


def cylinder(x, y, z, r, h, c, n=20, **kw):
    extrude(ring(x, y, r, n), z - h / 2, z + h / 2, c, **kw)


def pipe(a, b, r, c, n=6, tip=1):
    a, b = Vector(a), Vector(b)
    axis = (b - a).normalized()
    if axis.length < 0.1:
        return
    right = (
        axis.cross(Vector((0, 0, 1) if abs(axis.z) < 0.98 else (1, 0, 0))).normalized()
        * r
    )
    up = axis.cross(right)
    circle = [right * cos(i * TAU / n) + up * sin(i * TAU / n) for i in range(n)]
    mesh(
        [a + d for d in circle] + [b + d * tip for d in circle],
        [tuple(reversed(range(n))), tuple(range(n, 2 * n))]
        + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)],
        c,
    )


def annulus(x, y, z, r, t, c, n=32, angle=TAU):
    v = []
    for i in range(n + 1):
        a = i * angle / n
        v.extend([(x + cos(a) * q, y + sin(a) * q, z) for q in [r - t, r]])
    mesh(v, [(i, i + 1, i + 3, i + 2) for i in range(0, n * 2, 2)], c)


def blob(x, y, z, rx, ry, rz, c, n=7):
    # Low polygon crowns and boulders, faceted with offset latitude rings.
    v = []
    for j, (h, q) in enumerate([(-0.92, 0.36), (-0.26, 1), (0.46, 0.87), (0.94, 0.35)]):
        for i in range(n):
            a = (i + 0.39 * j) * TAU / n
            v.append((x + rx * q * cos(a), y + ry * q * sin(a), z + rz * h))
    faces = [tuple(reversed(range(n))), tuple(range(3 * n, 4 * n))]
    for j in range(3):
        for i in range(n):
            k = j * n + i
            m = j * n + (i + 1) % n
            faces.extend([(k, m, m + n), (k, m + n, k + n)])
    mesh(v, faces, c, [0.49] * n + [0.75] * n + [1] * n + [1.14] * n)


def mark(x, y, z, w, material="cyan", side=False):
    # Scale Wars crest, mounted on a facade. Points are counter-clockwise as seen from the bay.
    for points in [
        [(0, 0), (8, 0), (25, 29), (17, 29)],
        [(12, 0), (20, 0), (31, 18), (27, 25)],
        [(24, 0), (34, 0), (38, 7), (33, 15)],
    ]:
        vertices = []
        for a, b in points:
            s = (a - 19) * w / 38
            vertices.append(
                (x if side else x + s, y + s if side else y, z + (b - 14.5) * w / 38)
            )
        mesh(vertices, [tuple(range(len(vertices)))], material)


def assemble():
    for (name, kind), (points, indices, colors) in parts.items():
        if not points:
            continue
        label = name if kind == "Matte" else name + "_" + kind
        data = bpy.data.meshes.new(label)
        data.from_pydata(points, [], indices)
        data.update()
        attr = data.color_attributes.new(
            name="Paint", type="BYTE_COLOR", domain="POINT"
        )
        import numpy as np

        rgba = np.ones((len(points), 4), dtype=np.float32)
        rgba[:, :3] = np.asarray(colors)
        attr.data.foreach_set("color", rgba.ravel())
        obj = bpy.data.objects.new(label, data)
        obj.location = pivots.get(name, (0, 0, 0))
        bpy.context.scene.collection.objects.link(obj)
        if kind not in materials:
            mat = bpy.data.materials.new(kind)
            mat.use_nodes = True
            nodes = mat.node_tree.nodes
            bs = nodes.get("Principled BSDF")
            paint = nodes.new("ShaderNodeVertexColor")
            paint.layer_name = "Paint"
            paint.location = (-550, 250)
            mat.node_tree.links.new(paint.outputs[0], bs.inputs["Base Color"])
            bs.inputs["Roughness"].default_value = 0.83
            if kind == "Light":
                mat.node_tree.links.new(paint.outputs[0], bs.inputs["Emission Color"])
                bs.inputs["Emission Strength"].default_value = 1.5
            materials[kind] = mat
        data.materials.append(materials[kind])
    print(
        "ASSEMBLED",
        len(parts),
        "meshes",
        sum(len(v) for v, _, _ in parts.values()),
        "vertices",
        flush=True,
    )
