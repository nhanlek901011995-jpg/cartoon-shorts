// Light presets per time of day for "The Snowplow Game" (crisp December blizzard -> twilight stadium floodlights).
type C3 = [number, number, number];
export type LightPreset = {
  az: number; el: number;
  lit: C3; shade: C3; lift: C3; lambert: number; sideK: number; term: number;
  charTint: C3; charShade: number; charGrad: number; bodyGrad: number; sideTint: C3;
  bounceCol?: C3; bounceDir?: [number, number];
  blob: C3; actorShadow: boolean;
  top: string; hor: string; skyCurve: C3; fog: string; fogNear: number; fogFar: number; sunDisc: string;
  sunCol: string; sunI: number; sky: string; ground: string; hemiI: number;
  bias: number; normalBias: number;
};
export type LightKey = "day" | "golden" | "night";
export const LIGHTS: Record<LightKey, LightPreset> = {
  day: {
    az: 60, el: 32,
    lit: [1.58, 1.54, 1.44], shade: [0.30, 0.33, 0.46], lift: [0.07, 0.08, 0.14], lambert: 0.35, sideK: 0.84, term: 0.2,
    charTint: [1.0, 0.96, 0.95], charShade: 0.82, charGrad: 0.11, bodyGrad: 0.25, sideTint: [0.80, 0.83, 0.98],
    bounceCol: [0, 0, 0], bounceDir: [1, 0],
    blob: [0.58, 0.60, 0.76], actorShadow: true,
    top: "#4678b8", hor: "#c8daee", skyCurve: [0.0, 0.5, 0.65], fog: "#c8daee", fogNear: 28, fogFar: 290, sunDisc: "#000000",
    sunCol: "#eef4ff", sunI: 3.35, sky: "#c4dcfa", ground: "#8392b4", hemiI: 0.64,
    bias: -0.00025, normalBias: 0.015,
  },
  golden: {
    az: 18, el: 18,
    lit: [1.46, 1.06, 0.74], shade: [0.18, 0.21, 0.36], lift: [0.05, 0.07, 0.16], lambert: 0.35, sideK: 0.82, term: 0.12,
    charTint: [1.0, 0.92, 0.84], charShade: 0.80, charGrad: 0.10, bodyGrad: 0.24, sideTint: [0.76, 0.78, 0.98],
    bounceCol: [0.06, 0.05, 0.02], bounceDir: [0.7, 0.6],
    blob: [0.64, 0.66, 0.88], actorShadow: true,
    top: "#3b4c7a", hor: "#dfc0a8", skyCurve: [0.05, 0.55, 0.95], fog: "#c9b5b2", fogNear: 35, fogFar: 320, sunDisc: "#ffe1ba",
    sunCol: "#ffd09b", sunI: 4.1, sky: "#b8c4e4", ground: "#5c6486", hemiI: 0.55,
    bias: -0.00045, normalBias: 0.025,
  },
  night: {
    az: 35, el: 28,
    lit: [0.46, 0.56, 0.82], shade: [0.07, 0.09, 0.18], lift: [0.02, 0.04, 0.09], lambert: 0.35, sideK: 0.78, term: 0.12,
    charTint: [0.88, 0.92, 1.0], charShade: 0.80, charGrad: 0.12, bodyGrad: 0.26, sideTint: [0.72, 0.78, 0.98],
    bounceCol: [0, 0, 0], bounceDir: [1, 0],
    blob: [0.45, 0.48, 0.65], actorShadow: true,
    top: "#0d172e", hor: "#22365c", skyCurve: [0.0, 0.5, 0.85], fog: "#1e3050", fogNear: 30, fogFar: 280, sunDisc: "#d8e6ff",
    sunCol: "#a8c6ff", sunI: 1.75, sky: "#263c66", ground: "#141c2e", hemiI: 0.40,
    bias: -0.0004, normalBias: 0.02,
  },
};

export type WorldLook = {
  sky: { c: string[]; e: number[] };
  water: { near: string; mid: string; far: string; crest: string; trough: string; glint: string; shade: C3 };
  bounce: C3;
  sat: number;
  cloud: { lit: string; mid: string; shade: string };
};
export const LOOK: Record<LightKey, WorldLook> = {
  day: {
    sky: { c: ["#c8daee", "#acc5e6", "#7aa4dc", "#5a8cd0", "#3c72be"], e: [0, 3, 8, 16, 40] },
    water: { near: "#22a7b6", mid: "#167fb2", far: "#1a5596", crest: "#7ddfe8", trough: "#0e4a80", glint: "#ffffff", shade: [0.5, 0.56, 0.72] },
    cloud: { lit: "#fafbfd", mid: "#dce3f2", shade: "#bdc8e4" },
    bounce: [0.03, 0.04, 0.07],
    sat: 1.06,
  },
  golden: {
    sky: { c: ["#dec2aa", "#c9a8a6", "#9a82a4", "#665e8c", "#3e4876"], e: [0, 4, 10, 20, 40] },
    water: { near: "#1e3a6e", mid: "#355f96", far: "#d4a48e", crest: "#d9a088", trough: "#16294f", glint: "#ffe2b0", shade: [0.42, 0.46, 0.72] },
    cloud: { lit: "#f5dec8", mid: "#c7b2c6", shade: "#8f85b0" },
    bounce: [0.04, 0.03, 0.05],
    sat: 1.08,
  },
  night: {
    sky: { c: ["#22365c", "#1a2a4c", "#13203b", "#0e172e", "#090f20"], e: [0, 4, 10, 20, 40] },
    water: { near: "#0d1b36", mid: "#112446", far: "#1a3058", crest: "#3f5d90", trough: "#070f20", glint: "#b8d0ff", shade: [0.22, 0.28, 0.48] },
    cloud: { lit: "#4b5e86", mid: "#2e3d60", shade: "#1b2540" },
    bounce: [0.01, 0.02, 0.05],
    sat: 0.90,
  },
};

