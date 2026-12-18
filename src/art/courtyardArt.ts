import type { ObjectDef } from "../engine/types";
import { ALPHA_LAMP, ALPHA_SOLID, ALPHA_SPIRIT, VoxelCanvas } from "./voxelBuilder";

const STONE_DARK = 0x36404e;
const STONE_MID = 0x4f5c6e;
const STONE_LIGHT = 0x728091;
const WALL_PLASTER = 0x9aa29c;
const WALL_SHADE = 0x6c7576;
const BRICK_DARK = 0x48525c;
const WOOD_DARK = 0x36241c;
const WOOD_MID = 0x5c3d2d;
const PILLAR_RED = 0x822c26;
const GOLD_TRIM = 0xd9a84e;
const TILE_DARK = 0x222f42;
const TILE_LIGHT = 0x3d5169;
const RIDGE_GRAY = 0x7c8ea3;
const WINDOW_GLOW = 0xffc46b;
const LANTERN_CORE = 0xffb347;
const BARK_DARK = 0x30231d;
const BARK_MID = 0x4a372c;
const LEAF_DEEP = 0x16362f;
const LEAF_MID = 0x255246;
const LEAF_TOP = 0x3a705b;
const LEAF_BRIGHT = 0x4f8a6e;

/** Ornate Main Hall of Cheng Manor (正堂 · 歇山青瓦飞檐 + 雕花门窗 + 石阶栏杆) */
function makeMainHall(): ObjectDef {
  const v = new VoxelCanvas(128, 68, 60, 101);
  // Carved stone terrace + wide front steps + side balustrades
  v.box(4, 6, 0, 123, 58, 5, STONE_MID, ALPHA_SOLID, 6);
  v.box(4, 6, 5, 123, 58, 5, STONE_LIGHT, ALPHA_SOLID, 4);
  v.box(48, 58, 0, 79, 64, 1, STONE_LIGHT, ALPHA_SOLID, 4);
  v.box(50, 58, 2, 77, 61, 3, STONE_LIGHT, ALPHA_SOLID, 4);
  // Carved step side-rails
  v.box(46, 57, 0, 48, 64, 5, STONE_LIGHT, ALPHA_SOLID, 3);
  v.box(79, 57, 0, 81, 64, 5, STONE_LIGHT, ALPHA_SOLID, 3);

  // Back & side plaster walls with lower stone wainscot
  v.hollowBox(10, 10, 6, 117, 48, 28, WALL_PLASTER, 2, ALPHA_SOLID, 6);
  v.hollowBox(10, 10, 6, 117, 48, 10, STONE_DARK, 2, ALPHA_SOLID, 4);

  // Grand recessed front doorway with warm indoor lantern light spilling out
  for (let z = 6; z <= 24; z++) {
    for (let x = 53; x <= 74; x++) {
      for (let y = 45; y <= 51; y++) v.clear(x, y, z);
    }
  }
  v.box(54, 41, 7, 73, 44, 22, WINDOW_GLOW, ALPHA_LAMP, 10);
  // Half-open carved wooden door panels
  v.box(52, 46, 6, 54, 52, 23, WOOD_MID, ALPHA_SOLID, 4);
  v.box(73, 46, 6, 75, 52, 23, WOOD_MID, ALPHA_SOLID, 4);

  // Front lattice paper windows glowing warm amber
  for (const [wx0, wx1] of [[20, 45], [82, 107]]) {
    v.box(wx0, 46, 12, wx1, 49, 23, WINDOW_GLOW, ALPHA_LAMP, 8);
    for (let x = wx0; x <= wx1; x += 4) {
      v.box(x, 47, 12, x, 49, 23, WOOD_DARK, ALPHA_SOLID, 2);
    }
    for (let z = 12; z <= 23; z += 5) {
      v.box(wx0, 47, z, wx1, 49, z, WOOD_DARK, ALPHA_SOLID, 2);
    }
  }

  // Vermilion veranda columns with white stone column bases (柱础)
  for (const px of [10, 32, 51, 76, 95, 117]) {
    v.box(px - 2, 51, 5, px + 2, 55, 7, STONE_LIGHT, ALPHA_SOLID, 3);
    v.box(px - 1, 52, 7, px + 1, 54, 29, PILLAR_RED, ALPHA_SOLID, 4);
    v.box(px - 1, 10, 6, px + 1, 12, 29, PILLAR_RED, ALPHA_SOLID, 4);
  }
  // Eave beam, dougong brackets & gilded manor plaque ("程宅")
  v.box(8, 51, 27, 119, 55, 30, WOOD_DARK, ALPHA_SOLID, 4);
  v.box(52, 53, 24, 75, 56, 29, WOOD_DARK, ALPHA_SOLID, 3);
  v.box(54, 55, 25, 73, 56, 28, GOLD_TRIM, ALPHA_SOLID, 4);

  // Hanging red-amber porch lanterns
  for (const lx of [46, 81]) {
    v.box(lx, 55, 25, lx, 55, 27, WOOD_DARK, ALPHA_SOLID, 1);
    v.box(lx - 1, 54, 20, lx + 1, 56, 24, LANTERN_CORE, ALPHA_LAMP, 5);
    v.box(lx - 1, 54, 19, lx + 1, 56, 19, PILLAR_RED, ALPHA_SOLID, 2);
    v.box(lx - 1, 54, 25, lx + 1, 56, 25, PILLAR_RED, ALPHA_SOLID, 2);
  }

  // Sweeping Tang-Sui upturned tiled roof + ridge beasts (鸱吻)
  v.pitchedRoof(1, 3, 126, 60, 30, 24, TILE_DARK, TILE_LIGHT, RIDGE_GRAY, true);
  // Extra upturned corner tips
  for (const [cx, cy] of [[2, 4], [125, 4], [2, 59], [125, 59]]) {
    v.box(cx - 1, cy - 1, 31, cx + 1, cy + 1, 33, RIDGE_GRAY, ALPHA_SOLID, 3);
  }

  return v.toObjectDef("main_hall", {
    pivotX: 64,
    pivotY: 38,
    lightScale: 2,
  });
}

