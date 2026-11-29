// Unified 1-Shot One-Take timeline & camera grammar for "The Sunglasses Spy" (2345 frames = 78.16 s @ 30 fps).
// One continuous 3D "The Big House" Stadium world with open corridors linking all zones:
//   Main Field & 2-Tier Red/Blue Bowl [0, 0, 0]
//   War-Room Table [-9.5, 0, -5.5] | TV Sideline [9.5, 0, -5.5]
//   Paranoia Sideline [0.5, 0, 5.5] | Gym Diorama [0, 0, 13.5] | Helmet Radio [-9.5, 0, 5.5]
export const FPS = 30;
export const TOTAL = 2345;

export const WAR_ORIGIN: V3 = [-9.5, 0, -5.5];
export const TV_ORIGIN: V3 = [9.5, 0, -5.5];
export const PARANOIA_ORIGIN: V3 = [0.5, 0, 5.5];
export const GYM_ORIGIN: V3 = [0, 0, 13.5];
export const HELMET_ORIGIN: V3 = [-9.5, 0, 5.5];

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
export type ShotDef = {
  id: number;
  a: number;
  b: number;
  light: Light;
};

// Single shot covering the entire 78.16 s film (1 ThreeCanvas, zero WebGL context churn)
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: TOTAL, light: "day" },
];

export const XFADE: Record<number, number> = {};
export const FLASH_AT = 244;

export const shotAt = (_f: number) => SHOTS[0];
export const layersAt = (_f: number): { id: number; alpha: number }[] => [
  { id: 1, alpha: 1 },
];

/** Continuous time-of-day: crisp November day (0) -> warm late-afternoon golden (1) at TV/Paranoia/Coda */
export const todAt = (f: number): number => {
  if (f < 1090) return 0.12;
  if (f < 1120) return 0.12 + 0.78 * glide((f - 1090) / 30); // day -> golden
  if (f < 1840) return 0.9;
  if (f < 1868) return 0.9 - 0.75 * glide((f - 1840) / 28); // golden -> bright day for gym diorama & helmet
  if (f < 2110) return 0.15;
  if (f < 2140) return 0.15 + 0.75 * glide((f - 2110) / 30); // day -> golden coda
  return 0.9;
};

