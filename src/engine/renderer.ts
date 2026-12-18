import type { BuiltAtlas } from "./atlas";
import {
  LOGICAL_H,
  LOGICAL_W,
  type ActorAtlasManifest,
  type RenderScene,
} from "./types";

const MAX_INSTANCES = 55_000;
const FLOATS_PER_INSTANCE = 16;
const MAX_ACTORS = 64;
const FLOATS_PER_ACTOR = 16;
const MAX_PARTICLES = 1024;
const FLOATS_PER_PARTICLE = 8;

const SLICE_VS = `#version 300 es
precision highp float;

uniform vec4 u_view;       // w, h, squash, time
uniform vec4 u_cam;        // cx, cy, cosA, sinA
uniform vec4 u_shake;      // sx, sy, windStrength, zoom
uniform vec4 u_wind;       // dirX, dirY, focusX, focusY

layout(location = 0) in vec4 a_posRot;    // anchorX, anchorY, cosObj, sinObj
layout(location = 1) in vec4 a_liftMisc;  // lift, depth, swayPx, heightInt
layout(location = 2) in vec4 a_rect;      // ax, ay, aw, ah
layout(location = 3) in vec4 a_offFlags;  // ox, oy, flagsBitmask, packedFx

flat out vec4 v_centre;    // cx, cy, cosScreen/zoom, sinScreen/zoom
flat out vec4 v_rect;      // ax, ay, aw, ah
flat out vec4 v_misc;      // ox, oy, heightInt, flags
flat out vec4 v_fx;        // flash, spiritGlow, lift, hidesFocus

vec2 worldToScreen(vec2 at) {
  float zoom = u_shake.w;
  vec2 rel = (at - u_cam.xy) * zoom;
  vec2 turned = vec2(
    rel.x * u_cam.z - rel.y * u_cam.w,
    rel.x * u_cam.w + rel.y * u_cam.z
  );
  return floor(vec2(turned.x + u_view.x * 0.5, turned.y * u_view.z + u_view.y * 0.5) + 0.5) + u_shake.xy;
}

void main() {
  float squash = u_view.z;
  float t = u_view.w;
  float zoom = u_shake.w;
  int flags = int(a_offFlags.z + 0.5);
  bool isShadow = (flags & 1) != 0;
  bool isChar = (flags & 2) != 0;

  vec2 anchor = worldToScreen(a_posRot.xy);
  float lift = a_liftMisc.x * zoom;

  float cObj = a_posRot.z;
  float sObj = a_posRot.w;
  float cScr = cObj * u_cam.z - sObj * u_cam.w;
  float sScr = sObj * u_cam.z + cObj * u_cam.w;

  vec2 c = anchor;
  if (isShadow) {
    c += vec2(lift * 0.5 + 2.0, lift * 0.22 + 1.0);
  } else {
    c.y -= lift;
  }

  float sway = a_liftMisc.z;
  if (sway > 0.01 && !isShadow) {
    vec2 wdir = u_wind.xy;
    float along = dot(a_posRot.xy, wdir);
    float across = dot(a_posRot.xy, vec2(-wdir.y, wdir.x));
    float u = (along - t * 44.0) / 135.0;
    float v = across / 135.0;
    float gust = 0.52 + 0.30 * sin(6.2832 * (u + 0.14 * sin(3.4 * v)))
                      + 0.18 * sin(6.2832 * (2.1 * u + 0.5 * v) + 1.4);
    float flutter = 0.14 * sin(t * 5.2 + dot(a_posRot.xy, vec2(0.29, 0.53)));
    vec2 lean = wdir * u_shake.z * (gust + flutter);
    vec2 leanScr = vec2(
      lean.x * u_cam.z - lean.y * u_cam.w,
      (lean.x * u_cam.w + lean.y * u_cam.z) * squash
    );
    c += floor(leanScr * sway * zoom + 0.5);
  }

  float hidesFocus = 0.0;
  if (!isShadow && !isChar && lift > 14.0 * zoom) {
    vec2 focusScr = worldToScreen(u_wind.zw);
    vec2 bodyMid = focusScr - vec2(0.0, 18.0 * zoom);
    float reach = max(a_rect.z, a_rect.w) * 0.85 * zoom + 24.0 * zoom;
    vec2 diff = c - bodyMid;
    if (dot(diff, diff) < reach * reach) {
      hidesFocus = 1.0;
    }
  }

  vec2 lo = a_offFlags.xy - 1.0;
  vec2 hi = a_offFlags.xy + a_rect.zw + 1.0;
  vec2 corner = vec2(float(gl_VertexID & 1), float((gl_VertexID >> 1) & 1));
  vec2 r = mix(lo, hi, corner) * zoom;
  vec2 s = c + vec2(r.x * cScr - r.y * sScr, (r.x * sScr + r.y * cScr) * squash);

  float ndcX = s.x / u_view.x * 2.0 - 1.0;
  float ndcY = 1.0 - s.y / u_view.y * 2.0;
  gl_Position = vec4(ndcX, ndcY, a_liftMisc.y * 2.0 - 1.0, 1.0);

  v_centre = vec4(c, cScr / zoom, sScr / zoom);
  v_rect = a_rect;
  v_misc = vec4(a_offFlags.xy, a_liftMisc.w, a_offFlags.z);
  float packedFx = a_offFlags.w;
  float flash = fract(packedFx);
  float spirit = floor(packedFx) / 100.0;
  v_fx = vec4(flash, spirit, lift, hidesFocus);
}
`;

