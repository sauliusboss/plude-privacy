# Old flat float icon (replaced 2026-11-27 by the pin + float icon; sources in assets/icon-src/*.svg, rendered with render.js).
# Draws the Plūdė float icon in the sizes Expo needs. Run: python3 scripts/make_icons.py
from PIL import Image, ImageDraw

INK = (14, 37, 51, 255)
RED = (229, 67, 42, 255)
WHITE = (255, 255, 255, 255)


def float_shape(d: ImageDraw.ImageDraw, cx: float, cy: float, s: float, body=WHITE, line=WHITE):
    # Red cap (upper half of an egg), white body, white stem — the fishing float.
    d.pieslice([cx - 0.42 * s, cy - 0.78 * s, cx + 0.42 * s, cy + 0.06 * s], 180, 360, fill=RED)
    d.rectangle([cx - 0.42 * s, cy - 0.36 * s, cx + 0.42 * s, cy - 0.30 * s], fill=RED)
    d.ellipse([cx - 0.42 * s, cy - 0.60 * s, cx + 0.42 * s, cy + 0.62 * s], fill=body)
    d.pieslice([cx - 0.42 * s, cy - 0.78 * s, cx + 0.42 * s, cy + 0.06 * s], 180, 360, fill=RED)
    d.rectangle([cx - 0.035 * s, cy + 0.55 * s, cx + 0.035 * s, cy + 0.95 * s], fill=line)


def icon(size: int, bg=INK, scale=0.5, transparent=False, mono=False):
    img = Image.new('RGBA', (size, size), (0, 0, 0, 0) if transparent else bg)
    d = ImageDraw.Draw(img)
    s = size * scale
    if mono:
        float_shape(d, size / 2, size / 2 - 0.05 * s, s, body=WHITE, line=WHITE)
        # monochrome: everything white
        px = img.load()
        for x in range(size):
            for y in range(size):
                if px[x, y][3] > 0:
                    px[x, y] = WHITE
    else:
        float_shape(d, size / 2, size / 2 - 0.05 * s, s)
    return img


icon(1024).save('assets/icon.png')
icon(1024, transparent=True, scale=0.42).save('assets/android-icon-foreground.png')
Image.new('RGBA', (1024, 1024), INK).save('assets/android-icon-background.png')
icon(1024, transparent=True, scale=0.42, mono=True).save('assets/android-icon-monochrome.png')
icon(1024, transparent=True, scale=0.6).save('assets/splash-icon.png')
icon(48).save('assets/favicon.png')
print('icons written')
