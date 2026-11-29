// Unified 1-Shot One-Take timeline & camera grammar for "Why the NBA Painted Its Courts Neon for $500,000" (1782 frames = 59.40 s @ 30 fps).
// Contiguous NBA Arena & Las Vegas Showdown world linking 5 open zones:
//   1. Main Basketball Court & North/South Hoops  COURT_ORIGIN  = [0, 0, 0]
//   2. Sideline Bench, Scorer Table & Shoving Zone BENCH_ORIGIN  = [6.8, 0, -1.2]
//   3. VIP Fan Lounge (3-Tier Wall + Glowing TV)  LOUNGE_ORIGIN = [-7.8, 0, 2.2]
//   4. Ice-Rink Monopoly Tabletop Diorama         ICE_ORIGIN    = [7.4, 0, 4.8]
//   5. Las Vegas $500K Championship Bonus Stage   VEGAS_ORIGIN  = [0, 0, 11.4]
export const FPS = 30;
export const TOTAL = 1782;

export type V3 = [number, number, number];
export const COURT_ORIGIN: V3 = [0, 0, 0];
export const BENCH_ORIGIN: V3 = [6.8, 0, -1.2];
export const LOUNGE_ORIGIN: V3 = [-7.8, 0, 2.2];
export const ICE_ORIGIN: V3 = [7.4, 0, 4.8];
export const VEGAS_ORIGIN: V3 = [0, 0, 11.4];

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
export type ShotDef = { id: number; a: number; b: number; light: Light };

export const SHOTS: ShotDef[] = [{ id: 1, a: 0, b: TOTAL, light: "day" }];
export const XFADE: Record<number, number> = {};
export const FLASH_AT = 208;

export const shotAt = (_f: number) => SHOTS[0];
export const layersAt = (_f: number): { id: number; alpha: number }[] => [{ id: 1, alpha: 1 }];

/** Continuous time-of-day:
 *  0..211 Hook: bright arena floodlights (1.38)
 *  212..420 Sleepy November: crisp daytime arena (0.12)
 *  420..560 NBA Cup launch -> vibrant arena night (1.42)
 *  1520..1645 Consequence: toned down calm wood (0.28)
 *  1645..1782 Vegas golden spotlight finale (0.92)
 */
export const todAt = (f: number): number => {
  if (f < 211) return 1.38;
  if (f < 236) return 1.38 - 1.26 * glide((f - 211) / 25);
  if (f < 425) return 0.12;
  if (f < 475) return 0.12 + 1.30 * glide((f - 425) / 50);
  if (f < 1525) return 1.42;
  if (f < 1605) return 1.42 - 1.14 * glide((f - 1525) / 80);
  if (f < 1645) return 0.28;
  if (f < 1685) return 0.28 + 0.64 * glide((f - 1645) / 40);
  return 0.92;
};

export const lightKeyAt = (f: number): Light => {
  const t = todAt(f);
  if (t >= 1.15) return "night";
  if (t >= 0.55) return "golden";
  return "day";
};

/** 0 = classic oak hardwood, 1 = blinding neon red/cyan, 2 = toned-down oak with subtle Cup stripe */
export const courtModeAt = (f: number): 0 | 1 | 2 => {
  if (f < 212) return f >= 92 ? 1 : 0;
  if (f < 576) return 0;
  if (f < 1597) return 1;
  return 2;
};

/** Briefcase drop & bounce animation in Beat 1 (f161..f176) and Beat 4 open state */
export const briefcaseAt = (f: number): { y: number; open: number } => {
  if (f < 130) return { y: 0.025, open: 0 };
  if (f < 161) {
    const u = (f - 130) / 31;
    return { y: 2.8 * (1 - u * u) + 0.025, open: 0 };
  }
  if (f < 176) {
    // 4-frame bounce settle
    const t = (f - 161) / 15;
    const bounce = Math.abs(Math.sin(t * Math.PI * 1.5)) * (1 - t) * 0.28;
    return { y: 0.025 + bounce, open: 0 };
  }
  if (f < 765) return { y: 0.025, open: 0 };
  return { y: 0.025, open: glide((f - 765) / 14) };
};