const SLICE_FS = `#version 300 es
precision highp float;

uniform sampler2D u_atlas;
uniform vec4 u_view;
uniform vec4 u_cam;
uniform vec4 u_shake;
uniform vec4 u_wind;

flat in vec4 v_centre;
flat in vec4 v_rect;
flat in vec4 v_misc;
flat in vec4 v_fx;

layout(location = 0) out vec4 o_color;
layout(location = 1) out vec4 o_info;

vec2 worldToScreen(vec2 at) {
  float zoom = u_shake.w;
  vec2 rel = (at - u_cam.xy) * zoom;
  vec2 turned = vec2(
    rel.x * u_cam.z - rel.y * u_cam.w,
    rel.x * u_cam.w + rel.y * u_cam.z
  );
  return floor(vec2(turned.x + u_view.x * 0.5, turned.y * u_view.z + u_view.y * 0.5) + 0.5) + u_shake.xy;
}

void main() {
  vec2 screenPx = vec2(gl_FragCoord.x, u_view.y - gl_FragCoord.y);
  vec2 e = screenPx - v_centre.xy;
  float ey = e.y / u_view.z;
  vec2 localF = vec2(
    e.x * v_centre.z + ey * v_centre.w,
    -e.x * v_centre.w + ey * v_centre.z
  );
  ivec2 local = ivec2(floor(localF)) - ivec2(floor(v_misc.xy + 0.5));
  ivec2 rSize = ivec2(floor(v_rect.zw + 0.5));
  if (local.x < 0 || local.y < 0 || local.x >= rSize.x || local.y >= rSize.y) discard;

  ivec2 atlasCoord = ivec2(floor(v_rect.xy + 0.5)) + local;
  vec4 texel = texelFetch(u_atlas, atlasCoord, 0);
  int alphaCode = int(texel.a * 255.0 + 0.5);
  if (alphaCode == 0) discard;

  if (v_fx.w > 0.5) {
    float zoom = u_shake.w;
    vec2 feet = worldToScreen(u_wind.zw);
    float up = feet.y - screenPx.y;
    if (v_fx.z > up + 4.0 * zoom) {
      vec2 d = (screenPx - (feet - vec2(0.0, 18.0 * zoom))) / (vec2(18.0, 26.0) * zoom);
      float far = dot(d, d);
      if (far < 1.0) {
        ivec2 px = ivec2(screenPx);
        bool keep = ((px.x + px.y) & 1) == 0 && (far > 0.52 || (px.y & 1) == 0);
        if (!keep) discard;
      }
    }
  }

  int flags = int(v_misc.w + 0.5);
  bool isShadow = (flags & 1) != 0;
  if (isShadow) {
    o_color = vec4(0.0, 0.0, 0.0, 1.0);
    o_info = vec4(0.0, 8.0 / 255.0, 0.0, 0.0);
    return;
  }

  int infoFlags = 16; // OBJECT
  int lightScale = (flags >> 2) & 3;
  infoFlags |= lightScale;
  if (alphaCode == 254) infoFlags |= 4;
  else if (alphaCode == 253) infoFlags |= 32;
  if ((flags & 16) != 0) infoFlags |= 64;

  o_color = vec4(texel.rgb, 1.0);
  float hNorm = clamp(v_misc.z / 255.0, 0.0, 1.0);
  o_info = vec4(hNorm, float(infoFlags) / 255.0, v_fx.x, v_fx.y);
}
`;

// HD-2D Upright True-Pixel Billboard Sprite Pass (Octopath / Susuki depth-matched!)
const ACTOR_VS = `#version 300 es
precision highp float;

uniform vec4 u_view;   // w, h, squash, time
uniform vec4 u_cam;    // cx, cy, cosA, sinA
uniform vec4 u_shake;  // sx, sy, 0, zoom

layout(location = 0) in vec4 a_world;   // x, y, alt, scale
layout(location = 1) in vec4 a_rect;    // ax, ay, aw, ah
layout(location = 2) in vec4 a_size;    // drawW, drawH, flipX(0/1), isShadow(0/1)
layout(location = 3) in vec4 a_fx;      // flash, spiritGlow, mirrorReactive, footOffset

out vec2 v_uv;
flat out vec4 v_rect;
flat out vec4 v_fx;     // flash, spiritGlow, mirrorReactive, isShadow
flat out vec4 v_meta;   // alt, drawH, flipX, 0

void main() {
  float zoom = u_shake.w;
  vec2 rel = (a_world.xy - u_cam.xy) * zoom;
  vec2 turned = vec2(
    rel.x * u_cam.z - rel.y * u_cam.w,
    rel.x * u_cam.w + rel.y * u_cam.z
  );
  vec2 footScr = floor(vec2(turned.x + u_view.x * 0.5, turned.y * u_view.z + u_view.y * 0.5) + 0.5) + u_shake.xy;

  vec2 corner = vec2(float(gl_VertexID & 1), float((gl_VertexID >> 1) & 1));
  float drawW = a_size.x * a_world.w * zoom;
  float drawH = a_size.y * a_world.w * zoom;
  bool isShadow = a_size.w > 0.5;

  vec2 s;
  if (isShadow) {
    // Flat elliptical ground shadow under feet
    s = footScr + vec2((corner.x - 0.5) * drawW, (corner.y - 0.5) * drawH);
    gl_Position = vec4(s.x / u_view.x * 2.0 - 1.0, 1.0 - s.y / u_view.y * 2.0, 0.9994 * 2.0 - 1.0, 1.0);
  } else {
    float footLift = a_world.z * zoom;
    // corner.y = 0 is top of sprite, corner.y = 1 is feet
    s = vec2(
      footScr.x + (corner.x - 0.5) * drawW,
      footScr.y - footLift + a_fx.w * zoom - (1.0 - corner.y) * drawH
    );
    gl_Position = vec4(s.x / u_view.x * 2.0 - 1.0, 1.0 - s.y / u_view.y * 2.0, 0.0, 1.0);
  }

  v_uv = corner;
  v_rect = a_rect;
  v_fx = vec4(a_fx.xyz, a_size.w);
  v_meta = vec4(a_world.z, a_size.y * a_world.w, a_size.z, 0.0);
}
`;

const ACTOR_FS = `#version 300 es
precision highp float;

uniform sampler2D u_actorAtlas;

in vec2 v_uv;
flat in vec4 v_rect;
flat in vec4 v_fx;
flat in vec4 v_meta;

layout(location = 0) out vec4 o_color;
layout(location = 1) out vec4 o_info;

void main() {
  bool isShadow = v_fx.w > 0.5;
  if (isShadow) {
    vec2 d = (v_uv - 0.5) * 2.0;
    if (dot(d, d) > 1.0) discard;
    gl_FragDepth = 0.9994;
    o_color = vec4(0.0, 0.0, 0.0, 1.0);
    o_info = vec4(0.0, 8.0 / 255.0, 0.0, 0.0);
    return;
  }

  float u = v_meta.z > 0.5 ? (1.0 - v_uv.x) : v_uv.x;
  float v = v_uv.y;
  ivec2 px = ivec2(floor(v_rect.xy + vec2(u, v) * v_rect.zw));
  vec4 texel = texelFetch(u_actorAtlas, px, 0);
  if (texel.a < 0.5) discard;

  // Exact orthographic sprite-stack equivalent lift at this upright pixel!
  float pyAboveFeet = (1.0 - v) * v_meta.y;
  float lift = v_meta.x + pyAboveFeet;
  gl_FragDepth = 1.0 - clamp((lift + 1.0) / 512.0, 0.0, 0.998);

  // Auto-detect emissive spirit eyes/fire and warm lantern/mirror glow pixels!
  int infoFlags = 16 | 128; // OBJECT | PRELIT_SPRITE (preserve handcrafted pixel shading!)
  if (texel.g > 0.78 && texel.b > 0.68 && (texel.g - texel.r) > 0.24) {
    infoFlags |= 32; // SPIRIT (blazing jade-cyan demon eyes & tail flames!)
  } else if (texel.r > 0.94 && texel.g > 0.72 && texel.b < 0.44) {
    infoFlags |= 4;  // LAMP (warm glowing amber lantern!)
  } else if (texel.r > 0.97 && texel.g > 0.93 && texel.b > 0.70) {
    infoFlags |= 4;  // LAMP (blazing golden-white ancient mirror starburst core!)
  }
  if (v_fx.z > 0.5) infoFlags |= 64; // MIRROR REACTIVE

  o_color = vec4(texel.rgb, 1.0);
  float hNorm = clamp((lift + 1.0) / 255.0, 0.0, 1.0);
  o_info = vec4(hNorm, float(infoFlags) / 255.0, v_fx.x, v_fx.y);
}
`;

