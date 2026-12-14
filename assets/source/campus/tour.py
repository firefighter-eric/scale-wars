"""Bake editable transforms onto the original meshes. No script is packed in the .blend."""

import json
import re

import bpy
from mathutils import Quaternion

from dusk import dusk


def bucket(name):
    for pattern, label in [
        ("Institute|Crown|Identity|Gallery", "01 · 模型研发"),
        ("Observatory|Telescope|Receiver|Dish|Survey", "02 · 科研中心"),
        ("Compute|Bank|MachineHall|Chiller|BladeDeck", "03 · 计算集群"),
        ("Commons|Terrace|Library", "04 · 人才中心"),
        ("Construction|Jib|Cables|Delivery", "05 · 吊装"),
        ("Staff|Shuttle|Ferry", "06 · 交通与人员"),
    ]:
        if re.match(pattern, name):
            return label
    return "07 · 海岸与设施"


def key(obj, prop, track, stride):
    setattr(obj, prop, track[0])
    if all(frame == track[0] for frame in track):
        return
    for i, values in enumerate(track):
        setattr(obj, prop, values)
        obj.keyframe_insert(data_path=prop, frame=1 + i * stride)


def attach(scene, spec, dark):
    bpy.context.window.scene = scene
    scene.name = spec["name"] + (" · 夜间施工" if dark else " · 海湾开局")
    scene.render.filepath = "//renders/" + spec["name"] + "/"
    scene.render.resolution_x, scene.render.resolution_y = 1920, 1080
    scene.render.fps = spec["frameRate"]
    # Keep local paths out of the PNG metadata, also for later renders in the editor.
    scene.render.use_stamp_filename = False
    scene.render.use_stamp_hostname = False
    scene.cycles.samples = 24 if dark else 12
    stride = spec["stride"]
    scene.frame_start = 1
    scene.frame_end = (len(spec["camera"]) - 1) * stride
    for frame, name in spec["stops"]:
        scene.timeline_markers.new(name, frame=frame)
    source = {o["source"]: o for o in scene.objects}
    if dark:
        # FULL_COPY duplicates meshes and the world but links their materials.
        mats = {}
        for obj in source.values():
            if obj.type != "MESH":
                continue
            mat = obj.active_material
            if mat.name not in mats:
                mats[mat.name] = mat.copy()
            obj.active_material = mats[mat.name]
        light = source["Sun"]
        dusk(
            scene,
            scene.world.node_tree.nodes["Background"],
            light.data,
            light,
            mats,
            mats["Sea"].node_tree.nodes["Principled BSDF"],
        )
    water = source["Plane"]
    water.name = "潮汐 · " + spec["name"]
    paint = water.data.color_attributes.new(
        name="Paint", type="BYTE_COLOR", domain="POINT"
    )
    for vert in paint.data:
        vert.color = (0.012, 0.08, 0.16, 1) if dark else (0.025, 0.32, 0.46, 1)
    # Subtle vertex-independent wavelets in the offline render.
    tree = water.active_material.node_tree
    noise = tree.nodes.new("ShaderNodeTexNoise")
    noise.location = (-750, 100)
    noise.inputs["Scale"].default_value = 225
    noise.inputs["Detail"].default_value = 2
    bump = tree.nodes.new("ShaderNodeBump")
    bump.location = (-450, 100)
    bump.inputs["Strength"].default_value = 0.22
    bump.inputs["Distance"].default_value = 0.08
    tree.links.new(noise.outputs["Fac"], bump.inputs["Height"])
    tree.links.new(
        bump.outputs["Normal"], tree.nodes["Principled BSDF"].inputs["Normal"]
    )
    groups = {}

    def collection(name):
        if name not in groups:
            group = bpy.data.collections.new(name + " · " + spec["name"])
            scene.collection.children.link(group)
            group.color_tag = "COLOR_0" + str(int(name[:2]))
            groups[name] = group
        return groups[name]

    for obj in list(scene.objects):
        scene.collection.objects.unlink(obj)
        if obj.type in {"LIGHT", "CAMERA"}:
            collection("08 · 镜头与灯光").objects.link(obj)
        elif obj == water:
            collection(bucket("Sea")).objects.link(obj)
    for part in spec["parts"]:
        name = part["name"]
        group = collection(bucket(name))
        parent = bpy.data.objects.new(name + " · " + spec["name"], None)
        parent.empty_display_size = 0.35
        group.objects.link(parent)
        for mesh in part["meshes"]:
            obj = source[mesh]
            if name.endswith("Upper"):
                obj = obj.copy()
                obj.name = name + mesh.removeprefix(name.removesuffix("Upper"))
            group.objects.link(obj)
            obj.parent = parent
            obj.location = (0, 0, 0)
            obj.hide_render = False
            obj.hide_set(False)
            if mesh in spec["lights"]:
                for vertex in obj.data.color_attributes["Paint"].data:
                    vertex.color = (*spec["lights"][mesh], 1)
        positions, angles, scales = [], [], []
        for x, y, z, qx, qy, qz, qw, sx, sy, sz in part["keys"]:
            positions.append((x, -z, y))
            rotation = Quaternion((qw, qx, -qz, qy))
            # Keep camera-facing vehicles and wind turbines turning through the +/- pi boundary.
            angles.append(
                rotation.to_euler("XYZ", angles[-1])
                if angles
                else rotation.to_euler("XYZ")
            )
            scales.append((sx, sz, sy))
        key(parent, "location", positions, stride)
        key(parent, "rotation_euler", angles, stride)
        key(parent, "scale", scales, stride)
    cam = scene.camera
    path = spec["camera"]
    key(cam, "location", [row[:3] for row in path], stride)
    key(cam, "rotation_euler", [(row[3], 0, row[4]) for row in path], stride)
    key(cam.data, "ortho_scale", [row[5] for row in path], stride)
    bpy.context.view_layer.update()
    bpy.ops.object.select_all(action="DESELECT")
    bpy.context.view_layer.objects.active = cam
    scene.frame_set(1)
    print(
        "STUDIO",
        scene.name,
        len(scene.objects),
        "objects",
        scene.frame_end,
        "frames",
        flush=True,
    )


def project(scene, temp, output):
    specs = json.loads((temp / "studio.json").read_text())
    for obj in scene.objects:
        obj["source"] = obj.name
    bpy.ops.scene.new(type="FULL_COPY")
    other = bpy.context.scene
    assert other.world is not scene.world and other.camera.data is not scene.camera.data
    attach(other, specs[1], True)
    attach(scene, specs[0], False)
    for screen in bpy.data.screens:
        for area in screen.areas:
            # Blender's default Shading workspace stores the creator's home directory.
            # Reset the file browser, including unused bytes of its fixed-size path field.
            for space in area.spaces:
                if space.type == "FILE_BROWSER" and space.params:
                    space.params.directory = b"//" + b"./" * len(space.params.directory)
                    space.params.directory = b"//"
            if area.type == "VIEW_3D":
                area.spaces.active.region_3d.view_perspective = "CAMERA"
                area.spaces.active.overlay.show_overlays = False
                area.spaces.active.shading.color_type = "VERTEX"
                area.spaces.active.shading.show_cavity = True
    for sc in (scene, other):
        assert sc.camera.type == "CAMERA" and sc.camera.data.type == "ORTHO"
        assert not any(o.hide_render for o in sc.objects)
    assert not bpy.utils.blend_paths(absolute=True, packed=False)
    bpy.ops.wm.save_as_mainfile(filepath=str(output), compress=True)
