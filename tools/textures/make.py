"""Makes the two print textures, taken from the project posters: paper grain and halftone dots.
Usage: python3 make.py ../../assets/textures"""
import sys
import cv2
import numpy as np
from PIL import Image

out = sys.argv[1]
rng = np.random.default_rng(7)

# Paper: a fine, even tooth with no visible fibres, ink colour with alpha. Wraps, so it tiles with no seam.
N = 256
noise = lambda sx, sy: (lambda b: (b - b.mean()) / b.std())(cv2.GaussianBlur(np.tile(rng.normal(size=(N, N)).astype(np.float32), (3, 3)), (0, 0), sigmaX=sx, sigmaY=sy)[N:2 * N, N:2 * N])
g = 0.8 * noise(0.55, 0.55) + 0.25 * noise(1.6, 1.6)
a = np.clip((g + 0.2) * 7, 0, 12)
a = (np.round(a / 4) * 4).astype(np.uint8)
img = np.zeros((N, N, 4), np.uint8); img[..., :3] = (20, 18, 16); img[..., 3] = a
Image.fromarray(img).save(f'{out}/paper.webp', lossless=True, quality=100, method=6)


# Halftone: dots on a 45 degree grid that shrink away from a corner or from the centre. Used as a CSS mask.
def halftone(name, w, h, tone, pitch=13):
    dots, step = [], pitch / 2
    for r in range(int(h / step) + 2):
        for c in range(int(w / pitch) + 2):
            x, y = c * pitch + (r % 2) * step, r * step
            v = tone(x / w, y / h)
            rad = pitch * 0.62 * np.sqrt(max(v, 0))
            if rad > 0.55: dots.append(f'M{x - rad:.1f} {y:.1f}a{rad:.1f} {rad:.1f} 0 1 0 {2 * rad:.1f} 0a{rad:.1f} {rad:.1f} 0 1 0-{2 * rad:.1f} 0')
    svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}"><path d="{"".join(dots)}"/></svg>'
    open(f'/tmp/{name}.svg', 'w').write(svg)
    import cairosvg
    cairosvg.svg2png(bytestring=svg.encode(), write_to=f'/tmp/{name}.png', scale=1.5)
    m = np.array(Image.open(f'/tmp/{name}.png'))
    m[..., 3] = np.round(m[..., 3] / 51) * 51       # six levels keep the edges smooth and the file small
    m[..., :3] = 0
    Image.fromarray(m).save(f'{out}/{name}.webp', lossless=True, quality=100, method=6)


halftone('halftone-corner', 620, 420, lambda x, y: 0.62 * (1 - np.hypot(1 - x, 1 - y) / 0.98) ** 1.3 if np.hypot(1 - x, 1 - y) < 0.98 else 0)
halftone('halftone-disc', 640, 640, lambda x, y: 0.7 * np.clip((0.5 - np.hypot(x - .5, y - .5)) / 0.36, 0, 1))
