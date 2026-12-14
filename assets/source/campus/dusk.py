"""Shared lighting for the poster and the editable campus tour."""

import bpy
from mathutils import Vector


def dusk(scene, sky, sun, light, materials, surf):
    sky.inputs["Color"].default_value = (0.106, 0.168, 0.5, 1)
    sky.inputs["Strength"].default_value = 0.35
    sun.color = (0.40, 0.57, 1)
    sun.energy = 1.27
    light.rotation_euler = Vector((0.61, -0.63, -1)).to_track_quat("-Z", "Y").to_euler()
    window_shader = materials["Window"].node_tree.nodes.get("Principled BSDF")
    window_shader.inputs["Emission Color"].default_value = (1, 0.53, 0.23, 1)
    window_shader.inputs["Emission Strength"].default_value = 0.96
    materials["Light"].node_tree.nodes.get("Principled BSDF").inputs[
        "Emission Strength"
    ].default_value = 4.1
    surf.inputs["Base Color"].default_value = (0.01, 0.132, 0.283, 1)
    surf.inputs["Roughness"].default_value = 0.29
    for i, (x, y, z, tint, energy) in enumerate(
        [
            (-13.387, -5.84, 2.66, (1, 0.45, 0.19), 75),
            (-6.371, -5.84, 2.66, (1, 0.45, 0.19), 75),
            (0.128, -5.84, 2.66, (1, 0.45, 0.19), 75),
            (6.03, -5.84, 2.66, (1, 0.45, 0.19), 75),
            (13.72, -5.84, 2.66, (1, 0.45, 0.19), 75),
            (2.56, -10.41, 2.29, (0.20, 0.87, 1), 140),
            (11, 5, 6.3, (0.13, 0.69, 1), 260),
            (0, -18.69, 1.5, (1, 0.51, 0.22), 120),
            (6.758, -18.69, 1.5, (1, 0.51, 0.22), 120),
        ]
    ):
        lamp = bpy.data.lights.new(f"Pier_{i}", "POINT")
        lamp.color, lamp.energy, lamp.shadow_soft_size = tint, energy, 0.5
        fixture = bpy.data.objects.new(lamp.name, lamp)
        fixture.location = (x, y, z)
        scene.collection.objects.link(fixture)
