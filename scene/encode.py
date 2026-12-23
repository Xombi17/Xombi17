"""Pack rendered frames into the README's transparent loops, plus a still for people who turn motion off."""
import os
import sys
from pathlib import Path

from PIL import Image

HERE = Path(__file__).resolve().parent
SRC = Path(os.environ.get("OUT", HERE / "frames"))
DST = HERE.parent / "assets"
WIDTH, SECONDS = int(os.environ.get("WIDTH", 640)), 8
STEP, QUALITY = int(os.environ.get("STEP", 1)), int(os.environ.get("QUALITY", 48))


def main():
    files = {n: sorted((SRC / n).glob("*.png")) for n in ("day", "night")}
    # one crop for every frame of both loops, so nothing jumps
    boxes = [Image.open(f).getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox() for fs in files.values() for f in fs[::8]]
    box = (min(b[0] for b in boxes) - 4, min(b[1] for b in boxes) - 4, max(b[2] for b in boxes) + 4, max(b[3] for b in boxes) + 4)
    size = (WIDTH, round(WIDTH * (box[3] - box[1]) / (box[2] - box[0])))
    for name, fs in files.items():
        fs = fs[::STEP]
        frames = [Image.open(f).convert("RGBA").crop(box).convert("RGBa").resize(size, Image.LANCZOS).convert("RGBA") for f in fs]
        ms = round(SECONDS * 1000 / len(frames))
        out = DST / f"station-{name}.webp"
        frames[0].save(out, save_all=True, append_images=frames[1:], duration=ms, loop=0, quality=QUALITY, alpha_quality=70, method=4, minimize_size=False, allow_mixed=False)
        frames[0].save(DST / f"station-{name}-still.webp", quality=86, method=6)
        print(name, size, len(frames), "frames", f"{out.stat().st_size / 1e6:.2f} MB")


if __name__ == "__main__":
    sys.exit(main())
