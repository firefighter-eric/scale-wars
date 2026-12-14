"""Check the saved project against live transforms. Optionally render two 4K stills."""

import json
import sys
from pathlib import Path
import bpy
from mathutils import Quaternion, Vector

root = Path(__file__).resolve().parents[3]
source = json.loads((root / ".cache/art/studio.json").read_text())
assert len(bpy.data.scenes) == len(source) == 2
assert not bpy.data.libraries and not bpy.data.texts
assert not bpy.utils.blend_paths(absolute=True, packed=False)
for screen in bpy.data.screens:
    for area in screen.areas:
        for space in area.spaces:
            if space.type == "FILE_BROWSER" and space.params:
                assert space.params.directory == b"//"

for scene, spec, name in zip(
    sorted(bpy.data.scenes, key=lambda item: item.name), source, ("Day", "Night")
):
    bpy.context.window.scene = scene
    assert scene.name.startswith(spec["name"])
    assert scene.frame_end == (len(spec["camera"]) - 1) * spec["stride"]
    assert [(marker.frame, marker.name) for marker in scene.timeline_markers] == [
        tuple(row) for row in spec["stops"]
    ]
    assert (
        scene.render.filepath.startswith("//") and not scene.render.use_stamp_filename
    )
    assert all(not o.hide_render and not o.hide_get() for o in scene.objects)
    cam = scene.camera
    assert cam.data.type == "ORTHO"
    for i, (x, y, z, pitch, azimuth, width) in enumerate(spec["camera"]):
        scene.frame_set(i * spec["stride"] + 1)
        assert (Vector((x, y, z)) - cam.location).length < 0.001
        assert abs(cam.data.ortho_scale - width) < 0.001
        assert (
            abs(cam.rotation_euler.x - pitch) < 0.0001
            and abs(cam.rotation_euler.z - azimuth) < 0.0001
        )
        for part in spec["parts"]:
            obj = scene.objects[part["name"] + " · " + spec["name"]]
            keys = part["keys"]
            x, y, z, qx, qy, qz, qw, sx, sy, sz = keys[0 if len(keys) == 1 else i]
            assert (obj.location - Vector((x, -z, y))).length < 0.001
            assert (obj.scale - Vector((sx, sz, sy))).length < 0.001
            rotation = Quaternion((qw, qx, -qz, qy))
            assert abs(obj.rotation_euler.to_quaternion().dot(rotation)) > 0.99995
    print(
        "VERIFIED",
        scene.name,
        len(spec["parts"]),
        "groups",
        len(spec["camera"]),
        "samples",
        flush=True,
    )
    if "--posters" in sys.argv:
        scene.frame_set(70)
        scene.render.resolution_percentage = 200
        scene.cycles.samples = 24
        scene.render.threads_mode = "FIXED"
        scene.render.threads = 6
        path = root / "output" / f"Scale-Wars-{name}-4K.png"
        scene.render.filepath = str(path)
        bpy.ops.render.render(write_still=True, scene=scene.name)
        data = path.read_bytes()
        assert (
            data.startswith(b"\x89PNG")
            and str(Path.home()).encode() not in data
            and str(root).encode() not in data
        )
