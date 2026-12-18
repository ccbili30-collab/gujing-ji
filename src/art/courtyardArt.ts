import type { ObjectDef } from "../engine/types";
import { ALPHA_LAMP, ALPHA_SOLID, ALPHA_SPIRIT, VoxelCanvas } from "./voxelBuilder";

const STONE_DARK = 0x343f4d;
const STONE_MID = 0x505e70;
const STONE_LIGHT = 0x7c8b9c;
const WALL_PLASTER = 0xb4b5aa;
const WALL_SHADE = 0x7a8284;
const BRICK_DARK = 0x45505c;
const WOOD_DARK = 0x35221a;
const WOOD_MID = 0x664331;
const PILLAR_RED = 0x942f28;
const PILLAR_RED_HI = 0xb03c32;
const GOLD_TRIM = 0xe3b458;
const TILE_DARK = 0x223044;
const TILE_LIGHT = 0x415670;
const RIDGE_GRAY = 0x92a4b8;
const WINDOW_GLOW = 0xffca72;
const WINDOW_SOFT = 0xe8ab54;
const LANTERN_CORE = 0xffb347;
const BARK_DARK = 0x30231d;
const BARK_MID = 0x4a372c;
const LEAF_DEEP = 0x16362f;
const LEAF_MID = 0x255246;
const LEAF_TOP = 0x3a705b;
const LEAF_BRIGHT = 0x4f8a6e;