const lerpN = (a: number, b: number, t: number) => a + (b - a) * t;
const lerp3 = (a: C3, b: C3, t: number): C3 => [lerpN(a[0], b[0], t), lerpN(a[1], b[1], t), lerpN(a[2], b[2], t)];
const lerpHex = (a: string, b: string, t: number) => {
  const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16);
  const ch = (s: number) => Math.round(lerpN((A >> s) & 255, (B >> s) & 255, t)).toString(16).padStart(2, "0");
  return `#${ch(16)}${ch(8)}${ch(0)}`;
};

export const lerpLight = (a: LightPreset, b: LightPreset, t: number): LightPreset => ({
  az: lerpN(a.az, b.az, t), el: lerpN(a.el, b.el, t),
  lit: lerp3(a.lit, b.lit, t), shade: lerp3(a.shade, b.shade, t), lift: lerp3(a.lift, b.lift, t),
  lambert: lerpN(a.lambert, b.lambert, t), sideK: lerpN(a.sideK, b.sideK, t), term: lerpN(a.term, b.term, t),
  charTint: lerp3(a.charTint, b.charTint, t), charShade: lerpN(a.charShade, b.charShade, t),
  charGrad: lerpN(a.charGrad, b.charGrad, t), bodyGrad: lerpN(a.bodyGrad, b.bodyGrad, t), sideTint: lerp3(a.sideTint, b.sideTint, t),
  bounceCol: lerp3(a.bounceCol ?? [0, 0, 0], b.bounceCol ?? [0, 0, 0], t),
  bounceDir: [lerpN((a.bounceDir ?? [1, 0])[0], (b.bounceDir ?? [1, 0])[0], t), lerpN((a.bounceDir ?? [1, 0])[1], (b.bounceDir ?? [1, 0])[1], t)],
  blob: lerp3(a.blob, b.blob, t), actorShadow: t < 0.5 ? a.actorShadow : b.actorShadow,
  top: lerpHex(a.top, b.top, t), hor: lerpHex(a.hor, b.hor, t), skyCurve: lerp3(a.skyCurve, b.skyCurve, t),
  fog: lerpHex(a.fog, b.fog, t), fogNear: lerpN(a.fogNear, b.fogNear, t), fogFar: lerpN(a.fogFar, b.fogFar, t),
  sunDisc: lerpHex(a.sunDisc, b.sunDisc, t), sunCol: lerpHex(a.sunCol, b.sunCol, t), sunI: lerpN(a.sunI, b.sunI, t),
  sky: lerpHex(a.sky, b.sky, t), ground: lerpHex(a.ground, b.ground, t), hemiI: lerpN(a.hemiI, b.hemiI, t),
  bias: lerpN(a.bias, b.bias, t), normalBias: lerpN(a.normalBias, b.normalBias, t),
});

export const lerpLook = (a: WorldLook, b: WorldLook, t: number): WorldLook => ({
  sky: { c: a.sky.c.map((c, i) => lerpHex(c, b.sky.c[i], t)), e: a.sky.e.map((e, i) => lerpN(e, b.sky.e[i], t)) },
  water: {
    near: lerpHex(a.water.near, b.water.near, t), mid: lerpHex(a.water.mid, b.water.mid, t), far: lerpHex(a.water.far, b.water.far, t),
    crest: lerpHex(a.water.crest, b.water.crest, t), trough: lerpHex(a.water.trough, b.water.trough, t), glint: lerpHex(a.water.glint, b.water.glint, t),
    shade: lerp3(a.water.shade, b.water.shade, t),
  },
  bounce: lerp3(a.bounce, b.bounce, t),
  sat: lerpN(a.sat, b.sat, t),
  cloud: { lit: lerpHex(a.cloud.lit, b.cloud.lit, t), mid: lerpHex(a.cloud.mid, b.cloud.mid, t), shade: lerpHex(a.cloud.shade, b.cloud.shade, t) },
});

export const lightAt = (tod: number): LightPreset => {
  const x = Math.max(0, Math.min(2, tod));
  return x <= 1 ? lerpLight(LIGHTS.day, LIGHTS.golden, x) : lerpLight(LIGHTS.golden, LIGHTS.night, x - 1);
};
export const lookAt = (tod: number): WorldLook => {
  const x = Math.max(0, Math.min(2, tod));
  return x <= 1 ? lerpLook(LOOK.day, LOOK.golden, x) : lerpLook(LOOK.golden, LOOK.night, x - 1);
};
