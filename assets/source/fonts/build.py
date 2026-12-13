# /// script
# requires-python = ">=3.11"
# dependencies = ["fonttools==4.61.1", "brotli==1.2.1"]
# ///
"""Create a compact, renamed SIL OFL fallback for the characters the game uses."""

from hashlib import sha256
from io import BytesIO
import json
from pathlib import Path
from sys import argv, stdin
from tarfile import open as open_tar

from fontTools import subset
from fontTools.ttLib import TTFont


def make(archive, weight, style, chars, out):
    filename = f"package/{weight}{style}/NotoSansSC_{weight}{style}.ttf"
    source = archive.extractfile(filename).read()
    face = TTFont(BytesIO(source), recalcTimestamp=False)
    options = subset.Options()
    options.hinting = False
    options.name_IDs = [0, 1, 2, 3, 4, 5, 6, 13, 14]
    options.layout_features = []
    part = subset.Subsetter(options)
    part.populate(text=chars)
    part.subset(face)

    names = face["name"]
    family = "Scale Wars Han"
    full = f"{family} {style}"
    for i, text in [
        (1, family),
        (2, style),
        (3, full + " 1.0"),
        (4, full),
        (6, "ScaleWarsHan-" + style),
    ]:
        names.removeNames(nameID=i)
        names.setName(text, i, 3, 1, 0x409)
    face.flavor = "woff2"
    path = out / f"han-{weight}.woff2"
    face.save(path)
    data = path.read_bytes()
    check = TTFont(BytesIO(data))
    cmap = check.getBestCmap()
    assert set(map(ord, chars)) <= set(cmap), [c for c in chars if ord(c) not in cmap]
    assert check["name"].getDebugName(1) == family
    assert check["OS/2"].usWeightClass == weight
    print(path, len(chars), "characters", len(data), "bytes")
    return sha256(data).hexdigest()


def build():
    out = Path("assets/runtime/fonts")
    out.mkdir(parents=True, exist_ok=True)
    chars = stdin.read()
    assert len(chars) > 900
    registry = {"characters": chars}
    with open_tar(argv[1], "r:gz") as src:
        for weight, style in ((400, "Regular"), (700, "Bold")):
            registry[str(weight)] = make(src, weight, style, chars, out)
        license = src.extractfile("package/LICENSE_FONT").read().decode()
    Path("public/Scale-Wars-Han-OFL.txt").write_text(
        "Scale Wars Han is a renamed subset of Noto Sans SC for Scale Wars.\n\n"
        + "\n".join(line.rstrip() for line in license.rstrip().splitlines())
        + "\n"
    )
    Path("assets/registry/han.json").write_text(
        json.dumps(registry, ensure_ascii=False, indent=2) + "\n"
    )


if __name__ == "__main__":
    build()
