export type CombatActionId =
  | "mirror_beam"
  | "suspend_mirror"
  | "mirror_chime"
  | "sword_slash"
  | "splash_wine";

export type BossIntent =
  | "claw_swipe"
  | "fox_mist"
  | "charge_gale"
  | "unleash_gale";

export interface CombatEvent {
  type:
    | "mirror_beam"
    | "suspend_mirror"
    | "chime"
    | "slash"
    | "wine"
    | "boss_hit"
    | "boss_mist"
    | "boss_stun"
    | "ally_heal"
    | "victory"
    | "defeat";
  text: string;
}

export interface CombatState {
  active: boolean;
  turn: number;
  playerHp: number;
  playerMaxHp: number;
  mirrorCharge: number;
  maxMirrorCharge: number;
  /** Remaining turns the Ancient Mirror hovers overhead suppressing spirits */
  suspendedTurns: number;
  suspendCooldown: number;
  /** Number of Chang-le strong wine flasks usable in battle */
  wineUses: number;
  chenBoAlly: boolean;
  clueBonusReady: boolean;

  bossHp: number;
  bossMaxHp: number;
  /** When true, boss hides in incense-ash mist (takes 30% physical damage until mirror_beam breaks it!) */
  bossVeiled: boolean;
  /** Number of summoned ash-fox phantoms currently circling the courtyard (0..2) */
  phantoms: number;
  /** Boss intoxicated by strong wine (remaining turns) */
  bossDrunkTurns: number;
  /** Boss stunned by mirror chime interrupting charge */
  bossStunned: boolean;
  bossIntent: BossIntent;

  outcome: "ongoing" | "victory" | "defeat";
  log: string[];
}

export function createCombatState(opts: {
  clueCount: number;
  hasWine: boolean;
  chenBoJoined: boolean;
}): CombatState {
  const clueBonusReady = opts.clueCount >= 3;
  return {
    active: true,
    turn: 1,
    playerHp: 100,
    playerMaxHp: 100,
    mirrorCharge: clueBonusReady ? 3 : 2,
    maxMirrorCharge: 4,
    suspendedTurns: 0,
    suspendCooldown: 0,
    wineUses: opts.hasWine ? 2 : 0,
    chenBoAlly: opts.chenBoJoined,
    clueBonusReady,

    bossHp: 145,
    bossMaxHp: 145,
    bossVeiled: false,
    phantoms: 0,
    bossDrunkTurns: 0,
    bossStunned: false,
    bossIntent: "fox_mist",

    outcome: "ongoing",
    log: [
      clueBonusReady
        ? "你提前摸清了老狸底细，古镜蓄满三格金光，先手占尽上风！"
        : "千年老狸撕破伪装扑了出来！握紧古镜，别让她的香灰雾迷了眼。",
    ],
  };
}

export function getIntentLabel(state: CombatState): string {
  if (state.bossStunned) {
    return "被镜声震得头晕眼花，这回合动弹不得！";
  }
  switch (state.bossIntent) {
    case "fox_mist":
      return "打算吐出香灰迷雾藏身，顺手唤出狐影分身";
    case "claw_swipe":
      return state.bossDrunkTurns > 0
        ? "醉醺醺地胡乱挥爪扑咬（威力大减）"
        : "伏低身子准备直扑撕咬";
    case "charge_gale":
      return "正在深吸一口气蓄力阴风，下回合准备放大招！（快用【敲镜清音】打断）";
    case "unleash_gale":
      return "妖风已经蓄满，马上就要席卷全院！（极其危险！）";
  }
}

export function canUseAction(state: CombatState, action: CombatActionId): boolean {
  if (state.outcome !== "ongoing") return false;
  switch (action) {
    case "mirror_beam":
      return state.mirrorCharge >= 1;
    case "suspend_mirror":
      return state.mirrorCharge >= 1 && state.suspendCooldown === 0;
    case "mirror_chime":
      return true;
    case "sword_slash":
      return true;
    case "splash_wine":
      return state.wineUses > 0;
  }
}

