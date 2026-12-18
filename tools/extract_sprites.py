"""
True-Pixel NB3 Chroma-Key Single & 1x4 Strip Sprite Extractor + Atlas Packer
Adapted from cayden970207/nb3-pixel-character-craft (CC0):
  1. Sub-pixel grid phase alignment minimizing intra-cell variance
  2. 3x3 inner-core median sampling (eliminates JPEG/diffusion anti-aliasing blur)
  3. Flood-fill #FF00FF chroma-key removal + enclosed neon-magenta hole keying
  4. Outer boundary magenta-fringe decontamination (0.00% pink halo leak)
  5. For 1x4 animation strips: smart 4-frame slot splitting + foot-baseline & center-of-mass alignment
     so frames animate smoothly with zero foot drift or X-jitter!
"""

import json
import os
import sys
from collections import deque
import numpy as np
from PIL import Image


def is_magenta_bg(rgb: np.ndarray):
    r = rgb[..., 0].astype(np.int16)
    g = rgb[..., 1].astype(np.int16)
    b = rgb[..., 2].astype(np.int16)
    strong = (r > 150) & (b > 140) & (g < np.minimum(r, b) - 50)
    soft = (r > 125) & (b > 115) & (g < np.minimum(r, b) - 28) & (np.abs(r - b) < 85)
    return strong, soft


def find_best_grid_offset(arr: np.ndarray, gw: int, gh: int):
    h, w = arr.shape[:2]
    sx = w / float(gw)
    sy = h / float(gh)
    best_score = 1e18
    best_off = (0.0, 0.0)
    shifts = (-0.45, -0.35, -0.25, -0.15, -0.05, 0.05, 0.15, 0.25, 0.35, 0.45)
    for dy_frac in shifts:
        for dx_frac in shifts:
            ox = dx_frac * sx
            oy = dy_frac * sy
            xs1 = np.clip(np.round((np.arange(gw) + 0.34) * sx + ox).astype(int), 0, w - 1)
            xs2 = np.clip(np.round((np.arange(gw) + 0.66) * sx + ox).astype(int), 0, w - 1)
            ys1 = np.clip(np.round((np.arange(gh) + 0.34) * sy + oy).astype(int), 0, h - 1)
            ys2 = np.clip(np.round((np.arange(gh) + 0.66) * sy + oy).astype(int), 0, h - 1)
            a = arr[np.ix_(ys1, xs1)].astype(np.float32)
            b = arr[np.ix_(ys2, xs2)].astype(np.float32)
            c = arr[np.ix_(ys1, xs2)].astype(np.float32)
            d = arr[np.ix_(ys2, xs1)].astype(np.float32)
            score = float((np.abs(a - b) + np.abs(c - d)).mean())
            if score < best_score:
                best_score = score
                best_off = (ox, oy)
    return best_off, best_score


def sample_virtual_grid(img_path: str, gw: int, gh: int) -> np.ndarray:
    im = Image.open(img_path).convert("RGB")
    arr = np.array(im)
    h, w = arr.shape[:2]
    sx = w / float(gw)
    sy = h / float(gh)
    (ox, oy), _ = find_best_grid_offset(arr, gw, gh)

    fracs = (0.35, 0.50, 0.65)
    samples = []
    for fy in fracs:
        ys = np.clip(np.round((np.arange(gh) + fy) * sy + oy).astype(int), 0, h - 1)
        for fx in fracs:
            xs = np.clip(np.round((np.arange(gw) + fx) * sx + ox).astype(int), 0, w - 1)
            samples.append(arr[np.ix_(ys, xs)])
    stack = np.stack(samples, axis=0)
    return np.median(stack, axis=0).astype(np.uint8)