/** Ornate Main Hall of Cheng Manor (正堂 · 五开间高台基歇山飞檐 + 斗拱彩画 + 雕花隔扇门窗) */
function makeMainHall(): ObjectDef {
  const v = new VoxelCanvas(138, 72, 64, 101);
  // Two-tier carved bluestone terrace + grand front steps + stone balustrades
  v.box(3, 5, 0, 134, 62, 4, STONE_MID, ALPHA_SOLID, 6);
  v.box(4, 6, 5, 133, 61, 6, STONE_LIGHT, ALPHA_SOLID, 4);
  // Front wooden veranda deck
  v.box(8, 50, 6, 129, 60, 6, WOOD_MID, ALPHA_SOLID, 4);
  // Wide three-tier central staircase (踏跺)
  v.box(50, 61, 0, 87, 69, 2, STONE_LIGHT, ALPHA_SOLID, 4);
  v.box(52, 61, 3, 85, 66, 4, STONE_LIGHT, ALPHA_SOLID, 4);
  v.box(54, 61, 5, 83, 63, 6, STONE_LIGHT, ALPHA_SOLID, 3);
  // Carved step cheek rails (垂带石)
  v.box(48, 60, 0, 50, 69, 6, STONE_LIGHT, ALPHA_SOLID, 3);
  v.box(87, 60, 0, 89, 69, 6, STONE_LIGHT, ALPHA_SOLID, 3);

  // Back & side whitewashed lime walls with lower granite dado (墙裙)
  v.hollowBox(10, 9, 7, 127, 50, 32, WALL_PLASTER, 2, ALPHA_SOLID, 5);
  v.hollowBox(10, 9, 7, 127, 50, 12, STONE_DARK, 2, ALPHA_SOLID, 4);

  // Grand recessed front doorway with warm indoor hall glow
  for (let z = 7; z <= 27; z++) {
    for (let x = 56; x <= 81; x++) {
      for (let y = 47; y <= 53; y++) v.clear(x, y, z);
    }
  }
  v.box(57, 43, 8, 80, 46, 26, WINDOW_GLOW, ALPHA_LAMP, 8);
  // Half-open carved vermilion-and-wood lattice doors
  v.box(55, 48, 7, 57, 54, 26, PILLAR_RED, ALPHA_SOLID, 4);
  v.box(80, 48, 7, 82, 54, 26, PILLAR_RED, ALPHA_SOLID, 4);

  // Front wide lattice paper windows glowing warm amber
  for (const [wx0, wx1] of [[19, 48], [89, 118]]) {
    v.box(wx0, 48, 13, wx1, 51, 26, WINDOW_GLOW, ALPHA_LAMP, 7);
    for (let x = wx0; x <= wx1; x += 4) {
      v.box(x, 49, 13, x, 51, 26, WOOD_DARK, ALPHA_SOLID, 2);
    }
    for (let z = 13; z <= 26; z += 4) {
      v.box(wx0, 49, z, wx1, 51, z, WOOD_DARK, ALPHA_SOLID, 2);
    }
  }

  // Carved wooden veranda railings (美人靠) on left & right wings
  for (const [rx0, rx1] of [[10, 47], [90, 127]]) {
    v.box(rx0, 58, 7, rx1, 59, 12, WOOD_MID, ALPHA_SOLID, 4);
    v.box(rx0, 58, 13, rx1, 59, 13, PILLAR_RED, ALPHA_SOLID, 3);
    for (let x = rx0 + 3; x < rx1; x += 5) {
      v.clear(x, 58, 9);
      v.clear(x, 59, 9);
      v.clear(x, 58, 10);
      v.clear(x, 59, 10);
    }
  }

  // Six thick vermilion veranda columns with carved white stone bases (柱础) + dougong brackets
  for (const px of [10, 32, 53, 84, 105, 127]) {
    v.box(px - 2, 55, 6, px + 2, 59, 8, STONE_LIGHT, ALPHA_SOLID, 3);
    v.box(px - 1, 56, 8, px + 1, 58, 33, PILLAR_RED_HI, ALPHA_SOLID, 4);
    v.box(px - 1, 9, 7, px + 1, 11, 33, PILLAR_RED, ALPHA_SOLID, 4);
    // Dougong bracket cluster (斗拱)
    v.box(px - 2, 55, 31, px + 2, 59, 33, GOLD_TRIM, ALPHA_SOLID, 3);
  }
  // Ornate architrave eave beam with gilded paint band + grand manor plaque ("程宅")
  v.box(8, 55, 30, 129, 59, 33, WOOD_DARK, ALPHA_SOLID, 4);
  v.box(10, 59, 31, 127, 59, 31, GOLD_TRIM, ALPHA_SOLID, 3);
  v.box(55, 57, 26, 82, 60, 32, WOOD_DARK, ALPHA_SOLID, 3);
  v.box(57, 59, 27, 80, 60, 31, GOLD_TRIM, ALPHA_SOLID, 4);

  // Four hanging red-amber palace lanterns along front eaves
  for (const lx of [22, 46, 91, 115]) {
    v.box(lx, 59, 27, lx, 59, 30, WOOD_DARK, ALPHA_SOLID, 1);
    v.box(lx - 1, 58, 22, lx + 1, 60, 26, LANTERN_CORE, ALPHA_LAMP, 5);
    v.box(lx - 1, 58, 21, lx + 1, 60, 21, PILLAR_RED_HI, ALPHA_SOLID, 2);
    v.box(lx - 1, 58, 27, lx + 1, 60, 27, PILLAR_RED_HI, ALPHA_SOLID, 2);
  }

  // Sweeping Tang-Sui upturned tiled roof + ridge beasts (鸱吻)
  v.pitchedRoof(1, 2, 136, 65, 34, 26, TILE_DARK, TILE_LIGHT, RIDGE_GRAY, true);
  // Dramatic upturned flying eave tips (飞檐翘角)
  for (const [cx, cy] of [[2, 3], [135, 3], [2, 64], [135, 64]]) {
    v.box(cx - 1, cy - 1, 35, cx + 1, cy + 1, 38, RIDGE_GRAY, ALPHA_SOLID, 3);
  }

  return v.toObjectDef("main_hall", {
    pivotX: 69,
    pivotY: 40,
    lightScale: 2,
  });
}

/**
 * Grand Sui-Tang Three-Bay Wing Hall (东西厢房 · 78x128x60)
 * Tall white-plaster + vermilion colonnade + two-tier bluestone plinth & steps + wooden railings
 * + tall glowing lattice windows + carved South Gable moon window + hanging silk lanterns + upturned flying eaves!
 */