/** Side Wing House (西厢房带狐影变体 / 东厢客房) */
function makeSideWing(
  id: string,
  faceRight: boolean,
  warmWindow: boolean,
  showFoxShadow = false,
): ObjectDef {
  const v = new VoxelCanvas(60, 102, 48, faceRight ? 202 : 203);
  v.box(4, 4, 0, 55, 97, 4, STONE_MID, ALPHA_SOLID, 5);
  v.hollowBox(8, 8, 5, 51, 93, 24, WALL_PLASTER, 2, ALPHA_SOLID, 6);
  v.hollowBox(8, 8, 5, 51, 93, 9, STONE_DARK, 2, ALPHA_SOLID, 4);

  const frontX = faceRight ? 50 : 9;
  const pillarX = faceRight ? 54 : 5;

  // Doorway
  for (let z = 5; z <= 20; z++) {
    for (let y = 45; y <= 57; y++) {
      v.clear(frontX - 1, y, z);
      v.clear(frontX, y, z);
      v.clear(frontX + 1, y, z);
    }
  }
  v.box(frontX - (faceRight ? 3 : -1), 46, 6, frontX - (faceRight ? 2 : -2), 56, 19, warmWindow ? WINDOW_GLOW : 0x4bc4a4, warmWindow ? ALPHA_LAMP : ALPHA_SPIRIT, 8);

  // Lattice windows
  const winCol = warmWindow ? WINDOW_GLOW : 0x57d6b4;
  const winAlpha = warmWindow ? ALPHA_LAMP : ALPHA_SPIRIT;
  for (const [wy0, wy1] of [[18, 38], [64, 84]]) {
    v.box(frontX - 1, wy0, 10, frontX + 1, wy1, 20, winCol, winAlpha, 6);
    // Haunted fox-tail & pointed-ears silhouette pressed behind the West Wing paper window!
    if (showFoxShadow && wy0 === 18) {
      // Dark fox head & ears silhouette
      v.box(frontX, 24, 12, frontX + 1, 28, 17, 0x0b1c1c, ALPHA_SOLID, 2);
      v.box(frontX, 24, 18, frontX + 1, 25, 20, 0x0b1c1c, ALPHA_SOLID, 1);
      v.box(frontX, 27, 18, frontX + 1, 28, 20, 0x0b1c1c, ALPHA_SOLID, 1);
      // Huge curved tail silhouette across window pane!
      v.box(frontX, 29, 11, frontX + 1, 35, 16, 0x0b1c1c, ALPHA_SOLID, 2);
      v.box(frontX, 32, 16, frontX + 1, 36, 19, 0x0b1c1c, ALPHA_SOLID, 2);
    }
    for (let y = wy0; y <= wy1; y += 5) {
      v.box(frontX, y, 10, frontX, y, 20, WOOD_DARK, ALPHA_SOLID, 2);
    }
    v.box(frontX, wy0, 15, frontX, wy1, 15, WOOD_DARK, ALPHA_SOLID, 2);
  }

  for (const py of [10, 38, 62, 91]) {
    v.box(pillarX - 1, py - 1, 5, pillarX + 1, py + 1, 25, PILLAR_RED, ALPHA_SOLID, 4);
  }
  v.box(pillarX - 1, 8, 24, pillarX + 1, 93, 26, WOOD_DARK, ALPHA_SOLID, 4);
  // Porch lantern
  v.box(pillarX - 1, 51, 18, pillarX + 1, 53, 22, LANTERN_CORE, ALPHA_LAMP, 5);

  v.pitchedRoof(2, 2, 57, 99, 26, 19, TILE_DARK, TILE_LIGHT, RIDGE_GRAY, false);

  return v.toObjectDef(id, {
    pivotX: 30,
    pivotY: 51,
    lightScale: 2,
  });
}

