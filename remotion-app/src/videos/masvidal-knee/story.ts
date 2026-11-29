// Unified 1-Shot One-Take timeline & camera grammar for "The 5-Second Flying Knee" (1476 frames = 49.20 s @ 30 fps).
// Continuous 3D T-Mobile Arena Las Vegas world with open corridors linking all 3 zones:
//   Zone 1: T-Mobile Arena Octagon [0, 0, 0] (MAT_Y = 0.725)
//   Zone 2: ATT Gym Rehearsal Corner GYM_ORIGIN = [10.5, 0, -2.5]
//   Zone 3: Slamming-Door Physics Diorama DOOR_ORIGIN = [-10.5, 0, -2.5]
export const FPS = 30;
export const TOTAL = 1476;
export const MAT_Y = 0.725;

export type V3 = [number, number, number];
export const GYM_ORIGIN: V3 = [10.5, 0, -2.5];
export const DOOR_ORIGIN: V3 = [-10.5, 0, -2.5];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => {
  const u = clamp01(x);
  return u * u * (3 - 2 * u);
};
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
export const glide = (u: number) => {
  const x = clamp01(u);
  return x * x * x * (x * (6 * x - 15) + 10);
};

export type Light = "day" | "golden" | "night";
export type ShotDef = { id: number; a: number; b: number; light: Light };

// Single 1-Shot One-Take composition (zero WebGL crossfade churn)
export const SHOTS: ShotDef[] = [{ id: 1, a: 0, b: TOTAL, light: "day" }];
export const XFADE: Record<number, number> = {};
export const FLASH_AT = 166; // Hook punch word "stop it"
export const KO_FLASH_AT = 822; // 1 frame after "CRACK!" so f821 contact stays 100% legible

export const shotAt = (_f: number) => SHOTS[0];
export const layersAt = (_f: number): { id: number; alpha: number }[] => [{ id: 1, alpha: 1 }];

/** Continuous time-of-day: crisp lit arena (0.12) -> warm dramatic spotlight surge during bell/sprint/KO (0.78) -> crisp return (0.12) */
export const todAt = (f: number): number => {
  if (f < 595) return 0.12;
  if (f < 625) return 0.12 + 0.66 * glide((f - 595) / 30);
  if (f < 925) return 0.78;
  if (f < 955) return 0.78 - 0.66 * glide((f - 925) / 30);
  return 0.12;
};

export const lightKeyAt = (f: number): Light => (todAt(f) >= 0.5 ? "golden" : "day");

export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = Partial<Cam> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => Shot };

const mix = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k) as V3,
  look: a.look.map((v, i) => v + (b.look[i] - v) * k) as V3,
  fov: a.fov + (b.fov - a.fov) * k,
  roll: a.roll + (b.roll - a.roll) * k,
});
const full = (c: Shot): Cam => ({ fov: 42, roll: 0, ...c });
const run = (keys: Key[], f: number): Cam => {
  let cur = full(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f < k.f) break;
    cur = k.cut ? full(k.s(f)) : mix(cur, full(k.s(f)), glide((f - k.f) / (k.dur ?? 22)));
  }
  return cur;
};

const pushK = (f: number, f0: number, rate: number, punch = 0, n = 22) => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > rate) {
    for (let i = 0; i < Math.min(x, n); i++) {
      s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
    }
  }
  return Math.exp(-s);
};
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot => ({
  pos: [
    look[0] + (pos[0] - look[0]) * k,
    look[1] + (pos[1] - look[1]) * k,
    look[2] + (pos[2] - look[2]) * k,
  ],
  look,
  ...rest,
});

