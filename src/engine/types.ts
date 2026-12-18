export const LOGICAL_W = 480;
export const LOGICAL_H = 270;

export const ALPHA_EMPTY = 0;
export const ALPHA_SOLID = 255;
export const ALPHA_LAMP = 254;
export const ALPHA_SPIRIT = 253;

export interface ObjectDef {
  id: string;
  width: number;
  height: number;
  pivotX: number;
  pivotY: number;
  sliceStep?: number;
  sway?: number;
  lightScale?: number;
  castsShadow?: boolean;
  slices: Uint8Array[];
}

export interface PackedSlice {
  ax: number;
  ay: number;
  aw: number;
  ah: number;
  ox: number;
  oy: number;
  empty: boolean;
}

export interface PackedObject {
  def: ObjectDef;
  slices: PackedSlice[];
  radius: number;
}

export interface WorldObject {
  id: string;
  defId: string;
  x: number;
  y: number;
  alt: number;
  rot: number;
  flash?: number;
  spiritGlow?: number;
  shakeX?: number;
  shakeY?: number;
  visible?: boolean;
  isCharacter?: boolean;
  mirrorReactive?: boolean;
}

/** HD-2D upright true-pixel character / monster billboard standing inside the 3D depth buffer */
export interface ActorSprite {
  id: string;
  spriteId: string;
  x: number;
  y: number;
  alt: number;
  flipX?: boolean;
  scale?: number;
  flash?: number;
  spiritGlow?: number;
  shakeX?: number;
  shakeY?: number;
  mirrorReactive?: boolean;
  shadowRadiusX?: number;
  shadowRadiusY?: number;
}

export interface ActorSpriteEntry {
  x: number;
  y: number;
  w: number;
  h: number;
  worldScale: number;
  footOffsetY: number;
}

export interface ActorAtlasManifest {
  width: number;
  height: number;
  sprites: Record<string, ActorSpriteEntry>;
}

export interface PointLight {
  x: number;
  y: number;
  radius: number;
  strength: number;
  r: number;
  g: number;
  b: number;
}

export interface MirrorBeam {
  active: boolean;
  originX: number;
  originY: number;
  dirX: number;
  dirY: number;
  range: number;
  cosHalfAngle: number;
  intensity: number;
}

export interface Particle {
  x: number;
  y: number;
  alt: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  r: number;
  g: number;
  b: number;
  size: number;
  glow?: boolean;
}

export interface Camera {
  centerX: number;
  centerY: number;
  angle: number;
  squash: number;
  zoom: number;
  shakeX: number;
  shakeY: number;
}

export interface RenderScene {
  camera: Camera;
  time: number;
  rain: number;
  fog: number;
  lightning: number;
  windStrength: number;
  windDirX: number;
  windDirY: number;
  focusX: number;
  focusY: number;
  darkness: number;
  eerieMood: number;
  combatDim: number;
  objects: WorldObject[];
  actors: ActorSprite[];
  lights: PointLight[];
  mirror: MirrorBeam;
  particles: Particle[];
}
