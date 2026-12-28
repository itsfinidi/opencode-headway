# Cuts a rectangle out of a picture, in pixels, and saves it as a small PNG: with 256 colours when
# the text stays sharp. Without a rectangle it only makes the picture smaller.
#
# Usage: python3 -I dev/crop.py IN.png OUT.png [X Y W H]
import io
import sys

from PIL import Image, ImageChops


def encoded(image):
    out = io.BytesIO()
    image.save(out, "PNG", optimize=True)
    return out.getvalue()


def sharp(original, reduced):
    """The average change is tiny and almost no pixel changes more than a few steps."""
    pixels = original.width * original.height
    for band in ImageChops.difference(original, reduced.convert("RGB")).split():
        counts = band.histogram()
        if sum(step * count for step, count in enumerate(counts)) / pixels > 0.6 or sum(counts[7:]) / pixels > 0.002:
            return False
    return True


source, target, *box = sys.argv[1:]
image = Image.open(source).convert("RGB")
if box:
    x, y, w, h = (round(float(value)) for value in box)
    image = image.crop((x, y, min(image.width, x + w), min(image.height, y + h)))
reduced = image.quantize(colors=256, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
best = encoded(image)
if sharp(image, reduced):
    best = min(best, encoded(reduced), key=len)
with open(target, "wb") as out:
    out.write(best)
print(f"{target}: {image.width}x{image.height}, {len(best) // 1024} KB")
