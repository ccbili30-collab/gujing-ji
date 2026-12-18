import type { ObjectDef } from "../engine/types";
import { ALPHA_LAMP, ALPHA_SOLID, VoxelCanvas } from "./voxelBuilder";

/** Ornate Hovering Eight-Inch Ancient Bronze Mirror (悬镜定阵 3D 旋转法器) */
function makeFloatingMirror(): ObjectDef {
  const v = new VoxelCanvas(22, 22, 22, 2008);
  const cx = 11;
  const cy = 11;
  for (let z = 2; z <= 19; z++) {
    for (let x = 2; x <= 19; x++) {
      const dx = x - cx;
      const dz = z - 10.5;
      const d = Math.hypot(dx, dz);
      const ang = Math.atan2(dz, dx);
      const rim = 7.4 + Math.cos(ang * 8) * 0.85;
      if (d <= rim && d >= 5.2) {
        v.put(x, cy, z, 0x5b8f7e, ALPHA_SOLID, 5);
        v.put(x, cy - 1, z, 0xb88b3d, ALPHA_SOLID, 4);
      } else if (d < 5.2) {
        v.put(x, cy + 1, z, 0xfff8cc, ALPHA_LAMP, 2);
        v.put(x, cy, z, 0xffe48a, ALPHA_LAMP, 3);
        v.put(x, cy - 1, z, 0x99702c, ALPHA_SOLID, 4);
      }
    }
  }
  return v.toObjectDef("floating_mirror", {
    pivotX: cx,
    pivotY: cy,
    castsShadow: false,
    lightScale: 2,
  });
}

export function buildCharacterArt(): ObjectDef[] {
  return [makeFloatingMirror()];
}