const PARTICLE_VS = `#version 300 es
precision highp float;

uniform vec4 u_view;
uniform vec4 u_cam;
uniform vec4 u_shake;

layout(location = 0) in vec4 a_pPos;
layout(location = 1) in vec4 a_pCol;

flat out vec4 v_col;

void main() {
  float zoom = u_shake.w;
  vec2 rel = (a_pPos.xy - u_cam.xy) * zoom;
  vec2 turned = vec2(
    rel.x * u_cam.z - rel.y * u_cam.w,
    rel.x * u_cam.w + rel.y * u_cam.z
  );
  vec2 anchor = floor(vec2(turned.x + u_view.x * 0.5, turned.y * u_view.z + u_view.y * 0.5) + 0.5) + u_shake.xy;
  anchor.y -= floor(a_pPos.z * zoom + 0.5);

  vec2 corner = vec2(float(gl_VertexID & 1), float((gl_VertexID >> 1) & 1)) - 0.5;
  vec2 s = anchor + corner * a_pPos.w;
  float depth = 1.0 - clamp((a_pPos.z + 1.0) / 512.0, 0.001, 0.998);

  gl_Position = vec4(s.x / u_view.x * 2.0 - 1.0, 1.0 - s.y / u_view.y * 2.0, depth * 2.0 - 1.0, 1.0);
  v_col = a_pCol;
}
`;

const PARTICLE_FS = `#version 300 es
precision highp float;

flat in vec4 v_col;

layout(location = 0) out vec4 o_color;
layout(location = 1) out vec4 o_info;

void main() {
  o_color = vec4(v_col.rgb, 1.0);
  int flags = 16 | 128;
  if (v_col.a > 1.5) flags |= 32;
  else if (v_col.a > 0.5) flags |= 4;
  o_info = vec4(0.15, float(flags) / 255.0, 0.0, 0.0);
}
`;

const LIGHT_VS = `#version 300 es
precision highp float;
void main() {
  float x = float((gl_VertexID & 1) * 4 - 1);
  float y = float((gl_VertexID >> 1) * 4 - 1);
  gl_Position = vec4(x, y, 0.0, 1.0);
}
`;