function makeSideWing(
  id: string,
  faceRight: boolean,
  warmWindow: boolean,
  showFoxShadow = false,
): ObjectDef {
  const v = new VoxelCanvas(78, 128, 60, faceRight ? 202 : 203);

  // 1. Two-tier carved bluestone plinth (高台基) + wooden veranda deck
  v.box(4, 5, 0, 73, 122, 4, STONE_MID, ALPHA_SOLID, 6);
  v.box(5, 6, 5, 72, 121, 6, STONE_LIGHT, ALPHA_SOLID, 4);

  const wallMinX = faceRight ? 9 : 19;
  const wallMaxX = faceRight ? 58 : 68;
  const frontWallX = faceRight ? wallMaxX : wallMinX;
  const verandaMinX = faceRight ? 59 : 6;
  const verandaMaxX = faceRight ? 71 : 18;
  const pillarX = faceRight ? 69 : 8;
  const stepMinX = faceRight ? 72 : 1;
  const stepMaxX = faceRight ? 77 : 6;

  // Wooden veranda floor planks along full courtyard frontage
  v.box(verandaMinX, 8, 6, verandaMaxX, 119, 6, WOOD_MID, ALPHA_SOLID, 4);

  // Grand central three-tier bluestone front stairs (踏跺) + stone cheek walls (垂带石)
  v.box(stepMinX, 50, 0, stepMaxX, 78, 2, STONE_LIGHT, ALPHA_SOLID, 4);
  if (faceRight) {
    v.box(71, 52, 3, 75, 76, 4, STONE_LIGHT, ALPHA_SOLID, 4);
    v.box(70, 54, 5, 73, 74, 6, STONE_LIGHT, ALPHA_SOLID, 3);
  } else {
    v.box(2, 52, 3, 6, 76, 4, STONE_LIGHT, ALPHA_SOLID, 4);
    v.box(4, 54, 5, 7, 74, 6, STONE_LIGHT, ALPHA_SOLID, 3);
  }
  v.box(stepMinX, 48, 0, stepMaxX, 50, 6, STONE_LIGHT, ALPHA_SOLID, 3);
  v.box(stepMinX, 78, 0, stepMaxX, 80, 6, STONE_LIGHT, ALPHA_SOLID, 3);

  // 2. Tall dignified hall walls (z=7..33): dark granite dado + bright warm lime plaster
  v.hollowBox(wallMinX, 10, 7, wallMaxX, 117, 33, WALL_PLASTER, 2, ALPHA_SOLID, 5);
  v.hollowBox(wallMinX, 10, 7, wallMaxX, 117, 12, STONE_DARK, 2, ALPHA_SOLID, 4);

  // Vertical vermilion corner pilasters on exterior walls so the building reads sharply from every angle
  for (const px of [wallMinX, wallMaxX]) {
    for (const py of [10, 117]) {
      v.box(px - 1, py - 1, 7, px + 1, py + 1, 33, PILLAR_RED, ALPHA_SOLID, 4);
    }
  }

  // 3. Wide carved central doorway facing courtyard (y=54..74, z=7..28)
  for (let z = 7; z <= 27; z++) {
    for (let y = 54; y <= 74; y++) {
      v.clear(frontWallX - 1, y, z);
      v.clear(frontWallX, y, z);
      v.clear(frontWallX + 1, y, z);
    }
  }
  const doorGlowCol = warmWindow ? WINDOW_GLOW : 0x56d8b4;
  const doorGlowAlpha = warmWindow ? ALPHA_LAMP : ALPHA_SPIRIT;
  const innerX = faceRight ? frontWallX - 3 : frontWallX + 2;
  v.box(innerX, 55, 8, innerX + 1, 73, 26, doorGlowCol, doorGlowAlpha, 7);
  // Half-open vermilion carved door panels
  const panelX = faceRight ? frontWallX + 1 : frontWallX - 2;
  v.box(panelX, 53, 7, panelX + 1, 56, 26, PILLAR_RED_HI, ALPHA_SOLID, 4);
  v.box(panelX, 72, 7, panelX + 1, 75, 26, PILLAR_RED_HI, ALPHA_SOLID, 4);

  // 4. Two tall, generous multi-pane lattice windows facing courtyard (y=18..46 and y=82..110, z=13..28)
  const winCol = warmWindow ? WINDOW_GLOW : 0x5ce0bd;
  const winAlpha = warmWindow ? ALPHA_LAMP : ALPHA_SPIRIT;
  for (const [wy0, wy1] of [[18, 46], [82, 110]]) {
    v.box(frontWallX - 1, wy0, 13, frontWallX + 1, wy1, 28, winCol, winAlpha, 6);
    // Haunted giant fox head, pointed ears & curling tail silhouette pressed behind the West Wing window!
    if (showFoxShadow && wy0 === 18) {
      v.box(frontWallX, 24, 15, frontWallX + 1, 30, 22, 0x0a1a1b, ALPHA_SOLID, 2);
      v.box(frontWallX, 24, 23, frontWallX + 1, 26, 27, 0x0a1a1b, ALPHA_SOLID, 1);
      v.box(frontWallX, 28, 23, frontWallX + 1, 30, 27, 0x0a1a1b, ALPHA_SOLID, 1);
      v.box(frontWallX, 31, 14, frontWallX + 1, 41, 21, 0x0a1a1b, ALPHA_SOLID, 2);
      v.box(frontWallX, 36, 21, frontWallX + 1, 43, 26, 0x0a1a1b, ALPHA_SOLID, 2);
    }
    // Fine dark wood mullions
    for (let y = wy0; y <= wy1; y += 5) {
      v.box(frontWallX, y, 13, frontWallX, y, 28, WOOD_DARK, ALPHA_SOLID, 2);
    }
    for (let z = 13; z <= 28; z += 5) {
      v.box(frontWallX, wy0, z, frontWallX, wy1, z, WOOD_DARK, ALPHA_SOLID, 2);
    }
  }

  // 5. Ornate SOUTH GABLE FACADE (y=117 — faces the default camera directly so the wing looks rich & noble!)
  const gableMidX = Math.floor((wallMinX + wallMaxX) / 2);
  // Decorative carved octagonal/moon lattice window (花窗) glowing warmly or eerily
  v.box(gableMidX - 10, 116, 15, gableMidX + 10, 118, 27, warmWindow ? WINDOW_SOFT : 0x4cc4a6, winAlpha, 6);
  // Octagonal timber frame & cross-bars around the South Gable window
  v.box(gableMidX - 11, 116, 14, gableMidX + 11, 118, 15, WOOD_DARK, ALPHA_SOLID, 2);
  v.box(gableMidX - 11, 116, 27, gableMidX + 11, 118, 28, WOOD_DARK, ALPHA_SOLID, 2);
  v.box(gableMidX - 11, 116, 15, gableMidX - 10, 118, 27, WOOD_DARK, ALPHA_SOLID, 2);
  v.box(gableMidX + 10, 116, 15, gableMidX + 11, 118, 27, WOOD_DARK, ALPHA_SOLID, 2);
  for (let x = gableMidX - 6; x <= gableMidX + 6; x += 6) {
    v.box(x, 117, 15, x, 118, 27, WOOD_DARK, ALPHA_SOLID, 2);
  }
  v.box(gableMidX - 10, 117, 21, gableMidX + 10, 118, 21, WOOD_DARK, ALPHA_SOLID, 2);
  // South gable beam & gilded trim band
  v.box(wallMinX, 116, 30, wallMaxX, 118, 33, WOOD_DARK, ALPHA_SOLID, 3);
  v.box(wallMinX + 2, 118, 31, wallMaxX - 2, 118, 31, GOLD_TRIM, ALPHA_SOLID, 3);
  // Carved bluestone plinth trim along south end
  v.box(wallMinX, 118, 5, wallMaxX, 120, 7, STONE_LIGHT, ALPHA_SOLID, 3);

  // 6. Carved wooden veranda railings (美人靠) on north & south veranda bays
  for (const [ry0, ry1] of [[12, 47], [81, 116]]) {
    v.box(pillarX, ry0, 7, pillarX + (faceRight ? 1 : -1), ry1, 12, WOOD_MID, ALPHA_SOLID, 4);
    v.box(pillarX, ry0, 13, pillarX + (faceRight ? 1 : -1), ry1, 13, PILLAR_RED_HI, ALPHA_SOLID, 3);
    for (let y = ry0 + 3; y < ry1; y += 5) {
      v.clear(pillarX, y, 9);
      v.clear(pillarX, y, 10);
    }
  }

  // 7. Four stately vermilion veranda columns with stone bases (柱础) + dougong brackets + eave beam + gilded plaque
  for (const py of [11, 47, 81, 117]) {
    v.box(pillarX - 2, py - 2, 6, pillarX + 2, py + 2, 8, STONE_LIGHT, ALPHA_SOLID, 3);
    v.box(pillarX - 1, py - 1, 8, pillarX + 1, py + 1, 34, PILLAR_RED_HI, ALPHA_SOLID, 4);
    v.box(pillarX - 2, py - 2, 31, pillarX + 2, py + 2, 34, GOLD_TRIM, ALPHA_SOLID, 3);
  }
  v.box(pillarX - 1, 8, 31, pillarX + 1, 120, 34, WOOD_DARK, ALPHA_SOLID, 4);
  // Gilded wing hall plaque above doorway
  const plaqueX = faceRight ? pillarX + 1 : pillarX - 2;
  v.box(plaqueX, 57, 27, plaqueX + 1, 71, 32, WOOD_DARK, ALPHA_SOLID, 2);
  v.box(plaqueX + (faceRight ? 1 : 0), 59, 28, plaqueX + (faceRight ? 1 : 0), 69, 31, GOLD_TRIM, ALPHA_SOLID, 3);

  // 8. Hanging glowing silk palace lanterns flanking the veranda entrance AND at the south corner!
  const lanternX = faceRight ? pillarX + 1 : pillarX - 1;
  for (const ly of [49, 79, 119]) {
    v.box(lanternX, ly, 28, lanternX, ly, 31, WOOD_DARK, ALPHA_SOLID, 1);
    v.box(lanternX - 1, ly - 1, 22, lanternX + 1, ly + 1, 27, LANTERN_CORE, ALPHA_LAMP, 5);
    v.box(lanternX - 1, ly - 1, 21, lanternX + 1, ly + 1, 21, PILLAR_RED_HI, ALPHA_SOLID, 2);
    v.box(lanternX - 1, ly - 1, 28, lanternX + 1, ly + 1, 28, PILLAR_RED_HI, ALPHA_SOLID, 2);
  }

  // 9. Sweeping Sui-Tang hip-and-gable roof (歇山青瓦飞檐顶, z=35..58) + upturned corners + ridge beasts
  v.pitchedRoof(2, 2, 75, 125, 35, 22, TILE_DARK, TILE_LIGHT, RIDGE_GRAY, false);
  for (const [cx, cy] of [[3, 3], [74, 3], [3, 124], [74, 124]]) {
    v.box(cx - 1, cy - 1, 36, cx + 1, cy + 1, 39, RIDGE_GRAY, ALPHA_SOLID, 3);
  }
  // Ornate carved gable peak bargeboards & finial (悬鱼惹草) on South Gable peak
  const ridgeX = 39;
  v.box(ridgeX - 2, 122, 54, ridgeX + 2, 124, 58, RIDGE_GRAY, ALPHA_SOLID, 3);
  v.box(ridgeX - 1, 123, 47, ridgeX + 1, 124, 53, GOLD_TRIM, ALPHA_SOLID, 3);

  return v.toObjectDef(id, {
    pivotX: 39,
    pivotY: 64,
    lightScale: 2,
  });
}

