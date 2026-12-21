"""Cuts the current intro film from two earlier ones, both in the git history:

  CHENNAI    git show c3e0232:assets/video/intro-film.mp4    beach, then the city at dusk
  MANHATTAN  git show 5d7e2ca:assets/video/intro-film.mp4    building, window, lounge, hero

The Chennai shot used to coast almost to a stop before the join. It now gathers speed and pushes
in, so it meets the approach to the window at a similar pace. The Manhattan clip plays at its own
speed with its own frames. One frame is added: the lit window grows 3.8% a frame throughout, except
for a single 8% jump into frame 279, where the clip had lost a frame.


The landing in the lounge is the real hero video (assets/video/hero-loop.mp4). The old film pulled
back 26% in one second there. Now the same move takes 3.5 seconds and eases to a stop.

Usage: python3 cut_film.py CHENNAI.mp4 MANHATTAN.mp4 HERO.mp4 OUT.mp4 OUT_PHONE.mp4
"""
import subprocess
import sys
import cv2
import numpy as np
from slow_ending import between, ease

W, H, FPS = 1280, 720, 30
CITY_1X, CITY_END, CITY_SPEED = 120, 236, 2.7   # normal speed up to frame 120, then gathering
PUSH_FRAMES, PUSH, PUSH_AT = 34, 1.34, (560, 310)
CLIP_IN, LOST, CLIP_END = 244, 279, 379
WINDOW_BEFORE, WINDOW_AFTER = (407, 201, 949, 479), (388, 190, 975, 492)   # lit window in frames 278 and 279
LAND, LAND_HERO, LAND_FRAMES, BLEND = 376, 22, 106, 4   # clip frame 376 shows hero frame 22
LAND_ZOOM, LAND_AT = 1.265, (1155, 287)         # how far in the clip is there, and around which point
JOIN = 15                                       # frames of dissolve
# The Manhattan clip is shown 1.143x larger until the lounge, then eases to the full frame.
CROP, CROP_X, CROP_Y, EASE_FROM, EASE_TO = 1.143, -6.85, -51.5, 344, 372


def ramp(start, end, top):
    """Source positions from start to end, going smoothly from 1x to top speed."""
    p, out = float(start), []
    while p < end:
        out.append(p)
        p += 1 + (top - 1) * float(ease((p - start) / (end - start) * 1.15))
    return out


def frames(path):
    cap, out = cv2.VideoCapture(path), []
    while True:
        ok, f = cap.read()
        if not ok: return out
        out.append(f)


def at(src, p):
    i = int(p); t = p - i
    if t < 0.06: return src[i]
    if t > 0.94: return src[i + 1]
    return between(src[i], src[i + 1], t)


def lost_frame(src):
    """The frame missing before LOST: frame 278, grown halfway to where the window is in 279."""
    x0, y0, x1, y1 = WINDOW_BEFORE
    u0, v0, u1, v1 = [(p + q) / 2 for p, q in zip(WINDOW_BEFORE, WINDOW_AFTER)]
    zx, zy = (u1 - u0) / (x1 - x0), (v1 - v0) / (y1 - y0)
    return cv2.warpAffine(src[LOST - 1], np.float32([[zx, 0, u0 - zx * x0], [0, zy, v0 - zy * y0]]), (W, H),
                          flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)


def zoom(f, z, tx, ty):
    if z < 1.0005: return f
    return cv2.warpAffine(f, np.float32([[z, 0, tx], [0, z, ty]]), (W, H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)


def encoder(path, vf, crf):
    return subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}',
                             '-r', str(FPS), '-i', '-', '-vf', vf, '-c:v', 'libx264', '-preset', 'slow', '-crf', str(crf), '-maxrate', '2600k', '-bufsize', '5200k',
                             '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', path], stdin=subprocess.PIPE)


chennai, manhattan, hero_file, wide, phone = sys.argv[1:6]
city, clip, hero = frames(chennai), frames(manhattan), frames(hero_file)

a = [at(city, p) for p in list(range(CITY_1X)) + ramp(CITY_1X, CITY_END, CITY_SPEED)]
for k in range(PUSH_FRAMES):
    u = (k + 1) / PUSH_FRAMES
    z = PUSH ** (u * u)                         # the push keeps accelerating into the join
    i = len(a) - PUSH_FRAMES + k
    a[i] = zoom(a[i], z, PUSH_AT[0] * (1 - z), PUSH_AT[1] * (1 - z))

b = []
for i in range(CLIP_IN, CLIP_END + 1):
    k = 1 - float(ease((i - EASE_FROM) / (EASE_TO - EASE_FROM)))
    for f in ([lost_frame(clip)] if i == LOST else []) + [clip[i]]:
        b.append(zoom(f, 1 + (CROP - 1) * k, CROP_X * k, CROP_Y * k))

land = []
for k in range(LAND_FRAMES):
    u = k / (LAND_FRAMES - 1)
    e = u * u * u * (u * (6 * u - 15) + 10)     # starts and stops with no jerk
    z = LAND_ZOOM ** (1 - e)
    f = zoom(hero[LAND_HERO + k], z, LAND_AT[0] * (1 - z), LAND_AT[1] * (1 - z))
    if k < BLEND:
        w = (k + 1) / (BLEND + 1)
        f = cv2.addWeighted(b[len(b) - BLEND + k], 1 - w, f, w, 0)
    land.append(f)
b = b[:-BLEND] + land

join = []
for k in range(JOIN):
    w = float(ease((k + 1) / (JOIN + 1)))
    join.append(cv2.addWeighted(a[len(a) - JOIN + k], 1 - w, b[k], w, 0))
film = a[:-JOIN] + join + b[JOIN:]

outs = [encoder(wide, 'null', 24), encoder(phone, 'crop=720:720:560:0', 25)]
for f in film:
    for e in outs: e.stdin.write(f.tobytes())
for e in outs: e.stdin.close(); e.wait()
joined = (len(a) - JOIN) / FPS
print(f'{len(film) / FPS:.2f}s, join {joined:.2f} to {joined + JOIN / FPS:.2f}, landing from {(len(film) - LAND_FRAMES) / FPS:.2f}, HERO_CUE {(LAND_HERO + LAND_FRAMES) / FPS:.3f}')
