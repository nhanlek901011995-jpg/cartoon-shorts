// Light presets for MasvidalKneeShort (T-Mobile Arena Las Vegas + ATT Gym + Physics Diorama).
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
    az: 56, el: 44,
    lit: [1.62, 1.54, 1.38], shade: [0.22, 0.24, 0.36], lift: [0.05, 0.06, 0.12], lambert: 0.36, sideK: 0.84, term: 0.18,
    charTint: [1.0, 0.96, 0.94], charShade: 0.84, charGrad: 0.10, bodyGrad: 0.24, sideTint: [0.80, 0.80, 0.96],
    bounceCol: [0.04, 0.06, 0.11], bounceDir: [-1, 0.4],
    blob: [0.46, 0.46, 0.62], actorShadow: true,
    top: "#0b1224", hor: "#1b2b4a", skyCurve: [0.0, 0.5, 0.85], fog: "#16243f", fogNear: 24, fogFar: 220, sunDisc: "#000000",
    sunCol: "#fff2dc", sunI: 3.35, sky: "#9cbef2", ground: "#3b425c", hemiI: 0.62,
    bias: -0.0015, normalBias: 0.045,
  },
  golden: {
    az: 24, el: 34,
    lit: [1.65, 1.18, 0.78], shade: [0.18, 0.18, 0.32], lift: [0.04, 0.06, 0.15], lambert: 0.36, sideK: 0.82, term: 0.12,
    charTint: [1.0, 0.88, 0.78], charShade: 0.82, charGrad: 0.10, bodyGrad: 0.24, sideTint: [0.76, 0.74, 0.96],
    bounceCol: [0.12, 0.06, 0.04], bounceDir: [1, 0.3],
    blob: [0.52, 0.50, 0.70], actorShadow: true,
    top: "#191532", hor: "#4f3254", skyCurve: [0.05, 0.55, 0.95], fog: "#2b203a", fogNear: 24, fogFar: 220, sunDisc: "#ffd099",
    sunCol: "#ffd099", sunI: 3.8, sky: "#b89ac4", ground: "#463858", hemiI: 0.55,
    bias: -0.0015, normalBias: 0.045,
  },
  night: {
    az: 35, el: 32,
    lit: [0.62, 0.72, 0.96], shade: [0.08, 0.10, 0.18], lift: [0.02, 0.03, 0.08], lambert: 0.35, sideK: 0.78, term: 0.12,
    charTint: [0.88, 0.92, 1.0], charShade: 0.80, charGrad: 0.12, bodyGrad: 0.26, sideTint: [0.72, 0.78, 0.96],
    bounceCol: [0.04, 0.06, 0.12], bounceDir: [-1, 0],
    blob: [0.42, 0.44, 0.62], actorShadow: true,
    top: "#091020", hor: "#162542", skyCurve: [0.0, 0.5, 0.85], fog: "#13203b", fogNear: 24, fogFar: 210, sunDisc: "#d8e6ff",
    sunCol: "#b8d0ff", sunI: 2.1, sky: "#263a62", ground: "#121828", hemiI: 0.40,
    bias: -0.0015, normalBias: 0.045,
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
    sky: { c: ["#1b2b4a", "#16243f", "#111c33", "#0d1527", "#090f1d"], e: [0, 4, 10, 20, 40] },
    water: { near: "#22a7b6", mid: "#167fb2", far: "#1a5596", crest: "#7ddfe8", trough: "#0e4a80", glint: "#ffffff", shade: [0.5, 0.56, 0.72] },
    cloud: { lit: "#344668", mid: "#24324d", shade: "#182236" },
    bounce: [0.03, 0.03, 0.06],
    sat: 1.06,
  },
  golden: {
    sky: { c: ["#4f3254", "#3d2645", "#2c1c38", "#1d142a", "#120d1d"], e: [0, 4, 10, 20, 40] },
    water: { near: "#1e3a6e", mid: "#355f96", far: "#d4a48e", crest: "#d9a088", trough: "#16294f", glint: "#ffe2b0", shade: [0.42, 0.46, 0.72] },
    cloud: { lit: "#704d6e", mid: "#4b3455", shade: "#2d2038" },
    bounce: [0.04, 0.02, 0.02],
    sat: 1.08,
  },
  night: {
    sky: { c: ["#162542", "#121e36", "#0e172c", "#0a1122", "#070c18"], e: [0, 4, 10, 20, 40] },
    water: { near: "#0d1b36", mid: "#112446", far: "#1a3058", crest: "#3f5d90", trough: "#070f20", glint: "#b8d0ff", shade: [0.22, 0.28, 0.48] },
    cloud: { lit: "#4b5e86", mid: "#2e3d60", shade: "#1b2540" },
    bounce: [0.02, 0.02, 0.05],
    sat: 0.92,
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