export const lightKeyAt = (f: number): Light => {
  const t = todAt(f);
  return t >= 0.55 ? "golden" : "day";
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
const full = (c: Shot): Cam => ({ fov: 42, roll: 0, ...c });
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

const pushK = (f: number, f0: number, rate: number, punch = 0, n = 28) => {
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

// Beat 1: Hook (0..245) — Frame 0 immediately legible: Sunglasses Spy filming gesturing Rival Coach inside packed Red/Blue Big House
const B1_open = (f: number) =>
  dolly([0.05, 1.65, 2.75], [0.05, 1.35, -4.6], pushK(f, 0, 0.0026), {
    fov: 46,
    roll: -0.025,
  });
const B1_spy = (f: number) =>
  dolly([-0.86, 1.52, -1.32], [-0.95, 1.48, -4.2], pushK(f, 95, 0.0038), {
    fov: 36,
    roll: 0.03,
  });
const B1_signal = (f: number) =>
  dolly([1.02, 1.54, -2.55], [1.05, 1.48, -5.2], pushK(f, 175, 0.0042, 0.006, 20), {
    fov: 35,
    roll: -0.04,
  });

// Beat 2: "The Game" 120+ yrs & 110,000 Big House + 12-Team Playoff (245..639)
const B2_bowl = (f: number) =>
  dolly([0.0, 9.6, 16.5], [0.0, 3.8, -10.5], pushK(f, 245, 0.0018), {
    fov: 48,
    roll: 0,
  });
const B2_swoop = (f: number) =>
  dolly([-1.1, 5.1, 11.4], [0.0, 2.0, -3.5], pushK(f, 355, 0.0022), {
    fov: 46,
    roll: 0.02,
  });
const B2_clash = (f: number) =>
  dolly([0.25, 1.85, 7.6], [0.0, 1.35, 0.0], pushK(f, 474, 0.0028, 0.005, 24), {
    fov: 46,
    roll: -0.03,
  });
const B2_clash_cu = (f: number) =>
  dolly([-0.55, 1.72, 6.65], [0.0, 1.38, 0.0], pushK(f, 555, 0.0032), {
    fov: 45,
    roll: 0.035,
  });

// Beat 3: Connor Stalions 30-Game Spy Ring & 600-Page Manifesto at WAR_ORIGIN [-9.5, 0, -5.5] (639..1096)
const WX = WAR_ORIGIN[0], WZ = WAR_ORIGIN[2];
const B3_war = (f: number) =>
  dolly([WX + 0.25, 2.0, WZ + 5.6], [WX, 1.35, WZ - 0.3], pushK(f, 639, 0.0022), {
    fov: 44,
    roll: 0.02,
  });
const B3_war_cu = (f: number) =>
  dolly([WX + 0.35, 1.82, WZ + 4.95], [WX + 0.05, 1.32, WZ - 0.2], pushK(f, 715, 0.0028), {
    fov: 43,
    roll: -0.03,
  });
const B3_scouts = (f: number) =>
  dolly([WX - 0.5, 2.35, WZ + 6.4], [WX, 1.55, WZ - 1.6], pushK(f, 793, 0.0024), {
    fov: 46,
    roll: -0.025,
  });
const B3_tickets = (f: number) =>
  dolly([WX - 0.65, 1.6, WZ + 2.9], [WX - 0.52, 1.02, WZ + 0.1], pushK(f, 895, 0.0032), {
    fov: 38,
    roll: -0.02,
  });
const B3_manifesto = (f: number) =>
  dolly([WX + 0.95, 1.65, WZ + 3.1], [WX + 0.72, 1.25, WZ + 0.1], pushK(f, 996, 0.0038), {
    fov: 34,
    roll: 0.03,
  });

// Beat 4: Caught on Live TV at TV_ORIGIN [9.5, 0, -5.5] (1096..1333)
const TX = TV_ORIGIN[0], TZ = TV_ORIGIN[2];
const B4_wide = (f: number) =>
  dolly([TX + 0.15, 1.75, TZ + 6.4], [TX, 1.35, TZ], pushK(f, 1096, 0.0028), {
    fov: 46,
    roll: -0.03,
  });
const B4_cu = (f: number) =>
  dolly([TX + 0.05, 1.65, TZ + 5.1], [TX, 1.4, TZ], pushK(f, 1185, 0.003), {
    fov: 42,
    roll: 0.025,
  });
const B4_spy_zoom = (f: number) =>
  dolly([TX - 0.04, 1.56, TZ + 3.62], [TX, 1.5, TZ], pushK(f, 1260, 0.0036), {
    fov: 37,
    roll: -0.035,
  });

// Beat 5: Paranoia — Giant Tarps, Pizza & Pikachu Boards at PARANOIA_ORIGIN [0.5, 0, 5.5] (1333..1609)
const PX = PARANOIA_ORIGIN[0], PZ = PARANOIA_ORIGIN[2];
const B5_tarp = (f: number) =>
  dolly([PX - 1.2, 1.85, PZ + 6.2], [PX - 1.2, 1.4, PZ], pushK(f, 1333, 0.0026), {
    fov: 46,
    roll: 0.04,
  });
const B5_pizza = (f: number) =>
  dolly([PX - 0.05, 1.88, PZ + 4.9], [PX - 0.05, 1.65, PZ + 0.25], pushK(f, 1395, 0.0028), {
    fov: 40,
    roll: -0.03,
  });
const B5_boards = (f: number) =>
  dolly([PX + 1.15, 1.9, PZ + 6.7], [PX + 1.15, 1.55, PZ], pushK(f, 1455, 0.0026), {
    fov: 48,
    roll: -0.035,
  });
const B5_decoy = (f: number) =>
  dolly([PX + 1.95, 1.88, PZ + 5.2], [PX + 1.75, 1.62, PZ + 0.25], pushK(f, 1530, 0.0028), {
    fov: 42,
    roll: 0.035,
  });

// Beat 6: Deadpan Double Line — Legal vs. 30 Stadiums at Midfield [0, 0, 0.5] (1609..1848)
const B6_legal = (f: number) =>
  dolly([0.0, 1.75, 7.2], [0.0, 1.45, 0.5], pushK(f, 1609, 0.0024), {
    fov: 46,
    roll: 0,
  });
const B6_illegal = (f: number) =>
  dolly([0.12, 1.72, 6.65], [0.0, 1.52, 0.5], pushK(f, 1713, 0.0028, 0.005, 22), {
    fov: 46,
    roll: 0.03,
  });

// Beat 7: Analogy — Rock-Paper-Scissors Roaring Gym Diorama at GYM_ORIGIN [0, 0, 13.5] (1848..2017)
const GX = GYM_ORIGIN[0], GZ = GYM_ORIGIN[2];
const B7_gym = (f: number) =>
  dolly([GX, 2.55, GZ + 6.8], [GX, 1.45, GZ], pushK(f, 1848, 0.0026), {
    fov: 46,
    roll: -0.02,
  });
const B7_gym_rps = (f: number) =>
  dolly([GX + 0.2, 2.02, GZ + 6.25], [GX, 1.42, GZ], pushK(f, 1935, 0.003), {
    fov: 46,
    roll: 0.028,
  });

// Beat 8: 2024 NCAA Fix — Helmet Radio at HELMET_ORIGIN [-9.5, 0, 5.5] (2018..2115)
const HX = HELMET_ORIGIN[0], HZ = HELMET_ORIGIN[2];
const B8_helmet = (f: number) =>
  dolly([HX + 0.75, 1.8, HZ + 6.5], [HX + 0.75, 1.45, HZ], pushK(f, 2018, 0.0028), {
    fov: 46,
    roll: 0.02,
  });
const B8_earpiece = (f: number) =>
  dolly([HX + 0.72, 1.74, HZ + 5.75], [HX + 0.72, 1.44, HZ], pushK(f, 2068, 0.0032), {
    fov: 45,
    roll: -0.02,
  });

// Beat 9: Callback Coda — Big House Pizza Signs & Sunglasses (2116..2345)
const B9_pizza = (f: number) =>
  dolly([PX + 1.0, 2.0, PZ + 6.8], [PX + 0.85, 1.42, PZ + 0.6], pushK(f, 2116, 0.0022), {
    fov: 46,
    roll: -0.02,
  });
const B9_coda = (f: number) =>
  dolly([PX + 2.15, 1.62, PZ + 5.65], [PX + 2.25, 1.48, PZ + 2.65], pushK(f, 2225, 0.0022), {
    fov: 38,
    roll: 0.02,
  });

const CAMS: Record<number, Key[]> = {
  1: [
    { f: 0, s: B1_open },
    { f: 95, dur: 22, s: B1_spy },
    { f: 175, dur: 20, s: B1_signal },
    { f: 245, dur: 26, s: B2_bowl },
    { f: 355, dur: 24, s: B2_swoop },
    { f: 474, dur: 26, s: B2_clash },
    { f: 555, dur: 22, s: B2_clash_cu },
    { f: 639, dur: 26, s: B3_war },
    { f: 715, dur: 20, s: B3_war_cu },
    { f: 793, dur: 22, s: B3_scouts },
    { f: 895, dur: 20, s: B3_tickets },
    { f: 996, dur: 20, s: B3_manifesto },
    { f: 1096, dur: 24, s: B4_wide },
    { f: 1185, dur: 20, s: B4_cu },
    { f: 1260, dur: 20, s: B4_spy_zoom },
    { f: 1333, dur: 24, s: B5_tarp },
    { f: 1395, dur: 20, s: B5_pizza },
    { f: 1455, dur: 22, s: B5_boards },
    { f: 1530, dur: 20, s: B5_decoy },
    { f: 1609, dur: 24, s: B6_legal },
    { f: 1713, dur: 20, s: B6_illegal },
    { f: 1848, dur: 24, s: B7_gym },
    { f: 1935, dur: 22, s: B7_gym_rps },
    { f: 2018, dur: 24, s: B8_helmet },
    { f: 2068, dur: 20, s: B8_earpiece },
    { f: 2116, dur: 24, s: B9_pizza },
    { f: 2225, dur: 26, s: B9_coda },
  ],
};

// Impact flip-shakes decaying over 7 frames on punch words
const KICKS: [number, number][] = [
  [240, 0.045],
  [515, 0.04],
  [1018, 0.035],
  [1120, 0.045],
  [1475, 0.038],
  [1755, 0.05],
];

const kickAt = (f: number): [number, number, number] => {
  let y = 0,
    x = 0,
    r = 0;
  for (const [f0, amp] of KICKS) {
    const dt = f - f0;
    if (dt >= 0 && dt < 8) {
      const k = amp * (1 - dt / 8) ** 2 * (dt % 2 ? -1 : 1);
      y += k * 0.9;
      x += k * 0.45;
      r += k * 0.35;
    }
  }
  return [x, y, r];
};

export const camAt = (id: number, f: number): Cam => {
  const c = run(CAMS[id] ?? CAMS[1], f);
  const [kx, ky, kr] = kickAt(f);
  return {
    pos: [c.pos[0] + kx, c.pos[1] + ky, c.pos[2]],
    look: [c.look[0] + kx * 0.5, c.look[1] + ky * 0.5, c.look[2]],
    fov: c.fov,
    roll: c.roll + kr,
  };
};

// ---------------- DOF table (cInf <= 10 whenever text/signs must stay crisp) ----------------
export type Dof = { cInf: number; focus?: (f: number) => V3 };
export const dofAt = (f: number): Dof => {
  if (f < 245) return { cInf: 13, focus: () => [-0.2, 1.35, -4.5] };
  if (f < 474) return { cInf: 0 };
  if (f < 639) return { cInf: 12, focus: () => [0, 1.35, 0] };
  if (f < 996) return { cInf: 12, focus: () => [WX, 1.35, WZ] };
  if (f < 1096) return { cInf: 8, focus: () => [WX + 0.72, 1.25, WZ + 0.1] };
  if (f < 1333) return { cInf: 14, focus: () => [TX, 1.38, TZ] };
  if (f < 1609) return { cInf: 9, focus: () => [PX + 0.5, 1.45, PZ] };
  if (f < 1848) return { cInf: 12, focus: () => [0, 1.4, 0.5] };
  if (f < 2017) return { cInf: 12, focus: () => [GX, 1.45, GZ] };
  if (f < 2116) return { cInf: 13, focus: () => [HX + 0.75, 1.32, HZ] };
  return { cInf: 0 };
};