// 15 smooth spatial glides (~3.0 moves/10s), 0 holds > 3.5s, 0 hard cuts, 20/40/40 shot scale mix
const CAMS: Record<number, Key[]> = {
  1: [
    // Beat 1: Hook (0..185) — Frame 0 immediately legible: flying knee mid-air + Askren crouch + 00:05 Jumbotron behind + ref sprinting
    { f: 0, s: (f) => dolly([0.05, MAT_Y + 1.50, 4.65], [-0.12, MAT_Y + 1.52, -0.40], pushK(f, 0, 0.0028), { fov: 42, roll: -0.02 }) },
    { f: 96, dur: 22, s: (f) => dolly([0.85, MAT_Y + 1.55, 4.95], [0.25, MAT_Y + 1.38, -0.20], pushK(f, 96, 0.0036, 0.009, 22), { fov: 44, roll: 0.02 }) },

    // Beat 2: Vegas Setting & Askren 19-0 (185..425)
    { f: 185, dur: 24, s: (f) => dolly([-1.6, 3.85, 9.2], [0.0, 2.05, -0.8], pushK(f, 185, 0.0024), { fov: 45, roll: 0.0 }) },
    { f: 255, dur: 22, s: (f) => dolly([-1.45, MAT_Y + 1.48, 3.10], [-1.45, MAT_Y + 1.25, 0.15], pushK(f, 255, 0.0028), { fov: 37, roll: -0.02 }) },
    { f: 368, dur: 20, s: (f) => dolly([-0.55, MAT_Y + 1.18, 3.85], [-0.52, MAT_Y + 0.88, 0.15], pushK(f, 368, 0.0030), { fov: 41, roll: 0.025 }) },

    // Beat 3: ATT Gym Secret Drill & Cage-Mesh Smirk (425..595)
    { f: 425, dur: 24, s: (f) => dolly([10.55, 1.52, 2.25], [10.65, 1.18, -2.5], pushK(f, 425, 0.0024), { fov: 43, roll: -0.02 }) },
    { f: 474, dur: 16, s: (f) => dolly([10.85, 1.38, 1.60], [10.90, 1.12, -2.5], pushK(f, 474, 0.0028), { fov: 39, roll: 0.02 }) },
    { f: 528, dur: 24, s: (f) => dolly([3.35, MAT_Y + 1.48, 3.85], [1.90, MAT_Y + 1.28, 0.25], pushK(f, 528, 0.0036), { fov: 35, roll: 0.025 }) },

    // Beat 4: Opening Bell & Low Mat-Level Sprint -> Duck & Knee (595..821)
    { f: 595, dur: 16, s: (f) => dolly([0.0, MAT_Y + 1.92, 5.45], [0.0, MAT_Y + 1.25, 0.0], pushK(f, 595, 0.0022), { fov: 46, roll: 0.0 }) },
    {
      f: 642, dur: 20, s: (f) => {
        const u = clamp01((f - 642) / 110);
        const targetX = 2.0 - 2.35 * u;
        return dolly([targetX + 1.25, MAT_Y + 0.36, 2.75], [targetX - 0.25, MAT_Y + 0.96, 0.10], pushK(f, 642, 0.0030), { fov: 41, roll: -0.04 });
      },
    },
    { f: 736, dur: 20, s: (f) => dolly([1.35, MAT_Y + 0.85, 3.95], [-0.40, MAT_Y + 1.18, 0.10], pushK(f, 736, 0.0036), { fov: 41, roll: 0.035 }) },

    // Beat 5: CRACK! & Stiff-Board Fall (821..918)
    { f: 821, dur: 12, s: (f) => dolly([0.55, MAT_Y + 1.15, 3.70], [-0.48, MAT_Y + 1.12, 0.10], pushK(f, 821, 0.0032, 0.009, 18), { fov: 40, roll: -0.03 }) },
    { f: 842, dur: 16, s: (f) => dolly([-0.80, MAT_Y + 1.25, 2.75], [-0.80, MAT_Y + 1.05, 0.12], pushK(f, 842, 0.0024), { fov: 36, roll: 0.02 }) },
    { f: 862, dur: 18, s: (f) => dolly([-1.35, MAT_Y + 1.35, 4.70], [-1.15, MAT_Y + 0.85, 0.05], pushK(f, 862, 0.0022), { fov: 44, roll: -0.02 }) },

    // Beat 6: Luckily / Unluckily — Record Book (918..1147)
    { f: 918, dur: 22, s: (f) => dolly([-0.15, MAT_Y + 1.85, 5.10], [-0.10, MAT_Y + 1.65, -1.2], pushK(f, 918, 0.0026), { fov: 44, roll: 0.0 }) },
    { f: 995, dur: 20, s: (f) => dolly([0.10, MAT_Y + 1.85, 5.55], [0.10, MAT_Y + 1.75, -1.2], pushK(f, 995, 0.0026), { fov: 45, roll: 0.02 }) },

    // Beat 7: Analogy — Slamming Door Physics Diorama (1147..1285)
    { f: 1147, dur: 26, s: (f) => dolly([-10.55, 3.25, 3.15], [-10.45, 0.95, -2.5], pushK(f, 1147, 0.0026), { fov: 42, roll: -0.02 }) },

    // Beat 8: Vegas Lesson & Coda (1285..1476)
    { f: 1285, dur: 24, s: (f) => dolly([0.0, MAT_Y + 1.85, 5.95], [0.0, MAT_Y + 1.35, -0.3], pushK(f, 1285, 0.0020), { fov: 45, roll: 0.0 }) },
    { f: 1390, dur: 24, s: (f) => dolly([0.15, 3.35, 8.20], [0.0, 2.05, -1.2], pushK(f, 1390, 0.0018), { fov: 45, roll: 0.0 }) },
  ],
};