/** Covered Courtyard Corridor (抄手游廊 - taller, red pillars + railings) */
function makeCorridor(): ObjectDef {
  const v = new VoxelCanvas(52, 28, 38, 250);
  v.box(0, 4, 0, 51, 23, 4, STONE_MID, ALPHA_SOLID, 5);
  v.box(0, 5, 5, 51, 22, 5, STONE_LIGHT, ALPHA_SOLID, 3);
  for (const px of [4, 25, 47]) {
    v.box(px - 1, 5, 6, px + 1, 7, 25, PILLAR_RED_HI, ALPHA_SOLID, 4);
    v.box(px - 1, 20, 6, px + 1, 22, 25, PILLAR_RED_HI, ALPHA_SOLID, 4);
  }
  v.box(0, 5, 8, 51, 6, 11, WOOD_MID, ALPHA_SOLID, 4);
  v.box(0, 21, 8, 51, 22, 11, WOOD_MID, ALPHA_SOLID, 4);
  v.box(0, 5, 24, 51, 22, 26, WOOD_DARK, ALPHA_SOLID, 4);
  v.pitchedRoof(0, 1, 51, 26, 26, 11, TILE_DARK, TILE_LIGHT, RIDGE_GRAY, true);
  return v.toObjectDef("corridor_h", { pivotX: 26, pivotY: 14 });
}

