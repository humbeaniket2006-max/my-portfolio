"""Slows the end of the film to 0.75x, in two parts (frames counted from 0, at 30 a second):

  255 to 343   approach and dive through the window, easing in and back out
  343 to 374   normal speed, untouched frames: a window post crosses the IVB sign and the TV
               here, then the film dissolves into the hero, and made-up frames would warp them
  374 to 408   the lounge settles; back to full speed by the last frame, which stays the same
               frame because it has to match the hero

Already applied to assets/video. Run it only on the 13.6s film from commit 6cd5f30.
Usage: python3 slow_ending.py SOURCE_FRAMES_DIR OUT_DIR [PART PARTS]    (frames named 0001.png ...)
New frames are motion compensated (OpenCV DIS optical flow), not blended: where the two
neighbours disagree, only the nearer one is used.
"""
import sys
import cv2
import numpy as np

SPEED = 0.75
SKIP_AT, SKIP = 279, 1.4        # the source jumps about 1.4 frames just before frame 279


def ease(x):
    x = np.clip(x, 0, 1)
    return x * x * (3 - 2 * x)


def slowed(start, end, ease_in, ease_out):
    """Source positions from start to end at SPEED, easing from and back to full speed."""
    index = np.arange(start, end + 1)
    even = index + SKIP * ((index >= SKIP_AT) & (start < SKIP_AT))      # put the skipped time back
    s = np.linspace(even[0], even[-1], 20001)
    slow = ease((s - s[0]) / ease_in) * ease((s[-1] - s) / ease_out)
    inv = 1 / (1 - (1 - SPEED) * slow)
    t = np.concatenate([[0], np.cumsum(np.diff(s) * (inv[1:] + inv[:-1]) / 2)])
    n = round(t[-1])
    return list(np.interp(np.interp(np.arange(n + 1) * t[-1] / n, t, s), even, index))


def plan():
    """Source position, in frames, for every output frame."""
    return list(range(255)) + slowed(255, 343, 12, 10)[:-1] + list(range(343, 374)) + slowed(374, 408, 6, 12)


dis = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
dis.setFinestScale(1)


def warp(image, flow):
    h, w = flow.shape[:2]
    grid = np.stack(np.meshgrid(np.arange(w, dtype=np.float32), np.arange(h, dtype=np.float32)), -1)
    return cv2.remap(image, grid + flow, None, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)


def across_skip(a, b, t):
    """The jump is too big for optical flow, which bends the window frame. The building is flat,
    so move the nearer frame as one plane instead."""
    sift, flip = cv2.SIFT_create(4000), t >= 0.5
    if flip:
        a, b, t = b, a, 1 - t
    (ka, da), (kb, db) = (sift.detectAndCompute(cv2.cvtColor(x, cv2.COLOR_BGR2GRAY), None) for x in (a, b))
    pairs = [m for m, n in cv2.BFMatcher().knnMatch(da, db, k=2) if m.distance < 0.75 * n.distance]
    move, _ = cv2.estimateAffinePartial2D(np.float32([ka[m.queryIdx].pt for m in pairs]),
                                          np.float32([kb[m.trainIdx].pt for m in pairs]),
                                          method=cv2.RANSAC, ransacReprojThreshold=3)
    part = np.float32([[1, 0, 0], [0, 1, 0]]) * (1 - t) + move * t
    return cv2.warpAffine(a, part, a.shape[1::-1], flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)


def between(a, b, t):
    ga, gb = (cv2.cvtColor(x, cv2.COLOR_BGR2GRAY) for x in (a, b))
    fwd, back = dis.calc(ga, gb, None), dis.calc(gb, ga, None)
    from_a = warp(a, -(1 - t) * t * fwd + t * t * back)
    from_b = warp(b, (1 - t) ** 2 * fwd - t * (1 - t) * back)
    diff = cv2.GaussianBlur(np.abs(from_a.astype(np.float32) - from_b).max(2), (0, 0), 4)
    agree = np.clip(1 - (diff - 6) / 14, 0, 1)[..., None]
    weight = agree * t + (1 - agree) * (t >= 0.5)
    return np.clip(from_a * (1 - weight) + from_b * weight, 0, 255).astype(np.uint8)


if __name__ == '__main__':
    src, out = sys.argv[1:3]
    part, parts = map(int, sys.argv[3:5]) if len(sys.argv) > 3 else (0, 1)
    read = lambda i: cv2.imread(f'{src}/{i + 1:04d}.png')
    for k, p in list(enumerate(plan()))[part::parts]:
        i = int(p)
        t = float(p - i)
        make = across_skip if i == SKIP_AT - 1 else between
        frame = read(i) if t < 0.06 else read(i + 1) if t > 0.94 else make(read(i), read(i + 1), t)
        cv2.imwrite(f'{out}/{k + 1:04d}.png', frame, [cv2.IMWRITE_PNG_COMPRESSION, 1])
