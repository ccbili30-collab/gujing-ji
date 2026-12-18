import "./style.css";
import { buildCharacterArt } from "./art/characterArt";
import { buildCourtyardArt } from "./art/courtyardArt";
import { getPortraitUrl } from "./art/portraits";
import actorsAtlasUrl from "./assets/sprites/actors_atlas.png";
import actorsManifest from "./assets/sprites/actors_manifest.json";
import { buildAtlas } from "./engine/atlas";
import { SpriteStackRenderer } from "./engine/renderer";
import {
  LOGICAL_H,
  LOGICAL_W,
  type ActorAtlasManifest,
  type ActorSprite,
  type Particle,
  type PointLight,
  type RenderScene,
  type WorldObject,
} from "./engine/types";
import { SoundEngine } from "./game/audio";
import {
  canUseAction,
  createCombatState,
  executeCombatTurn,
  getIntentLabel,
  type CombatActionId,
  type CombatState,
} from "./game/combat";
import {
  buildCourtyardSceneData,
  resolveMovement,
  type Hotspot,
} from "./game/courtyardWorld";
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
  type DialogueChoice,
  type DialogueLine,
  type InvestigationState,
} from "./game/story";

type GameMode = "splash" | "explore" | "dialogue" | "reveal" | "combat";

const CN_NUMS = ["壹", "贰", "叁", "肆", "伍"];

const CORNER_SVG = `<svg viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M1 15V1H15" stroke="#dfb364" stroke-width="1.6"/><path d="M4.5 11.5V4.5H11.5V7.5H7.5V11.5H4.5Z" stroke="#a9864e" stroke-width="1.1"/></svg>`;
const CORNER_SVG_JADE = `<svg viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M1 15V1H15" stroke="#55e8c2" stroke-width="1.6"/><path d="M4.5 11.5V4.5H11.5V7.5H7.5V11.5H4.5Z" stroke="#2c9c82" stroke-width="1.1"/></svg>`;

function cornerBrackets(jade = false): string {
  const svg = jade ? CORNER_SVG_JADE : CORNER_SVG;
  return `<span class="corner-orn tl">${svg}</span><span class="corner-orn tr">${svg}</span><span class="corner-orn bl">${svg}</span><span class="corner-orn br">${svg}</span>`;
}

const MIRROR_HALO_SVG = `<svg class="mirror-halo-svg" viewBox="0 0 132 132" fill="none" xmlns="http://www.w3.org/2000/svg">
  <circle cx="66" cy="66" r="62" stroke="#dfb364" stroke-opacity="0.45" stroke-width="1" stroke-dasharray="4 4"/>
  <circle cx="66" cy="66" r="56" stroke="#a9864e" stroke-opacity="0.7" stroke-width="1.2"/>
  <path d="M66 2L69 9L66 13L63 9Z M66 130L69 123L66 119L63 123Z M2 66L9 69L13 66L9 63Z M130 66L123 69L119 66L123 63Z" fill="#dfb364" fill-opacity="0.85"/>
  <path d="M21 21L27 24L24 27Z M111 21L105 24L108 27Z M21 111L27 108L24 105Z M111 111L105 108L108 105Z" fill="#a9864e"/>
</svg>`;

class GujingGame {
  private renderer: SpriteStackRenderer;
  private canvas: HTMLCanvasElement;
  private sound = new SoundEngine();

  private sceneData = buildCourtyardSceneData();
  private inv: InvestigationState = createInvestigationState();
  private combat: CombatState | null = null;
  private mode: GameMode = "splash";

  private playerX = 0;
  private playerY = 104;
  private playerFacingRight = false;
  private aimDirX = 0;
  private aimDirY = -1;
  private walkCycle = 0;
  private isMoving = false;

  private camX = 0;
  private camY = 30;
  private camAngle = 0;
  private camSquash = 0.62;
  private camZoom = 1.0;
  private targetZoom = 1.0;
  private shakeTimer = 0;
  private shakeAmp = 0;

  private time = 0;
  private lightning = 0;
  private nextThunderAt = 9.5;
  private wellEyesTimer = 0;

  private keys = new Set<string>();
  private mouseDownRight = false;
  private mouseLogicalX = LOGICAL_W / 2;
  private mouseLogicalY = LOGICAL_H / 2;
  private mirrorActive = false;
  private mirrorHoldOnYingwu = 0;

  // Reveal & Combat multi-frame animation timers
  private revealTimer = 0;
  private mirrorHoldTime = 0;
  private yingwuTransformed = false;
  private yingwuFlash = 0;
  private bossFlash = 0;
  private playerFlash = 0;
  private combatBeamTimer = 0;
  private playerAnimKind: "none" | "slash" | "mirror" = "none";
  private playerAnimTimer = 0;
  private playerAnimDur = 0.58;
  private bossAttackDelay = 0;
  private bossAttackTimer = 0;
  private bossAttackDur = 0.64;
  private bossAttackHitFired = false;
  private eerieMood = 0;

  private particles: Particle[] = [];
  private dialogueQueue: DialogueLine[] = [];
  private dialogueIdx = 0;
  private onDialogueDone: (() => void) | null = null;

  private clueDrawerOpen = false;
  private toastTimer = 0;
  private nearestHotspot: Hotspot | null = null;

  // DOM refs
  private root: HTMLElement;
  private hudLayerEl!: HTMLElement;
  private splashEl!: HTMLElement;
  private mirrorModalEl!: HTMLElement;
  private titleCardEl!: HTMLElement;
  private objectiveEl!: HTMLElement;
  private clueBtnEl!: HTMLButtonElement;
  private muteBtnEl!: HTMLButtonElement;
  private clueDrawerEl!: HTMLElement;
  private promptEl!: HTMLButtonElement;
  private toastEl!: HTMLElement;
  private dialogueEl!: HTMLElement;
  private combatTopEl!: HTMLElement;
  private combatBottomEl!: HTMLElement;

