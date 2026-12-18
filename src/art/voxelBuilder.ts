import {
  ALPHA_LAMP,
  ALPHA_SOLID,
  ALPHA_SPIRIT,
  type ObjectDef,
} from "../engine/types";

export class VoxelCanvas {
  readonly w: number;
  readonly h: number;
  readonly depth: number;
  readonly slices: Uint8Array[];
  private seed: number;

  constructor(w: number, h: number, depth: number, seed = 1337) {
    this.w = w;
    this.h = h;
    this.depth = depth;
    this.seed = seed >>> 0;
    this.slices = Array.from({ length: depth }, () => new Uint8Array(w * h * 4));
  }

  rand(): number {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0;
    return this.seed / 4294967296;
  }

  put(
    x: number,
    y: number,
    z: number,
    hex: number,
    alpha: number = ALPHA_SOLID,
    jitter = 0,
  ): void {
    const ix = Math.round(x);
    const iy = Math.round(y);
    const iz = Math.round(z);
    if (ix < 0 || ix >= this.w || iy < 0 || iy >= this.h || iz < 0 || iz >= this.depth) {
      return;
    }
    let r = (hex >> 16) & 255;
    let g = (hex >> 8) & 255;
    let b = hex & 255;
    if (jitter > 0) {
      const d = Math.round((this.rand() * 2 - 1) * jitter);
      r = Math.max(0, Math.min(255, r + d));
      g = Math.max(0, Math.min(255, g + d));
      b = Math.max(0, Math.min(255, b + d));
    }
    const idx = (iy * this.w + ix) * 4;
    const buf = this.slices[iz];
    buf[idx] = r;
    buf[idx + 1] = g;
    buf[idx + 2] = b;
    buf[idx + 3] = alpha;
  }

  clear(x: number, y: number, z: number): void {
    const ix = Math.round(x);
    const iy = Math.round(y);
    const iz = Math.round(z);
    if (ix < 0 || ix >= this.w || iy < 0 || iy >= this.h || iz < 0 || iz >= this.depth) {
      return;
    }
    this.slices[iz][(iy * this.w + ix) * 4 + 3] = 0;
  }

  box(
    x0: number,
    y0: number,
    z0: number,
    x1: number,
    y1: number,
    z1: number,
    hex: number,
    alpha: number = ALPHA_SOLID,
    jitter = 6,
  ): void {
    const minX = Math.max(0, Math.floor(x0));
    const maxX = Math.min(this.w - 1, Math.floor(x1));
    const minY = Math.max(0, Math.floor(y0));
    const maxY = Math.min(this.h - 1, Math.floor(y1));
    const minZ = Math.max(0, Math.floor(z0));
    const maxZ = Math.min(this.depth - 1, Math.floor(z1));
    for (let z = minZ; z <= maxZ; z++) {
      for (let y = minY; y <= maxY; y++) {
        for (let x = minX; x <= maxX; x++) {
          this.put(x, y, z, hex, alpha, jitter);
        }
      }
    }
  }

  hollowBox(
    x0: number,
    y0: number,
    z0: number,
    x1: number,
    y1: number,
    z1: number,
    hex: number,
    wall = 1,
    alpha: number = ALPHA_SOLID,
    jitter = 6,
  ): void {
    for (let z = Math.floor(z0); z <= Math.floor(z1); z++) {
      for (let y = Math.floor(y0); y <= Math.floor(y1); y++) {
        for (let x = Math.floor(x0); x <= Math.floor(x1); x++) {
          const isWall =
            x < x0 + wall ||
            x > x1 - wall ||
            y < y0 + wall ||
            y > y1 - wall;
          if (isWall) this.put(x, y, z, hex, alpha, jitter);
        }
      }
    }
  }

  cylinder(
    cx: number,
    cy: number,
    z0: number,
    z1: number,
    rx: number,
    ry: number,
    hex: number,
    alpha: number = ALPHA_SOLID,
    jitter = 6,
  ): void {
    for (let z = Math.floor(z0); z <= Math.floor(z1); z++) {
      for (let y = Math.floor(cy - ry - 1); y <= Math.ceil(cy + ry + 1); y++) {
        for (let x = Math.floor(cx - rx - 1); x <= Math.ceil(cx + rx + 1); x++) {
          const nx = (x - cx) / Math.max(0.5, rx);
          const ny = (y - cy) / Math.max(0.5, ry);
          if (nx * nx + ny * ny <= 1.0) {
            this.put(x, y, z, hex, alpha, jitter);
          }
        }
      }
    }
  }

