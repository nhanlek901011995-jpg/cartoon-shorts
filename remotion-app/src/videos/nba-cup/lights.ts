// Light presets per time of day. The sun is CAMERA-RELATIVE and frozen per shot (world.ts update()):
// az = degrees from the shot camera's forward axis (0 = sun straight ahead = backlight, +90 = screen right,
// 180 = behind camera), el = elevation. lit/shade/lift are LINEAR RGB multipliers for shade.ts (may exceed 1).
// Field names follow lighting.md 9.1 exactly (the CHAR and POST agents read them); values are tuned on renders.
type C3 = [number, number, number];
export type LightPreset = {
  az: number; el: number;
  lit: C3; shade: C3; lift: C3; lambert: number; sideK: number; term: number;      // world two-tone (shade.ts)
  charTint: C3; charShade: number; charGrad: number; bodyGrad: number; sideTint: C3; // character cards (cast.ts)
  bounceCol?: C3; bounceDir?: [number, number];                                      // practical secondary color-bounce rim
  blob: C3; actorShadow: boolean;                                                    // contact blobs / card shadows
  top: string; hor: string; skyCurve: C3; fog: string; fogNear: number; fogFar: number; sunDisc: string; // depth.md 6.5
  sunCol: string; sunI: number; sky: string; ground: string; hemiI: number;         // three lights (unpatched mats only)
  bias: number; normalBias: number;
};
export type LightKey = "day" | "golden" | "night";
export const LIGHTS: Record<LightKey, LightPreset> = {
  day: {
    az: 62, el: 34,
    lit: [1.66, 1.54, 1.30], shade: [0.28, 0.29, 0.40], lift: [0.06, 0.07, 0.13], lambert: 0.35, sideK: 0.84, term: 0.2,
    charTint: [1.0, 0.94, 0.92], charShade: 0.80, charGrad: 0.11, bodyGrad: 0.26, sideTint: [0.80, 0.80, 0.96],
    bounceCol: [0, 0, 0], bounceDir: [1, 0],
    blob: [0.60, 0.58, 0.72], actorShadow: true,
    top: "#3e7fd2", hor: "#b8d0ec", skyCurve: [0.0, 0.5, 0.6], fog: "#b8d0ec", fogNear: 25, fogFar: 300, sunDisc: "#000000",
    sunCol: "#ffebd0", sunI: 3.45, sky: "#b8d6ff", ground: "#7882a4", hemiI: 0.58,
    bias: -0.0015, normalBias: 0.045,
  },
  golden: {
    az: 6, el: 7,
    lit: [1.5, 0.68, 0.24], shade: [0.15, 0.15, 0.3], lift: [0.04, 0.06, 0.17], lambert: 0.35, sideK: 0.82, term: 0.07,
    charTint: [1.0, 0.78, 0.56], charShade: 0.78, charGrad: 0.1, bodyGrad: 0.25, sideTint: [0.76, 0.74, 0.96],
    bounceCol: [0, 0, 0], bounceDir: [1, 0],
    blob: [0.72, 0.72, 0.92], actorShadow: true,
    top: "#6a4f8c", hor: "#ffd08a", skyCurve: [0.05, 0.6, 1.0], fog: "#efb489", fogNear: 50, fogFar: 380, sunDisc: "#ffcf9e",
    sunCol: "#ffab5e", sunI: 5.5, sky: "#d8b0b8", ground: "#564c6e", hemiI: 0.50,
    bias: -0.0015, normalBias: 0.045,
  },
  night: {
    az: 42, el: 34,
    lit: [1.08, 1.10, 1.24], shade: [0.24, 0.28, 0.44], lift: [0.08, 0.10, 0.19], lambert: 0.35, sideK: 0.82, term: 0.14,
    charTint: [0.98, 0.99, 1.0], charShade: 0.84, charGrad: 0.11, bodyGrad: 0.25, sideTint: [0.78, 0.82, 0.99],
    bounceCol: [0, 0, 0], bounceDir: [0, -1],
    blob: [0.52, 0.54, 0.72], actorShadow: true,
    top: "#152447", hor: "#2e487a", skyCurve: [0.0, 0.5, 0.85], fog: "#24365e", fogNear: 24, fogFar: 180, sunDisc: "#d8e6ff",
    sunCol: "#f2f6ff", sunI: 3.15, sky: "#5a7ec2", ground: "#485888", hemiI: 0.76,
    bias: -0.0015, normalBias: 0.045,
  },
};

