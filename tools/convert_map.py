"""convert planetary mosaics to web textures: resize, fill no-data (black) areas
smoothly from the surrounding surface, optionally tint grayscale, save JPEG"""
import sys
import numpy as np
from PIL import Image, ImageFilter
Image.MAX_IMAGE_PIXELS = None

def push_pull(img, mask):
    """fill pixels where mask==0 with a smooth guess from the valid ones"""
    if mask.all(): return img
    levels = [(img * mask[..., None], mask.astype(np.float32))]
    while min(levels[-1][1].shape) > 2:
        c, w = levels[-1]
        h, wd = (c.shape[0] // 2) * 2, (c.shape[1] // 2) * 2
        c, w = c[:h, :wd], w[:h, :wd]
        c2 = c.reshape(h//2, 2, wd//2, 2, -1).sum((1, 3))
        w2 = w.reshape(h//2, 2, wd//2, 2).sum((1, 3))
        levels.append((c2, w2))
    # pull back up: coarse estimate everywhere, refined by finer valid data
    c, w = levels[-1]
    est = c / np.maximum(w, 1e-6)[..., None]
    # cells with no data at all, even this coarse, take the average surface colour
    mean = levels[0][0].sum((0, 1)) / max(levels[0][1].sum(), 1)
    est[w == 0] = mean
    for c, w in reversed(levels[:-1]):
        up = np.repeat(np.repeat(est, 2, 0), 2, 1)
        up = np.pad(up, ((0, c.shape[0]-up.shape[0]), (0, c.shape[1]-up.shape[1]), (0, 0)), mode='edge')
        # soften the blockiness of the upsample
        up = np.asarray(Image.fromarray(np.clip(up, 0, 255).astype(np.uint8)).filter(ImageFilter.BoxBlur(1)), np.float32).reshape(up.shape)
        wn = np.minimum(w, 1)[..., None]
        est = (c / np.maximum(w, 1e-6)[..., None]) * wn + up * (1 - wn)
    return est

src, dst, size, tint = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4]
mode = sys.argv[5] if len(sys.argv) > 5 else ''
nofill = mode == 'nofill'
strict = mode == 'strict'  # only exact zeros are missing; for dark maps
W, H = map(int, size.split('x'))
im = Image.open(src)
im = im.convert('RGB') if im.mode not in ('L', 'RGB') else im
im = im.resize((W, H), Image.LANCZOS)
a = np.asarray(im, np.float32)
gray = a.ndim == 2
if gray: a = np.repeat(a[..., None], 3, -1)
valid = (a.max(-1) > (0 if strict else 8))
# drop the thin, dark rim along the edge of the imaged area
m = Image.fromarray((valid * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(3 if strict else 9))
valid = np.asarray(m) > 127
if nofill: valid[:] = True
filled = push_pull(a, valid)
# feather the seam between real data and fill
soft = np.asarray(Image.fromarray((valid * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(4)), np.float32)[..., None] / 255
soft = np.where(valid[..., None], soft, 0)
out = a * soft + filled * (1 - soft)
if gray:
    t = np.array([float(x) for x in tint.split(',')], np.float32) if tint != '-' else np.ones(3, np.float32)
    out = out * t
print(src.split('/')[-1], '->', dst, (W, H), 'filled %.1f%%' % (100 * (1 - valid.mean())))
Image.fromarray(np.clip(out, 0, 255).astype(np.uint8)).save(dst, quality=88, optimize=True, progressive=True)