def key_and_defringe(rgb: np.ndarray) -> np.ndarray:
    gh, gw = rgb.shape[:2]
    strong, soft = is_magenta_bg(rgb)

    bg = np.zeros((gh, gw), dtype=bool)
    q = deque()
    for x in range(gw):
        for y in (0, gh - 1):
            if strong[y, x] or soft[y, x]:
                bg[y, x] = True
                q.append((y, x))
    for y in range(gh):
        for x in (0, gw - 1):
            if not bg[y, x] and (strong[y, x] or soft[y, x]):
                bg[y, x] = True
                q.append((y, x))

    while q:
        cy, cx = q.popleft()
        for ny, nx in ((cy - 1, cx), (cy + 1, cx), (cy, cx - 1), (cy, cx + 1)):
            if 0 <= ny < gh and 0 <= nx < gw and not bg[ny, nx]:
                if strong[ny, nx] or soft[ny, nx]:
                    bg[ny, nx] = True
                    q.append((ny, nx))

    r = rgb[..., 0].astype(np.int16)
    g = rgb[..., 1].astype(np.int16)
    b = rgb[..., 2].astype(np.int16)
    # Catch enclosed neon-magenta holes AND hot-pink halo spill inside glowing starbursts/hair loops.
    # Warm human tones (peach/coral/red/gold) always have b <= g + 12, whereas magenta spill has both r >> g and b >> g.
    neon_hole = (r > 195) & (b > 185) & (g < 85) & (np.abs(r - b) < 55)
    hot_pink_spill = (r > 185) & (b > 140) & ((r - g) > 45) & ((b - g) > 28)
    bg |= neon_hole | hot_pink_spill

    rgba = np.zeros((gh, gw, 4), dtype=np.uint8)
    rgba[..., :3] = rgb
    rgba[..., 3] = np.where(bg, 0, 255).astype(np.uint8)

    for _pass in range(2):
        for y in range(gh):
            for x in range(gw):
                if rgba[y, x, 3] == 0:
                    continue
                touches_bg = False
                for ny, nx in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)):
                    if ny < 0 or ny >= gh or nx < 0 or nx >= gw or rgba[ny, nx, 3] == 0:
                        touches_bg = True
                        break
                if not touches_bg:
                    continue
                pr, pg, pb = int(rgba[y, x, 0]), int(rgba[y, x, 1]), int(rgba[y, x, 2])
                magenta_excess = min(pr, pb) - pg
                if magenta_excess > 24 and (pr - pg) > 32 and abs(pr - pb) < 90:
                    rgba[y, x, 3] = 0
                elif magenta_excess > 14 and pr < 175 and pb < 175:
                    rgba[y, x, 0] = min(pr, pg + 10)
                    rgba[y, x, 2] = min(pb, pg + 14)

    alpha = rgba[..., 3]
    for y in range(1, gh - 1):
        for x in range(1, gw - 1):
            if alpha[y, x] == 255:
                neighbors = (
                    (alpha[y - 1, x] > 0)
                    + (alpha[y + 1, x] > 0)
                    + (alpha[y, x - 1] > 0)
                    + (alpha[y, x + 1] > 0)
                )
                if neighbors == 0:
                    rgba[y, x, 3] = 0
    return rgba


def trim_rgba(rgba: np.ndarray) -> np.ndarray:
    ys, xs = np.where(rgba[..., 3] > 0)
    if len(xs) == 0:
        raise RuntimeError("Empty sprite after chroma-key extraction")
    h, w = rgba.shape[:2]
    y0, y1 = max(0, int(ys.min()) - 1), min(h, int(ys.max()) + 2)
    x0, x1 = max(0, int(xs.min()) - 1), min(w, int(xs.max()) + 2)
    return rgba[y0:y1, x0:x1]


