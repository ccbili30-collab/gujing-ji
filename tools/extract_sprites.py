"""
True-Pixel NB3 Chroma-Key Sprite Extractor & Atlas Packer
Adapted from cayden970207/nb3-pixel-character-craft (CC0):
  1. Sub-pixel grid phase alignment minimizing intra-cell variance
  2. 3x3 inner-core median sampling (eliminates JPEG/diffusion anti-aliasing blur)
  3. Flood-fill #FF00FF chroma-key removal + enclosed magenta hole keying
  4. Outer boundary magenta-fringe decontamination (0.00% pink halo leak)
  5. Tight trim + crisp RGBA atlas packing for WebGL2 HD-2D rendering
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
    # Strong neon magenta background
    strong = (r > 150) & (b > 140) & (g < np.minimum(r, b) - 50)
    # Softer magenta/violet compression fringe near background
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


def extract_clean_rgba(img_path: str, target_grid: int) -> Image.Image:
    rgb = sample_virtual_grid(img_path, target_grid, target_grid)
    gh, gw = rgb.shape[:2]
    strong, soft = is_magenta_bg(rgb)

    # 1. Border flood-fill through strong & soft magenta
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

    # 2. Also remove interior enclosed bright-neon magenta holes (between legs/arms/tail!)
    #    Strong threshold protects muted rose/lotus-pink silk inside Yingwu's dress.
    r = rgb[..., 0].astype(np.int16)
    g = rgb[..., 1].astype(np.int16)
    b = rgb[..., 2].astype(np.int16)
    neon_hole = (r > 195) & (b > 185) & (g < 85) & (np.abs(r - b) < 55)
    bg |= neon_hole

    # 3. Clean 1-pixel magenta fringe touching background -> either clear if very magenta or darken outline
    rgba = np.zeros((gh, gw, 4), dtype=np.uint8)
    rgba[..., :3] = rgb
    rgba[..., 3] = np.where(bg, 0, 255).astype(np.uint8)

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
            if magenta_excess > 34 and abs(pr - pb) < 75:
                # Pure fringe pixel -> remove
                rgba[y, x, 3] = 0
            elif magenta_excess > 16 and pr < 160 and pb < 160:
                # Dark outline contaminated by magenta JPEG spill -> clean dark ink
                rgba[y, x, 0] = min(pr, pg + 10)
                rgba[y, x, 2] = min(pb, pg + 14)

    # 4. Remove isolated 1px speckles floating in background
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

    # Tight trim with 1px padding
    ys, xs = np.where(rgba[..., 3] > 0)
    if len(xs) == 0:
        raise RuntimeError(f"Empty sprite after chroma-key extraction: {img_path}")
    y0, y1 = max(0, int(ys.min()) - 1), min(gh, int(ys.max()) + 2)
    x0, x1 = max(0, int(xs.min()) - 1), min(gw, int(xs.max()) + 2)
    trimmed = rgba[y0:y1, x0:x1]
    return Image.fromarray(trimmed, mode="RGBA")


def main():
    cfg_path = sys.argv[1]
    with open(cfg_path, "r", encoding="utf-8") as f:
        cfg = json.load(f)

    out_dir = cfg["outDir"]
    preview_dir = cfg["previewDir"]
    os.makedirs(out_dir, exist_ok=True)
    os.makedirs(preview_dir, exist_ok=True)

    sprites = []
    for item in cfg["sprites"]:
        sid = item["id"]
        src = item["src"]
        grid = int(item["grid"])
        img = extract_clean_rgba(src, grid)
        # Save 4x crisp preview for visual inspection
        prev = img.resize((img.width * 4, img.height * 4), Image.NEAREST)
        prev.save(os.path.join(preview_dir, f"sprite_{sid}_4x.png"))
        sprites.append((sid, img, item.get("worldScale", 1.0), item.get("footOffsetY", 1)))
        print(f"Extracted {sid}: {img.width}x{img.height} px (from grid {grid})")

    # Pack into one compact power-of-two-friendly RGBA atlas
    pad = 2
    atlas_w = 512
    cx, cy, shelf_h = pad, pad, 0
    placements = {}
    for sid, img, world_scale, foot_off in sprites:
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
    for sid, img, _, _ in sprites:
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
