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
  if (f < 388) return 0.12;
  if (f < 438) return 0.12 + 1.30 * glide((f - 388) / 50);
  if (f < 1590) return 1.42;
  if (f < 1618) return 1.42 - 1.14 * glide((f - 1590) / 28);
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
  if (f < 212) return f >= 120 ? 1 : 0;
  if (f < 576) return 0;
  if (f < 1594) return 1;
  return 2;
};

/** Briefcase drop & bounce animation in Beat 1 (f161..f176) and Beat 4 open state */

/** Synchronized 2-hand dunk kinematics targeting north rim center [0, 2.45, -5.67] */
export const dunkStateAt = (f: number) => {
  // Phase 0 (995..1085): Jaylen dribbles/gathers near free-throw line before takeoff
  // Phase 1 (1085..1110): leap & gather with ball held high between both hands ABOVE rim
  // Phase 2 (1110..1120): drive both hands + ball straight down into rim center at f1119 ("dunking")
  // Phase 3 (1122..1138): release at rim plane, ball drops cleanly out bottom of net, rim vibrates
  const leapU = clamp01((f - 1085) / 25);
  const landU = clamp01((f - 1124) / 20);
  const jaylenY =
    f < 1085
      ? 0.025
      : f <= 1124
      ? 0.025 + Math.sin(leapU * Math.PI * 0.5) * 0.62
      : 0.025 + Math.cos(landU * Math.PI * 0.5) * 0.62;
  const punch =
    f < 1108
      ? 0.05 * clamp01((f - 1085) / 23)
      : f < 1119
      ? 0.05 + ((f - 1108) / 11) * 0.55
      : f < 1130
      ? 0.60 + ((f - 1119) / 11) * 0.40
      : 1.0;
  // Exact world height of midpoint between Jaylen's two hands (crown = 1.855m above jaylenY, HH = 0.53m)
  const handWorldY = jaylenY + 1.855 + (0.36 - punch * 0.34) * 0.53;
  let ballX = 0.24;
  let ballY = 0.98 + Math.abs(Math.sin((f / FPS) * 6)) * 0.14;
  let ballZ = -5.40;
  if (f >= 1085) {
    ballX = 0.06 * (1 - clamp01((f - 1108) / 11));
    ballY = handWorldY;
    ballZ = -5.58;
  }
  if (f >= 1122) {
    const dropT = clamp01((f - 1122) / 16);
    ballX = 0.0;
    ballY = Math.max(0.175, 2.42 - dropT * 1.95 - dropT * dropT * 0.35);
    ballZ = -5.67;
  }
  const rimShake = f >= 1119 && f < 1139 ? Math.sin((f - 1119) * 1.4) * (1 - (f - 1119) / 20) * 0.06 : 0;
  return { jaylenY, punch, ballX, ballY, ballZ, rimShake };
};