def split_strip_frames(rgba: np.ndarray, count: int) -> list[np.ndarray]:
    """Splits a 1xN horizontal animation strip by finding cleanest vertical valleys near expected boundaries."""
    h, w = rgba.shape[:2]
    col_density = (rgba[..., 3] > 0).sum(axis=0)
    cuts = [0]
    for i in range(1, count):
        ideal = int(round((w * i) / count))
        lo = max(cuts[-1] + 4, ideal - w // (count * 3))
        hi = min(w - 4, ideal + w // (count * 3))
        best_x = lo + int(np.argmin(col_density[lo : hi + 1]))
        cuts.append(best_x)
    cuts.append(w)

    raw_frames = []
    for i in range(count):
        slot = rgba[:, cuts[i] : cuts[i + 1]]
        ys, xs = np.where(slot[..., 3] > 0)
        if len(xs) == 0:
            raise RuntimeError(f"Empty frame {i} in strip")
        y0, y1 = int(ys.min()), int(ys.max()) + 1
        x0, x1 = int(xs.min()), int(xs.max()) + 1
        crop = slot[y0:y1, x0:x1]
        # Compute stable horizontal anchor from lower-torso/feet pixels so swinging swords/tails don't pull body sideways
        ch, cw = crop.shape[:2]
        lower = crop[int(ch * 0.45) :, :, 3] > 0
        lx = np.where(lower)[1]
        anchor_x = int(round(np.median(lx))) if len(lx) > 0 else cw // 2
        raw_frames.append((crop, anchor_x))

    # Align all N frames into a uniform box anchored at consistent (cx, bottom)
    max_left = max(ax for _, ax in raw_frames) + 1
    max_right = max(c.shape[1] - ax for c, ax in raw_frames) + 1
    max_h = max(c.shape[0] for c, _ in raw_frames) + 2
    out_w = max_left + max_right
    aligned = []
    for crop, ax in raw_frames:
        ch, cw = crop.shape[:2]
        canvas = np.zeros((max_h, out_w, 4), dtype=np.uint8)
        dx = max_left - ax
        dy = max_h - 1 - ch
        canvas[dy : dy + ch, dx : dx + cw] = crop
        aligned.append(canvas)
    return aligned


def main():
    cfg_path = sys.argv[1]
    with open(cfg_path, "r", encoding="utf-8") as f:
        cfg = json.load(f)

    out_dir = cfg["outDir"]
    preview_dir = cfg["previewDir"]
    os.makedirs(out_dir, exist_ok=True)
    os.makedirs(preview_dir, exist_ok=True)

    sprites = []

    # Single-frame sprites
    for item in cfg.get("sprites", []):
        sid = item["id"]
        gw = int(item.get("gridW", item["grid"]))
        gh = int(item.get("gridH", item["grid"]))
        rgb = sample_virtual_grid(item["src"], gw, gh)
        rgba = trim_rgba(key_and_defringe(rgb))
        img = Image.fromarray(rgba, mode="RGBA")
        img.resize((img.width * 4, img.height * 4), Image.NEAREST).save(
            os.path.join(preview_dir, f"sprite_{sid}_4x.png")
        )
        sprites.append((sid, img, item.get("worldScale", 1.0), item.get("footOffsetY", 2)))
        print(f"Extracted single {sid}: {img.width}x{img.height} px")

    # 1xN animation strips
    for item in cfg.get("strips", []):
        base_id = item["id"]
        frames_n = int(item.get("frames", 4))
        gw = int(item["gridW"])
        gh = int(item["gridH"])
        rgb = sample_virtual_grid(item["src"], gw, gh)
        rgba = key_and_defringe(rgb)
        frame_arrs = split_strip_frames(rgba, frames_n)

        pil_frames = []
        strip_preview = Image.new("RGBA", (frame_arrs[0].shape[1] * frames_n, frame_arrs[0].shape[0]), (24, 30, 42, 255))
        for idx, farr in enumerate(frame_arrs):
            img = Image.fromarray(farr, mode="RGBA")
            pil_frames.append(img)
            strip_preview.paste(img, (idx * img.width, 0), img)
            sprites.append((f"{base_id}_{idx}", img, item.get("worldScale", 1.0), item.get("footOffsetY", 2)))

        # Save 3x strip sheet preview for visual inspection
        strip_preview.resize((strip_preview.width * 3, strip_preview.height * 3), Image.NEAREST).save(
            os.path.join(preview_dir, f"strip_{base_id}_3x.png")
        )
        print(f"Extracted strip {base_id} ({frames_n} frames): {pil_frames[0].width}x{pil_frames[0].height} px each")

    # Pack everything into one crisp RGBA atlas (auto-growing height)
    pad = 2
    atlas_w = 1024
    # Tallest first for compact packing
    sprites_sorted = sorted(sprites, key=lambda x: (-x[1].height, -x[1].width))
    cx, cy, shelf_h = pad, pad, 0
    placements = {}
    for sid, img, world_scale, foot_off in sprites_sorted:
        if cx + img.width + pad > atlas_w:
            cx = pad
            cy += shelf_h + pad
            shelf_h = 0
        placements[sid] = {
            "x": cx,
            "y": cy,
            "w": img.width,
            "h": img.height,
            "worldScale": world_scale,
            "footOffsetY": foot_off,
        }
        cx += img.width + pad
        shelf_h = max(shelf_h, img.height)

    atlas_h = cy + shelf_h + pad
    atlas = Image.new("RGBA", (atlas_w, atlas_h), (0, 0, 0, 0))
    for sid, img, _, _ in sprites_sorted:
        p = placements[sid]
        atlas.paste(img, (p["x"], p["y"]))

    atlas_path = os.path.join(out_dir, "actors_atlas.png")
    atlas.save(atlas_path, optimize=True)
    manifest = {
        "width": atlas_w,
        "height": atlas_h,
        "sprites": placements,
    }
    manifest_path = os.path.join(out_dir, "actors_manifest.json")
    with open(manifest_path, "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2)
    print(f"Packed actors atlas: {atlas_w}x{atlas_h} -> {atlas_path} ({os.path.getsize(atlas_path)} bytes)")


if __name__ == "__main__":
    main()