/** Covered Courtyard Corridor (抄手游廊 - links halls cleanly!) */
function makeCorridor(): ObjectDef {
  const v = new VoxelCanvas(46, 26, 32, 250);
  v.box(0, 4, 0, 45, 21, 3, STONE_MID, ALPHA_SOLID, 5);
  // Wooden railing & red pillars
  for (const px of [3, 22, 42]) {
    v.box(px - 1, 5, 4, px + 1, 7, 20, PILLAR_RED, ALPHA_SOLID, 4);
    v.box(px - 1, 18, 4, px + 1, 20, 20, PILLAR_RED, ALPHA_SOLID, 4);
  }
  v.box(0, 5, 6, 45, 6, 8, WOOD_MID, ALPHA_SOLID, 4);
  v.box(0, 19, 6, 45, 20, 8, WOOD_MID, ALPHA_SOLID, 4);
  v.box(0, 5, 19, 45, 20, 21, WOOD_DARK, ALPHA_SOLID, 4);
  v.pitchedRoof(0, 1, 45, 24, 21, 10, TILE_DARK, TILE_LIGHT, RIDGE_GRAY, true);
  return v.toObjectDef("corridor_h", { pivotX: 23, pivotY: 13 });
}

/** South Gatehouse with stone gate drums (长乐坡程宅朱漆大门 + 抱鼓石) */
function makeGatehouse(): ObjectDef {
  const v = new VoxelCanvas(88, 38, 46, 303);
  v.box(4, 7, 0, 28, 30, 23, WALL_SHADE, ALPHA_SOLID, 6);
  v.box(59, 7, 0, 83, 30, 23, WALL_SHADE, ALPHA_SOLID, 6);
  v.box(4, 7, 0, 28, 30, 6, STONE_DARK, ALPHA_SOLID, 4);
  v.box(59, 7, 0, 83, 30, 6, STONE_DARK, ALPHA_SOLID, 4);

  // Carved stone gate drums (抱鼓石) flanking outside entrance
  v.ellipsoid(26, 33, 5, 3.5, 3.2, 4.5, STONE_LIGHT, ALPHA_SOLID, 5);
  v.ellipsoid(61, 33, 5, 3.5, 3.2, 4.5, STONE_LIGHT, ALPHA_SOLID, 5);

  // Open vermilion double doors folded inward with brass studs
  v.box(28, 8, 2, 31, 24, 21, PILLAR_RED, ALPHA_SOLID, 4);
  v.box(56, 8, 2, 59, 24, 21, PILLAR_RED, ALPHA_SOLID, 4);
  v.box(29, 17, 0, 58, 20, 2, STONE_LIGHT, ALPHA_SOLID, 4);

  // Overhead lintel + glowing gate lanterns
  v.box(24, 10, 21, 63, 27, 25, WOOD_DARK, ALPHA_SOLID, 4);
  for (const lx of [26, 61]) {
    v.box(lx - 1, 27, 16, lx + 1, 29, 20, LANTERN_CORE, ALPHA_LAMP, 4);
    v.box(lx - 1, 27, 21, lx + 1, 29, 21, PILLAR_RED, ALPHA_SOLID, 2);
  }

  v.pitchedRoof(0, 2, 87, 34, 25, 17, TILE_DARK, TILE_LIGHT, RIDGE_GRAY, true);
  return v.toObjectDef("gatehouse", {
    pivotX: 44,
    pivotY: 19,
    lightScale: 2,
  });
}

