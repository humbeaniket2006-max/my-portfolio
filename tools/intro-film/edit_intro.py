"""Intro film, v2: slower (~13 s), eased speed changes, softer joins, welcome text.

Writes two files: OUT_CLEAN (no text, for the website, which draws the same
lines as HTML so they stay sharp and fit phones) and OUT_TEXT (text baked in).
Usage: python3 -I edit_intro_v2.py SOURCE.mp4 HERO.mp4 OUT_CLEAN.mp4 OUT_TEXT.mp4 CUES.json FONTDIR
"""
import json, subprocess, sys
import numpy as np
import cv2
from PIL import Image, ImageDraw, ImageFont, ImageFilter

SRC, HERO, OUT_CLEAN, OUT_TEXT, CUES, FONTS = sys.argv[1:7]
W, H, FIN, FOUT = 1280, 720, 24.0, 30.0

# Clips 1 and 2 join seamlessly at 10.0 s, so they are one continuous move.
SHOTS = [
    dict(a=0.00, b=15.4, dur=8.4, smin=1.0, smax=2.4),                # street -> sky -> skyline
    dict(a=20.12, b=27.2, dur=5.5, smin=0.6, smax=2.2, settle=1.1),   # dusk approach, through the window
]
XF_DUSK = 1.3        # golden hour -> dusk dissolve
XF_HERO = 0.9        # focus pull into the real hero
HERO_LEN = 2.0       # seconds of the real hero video at the end

GX, GY = np.meshgrid(np.arange(W, dtype=np.float32), np.arange(H, dtype=np.float32))
DIS = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
ease = lambda u: u * u * (3 - 2 * u)


def read_frames(path, a, b):
    cmd = ['ffmpeg', '-v', 'error', '-ss', f'{a:.3f}', '-i', path, '-t', f'{b - a:.3f}',
           '-vf', f'scale={W}:{H}', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-']
    raw = subprocess.run(cmd, capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.uint8).reshape(-1, H, W, 3)


def motion_curve(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-vf', 'scale=64:36,format=gray',
                          '-f', 'rawvideo', '-'], capture_output=True, check=True).stdout
    a = np.frombuffer(raw, np.uint8).reshape(-1, 36, 64).astype(np.float32)
    d = np.abs(np.diff(a, axis=0)).mean(axis=(1, 2))
    return np.append(d, d[-1])


def gsmooth(x, sigma):
    r = int(3 * sigma); k = np.exp(-0.5 * (np.arange(-r, r + 1) / sigma) ** 2); k /= k.sum()
    return np.convolve(np.pad(x, r, mode='edge'), k, mode='valid')


def plan(shot, d):
    """Source time per output frame. Speed ~ 1/motion, then heavily smoothed
    (about 0.8 s) so the pace never lurches."""
    i0, i1 = int(shot['a'] * FIN), int(shot['b'] * FIN) + 1
    m = np.maximum(gsmooth(d, 6)[i0:i1], 0.05)

    def walk(K):
        v = gsmooth(np.clip(K / m, shot['smin'], shot['smax']), 20)
        st = shot.get('settle')
        if st:
            s = shot['a'] + np.arange(len(v)) / FIN
            u = np.clip((s - (shot['b'] - st)) / st, 0, 1)
            v = v * (1 - 0.7 * ease(u))
        s, out = shot['a'], [shot['a']]
        while s < shot['b']:
            s += v[min(int((s - shot['a']) * FIN), len(v) - 1)] / FOUT
            out.append(min(s, shot['b']))
        return out
    lo, hi = 0.01, 200.0
    for _ in range(40):
        mid = (lo + hi) / 2
        if len(walk(mid)) / FOUT > shot['dur']: lo = mid
        else: hi = mid
    return walk((lo + hi) / 2)


