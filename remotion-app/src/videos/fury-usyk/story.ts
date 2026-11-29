// Unified 1-Shot One-Take timeline & camera grammar for "Fury vs. Usyk II" (2113 frames = 70.43 s @ 30 fps).
// Zero hard cuts, zero XFADE: one continuous 3D world with the Boxing Ring [0,0,0], Diorama [0,0,15.5], and Pool [11,0,22].
export const FPS = 30;
export const TOTAL = 2113;

export const RING_Y = 0.84;
export const POOL_ORIGIN: V3 = [11, 0, 22];
export const DIORAMA_ORIGIN: V3 = [0, 0, 15.5];

export type V3 = [number, number, number];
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
export type Zone = "ring" | "pool" | "diorama";
export type ShotDef = {
  id: number;
  a: number;
  b: number;
  light: Light;
  zone: Zone;
};

// Single shot covering the entire 70.43 s film (1 ThreeCanvas, zero WebGL context churn)
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: TOTAL, light: "golden", zone: "ring" },
];

export const XFADE: Record<number, number> = {};
export const FLASH_AT = -999;

export const shotAt = (_f: number) => SHOTS[0];
export const layersAt = (_f: number): { id: number; alpha: number }[] => [
  { id: 1, alpha: 1 },
];

/** Continuous time-of-day parameter: 0 = day, 1 = golden, 2 = night */
export const todAt = (f: number): number => {
  if (f < 665) return 1;
  if (f < 689) return 1 + glide((f - 665) / 24); // golden -> night
  if (f < 921) return 2;
  if (f < 949) return 2 * (1 - glide((f - 921) / 28)); // night -> day
  if (f < 1248) return 0;
  if (f < 1272) return glide((f - 1248) / 24); // day -> golden
  return 1;
};

export const lightKeyAt = (f: number): Light => {
  if (f >= 675 && f < 930) return "night";
  if (f >= 930 && f < 1258) return "day";
  return "golden";
};

// ---------------- camera ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = Partial<Cam> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => Shot };

const mix = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k) as V3,
  look: a.look.map((v, i) => v + (b.look[i] - v) * k) as V3,
  fov: a.fov + (b.fov - a.fov) * k,
  roll: a.roll + (b.roll - a.roll) * k,
});
const full = (c: Shot): Cam => ({ fov: 40, roll: 0, ...c });
const run = (keys: Key[], f: number): Cam => {
  let cur = full(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f < k.f) break;
    cur = k.cut
      ? full(k.s(f))
      : mix(cur, full(k.s(f)), glide((f - k.f) / (k.dur ?? 24)));
  }
  return cur;
};

