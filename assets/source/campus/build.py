"""Entry point for background, factory-startup Blender, without external models."""

import sys
from pathlib import Path
from math import radians
import bpy
from mathutils import Vector

source = Path(__file__).resolve().parent
sys.path.insert(0, str(source))
sys.dont_write_bytecode = True
from geometry import assemble
from campus import buildings

root = source.parents[2]
temp = root / ".cache" / "art"
temp.mkdir(exist_ok=True, parents=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
buildings()
from coast import island, landscape, shorelines

island()
landscape()
from expansion import extensions

extensions()
# A sampled shore distance texture keeps water shading independent of coastline complexity.
import numpy as np

size = 768
axis = (np.arange(size, dtype=np.float32) + 0.5) / size * 96 - 48
px, py = np.meshgrid(axis, -axis)
dist = np.full_like(px, 12.0)
for contour in shorelines:
    for (x, y), (u, v) in zip(contour, contour[1:] + contour[:1]):
        dx, dy = u - x, v - y
        crop = (
            slice(
                max(0, int((48 - max(y, v) - 12) * 8)),
                max(0, int((48 - min(y, v) + 12) * 8)),
            ),
            slice(
                max(0, int((48 + min(x, u) - 12) * 8)),
                max(0, int((48 + max(x, u) + 12) * 8)),
            ),
        )
        ax, ay = px[crop] - x, py[crop] - y
        t = np.clip((ax * dx + ay * dy) / (dx * dx + dy * dy), 0.0, 1.0)
        dist[crop] = np.minimum(dist[crop], np.hypot(ax - dx * t, ay - dy * t))
np.rint(dist * 255 / 12).astype("uint8").tofile(temp / "shore.raw")
assemble()

bpy.ops.export_scene.gltf(
    filepath=str(temp / "campus-source.glb"),
    export_format="GLB",
    export_vertex_color="ACTIVE",
    export_normals=True,
    export_yup=True,
    export_animations=False,
    export_tangents=False,
    export_extras=False,
    export_texcoords=False,
)

# Match the first game frame. The GLB includes every upgrade, while the poster shows a new lab.
for obj in scene.objects:
    if obj.name.split("_")[0] in {
        "Bank2",
        "Bank3",
        "Staff2",
        "Staff3",
        "Gallery",
        "Library",
        "Survey",
        "Receiver",
        "Dish",
        "BladeDeck",
        "Construction",
        "Jib",
        "Cables",
        "Delivery",
    }:
        obj.hide_render = True
        obj.hide_set(True)
# Match the web camera for the non-WebGL poster and art reviews.
scene.world = bpy.data.worlds.new("BaySky")
scene.world.use_nodes = True
sky = scene.world.node_tree.nodes.get("Background")
sky.inputs["Color"].default_value = (0.49, 0.73, 1, 1)
sky.inputs["Strength"].default_value = 1.18
sun = bpy.data.lights.new("Late light", "SUN")
sun.energy = 4.2
sun.angle = radians(7)
sun.color = (1, 0.855, 0.687)
light = bpy.data.objects.new("Sun", sun)
scene.collection.objects.link(light)
light.rotation_euler = Vector((-0.57, 0.72, -1)).to_track_quat("-Z", "Y").to_euler()
cam = bpy.data.cameras.new("Orthographic")
cam.type = "ORTHO"
cam.ortho_scale = 71
view = bpy.data.objects.new("View", cam)
scene.collection.objects.link(view)
scene.camera = view
focus = Vector((0, 0, 1.62))
view.location = focus + Vector((0.534, -0.846, 0.711)) * 95
view.rotation_euler = (focus - view.location).to_track_quat("-Z", "Y").to_euler()
cam.clip_end = 400
scene.render.engine = "CYCLES"
scene.cycles.samples = 5
scene.cycles.max_bounces = 2
scene.cycles.use_denoising = True
scene.render.image_settings.file_format = "PNG"
scene.render.resolution_x = 1728
scene.render.resolution_y = 1080
scene.render.resolution_percentage = 100
scene.view_settings.view_transform = "AgX"
scene.view_settings.look = "AgX - Medium High Contrast"
bpy.ops.mesh.primitive_plane_add(size=380, location=(0, 0, -1.27))
water = bpy.data.materials.new("Sea")
water.use_nodes = True
surf = water.node_tree.nodes.get("Principled BSDF")
surf.inputs["Base Color"].default_value = (0.022, 0.226, 0.365, 1)
surf.inputs["Roughness"].default_value = 0.37
bpy.context.object.data.materials.append(water)
scene.render.filepath = str(temp / "review.png")
bpy.ops.wm.save_as_mainfile(filepath=str(temp / "campus.blend"), compress=True)
if "--review" in sys.argv:
    bpy.ops.render.render(write_still=True)

    # Portrait fallback keeps all four work areas in reach. Use the same lens axis
    # as the landscape view so the UI can project the actual roof heights.
    def poster(name, tall):
        cam.ortho_scale = 110 if tall else 71
        scene.render.resolution_x, scene.render.resolution_y = (
            (864, 1728) if tall else (1728, 1080)
        )
        scene.render.filepath = str(temp / (name + ".png"))
        bpy.ops.render.render(write_still=True)

    poster("campus-tall", True)
    from dusk import dusk
    from geometry import materials

    dusk(scene, sky, sun, light, materials, surf)
    scene.cycles.samples = 12
    poster("campus-night", False)
    poster("campus-night-tall", True)

if "--studio" in sys.argv:
    from tour import project

    project(scene, temp, root / "output" / "Scale-Wars-Campus.blend")