const LIGHT_FS = `#version 300 es
precision highp float;

uniform sampler2D u_colorTex;
uniform sampler2D u_infoTex;
uniform vec4 u_view;
uniform vec4 u_cam;
uniform vec4 u_shake;
uniform vec4 u_mood;
uniform vec4 u_extra;
uniform vec4 u_lights[16];
uniform vec4 u_lightCols[16];
uniform vec4 u_mirrorPos;
uniform vec4 u_mirrorParam;

out vec4 fragColor;

float hash2(ivec2 p) {
  uint h = (uint(p.x) * 0x9E3779B1u) ^ (uint(p.y) * 0x85EBCA77u);
  h ^= h >> 15u;
  h *= 0x2C1B3C6Du;
  h ^= h >> 12u;
  h *= 0x297A2D39u;
  h ^= h >> 15u;
  return float(h & 0xFFFFu) / 65535.0;
}

float vnoise(vec2 p, float cell) {
  vec2 q = p / cell;
  vec2 i = floor(q);
  vec2 f = q - i;
  vec2 u = f * f * (3.0 - 2.0 * f);
  ivec2 n = ivec2(i);
  return mix(
    mix(hash2(n), hash2(n + ivec2(1, 0)), u.x),
    mix(hash2(n + ivec2(0, 1)), hash2(n + ivec2(1, 1)), u.x),
    u.y
  );
}

float bayer4(ivec2 p) {
  uint x = uint(p.x + 8192);
  uint y = uint(p.y + 8192);
  uint one = ((x ^ y) & 1u) * 2u + (y & 1u);
  uint two = (((x ^ y) >> 1u) & 1u) * 2u + ((y >> 1u) & 1u);
  return (float(one * 4u + two) + 0.5) / 16.0;
}

vec4 fetchInfo(ivec2 p) {
  if (p.x < 0 || p.y < 0 || p.x >= int(u_view.x) || p.y >= int(u_view.y)) return vec4(0.0);
  return texelFetch(u_infoTex, p, 0);
}

vec3 fetchColor(ivec2 p) {
  if (p.x < 0 || p.y < 0 || p.x >= int(u_view.x) || p.y >= int(u_view.y)) return vec3(0.0);
  return texelFetch(u_colorTex, p, 0).rgb;
}

int flagsOf(vec4 info) { return int(info.g * 255.0 + 0.5); }
int heightOf(vec4 info) { return int(info.r * 255.0 + 0.5); }

vec2 screenToWorld(vec2 screenTopDown) {
  float zoom = u_extra.x;
  vec2 r = vec2(
    screenTopDown.x - u_view.x * 0.5 - u_shake.x,
    (screenTopDown.y - u_view.y * 0.5 - u_shake.y) / u_view.z
  ) / zoom;
  return floor(u_cam.xy + vec2(
    r.x * u_cam.z + r.y * u_cam.w,
    -r.x * u_cam.w + r.y * u_cam.z
  ));
}

vec4 groundSample(vec2 w, float t, float rain) {
  float speck = hash2(ivec2(w));
  float n = vnoise(w, 24.0);
  float nBig = vnoise(w + vec2(91.0, 37.0), 74.0);
  float puddleNoise = vnoise(w + vec2(17.0, 63.0), 26.0);

  bool inCourtyard = abs(w.x) <= 218.0 && w.y >= -162.0 && w.y <= 156.0;
  bool inMainHall = abs(w.x) <= 108.0 && w.y >= -156.0 && w.y <= -94.0;
  bool inVeranda = (abs(w.x) <= 132.0 && w.y >= -94.0 && w.y <= -68.0)
                || (w.x >= -214.0 && w.x <= -136.0 && w.y >= -64.0 && w.y <= 76.0)
                || (w.x >= 136.0 && w.x <= 214.0 && w.y >= -64.0 && w.y <= 76.0);

  bool onStonePath = (abs(w.x) <= 30.0 && w.y >= -70.0 && w.y <= 240.0)
                  || (abs(w.y - 4.0) <= 22.0 && abs(w.x) <= 142.0)
                  || (abs(w.x) <= 78.0 && w.y >= -70.0 && w.y <= -38.0);

  if (inMainHall) {
    int py = int(w.y + 1024.0);
    bool seam = (py % 7 == 0);
    vec3 wood = seam ? vec3(44.0, 31.0, 24.0) : vec3(74.0, 54.0, 40.0);
    return vec4(wood + (speck - 0.5) * 7.0, 0.05);
  }

  if (inVeranda) {
    int px = int(w.x + 1024.0);
    int py = int(w.y + 1024.0);
    bool seam = (w.y <= -70.0) ? (py % 6 == 0) : (px % 6 == 0);
    vec3 plank = seam ? vec3(44.0, 34.0, 29.0) : vec3(78.0, 60.0, 46.0);
    bool curb = (abs(w.y + 70.0) < 3.0) || (abs(abs(w.x) - 140.0) < 3.0);
    if (curb) return vec4(vec3(84.0, 92.0, 102.0) + (speck - 0.5) * 8.0, 0.25);
    return vec4(plank + (speck - 0.5) * 7.0, 0.12);
  }

  if (onStonePath) {
    int gx = int(w.x + 1024.0);
    int gy = int(w.y + 1024.0);
    int row = gy / 14;
    int sx = (gx + (row & 1) * 9) % 18;
    int sy = gy % 14;
    bool mortar = (sx == 0 || sy == 0);
    bool border = abs(abs(w.x) - 29.0) < 2.0 && abs(w.y - 4.0) > 21.0 && w.y > -38.0;
    float tileVar = hash2(ivec2((gx + (row & 1) * 9) / 18, row));
    vec3 col = mortar
      ? vec3(28.0, 36.0, 46.0)
      : (border ? vec3(76.0, 86.0, 98.0) : mix(vec3(54.0, 66.0, 80.0), vec3(74.0, 86.0, 100.0), tileVar));
    if (mortar && n > 0.62) col = vec3(38.0, 58.0, 48.0);
    float wet = 0.0;
    if (!mortar && puddleNoise > 0.62 && rain > 0.1) {
      wet = smoothstep(0.62, 0.78, puddleNoise);
      float ripple = sin(t * 7.5 + w.x * 0.45 + w.y * 0.35);
      col = mix(col, vec3(76.0, 104.0, 126.0), wet * 0.48);
      if (ripple > 0.88 && speck > 0.7) col += vec3(32.0, 42.0, 54.0);
    }
    return vec4(col, wet);
  }

  if (inCourtyard) {
    float treeDist = length(w - vec2(-104.0, -68.0));
    if (treeDist < 54.0 && speck > 0.86) return vec4(vec3(68.0, 84.0, 46.0), 0.1);
    float wellDist = length(w - vec2(-88.0, 58.0));
    if (wellDist < 36.0 && n > 0.38) return vec4(vec3(54.0, 78.0, 98.0), 0.75);
    float moss = vnoise(w + vec2(211.0, 44.0), 18.0);
    if (moss > 0.50) {
      vec3 g = (n > 0.54) ? vec3(44.0, 72.0, 54.0) : vec3(32.0, 56.0, 44.0);
      return vec4(g + (speck - 0.5) * 10.0, 0.12);
    }
    vec3 earth = mix(vec3(48.0, 48.0, 46.0), vec3(66.0, 60.0, 52.0), n);
    if (speck > 0.92) earth += vec3(14.0, 12.0, 10.0);
    float wet = puddleNoise > 0.68 ? 0.45 : 0.08;
    return vec4(earth, wet);
  }

  float hill = nBig * 0.6 + n * 0.4;
  if (hill > 0.52) return vec4((speck > 0.5 ? vec3(28.0, 48.0, 40.0) : vec3(22.0, 38.0, 34.0)), 0.05);
  return vec4(mix(vec3(32.0, 36.0, 42.0), vec3(46.0, 46.0, 44.0), hill) + (speck - 0.5) * 8.0, 0.12);
}

void main() {
  ivec2 fbPx = ivec2(gl_FragCoord.xy);
  vec2 topPx = vec2(gl_FragCoord.x, u_view.y - gl_FragCoord.y);

  vec4 info = fetchInfo(fbPx);
  int flags = flagsOf(info);
  bool isObj = (flags & 16) != 0;
  bool isLamp = (flags & 4) != 0;
  bool isSpirit = (flags & 32) != 0;
  bool isShadow = (flags & 8) != 0;
  bool isMirrorReactive = (flags & 64) != 0;
  bool isPrelitSprite = (flags & 128) != 0;
  int h = heightOf(info);
  float flash = info.b;
  float spiritShimmer = info.a;

  vec3 baseCol = fetchColor(fbPx) * 255.0;
  bool outline = false;

  if (isObj) {
    if (!isLamp && !isSpirit && !isPrelitSprite) {
      int k = max(1, flags & 3);
      float f = 1.0;
      if (heightOf(fetchInfo(fbPx + ivec2(0, 1))) > h) f *= 0.84;
      int toward = heightOf(fetchInfo(fbPx + ivec2(-2 * k, 0)));
      int away = heightOf(fetchInfo(fbPx + ivec2(2 * k, 0)));
      if (toward >= h + 2 * k) f *= 0.72;
      else if (toward < h - k) f *= 1.22;
      if (away < h - k && toward >= h - k) f *= 0.86;
      if (heightOf(fetchInfo(fbPx + ivec2(0, 3 * k))) > h + 3 * k) f *= 0.82;
      baseCol = clamp(baseCol * f * vec3(0.95, 0.99, 1.05), 0.0, 255.0);
    }
  } else {
    // 1px dark outline around 3D sprite-stacked objects (HD-2D sprites already carry their own crisp dark pixel outline)
    int fL = flagsOf(fetchInfo(fbPx + ivec2(-1, 0)));
    int fR = flagsOf(fetchInfo(fbPx + ivec2(1, 0)));
    int fU = flagsOf(fetchInfo(fbPx + ivec2(0, 1)));
    int fD = flagsOf(fetchInfo(fbPx + ivec2(0, -1)));
    bool nL = (fL & 16) != 0 && (fL & 128) == 0;
    bool nR = (fR & 16) != 0 && (fR & 128) == 0;
    bool nU = (fU & 16) != 0 && (fU & 128) == 0;
    bool nD = (fD & 16) != 0 && (fD & 128) == 0;
    outline = nL || nR || nU || nD;
  }

  float zoom = u_extra.x;
  vec2 groundScreen = topPx + vec2(0.0, isObj ? float(h) * zoom : 0.0);
  vec2 worldPos = screenToWorld(groundScreen);
  vec2 floorWorldPos = screenToWorld(topPx);
  float dither = bayer4(ivec2(floorWorldPos));

  vec3 col;
  float wetness = 0.0;
  if (isObj) {
    col = baseCol;
  } else if (outline) {
    col = vec3(9.0, 13.0, 21.0);
  } else {
    vec4 gs = groundSample(floorWorldPos, u_view.w, u_shake.z);
    col = gs.rgb;
    wetness = gs.a;
    if (isShadow) col *= 0.54;
  }

  vec3 haloWarm = vec3(0.0);
  vec3 haloSpirit = vec3(0.0);
  for (int dy = -4; dy <= 4; dy += 2) {
    for (int dx = -4; dx <= 4; dx += 2) {
      if (dx == 0 && dy == 0) continue;
      vec4 ni = fetchInfo(fbPx + ivec2(dx, dy));
      int nf = flagsOf(ni);
      if ((nf & 4) != 0) {
        float dist = length(vec2(float(dx), float(dy)));
        float w = max(0.0, 1.0 - dist / 5.5);
        haloWarm += fetchColor(fbPx + ivec2(dx, dy)) * 255.0 * (w * w * 0.22);
      } else if ((nf & 32) != 0) {
        float dist = length(vec2(float(dx), float(dy)));
        float w = max(0.0, 1.0 - dist / 5.5);
        haloSpirit += fetchColor(fbPx + ivec2(dx, dy)) * 255.0 * (w * w * 0.24);
      }
    }
  }

  float dark = u_mood.x;
  float eerie = u_mood.y;
  float lightning = u_extra.y;
  // HD-2D actors keep slightly higher base readability at night so characters & monsters pop cleanly!
  float effectiveDark = isPrelitSprite ? dark * 0.62 : dark;
  vec3 nightMul = mix(vec3(1.0), vec3(0.30, 0.40, 0.58), effectiveDark);
  vec3 nightAdd = mix(vec3(0.0), vec3(3.0, 9.0, 19.0), effectiveDark);
  if (eerie > 0.01) {
    nightMul = mix(nightMul, vec3(0.24, 0.46, 0.48), eerie * (isPrelitSprite ? 0.35 : 0.65));
    nightAdd += vec3(0.0, 9.0, 12.0) * eerie;
  }
  if (lightning > 0.01) {
    nightMul = mix(nightMul, vec3(0.95, 1.05, 1.25), lightning * 0.72);
    nightAdd += vec3(38.0, 48.0, 68.0) * lightning;
  }

  vec3 plainCol = col;
  if (!isLamp && !isSpirit) {
    col = col * nightMul + nightAdd;
  }

  int lightCount = int(u_mood.w + 0.5);
  vec3 lightTint = vec3(0.0);
  float lightShare = 0.0;
  vec3 puddleReflect = vec3(0.0);
  for (int i = 0; i < 16; i++) {
    if (i >= lightCount) break;
    vec4 l = u_lights[i];
    float dist = length(worldPos - l.xy) / max(l.z, 1.0);
    if (dist < 1.0) {
      float falloff = (1.0 - dist) * (1.0 - dist) * l.w;
      float steps = 5.0;
      float stepped = floor(falloff * steps + (dither - 0.5) * 0.82 + 0.2) / steps;
      stepped = clamp(stepped, 0.0, 1.0);
      lightTint += u_lightCols[i].rgb * stepped;
      lightShare += stepped;
      if (wetness > 0.15 && !isObj) {
        float shimmer = 0.65 + 0.35 * sin(u_view.w * 5.0 + floorWorldPos.x * 0.4 + floorWorldPos.y * 0.6);
        puddleReflect += u_lightCols[i].rgb * falloff * wetness * shimmer * 95.0;
      }
    }
  }
  if (lightShare > 0.001 && !isLamp && !isSpirit) {
    float a = min(lightShare, 1.0);
    vec3 avgTint = lightTint / lightShare;
    col = mix(col, plainCol * avgTint * 1.18, a);
  }
  col += puddleReflect;

  // REAL-TIME ANCIENT MIRROR GOLDEN-WHITE FAN BEAM
  float inMirrorCone = 0.0;
  if (u_mirrorParam.x > 0.5) {
    vec2 toPx = worldPos - u_mirrorPos.xy;
    float dist = length(toPx);
    float range = u_mirrorParam.y;
    if (dist < range) {
      vec2 dir = dist > 0.5 ? (toPx / dist) : u_mirrorPos.zw;
      float angDot = dot(dir, u_mirrorPos.zw);
      float edge = smoothstep(u_mirrorParam.z - 0.06, u_mirrorParam.z + 0.05, angDot);
      float nearSelf = clamp(1.0 - dist / 28.0, 0.0, 1.0);
      float radial = clamp(1.0 - dist / range, 0.0, 1.0);
      float coneRaw = max(edge * radial * (0.48 + 0.52 * radial), nearSelf * 0.9) * u_mirrorParam.w;
      float coneStep = floor(coneRaw * 6.0 + (dither - 0.5) * 0.78) / 6.0;
      inMirrorCone = clamp(coneStep, 0.0, 1.0);
      if (inMirrorCone > 0.01) {
        vec3 mirrorGold = mix(vec3(1.18, 1.08, 0.80), vec3(1.48, 1.38, 1.12), inMirrorCone);
        vec3 litByMirror = plainCol * mirrorGold + vec3(52.0, 44.0, 18.0) * inMirrorCone;
        col = mix(col, litByMirror, clamp(inMirrorCone * 0.92, 0.0, 1.0));
      }
    }
  }

  if ((isMirrorReactive && inMirrorCone > 0.16) || spiritShimmer > 0.05) {
    float pulse = 0.55 + 0.45 * sin(u_view.w * 14.0 + topPx.y * 0.32);
    float react = max(inMirrorCone * (isMirrorReactive ? 1.0 : 0.0), spiritShimmer);
    col = mix(col, vec3(74.0, 255.0, 212.0), clamp(react * 0.42 * pulse, 0.0, 0.58));
  }

  if (!isLamp) col += haloWarm * 0.82;
  if (!isSpirit) col += haloSpirit * 0.78;

  float fogAmt = u_shake.w;
  if (fogAmt > 0.01) {
    float t = u_view.w;
    vec2 fw = floorWorldPos - vec2(t * 9.0, t * 3.0);
    float fn = vnoise(fw, 88.0) * 0.65 + vnoise(fw + vec2(t * 6.0, 19.0), 34.0) * 0.35;
    float fa = fogAmt * (0.10 + 0.58 * fn);
    fa = floor(clamp(fa, 0.0, 0.46) * 6.0 + dither * 0.85) / 6.0;
    vec3 mistCol = mix(vec3(34.0, 50.0, 66.0), vec3(28.0, 68.0, 66.0), eerie);
    col = mix(col, mistCol, (isLamp || isPrelitSprite) ? fa * 0.25 : fa);
  }

  float rain = u_shake.z;
  if (rain > 0.01) {
    float t = u_view.w;
    vec2 camOff = vec2(
      u_cam.x * u_cam.z - u_cam.y * u_cam.w,
      (u_cam.x * u_cam.w + u_cam.y * u_cam.z) * u_view.z
    ) * zoom;
    vec2 rs = topPx + floor(camOff);
    int colIdx = int(floor(rs.x + rs.y * 0.25));
    float hcol = hash2(ivec2(colIdx, 29));
    float fall = (rs.y - t * (260.0 + 130.0 * hcol)) / 108.0 + hcol * 11.0;
    int dropId = int(floor(fall));
    float streakLen = (6.0 + 5.0 * hcol) / 108.0;
    if (fract(fall) < streakLen && hash2(ivec2(colIdx, dropId)) < 0.025 + 0.13 * rain) {
      vec3 rainCol = inMirrorCone > 0.2 ? vec3(255.0, 240.0, 190.0) : vec3(156.0, 186.0, 214.0);
      col = mix(col, rainCol, inMirrorCone > 0.2 ? 0.55 : 0.30);
    } else if (!isObj && !outline) {
      int beat = int(floor(t * 10.0));
      ivec2 cell = ivec2(floor(floorWorldPos / 4.0));
      if (hash2(cell + ivec2(beat * 131, beat * 57)) > 1.0 - 0.01 * rain) {
        col = mix(col, vec3(172.0, 204.0, 228.0), 0.42);
      }
    }
  }

  if (isObj && flash > 0.01) {
    col = mix(col, vec3(255.0, 252.0, 236.0), clamp(flash, 0.0, 1.0));
  }

  vec2 uv = topPx / u_view.xy;
  float vig = dot(uv - 0.5, uv - 0.5);
  col *= (1.0 - vig * (0.42 + 0.40 * u_mood.z));
  col *= (1.0 - u_mood.z * 0.14);

  fragColor = vec4(clamp(col / 255.0, 0.0, 1.0), 1.0);
}
`;

