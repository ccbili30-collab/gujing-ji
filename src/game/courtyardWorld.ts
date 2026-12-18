import type { PointLight, WorldObject } from "../engine/types";

export interface ColliderBox {
  id: string;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

export interface Hotspot {
  id: "chengxiong" | "chenbo" | "well" | "wine" | "relic" | "basin" | "yingwu";
  label: string;
  x: number;
  y: number;
  radius: number;
  mirrorReactive: boolean;
}

/** Seamless enclosed Chang-le Slope Cheng Manor with corridors, lush foliage drifts & story props */
export function buildCourtyardSceneData(): {
  staticObjects: WorldObject[];
  colliders: ColliderBox[];
  baseLights: PointLight[];
  hotspots: Hotspot[];
  worldBounds: { minX: number; maxX: number; minY: number; maxY: number };
} {
  const staticObjects: WorldObject[] = [
    // Main Hall + East Wing + South Gatehouse (West Wing & Stone Well are rendered dynamically for haunted states!)
    { id: "main_hall", defId: "main_hall", x: 0, y: -124, alt: 0, rot: 0 },
    { id: "east_wing", defId: "east_wing", x: 174, y: 2, alt: 0, rot: 0 },
    { id: "gatehouse", defId: "gatehouse", x: 0, y: 158, alt: 0, rot: 0 },

    // Covered wooden corridors connecting Main Hall cleanly to East & West Wings
    { id: "corridor_l", defId: "corridor_h", x: -84, y: -116, alt: 0, rot: 0 },
    { id: "corridor_r", defId: "corridor_h", x: 84, y: -116, alt: 0, rot: 0 },

    // Seamless Perimeter Walls + 4 Solid Corner Pillars (ZERO gaps!)
    { id: "corner_nw", defId: "wall_corner", x: -206, y: -162, alt: 0, rot: 0 },
    { id: "corner_ne", defId: "wall_corner", x: 206, y: -162, alt: 0, rot: 0 },
    { id: "corner_sw", defId: "wall_corner", x: -206, y: 158, alt: 0, rot: 0 },
    { id: "corner_se", defId: "wall_corner", x: 206, y: 158, alt: 0, rot: 0 },

    { id: "wall_n_l1", defId: "wall_h_long", x: -160, y: -162, alt: 0, rot: 0 },
    { id: "wall_n_l2", defId: "wall_h_med", x: -94, y: -162, alt: 0, rot: 0 },
    { id: "wall_n_r1", defId: "wall_h_long", x: 160, y: -162, alt: 0, rot: 0 },
    { id: "wall_n_r2", defId: "wall_h_med", x: 94, y: -162, alt: 0, rot: 0 },

    { id: "wall_s_l1", defId: "wall_h_long", x: -84, y: 158, alt: 0, rot: 0 },
    { id: "wall_s_l2", defId: "wall_h_long", x: -164, y: 158, alt: 0, rot: 0 },
    { id: "wall_s_r1", defId: "wall_h_long", x: 84, y: 158, alt: 0, rot: 0 },
    { id: "wall_s_r2", defId: "wall_h_long", x: 164, y: 158, alt: 0, rot: 0 },

    { id: "wall_w_top", defId: "wall_v_long", x: -206, y: -104, alt: 0, rot: 0 },
    { id: "wall_w_bot", defId: "wall_v_long", x: -206, y: 100, alt: 0, rot: 0 },
    { id: "wall_e_top", defId: "wall_v_long", x: 206, y: -104, alt: 0, rot: 0 },
    { id: "wall_e_bot", defId: "wall_v_long", x: 206, y: 100, alt: 0, rot: 0 },

    // Ancient Multi-Bough Scholar Tree
    { id: "old_tree", defId: "old_tree", x: -104, y: -68, alt: 0, rot: 0.2 },

    // Story Props
    { id: "bronze_basin", defId: "bronze_basin", x: -34, y: -76, alt: 0, rot: 0 },
    {
      id: "wine_jars",
      defId: "wine_jars",
      x: 112,
      y: -52,
      alt: 0,
      rot: -0.15,
      mirrorReactive: true,
    },
    {
      id: "temple_relic",
      defId: "temple_relic",
      x: -140,
      y: -116,
      alt: 0,
      rot: 0.4,
      mirrorReactive: true,
    },
    { id: "stone_table", defId: "stone_table", x: 72, y: 26, alt: 0, rot: 0 },
    { id: "woodpile", defId: "woodpile", x: 132, y: 114, alt: 0, rot: 0.1 },

    // Courtyard Stone Lanterns
    { id: "lantern_fl", defId: "stone_lantern", x: -42, y: 122, alt: 0, rot: 0 },
    { id: "lantern_fr", defId: "stone_lantern", x: 42, y: 122, alt: 0, rot: 0 },
    { id: "lantern_ml", defId: "stone_lantern", x: -58, y: -58, alt: 0, rot: 0 },
    { id: "lantern_mr", defId: "stone_lantern", x: 58, y: -58, alt: 0, rot: 0 },

    // Graceful Arching Bamboo Groves & Rain-Beaten Banana/Plantain Plants (雨打芭蕉)
    { id: "bamboo_1", defId: "bamboo", x: -168, y: -126, alt: 0, rot: 0.3 },
    { id: "bamboo_2", defId: "bamboo", x: -182, y: -92, alt: 0, rot: 1.2 },
    { id: "bamboo_3", defId: "bamboo", x: 162, y: -122, alt: 0, rot: 2.2 },
    { id: "bamboo_4", defId: "bamboo", x: 174, y: 118, alt: 0, rot: 0.8 },
    { id: "bamboo_5", defId: "bamboo", x: -174, y: 118, alt: 0, rot: 1.7 },
    { id: "bamboo_out1", defId: "bamboo", x: -112, y: 196, alt: 0, rot: 0.5 },
    { id: "bamboo_out2", defId: "bamboo", x: 118, y: 194, alt: 0, rot: 1.4 },

    { id: "banana_1", defId: "banana_plant", x: -158, y: 78, alt: 0, rot: 0.4 },
    { id: "banana_2", defId: "banana_plant", x: 146, y: -88, alt: 0, rot: 1.9 },
    { id: "banana_3", defId: "banana_plant", x: 158, y: 82, alt: 0, rot: 2.8 },
    { id: "banana_4", defId: "banana_plant", x: -166, y: -62, alt: 0, rot: 0.9 },
  ];

  // Dense Susuki-style organic drifts of swaying wet grass around walls, well, tree & hillside
  const driftCenters: [number, number, number, number][] = [
    // [cx, cy, count, radius]
    [-124, -84, 12, 34],
    [-154, -108, 10, 26],
    [-124, 92, 14, 38],
    [-64, 98, 10, 28],
    [104, 106, 14, 36],
    [118, -86, 10, 28],
    [152, 128, 10, 24],
    [-156, 132, 10, 26],
    [-88, 184, 14, 42],
    [88, 184, 14, 42],
  ];
  let seed = 918273;
  const rnd = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  let gIdx = 0;
  for (const [cx, cy, cnt, rad] of driftCenters) {
    for (let i = 0; i < cnt; i++) {
      const ang = rnd() * Math.PI * 2;
      const dist = Math.sqrt(rnd()) * rad;
      const gx = Math.round(cx + Math.cos(ang) * dist);
      const gy = Math.round(cy + Math.sin(ang) * dist);
      // Keep central stone walkways clean
      if (Math.abs(gx) < 34 && gy > -74 && gy < 175) continue;
      if (Math.abs(gy - 4) < 25 && Math.abs(gx) < 142) continue;
      staticObjects.push({
        id: `grass_${gIdx++}`,
        defId: rnd() > 0.58 ? "grass_tall" : "grass_tuft",
        x: gx,
        y: gy,
        alt: 0,
        rot: rnd() * Math.PI * 2,
      });
    }
  }

  const colliders: ColliderBox[] = [
    { id: "main_hall", minX: -66, maxX: 66, minY: -160, maxY: -94 },
    { id: "west_wing", minX: -206, maxX: -144, minY: -50, maxY: 54 },
    { id: "east_wing", minX: 144, maxX: 206, minY: -50, maxY: 54 },
    { id: "gate_l", minX: -45, maxX: -18, minY: 144, maxY: 176 },
    { id: "gate_r", minX: 18, maxX: 45, minY: 144, maxY: 176 },
    { id: "wall_n", minX: -215, maxX: 215, minY: -170, maxY: -152 },
    { id: "wall_s_l", minX: -215, maxX: -42, minY: 150, maxY: 168 },
    { id: "wall_s_r", minX: 42, maxX: 215, minY: 150, maxY: 168 },
    { id: "wall_w", minX: -216, maxX: -196, minY: -168, maxY: 168 },
    { id: "wall_e", minX: 196, maxX: 216, minY: -168, maxY: 168 },
    { id: "old_tree", minX: -115, maxX: -93, minY: -78, maxY: -58 },
    { id: "stone_well", minX: -102, maxX: -74, minY: 44, maxY: 72 },
    { id: "stone_table", minX: 56, maxX: 88, minY: 10, maxY: 42 },
    { id: "wine_jars", minX: 98, maxX: 126, minY: -63, maxY: -41 },
    { id: "bronze_basin", minX: -42, maxX: -26, minY: -84, maxY: -68 },
    { id: "woodpile", minX: 120, maxX: 144, minY: 105, maxY: 123 },
  ];

  const baseLights: PointLight[] = [
    { x: 0, y: -90, radius: 128, strength: 1.12, r: 1.18, g: 0.85, b: 0.46 },
    { x: -42, y: 122, radius: 88, strength: 0.96, r: 1.15, g: 0.8, b: 0.42 },
    { x: 42, y: 122, radius: 88, strength: 0.96, r: 1.15, g: 0.8, b: 0.42 },
    { x: -58, y: -58, radius: 92, strength: 0.92, r: 1.14, g: 0.8, b: 0.44 },
    { x: 58, y: -58, radius: 92, strength: 0.92, r: 1.14, g: 0.8, b: 0.44 },
    { x: 140, y: 4, radius: 96, strength: 0.88, r: 1.12, g: 0.78, b: 0.44 },
    { x: 0, y: 158, radius: 84, strength: 0.82, r: 1.12, g: 0.75, b: 0.4 },
    // Subtle eerie jade-cyan light seeping out of Yingwu's West Wing windows (without washing out her maid robes!)
    { x: -162, y: 2, radius: 64, strength: 0.36, r: 0.42, g: 0.92, b: 0.82 },
    // Soft warm porch spill so Yingwu's coral Tang robes read clearly at night
    { x: -114, y: 12, radius: 52, strength: 0.34, r: 1.06, g: 0.86, b: 0.68 },
    // Chen Bo's handheld lantern
    { x: 118, y: 42, radius: 72, strength: 0.85, r: 1.16, g: 0.84, b: 0.45 },
  ];

  const hotspots: Hotspot[] = [
    { id: "chengxiong", label: "找房东程雄聊聊", x: 24, y: -72, radius: 32, mirrorReactive: false },
    { id: "basin", label: "看看正堂门前的铜盆架", x: -34, y: -76, radius: 26, mirrorReactive: false },
    { id: "chenbo", label: "找提灯的陈伯唠嗑", x: 118, y: 42, radius: 32, mirrorReactive: false },
    { id: "well", label: "查看青石水井", x: -88, y: 58, radius: 32, mirrorReactive: true },
    { id: "wine", label: "检查东檐下的酒坛", x: 112, y: -52, radius: 30, mirrorReactive: true },
    { id: "relic", label: "翻看墙角香炉和红绸", x: -140, y: -116, radius: 30, mirrorReactive: true },
    { id: "yingwu", label: "和西厢丫鬟鹦鹉说话", x: -124, y: 6, radius: 34, mirrorReactive: true },
  ];

  return {
    staticObjects,
    colliders,
    baseLights,
    hotspots,
    worldBounds: { minX: -190, maxX: 190, minY: -146, maxY: 185 },
  };
}

export function resolveMovement(
  x: number,
  y: number,
  dx: number,
  dy: number,
  radius: number,
  colliders: ColliderBox[],
  bounds: { minX: number; maxX: number; minY: number; maxY: number },
): [number, number] {
  const blocked = (px: number, py: number): boolean => {
    if (
      px < bounds.minX + radius ||
      px > bounds.maxX - radius ||
      py < bounds.minY + radius ||
      py > bounds.maxY - radius
    ) {
      return true;
    }
    for (const b of colliders) {
      if (
        px + radius > b.minX &&
        px - radius < b.maxX &&
        py + radius > b.minY &&
        py - radius < b.maxY
      ) {
        return true;
      }
    }
    return false;
  };

  let nx = x;
  let ny = y;
  if (!blocked(x + dx, y)) nx = x + dx;
  if (!blocked(nx, y + dy)) ny = y + dy;
  return [nx, ny];
}