def interp(f0, f1, w):
    if w < 0.04: return f0
    if w > 0.96: return f1
    w = np.float32(w)
    g0 = cv2.cvtColor(cv2.resize(f0, (W // 2, H // 2)), cv2.COLOR_BGR2GRAY)
    g1 = cv2.cvtColor(cv2.resize(f1, (W // 2, H // 2)), cv2.COLOR_BGR2GRAY)
    fw = cv2.resize(DIS.calc(g0, g1, None), (W, H)) * 2
    bw = cv2.resize(DIS.calc(g1, g0, None), (W, H)) * 2
    a = cv2.remap(f0, GX - fw[..., 0] * w, GY - fw[..., 1] * w, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    b = cv2.remap(f1, GX - bw[..., 0] * (1 - w), GY - bw[..., 1] * (1 - w), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    return cv2.addWeighted(a, float(1 - w), b, float(w), 0)


def render(frames, a, times):
    """Each output frame averages the source over its time slice (natural
    motion blur); slices shorter than a source frame use optical flow."""
    n, out = len(frames), []
    for t0, t1 in zip(times[:-1], times[1:]):
        f0, f1 = (t0 - a) * FIN, (t1 - a) * FIN
        if f1 - f0 < 1.0:
            i = min(int(f1), n - 2)
            out.append(interp(frames[i], frames[i + 1], f1 - int(f1)))
            continue
        acc = np.zeros((H, W, 3), np.float32); tot = 0.0; i = int(f0)
        while i < f1 and i < n:
            w = min(i + 1, f1) - max(i, f0)
            if w > 0: acc += frames[i].astype(np.float32) * w; tot += w
            i += 1
        out.append(np.clip(acc / max(tot, 1e-6), 0, 255).astype(np.uint8))
    return out


# ---------- hand-off alignment (hero -> last Veo frame), meet halfway ----------
def fit(src_img, dst_img):
    o = cv2.SIFT_create(4000)
    ka, da = o.detectAndCompute(cv2.cvtColor(src_img, cv2.COLOR_BGR2GRAY), None)
    kb, db = o.detectAndCompute(cv2.cvtColor(dst_img, cv2.COLOR_BGR2GRAY), None)
    m = [x for x, y in cv2.BFMatcher().knnMatch(da, db, k=2) if x.distance < 0.75 * y.distance]
    M, _ = cv2.estimateAffinePartial2D(np.float32([ka[x.queryIdx].pt for x in m]),
                                       np.float32([kb[x.trainIdx].pt for x in m]),
                                       method=cv2.RANSAC, ransacReprojThreshold=4)
    return float(np.hypot(M[0, 0], M[1, 0])), float(M[0, 2]), float(M[1, 2])


def sim(scale, tx, ty, zoom):
    A = np.array([[scale, 0, tx], [0, scale, ty], [0, 0, 1]])
    Z = np.array([[zoom, 0, W / 2 * (1 - zoom)], [0, zoom, H / 2 * (1 - zoom)], [0, 0, 1]])
    return (Z @ A)[:2]


def min_zoom(scale, tx, ty):
    x0, x1, y0, y1 = tx, tx + W * scale, ty, ty + H * scale
    need = [W / 2 / (W / 2 - x0) if x0 > 0 else 1, W / 2 / (x1 - W / 2) if x1 < W else 1,
            H / 2 / (H / 2 - y0) if y0 > 0 else 1, H / 2 / (y1 - H / 2) if y1 < H else 1]
    return max(need)


warp = lambda f, M: cv2.warpAffine(f, M, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)

# ---------- build the picture ----------
d = motion_curve(SRC)
clips = []
for s in SHOTS:
    fr = read_frames(SRC, s['a'], s['b'] + 0.1)
    clips.append(render(fr, s['a'], plan(s, d)))
    del fr

# Dusk shot starts warm-graded and eases to its own colour, so the
# golden-hour -> dusk change happens gradually.
dusk = clips[1]
ng = int(2.2 * FOUT)
for k in range(min(ng, len(dusk))):
    w = 1 - ease(k / ng)
    f = dusk[k].astype(np.float32)
    f[..., 2] *= 1 + 0.16 * w; f[..., 1] *= 1 + 0.05 * w; f[..., 0] *= 1 - 0.10 * w
    dusk[k] = np.clip(f * (1 + 0.10 * w), 0, 255).astype(np.uint8)

hero = read_frames(HERO, 0.0, HERO_LEN + 0.1)
s_, tx_, ty_ = fit(hero[0], dusk[-1])
hs, htx, hty = np.sqrt(s_), tx_ / 2, ty_ / 2
vs = 1 / np.sqrt(s_); vtx, vty = -tx_ / 2 * vs, -ty_ / 2 * vs
Zm = max(min_zoom(hs, htx, hty), min_zoom(vs, vtx, vty)) * 1.01

nv = int(1.4 * FOUT)            # dusk shot glides to the halfway pose during its settle
for k in range(nv):
    u = ease((k + 1) / nv); idx = len(dusk) - nv + k
    dusk[idx] = warp(dusk[idx], sim(1 + (vs - 1) * u, vtx * u, vty * u, 1 + (Zm - 1) * u))

nh, nx = int(HERO_LEN * FOUT), int(XF_HERO * FOUT)
hero_out = []
for k in range(nh):
    u = ease(min(max(k - nx, 0) / max(nh - nx - 1, 1), 1.0))
    f = hero[min(int(k / FOUT * FIN), len(hero) - 1)]
    hero_out.append(warp(f, sim(hs + (1 - hs) * u, htx * (1 - u), hty * (1 - u), Zm + (1 - Zm) * u)))

warm = np.zeros((H, W, 3), np.uint8); warm[:] = (120, 190, 255)


def dissolve(x, y, n):
    """Long soft dissolve with a gentle sun bloom at the midpoint."""
    res = []
    for k in range(n):
        u = (k + 1) / (n + 1); e = ease(ease(u))
        f = cv2.addWeighted(x[k], 1 - e, y[k], e, 0)
        b = np.sin(np.pi * u) ** 2
        f = cv2.convertScaleAbs(f, alpha=1 + 0.30 * b, beta=0)
        res.append(cv2.addWeighted(f, 1.0, warm, 0.12 * b, 0))
    return res


def focus_pull(x, y, n):
    res = []
    for k in range(n):
        u = (k + 1) / (n + 1); e = ease(u)
        sig = 0.2 + 7.0 * np.sin(np.pi * u) ** 1.5
        res.append(cv2.addWeighted(cv2.GaussianBlur(x[k], (0, 0), sig), 1 - e,
                                   cv2.GaussianBlur(y[k], (0, 0), sig), e, 0))
    return res


n1, n2 = int(XF_DUSK * FOUT), int(XF_HERO * FOUT)
A, B = clips
seq = A[:-n1] + dissolve(A[-n1:], B[:n1], n1) + B[n1:]
seq = seq[:-n2] + focus_pull(seq[-n2:], hero_out[:n2], n2) + hero_out[n2:]

t_dusk = (len(A) - n1) / FOUT                       # dissolve into dusk starts
t_hero = (len(A) - n1 + len(B) - n2) / FOUT         # focus pull into hero starts
total = len(seq) / FOUT

# ---------- welcome text (same lines and timing as the website overlay) ----------
LINES = [
    dict(text='Welcome.', font='serif', size=92, t0=0.6, t1=2.6),
    dict(text="I'm Aniket Humbe.", font='serif-italic', size=84, t0=3.0, t1=5.2),
    dict(text='I build the systems businesses run on.', font='serif', size=52, t0=5.6, t1=t_dusk + 0.9),
    dict(text='Come on in.', font='serif-italic', size=80, t0=t_dusk + 1.7, t1=t_hero - 0.1),
]


def font(kind, size):
    f = ImageFont.truetype(f'{FONTS}/PlayfairDisplay-Italic[wght].ttf' if 'italic' in kind
                           else f'{FONTS}/PlayfairDisplay[wght].ttf', size)
    try: f.set_variation_by_axes([700])
    except Exception: pass
    return f


def text_layer(line):
    """Premultiplied BGR + alpha layer with a soft shadow, centred."""
    img = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    dr = ImageDraw.Draw(img)
    f = font(line['font'], line['size'])
    x0, y0, x1, y1 = dr.textbbox((0, 0), line['text'], font=f)
    pos = ((W - (x1 - x0)) / 2 - x0, H * 0.47 - (y1 - y0) / 2 - y0)
    sh = Image.new('L', (W, H), 0)
    ImageDraw.Draw(sh).text(pos, line['text'], font=f, fill=150)
    sh = sh.filter(ImageFilter.GaussianBlur(16))
    col = (255, 222, 178) if 'italic' in line['font'] else (247, 242, 235)
    dr.text(pos, line['text'], font=f, fill=col + (255,))
    rgba = np.array(img).astype(np.float32) / 255
    a_txt = rgba[..., 3:4]; a_sh = np.array(sh, np.float32)[..., None] / 255
    alpha = a_txt + a_sh * (1 - a_txt)
    rgb = rgba[..., :3][..., ::-1] * a_txt               # shadow is black
    return rgb, alpha


layers = [text_layer(l) for l in LINES]


def with_text(frame, t):
    out = frame.astype(np.float32) / 255
    for line, (rgb, alpha) in zip(LINES, layers):
        if not (line['t0'] - 0.01 <= t <= line['t1'] + 0.01): continue
        life = line['t1'] - line['t0']
        u_in = min((t - line['t0']) / 0.7, 1.0); u_out = min(max((line['t1'] - t) / 0.55, 0), 1.0)
        op = ease(u_in) * ease(u_out)
        blur = 12 * (1 - ease(u_in)) + 8 * (1 - ease(u_out))
        dy = -14 * ((t - line['t0']) / life - 0.5)          # slow upward drift
        r, a = rgb, alpha
        if blur > 0.4:
            r = cv2.GaussianBlur(r, (0, 0), blur); a = cv2.GaussianBlur(a, (0, 0), blur)[..., None]
        M = np.float32([[1, 0, 0], [0, 1, dy]])
        r = cv2.warpAffine(r, M, (W, H)); a = cv2.warpAffine(a, M, (W, H))[..., None]
        out = out * (1 - a * op) + r * op
    return np.clip(out * 255, 0, 255).astype(np.uint8)


def encoder(path):
    return subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24',
                             '-s', f'{W}x{H}', '-r', str(FOUT), '-i', '-', '-c:v', 'libx264',
                             '-preset', 'slow', '-crf', '22', '-pix_fmt', 'yuv420p',
                             '-movflags', '+faststart', '-an', path], stdin=subprocess.PIPE)


e1, e2 = encoder(OUT_CLEAN), encoder(OUT_TEXT)
for k, f in enumerate(seq):
    e1.stdin.write(f.tobytes())
    e2.stdin.write(with_text(f, k / FOUT).tobytes())
for e in (e1, e2): e.stdin.close(); e.wait()

json.dump(dict(total=round(total, 3), dusk=round(t_dusk, 3), hero=round(t_hero, 3), hero_cue=HERO_LEN,
               lines=[dict(text=l['text'], t0=round(l['t0'], 2), t1=round(l['t1'], 2)) for l in LINES]),
          open(CUES, 'w'), indent=1)
print('seconds', round(total, 2), 'dusk', round(t_dusk, 2), 'hero', round(t_hero, 2))
