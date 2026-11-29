// Timeline & camera grammar for "WarGames: When Wrestling Turned Into a Mad Max Prison"
// Timed to cartoon-shorts/wargames-short/voice/lines.json (66.72 s = 2002 frames @ 30 fps).

export const FPS = 30;
export const TOTAL = 2002;
export type V3 = [number, number, number];

// Shared stage coordinates (contract between story.ts, build.ts, world.ts, cast.ts)
export const RING1_X = -2.4;
export const RING2_X = 2.4;
export const RING_Z = 0;
export const RING_SIZE = 4.4;
export const APRON_Y = 0.82;
export const MAT_Y = 0.835; // >= 0.015 m above APRON_Y to prevent Z-fighting
export const CAGE_W = 9.8; // x in [-4.9, +4.9]
export const CAGE_D = 5.2; // z in [-2.6, +2.6]
export const CAGE_TOP = 5.6;
export const OFFSTAGE_X = 11.5;
export const TV_X = 11.5;
export const TV_Z = 12.2;
export const BP_X = 8.6;
export const BP_Z = 11.2;
export const JAR_X = -9.5;
export const JAR_Z = 11.5;

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => {
  const u = clamp01(x);
  return u * u * (3 - 2 * u);
};
export const glide = (u: number) => {
  const x = clamp01(u);
  return x * x * x * (x * (6 * x - 15) + 10);
};

export type Light = "day" | "golden" | "night";
export type ShotDef = { id: number; a: number; b: number; light: Light; offstage?: boolean };

export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: TOTAL, light: "night" },
];

export type BeatDef = { id: number; a: number; b: number; light: Light; offstage?: boolean };
export const BEATS: BeatDef[] = [
  { id: 1, a: 0, b: 232, light: "night" },                  // Hook: 2 rings + towering cage + 10 wrestlers
  { id: 2, a: 232, b: 632, light: "golden", offstage: true }, // TV Zoom-Out from Arena -> Dusty Rhodes + Thunderdome TV + blueprint
  { id: 3, a: 632, b: 1017, light: "night" },                // Holding cages + countdown clock + door swings open
  { id: 4, a: 1017, b: 1217, light: "night" },               // Chairs/tables + throw from Ring 1 -> Ring 2
  { id: 5, a: 1217, b: 1403, light: "night" },               // Luckily no DQ / Unluckily climbing = forfeit
  { id: 6, a: 1403, b: 1602, light: "day", offstage: true }, // 10 hornets in double-wide mason jar
  { id: 7, a: 1602, b: 1833, light: "night" },               // Match Beyond + 5v5 Bloodline collision
  { id: 8, a: 1833, b: TOTAL, light: "night" },              // Crane pull-back coda
];

export const XFADE: Record<number, number> = {};
export const FLASH_AT = 210; // "You call it WarGames."

export const beatAt = (f: number) => BEATS.find((s) => f >= s.a && f < s.b) ?? BEATS[BEATS.length - 1];
export const shotAt = (_f: number) => SHOTS[0];

export const layersAt = (_f: number): { id: number; alpha: number }[] => [{ id: 1, alpha: 1 }];

// ---------------- camera ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = Partial<Cam> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => Shot };

const mix = (a: Cam, b: Cam, k: number): Cam => ({
  pos: [a.pos[0] + (b.pos[0] - a.pos[0]) * k, a.pos[1] + (b.pos[1] - a.pos[1]) * k, a.pos[2] + (b.pos[2] - a.pos[2]) * k],
  look: [a.look[0] + (b.look[0] - a.look[0]) * k, a.look[1] + (b.look[1] - a.look[1]) * k, a.look[2] + (b.look[2] - a.look[2]) * k],
  fov: a.fov + (b.fov - a.fov) * k,
  roll: a.roll + (b.roll - a.roll) * k,
});

const full = (s: Shot): Cam => ({ fov: 36, roll: 0, ...s });

const run = (keys: Key[], f: number): Cam => {
  let active = full(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    const dur = k.dur ?? 22;
    if (k.cut) {
      if (f >= k.f) active = full(k.s(f));
    } else {
      const a = k.f - dur / 2;
      const b = k.f + dur / 2;
      if (f >= b) active = full(k.s(f));
      else if (f > a) {
        active = mix(active, full(k.s(f)), glide((f - a) / dur));
        break;
      } else break;
    }
  }
  return active;
};

// Shot 1: Snappy 3s hook with runCams (crane-up 22f -> dive-in 24f -> continuous push-in)
// Positioned inside z < 6.5 or elevated so holding shark cages (z=7.5) never block Ring 2
const S1a = (f: number): Shot => ({ pos: [-5.2, 4.4 + 0.04 * f, 6.2 - 0.02 * f], look: [0, 2.1, 0], fov: 48 });
const S1b = (f: number): Shot => ({ pos: [3.6, 5.4 - 0.02 * (f - 22), 6.4], look: [0, 2.0, 0], fov: 46 });
const S1c = (f: number): Shot => {
  const u = clamp01((f - 46) / (232 - 46));
  return { pos: [0.3 - 0.6 * u, 3.6 - 0.5 * u, 6.8 - 1.4 * u], look: [0, 1.9, 0], fov: 46 - 4 * u };
};