// ---------------- Camera Grammar (19 smooth glides, 0 hard cuts, >=3 creative angles) ----------------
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

const pushK = (f: number, f0: number, rate: number, punch = 0, n = 26) => {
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
  pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k],
  look,
  ...rest,
});

// Beat 1: Hook (0..211) — Frame 0 immediately legible: center-court NBA Cup + #23 & Rookie + $500,000 briefcase
const B1_open = (f: number) =>
  dolly([0.3, 1.85, 4.65], [0.0, 1.15, -0.3], pushK(f, 0, 0.0028), { fov: 44, roll: -0.02 });
const B1_punch = (f: number) =>
  dolly([-0.35, 1.45, 3.15], [0.0, 0.85, 0.0], pushK(f, 115, 0.004, 0.0065, 22), { fov: 36, roll: 0.028 });

// Beat 2: Setting — Sleepy November Bleachers & Bench -> 2023 NBA Cup Launch (212..535)
const B2_arena_wide = (f: number) =>
  dolly([-4.8, 7.2, 8.8], [0.5, 2.2, -3.5], pushK(f, 212, 0.0022), { fov: 47, roll: 0 });
const B2_bench = (f: number) =>
  dolly([3.2, 1.65, 1.85], [BENCH_ORIGIN[0] - 0.15, 1.18, BENCH_ORIGIN[2] + 0.1], pushK(f, 300, 0.003), {
    fov: 38,
    roll: -0.025,
  });
const B2_launch = (f: number) =>
  dolly([0.0, 2.55, 5.1], [0.0, 2.05, -2.8], pushK(f, 405, 0.0032), { fov: 43, roll: 0.02 });

// Beat 3: Escalation 1 — Blinding Neon Paint, Skater Slip & Camouflaged Orange Ball (535..748)
const B3_neon_snap = (f: number) =>
  dolly([-1.6, 2.1, 4.2], [0.0, 1.0, 0.0], pushK(f, 535, 0.003), { fov: 42, roll: -0.03 });
// Creative Angle #1: Glossy Court-Level Slip Tracking (y = 0.28m)
const B3_slip_low = (f: number) => {
  const u = smooth((f - 605) / 55);
  const px = -1.6 + u * 2.2;
  return dolly([px - 0.55, 0.28, 2.55], [px + 0.25, 0.92, -0.25], pushK(f, 605, 0.003), {
    fov: 39,
    roll: 0.045,
  });
};
// Creative Angle #2: Bird's-Eye Overhead looking straight down at glowing red floor & orange ball
const B3_birdseye = (f: number) =>
  dolly([0.0, 7.6, 1.65], [0.0, 0.02, -0.35], pushK(f, 660, 0.0028), { fov: 40, roll: 0 });

// Beat 4: Escalation 2 — $500,000 Shrug vs. Rookie 2x Salary & Superstar Dive (748..995)
const B4_briefcase = (f: number) =>
  dolly([0.2, 1.52, 3.45], [0.0, 1.08, 0.0], pushK(f, 748, 0.003), { fov: 40, roll: -0.02 });
const B4_rookie_cu = (f: number) =>
  dolly([1.05, 1.48, 2.25], [1.15, 1.25, 0.05], pushK(f, 868, 0.0038), { fov: 33, roll: 0.028 });
const B4_dive = (f: number) => {
  const u = smooth((f - 932) / 50);
  return dolly([-0.8 + u * 1.4, 1.18, 3.35], [-0.4 + u * 1.3, 0.65, 0.2], pushK(f, 932, 0.0034, 0.006, 16), {
    fov: 40,
    roll: -0.04,
  });
};