/** Executes one full player action + boss response + ally assist deterministically */
export function executeCombatTurn(
  state: CombatState,
  action: CombatActionId,
): CombatEvent[] {
  const events: CombatEvent[] = [];
  if (!canUseAction(state, action)) return events;

  const pushLog = (evt: CombatEvent) => {
    events.push(evt);
    state.log.unshift(evt.text);
    if (state.log.length > 8) state.log.pop();
  };

  // 1. Player Action
  if (action === "mirror_beam") {
    state.mirrorCharge -= 1;
    let dmg = 26;
    if (state.suspendedTurns > 0) dmg += 14;
    if (state.bossDrunkTurns > 0) dmg = Math.round(dmg * 1.35);
    if (state.clueBonusReady) {
      dmg += 10;
      state.clueBonusReady = false;
    }

    const extras: string[] = [];
    if (state.bossVeiled) {
      state.bossVeiled = false;
      dmg += 8;
      extras.push("当场照散香灰隐身");
    }
    if (state.phantoms > 0) {
      state.phantoms = Math.max(0, state.phantoms - 1);
      extras.push("顺带蒸发了一只香灰狐影");
    }
    state.bossHp = Math.max(0, state.bossHp - dmg);
    const note = extras.length > 0 ? `，${extras.join("，")}` : "";
    pushLog({
      type: "mirror_beam",
      text: `你举起八寸古镜直照过去！金白镜光灼伤老狸 ${dmg} 点${note}。`,
    });
  } else if (action === "suspend_mirror") {
    state.mirrorCharge -= 1;
    state.suspendedTurns = 2;
    state.suspendCooldown = 3;
    if (state.phantoms > 0) {
      state.phantoms = 0;
      pushLog({
        type: "suspend_mirror",
        text: "你把古镜抛向半空定阵！金光罩住小院，场上的香灰狐影瞬间散成青烟，老狸两回合内威力大减。",
      });
    } else {
      pushLog({
        type: "suspend_mirror",
        text: "你把古镜悬在半空定阵！两回合内妖气受压，老狸偷袭必吃镜光反伤，下回合举镜威力暴涨。",
      });
    }
  } else if (action === "mirror_chime") {
    state.mirrorCharge = Math.min(state.maxMirrorCharge, state.mirrorCharge + 1);
    if (state.bossIntent === "charge_gale" || state.bossIntent === "unleash_gale") {
      state.bossStunned = true;
      state.bossHp = Math.max(0, state.bossHp - 12);
      pushLog({
        type: "chime",
        text: "你轻敲镜背，清越的铜音震得屋瓦直响！老狸蓄力被硬生生打断，捂着耳朵晃悠半天（造成 12 点震伤 + 眩晕）。",
      });
    } else {
      const heal = 10;
      state.playerHp = Math.min(state.playerMaxHp, state.playerHp + heal);
      pushLog({
        type: "chime",
        text: `你轻敲古镜稳住心神，镜光回充 1 格，顺带缓过一口气（回复 ${heal} 点体力）。`,
      });
    }
  } else if (action === "sword_slash") {
    state.mirrorCharge = Math.min(state.maxMirrorCharge, state.mirrorCharge + 1);
    let dmg = state.bossVeiled ? 8 : 22;
    if (state.bossStunned) dmg += 10;
    state.bossHp = Math.max(0, state.bossHp - dmg);
    pushLog({
      type: "slash",
      text: state.bossVeiled
        ? `老狸藏在香灰雾里，你这一剑只划中皮毛（造成 ${dmg} 点伤害，攒 1 格镜光，快拿镜子照破迷雾！）。`
        : `你趁着老狸现形欺身一剑劈中，造成 ${dmg} 点伤害，顺势攒了 1 格镜光。`,
    });
  } else if (action === "splash_wine") {
    state.wineUses -= 1;
    state.bossDrunkTurns = 2;
    state.bossHp = Math.max(0, state.bossHp - 10);
    pushLog({
      type: "wine",
      text: "你把【长乐陈酿】迎面泼了过去！老狸嘴馋舔了一口顿时醉意上头（2 回合攻击软绵绵，且怕镜光灼烧）。",
    });
  }

  // Check victory before boss acts
  if (state.bossHp <= 0) {
    state.outcome = "victory";
    state.bossVeiled = false;
    state.phantoms = 0;
    pushLog({
      type: "victory",
      text: "千年老狸惨叫一声滚倒在雨地里，周身青绿妖气彻底散尽……",
    });
    return events;
  }

  // 2. Boss Turn
  if (state.bossStunned) {
    state.bossStunned = false;
    pushLog({
      type: "boss_stun",
      text: "老狸耳朵里还嗡嗡响，这回合光顾着甩脑袋，没顾上扑过来。",
    });
    state.bossIntent = "claw_swipe";
  } else {
    let incoming = 0;
    if (state.bossIntent === "fox_mist") {
      state.bossVeiled = true;
      state.phantoms = Math.min(2, state.phantoms + 1);
      incoming = 9;
      pushLog({
        type: "boss_mist",
        text: "老狸甩动大尾巴卷起一阵庙灰浓雾，身形缩进雾里，旁边多出了一道青幽幽的香灰狐影！",
      });
      state.bossIntent = "charge_gale";
    } else if (state.bossIntent === "charge_gale") {
      incoming = 8;
      pushLog({
        type: "boss_hit",
        text: "老狸压低身子吸气聚起阴风，随手甩来一道狐尾冷风，眼看下回合就要掀大招！",
      });
      state.bossIntent = "unleash_gale";
    } else if (state.bossIntent === "unleash_gale") {
      incoming = 32;
      pushLog({
        type: "boss_hit",
        text: "阴风夹着焦黑香灰轰然压过来！院里的竹子都被吹弯了腰。",
      });
      state.bossIntent = "claw_swipe";
    } else {
      incoming = 18;
      state.bossIntent = state.turn % 2 === 0 ? "fox_mist" : "charge_gale";
    }

    // Add phantom chip damage
    incoming += state.phantoms * 5;

    // Apply mitigations
    if (state.bossDrunkTurns > 0) {
      incoming = Math.round(incoming * 0.6);
    }
    if (state.suspendedTurns > 0) {
      incoming = Math.round(incoming * 0.65);
      const reflect = 10;
      state.bossHp = Math.max(0, state.bossHp - reflect);
      pushLog({
        type: "mirror_beam",
        text: `半空悬着的古镜自动弹出一道反震金光，把老狸烫回去 ${reflect} 点！`,
      });
    }
    if (state.chenBoAlly) {
      incoming = Math.max(4, incoming - 5);
    }

    if (incoming > 0 && state.bossHp > 0) {
      state.playerHp = Math.max(0, state.playerHp - incoming);
      pushLog({
        type: "boss_hit",
        text: `你硬扛下这波攻势，掉了 ${incoming} 点体力。`,
      });
    }
  }

  // Check if reflected damage killed boss
  if (state.bossHp <= 0) {
    state.outcome = "victory";
    state.bossVeiled = false;
    state.phantoms = 0;
    pushLog({
      type: "victory",
      text: "悬空古镜最后一记反震直接把老狸震翻在地，院子里的青雾瞬间消散！",
    });
    return events;
  }

  if (state.playerHp <= 0) {
    state.outcome = "defeat";
    pushLog({
      type: "defeat",
      text: "你眼前一黑差点栽倒，好在腰间古镜炸出护主金光逼退老狸，把你拽回正堂门廊缓气。",
    });
    return events;
  }

  // 3. Chen Bo Ally Assist + End-of-Turn Tick
  if (state.chenBoAlly && state.playerHp < state.playerMaxHp) {
    const heal = 8;
    state.playerHp = Math.min(state.playerMaxHp, state.playerHp + heal);
    pushLog({
      type: "ally_heal",
      text: `陈伯举着竹灯笼照亮死角：“公子稳住，别让她绕后！”（帮你稳神回复 ${heal} 点体力）`,
    });
  }

  if (state.suspendedTurns > 0) {
    state.suspendedTurns -= 1;
    state.mirrorCharge = Math.min(state.maxMirrorCharge, state.mirrorCharge + 1);
  }
  if (state.suspendCooldown > 0) state.suspendCooldown -= 1;
  if (state.bossDrunkTurns > 0) state.bossDrunkTurns -= 1;
  state.turn += 1;

  return events;
}