// Beat 2: Seamless TV Zoom-Out (f=232 starts full-screen on CRT showing live Arena, zooms out to reveal 1987 TV + Dusty Rhodes)
const S2a = (f: number): Shot => {
  const u = smooth(clamp01((f - 232) / 56));
  const startZ = TV_Z - 0.42 - 0.86; // 0.86m in front of 0.66m-tall CRT -> exact 100% vertical fill at fov 42
  const endZ = TV_Z - 5.0;
  return {
    pos: [TV_X + 0.1 + (-0.95) * u, 1.84 + (-0.02) * u, startZ + (endZ - startZ) * u],
    look: [TV_X + 0.1 + (-0.60) * u, 1.84 + (-0.28) * u, TV_Z - 0.42 + 0.22 * u],
    fov: 42,
  };
};
const S2a_dusty = (f: number): Shot => {
  const u = clamp01((f - 295) / 33);
  return { pos: [TV_X - 1.25, 1.55, TV_Z - 3.9 + 0.35 * u], look: [TV_X - 1.1, 1.35, TV_Z - 1.0], fov: 31 - 2 * u };
};
const S2a_tv = (f: number): Shot => {
  const u = clamp01((f - 328) / 58);
  return { pos: [TV_X + 0.15, 1.88, TV_Z - 2.9 + 0.45 * u], look: [TV_X + 0.1, 1.84, TV_Z - 0.42], fov: 28 - 3 * u };
};
const S2a_idea = (f: number): Shot => {
  const u = clamp01((f - 386) / 33);
  return { pos: [TV_X - 0.85, 1.78, TV_Z - 4.4 + 0.3 * u], look: [TV_X - 0.65, 1.5, TV_Z - 0.5], fov: 38 - 2 * u, roll: -0.065 };
};
const S2b = (f: number): Shot => {
  const u = clamp01((f - 419) / 213);
  return { pos: [BP_X - 1.6 + 0.3 * u, 3.4 - 0.4 * u, BP_Z - 3.2 + 0.4 * u], look: [BP_X, 1.05, BP_Z], fov: 40 };
};

// Beat 3: Holding cages -> LED countdown -> door swings open & wrestler storms in
const S3a = (f: number): Shot => {
  const u = clamp01((f - 632) / 193);
  return { pos: [-3.8 + 1.2 * u, 2.3, 10.6 - 0.8 * u], look: [-1.4, 1.9, 6.2], fov: 42 };
};
const S3b = (f: number): Shot => {
  const u = clamp01((f - 825) / 95);
  return { pos: [0, 3.3, 7.6 - 1.2 * u], look: [0, 3.55, 14.08], fov: 44 };
};
const S3c = (f: number): Shot => {
  const u = clamp01((f - 920) / 97);
  // Frame directly through the open doorway (x = -0.5, z = 2.6) with headroom for the over-the-rope leap
  return { pos: [-0.45, 2.45, 8.6 - 2.6 * u], look: [-0.55, 2.15, 2.8 - 1.8 * u], fov: 48 };
};

// Beat 4: Chairs fly + wooden table shatters (Ring 1 -> Ring 2 pan), then launch rival Ring 1 -> Ring 2
const S4a = (f: number): Shot => {
  const u = clamp01((f - 1017) / 66);
  return { pos: [-1.8 + 3.4 * smooth(u), 2.55, 8.8 - 0.6 * u], look: [-0.8 + 2.8 * smooth(u), 1.95, 0], fov: 44 };
};
const S4b = (f: number): Shot => {
  const u = clamp01((f - 1083) / 134);
  const trackX = -2.4 + 4.8 * smooth(u * 1.1);
  return { pos: [trackX * 0.55, 2.8 + 0.6 * Math.sin(u * Math.PI), 9.6 - 0.9 * u], look: [trackX, 2.3 + 1.1 * Math.sin(u * Math.PI), 0], fov: 42 };
};

// Beat 5: Luckily chair -> Unluckily climbing cage = FORFEIT!
const S5a = (f: number): Shot => {
  const u = clamp01((f - 1217) / 78);
  return { pos: [-1.8, 2.1, 6.8 - 0.8 * u], look: [-2.2, 1.9, 0.2], fov: 36 };
};
const S5b = (f: number): Shot => {
  const u = clamp01((f - 1295) / 108);
  return { pos: [2.6, 2.8 + 0.7 * u, 8.0 - 0.6 * u], look: [3.9, 3.4, 1.2], fov: 40, roll: 0.075 };
};