/** Seamless Courtyard Wall Segment */
function makeWall(id: string, w: number, h: number, alongX: boolean): ObjectDef {
  const v = new VoxelCanvas(w, h, 25, 404);
  v.box(0, 1, 0, w - 1, h - 2, 5, BRICK_DARK, ALPHA_SOLID, 5);
  v.box(0, 1, 6, w - 1, h - 2, 18, WALL_SHADE, ALPHA_SOLID, 7);
  // Subtle brick coping band
  v.box(0, 1, 17, w - 1, h - 2, 18, STONE_MID, ALPHA_SOLID, 4);
  v.pitchedRoof(0, 0, w - 1, h - 1, 18, 6, TILE_DARK, TILE_LIGHT, RIDGE_GRAY, alongX);
  return v.toObjectDef(id, { pivotX: Math.floor(w / 2), pivotY: Math.floor(h / 2) });
}

/** Solid Courtyard Corner Pillar (彻底消除四角墙体断缝!) */
function makeWallCorner(): ObjectDef {
  const v = new VoxelCanvas(18, 18, 28, 415);
  v.box(2, 2, 0, 15, 15, 6, BRICK_DARK, ALPHA_SOLID, 5);
  v.box(3, 3, 7, 14, 14, 20, WALL_PLASTER, ALPHA_SOLID, 6);
  v.box(1, 1, 20, 16, 16, 22, TILE_DARK, ALPHA_SOLID, 4);
  v.box(3, 3, 23, 14, 14, 24, TILE_LIGHT, ALPHA_SOLID, 4);
  v.box(6, 6, 25, 11, 11, 26, RIDGE_GRAY, ALPHA_SOLID, 3);
  return v.toObjectDef("wall_corner", { pivotX: 9, pivotY: 9 });
}

/**
 * Painterly Multi-Bough Ancient Scholar Tree (百年老槐树 - 68x68x64)
 * Wide spreading roots, forked crooked boughs, layered airy foliage pads (NO broccoli sphere!)
 */