const BLIT_VS = `#version 300 es
precision highp float;
out vec2 v_uv;
void main() {
  vec2 pos = vec2(float((gl_VertexID & 1) * 4 - 1), float((gl_VertexID >> 1) * 4 - 1));
  v_uv = pos * 0.5 + 0.5;
  gl_Position = vec4(pos, 0.0, 1.0);
}
`;

const BLIT_FS = `#version 300 es
precision highp float;
uniform sampler2D u_tex;
in vec2 v_uv;
out vec4 fragColor;
void main() {
  fragColor = texture(u_tex, v_uv);
}
`;

function compileShader(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader {
  const shader = gl.createShader(type)!;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const info = gl.getShaderInfoLog(shader);
    gl.deleteShader(shader);
    throw new Error(`Shader compile failed:\n${info}`);
  }
  return shader;
}

function linkProgram(gl: WebGL2RenderingContext, vsSrc: string, fsSrc: string): WebGLProgram {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vsSrc);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSrc);
  const prog = gl.createProgram()!;
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    const info = gl.getProgramInfoLog(prog);
    gl.deleteProgram(prog);
    throw new Error(`Program link failed:\n${info}`);
  }
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  return prog;
}

function createNearestTexture(
  gl: WebGL2RenderingContext,
  width: number,
  height: number,
  data: Uint8Array | null = null,
): WebGLTexture {
  const tex = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
  return tex;
}