  ellipsoid(
    cx: number,
    cy: number,
    cz: number,
    rx: number,
    ry: number,
    rz: number,
    hex: number,
    alpha: number = ALPHA_SOLID,
    jitter = 7,
  ): void {
    for (let z = Math.floor(cz - rz); z <= Math.ceil(cz + rz); z++) {
      for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
        for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
          const nx = (x - cx) / Math.max(0.5, rx);
          const ny = (y - cy) / Math.max(0.5, ry);
          const nz = (z - cz) / Math.max(0.5, rz);
          if (nx * nx + ny * ny + nz * nz <= 1.0) {
            this.put(x, y, z, hex, alpha, jitter);
          }
        }
      }
    }
  }

  /** Curved traditional Chinese pitched tile roof (青瓦飞檐) */
  pitchedRoof(
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    zBase: number,
    height: number,
    tileDark: number,
    tileLight: number,
    ridgeCol: number,
    alongX = true,
  ): void {
    const cx = (x0 + x1) * 0.5;
    const cy = (y0 + y1) * 0.5;
    const halfSpan = alongX ? (y1 - y0) * 0.5 : (x1 - x0) * 0.5;
    const halfLen = alongX ? (x1 - x0) * 0.5 : (y1 - y0) * 0.5;

    for (let step = 0; step < height; step++) {
      const t = step / Math.max(1, height - 1);
      // Slight concave curve typical of Tang-Sui roofs
      const inset = Math.floor(Math.pow(t, 0.85) * (halfSpan - 1.5));
      const endInset = Math.floor(Math.pow(t, 1.4) * 3.5);
      const z = zBase + step;

      const rx0 = alongX ? x0 + endInset : x0 + inset;
      const rx1 = alongX ? x1 - endInset : x1 - inset;
      const ry0 = alongX ? y0 + inset : y0 + endInset;
      const ry1 = alongX ? y1 - inset : y1 - endInset;

      for (let y = Math.floor(ry0); y <= Math.ceil(ry1); y++) {
        for (let x = Math.floor(rx0); x <= Math.ceil(rx1); x++) {
          const isEdge =
            x <= rx0 + 1 || x >= rx1 - 1 || y <= ry0 + 1 || y >= ry1 - 1;
          if (step > 0 && step < height - 1 && !isEdge) continue;

          // Tile ribs
          const rib = alongX ? (x % 3 === 0) : (y % 3 === 0);
          let col = rib ? tileLight : tileDark;
          // Upturned corner eaves highlight
          const distCorner = Math.hypot(
            Math.abs(x - cx) - (halfLen - 2),
            Math.abs(y - cy) - (halfSpan - 2),
          );
          if (step <= 2 && distCorner < 4.5) {
            col = ridgeCol;
          }
          if (step === height - 1) {
            col = ridgeCol;
          }
          this.put(x, y, z, col, ALPHA_SOLID, 5);
        }
      }
    }
    // Roof ridge ornament
    const zTop = zBase + height;
    if (alongX) {
      for (let x = Math.floor(x0 + 4); x <= Math.ceil(x1 - 4); x++) {
        this.put(x, Math.round(cy), zTop, ridgeCol, ALPHA_SOLID, 3);
      }
      this.put(Math.floor(x0 + 4), Math.round(cy), zTop + 1, ridgeCol, ALPHA_SOLID, 2);
      this.put(Math.ceil(x1 - 4), Math.round(cy), zTop + 1, ridgeCol, ALPHA_SOLID, 2);
    } else {
      for (let y = Math.floor(y0 + 4); y <= Math.ceil(y1 - 4); y++) {
        this.put(Math.round(cx), y, zTop, ridgeCol, ALPHA_SOLID, 3);
      }
      this.put(Math.round(cx), Math.floor(y0 + 4), zTop + 1, ridgeCol, ALPHA_SOLID, 2);
      this.put(Math.round(cx), Math.ceil(y1 - 4), zTop + 1, ridgeCol, ALPHA_SOLID, 2);
    }
  }

  toObjectDef(
    id: string,
    opts?: {
      pivotX?: number;
      pivotY?: number;
      sliceStep?: number;
      sway?: number;
      lightScale?: number;
      castsShadow?: boolean;
    },
  ): ObjectDef {
    return {
      id,
      width: this.w,
      height: this.h,
      pivotX: opts?.pivotX ?? Math.floor(this.w / 2),
      pivotY: opts?.pivotY ?? Math.floor(this.h / 2),
      sliceStep: opts?.sliceStep ?? 1,
      sway: opts?.sway ?? 0,
      lightScale: opts?.lightScale ?? 1,
      castsShadow: opts?.castsShadow ?? true,
      slices: this.slices,
    };
  }
}

export { ALPHA_LAMP, ALPHA_SOLID, ALPHA_SPIRIT };