/** world-only look per light (sky stops by elevation in degrees, river colours, cloud palette). All colours are
 *  ON-SCREEN targets under the current PBR-Neutral tone map; world.ts pre-inverts the tone map (shade.ts untone). */
export type WorldLook = {
  sky: { c: string[]; e: number[] };                         // 5 stops: c[i] at elevation e[i] (deg), smoothstep between
  water: { near: string; mid: string; far: string; crest: string; trough: string; glint: string; shade: C3 };
  bounce: C3;                                                 // shade.ts uBounce: albedo x bounce on shaded faces turned to the lens
  sat: number;                                                // shade.ts uSat: world albedo saturation (1 = as painted)
  cloud: { lit: string; mid: string; shade: string };
};
export const LOOK: Record<LightKey, WorldLook> = {
  day: {
    // depth.md 2.2: horizon #9fb6e6 just above the skyline, upper sky #5e93d9 at ~20 deg (grade: frame top #5997e2)
    sky: { c: ["#b8d0ec", "#9cbfea", "#6a9fe0", "#4f8cdb", "#3373cc"], e: [0, 3, 8, 16, 40] },
    water: { near: "#22a7b6", mid: "#167fb2", far: "#1a5596", crest: "#7ddfe8", trough: "#0e4a80", glint: "#ffffff", shade: [0.5, 0.56, 0.72] },
    cloud: { lit: "#fbf8f1", mid: "#e1e5f3", shade: "#c3cbe9" },
    bounce: [0.03, 0.03, 0.06],
    sat: 1.08,
  },
  golden: {
    // sunset, not dusk: #ffd08a horizon, peach/orange through ~10 deg, warm rose at 20, muted warm mauve only near the top
    // (the golden grade adds ~+11/255 blue to shadows/mids, so these lean warm)
    sky: { c: ["#ffc47c", "#f7ae78", "#e8967c", "#c4848e", "#8a6f8a"], e: [0, 4, 10, 20, 40] },
    water: { near: "#1e3a6e", mid: "#355f96", far: "#d4a48e", crest: "#d9a088", trough: "#16294f", glint: "#ffe2b0", shade: [0.42, 0.46, 0.72] },
    cloud: { lit: "#ffd2a8", mid: "#f2a08f", shade: "#a98fc4" },
    bounce: [0.04, 0.02, 0.0],
    sat: 1.1,
  },
  night: {
    sky: { c: ["#1e3256", "#182848", "#13203b", "#0e172e", "#090f20"], e: [0, 4, 10, 20, 40] },
    water: { near: "#0d1b36", mid: "#112446", far: "#1a3058", crest: "#3f5d90", trough: "#070f20", glint: "#b8d0ff", shade: [0.22, 0.28, 0.48] },
    cloud: { lit: "#4b5e86", mid: "#2e3d60", shade: "#1b2540" },
    bounce: [0.01, 0.02, 0.05],
    sat: 0.88,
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

/** Continuous time-of-day: 0 = day, 1 = golden, 2 = night */
export const lightAt = (tod: number): LightPreset => {
  const x = Math.max(0, Math.min(2, tod));
  return x <= 1 ? lerpLight(LIGHTS.day, LIGHTS.golden, x) : lerpLight(LIGHTS.golden, LIGHTS.night, x - 1);
};
export const lookAt = (tod: number): WorldLook => {
  const x = Math.max(0, Math.min(2, tod));
  return x <= 1 ? lerpLook(LOOK.day, LOOK.golden, x) : lerpLook(LOOK.golden, LOOK.night, x - 1);
};