export class SpriteStackRenderer {
  readonly gl: WebGL2RenderingContext;
  readonly atlas: BuiltAtlas;
  readonly canvas: HTMLCanvasElement;

  private sliceProg: WebGLProgram;
  private actorProg: WebGLProgram;
  private particleProg: WebGLProgram;
  private lightProg: WebGLProgram;
  private blitProg: WebGLProgram;

  private atlasTex: WebGLTexture;
  private actorTex: WebGLTexture | null = null;
  private actorManifest: ActorAtlasManifest | null = null;

  private gbufFbo: WebGLFramebuffer;
  private colorTex: WebGLTexture;
  private infoTex: WebGLTexture;
  private depthRb: WebGLRenderbuffer;

  private litFbo: WebGLFramebuffer;
  private litTex: WebGLTexture;

  private sliceVao: WebGLVertexArrayObject;
  private instanceBuf: WebGLBuffer;
  private instanceData = new Float32Array(MAX_INSTANCES * FLOATS_PER_INSTANCE);

  private actorVao: WebGLVertexArrayObject;
  private actorBuf: WebGLBuffer;
  private actorData = new Float32Array(MAX_ACTORS * 2 * FLOATS_PER_ACTOR);

  private particleVao: WebGLVertexArrayObject;
  private particleBuf: WebGLBuffer;
  private particleData = new Float32Array(MAX_PARTICLES * FLOATS_PER_PARTICLE);

  private emptyVao: WebGLVertexArrayObject;
  private lightPosArr = new Float32Array(16 * 4);
  private lightColArr = new Float32Array(16 * 4);

  lastSliceCount = 0;

  constructor(canvas: HTMLCanvasElement, atlas: BuiltAtlas) {
    this.canvas = canvas;
    this.atlas = atlas;

    const gl = canvas.getContext("webgl2", {
      alpha: false,
      antialias: false,
      depth: false,
      preserveDrawingBuffer: true,
    });
    if (!gl) {
      throw new Error("当前浏览器未启用 WebGL 2，无法启动像素堆叠渲染器。");
    }
    this.gl = gl;

    this.sliceProg = linkProgram(gl, SLICE_VS, SLICE_FS);
    this.actorProg = linkProgram(gl, ACTOR_VS, ACTOR_FS);
    this.particleProg = linkProgram(gl, PARTICLE_VS, PARTICLE_FS);
    this.lightProg = linkProgram(gl, LIGHT_VS, LIGHT_FS);
    this.blitProg = linkProgram(gl, BLIT_VS, BLIT_FS);

    this.atlasTex = createNearestTexture(gl, atlas.width, atlas.height, atlas.pixels);

    this.colorTex = createNearestTexture(gl, LOGICAL_W, LOGICAL_H);
    this.infoTex = createNearestTexture(gl, LOGICAL_W, LOGICAL_H);
    this.depthRb = gl.createRenderbuffer()!;
    gl.bindRenderbuffer(gl.RENDERBUFFER, this.depthRb);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, LOGICAL_W, LOGICAL_H);