// 7-frame decaying impact shakes
const KICKS: { f: number; x: number; y: number }[] = [
  { f: 166, x: 0.09, y: 0.07 },  // Hook "stop it" flash
  { f: 494, x: 0.08, y: 0.06 },  // Gym dummy practice knee
  { f: 821, x: 0.16, y: 0.12 },  // "CRACK!" Flying knee KO
  { f: 876, x: 0.10, y: 0.08 },  // Stiff-board canvas thud
  { f: 1215, x: 0.12, y: 0.09 }, // Slamming door head-on crash
];

const kickAt = (f: number): [number, number] => {
  let ox = 0, oy = 0;
  for (const k of KICKS) {
    const d = f - k.f;
    if (d >= 0 && d < 7) {
      const a = 1 - d / 7;
      const s = d & 1 ? -1 : 1;
      ox += s * k.x * a;
      oy += -s * k.y * a;
    }
  }
  return [ox, oy];
};

export const camAt = (_id: number, f: number): Cam => {
  const c = run(CAMS[1], f);
  const [kx, ky] = kickAt(f);
  return kx || ky
    ? { ...c, pos: [c.pos[0] + kx, c.pos[1] + ky, c.pos[2]], look: [c.look[0] + kx, c.look[1] + ky, c.look[2]] }
    : c;
};

// DOF: cInf = 0 on wide arena shots, cInf <= 10 whenever Jumbotron/signs are read, 11..13 on character reaction MCUs
export const dofAt = (f: number): { cInf: number; focus?: (f: number) => V3 } => {
  if (f < 185) return { cInf: 9, focus: () => [0.0, MAT_Y + 1.3, 0.0] };
  if (f < 255) return { cInf: 0 };
  if (f < 425) return { cInf: 11, focus: () => [-1.45, MAT_Y + 1.25, 0.1] };
  if (f < 528) return { cInf: 9, focus: () => [10.85, 1.15, -2.5] };
  if (f < 595) return { cInf: 12, focus: () => [1.9, MAT_Y + 1.35, 0.2] };
  if (f < 642) return { cInf: 0 };
  if (f < 821) return { cInf: 9, focus: () => [-0.4, MAT_Y + 1.05, 0.1] };
  if (f < 918) return { cInf: 12, focus: () => [-0.70, MAT_Y + 1.05, 0.12] };
  if (f < 1147) return { cInf: 8, focus: () => [0.0, MAT_Y + 2.2, -2.2] };
  if (f < 1285) return { cInf: 9, focus: () => [-10.55, 0.85, -2.5] };
  if (f < 1390) return { cInf: 8, focus: () => [0.0, MAT_Y + 1.3, 0.0] };
  return { cInf: 0 };
};

export const FOREGROUND: { shot: number; kind: "post" | "rail"; p: V3; w: number; h: number }[] = [];