function makeOldTree(): ObjectDef {
  const v = new VoxelCanvas(68, 68, 64, 505);
  const cx = 34;
  const cy = 34;

  // Spreading gnarled surface roots
  for (const [rx, ry] of [[-11, 5], [10, 7], [-7, -10], [9, -8], [0, 12]]) {
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      const rad = Math.max(1.4, 4.8 * (1 - t * 0.65));
      v.ellipsoid(cx + rx * t, cy + ry * t, 2.5 - t * 1.6, rad, rad, 2.2, BARK_DARK, ALPHA_SOLID, 7);
    }
  }

  // Thick twisting ancient trunk
  for (let z = 1; z <= 30; z++) {
    const ox = Math.sin(z * 0.13) * 3.0;
    const oy = Math.cos(z * 0.11) * 1.8;
    const rad = Math.max(3.6, 7.2 - z * 0.13);
    v.cylinder(cx + ox, cy + oy, z, z, rad, rad * 0.9, z % 3 === 0 ? BARK_MID : BARK_DARK, ALPHA_SOLID, 9);
  }

  // Four asymmetrical spreading main boughs reaching outward
  const boughs: [number, number, number, number][] = [
    [-19, -9, 22, 40],
    [18, 10, 24, 42],
    [-12, 16, 25, 44],
    [13, -15, 26, 46],
  ];
  for (const [bx, by, z0, z1] of boughs) {
    for (let i = 0; i <= 16; i++) {
      const t = i / 16;
      const rad = Math.max(1.5, 3.4 * (1 - t * 0.55));
      v.ellipsoid(cx + bx * t, cy + by * t, z0 + (z1 - z0) * t, rad, rad, rad * 0.8, BARK_MID, ALPHA_SOLID, 7);
    }
  }

  // Layered flat-topped Chinese painting foliage pads (云片式树冠，绝非西兰花球!)
  const pads: [number, number, number, number, number, number, number][] = [
    [cx - 17, cy - 8, 39, 13, 11, 4.5, LEAF_DEEP],
    [cx - 17, cy - 8, 42, 11, 9, 3.5, LEAF_MID],
    [cx + 17, cy + 9, 41, 14, 11, 4.5, LEAF_DEEP],
    [cx + 17, cy + 9, 44, 11, 9, 3.5, LEAF_MID],
    [cx - 11, cy + 15, 44, 13, 11, 4.5, LEAF_MID],
    [cx - 11, cy + 15, 47, 10, 8, 3.0, LEAF_TOP],
    [cx + 12, cy - 14, 46, 13, 10, 4.2, LEAF_MID],
    [cx + 12, cy - 14, 49, 10, 8, 3.0, LEAF_TOP],
    [cx, cy + 2, 51, 15, 13, 5.0, LEAF_TOP],
    [cx - 2, cy, 55, 11, 10, 3.2, LEAF_BRIGHT],
  ];
  for (const [px, py, pz, rx, ry, rz, col] of pads) {
    v.ellipsoid(px, py, pz, rx, ry, rz, col, ALPHA_SOLID, 10);
  }
  // Carve organic lacy notches along canopy edges
  for (let i = 0; i < 120; i++) {
    const gx = 8 + Math.floor(v.rand() * 52);
    const gy = 8 + Math.floor(v.rand() * 52);
    const gz = 35 + Math.floor(v.rand() * 24);
    v.clear(gx, gy, gz);
  }

  return v.toObjectDef("old_tree", {
    pivotX: cx,
    pivotY: cy,
    sway: 2.0,
    lightScale: 2,
  });
}

/** Bluestone Courtyard Well (正常 / 古镜照出井中双青眼!) */
function makeStoneWell(id: string, eerieEyes: boolean): ObjectDef {
  const v = new VoxelCanvas(30, 30, 36, 606);
  v.cylinder(15, 15, 0, 11, 10.5, 10.5, STONE_MID, ALPHA_SOLID, 7);
  for (let z = 3; z <= 11; z++) {
    for (let y = 7; y <= 23; y++) {
      for (let x = 7; x <= 23; x++) {
        if ((x - 15) ** 2 + (y - 15) ** 2 <= 48) v.clear(x, y, z);
      }
    }
  }
  // Dark shimmering well water
  v.cylinder(15, 15, 4, 4, 6.5, 6.5, 0x1d3b4d, ALPHA_SOLID, 5);
  if (eerieEyes) {
    // Haunting pair of glowing jade-cyan fox eyes staring up from the well water!
    v.box(12, 14, 5, 13, 15, 5, 0x5effd8, ALPHA_SPIRIT, 0);
    v.box(17, 14, 5, 18, 15, 5, 0x5effd8, ALPHA_SPIRIT, 0);
  }
  for (let a = 0; a < 48; a++) {
    const ang = (a / 48) * Math.PI * 2;
    v.put(15 + Math.cos(ang) * 9.8, 15 + Math.sin(ang) * 9.8, 12, STONE_LIGHT, ALPHA_SOLID, 5);
  }
  // Wooden bucket resting on rim
  v.cylinder(23, 19, 0, 6, 2.6, 2.6, WOOD_MID, ALPHA_SOLID, 4);
  // Pulley frame & tiled miniature roof
  v.box(5, 14, 11, 6, 16, 27, WOOD_DARK, ALPHA_SOLID, 3);
  v.box(23, 14, 11, 24, 16, 27, WOOD_DARK, ALPHA_SOLID, 3);
  v.box(6, 15, 24, 23, 15, 25, WOOD_MID, ALPHA_SOLID, 3);
  v.pitchedRoof(3, 8, 26, 22, 27, 8, TILE_DARK, TILE_LIGHT, RIDGE_GRAY, true);

  return v.toObjectDef(id, { pivotX: 15, pivotY: 15 });
}