export const briefcaseAt = (f: number): { y: number; open: number } => {
  if (f < 150) return { y: 3.4, open: 0 };
  if (f < 164) {
    const u = (f - 150) / 14;
    return { y: 3.4 * (1 - u * u) + 0.025, open: 0 };
  }
  if (f < 178) {
    // Bounce settle on impact
    const t = (f - 164) / 14;
    const bounce = Math.abs(Math.sin(t * Math.PI * 1.5)) * (1 - t) * 0.26;
    return { y: 0.025 + bounce, open: 0 };
  }
  if (f < 220) {
    return { y: 0.025, open: 0.72 * glide((f - 178) / 14) };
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

// Beat 1: Hook (0..211) — Camera clear of south hoop (z <= 5.20); 4 beats synced to voice ("millionaires" -> "Tuesday night" -> "neon" -> "$500K drop")
const B1_open = (f: number) =>
  dolly([0.0, 1.92, 5.20], [0.0, 1.38, -0.25], pushK(f, 0, 0.0028), { fov: 48, roll: -0.015 });
const B1_bored_cu = (f: number) =>
  dolly([-0.82, 1.48, 2.95], [-0.68, 1.28, 0.25], pushK(f, 58, 0.0028), { fov: 42, roll: 0.022 });
const B1_mid = (f: number) =>
  dolly([0.14, 1.78, 4.98], [0.0, 1.28, -0.15], pushK(f, 118, 0.0024), { fov: 48, roll: 0.014 });
const B1_punch = (f: number) =>
  dolly([-0.08, 1.56, 4.78], [0.0, 1.08, 0.08], pushK(f, 160, 0.0024, 0.0042, 16), { fov: 48, roll: -0.016 });

// Beat 2: Setting — Sleepy November Bleachers & Bench -> 2023 NBA Cup Launch (212..535)
const B2_arena_wide = (f: number) =>
  dolly([-4.4, 7.2, 9.4], [-0.25, 2.3, -3.5], pushK(f, 212, 0.0022), { fov: 47, roll: 0 });
const B2_bench = (f: number) =>
  dolly([1.75, 1.80, 2.55], [BENCH_ORIGIN[0] + 0.15, 1.38, BENCH_ORIGIN[2] - 0.15], pushK(f, 284, 0.0024), {
    fov: 46,
    roll: -0.018,
  });
const B2_bench_cal = (f: number) =>
  dolly([BENCH_ORIGIN[0] - 2.95, 1.62, BENCH_ORIGIN[2] + 0.65], [BENCH_ORIGIN[0] + 0.32, 1.44, BENCH_ORIGIN[2] - 0.68], pushK(f, 336, 0.0026), {
    fov: 45,
    roll: 0.02,
  });
const B2_launch = (f: number) =>
  dolly([0.0, 2.02, 5.15], [0.0, 1.48, -1.2], pushK(f, 388, 0.0024), { fov: 48, roll: 0.014 });
const B2_launch_push = (f: number) =>
  dolly([-1.65, 1.05, 3.25], [0.0, 1.82, -1.55], pushK(f, 460, 0.0028), { fov: 50, roll: 0.022 });

// Beat 3: Escalation 1 — Blinding Neon Paint, Skater Slip & Camouflaged Orange Ball (535..756)
const B3_neon_snap = (f: number) =>
  dolly([-1.05, 2.00, 4.95], [0.0, 1.15, -0.35], pushK(f, 535, 0.0026), { fov: 48, roll: -0.022 });
// Creative Angle #1: Glossy Court-Level Slip Tracking (y = 0.38m) with >=10% 9:16 margin
const B3_slip_low = (f: number) => {
  const u = clamp01((f - 605) / 52);
  const sx = -0.85 + u * 1.75;
  return dolly([sx * 0.55 - 0.1, 0.38, 4.75], [sx * 0.45, 0.92, -0.25], pushK(f, 605, 0.0022), {
    fov: 48,
    roll: 0.028,
  });
};
// Creative Angle #2: High 3/4 Establishing Shot over glowing RED wing so orange ball camouflages against red paint
const B3_birdseye = (f: number) =>
  dolly([-3.25, 4.25, 5.95], [-3.25, 0.55, -0.25], pushK(f, 660, 0.0022), { fov: 46, roll: 0 });
const B3_ball_zoom = (f: number) =>
  dolly([-4.15, 2.45, 3.65], [-3.25, 0.55, -0.25], pushK(f, 708, 0.0028), { fov: 46, roll: -0.02 });

// Beat 4: Escalation 2 — $500,000 Shrug vs. Rookie 2x Salary & Superstar Dive (756..995)
const B4_briefcase = (f: number) =>
  dolly([0.0, 1.65, 5.55], [0.0, 1.08, 0.08], pushK(f, 756, 0.0022), { fov: 46, roll: -0.016 });
const B4_briefcase_mid = (f: number) =>
  dolly([0.22, 1.52, 5.05], [0.05, 1.04, 0.08], pushK(f, 815, 0.0026), { fov: 45, roll: 0.012 });
const B4_rookie_cu = (f: number) =>
  dolly([0.74, 1.48, 2.75], [0.78, 1.25, 0.05], pushK(f, 868, 0.003), { fov: 39, roll: 0.02 });
const B4_dive = (f: number) => {
  const u = clamp01((f - 932) / 42);
  const dx = -0.75 + u * 0.95;
  return dolly([dx + 0.15, 1.50, 6.45], [dx + 0.08, 0.88, 0.15], pushK(f, 932, 0.0022, 0.004, 14), {
    fov: 50,
    roll: -0.025,
  });
};

// Beat 5: Escalation 3 (Snap) — Up 30 with 10s Left Dunk + Furious Sideline Shoving (995..1192)
// Creative Angle #3: Rim-Level Dunk Angle showing BOTH 2-hand dunk AND full "128-98 · 00:10 · UP +30" Jumbotron!
const B5_dunk_setup = (f: number) =>
  dolly([-0.30, 2.25, 0.45], [0.0, 2.85, -5.85], pushK(f, 995, 0.002), { fov: 50, roll: -0.015 });
const B5_dunk_pov = (f: number) =>
  dolly([-0.20, 2.45, 0.25], [0.0, 3.05, -5.95], pushK(f, 1085, 0.0022, 0.0038, 14), { fov: 52, roll: -0.02 });
const B5_shove = (f: number) =>
  dolly([2.45, 1.58, BENCH_ORIGIN[2] + 0.25], [BENCH_ORIGIN[0] - 0.45, 1.18, BENCH_ORIGIN[2] + 0.18], pushK(f, 1135, 0.0028), {
    fov: 45,
    roll: 0.035,
  });

// Beat 6: Deadpan Double Line — VIP Lounge Fans Wake Up (TV POV) -> Need Sunglasses (1192..1365)
const B6_woke_mcu = (f: number) =>
  dolly([LOUNGE_ORIGIN[0] + 0.05, 1.48, LOUNGE_ORIGIN[2] + 4.95], [LOUNGE_ORIGIN[0], 1.16, LOUNGE_ORIGIN[2] + 0.05], pushK(f, 1192, 0.0022), {
    fov: 45,
    roll: -0.015,
  });
const B6_shades_mcu = (f: number) =>
  dolly([LOUNGE_ORIGIN[0] - 0.04, 1.46, LOUNGE_ORIGIN[2] + 4.35], [LOUNGE_ORIGIN[0], 1.24, LOUNGE_ORIGIN[2] + 0.05], pushK(f, 1272, 0.0028, 0.0045, 16), {
    fov: 44,
    roll: 0.04,
  });

// Beat 7: Analogy — Monopoly on an Ice Rink Diorama (1365..1515, split at f1440 for <=3.5s pacing)
const B7_monopoly = (f: number) => {
  const a = smooth((f - 1365) / 75) * 0.22;
  return dolly(
    [ICE_ORIGIN[0] - 0.95 + Math.sin(a) * 1.4, 3.30, ICE_ORIGIN[2] + 5.35],
    [ICE_ORIGIN[0] + 0.02, 1.12, ICE_ORIGIN[2] - 0.05],
    pushK(f, 1365, 0.0022),
    { fov: 46, roll: -0.018 }
  );
};
const B7_monopoly_2 = (f: number) => {
  const a = 0.22 + smooth((f - 1440) / 75) * 0.20;
  return dolly(
    [ICE_ORIGIN[0] - 0.55 + Math.sin(a) * 1.3, 3.05, ICE_ORIGIN[2] + 5.15],
    [ICE_ORIGIN[0] + 0.02, 1.10, ICE_ORIGIN[2] - 0.02],
    pushK(f, 1440, 0.0026),
    { fov: 46, roll: 0.015 }
  );
};

// Beat 8: Consequence (Luka & Jaylen complain -> toned-down wood at f1594) & Las Vegas Bonus Check Callback (1515..1782)
const B8_complained = (f: number) =>
  dolly([-0.15, 1.92, 5.45], [0.0, 1.02, -0.35], pushK(f, 1515, 0.0022), { fov: 47, roll: 0.018 });
const B8_toned = (f: number) =>
  dolly([0.12, 2.02, 5.15], [0.0, 1.00, -0.35], pushK(f, 1594, 0.0024), { fov: 46, roll: -0.015 });
const B8_check_mcu = (f: number) =>
  dolly([VEGAS_ORIGIN[0], 2.05, VEGAS_ORIGIN[2] + 6.35], [VEGAS_ORIGIN[0], 1.78, VEGAS_ORIGIN[2] - 0.15], pushK(f, 1645, 0.0022), {
    fov: 47,
    roll: -0.012,
  });
const B8_vegas_pullback = (f: number) =>
  dolly([VEGAS_ORIGIN[0] - 0.20, 2.38, VEGAS_ORIGIN[2] + 6.95], [VEGAS_ORIGIN[0], 1.95, VEGAS_ORIGIN[2] - 0.35], pushK(f, 1720, -0.002), {
    fov: 47,
    roll: 0,
  });

export const KEYS: Record<number, Key[]> = {
  1: [
    { f: 0, s: B1_open },
    { f: 58, cut: true, s: B1_bored_cu },
    { f: 118, dur: 12, s: B1_mid },
    { f: 160, dur: 12, s: B1_punch },
    { f: 212, dur: 22, s: B2_arena_wide },
    { f: 284, cut: true, s: B2_bench },
    { f: 336, cut: true, s: B2_bench_cal },
    { f: 388, cut: true, s: B2_launch },
    { f: 460, cut: true, s: B2_launch_push },
    { f: 535, dur: 12, s: B3_neon_snap },
    { f: 605, dur: 12, s: B3_slip_low },
    { f: 660, dur: 14, s: B3_birdseye },
    { f: 708, dur: 12, s: B3_ball_zoom },
    { f: 756, cut: true, s: B4_briefcase },
    { f: 815, dur: 14, s: B4_briefcase_mid },
    { f: 868, dur: 12, s: B4_rookie_cu },
    { f: 932, dur: 12, s: B4_dive },
    { f: 995, cut: true, s: B5_dunk_setup },
    { f: 1085, dur: 14, s: B5_dunk_pov },
    { f: 1135, cut: true, s: B5_shove },
    { f: 1192, cut: true, s: B6_woke_mcu },
    { f: 1272, dur: 12, s: B6_shades_mcu },
    { f: 1365, cut: true, s: B7_monopoly },
    { f: 1440, dur: 14, s: B7_monopoly_2 },
    { f: 1515, cut: true, s: B8_complained },
    { f: 1594, dur: 14, s: B8_toned },
    { f: 1645, cut: true, s: B8_check_mcu },
    { f: 1720, dur: 14, s: B8_vegas_pullback },
  ],
};

// Decaying 7-frame flip-shake impacts synced to audio/visual snaps
export const KICKS = [120, 164, 579, 953, 1119, 1305, 1594, 1758];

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
  if (f < 284) return { cInf: 0 };
  if (f < 388) return { cInf: 10, focus: () => [BENCH_ORIGIN[0], 1.25, BENCH_ORIGIN[2]] };
  if (f < 535) return { cInf: 8, focus: () => [0, 1.6, -1.5] };
  if (f < 660) return { cInf: 11, focus: () => [0, 0.9, 0] };
  if (f < 756) return { cInf: 0 }; // Bird's-eye overhead stays sharp
  if (f < 868) return { cInf: 10, focus: () => [0, 1.1, 0] };
  if (f < 932) return { cInf: 13, focus: () => [1.15, 1.25, 0.05] };
  if (f < 995) return { cInf: 10, focus: () => [0.3, 0.65, 0.2] };
  if (f < 1135) return { cInf: 0 }; // Rim POV & Scoreboard legible
  if (f < 1192) return { cInf: 11, focus: () => [BENCH_ORIGIN[0], 1.2, BENCH_ORIGIN[2] + 0.4] };
  if (f < 1365) return { cInf: 13, focus: () => [LOUNGE_ORIGIN[0], 1.25, LOUNGE_ORIGIN[2] - 0.15] };
  if (f < 1515) return { cInf: 10, focus: () => [ICE_ORIGIN[0], 1.15, ICE_ORIGIN[2]] };
  if (f < 1645) return { cInf: 11, focus: () => [0, 1.15, -0.55] };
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
  { from: 0, to: 211, kind: "cone", pos: [-0.68, 0.02, 2.45], scale: 0.56 },
  { from: 295, to: 410, kind: "stanchion", pos: [3.65, 0.02, 0.65], scale: 0.85 },
  { from: 1190, to: 1365, kind: "plant", pos: [LOUNGE_ORIGIN[0] + 1.85, 0.02, LOUNGE_ORIGIN[2] + 1.1], scale: 0.9 },
  { from: 1640, to: 1782, kind: "stanchion", pos: [VEGAS_ORIGIN[0] - 2.1, 0.02, VEGAS_ORIGIN[2] + 1.8], scale: 0.9 },
];
