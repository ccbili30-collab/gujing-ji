import type { ObjectDef, PackedObject, PackedSlice } from "./types";

export interface BuiltAtlas {
  width: number;
  height: number;
  pixels: Uint8Array;
  objects: Map<string, PackedObject>;
}

interface TrimRect {
  minX: number;
  minY: number;
  w: number;
  h: number;
  empty: boolean;
}

function trimSlice(data: Uint8Array, w: number, h: number): TrimRect {
  let minX = w;
  let minY = h;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] !== 0) {
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX < minX) {
    return { minX: 0, minY: 0, w: 0, h: 0, empty: true };
  }
  return {
    minX,
    minY,
    w: maxX - minX + 1,
    h: maxY - minY + 1,
    empty: false,
  };
}

/**
 * Packs all non-empty trimmed slices of all procedural ObjectDefs into one RGBA8 atlas.
 */
export function buildAtlas(
  defs: ObjectDef[],
  atlasWidth = 4096,
  atlasHeight = 2048,
): BuiltAtlas {
  interface Item {
    defId: string;
    sliceIdx: number;
    def: ObjectDef;
    trim: TrimRect;
    data: Uint8Array;
  }

  const objects = new Map<string, PackedObject>();
  const items: Item[] = [];

  for (const def of defs) {
    const slices: PackedSlice[] = new Array(def.slices.length);
    const radius = Math.hypot(
      Math.max(def.pivotX, def.width - def.pivotX),
      Math.max(def.pivotY, def.height - def.pivotY),
    );
    objects.set(def.id, { def, slices, radius });

    for (let i = 0; i < def.slices.length; i++) {
      const data = def.slices[i];
      const trim = trimSlice(data, def.width, def.height);
      if (trim.empty) {
        slices[i] = { ax: 0, ay: 0, aw: 0, ah: 0, ox: 0, oy: 0, empty: true };
      } else {
        items.push({ defId: def.id, sliceIdx: i, def, trim, data });
      }
    }
  }

  items.sort((a, b) => b.trim.h - a.trim.h || b.trim.w - a.trim.w);

  const pixels = new Uint8Array(atlasWidth * atlasHeight * 4);
  let cursorX = 1;
  let cursorY = 1;
  let shelfH = 0;

  for (const item of items) {
    const { trim, def, data } = item;
    if (cursorX + trim.w + 1 > atlasWidth) {
      cursorX = 1;
      cursorY += shelfH + 1;
      shelfH = 0;
    }
    if (cursorY + trim.h + 1 > atlasHeight) {
      throw new Error(
        `Sprite stack atlas overflow (${atlasWidth}x${atlasHeight}). Increase atlas size.`,
      );
    }

    for (let y = 0; y < trim.h; y++) {
      const srcRow = ((trim.minY + y) * def.width + trim.minX) * 4;
      const dstRow = ((cursorY + y) * atlasWidth + cursorX) * 4;
      pixels.set(data.subarray(srcRow, srcRow + trim.w * 4), dstRow);
    }

    const packed = objects.get(item.defId)!;
    packed.slices[item.sliceIdx] = {
      ax: cursorX,
      ay: cursorY,
      aw: trim.w,
      ah: trim.h,
      ox: trim.minX - def.pivotX,
      oy: trim.minY - def.pivotY,
      empty: false,
    };

    cursorX += trim.w + 1;
    if (trim.h > shelfH) shelfH = trim.h;
  }

  return { width: atlasWidth, height: atlasHeight, pixels, objects };
}