/** Polished Bronze Washbasin on Carved Stand (程雄提到的反光大铜盆!) */
function makeBronzeBasin(): ObjectDef {
  const v = new VoxelCanvas(18, 18, 18, 650);
  // Four carved wooden legs
  for (const [lx, ly] of [[5, 5], [12, 5], [5, 12], [12, 12]]) {
    v.box(lx, ly, 0, lx + 1, ly + 1, 11, WOOD_DARK, ALPHA_SOLID, 3);
  }
  v.box(5, 5, 5, 13, 13, 6, WOOD_MID, ALPHA_SOLID, 3);
  // Gleaming bronze basin + reflective water
  v.cylinder(9, 9, 11, 14, 5.5, 5.5, 0xc79844, ALPHA_SOLID, 5);
  v.cylinder(9, 9, 14, 14, 4.2, 4.2, 0x7eb2c4, ALPHA_SOLID, 4);
  v.put(8, 8, 14, 0xfff2c2, ALPHA_LAMP, 0);
  return v.toObjectDef("bronze_basin", { pivotX: 9, pivotY: 9 });
}

/** Stone Courtyard Lantern (石灯笼) */
function makeStoneLantern(): ObjectDef {
  const v = new VoxelCanvas(18, 18, 28, 707);
  v.box(4, 4, 0, 13, 13, 2, STONE_DARK, ALPHA_SOLID, 4);
  v.box(6, 6, 3, 11, 11, 4, STONE_MID, ALPHA_SOLID, 4);
  v.box(7, 7, 5, 10, 10, 13, STONE_MID, ALPHA_SOLID, 5);
  v.box(4, 4, 14, 13, 13, 15, STONE_LIGHT, ALPHA_SOLID, 4);
  v.box(6, 6, 16, 11, 11, 21, LANTERN_CORE, ALPHA_LAMP, 6);
  for (const [cx, cy] of [[6, 6], [11, 6], [6, 11], [11, 11]]) {
    v.box(cx, cy, 16, cx, cy, 21, STONE_DARK, ALPHA_SOLID, 2);
  }
  v.box(3, 3, 22, 14, 14, 23, STONE_MID, ALPHA_SOLID, 5);
  v.box(5, 5, 24, 12, 12, 25, STONE_LIGHT, ALPHA_SOLID, 4);
  v.box(8, 8, 26, 9, 9, 27, STONE_LIGHT, ALPHA_SOLID, 2);
  return v.toObjectDef("stone_lantern", { pivotX: 9, pivotY: 9, lightScale: 2 });
}

/** Wine Jars & Wooden Rack (长乐陈酿酒坛) */
function makeWineJars(): ObjectDef {
  const v = new VoxelCanvas(26, 20, 18, 808);
  v.box(2, 3, 0, 23, 16, 2, WOOD_DARK, ALPHA_SOLID, 4);
  const jars: [number, number, number][] = [
    [7, 10, 12],
    [15, 7, 13],
    [18, 13, 11],
  ];
  for (const [jx, jy, jh] of jars) {
    v.ellipsoid(jx, jy, 6, 4.0, 4.0, 4.8, 0x6e4532, ALPHA_SOLID, 6);
    v.cylinder(jx, jy, jh - 2, jh, 2.2, 2.2, 0x4f3023, ALPHA_SOLID, 3);
    v.cylinder(jx, jy, jh + 1, jh + 2, 2.4, 2.4, 0xc4352d, ALPHA_SOLID, 4);
  }
  return v.toObjectDef("wine_jars", { pivotX: 13, pivotY: 10 });
}