// Beat 5: Escalation 3 (Snap) — Up 30 with 10s Left Dunk + Furious Sideline Shoving (995..1192)
// Creative Angle #3: Rim-Level Backboard POV looking from behind/beside the north hoop as player dunks
const B5_dunk_pov = (f: number) =>
  dolly([-1.35, 3.25, -4.35], [0.35, 2.25, -5.75], pushK(f, 995, 0.003, 0.0055, 20), { fov: 44, roll: -0.035 });
const B5_shove = (f: number) =>
  dolly([4.15, 1.55, 1.85], [BENCH_ORIGIN[0] - 0.35, 1.18, BENCH_ORIGIN[2] + 0.55], pushK(f, 1135, 0.0035), {
    fov: 38,
    roll: 0.045,
  });

// Beat 6: Deadpan Double Line — VIP Lounge Fans Wake Up -> Need Sunglasses (1192..1365)
const B6_woke_mcu = (f: number) =>
  dolly([LOUNGE_ORIGIN[0] + 0.35, 1.55, LOUNGE_ORIGIN[2] + 3.05], [LOUNGE_ORIGIN[0] - 0.1, 1.22, LOUNGE_ORIGIN[2] - 0.15], pushK(f, 1192, 0.0034), {
    fov: 35,
    roll: -0.02,
  });
const B6_shades_mcu = (f: number) =>
  dolly([LOUNGE_ORIGIN[0] - 0.1, 1.42, LOUNGE_ORIGIN[2] + 2.45], [LOUNGE_ORIGIN[0] - 0.05, 1.24, LOUNGE_ORIGIN[2] - 0.15], pushK(f, 1272, 0.004, 0.006, 18), {
    fov: 32,
    roll: 0.072,
  });

// Beat 7: Analogy — Monopoly on an Ice Rink Diorama (1365..1515)
const B7_monopoly = (f: number) => {
  const a = smooth((f - 1365) / 140) * 0.48;
  return dolly(
    [ICE_ORIGIN[0] - 1.6 + Math.sin(a) * 2.8, 2.65, ICE_ORIGIN[2] + 3.25],
    [ICE_ORIGIN[0], 1.18, ICE_ORIGIN[2] - 0.1],
    pushK(f, 1365, 0.0028),
    { fov: 36, roll: -0.02 }
  );
};

// Beat 8: Consequence (Luka & Jaylen complain -> toned-down wood) & Las Vegas Bonus Check Callback (1515..1782)
const B8_complained = (f: number) =>
  dolly([-0.4, 1.58, 3.65], [0.0, 1.12, 0.2], pushK(f, 1515, 0.0032), { fov: 38, roll: 0.02 });
const B8_check_mcu = (f: number) =>
  dolly([VEGAS_ORIGIN[0] + 0.15, 1.92, VEGAS_ORIGIN[2] + 3.35], [VEGAS_ORIGIN[0], 1.52, VEGAS_ORIGIN[2] - 0.1], pushK(f, 1645, 0.0036), {
    fov: 35,
    roll: -0.02,
  });
const B8_vegas_pullback = (f: number) =>
  dolly([VEGAS_ORIGIN[0] - 0.4, 3.45, VEGAS_ORIGIN[2] + 6.4], [VEGAS_ORIGIN[0], 1.65, VEGAS_ORIGIN[2] - 0.4], pushK(f, 1720, -0.0022), {
    fov: 43,
    roll: 0,
  });

export const KEYS: Record<number, Key[]> = {
  1: [
    { f: 0, s: B1_open },
    { f: 115, dur: 20, s: B1_punch },
    { f: 212, dur: 22, s: B2_arena_wide },
    { f: 300, dur: 22, s: B2_bench },
    { f: 405, dur: 22, s: B2_launch },
    { f: 535, dur: 20, s: B3_neon_snap },
    { f: 605, dur: 18, s: B3_slip_low },
    { f: 660, dur: 20, s: B3_birdseye },
    { f: 748, dur: 22, s: B4_briefcase },
    { f: 868, dur: 18, s: B4_rookie_cu },
    { f: 932, dur: 18, s: B4_dive },
    { f: 995, dur: 22, s: B5_dunk_pov },
    { f: 1135, dur: 20, s: B5_shove },
    { f: 1192, dur: 24, s: B6_woke_mcu },
    { f: 1272, dur: 18, s: B6_shades_mcu },
    { f: 1365, dur: 24, s: B7_monopoly },
    { f: 1515, dur: 24, s: B8_complained },
    { f: 1645, dur: 22, s: B8_check_mcu },
    { f: 1720, dur: 22, s: B8_vegas_pullback },
  ],
};