const T = (f: number) => f / FPS;
const pushK = (f: number, f0: number, rate: number, punch = 0, n = 30) => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > rate) {
    for (let i = 0; i < Math.min(x, n); i++) {
      s +=
        (punch - rate) *
        Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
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

// 1. Snappy 3-second Hook (0..200): Frame 0 two-shot -> dive onto 15kg-lighter Usyk (12..32) -> whip-up to 2m06 giant Fury (38..60) -> face-off (72) -> knockdown & 9s rise (130..200)
const S1a = (f: number) =>
  dolly([1.6, RING_Y + 0.65, 6.2], [0.0, RING_Y + 1.45, 0], pushK(f, 0, 0.003), {
    fov: 46,
    roll: -0.04,
  });
const S1HookUsyk = (f: number) =>
  dolly([1.15, RING_Y + 1.5, 3.6], [0.85, RING_Y + 1.45, 0], pushK(f, 12, 0.004), {
    fov: 36,
    roll: 0.03,
  });
const S1HookFury = (f: number) =>
  dolly([-0.45, RING_Y + 0.85, 4.1], [-0.95, RING_Y + 1.85, 0], pushK(f, 38, 0.004), {
    fov: 40,
    roll: -0.045,
  });
const S1b = (f: number) =>
  dolly([-0.2, RING_Y + 1.5, 5.2], [0, RING_Y + 1.4, 0], pushK(f, 72, 0.0025), {
    fov: 44,
    roll: 0.02,
  });
const S1c = (f: number) => {
  const dropK = clamp01((f - 135) / 10);
  const riseK = easeOut(clamp01((f - 168) / 9));
  const down = dropK * (1 - riseK);
  const lookX = -0.95 - 0.45 * down;
  const lookY = RING_Y + 1.12 - 0.68 * down;
  const posX = -1.0 - 0.35 * down;
  // Lift camera high enough when Fury is flat on the mat so front ropes project cleanly below his face
  const posY = RING_Y + 1.35 + 1.45 * down;
  return dolly(
    [posX, posY, 5.5 + 0.5 * down],
    [lookX, lookY, 0],
    pushK(f, 130, 0.0025, 0.005, 25),
    { fov: 44 + 2 * down, roll: 0.04 * (1 - down) }
  );
};

// 2. December Arena wide (200..317)
const S2a = (f: number) =>
  dolly([4.2, 5.2, 11.5], [0, 2.8, -1.5], pushK(f, 200, 0.002), { fov: 44 });

// 3. Fury Ballet (317..506)
const S3a = (f: number) =>
  dolly([-1.6, RING_Y + 1.4, 5.8], [-0.3, RING_Y + 1.15, 0], pushK(f, 317, 0.0025), {
    fov: 42,
  });
const S3b = (f: number) =>
  dolly([1.6, RING_Y + 0.85, 5.2], [-0.1, RING_Y + 0.75, 0], pushK(f, 410, 0.0025), {
    fov: 40,
    roll: -0.035,
  });

// 4. Usyk Unblinking CU (506..665)
const S4a = (f: number) =>
  dolly([1.2, RING_Y + 1.65, 3.4], [0.85, RING_Y + 1.55, 0], pushK(f, 506, 0.003), {
    fov: 34,
  });

// 5. Wilder Punch + 9s Mummy Resurrection (665..921)
const S5a = (f: number) =>
  dolly([1.8, RING_Y + 1.7, 6.2], [0, RING_Y + 1.4, 0], pushK(f, 665, 0.0025), {
    fov: 44,
  });
const S5Punch = (f: number) =>
  dolly([0.9, RING_Y + 1.75, 4.1], [-0.3, RING_Y + 1.48, 0], pushK(f, 746, 0.004), {
    fov: 32,
    roll: -0.04,
  });
const S5b = (f: number) => {
  const fallK = clamp01((f - 760) / 10);
  const riseK = easeOut(clamp01((f - 870) / 9));
  const down = fallK * (1 - riseK);
  const lookX = -0.4 - 0.75 * down;
  const lookY = RING_Y + 1.15 - 0.68 * down;
  const posX = -0.8 - 0.45 * down;
  // High angle during knockdown so front ropes never cross Fury's face
  const posY = RING_Y + 1.45 + 1.35 * down;
  return dolly(
    [posX, posY, 5.6 + 0.5 * down],
    [lookX, lookY, 0],
    pushK(f, 762, 0.002, 0.004, 24),
    { fov: 44 + 2 * down, roll: 0.05 * (1 - down) }
  );
};

// 6. Pool 4:30 Breath-Hold at POOL_ORIGIN [11, 0, 22] (921..1248)
const PX = POOL_ORIGIN[0];
const PZ = POOL_ORIGIN[2];
const S6a = (f: number) =>
  dolly([PX + 0.55, 1.8, PZ + 7.2], [PX + 0.55, 1.35, PZ], pushK(f, 921, 0.0022), {
    fov: 44,
  });
const S6b = (f: number) =>
  dolly([PX + 0.65, 1.55, PZ + 5.8], [PX + 0.55, 1.3, PZ], pushK(f, 1060, 0.0025), {
    fov: 42,
    roll: -0.025,
  });

// 7. Deadpan Double Line (1248..1399)
const S7a = (f: number) =>
  dolly([0.0, RING_Y + 1.6, 6.4], [0, RING_Y + 1.45, 0], pushK(f, 1248, 0.0025), {
    fov: 46,
  });
const S7Punch = (f: number) =>
  dolly([-0.15, RING_Y + 1.75, 4.6], [-0.35, RING_Y + 1.5, 0], pushK(f, 1296, 0.004), {
    fov: 35,
    roll: -0.035,
  });
const S7b = (f: number) =>
  dolly([1.4, RING_Y + 1.6, 5.4], [0.45, RING_Y + 1.45, 0], pushK(f, 1323, 0.0028), {
    fov: 44,
    roll: 0.04,
  });

// 8. Diorama at DIORAMA_ORIGIN [0, 0, 15.5] (1399..1672)
const DX = DIORAMA_ORIGIN[0];
const DZ = DIORAMA_ORIGIN[2];
const S8a = (f: number) =>
  dolly([DX, 2.7, DZ + 9.4], [DX, 1.75, DZ], pushK(f, 1399, 0.0022), { fov: 46 });
const S8Truck = (f: number) =>
  dolly([DX - 1.8, 2.05, DZ + 4.4], [DX - 1.3, 1.45, DZ], pushK(f, 1545, 0.003), {
    fov: 38,
    roll: -0.025,
  });
const S8Sub = (f: number) =>
  dolly([DX + 1.7, 1.95, DZ + 4.2], [DX + 1.3, 1.44, DZ], pushK(f, 1608, 0.003), {
    fov: 36,
    roll: 0.025,
  });

// 9. Championship Rounds + $200M + Callback Coda (1672..2113)
const S9a = (f: number) =>
  dolly([-1.5, RING_Y + 1.65, 6.6], [0, RING_Y + 1.4, 0], pushK(f, 1672, 0.0025), {
    fov: 46,
  });
const S9Punch1 = (f: number) =>
  dolly([0.45, RING_Y + 1.85, 5.1], [-0.3, RING_Y + 1.48, 0], pushK(f, 1702, 0.004), {
    fov: 38,
    roll: -0.04,
  });
const S9b = (f: number) =>
  dolly([1.6, RING_Y + 2.0, 8.2], [-0.1, RING_Y + 1.45, 0], pushK(f, 1768, 0.0022), {
    fov: 46,
    roll: 0.03,
  });
const S9Punch2 = (f: number) =>
  dolly([0.35, RING_Y + 1.85, 5.0], [-0.3, RING_Y + 1.5, 0], pushK(f, 1822, 0.004), {
    fov: 37,
    roll: 0.045,
  });
const S9c = (f: number) => {
  const s = glide((f - 1912) / 180);
  return {
    pos: [1.6 + 4.8 * s, RING_Y + 2.0 + 5.4 * s, 8.2 + 4.8 * s] as V3,
    look: [-0.1 * (1 - s), RING_Y + 1.45 + 0.85 * s, 0] as V3,
    fov: 46,
    roll: 0.03 * (1 - s),
  };
};

// One continuous One-Take keyframe chain across the entire 70.43 s video (ZERO hard cuts)
const CAMS: Record<number, Key[]> = {
  1: [
    { f: 0, s: S1a },
    { f: 12, dur: 20, s: S1HookUsyk }, // Dive onto 15kg-lighter Usyk's unblinking stare
    { f: 38, dur: 22, s: S1HookFury }, // Whip-up from below onto 2m06 giant Fury
    { f: 72, dur: 22, s: S1b },
    { f: 130, dur: 22, s: S1c },
    { f: 200, dur: 28, s: S2a },
    { f: 317, dur: 26, s: S3a },
    { f: 410, dur: 26, s: S3b },
    { f: 506, dur: 24, s: S4a },
    { f: 665, dur: 24, s: S5a },
    { f: 746, dur: 9, s: S5Punch }, // Snap zoom onto Wilder's punch (755)
    { f: 764, dur: 16, s: S5b },
    { f: 921, dur: 28, s: S6a },
    { f: 1060, dur: 28, s: S6b },
    { f: 1248, dur: 26, s: S7a }, // Fly from pool to wide ring shot (1248..1274), hold wide (1274..1296)
    { f: 1296, dur: 9, s: S7Punch }, // Zoom IN onto Usyk's punch (1305)
    { f: 1312, dur: 12, s: S7a }, // Zoom OUT back to wide before Fury turns nervous (1323)
    { f: 1323, dur: 20, s: S7b },
    { f: 1399, dur: 26, s: S8a },
    { f: 1545, dur: 18, s: S8Truck },
    { f: 1608, dur: 18, s: S8Sub },
    { f: 1672, dur: 38, s: S9a },
    { f: 1702, dur: 8, s: S9Punch1 }, // Snap zoom onto Championship combo 1 (1710)
    { f: 1724, dur: 18, s: S9a },
    { f: 1768, dur: 24, s: S9b },
    { f: 1822, dur: 8, s: S9Punch2 }, // Snap zoom onto Championship combo 2 (1830)
    { f: 1844, dur: 18, s: S9b },
    { f: 1912, dur: 32, s: S9c },
  ],
};

// Impact kicks (7-frame alternating shake)
const KICKS: [number, number][] = [
  [168 / FPS, 1.4],
  [755 / FPS, 2.2],
  [870 / FPS, 1.5],
  [1305 / FPS, 1.8],
  [1710 / FPS, 2.0],
  [1830 / FPS, 2.2],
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
  const c = run(CAMS[id] ?? CAMS[1], f);
  const a = kickAt(T(f));
  if (!a) return c;
  const d: V3 = [
    c.look[0] - c.pos[0],
    c.look[1] - c.pos[1],
    c.look[2] - c.pos[2],
  ];
  const L = Math.hypot(...d);
  const h = Math.hypot(d[0], d[2]) || 1;
  const m = (3 / 640) * Math.tan((c.fov * Math.PI) / 360) * L * a;
  return {
    ...c,
    look: [
      c.look[0] - (d[2] / h) * m,
      c.look[1] + 0.6 * m,
      c.look[2] + (d[0] / h) * m,
    ],
    roll: c.roll + a * 0.004,
  };
};

export const keyEnd = (id: number, f: number) => {
  let e = 0;
  for (const k of CAMS[id] ?? CAMS[1]) {
    if (f >= k.f) e = k.f + (k.cut ? 0 : k.dur ?? 24);
  }
  return Math.max(f, e);
};

// ---------------- lens: depth of field + foreground ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
  { f: 0, cInf: 0 },
  { f: 200, cInf: 0 },
  { f: 317, cInf: 8 },
  { f: 506, cInf: 14, focus: () => [0.85, RING_Y + 1.55, 0] },
  { f: 665, cInf: 10 },
  { f: 921, dur: 28, cInf: 8 },
  { f: 1248, dur: 26, cInf: 8 },
  { f: 1399, dur: 26, cInf: 8 },
  { f: 1545, dur: 18, cInf: 12, focus: () => [DX - 1.3, 1.45, DZ] },
  { f: 1608, dur: 18, cInf: 12, focus: () => [DX + 1.3, 1.44, DZ] },
  { f: 1672, dur: 38, cInf: 0 },
];

export const dofAt = (f: number) => {
  let i = 0;
  while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i];
  const p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};

export const focusAt = (id: number, f: number): V3 => {
  const d = dofAt(f);
  return d.focus ? d.focus(f) : camAt(id, f).look;
};

export type Fg = { a: number; b: number; kit: string; pos: V3; s?: number; yaw?: number };
export const FOREGROUND: Fg[] = [];

export type CamBeat = { f: number; pos: V3; look: V3; fov?: number; roll?: number; cut?: boolean };
export const oneTakeCam = (_beats: CamBeat[], f: number) => camAt(1, f);
