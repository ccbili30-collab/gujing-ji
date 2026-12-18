import assert from "node:assert/strict";
import test from "node:test";
import { buildCharacterArt } from "../src/art/characterArt";
import { buildCourtyardArt } from "../src/art/courtyardArt";
import { buildAtlas } from "../src/engine/atlas";
import {
  canUseAction,
  createCombatState,
  executeCombatTurn,
} from "../src/game/combat";
import {
  buildCourtyardSceneData,
  resolveMovement,
} from "../src/game/courtyardWorld";
import {
  CLUE_CATALOG,
  createInvestigationState,
  getBasinDialogue,
  getChenBoDialogue,
  getChengXiongDialogue,
  getEndingDialogue,
  getIntroDialogue,
  getPostCombatChoiceDialogue,
  getRelicDialogue,
  getRevealDialogue,
  getWellDialogue,
  getWineDialogue,
  getYingwuDialogue,
} from "../src/game/story";

test("all procedural sprite-stack art packs cleanly into the 4096x2048 atlas", () => {
  const defs = [...buildCourtyardArt(), ...buildCharacterArt()];
  const atlas = buildAtlas(defs, 4096, 2048);
  assert.ok(defs.length >= 20, "expected rich courtyard architecture and props");
  for (const def of defs) {
    const packed = atlas.objects.get(def.id);
    assert.ok(packed, `missing packed object ${def.id}`);
    const nonEmpty = packed.slices.filter((s) => !s.empty).length;
    assert.ok(nonEmpty >= 4, `object ${def.id} should have multiple visible slices`);
  }
});

test("courtyard movement respects walls and obstacles", () => {
  const data = buildCourtyardSceneData();
  const [nx, ny] = resolveMovement(0, -90, 0, -30, 9, data.colliders, data.worldBounds);
  assert.equal(ny, -90, "should not walk through main hall wall");
  assert.equal(nx, 0);

  const [mx, my] = resolveMovement(0, 60, 12, 0, 9, data.colliders, data.worldBounds);
  assert.equal(mx, 12, "open courtyard stone path should be walkable");
  assert.equal(my, 60);
});

test("dialogue and clues contain zero classical Chinese archaisms", () => {
  const inv = createInvestigationState();
  const allLines = [
    ...getIntroDialogue(),
    ...getBasinDialogue(inv),
    ...getChengXiongDialogue(inv),
    ...getWellDialogue(inv),
    ...getWineDialogue(inv),
    ...getRelicDialogue(inv),
    ...getChenBoDialogue({ ...inv, hasWine: true }),
    ...getYingwuDialogue(inv),
    ...getRevealDialogue(4),
    ...getPostCombatChoiceDialogue(true),
    ...getEndingDialogue("wine"),
    ...getEndingDialogue("spare"),
  ];

  const bannedClassical = ["曰：", "吾", "汝", "矣", "哉", "乎", "叩头", "不敢住", "持此则"];
  for (const line of allLines) {
    for (const token of bannedClassical) {
      assert.ok(
        !line.text.includes(token),
        `Found classical Chinese token "${token}" in: ${line.text}`,
      );
    }
  }
  for (const clue of Object.values(CLUE_CATALOG)) {
    for (const token of bannedClassical) {
      assert.ok(!clue.summary.includes(token));
    }
  }
});

test("turn-based exorcism combat supports mirror break, chime interrupt, wine, and victory", () => {
  const c = createCombatState({
    clueCount: 4,
    hasWine: true,
    chenBoJoined: true,
  });
  assert.equal(c.mirrorCharge, 3);
  assert.equal(c.clueBonusReady, true);

  // Turn 1: suspend mirror while boss casts fox_mist
  executeCombatTurn(c, "suspend_mirror");
  assert.equal(c.bossVeiled, true, "boss should veil after fox_mist");
  assert.equal(c.phantoms, 1, "boss should summon a phantom");
  assert.equal(c.bossIntent, "charge_gale");

  // Turn 2: mirror_beam breaks veil and vaporizes phantom
  executeCombatTurn(c, "mirror_beam");
  assert.equal(c.bossVeiled, false, "mirror beam must break veil");
  assert.equal(c.phantoms, 0, "mirror beam must clear phantom");

  // Turn 3: boss is about to unleash_gale -> chime interrupts and stuns!
  assert.equal(c.bossIntent, "unleash_gale");
  executeCombatTurn(c, "mirror_chime");
  assert.equal(c.bossStunned, false, "stun is consumed during boss turn");

  // Turn 4: splash wine intoxicates boss
  assert.equal(canUseAction(c, "splash_wine"), true);
  executeCombatTurn(c, "splash_wine");
  assert.ok(c.bossDrunkTurns >= 1);

  // Finish the fight with alternating slash & mirror beam
  let safety = 0;
  while (c.outcome === "ongoing" && safety < 12) {
    const act = canUseAction(c, "mirror_beam") ? "mirror_beam" : "sword_slash";
    executeCombatTurn(c, act);
    safety++;
  }
  assert.equal(c.outcome, "victory", "tactical play should reliably defeat the fox demon");
});