    this.gbufFbo = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.gbufFbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.colorTex, 0);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, this.infoTex, 0);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, this.depthRb);
    gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);

    this.litTex = createNearestTexture(gl, LOGICAL_W, LOGICAL_H);
    this.litFbo = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.litFbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.litTex, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);

    // Slice VAO
    this.sliceVao = gl.createVertexArray()!;
    gl.bindVertexArray(this.sliceVao);
    this.instanceBuf = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.instanceBuf);
    gl.bufferData(gl.ARRAY_BUFFER, this.instanceData.byteLength, gl.DYNAMIC_DRAW);
    const stride = FLOATS_PER_INSTANCE * 4;
    for (let i = 0; i < 4; i++) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, 4, gl.FLOAT, false, stride, i * 16);
      gl.vertexAttribDivisor(i, 1);
    }

    // HD-2D Actor Sprite VAO
    this.actorVao = gl.createVertexArray()!;
    gl.bindVertexArray(this.actorVao);
    this.actorBuf = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.actorBuf);
    gl.bufferData(gl.ARRAY_BUFFER, this.actorData.byteLength, gl.DYNAMIC_DRAW);
    const aStride = FLOATS_PER_ACTOR * 4;
    for (let i = 0; i < 4; i++) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, 4, gl.FLOAT, false, aStride, i * 16);
      gl.vertexAttribDivisor(i, 1);
    }

    // Particle VAO
    this.particleVao = gl.createVertexArray()!;
    gl.bindVertexArray(this.particleVao);
    this.particleBuf = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.particleBuf);
    gl.bufferData(gl.ARRAY_BUFFER, this.particleData.byteLength, gl.DYNAMIC_DRAW);
    const pStride = FLOATS_PER_PARTICLE * 4;
    for (let i = 0; i < 2; i++) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, 4, gl.FLOAT, false, pStride, i * 16);
      gl.vertexAttribDivisor(i, 1);
    }

    this.emptyVao = gl.createVertexArray()!;
    gl.bindVertexArray(null);
  }

  /** Uploads the extracted NB3 true-pixel character/monster sprite atlas */
  setActorAtlas(image: HTMLImageElement, manifest: ActorAtlasManifest): void {
    const gl = this.gl;
    const tex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, image);
    this.actorTex = tex;
    this.actorManifest = manifest;
  }

  screenToWorld(scene: RenderScene, screenX: number, screenY: number): [number, number] {
    const { camera } = scene;
    const cosA = Math.cos(camera.angle);
    const sinA = Math.sin(camera.angle);
    const rx = (screenX - LOGICAL_W * 0.5 - camera.shakeX) / camera.zoom;
    const ry = ((screenY - LOGICAL_H * 0.5 - camera.shakeY) / camera.squash) / camera.zoom;
    return [
      camera.centerX + rx * cosA + ry * sinA,
      camera.centerY - rx * sinA + ry * cosA,
    ];
  }

  worldToScreen(scene: RenderScene, wx: number, wy: number, alt = 0): [number, number] {
    const { camera } = scene;
    const cosA = Math.cos(camera.angle);
    const sinA = Math.sin(camera.angle);
    const dx = (wx - camera.centerX) * camera.zoom;
    const dy = (wy - camera.centerY) * camera.zoom;
    const tx = dx * cosA - dy * sinA;
    const ty = dx * sinA + dy * cosA;
    return [
      Math.floor(tx + LOGICAL_W * 0.5 + 0.5) + camera.shakeX,
      Math.floor(ty * camera.squash + LOGICAL_H * 0.5 + 0.5) + camera.shakeY - alt * camera.zoom,
    ];
  }

  render(scene: RenderScene): void {
    const gl = this.gl;
    const { camera } = scene;
    const cosA = Math.cos(camera.angle);
    const sinA = Math.sin(camera.angle);
    const zoom = camera.zoom;

    let count = 0;
    const out = this.instanceData;
    const maxReachX = (LOGICAL_W * 0.72) / zoom;
    const maxReachY = ((LOGICAL_H / camera.squash) * 0.9) / zoom;

    for (const obj of scene.objects) {
      if (obj.visible === false) continue;
      const packed = this.atlas.objects.get(obj.defId);
      if (!packed) continue;

      const dx = obj.x - camera.centerX;
      const dy = obj.y - camera.centerY;
      const tx = dx * cosA - dy * sinA;
      const ty = dx * sinA + dy * cosA;
      if (
        Math.abs(tx) > maxReachX + packed.radius ||
        Math.abs(ty) > maxReachY + packed.radius + packed.slices.length * 2
      ) {
        continue;
      }

      const def = packed.def;
      const step = def.sliceStep ?? 1;
      const swayTotal = def.sway ?? 0;
      const lightScale = Math.min(3, Math.max(1, def.lightScale ?? 1));
      const cObj = Math.cos(obj.rot);
      const sObj = Math.sin(obj.rot);
      const ax = obj.x + (obj.shakeX ?? 0);
      const ay = obj.y + (obj.shakeY ?? 0);
      const flash = Math.min(0.99, Math.max(0, obj.flash ?? 0));
      const spirit = Math.min(1, Math.max(0, obj.spiritGlow ?? 0));
      const packedFx = Math.floor(spirit * 100) + flash;

      const baseFlags =
        (obj.isCharacter ? 2 : 0) | (lightScale << 2) | (obj.mirrorReactive ? 16 : 0);

      for (let i = packed.slices.length - 1; i >= 0; i--) {
        const s = packed.slices[i];
        if (s.empty) continue;
        if (count >= MAX_INSTANCES) break;

        const lift = obj.alt + i * step;
        const depth = 1.0 - Math.min(0.998, (lift + 1.0) / 512.0);
        const swayPx =
          swayTotal > 0 && packed.slices.length > 1
            ? swayTotal * Math.pow(i / (packed.slices.length - 1), 1.35)
            : 0;
        const heightInt = Math.min(255, Math.round(lift) + 1);

        const off = count * FLOATS_PER_INSTANCE;
        out[off] = ax;
        out[off + 1] = ay;
        out[off + 2] = cObj;
        out[off + 3] = sObj;
        out[off + 4] = lift;
        out[off + 5] = depth;
        out[off + 6] = swayPx;
        out[off + 7] = heightInt;
        out[off + 8] = s.ax;
        out[off + 9] = s.ay;
        out[off + 10] = s.aw;
        out[off + 11] = s.ah;
        out[off + 12] = s.ox;
        out[off + 13] = s.oy;
        out[off + 14] = baseFlags;
        out[off + 15] = packedFx;
        count++;
      }

      if (def.castsShadow !== false && count < MAX_INSTANCES) {
        const shadowIdx = Math.min(packed.slices.length - 1, Math.floor(packed.slices.length * 0.25));
        const s = packed.slices[shadowIdx];
        if (s && !s.empty) {
          const off = count * FLOATS_PER_INSTANCE;
          out[off] = ax;
          out[off + 1] = ay;
          out[off + 2] = cObj;
          out[off + 3] = sObj;
          out[off + 4] = Math.min(18, packed.slices.length * 0.2);
          out[off + 5] = 0.9994;
          out[off + 6] = 0;
          out[off + 7] = 0;
          out[off + 8] = s.ax;
          out[off + 9] = s.ay;
          out[off + 10] = s.aw;
          out[off + 11] = s.ah;
          out[off + 12] = s.ox;
          out[off + 13] = s.oy;
          out[off + 14] = baseFlags | 1;
          out[off + 15] = 0;
          count++;
        }
      }
    }
    this.lastSliceCount = count;

    // PASS 1: 3D Sprite Stacks + HD-2D True-Pixel Actors + Particles into shared depth buffer!
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.gbufFbo);
    gl.viewport(0, 0, LOGICAL_W, LOGICAL_H);
    gl.clearColor(0, 0, 0, 0);
    gl.clearDepth(1.0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LESS);
    gl.disable(gl.BLEND);

    if (count > 0) {
      gl.useProgram(this.sliceProg);
      gl.uniform4f(gl.getUniformLocation(this.sliceProg, "u_view"), LOGICAL_W, LOGICAL_H, camera.squash, scene.time);
      gl.uniform4f(gl.getUniformLocation(this.sliceProg, "u_cam"), camera.centerX, camera.centerY, cosA, sinA);
      gl.uniform4f(gl.getUniformLocation(this.sliceProg, "u_shake"), camera.shakeX, camera.shakeY, scene.windStrength, zoom);
      gl.uniform4f(gl.getUniformLocation(this.sliceProg, "u_wind"), scene.windDirX, scene.windDirY, scene.focusX, scene.focusY);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.atlasTex);
      gl.uniform1i(gl.getUniformLocation(this.sliceProg, "u_atlas"), 0);

      gl.bindVertexArray(this.sliceVao);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.instanceBuf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, out.subarray(0, count * FLOATS_PER_INSTANCE));
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
    }

    // Draw HD-2D True-Pixel Characters & Monsters
    if (this.actorTex && this.actorManifest && scene.actors.length > 0) {
      let aCount = 0;
      const ao = this.actorData;
      for (const actor of scene.actors) {
        const entry = this.actorManifest.sprites[actor.spriteId];
        if (!entry || aCount + 2 > MAX_ACTORS * 2) continue;
        const ax = actor.x + (actor.shakeX ?? 0);
        const ay = actor.y + (actor.shakeY ?? 0);
        const sc = (actor.scale ?? 1.0) * entry.worldScale;

        // 1. Contact oval shadow under feet
        const so = aCount * FLOATS_PER_ACTOR;
        ao[so] = ax;
        ao[so + 1] = ay;
        ao[so + 2] = 0;
        ao[so + 3] = 1.0;
        ao[so + 4] = 0;
        ao[so + 5] = 0;
        ao[so + 6] = 1;
        ao[so + 7] = 1;
        ao[so + 8] = (actor.shadowRadiusX ?? entry.w * sc * 0.45) * 2.0;
        ao[so + 9] = (actor.shadowRadiusY ?? entry.w * sc * 0.22) * 2.0;
        ao[so + 10] = 0;
        ao[so + 11] = 1.0; // isShadow
        ao[so + 12] = 0;
        ao[so + 13] = 0;
        ao[so + 14] = 0;
        ao[so + 15] = 0;
        aCount++;

        // 2. Upright HD-2D true-pixel sprite
        const o = aCount * FLOATS_PER_ACTOR;
        ao[o] = ax;
        ao[o + 1] = ay;
        ao[o + 2] = actor.alt;
        ao[o + 3] = sc;
        ao[o + 4] = entry.x;
        ao[o + 5] = entry.y;
        ao[o + 6] = entry.w;
        ao[o + 7] = entry.h;
        ao[o + 8] = entry.w;
        ao[o + 9] = entry.h;
        ao[o + 10] = actor.flipX ? 1.0 : 0.0;
        ao[o + 11] = 0.0; // upright billboard
        ao[o + 12] = Math.min(1, Math.max(0, actor.flash ?? 0));
        ao[o + 13] = Math.min(1, Math.max(0, actor.spiritGlow ?? 0));
        ao[o + 14] = actor.mirrorReactive ? 1.0 : 0.0;
        ao[o + 15] = entry.footOffsetY;
        aCount++;
      }

      if (aCount > 0) {
        gl.useProgram(this.actorProg);
        gl.uniform4f(gl.getUniformLocation(this.actorProg, "u_view"), LOGICAL_W, LOGICAL_H, camera.squash, scene.time);
        gl.uniform4f(gl.getUniformLocation(this.actorProg, "u_cam"), camera.centerX, camera.centerY, cosA, sinA);
        gl.uniform4f(gl.getUniformLocation(this.actorProg, "u_shake"), camera.shakeX, camera.shakeY, 0, zoom);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, this.actorTex);
        gl.uniform1i(gl.getUniformLocation(this.actorProg, "u_actorAtlas"), 0);

        gl.bindVertexArray(this.actorVao);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.actorBuf);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, ao.subarray(0, aCount * FLOATS_PER_ACTOR));
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, aCount);
      }
    }

    // Particles
    const pCount = Math.min(scene.particles.length, MAX_PARTICLES);
    if (pCount > 0) {
      const po = this.particleData;
      for (let i = 0; i < pCount; i++) {
        const p = scene.particles[i];
        const o = i * FLOATS_PER_PARTICLE;
        po[o] = p.x;
        po[o + 1] = p.y;
        po[o + 2] = p.alt;
        po[o + 3] = p.size;
        po[o + 4] = p.r;
        po[o + 5] = p.g;
        po[o + 6] = p.b;
        po[o + 7] = p.glow ? (p.g > p.r ? 2.0 : 1.0) : 0.0;
      }
      gl.useProgram(this.particleProg);
      gl.uniform4f(gl.getUniformLocation(this.particleProg, "u_view"), LOGICAL_W, LOGICAL_H, camera.squash, scene.time);
      gl.uniform4f(gl.getUniformLocation(this.particleProg, "u_cam"), camera.centerX, camera.centerY, cosA, sinA);
      gl.uniform4f(gl.getUniformLocation(this.particleProg, "u_shake"), camera.shakeX, camera.shakeY, 0, zoom);
      gl.bindVertexArray(this.particleVao);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.particleBuf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, po.subarray(0, pCount * FLOATS_PER_PARTICLE));
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, pCount);
    }

    // PASS 2: Full-Screen Lighting, Reflections, Mirror Cone & Rain
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.litFbo);
    gl.viewport(0, 0, LOGICAL_W, LOGICAL_H);
    gl.disable(gl.DEPTH_TEST);

    gl.useProgram(this.lightProg);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.colorTex);
    gl.uniform1i(gl.getUniformLocation(this.lightProg, "u_colorTex"), 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.infoTex);
    gl.uniform1i(gl.getUniformLocation(this.lightProg, "u_infoTex"), 1);

    gl.uniform4f(gl.getUniformLocation(this.lightProg, "u_view"), LOGICAL_W, LOGICAL_H, camera.squash, scene.time);
    gl.uniform4f(gl.getUniformLocation(this.lightProg, "u_cam"), camera.centerX, camera.centerY, cosA, sinA);
    gl.uniform4f(gl.getUniformLocation(this.lightProg, "u_shake"), camera.shakeX, camera.shakeY, scene.rain, scene.fog);

    const lightCount = Math.min(16, scene.lights.length);
    gl.uniform4f(gl.getUniformLocation(this.lightProg, "u_mood"), scene.darkness, scene.eerieMood, scene.combatDim, lightCount);
    gl.uniform4f(gl.getUniformLocation(this.lightProg, "u_extra"), zoom, scene.lightning, 0, 0);

    for (let i = 0; i < lightCount; i++) {
      const l = scene.lights[i];
      const o = i * 4;
      this.lightPosArr[o] = l.x;
      this.lightPosArr[o + 1] = l.y;
      this.lightPosArr[o + 2] = l.radius;
      this.lightPosArr[o + 3] = l.strength;
      this.lightColArr[o] = l.r;
      this.lightColArr[o + 1] = l.g;
      this.lightColArr[o + 2] = l.b;
      this.lightColArr[o + 3] = 0;
    }
    gl.uniform4fv(gl.getUniformLocation(this.lightProg, "u_lights"), this.lightPosArr);
    gl.uniform4fv(gl.getUniformLocation(this.lightProg, "u_lightCols"), this.lightColArr);

    const m = scene.mirror;
    gl.uniform4f(gl.getUniformLocation(this.lightProg, "u_mirrorPos"), m.originX, m.originY, m.dirX, m.dirY);
    gl.uniform4f(gl.getUniformLocation(this.lightProg, "u_mirrorParam"), m.active ? 1.0 : 0.0, m.range, m.cosHalfAngle, m.intensity);

    gl.bindVertexArray(this.emptyVao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    // PASS 3: Nearest-neighbor blit to display canvas
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.useProgram(this.blitProg);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.litTex);
    gl.uniform1i(gl.getUniformLocation(this.blitProg, "u_tex"), 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindVertexArray(null);
  }
}
