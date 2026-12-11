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

// Decisive camera choreography: wide two-shots, sharp cut-ins onto mentioned characters, snappy action snaps
const CAMS: Record<number, Key[]> = {
  1: [
    // Beat 1: Hook (0..185) — Wide-medium framing both Masvidal & Askren + 00:05 Jumbotron, then snappy reframe for Ref sprinting in
    { f: 0, s: (f) => dolly([-0.08, MAT_Y + 1.55, 6.25], [-0.15, MAT_Y + 1.45, -0.35], pushK(f, 0, 0.0018), { fov: 46, roll: -0.02 }) },
    { f: 112, dur: 10, s: (f) => dolly([0.35, MAT_Y + 1.48, 6.50], [0.15, MAT_Y + 1.32, -0.10], pushK(f, 112, 0.0024, 0.007, 16), { fov: 45, roll: 0.015 }) },

    // Beat 2: Vegas Setting & Askren 19-0 + Leg-Grab Takedown (185..425)
    { f: 185, cut: true, s: (f) => dolly([0.0, 3.75, 10.2], [0.0, 2.05, -0.8], pushK(f, 185, 0.0018), { fov: 46, roll: 0.0 }) },
    { f: 253, cut: true, s: (f) => dolly([-1.45, MAT_Y + 1.52, 4.60], [-1.45, MAT_Y + 1.38, 0.18], pushK(f, 253, 0.0020), { fov: 40, roll: -0.015 }) },
    { f: 368, dur: 10, s: (f) => dolly([-0.34, MAT_Y + 1.02, 4.55], [-0.34, MAT_Y + 0.90, 0.14], pushK(f, 368, 0.0020), { fov: 42, roll: 0.025 }) },

    // Beat 3: ATT Gym Secret Drill & Cage-Mesh Smirk (425..595)
    { f: 425, cut: true, s: (f) => dolly([10.22, 1.55, 4.35], [10.22, 1.35, -2.5], pushK(f, 425, 0.0018), { fov: 46, roll: 0.0 }) },
    { f: 474, dur: 10, s: (f) => dolly([10.85, 1.28, 1.55], [10.85, 1.12, -2.5], pushK(f, 474, 0.0028, 0.008, 14), { fov: 40, roll: 0.025 }) },
    { f: 535, cut: true, s: (f) => dolly([2.25, MAT_Y + 1.42, 3.55], [1.90, MAT_Y + 1.28, 0.25], pushK(f, 535, 0.0028), { fov: 36, roll: 0.02 }) },

    // Beat 4: Opening Bell -> Wide Two-Shot -> Masvidal Sprint -> Askren Duck -> Convergence (595..821)
    { f: 595, cut: true, s: (f) => dolly([0.10, MAT_Y + 2.15, 11.40], [0.10, MAT_Y + 1.35, 0.10], pushK(f, 595, 0.0015), { fov: 48, roll: 0.0 }) },
    {
      f: 620, dur: 10, s: (f) => {
        const mx = 2.35 - 2.00 * clamp01((f - 618) / 168);
        return dolly([mx + 0.45, MAT_Y + 0.65, 3.65], [mx, MAT_Y + 1.05, 0.10], 1, { fov: 40, roll: -0.035 });
      },
    },
    {
      f: 700, cut: true, s: (f) => {
        const ax = f < 710 ? -2.10 + 0.75 * clamp01((f - 620) / 90) : -1.45 + 0.65 * clamp01((f - 710) / 111);
        return dolly([ax - 0.30, MAT_Y + 0.95, 3.55], [ax + 0.10, MAT_Y + 0.98, 0.12], pushK(f, 700, 0.0025), { fov: 39, roll: 0.03 });
      },
    },
    {
      f: 755, cut: true, s: (f) => {
        const u = clamp01((f - 755) / 66);
        const midX = -0.24 - 0.26 * u;
        const z = 6.20 - 2.00 * easeOut(u);
        return { pos: [midX + 0.35 * (1 - u), MAT_Y + 1.15, z], look: [midX, MAT_Y + 1.20, 0.10], fov: 44 - 4 * u, roll: 0.03 * u };
      },
    },

    // Beat 5: CRACK! & Stiff-Board Fall (821..918)
    { f: 821, cut: true, s: (f) => dolly([-0.32, MAT_Y + 1.28, 4.25], [-0.48, MAT_Y + 1.22, 0.12], pushK(f, 821, 0.0030, 0.010, 14), { fov: 40, roll: -0.04 }) },
    { f: 860, dur: 10, s: (f) => dolly([-0.55, MAT_Y + 1.35, 5.40], [-0.55, MAT_Y + 0.85, 0.05], pushK(f, 860, 0.0018), { fov: 44, roll: 0.0 }) },

    // Beat 6: Luckily / Unluckily — Record Book (918..1147)
    { f: 918, cut: true, s: (f) => dolly([-0.55, MAT_Y + 1.95, 9.20], [-0.55, MAT_Y + 1.55, -0.80], pushK(f, 918, 0.0016), { fov: 46, roll: 0.0 }) },
    { f: 995, dur: 10, s: (f) => dolly([0.0, MAT_Y + 2.15, 5.20], [0.0, MAT_Y + 2.05, -2.20], pushK(f, 995, 0.0022), { fov: 44, roll: 0.0 }) },

    // Beat 7: Analogy — Slamming Door Physics Diorama (1147..1285)
    { f: 1147, cut: true, s: (f) => dolly([-11.00, 2.75, 5.20], [-10.90, 1.05, -2.5], pushK(f, 1147, 0.0018), { fov: 46, roll: 0.0 }) },
    { f: 1212, dur: 8, s: (f) => dolly([-10.45, 1.65, 2.55], [-10.35, 1.25, -2.5], pushK(f, 1212, 0.0024, 0.008, 12), { fov: 42, roll: -0.025 }) },

    // Beat 8: Vegas Lesson & Coda (1285..1476)
    { f: 1285, cut: true, s: (f) => dolly([0.0, MAT_Y + 1.80, 6.80], [0.0, MAT_Y + 1.30, -0.2], pushK(f, 1285, 0.0016), { fov: 46, roll: 0.0 }) },
    { f: 1390, dur: 14, s: (f) => dolly([0.0, 3.55, 9.60], [0.0, 2.15, -1.2], pushK(f, 1390, 0.0012), { fov: 46, roll: 0.0 }) },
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

// DOF: cInf = 0 on wide arena/two-shots, cInf <= 10 whenever Jumbotron/signs are read, 10..12 on character close-ups
export const dofAt = (f: number): { cInf: number; focus?: (f: number) => V3 } => {
  if (f < 185) return { cInf: 8, focus: () => [0.0, MAT_Y + 1.35, 0.0] };
  if (f < 253) return { cInf: 0 };
  if (f < 368) return { cInf: 11, focus: () => [-1.45, MAT_Y + 1.35, 0.18] };
  if (f < 425) return { cInf: 10, focus: () => [-0.52, MAT_Y + 0.90, 0.15] };
  if (f < 474) return { cInf: 0 };
  if (f < 535) return { cInf: 10, focus: () => [10.85, 1.15, -2.5] };
  if (f < 595) return { cInf: 12, focus: () => [1.90, MAT_Y + 1.30, 0.25] };
  if (f < 620) return { cInf: 0 };
  if (f < 700) return { cInf: 10, focus: (fr) => [2.35 - 2.00 * clamp01((fr - 618) / 168), MAT_Y + 1.05, 0.10] };
  if (f < 755) {
    return {
      cInf: 11,
      focus: (fr) => [
        fr < 710 ? -2.10 + 0.75 * clamp01((fr - 620) / 90) : -1.45 + 0.65 * clamp01((fr - 710) / 111),
        MAT_Y + 0.98,
        0.12,
      ],
    };
  }
  if (f < 821) return { cInf: 8, focus: () => [-0.35, MAT_Y + 1.15, 0.10] };
  if (f < 860) return { cInf: 12, focus: () => [-0.55, MAT_Y + 1.10, 0.12] };
  if (f < 918) return { cInf: 8, focus: () => [-0.55, MAT_Y + 0.85, 0.05] };
  if (f < 995) return { cInf: 0 };
  if (f < 1147) return { cInf: 8, focus: () => [0.0, MAT_Y + 2.2, -2.2] };
  if (f < 1212) return { cInf: 0 };
  if (f < 1285) return { cInf: 9, focus: () => [-10.35, 1.20, -2.5] };
  return { cInf: 0 };
};

export const FOREGROUND: { shot: number; kind: "post" | "rail"; p: V3; w: number; h: number }[] = [];