/** South Gatehouse with stone gate drums (长乐坡程宅朱漆大门 + 抱鼓石 + 飞檐门楼) */
function makeGatehouse(): ObjectDef {
  const v = new VoxelCanvas(96, 40, 50, 303);
  v.box(4, 7, 0, 31, 32, 26, WALL_PLASTER, ALPHA_SOLID, 5);
  v.box(64, 7, 0, 91, 32, 26, WALL_PLASTER, ALPHA_SOLID, 5);
  v.box(4, 7, 0, 31, 32, 8, STONE_DARK, ALPHA_SOLID, 4);
  v.box(64, 7, 0, 91, 32, 8, STONE_DARK, ALPHA_SOLID, 4);

  // Carved stone gate drums (抱鼓石) flanking outside entrance
  v.ellipsoid(29, 35, 5, 3.8, 3.4, 4.8, STONE_LIGHT, ALPHA_SOLID, 5);
  v.ellipsoid(66, 35, 5, 3.8, 3.4, 4.8, STONE_LIGHT, ALPHA_SOLID, 5);

  // Open vermilion double doors folded inward with brass studs
  v.box(31, 8, 2, 34, 26, 24, PILLAR_RED_HI, ALPHA_SOLID, 4);
  v.box(61, 8, 2, 64, 26, 24, PILLAR_RED_HI, ALPHA_SOLID, 4);
  v.box(32, 18, 0, 63, 22, 2, STONE_LIGHT, ALPHA_SOLID, 4);

  // Overhead lintel + gilded plaque + glowing gate lanterns
  v.box(26, 10, 24, 69, 29, 28, WOOD_DARK, ALPHA_SOLID, 4);
  v.box(41, 28, 24, 54, 30, 27, GOLD_TRIM, ALPHA_SOLID, 3);
  for (const lx of [28, 67]) {
    v.box(lx - 1, 29, 17, lx + 1, 31, 22, LANTERN_CORE, ALPHA_LAMP, 4);
    v.box(lx - 1, 29, 23, lx + 1, 31, 23, PILLAR_RED_HI, ALPHA_SOLID, 2);
  }

  v.pitchedRoof(0, 2, 95, 36, 28, 19, TILE_DARK, TILE_LIGHT, RIDGE_GRAY, true);
  for (const [cx, cy] of [[1, 3], [94, 3], [1, 35], [94, 35]]) {
    v.box(cx - 1, cy - 1, 29, cx + 1, cy + 1, 32, RIDGE_GRAY, ALPHA_SOLID, 3);
  }
  return v.toObjectDef("gatehouse", {
    pivotX: 48,
    pivotY: 20,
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