/** Charred Huashan Temple Incense Burner & Ribbon (墙角废香炉与焦黑红绸) */
function makeTempleRelic(): ObjectDef {
  const v = new VoxelCanvas(20, 20, 20, 909);
  v.box(5, 5, 0, 14, 14, 3, STONE_DARK, ALPHA_SOLID, 6);
  v.cylinder(10, 10, 4, 9, 4.5, 4.5, STONE_MID, ALPHA_SOLID, 6);
  v.cylinder(10, 10, 9, 10, 3.5, 3.5, 0xa8b3b0, ALPHA_SOLID, 8);
  v.box(10, 10, 8, 10, 10, 17, WOOD_MID, ALPHA_SOLID, 3);
  v.box(11, 10, 13, 16, 11, 17, 0xb8242e, ALPHA_SOLID, 6);
  v.put(13, 10, 15, 0x56f7cc, ALPHA_SPIRIT, 0);
  v.put(15, 11, 14, 0x56f7cc, ALPHA_SPIRIT, 0);
  return v.toObjectDef("temple_relic", { pivotX: 10, pivotY: 10, sway: 1.8 });
}

/** Graceful Arching Chinese Bamboo Grove (修竹 - arched culms & lacy leaf fans, NOT lollipops!) */
function makeBambooGrove(): ObjectDef {
  const v = new VoxelCanvas(34, 34, 46, 1010);
  const stalks: [number, number, number, number, number][] = [
    [11, 14, 40, 0.16, -0.06],
    [18, 11, 44, -0.14, 0.1],
    [15, 21, 36, 0.12, 0.12],
    [22, 18, 38, -0.08, -0.14],
    [13, 17, 32, -0.15, 0.04],
  ];
  for (const [sx, sy, sh, bendX, bendY] of stalks) {
    for (let z = 0; z < sh; z++) {
      const t = z / sh;
      const px = sx + bendX * z * t * 1.4;
      const py = sy + bendY * z * t * 1.4;
      const col = z % 6 === 0 ? 0x6ea174 : 0x2b5941;
      v.put(px, py, z, col, ALPHA_SOLID, 4);
      if (z < sh * 0.65) v.put(px + 1, py, z, col, ALPHA_SOLID, 4);

      // Lacy bamboo leaf sprays branching off upper half
      if (z > sh * 0.45 && z % 5 === 0) {
        for (let b = 1; b <= 6; b++) {
          const dir = (z % 2 === 0 ? 1 : -1) * (b * 0.9);
          const lz = z + Math.floor(b * 0.35) - (b > 4 ? 1 : 0);
          v.put(px + dir, py + (b % 2) - 1, lz, b > 3 ? LEAF_TOP : LEAF_MID, ALPHA_SOLID, 6);
          v.put(px + dir * 0.7, py + dir * 0.5, lz, LEAF_MID, ALPHA_SOLID, 6);
        }
      }
    }
  }
  return v.toObjectDef("bamboo", { pivotX: 17, pivotY: 17, sway: 3.6 });
}

/** Rain-Beaten Chinese Courtyard Plantain / Banana Plant (雨打芭蕉!) */
function makeBananaPlant(): ObjectDef {
  const v = new VoxelCanvas(30, 30, 26, 1055);
  const cx = 15;
  const cy = 15;
  v.cylinder(cx, cy, 0, 9, 2.2, 2.2, 0x325e3e, ALPHA_SOLID, 5);
  // 6 broad arching tropical-Chinese courtyard banana fronds
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2 + 0.3;
    for (let r = 2; r <= 12; r++) {
      const t = r / 12;
      const fx = cx + Math.cos(ang) * r;
      const fy = cy + Math.sin(ang) * r;
      const fz = 8 + Math.sin(t * Math.PI * 0.85) * 13;
      const width = Math.sin(t * Math.PI) * 2.4;
      const col = t > 0.6 ? LEAF_BRIGHT : LEAF_TOP;
      for (let w = -width; w <= width; w += 0.8) {
        const lx = fx - Math.sin(ang) * w;
        const ly = fy + Math.cos(ang) * w;
        v.put(lx, ly, fz, col, ALPHA_SOLID, 6);
      }
    }
  }
  return v.toObjectDef("banana_plant", { pivotX: cx, pivotY: cy, sway: 2.8 });
}