  constructor(root: HTMLElement) {
    this.root = root;
    this.buildDom();

    const defs = [...buildCourtyardArt(), ...buildCharacterArt()];
    const atlas = buildAtlas(defs, 4096, 2048);
    this.canvas = document.getElementById("game-canvas") as HTMLCanvasElement;
    this.renderer = new SpriteStackRenderer(this.canvas, atlas);

    // Load NB3 true-pixel HD-2D character & monster sprite atlas
    const actorImg = new Image();
    actorImg.onload = () => {
      this.renderer.setActorAtlas(actorImg, actorsManifest as ActorAtlasManifest);
    };
    actorImg.src = actorsAtlasUrl;

    this.resizeCanvas();
    window.addEventListener("resize", () => this.resizeCanvas());
    this.bindInputs();
    this.exposeAutomationHook();

    this.updateUi();
    let prev = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - prev) / 1000);
      prev = now;
      this.step(dt);
      this.draw();
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  private buildDom(): void {
    const mirrorImg = getPortraitUrl("mirror");
    this.root.innerHTML = `
      <div class="stage-wrap">
        <canvas id="game-canvas"></canvas>
        <div id="hud-layer" class="hud-layer hidden">
          <div class="top-bar">
            <div class="title-card">
              <div class="title-row">
                <span class="seal-stamp">壹</span>
                <span class="game-title">古镜记</span>
                <span class="chapter-tag">第一回 · 长乐坡夜宿</span>
              </div>
              <div id="objective-text" class="objective-text"></div>
              <div class="controls-mini">WASD 走动 · Q/E 旋转视角 · 空格/右键 举镜照妖 · F/点击 交谈调查</div>
            </div>
            <div class="top-actions">
              <button id="btn-mirror-info" class="hud-btn">端详古镜</button>
              <button id="btn-clues" class="hud-btn">卷宗 (0/5)</button>
              <button id="btn-cam" class="hud-btn">正景</button>
              <button id="btn-mute" class="hud-btn">雨声：开</button>
            </div>
          </div>

          <div id="clue-drawer" class="clue-drawer ornate-panel hidden"></div>
          <div id="toast" class="toast hidden"></div>
          <div id="combat-top" class="combat-top ornate-panel hidden"></div>
          <div id="combat-bottom" class="combat-bottom ornate-panel hidden"></div>
          <div id="dialogue-box" class="dialogue-box ornate-panel hidden"></div>
          <button id="prompt-badge" class="prompt-badge hidden"></button>
        </div>

        <div id="mirror-modal" class="mirror-modal hidden">
          <div class="mirror-card ornate-panel">
            ${cornerBrackets()}
            <img src="${mirrorImg}" alt="八寸古铜镜" />
            <div>
              <h3>侯先生留下的八寸古铜镜</h3>
              <p>镜身足有八寸宽，背面浮雕着青龙白虎朱雀玄武和一圈八卦纹路，铜锈里透着一股温润金光。</p>
              <p style="color:var(--jade)">老老师临走前反复嘱咐：“带上这面镜子，妖魔鬼怪不敢近身；遇上看不清底细的东西，拿镜面照它就是。”</p>
              <button id="btn-close-mirror" class="standalone-btn">收进腰间</button>
            </div>
          </div>
        </div>

        <div id="splash-overlay" class="splash-overlay">
          <div class="splash-hero">
            <div class="splash-kicker-row">
              <span class="seal-stamp">志怪</span>
              <span class="splash-kicker">取材自隋末王度《古镜记》</span>
            </div>
            <div class="splash-title-lockup">
              <div class="splash-mirror-ring">
                ${MIRROR_HALO_SVG}
                <img class="splash-emblem" src="${mirrorImg}" alt="八寸古铜镜" />
              </div>
              <div>
                <div class="splash-titles">
                  <h1>古镜记</h1>
                  <span class="seal-stamp vertical">第一回</span>
                </div>
                <div class="splash-chapter">长乐坡夜宿</div>
              </div>
            </div>
            <p class="splash-sub">
              长安城外一场瓢泼大雨，把你困在了老熟人程雄家的大院里。<br/>
              包袱里老老师留下的八寸古铜镜，刚迈过门槛便隐隐发烫……
            </p>
            <button id="btn-start" class="start-btn">
              <span class="seal-stamp">启</span>
              <span>推门进院</span>
            </button>
          </div>
          <div class="splash-footer-keys">
            <span><span class="keycap">WASD</span>雨夜逛院</span>
            <span><span class="keycap">Q / E</span>旋转视角</span>
            <span><span class="keycap">空格 / 右键</span>举镜照妖</span>
            <span><span class="keycap">F / 点击</span>打听探查</span>
          </div>
        </div>
      </div>
    `;

    this.hudLayerEl = document.getElementById("hud-layer")!;
    this.splashEl = document.getElementById("splash-overlay")!;
    this.mirrorModalEl = document.getElementById("mirror-modal")!;
    this.titleCardEl = document.querySelector(".title-card") as HTMLElement;
    this.objectiveEl = document.getElementById("objective-text")!;
    this.clueBtnEl = document.getElementById("btn-clues") as HTMLButtonElement;
    this.muteBtnEl = document.getElementById("btn-mute") as HTMLButtonElement;
    this.clueDrawerEl = document.getElementById("clue-drawer")!;
    this.promptEl = document.getElementById("prompt-badge") as HTMLButtonElement;
    this.toastEl = document.getElementById("toast")!;
    this.dialogueEl = document.getElementById("dialogue-box")!;
    this.combatTopEl = document.getElementById("combat-top")!;
    this.combatBottomEl = document.getElementById("combat-bottom")!;

    document.getElementById("btn-start")!.addEventListener("click", () => {
      this.sound.unlock();
      this.sound.playChime(528);
      this.startGame();
    });

    document.getElementById("btn-mirror-info")!.addEventListener("click", () => {
      this.sound.unlock();
      this.sound.playChime(740);
      this.mirrorModalEl.classList.remove("hidden");
    });

    document.getElementById("btn-close-mirror")!.addEventListener("click", () => {
      this.mirrorModalEl.classList.add("hidden");
    });
    this.mirrorModalEl.addEventListener("click", (e) => {
      if (e.target === this.mirrorModalEl) this.mirrorModalEl.classList.add("hidden");
    });

    this.clueBtnEl.addEventListener("click", () => {
      this.clueDrawerOpen = !this.clueDrawerOpen;
      this.renderClueDrawer();
    });

    document.getElementById("btn-cam")!.addEventListener("click", () => {
      this.camAngle = 0;
    });

    this.muteBtnEl.addEventListener("click", () => {
      this.sound.unlock();
      const m = this.sound.toggleMute();
      this.muteBtnEl.textContent = m ? "雨声：关" : "雨声：开";
    });

    this.promptEl.addEventListener("click", () => {
      if (this.mode === "explore" && this.nearestHotspot) {
        this.interactWith(this.nearestHotspot.id);
      }
    });
  }

  private resizeCanvas(): void {
    const scale = Math.min(window.innerWidth / LOGICAL_W, window.innerHeight / LOGICAL_H);
    const w = Math.floor(LOGICAL_W * scale);
    const h = Math.floor(LOGICAL_H * scale);
    this.canvas.width = LOGICAL_W;
    this.canvas.height = LOGICAL_H;
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
  }

  private bindInputs(): void {
    window.addEventListener("keydown", (e) => {
      const code = e.code;
      this.keys.add(code);

      if (!this.mirrorModalEl.classList.contains("hidden")) {
        if (code === "Escape" || code === "Space" || code === "Enter") {
          this.mirrorModalEl.classList.add("hidden");
        }
        return;
      }

      if (this.mode === "splash" && (code === "Enter" || code === "Space")) {
        e.preventDefault();
        this.sound.unlock();
        this.sound.playChime(528);
        this.startGame();
        return;
      }

      if (this.mode === "dialogue") {
        if (code === "Space" || code === "Enter" || code === "KeyF") {
          e.preventDefault();
          const line = this.dialogueQueue[this.dialogueIdx];
          if (line && (!line.choices || line.choices.length === 0)) {
            this.advanceDialogue();
          }
        } else if (code === "Digit1" || code === "Digit2") {
          const line = this.dialogueQueue[this.dialogueIdx];
          const idx = code === "Digit1" ? 0 : 1;
          if (line?.choices?.[idx]) this.pickChoice(line.choices[idx]);
        }
        return;
      }

      if (this.mode === "combat") {
        const map: Record<string, CombatActionId> = {
          Digit1: "mirror_beam",
          Digit2: "suspend_mirror",
          Digit3: "mirror_chime",
          Digit4: "sword_slash",
          Digit5: "splash_wine",
        };
        const act = map[code];
        if (act && this.combat && canUseAction(this.combat, act)) {
          this.runCombatAction(act);
        }
        return;
      }

      if (this.mode === "explore") {
        if (code === "KeyF" || code === "Enter") {
          if (this.nearestHotspot) this.interactWith(this.nearestHotspot.id);
        } else if (code === "KeyC") {
          this.camAngle = 0;
        } else if (code === "Tab") {
          e.preventDefault();
          this.clueDrawerOpen = !this.clueDrawerOpen;
          this.renderClueDrawer();
        }
      }
    });

    window.addEventListener("keyup", (e) => {
      this.keys.delete(e.code);
    });

    this.canvas.addEventListener("contextmenu", (e) => e.preventDefault());
    this.canvas.addEventListener("mousemove", (e) => {
      const rect = this.canvas.getBoundingClientRect();
      this.mouseLogicalX = ((e.clientX - rect.left) / rect.width) * LOGICAL_W;
      this.mouseLogicalY = ((e.clientY - rect.top) / rect.height) * LOGICAL_H;
    });
    this.canvas.addEventListener("mousedown", (e) => {
      this.sound.unlock();
      if (e.button === 2) {
        this.mouseDownRight = true;
      } else if (e.button === 0 && this.mode === "explore" && this.nearestHotspot) {
        this.interactWith(this.nearestHotspot.id);
      }
    });
    window.addEventListener("mouseup", (e) => {
      if (e.button === 2) this.mouseDownRight = false;
    });
  }

  private startGame(): void {
    this.splashEl.classList.add("hidden");
    this.mode = "explore";
    this.openDialogue(getIntroDialogue(), () => {
      this.showToast("按 WASD 逛逛大院，留意西厢窗纸上的影子，按住【空格 / 右键】举镜照妖");
    });
  }

  private resetGame(): void {
    this.inv = createInvestigationState();
    this.combat = null;
    this.playerX = 0;
    this.playerY = 104;
    this.camX = 0;
    this.camY = 90;
    this.camAngle = 0;
    this.camZoom = 1.0;
    this.targetZoom = 1.0;
    this.yingwuTransformed = false;
    this.mirrorHoldOnYingwu = 0;
    this.eerieMood = 0;
    this.particles = [];
    this.mode = "explore";
    this.updateUi();
    this.openDialogue(getIntroDialogue());
  }

  private showToast(msg: string): void {
    this.toastTimer = 3.5;
    this.toastEl.textContent = msg;
    this.toastEl.classList.remove("hidden");
  }

  private addShake(amp: number, dur: number): void {
    this.shakeAmp = Math.max(this.shakeAmp, amp);
    this.shakeTimer = Math.max(this.shakeTimer, dur);
  }

  /** Crisp fine 1-2px sparks (NEVER big face-blocking squares!) */
  private spawnBurst(
    x: number,
    y: number,
    alt: number,
    count: number,
    r: number,
    g: number,
    b: number,
    glow = true,
    speed = 48,
  ): void {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = (0.35 + Math.random() * 0.85) * speed;
      this.particles.push({
        x: x + (Math.random() - 0.5) * 10,
        y: y + (Math.random() - 0.5) * 10,
        alt: alt + Math.random() * 14,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        vz: 12 + Math.random() * 28,
        life: 0,
        maxLife: 0.35 + Math.random() * 0.45,
        r,
        g,
        b,
        size: Math.random() > 0.65 ? 2 : 1,
        glow,
      });
    }
  }

  /** Crisp curved sword-slash arc or claw-rake streak in 3D space */
  private spawnSlashArc(
    cx: number,
    cy: number,
    alt: number,
    r: number,
    g: number,
    b: number,
  ): void {
    for (let i = 0; i < 16; i++) {
      const t = i / 15;
      const ang = -1.1 + t * 2.2;
      this.particles.push({
        x: cx + Math.cos(ang) * 16,
        y: cy + Math.sin(ang) * 14,
        alt: alt + (t - 0.5) * 18,
        vx: Math.cos(ang) * 18,
        vy: Math.sin(ang) * 18,
        vz: 4,
        life: 0,
        maxLife: 0.24,
        r,
        g,
        b,
        size: 2,
        glow: true,
      });
    }
  }

  private openDialogue(lines: DialogueLine[], onDone?: () => void): void {
    this.dialogueQueue = lines;
    this.dialogueIdx = 0;
    this.onDialogueDone = onDone ?? null;
    this.mode = "dialogue";
    this.renderDialogue();
    this.updateUi();
  }

  private advanceDialogue(): void {
    this.dialogueIdx++;
    if (this.dialogueIdx >= this.dialogueQueue.length) {
      this.dialogueEl.classList.add("hidden");
      const cb = this.onDialogueDone;
      this.onDialogueDone = null;
      if (this.mode === "dialogue") this.mode = "explore";
      this.updateUi();
      if (cb) cb();
      return;
    }
    this.renderDialogue();
  }

  private pickChoice(choice: DialogueChoice): void {
    if (choice.action === "take_wine") {
      this.inv.hasWine = true;
      this.sound.playCluePing();
      this.showToast("拿到【长乐陈酿】！既能找陈伯壮胆，也能在斗法时灌醉老狸");
      this.closeDialogue();
    } else if (choice.action === "recruit_chenbo") {
      this.inv.chenBoJoined = true;
      this.sound.playChime(740);
      this.showToast("老仆陈伯提灯入队！斗法时每回合替你照亮稳神回血");
      this.closeDialogue();
    } else if (choice.action === "trigger_reveal") {
      this.closeDialogue();
      this.triggerDemonReveal();
    } else if (choice.action === "ending_wine") {
      this.inv.ending = "wine";
      this.sound.playChime(528);
      this.eerieMood = 0.05;
      this.openDialogue(getEndingDialogue("wine"));
    } else if (choice.action === "ending_spare") {
      this.inv.ending = "spare";
      this.sound.playChime(440);
      this.eerieMood = 0.1;
      this.openDialogue(getEndingDialogue("spare"));
    } else if (choice.action === "restart") {
      this.closeDialogue();
      this.resetGame();
    } else {
      this.closeDialogue();
    }
  }

  private closeDialogue(): void {
    this.dialogueEl.classList.add("hidden");
    this.onDialogueDone = null;
    if (this.mode === "dialogue") this.mode = "explore";
    this.updateUi();
  }

  private renderDialogue(): void {
    const line = this.dialogueQueue[this.dialogueIdx];
    if (!line) return;
    this.dialogueEl.classList.remove("hidden");

    const portraitUrl = getPortraitUrl(line.portrait);
    const choicesHtml =
      line.choices && line.choices.length > 0
        ? `<div class="dialogue-choices">${line.choices
            .map(
              (c, i) =>
                `<button class="choice-btn" data-choice="${i}"><span class="seal-stamp">${CN_NUMS[i] ?? i + 1}</span><span>${c.label}</span></button>`,
            )
            .join("")}</div>`
        : `<div class="dialogue-next">点击卷面或按 [空格 / Enter] 续看 ◈</div>`;

    this.dialogueEl.innerHTML = `
      ${cornerBrackets()}
      <div class="portrait-frame"><img src="${portraitUrl}" alt="${line.speaker}" /></div>
      <div class="dialogue-body">
        <div class="dialogue-speaker-row">
          <span class="dialogue-speaker">${line.speaker}</span>
          <span class="speaker-rule"></span>
        </div>
        <div class="dialogue-text">${line.text}</div>
        ${choicesHtml}
      </div>
    `;

    if (line.choices && line.choices.length > 0) {
      this.dialogueEl.querySelectorAll<HTMLButtonElement>(".choice-btn").forEach((btn) => {
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          this.pickChoice(line.choices![Number(btn.dataset.choice)]);
        });
      });
    } else {
      this.dialogueEl.onclick = () => this.advanceDialogue();
    }
  }

  private interactWith(id: Hotspot["id"]): void {
    const prevClues = this.inv.clues.size;
    let lines: DialogueLine[] = [];
    switch (id) {
      case "chengxiong":
        lines = getChengXiongDialogue(this.inv);
        break;
      case "basin":
        lines = getBasinDialogue(this.inv);
        break;
      case "chenbo":
        lines = getChenBoDialogue(this.inv);
        break;
      case "well":
        lines = getWellDialogue(this.inv);
        break;
      case "wine":
        lines = getWineDialogue(this.inv);
        break;
      case "relic":
        lines = getRelicDialogue(this.inv);
        break;
      case "yingwu":
        lines = getYingwuDialogue(this.inv);
        break;
    }
    if (this.inv.clues.size > prevClues) {
      this.sound.playCluePing();
      this.showToast(`记录新线索！（当前已查明 ${this.inv.clues.size}/5 条）`);
    }
    this.openDialogue(lines);
  }

  private triggerDemonReveal(): void {
    if (this.inv.revealed) return;
    this.inv.revealed = true;
    this.mode = "reveal";
    this.revealTimer = 0;
    this.mirrorActive = true;
    this.playerX = -32;
    this.playerY = 18;
    this.aimDirX = -0.98;
    this.aimDirY = -0.16;
    this.lightning = 0.85;
    this.sound.playRevealShock();
    this.sound.playThunder();
    this.addShake(4.2, 1.3);
    this.spawnBurst(-120, 6, 18, 28, 0.35, 1.0, 0.82, true, 62);
    this.spawnBurst(-120, 6, 18, 22, 1.0, 0.92, 0.62, true, 52);
    this.updateUi();
  }

  private enterCombat(): void {
    this.combat = createCombatState({
      clueCount: this.inv.clues.size,
      hasWine: this.inv.hasWine,
      chenBoJoined: this.inv.chenBoJoined,
    });
    this.mode = "combat";
    this.camAngle = -0.16;
    this.updateUi();
    this.renderCombatHud();
  }

  private runCombatAction(action: CombatActionId): void {
    if (!this.combat) return;
    if (this.playerAnimTimer > 0 || this.bossAttackDelay > 0 || this.bossAttackTimer > 0) return;
    const events = executeCombatTurn(this.combat, action);

    let hasBossStrike = false;
    for (const evt of events) {
      if (evt.type === "mirror_beam") {
        this.playerAnimKind = "mirror";
        this.playerAnimDur = 0.62;
        this.playerAnimTimer = 0.62;
        this.combatBeamTimer = 0.85;
        this.bossFlash = 0.95;
        this.addShake(3.0, 0.32);
        this.sound.playChime(784);
        this.spawnBurst(-118, 10, 20, 18, 1.0, 0.94, 0.64, true, 54);
      } else if (evt.type === "suspend_mirror") {
        this.playerAnimKind = "mirror";
        this.playerAnimDur = 0.62;
        this.playerAnimTimer = 0.62;
        this.sound.playChime(659);
        this.spawnBurst(-74, 14, 36, 16, 1.0, 0.92, 0.56, true, 38);
      } else if (evt.type === "chime") {
        this.playerAnimKind = "mirror";
        this.playerAnimDur = 0.56;
        this.playerAnimTimer = 0.56;
        this.sound.playChime(880);
        this.bossFlash = 0.6;
        this.spawnSlashArc(-74, 14, 22, 1.0, 0.93, 0.68);
      } else if (evt.type === "slash") {
        this.playerAnimKind = "slash";
        this.playerAnimDur = 0.58;
        this.playerAnimTimer = 0.58;
        this.sound.playSlash();
        this.bossFlash = 0.85;
        this.addShake(2.6, 0.24);
      } else if (evt.type === "wine") {
        this.playerAnimKind = "slash";
        this.playerAnimDur = 0.45;
        this.playerAnimTimer = 0.45;
        this.sound.playSlash();
        this.spawnBurst(-118, 10, 16, 18, 0.94, 0.66, 0.25, true, 40);
      } else if (evt.type === "boss_mist" || evt.type === "boss_hit") {
        hasBossStrike = true;
      }
    }

    // Queue Fox Demon's 4-frame predatory claw-lunge right after Wang Du's action finishes!
    if (hasBossStrike && this.combat.outcome === "ongoing") {
      this.bossAttackDelay = 0.46;
      this.bossAttackHitFired = false;
    }

    if (this.combat.outcome === "victory") {
      this.renderCombatHud();
      setTimeout(() => {
        this.combat = null;
        this.eerieMood = 0.22;
        this.openDialogue(getPostCombatChoiceDialogue(this.inv.hasWine));
      }, 950);
      return;
    }

    if (this.combat.outcome === "defeat") {
      this.renderCombatHud();
      setTimeout(() => {
        this.showToast("古镜金光护主把你带回正堂缓气，稳住心神再战！");
        this.combat = createCombatState({
          clueCount: this.inv.clues.size,
          hasWine: this.inv.hasWine,
          chenBoJoined: this.inv.chenBoJoined,
        });
        this.renderCombatHud();
      }, 1200);
      return;
    }

    this.renderCombatHud();
  }

  private renderCombatHud(): void {
    const c = this.combat;
    if (!c || this.mode !== "combat") {
      this.combatTopEl.classList.add("hidden");
      this.combatBottomEl.classList.add("hidden");
      return;
    }
    this.combatTopEl.classList.remove("hidden");
    this.combatBottomEl.classList.remove("hidden");

    const bossPct = Math.round((c.bossHp / c.bossMaxHp) * 100);
    const bossTags: string[] = [];
    if (c.bossVeiled) bossTags.push(`<span class="pill cyan">香灰藏影中（剑砍减伤70% · 快用古镜照破）</span>`);
    if (c.phantoms > 0) bossTags.push(`<span class="pill cyan">香灰狐影 ×${c.phantoms}</span>`);
    if (c.bossDrunkTurns > 0) bossTags.push(`<span class="pill">醉意上头 剩${c.bossDrunkTurns}回合</span>`);
    if (c.bossStunned) bossTags.push(`<span class="pill danger">被镜声震晕</span>`);

    this.combatTopEl.innerHTML = `
      ${cornerBrackets(true)}
      <div class="boss-head">
        <div class="boss-portrait-wrap">
          <img class="boss-portrait" src="${getPortraitUrl("yingwu_demon")}" alt="华山千年老狸" />
        </div>
        <div class="boss-meta">
          <div class="boss-name-row">
            <span class="boss-name">华山千年老狸 · 鹦鹉真身</span>
            <span class="boss-turn-stat">第 ${c.turn} 回合 · 妖力 ${c.bossHp}/${c.bossMaxHp}</span>
          </div>
          <div class="hp-track"><div class="hp-fill boss" style="width:${bossPct}%"></div></div>
          <div class="boss-intent">${getIntentLabel(c)}</div>
          ${bossTags.length ? `<div class="bag-pills" style="margin-top:6px;padding-top:6px">${bossTags.join("")}</div>` : ""}
        </div>
      </div>
    `;

    const playerPct = Math.round((c.playerHp / c.playerMaxHp) * 100);
    const pips = Array.from(
      { length: c.maxMirrorCharge },
      (_, i) => `<span class="pip ${i < c.mirrorCharge ? "on" : ""}"></span>`,
    ).join("");

    const playerTags: string[] = [];
    if (c.suspendedTurns > 0) playerTags.push(`<span class="pill">悬镜定阵 剩${c.suspendedTurns}回合</span>`);
    if (c.chenBoAlly) playerTags.push(`<span class="pill cyan">陈伯提灯助阵</span>`);
    if (c.clueBonusReady) playerTags.push(`<span class="pill">看破底细 · 首照增伤</span>`);

    const skills: {
      id: CombatActionId;
      seal: string;
      kind: "mirror" | "sword" | "wine";
      name: string;
      cost: string;
      desc: string;
    }[] = [
      {
        id: "mirror_beam",
        seal: "壹",
        kind: "mirror",
        name: "举镜直照",
        cost: "耗 1 镜光",
        desc: "破香灰隐身 + 蒸发狐影 + 高伤",
      },
      {
        id: "suspend_mirror",
        seal: "贰",
        kind: "mirror",
        name: "悬镜定阵",
        cost: c.suspendCooldown > 0 ? `冷却 ${c.suspendCooldown} 回合` : "耗 1 镜光 · 续2回",
        desc: "古镜悬空清幻影，减伤并反伤",
      },
      {
        id: "mirror_chime",
        seal: "叁",
        kind: "mirror",
        name: "敲镜清音",
        cost: "回 +1 镜光",
        desc: "打断蓄力大招震晕；平时回血",
      },
      {
        id: "sword_slash",
        seal: "肆",
        kind: "sword",
        name: "佩剑斩击",
        cost: "回 +1 镜光",
        desc: "踏步拔剑横斩，高伤并攒镜光",
      },
      {
        id: "splash_wine",
        seal: "伍",
        kind: "wine",
        name: "泼长乐陈酿",
        cost: `余 ${c.wineUses} 坛`,
        desc: "灌醉老狸2回合，降攻且怕镜光",
      },
    ];

    const logHtml = c.log.slice(0, 2).map((line) => `<div>${line}</div>`).join("");

    this.combatBottomEl.innerHTML = `
      ${cornerBrackets()}
      <div class="combat-status-row">
        <div class="player-vitals">
          <img class="player-mini-portrait" src="${getPortraitUrl("wangdu")}" alt="王度" />
          <span class="player-name-hp">王度 ${c.playerHp}/${c.playerMaxHp}</span>
          <div class="hp-track" style="max-width:142px"><div class="hp-fill player" style="width:${playerPct}%"></div></div>
          <div class="charge-pips">古镜灵光 ${pips}</div>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap">${playerTags.join("")}</div>
      </div>
      <div class="combat-log">${logHtml}</div>
      <div class="skill-grid">
        ${skills
          .map(
            (s) => `
          <button class="skill-btn" data-act="${s.id}" data-kind="${s.kind}" ${canUseAction(c, s.id) ? "" : "disabled"}>
            <div class="skill-head">
              <span class="skill-name">${s.name}</span>
              <span class="seal-stamp">${s.seal}</span>
            </div>
            <div class="skill-cost">${s.cost}</div>
            <span class="skill-desc">${s.desc}</span>
          </button>`,
          )
          .join("")}
      </div>
    `;

    this.combatBottomEl.querySelectorAll<HTMLButtonElement>(".skill-btn").forEach((btn) => {
      btn.addEventListener("click", () => this.runCombatAction(btn.dataset.act as CombatActionId));
    });
  }

  private renderClueDrawer(): void {
    this.clueBtnEl.textContent = `卷宗 (${this.inv.clues.size}/5)`;
    this.clueBtnEl.classList.toggle("active", this.clueDrawerOpen);
    if (!this.clueDrawerOpen) {
      this.clueDrawerEl.classList.add("hidden");
      return;
    }
    this.clueDrawerEl.classList.remove("hidden");

    const items = Array.from(this.inv.clues).map((id) => {
      const info = CLUE_CATALOG[id];
      return `<div class="clue-item"><strong>◆ ${info.title}</strong><p>${info.summary}</p></div>`;
    });

    const bagPills: string[] = [`<span class="pill">八寸古铜镜</span>`];
    if (this.inv.hasWine) bagPills.push(`<span class="pill">长乐陈酿</span>`);
    if (this.inv.chenBoJoined) bagPills.push(`<span class="pill cyan">同伴：提灯陈伯</span>`);

    this.clueDrawerEl.innerHTML = `
      ${cornerBrackets()}
      <h3><span>长乐坡异事卷宗</span><span class="seal-stamp">${this.inv.clues.size}/5</span></h3>
      ${
        items.length > 0
          ? items.join("")
          : `<p class="clue-empty">还没查到实锤呢。找程雄、陈伯聊聊，看看铜盆、水井和老槐树后的墙角。</p>`
      }
      <div class="bag-pills">${bagPills.join("")}</div>
    `;
  }

  private updateUi(): void {
    this.hudLayerEl.classList.toggle("hidden", this.mode === "splash");
    this.renderClueDrawer();
    const inCombat = this.mode === "combat";
    this.titleCardEl.classList.toggle("hidden", inCombat);
    document.getElementById("btn-mirror-info")?.classList.toggle("hidden", inCombat);
    document.getElementById("btn-cam")?.classList.toggle("hidden", inCombat);

    if (inCombat) {
      this.objectiveEl.textContent = "斗法中：用古镜照破香灰隐身，敲镜打断蓄力大招！";
      this.promptEl.classList.add("hidden");
      this.renderCombatHud();
      return;
    }

    this.combatTopEl.classList.add("hidden");
    this.combatBottomEl.classList.add("hidden");

    if (this.inv.ending !== "none") {
      this.objectiveEl.textContent = "长乐坡雨夜尘埃落定，天边已泛鱼肚白。";
    } else if (this.inv.revealed) {
      this.objectiveEl.textContent = "华山千年老狸现出真身！";
    } else if (this.inv.clues.size >= 3) {
      this.objectiveEl.textContent =
        "线索齐了！去西厢前找鹦鹉对质，或按住空格/右键直接照她";
    } else {
      this.objectiveEl.textContent = `在程雄大院逛逛、打听怪事，举镜照照水井与墙角（线索 ${this.inv.clues.size}/5）`;
    }

    if (this.mode === "explore" && this.nearestHotspot) {
      this.promptEl.textContent = `按 [F] 或点击：${this.nearestHotspot.label}`;
      this.promptEl.classList.remove("hidden");
    } else {
      this.promptEl.classList.add("hidden");
    }
  }

  private isPointInMirrorCone(px: number, py: number, range = 148, cosHalf = 0.84): boolean {
    if (!this.mirrorActive) return false;
    const dx = px - this.playerX;
    const dy = py - this.playerY;
    const d = Math.hypot(dx, dy);
    if (d > range || d < 2) return false;
    return (dx / d) * this.aimDirX + (dy / d) * this.aimDirY >= cosHalf;
  }

  private step(dt: number): void {
    this.time += dt;

    // Occasional dramatic storm lightning & thunder during night rain
    if (this.inv.ending !== "wine" && this.time > this.nextThunderAt) {
      this.lightning = 0.72;
      this.nextThunderAt = this.time + 13 + Math.random() * 14;
      if (this.mode !== "splash") this.sound.playThunder();
    }
    if (this.lightning > 0) this.lightning = Math.max(0, this.lightning - dt * 2.4);
    if (this.wellEyesTimer > 0) this.wellEyesTimer = Math.max(0, this.wellEyesTimer - dt);

    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) this.toastEl.classList.add("hidden");
    }
    if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    if (this.yingwuFlash > 0) this.yingwuFlash = Math.max(0, this.yingwuFlash - dt * 2.2);
    if (this.bossFlash > 0) this.bossFlash = Math.max(0, this.bossFlash - dt * 2.5);
    if (this.playerFlash > 0) this.playerFlash = Math.max(0, this.playerFlash - dt * 2.6);
    if (this.combatBeamTimer > 0) this.combatBeamTimer = Math.max(0, this.combatBeamTimer - dt);
    if (this.playerAnimTimer > 0) {
      this.playerAnimTimer = Math.max(0, this.playerAnimTimer - dt);
      if (this.playerAnimTimer === 0) this.playerAnimKind = "none";
    }
    if (this.bossAttackDelay > 0) {
      this.bossAttackDelay = Math.max(0, this.bossAttackDelay - dt);
      if (this.bossAttackDelay === 0) {
        this.bossAttackTimer = this.bossAttackDur;
        this.bossAttackHitFired = false;
      }
    }
    if (this.bossAttackTimer > 0) {
      this.bossAttackTimer = Math.max(0, this.bossAttackTimer - dt);
      const progress = 1 - this.bossAttackTimer / this.bossAttackDur;
      if (progress >= 0.5 && !this.bossAttackHitFired) {
        this.bossAttackHitFired = true;
        this.sound.playHit();
        this.playerFlash = 0.85;
        this.addShake(3.4, 0.28);
        this.spawnBurst(this.playerX, this.playerY, 18, 16, 0.34, 1.0, 0.84, true, 46);
      }
    }
    if (this.mirrorActive) {
      this.mirrorHoldTime += dt;
    } else {
      this.mirrorHoldTime = 0;
    }

    // Smooth cinematic zoom transition
    this.targetZoom =
      this.mode === "combat" ? 1.38 : this.mode === "reveal" ? 1.44 : this.mode === "dialogue" ? 1.14 : 1.0;
    this.camZoom += (this.targetZoom - this.camZoom) * Math.min(1, dt * 4.5);

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.alt = Math.max(0, p.alt + p.vz * dt);
      p.vz -= 46 * dt;
    }

    if (this.mode === "splash") {
      this.camX = Math.sin(this.time * 0.22) * 24;
      this.camY = -10 + Math.cos(this.time * 0.18) * 16;
      this.camAngle = Math.sin(this.time * 0.14) * 0.22;
      this.mirrorActive = false;
      return;
    }

    if (this.mode === "reveal") {
      this.revealTimer += dt;
      this.mirrorActive = true;
      this.eerieMood = Math.min(0.82, this.revealTimer * 0.65);
      this.camX += (-92 - this.camX) * Math.min(1, dt * 4);
      this.camY += (12 - this.camY) * Math.min(1, dt * 4);
      this.camAngle += (-0.16 - this.camAngle) * Math.min(1, dt * 3);

      if (this.revealTimer > 0.72 && !this.yingwuTransformed) {
        this.yingwuTransformed = true;
        this.yingwuFlash = 1.0;
        this.lightning = 0.9;
        this.addShake(5.0, 0.55);
        this.sound.playRevealShock();
        this.spawnBurst(-120, 6, 20, 36, 0.32, 1.0, 0.84, true, 72);
      }
      if (this.revealTimer > 2.05) {
        this.mirrorActive = false;
        this.openDialogue(getRevealDialogue(this.inv.clues.size), () => this.enterCombat());
      }
      return;
    }

    if (this.mode === "combat") {
      this.eerieMood += (0.68 - this.eerieMood) * Math.min(1, dt * 2.5);
      this.camX += (-78 - this.camX) * Math.min(1, dt * 4.5);
      this.camY += (22 - this.camY) * Math.min(1, dt * 4.5);
      this.mirrorActive = this.combatBeamTimer > 0;
      this.aimDirX = -0.98;
      this.aimDirY = -0.16;

      // Subtle rising spirit embers around the Fox Demon (1px fine motes, never obscuring her!)
      if (Math.random() < dt * 7) {
        this.particles.push({
          x: -120 + (Math.random() - 0.5) * 34,
          y: 6 + (Math.random() - 0.5) * 26,
          alt: 6 + Math.random() * 20,
          vx: (Math.random() - 0.5) * 10,
          vy: (Math.random() - 0.5) * 10,
          vz: 12 + Math.random() * 14,
          life: 0,
          maxLife: 0.7,
          r: 0.34,
          g: 1.0,
          b: 0.84,
          size: 1,
          glow: true,
        });
      }
      return;
    }

    if (this.mode === "explore") {
      if (this.keys.has("KeyQ")) this.camAngle -= 1.55 * dt;
      if (this.keys.has("KeyE")) this.camAngle += 1.55 * dt;

      let ix = 0;
      let iy = 0;
      if (this.keys.has("KeyW") || this.keys.has("ArrowUp")) iy -= 1;
      if (this.keys.has("KeyS") || this.keys.has("ArrowDown")) iy += 1;
      if (this.keys.has("KeyA") || this.keys.has("ArrowLeft")) ix -= 1;
      if (this.keys.has("KeyD") || this.keys.has("ArrowRight")) ix += 1;

      this.isMoving = ix !== 0 || iy !== 0;
      if (this.isMoving) {
        this.walkCycle += dt * 9.5;
        const len = Math.hypot(ix, iy);
        ix /= len;
        iy /= len;
        const cosA = Math.cos(this.camAngle);
        const sinA = Math.sin(this.camAngle);
        const wx = ix * cosA + iy * sinA;
        const wy = -ix * sinA + iy * cosA;
        const speed = this.mirrorActive ? 54 : 88;
        const [nx, ny] = resolveMovement(
          this.playerX,
          this.playerY,
          wx * speed * dt,
          wy * speed * dt,
          10,
          this.sceneData.colliders,
          this.sceneData.worldBounds,
        );
        this.playerX = nx;
        this.playerY = ny;
        if (!this.mirrorActive) {
          this.aimDirX = wx;
          this.aimDirY = wy;
          if (Math.abs(ix) > 0.1) this.playerFacingRight = ix > 0;
        }
      }

      this.mirrorActive = this.keys.has("Space") || this.mouseDownRight;
      if (this.mirrorActive) {
        const tmpScene = this.buildRenderScene();
        const [mwX, mwY] = this.renderer.screenToWorld(tmpScene, this.mouseLogicalX, this.mouseLogicalY);
        const dx = mwX - this.playerX;
        const dy = mwY - this.playerY;
        const d = Math.hypot(dx, dy);
        if (d > 6) {
          this.aimDirX = dx / d;
          this.aimDirY = dy / d;
          const [psx] = this.renderer.worldToScreen(tmpScene, this.playerX, this.playerY, 0);
          this.playerFacingRight = this.mouseLogicalX > psx;
        }

        let detecting = false;
        if (this.isPointInMirrorCone(-88, 58)) {
          detecting = true;
          this.wellEyesTimer = 1.6;
          if (!this.inv.wellMirrorScanned) {
            this.inv.wellMirrorScanned = true;
            this.inv.clues.add("well_claw");
            this.sound.playCluePing();
            this.spawnBurst(-88, 58, 12, 16, 0.36, 1.0, 0.82, true, 36);
            this.showToast("古镜扫过水井——漆黑井水里猛地睁开一双青眼！线索已更新");
            this.updateUi();
          }
        }
        if (this.isPointInMirrorCone(-140, -116)) {
          detecting = true;
          if (!this.inv.relicMirrorScanned) {
            this.inv.relicMirrorScanned = true;
            this.inv.clues.add("temple_ash");
            this.sound.playCluePing();
            this.spawnBurst(-140, -116, 12, 16, 0.36, 1.0, 0.82, true, 36);
            this.showToast("古镜照出红绸上的华山山神庙字迹与妖气！线索已更新");
            this.updateUi();
          }
        }
        if (!this.inv.revealed && this.isPointInMirrorCone(-124, 6, 140, 0.85)) {
          detecting = true;
          this.mirrorHoldOnYingwu += dt;
          this.yingwuFlash = 0.35 + 0.25 * Math.sin(this.time * 24);
          if (Math.random() < dt * 14) {
            this.spawnBurst(-124, 6, 16, 2, 0.35, 1.0, 0.82, true, 28);
          }
          if (this.mirrorHoldOnYingwu > 0.65) {
            this.triggerDemonReveal();
          }
        } else {
          this.mirrorHoldOnYingwu = Math.max(0, this.mirrorHoldOnYingwu - dt * 1.5);
        }
        this.sound.setMirrorHum(true, detecting);
      } else {
        this.mirrorHoldOnYingwu = 0;
        this.sound.setMirrorHum(false, false);
      }

      this.camX += (this.playerX - this.camX) * Math.min(1, dt * 6);
      this.camY += (this.playerY - 12 - this.camY) * Math.min(1, dt * 6);

      let best: Hotspot | null = null;
      let bestDist = Infinity;
      for (const h of this.sceneData.hotspots) {
        if (h.id === "yingwu" && this.inv.revealed) continue;
        const d = Math.hypot(h.x - this.playerX, h.y - this.playerY);
        if (d <= h.radius + 14 && d < bestDist) {
          best = h;
          bestDist = d;
        }
      }
      if (best?.id !== this.nearestHotspot?.id) {
        this.nearestHotspot = best;
        this.updateUi();
      }
    } else {
      this.mirrorActive = false;
      this.sound.setMirrorHum(false, false);
    }
  }

  private buildRenderScene(): RenderScene {
    const objects: WorldObject[] = [...this.sceneData.staticObjects];

    // Dynamic West Wing: periodically flashes creepy fox-tail shadow behind paper window before reveal!
    const showWindowFoxShadow =
      !this.inv.revealed && Math.sin(this.time * 1.15) > 0.35;
    objects.push({
      id: "west_wing",
      defId: showWindowFoxShadow ? "west_wing_shadow" : "west_wing",
      x: -176,
      y: 4,
      alt: 0,
      rot: 0,
    });

    // Dynamic Stone Well: eerie jade eyes stare up when scanned with the Ancient Mirror!
    objects.push({
      id: "stone_well",
      defId: this.wellEyesTimer > 0 ? "stone_well_eyes" : "stone_well",
      x: -88,
      y: 58,
      alt: 0,
      rot: 0,
      mirrorReactive: true,
    });

    // HD-2D True-Pixel Characters & Monsters (rendered inside the exact same 3D depth buffer!)
    const actors: ActorSprite[] = [];

    // Wang Du: real 4-frame walk cycle, 4-frame iaido sword slash, and 4-frame mirror exorcism cast!
    let wangSprite = "wangdu_idle";
    let slashOffset = 0;
    if (this.playerAnimTimer > 0 && this.playerAnimKind === "slash") {
      const prog = 1 - this.playerAnimTimer / this.playerAnimDur;
      const f = Math.min(3, Math.floor(prog * 4));
      wangSprite = `wangdu_slash_${f}`;
      slashOffset = Math.sin(prog * Math.PI) * 34;
    } else if (this.playerAnimTimer > 0 && this.playerAnimKind === "mirror") {
      const prog = 1 - this.playerAnimTimer / this.playerAnimDur;
      const f = Math.min(3, Math.floor(prog * 4));
      wangSprite = `wangdu_mirror_${f}`;
    } else if (this.mirrorActive || this.mode === "reveal") {
      const f = this.mirrorHoldTime < 0.12 ? 0 : this.mirrorHoldTime < 0.24 ? 1 : 2;
      wangSprite = `wangdu_mirror_${f}`;
    } else if (this.mode === "combat") {
      wangSprite = "wangdu_mirror_3";
    } else if (this.isMoving && this.mode === "explore") {
      const f = Math.floor(this.walkCycle) % 4;
      wangSprite = `wangdu_walk_${f}`;
    }

    const wangFlipRight = this.mode === "combat" || this.mode === "reveal" ? false : this.playerFacingRight;
    actors.push({
      id: "wangdu",
      spriteId: wangSprite,
      x: this.playerX + this.aimDirX * slashOffset,
      y: this.playerY + this.aimDirY * slashOffset,
      alt: 0,
      flipX: wangFlipRight,
      flash: this.playerFlash,
      shadowRadiusX: 11,
      shadowRadiusY: 5,
    });

    // Host Cheng Xiong
    actors.push({
      id: "chengxiong",
      spriteId: "chengxiong",
      x: 24,
      y: -72,
      alt: 0,
      flipX: false,
      shadowRadiusX: 12,
      shadowRadiusY: 6,
    });

    // Old Servant Chen Bo (stands beside Wang Du in combat if recruited!)
    const chenX = this.mode === "combat" && this.inv.chenBoJoined ? -12 : 118;
    const chenY = this.mode === "combat" && this.inv.chenBoJoined ? 30 : 42;
    actors.push({
      id: "chenbo",
      spriteId: "chenbo",
      x: chenX,
      y: chenY,
      alt: 0,
      flipX: false,
      shadowRadiusX: 12,
      shadowRadiusY: 5,
    });

    // Yingwu (Graceful Tang Maid -> Terrifying True-Pixel Huashan Thousand-Year Fox Demon!)
    const hideYingwu = this.inv.ending === "spare";
    if (!hideYingwu) {
      const trembling =
        this.mode === "reveal" ||
        this.mirrorHoldOnYingwu > 0.05 ||
        (this.combat?.bossStunned ?? false);
      const sx = trembling ? Math.sin(this.time * 48) * 2.0 : 0;
      const sy = trembling ? Math.cos(this.time * 43) * 1.2 : 0;

      if (!this.yingwuTransformed) {
        const yFrame = Math.floor(this.time * 3.4) % 4;
        actors.push({
          id: "yingwu",
          spriteId: `yingwu_human_${yFrame}`,
          x: -124,
          y: 6,
          alt: 0,
          flipX: false,
          mirrorReactive: true,
          flash: this.yingwuFlash,
          spiritGlow: this.mirrorHoldOnYingwu > 0.05 ? 0.65 : 0,
          shakeX: sx,
          shakeY: sy,
          shadowRadiusX: 10,
          shadowRadiusY: 5,
        });
      } else {
        let demonSprite: string;
        let lungeOffset = 0;
        if (this.bossAttackTimer > 0) {
          const prog = 1 - this.bossAttackTimer / this.bossAttackDur;
          const f = Math.min(3, Math.floor(prog * 4));
          demonSprite = `yingwu_demon_attack_${f}`;
          lungeOffset = Math.sin(prog * Math.PI) * 28;
        } else {
          const f = Math.floor(this.time * 5.4) % 4;
          demonSprite = `yingwu_demon_idle_${f}`;
        }
        const bossX = -118 + lungeOffset;
        const bossY = 10 + lungeOffset * 0.16;
        const veiledShimmer = this.combat?.bossVeiled ? 0.52 : 0.0;

        actors.push({
          id: "yingwu_demon",
          spriteId: demonSprite,
          x: bossX,
          y: bossY,
          alt: 0,
          flipX: false,
          mirrorReactive: true,
          flash: Math.max(this.yingwuFlash, this.bossFlash),
          spiritGlow: this.inv.ending === "none" ? veiledShimmer : 0,
          shakeX: sx,
          shakeY: sy,
          shadowRadiusX: 28,
          shadowRadiusY: 11,
        });
      }
    }

    const lights: PointLight[] = [...this.sceneData.baseLights];
    if (this.mode === "combat" && this.inv.chenBoJoined) {
      lights.push({ x: chenX, y: chenY, radius: 78, strength: 0.96, r: 1.16, g: 0.86, b: 0.48 });
    }
    if (this.yingwuTransformed && this.inv.ending === "none") {
      lights.push({ x: -118, y: 10, radius: 112, strength: 1.05, r: 0.34, g: 1.14, b: 0.88 });
    }

    if (this.combat && this.mode === "combat") {
      for (let i = 0; i < this.combat.phantoms; i++) {
        const ang = this.time * 1.4 + i * Math.PI + 0.6;
        const px = -112 + Math.cos(ang) * 26;
        const py = 44 + Math.sin(ang) * 10;
        actors.push({
          id: `phantom_${i}`,
          spriteId: "fox_phantom",
          x: px,
          y: py,
          alt: 2 + Math.sin(this.time * 5 + i) * 2,
          flipX: false,
          spiritGlow: 0.25,
          shadowRadiusX: 16,
          shadowRadiusY: 6,
        });
      }

      if (this.combat.suspendedTurns > 0) {
        objects.push({
          id: "floating_mirror",
          defId: "floating_mirror",
          x: -74,
          y: 14,
          alt: 36 + Math.sin(this.time * 4) * 2.0,
          rot: this.time * 2.2,
        });
        lights.push({ x: -74, y: 14, radius: 124, strength: 1.2, r: 1.28, g: 1.16, b: 0.74 });
      }
    }

    const shakeX = this.shakeTimer > 0 ? Math.round((Math.random() * 2 - 1) * this.shakeAmp) : 0;
    const shakeY = this.shakeTimer > 0 ? Math.round((Math.random() * 2 - 1) * this.shakeAmp) : 0;

    return {
      camera: {
        centerX: this.camX,
        centerY: this.camY,
        angle: this.camAngle,
        squash: this.camSquash,
        zoom: this.camZoom,
        shakeX,
        shakeY,
      },
      time: this.time,
      rain: this.inv.ending === "wine" ? 0.1 : 0.85,
      fog: this.yingwuTransformed && this.inv.ending === "none" ? 0.54 : 0.3,
      lightning: this.lightning,
      windStrength: 0.88,
      windDirX: 0.86,
      windDirY: 0.5,
      focusX: this.playerX,
      focusY: this.playerY,
      darkness: this.inv.ending === "wine" ? 0.3 : 0.86,
      eerieMood: this.eerieMood,
      combatDim: this.mode === "combat" ? 0.2 : 0,
      objects,
      actors,
      lights,
      mirror: {
        active: this.mirrorActive,
        originX: this.playerX + this.aimDirX * 10,
        originY: this.playerY + this.aimDirY * 10,
        dirX: this.aimDirX,
        dirY: this.aimDirY,
        range: 162,
        cosHalfAngle: 0.82,
        intensity: this.mode === "reveal" || this.combatBeamTimer > 0 ? 1.38 : 1.18,
      },
      particles: this.particles,
    };
  }

  private draw(): void {
    this.renderer.render(this.buildRenderScene());
  }

  private exposeAutomationHook(): void {
    (window as unknown as Record<string, unknown>).__GUJING__ = {
      startExplore: () => {
        this.splashEl.classList.add("hidden");
        this.dialogueEl.classList.add("hidden");
        this.mode = "explore";
        this.playerX = -18;
        this.playerY = 58;
        this.camX = -18;
        this.camY = 30;
        this.camAngle = 0.14;
        this.camZoom = 1.0;
        this.time = 1.2; // ensures West Wing haunted fox-tail window shadow is visible!
        this.updateUi();
      },
      demoMirrorSweep: () => {
        this.splashEl.classList.add("hidden");
        this.dialogueEl.classList.add("hidden");
        this.mode = "explore";
        this.playerX = -62;
        this.playerY = 16;
        this.camX = -90;
        this.camY = 16;
        this.camAngle = -0.14;
        this.camZoom = 1.15;
        this.keys.add("Space");
        this.aimDirX = -0.98;
        this.aimDirY = -0.16;
        this.mirrorActive = true;
        this.mirrorHoldTime = 0.5;
        this.wellEyesTimer = 2.0;
        const [sx, sy] = this.renderer.worldToScreen(this.buildRenderScene(), -124, 6, 0);
        this.mouseLogicalX = sx;
        this.mouseLogicalY = sy;
        this.updateUi();
      },
      demoDialogue: () => {
        this.keys.clear();
        this.splashEl.classList.add("hidden");
        this.mode = "explore";
        this.playerX = -94;
        this.playerY = 14;
        this.camX = -100;
        this.camY = 14;
        this.camAngle = -0.1;
        this.camZoom = 1.14;
        this.inv.clues.add("cheng_basin");
        this.inv.clues.add("well_claw");
        this.inv.clues.add("temple_ash");
        this.interactWith("yingwu");
      },
      demoCombat: () => {
        this.keys.clear();
        this.splashEl.classList.add("hidden");
        this.dialogueEl.classList.add("hidden");
        this.inv.clues.add("cheng_basin");
        this.inv.clues.add("chen_tail");
        this.inv.clues.add("well_claw");
        this.inv.hasWine = true;
        this.inv.chenBoJoined = true;
        this.inv.revealed = true;
        this.yingwuTransformed = true;
        this.playerX = -32;
        this.playerY = 18;
        this.camX = -78;
        this.camY = 22;
        this.camZoom = 1.28;
        this.enterCombat();
        this.runCombatAction("suspend_mirror");
        // Showcase Fox Demon's roaring claw strike vs Wang Du's blazing starburst mirror cast!
        this.playerAnimKind = "mirror";
        this.playerAnimDur = 1.0;
        this.playerAnimTimer = 0.42; // Frame 2 = golden starburst!
        this.bossAttackDelay = 0;
        this.bossAttackDur = 1.0;
        this.bossAttackTimer = 0.42; // Frame 2 = ferocious forward claw slash!
        this.combatBeamTimer = 0.8;
        this.bossFlash = 0;
        this.particles = [];
      },
      getStats: () => ({
        mode: this.mode,
        slices: this.renderer.lastSliceCount,
        clues: this.inv.clues.size,
      }),
    };
  }
}

new GujingGame(document.getElementById("app")!);