// Beat 6: Mason jar with 10 hornets (front-left concourse)
const S6a = (f: number): Shot => {
  const u = clamp01((f - 1403) / 199);
  return { pos: [JAR_X + 0.3 - 0.5 * u, 2.15, JAR_Z - 3.6 + 0.9 * u], look: [JAR_X, 1.75, JAR_Z], fov: 32 };
};

// Beat 7: Match Beyond 10-man collision (Bloodline 5v5)
const S7a = (f: number): Shot => {
  const u = clamp01((f - 1602) / 231);
  const angle = -0.35 + 0.7 * u;
  return { pos: [Math.sin(angle) * 9.5, 2.6 + 0.4 * u, Math.cos(angle) * 9.5], look: [0, 2.0, 0], fov: 42 - 3 * u };
};

// Beat 8: Crane pull-back coda
const S8a = (f: number): Shot => {
  const u = clamp01((f - 1833) / (TOTAL - 1833));
  return { pos: [1.5 * u, 2.8 + 3.2 * u, 9.2 + 5.8 * u], look: [0, 2.2, 0], fov: 38 + 4 * u };
};

// Pure One-Take continuous camera (0 hard cuts; all transitions are smooth whip-pans/glides)
const CAMS: Record<number, Key[]> = {
  1: [
    { f: 0, s: S1a },
    { f: 22, dur: 22, s: S1b },
    { f: 46, dur: 24, s: S1c },
    { f: 232, cut: true, s: S2a }, // invisible match-cut into full-screen CRT TV, then smooth zoom-out
    { f: 295, dur: 16, s: S2a_dusty },
    { f: 328, dur: 18, s: S2a_tv },
    { f: 386, dur: 16, s: S2a_idea },
    { f: 419, dur: 18, s: S2b },
    { f: 632, dur: 22, s: S3a },
    { f: 825, dur: 18, s: S3b },
    { f: 920, dur: 16, s: S3c },
    { f: 1017, dur: 18, s: S4a },
    { f: 1083, dur: 16, s: S4b },
    { f: 1217, dur: 18, s: S5a },
    { f: 1295, dur: 18, s: S5b },
    { f: 1403, dur: 22, s: S6a },
    { f: 1602, dur: 22, s: S7a },
    { f: 1833, dur: 24, s: S8a },
  ],
};

// Impact kicks (7-frame alternating shake)
const KICKS: [number, number][] = [
  [210 / FPS, 0.9],   // "WarGames" flash
  [920 / FPS, 1.1],   // Cage door slams open
  [1055 / FPS, 0.8],  // Table shatter
  [1175 / FPS, 1.4],  // Crash-land onto Ring 2
  [1625 / FPS, 1.1],  // Match Beyond 10-man collision
];

export const kickAt = (t: number) => {
  let a = 0;
  for (const [t0, g] of KICKS) {
    const n = Math.floor((t - t0) * FPS + 1e-6);
    if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5;
  }
  return a;
};

export const camAt = (id: number, f: number): Cam => {
  const c = run(CAMS[id], f);
  const a = kickAt(f / FPS);
  if (!a) return c;
  const d: V3 = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]];
  const L = Math.hypot(...d);
  const h = Math.hypot(d[0], d[2]) || 1;
  const m = (3 / 640) * Math.tan((c.fov * Math.PI) / 360) * L * a;
  const px = (-d[2] / h) * m * 0.45;
  const pz = (d[0] / h) * m * 0.45;
  return {
    pos: [c.pos[0] + px, c.pos[1] + m, c.pos[2] + pz],
    look: [c.look[0] + px, c.look[1] + m, c.look[2] + pz],
    fov: c.fov,
    roll: c.roll + 0.004 * a,
  };
};

export type Dof = { cInf: number; focus?: (f: number) => V3 };
export const dofAt = (f: number): Dof => {
  if (f < 252) return { cInf: 0 }; // Hook + initial TV zoom-out razor sharp
  if (f < 295) return { cInf: 6, focus: () => [TV_X - 0.5, 1.55, TV_Z] };
  if (f < 328) return { cInf: 10, focus: () => [TV_X - 1.1, 1.35, TV_Z - 1.0] };
  if (f < 386) return { cInf: 6, focus: () => [TV_X + 0.1, 1.84, TV_Z - 0.42] };
  if (f < 419) return { cInf: 8, focus: () => [TV_X - 0.65, 1.5, TV_Z - 0.5] };
  if (f < 632) return { cInf: 8, focus: () => [BP_X, 1.05, BP_Z] };
  if (f < 825) return { cInf: 8, focus: () => [-1.4, 1.9, 6.2] };
  if (f < 920) return { cInf: 6, focus: () => [0, 3.6, 14.0] }; // LED clock sharp
  if (f < 1217) return { cInf: 8 };
  if (f < 1403) return { cInf: 10 };
  if (f < 1602) return { cInf: 10, focus: () => [JAR_X, 1.75, JAR_Z] };
  return { cInf: 0 };
};