/** Susuki-Style Dense Swaying Courtyard Grass Drift (浓密湿草丛) */
function makeGrassDrift(id: string, tall: boolean): ObjectDef {
  const v = new VoxelCanvas(18, 18, tall ? 14 : 10, tall ? 1122 : 1111);
  const blades = tall ? 24 : 16;
  for (let i = 0; i < blades; i++) {
    const bx = 2 + Math.floor(v.rand() * 14);
    const by = 2 + Math.floor(v.rand() * 14);
    const bh = (tall ? 7 : 4) + Math.floor(v.rand() * 6);
    const leanX = (v.rand() - 0.5) * 0.45;
    for (let z = 0; z < bh; z++) {
      const col = z > bh - 3 ? LEAF_TOP : z > 2 ? LEAF_MID : LEAF_DEEP;
      v.put(bx + leanX * z, by, z, col, ALPHA_SOLID, 7);
    }
  }
  return v.toObjectDef(id, {
    pivotX: 9,
    pivotY: 9,
    sway: tall ? 3.5 : 2.4,
    castsShadow: false,
  });
}

/** Stone Courtyard Table & Stools (庭院石桌石凳) */
function makeStoneTable(): ObjectDef {
  const v = new VoxelCanvas(34, 34, 15, 1212);
  const cx = 17;
  const cy = 17;
  v.cylinder(cx, cy, 0, 8, 4, 4, STONE_DARK, ALPHA_SOLID, 5);
  v.cylinder(cx, cy, 9, 11, 9, 9, STONE_LIGHT, ALPHA_SOLID, 6);
  v.cylinder(cx - 2, cy - 1, 12, 14, 1.6, 1.6, 0x8a543c, ALPHA_SOLID, 3);
  v.put(cx + 3, cy + 1, 12, 0xe2dcd0, ALPHA_SOLID, 2);
  // Three stone stools around the table
  for (const [sx, sy] of [[cx - 12, cy], [cx + 12, cy], [cx, cy + 12]]) {
    v.cylinder(sx, sy, 0, 6, 3.2, 3.2, STONE_MID, ALPHA_SOLID, 5);
    v.cylinder(sx, sy, 7, 7, 3.4, 3.4, STONE_LIGHT, ALPHA_SOLID, 4);
  }
  return v.toObjectDef("stone_table", { pivotX: cx, pivotY: cy });
}

function makeWoodpile(): ObjectDef {
  const v = new VoxelCanvas(22, 16, 12, 1313);
  for (let row = 0; row < 4; row++) {
    const count = 4 - Math.floor(row / 2);
    for (let i = 0; i < count; i++) {
      const y = 3 + i * 2 + (row % 2);
      const z = 1 + row * 2;
      v.box(2, y, z, 19, y + 1, z + 1, i % 2 === 0 ? WOOD_MID : BARK_DARK, ALPHA_SOLID, 7);
    }
  }
  return v.toObjectDef("woodpile", { pivotX: 11, pivotY: 8 });
}

export function buildCourtyardArt(): ObjectDef[] {
  return [
    makeMainHall(),
    makeSideWing("west_wing", true, false, false),
    makeSideWing("west_wing_shadow", true, false, true),
    makeSideWing("east_wing", false, true, false),
    makeCorridor(),
    makeGatehouse(),
    makeWall("wall_h_long", 86, 10, true),
    makeWall("wall_h_med", 68, 10, true),
    makeWall("wall_v_long", 10, 114, false),
    makeWallCorner(),
    makeOldTree(),
    makeStoneWell("stone_well", false),
    makeStoneWell("stone_well_eyes", true),
    makeBronzeBasin(),
    makeStoneLantern(),
    makeWineJars(),
    makeTempleRelic(),
    makeBambooGrove(),
    makeBananaPlant(),
    makeGrassDrift("grass_tuft", false),
    makeGrassDrift("grass_tall", true),
    makeStoneTable(),
    makeWoodpile(),
  ];
}