// Decaying 7-frame flip-shake impacts synced to audio/visual snaps
export const KICKS = [164, 194, 579, 953, 1120, 1305, 1758];

export const camAt = (_id: number, f: number): Cam => {
  const c = run(KEYS[1], f);
  let dy = 0;
  let dr = 0;
  for (const k0 of KICKS) {
    const k = f - k0;
    if (k >= 0 && k < 7) {
      const a = 1 - k / 7;
      const s = k & 1 ? -1 : 1;
      dy += s * a * 0.055;
      dr += s * a * 0.022;
    }
  }
  return { ...c, pos: [c.pos[0], c.pos[1] + dy, c.pos[2]], roll: c.roll + dr };
};

export type Dof = { cInf: number; focus?: (f: number) => V3 };
export const dofAt = (f: number): Dof => {
  if (f < 212) return { cInf: 10, focus: () => [0, 1.1, 0] };
  if (f < 300) return { cInf: 0 };
  if (f < 405) return { cInf: 10, focus: () => [BENCH_ORIGIN[0], 1.2, BENCH_ORIGIN[2]] };
  if (f < 535) return { cInf: 8, focus: () => [0, 1.9, -2.5] };
  if (f < 660) return { cInf: 11, focus: () => [0, 0.9, 0] };
  if (f < 748) return { cInf: 0 }; // Bird's-eye overhead stays sharp
  if (f < 868) return { cInf: 10, focus: () => [0, 1.1, 0] };
  if (f < 932) return { cInf: 13, focus: () => [1.15, 1.25, 0.05] };
  if (f < 995) return { cInf: 10, focus: () => [0.3, 0.65, 0.2] };
  if (f < 1135) return { cInf: 0 }; // Rim POV & Scoreboard legible
  if (f < 1192) return { cInf: 11, focus: () => [BENCH_ORIGIN[0], 1.2, BENCH_ORIGIN[2] + 0.4] };
  if (f < 1365) return { cInf: 13, focus: () => [LOUNGE_ORIGIN[0], 1.25, LOUNGE_ORIGIN[2] - 0.15] };
  if (f < 1515) return { cInf: 10, focus: () => [ICE_ORIGIN[0], 1.15, ICE_ORIGIN[2]] };
  if (f < 1645) return { cInf: 11, focus: () => [0, 1.15, 0.2] };
  if (f < 1720) return { cInf: 9, focus: () => [VEGAS_ORIGIN[0], 1.5, VEGAS_ORIGIN[2]] };
  return { cInf: 0 };
};

export type FgProp = {
  from: number;
  to: number;
  kind: "cone" | "stanchion" | "plant";
  pos: V3;
  scale: number;
};

export const FOREGROUND: FgProp[] = [
  { from: 0, to: 211, kind: "cone", pos: [-1.85, 0.02, 2.35], scale: 0.72 },
  { from: 295, to: 410, kind: "stanchion", pos: [3.65, 0.02, 0.65], scale: 0.85 },
  { from: 1190, to: 1365, kind: "plant", pos: [LOUNGE_ORIGIN[0] + 1.85, 0.02, LOUNGE_ORIGIN[2] + 1.1], scale: 0.9 },
  { from: 1640, to: 1782, kind: "stanchion", pos: [VEGAS_ORIGIN[0] - 2.1, 0.02, VEGAS_ORIGIN[2] + 1.8], scale: 0.9 },
];
