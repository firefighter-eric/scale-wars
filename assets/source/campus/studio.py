"""Batch render small transparent cutaways for the interface using the same model kit."""

import bpy
from math import radians
from mathutils import Vector


def studio(path, target, direction, scale, width=1080, height=600, samples=10):
    scene = bpy.context.scene
    scene.world = bpy.data.worlds.new("SoftBox")
    scene.world.use_nodes = True
    env = scene.world.node_tree.nodes.get("Background")
    env.inputs["Color"].default_value = (0.46, 0.68, 1, 1)
    env.inputs["Strength"].default_value = 0.9
    for angle, tone, power in [
        ((0.42, 0.6, -1), (1, 0.88, 0.71), 4.8),
        ((-0.65, -0.7, -0.32), (0.4, 0.89, 1), 4.5),
    ]:
        source = bpy.data.lights.new("Sun", "SUN")
        source.energy = power
        source.angle = radians(16)
        source.color = tone
        lamp = bpy.data.objects.new("Rim", source)
        scene.collection.objects.link(lamp)
        lamp.rotation_euler = Vector(angle).to_track_quat("-Z", "Y").to_euler()
    cam = bpy.data.cameras.new("Axon")
    cam.type = "ORTHO"
    cam.ortho_scale = scale
    view = bpy.data.objects.new("View", cam)
    scene.collection.objects.link(view)
    scene.camera = view
    view.location = Vector(target) + Vector(direction) * 16
    view.rotation_euler = (
        (Vector(target) - view.location).to_track_quat("-Z", "Y").to_euler()
    )
    cam.clip_end = 400
    scene.render.engine = "CYCLES"
    scene.cycles.samples = samples
    scene.cycles.max_bounces = 3
    scene.cycles.use_denoising = True
    scene.render.image_settings.file_format = "PNG"
    scene.render.resolution_x = width
    scene.render.resolution_y = height
    scene.render.resolution_percentage = 100
    scene.render.film_transparent = True
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Medium High Contrast"
    scene.render.filepath = str(path.with_suffix(".png"))
    bpy.ops.wm.save_as_mainfile(filepath=str(path.with_suffix(".blend")), compress=True)
    return scene
