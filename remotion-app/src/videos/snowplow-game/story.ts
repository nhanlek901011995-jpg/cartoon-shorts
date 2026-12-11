// Unified 1-Shot One-Take timeline & camera grammar for "The Snowplow Game" (1621 frames = 54.03 s @ 30 fps).
// Contiguous Schaefer Stadium winter blizzard world linking all 6 zones:
//   1. Main Field, Uprights & Kicking Spot FIELD_ORIGIN = [0, 0, -2.5]
//   2. Patriots Sideline & Tunnel Staging SIDELINE_ORIGIN = [6.2, 0, 0.8]
//   3. Shula Protest & NFL Rulebook PROTEST_ORIGIN = [0.0, 0, 4.8]
//   4. Cutaway Snowy Golf Diorama GOLF_ORIGIN = [-9.2, 0, 6.2]
//   5. 1983 Snowplow Rule Gate RULE_ORIGIN = [9.2, 0, 5.8]
//   6. Postgame Press Scrum PRESS_ORIGIN = [0.0, 0, 9.8]
export const FPS = 30;
export const TOTAL = 1621;

export type V3 = [number, number, number];
export const FIELD_ORIGIN: V3 = [0, 0, -2.5];
export const SIDELINE_ORIGIN: V3 = [6.2, 0, 0.8];
export const PROTEST_ORIGIN: V3 = [0.0, 0, 4.8];
export const GOLF_ORIGIN: V3 = [-9.2, 0, 6.2];
export const RULE_ORIGIN: V3 = [9.2, 0, 5.8];
export const PRESS_ORIGIN: V3 = [0.0, 0, 9.8];
export const KICK_SPOT: V3 = [0.0, 0, -2.6];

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
export const FLASH_AT = 203;

export const shotAt = (_f: number) => SHOTS[0];
export const layersAt = (_f: number): { id: number; alpha: number }[] => [{ id: 1, alpha: 1 }];

/** Continuous time-of-day: crisp December snowstorm daylight (0.08) -> twilight stadium floodlights (0.72) */
export const todAt = (f: number): number => {
  if (f < 750) return 0.08;
  if (f < 840) return 0.08 + 0.64 * glide((f - 750) / 90);
  if (f < 1190) return 0.72;
  if (f < 1230) return 0.72 - 0.56 * glide((f - 1190) / 40);
  if (f < 1440) return 0.16;
  if (f < 1480) return 0.16 + 0.56 * glide((f - 1440) / 40);
  return 0.72;
};

export const lightKeyAt = (f: number): Light => (todAt(f) >= 0.45 ? "golden" : "day");

// ---------------- Tractor Sweep Curve & State ----------------
// Quadratic Bezier sweeping from sideline [5.2, -1.0] across KICK_SPOT [0, -2.6] to [-4.4, -1.2]
const SWEEP_P0: [number, number] = [5.2, -1.0];
const SWEEP_P1: [number, number] = [-0.4, -4.0];
const SWEEP_P2: [number, number] = [-4.4, -1.2];

export const sweepArcPos = (uIn: number): { x: number; z: number; rotY: number } => {
  const u = clamp01(uIn);
  const om = 1 - u;
  const x = om * om * SWEEP_P0[0] + 2 * om * u * SWEEP_P1[0] + u * u * SWEEP_P2[0];
  const z = om * om * SWEEP_P0[1] + 2 * om * u * SWEEP_P1[1] + u * u * SWEEP_P2[1];
  const dx = 2 * om * (SWEEP_P1[0] - SWEEP_P0[0]) + 2 * u * (SWEEP_P2[0] - SWEEP_P1[0]);
  const dz = 2 * om * (SWEEP_P1[1] - SWEEP_P0[1]) + 2 * u * (SWEEP_P2[1] - SWEEP_P1[1]);
  // Tractor local forward is +Z -> yaw = atan2(dx, dz)
  return { x, z, rotY: Math.atan2(dx, dz) };
};

export type TractorState = {
  x: number;
  z: number;
  rotY: number;
  brushSpin: number;
  sweepProgress: number;
  driving: boolean;
};

export const tractorPosAt = (f: number): TractorState => {
  const t = f / FPS;
  // Beat 1 Hook (0..215): showcase tractor near center-field rolling slowly left
  if (f < 205) {
    const u = clamp01(f / 205);
    return {
      x: 0.35 - u * 0.75,
      z: -2.6,
      rotY: -1.35,
      brushSpin: t * 18,
      sweepProgress: 0,
      driving: true,
    };
  }
  // Beat 2-3 (215..750): parked at sideline staging waiting for Ron Meyer's wave
  if (f < 750) {
    return {
      x: 5.2,
      z: -1.0,
      rotY: -2.02,
      brushSpin: f > 650 ? t * 10 : 0,
      sweepProgress: 0,
      driving: f > 650,
    };
  }
  // Beat 4 Snap (750..890): swerve across KICK_SPOT carving the green turf arc!
  if (f < 890) {
    const u = smooth((f - 750) / 135);
    const p = sweepArcPos(u);
    return {
      x: p.x,
      z: p.z,
      rotY: p.rotY,
      brushSpin: t * 26,
      sweepProgress: u,
      driving: true,
    };
  }
  // Beat 5-7 (890..1430): cleared off to left sideline while kick & rulebook play out
  if (f < 1430) {
    const p = sweepArcPos(1);
    return {
      x: p.x,
      z: p.z,
      rotY: p.rotY,
      brushSpin: 0,
      sweepProgress: 1,
      driving: false,
    };
  }
  // Beat 8 Press Scrum (1430..TOTAL): parked in press zone for postgame interview
  return {
    x: 0.35,
    z: 9.5,
    rotY: -0.42,
    brushSpin: 0,
    sweepProgress: 1,
    driving: false,
  };
};

// ---------------- Camera Grammar (16 smooth glides, 0 hard cuts, >=3 creative angles) ----------------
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

// Beat 1: Hook (0..205) — Frame 0 immediately legible: John Deere tractor + Henderson + snowy stadium
const B1_open = (f: number) => {
  const tr = tractorPosAt(f);
  return dolly([tr.x - 1.65, 1.55, tr.z + 3.6], [tr.x + 0.10, 1.02, tr.z - 0.25], pushK(f, 0, 0.0025), {
    fov: 45,
    roll: -0.025,
  });
};
const B1_henderson = (f: number) => {
  const tr = tractorPosAt(f);
  const hx = tr.x - Math.sin(tr.rotY) * 0.54;
  const hz = tr.z - Math.cos(tr.rotY) * 0.54;
  return dolly([hx - 0.35, 1.60, hz + 2.65], [hx, 1.28, hz], pushK(f, 85, 0.0036), {
    fov: 42,
    roll: 0.03,
  });
};
const B1_tractor = (f: number) => {
  const tr = tractorPosAt(f);
  return dolly([tr.x - 1.45, 1.48, tr.z + 3.75], [tr.x + 0.16, 1.02, tr.z - 0.05], pushK(f, 150, 0.004, 0.006, 18), {
    fov: 44,
    roll: -0.035,
  });
};

// Beat 2: Setting — Schaefer Stadium Blizzard & 0–0 Freeze (205..442)
const B2_bowl = (f: number) =>
  dolly([0.0, 9.2, 15.8], [0.0, 3.6, -10.5], pushK(f, 205, 0.002), {
    fov: 48,
    roll: 0,
  });
const B2_frozen = (f: number) =>
  dolly([0.0, 1.48, 0.95], [0.0, 1.18, -3.6], pushK(f, 315, 0.0026), {
    fov: 46,
    roll: 0.02,
  });

// Beat 3: Creative Angle #1 Turf-Level Tee (y=0.28m) + Coach Ron Meyer + Inmate Henderson (442..750)
const B3_tee = (f: number) =>
  // Low turf-level hero shot locked directly onto the snow-buried football on the tee (KICK_SPOT = [0, 0.16, -2.6]) with goalposts behind
  dolly([0.36, 0.44, -0.75], [0.0, 0.30, -2.75], pushK(f, 442, 0.0014), {
    fov: 42,
    roll: -0.02,
  });
const B3_meyer = (f: number) =>
  dolly([SIDELINE_ORIGIN[0] - 0.3, 1.65, SIDELINE_ORIGIN[2] + 3.4], [SIDELINE_ORIGIN[0], 1.32, SIDELINE_ORIGIN[2]], pushK(f, 575, 0.0034), {
    fov: 38,
    roll: 0.035,
  });
const B3_inmate = (f: number) => {
  // Front-3/4 hero close-up aligned with parked tractor's forward axis so Henderson's face & body never foreshorten edge-on
  const tr = tractorPosAt(f);
  const fwdX = Math.sin(tr.rotY), fwdZ = Math.cos(tr.rotY);
  const rightX = Math.cos(tr.rotY), rightZ = -Math.sin(tr.rotY);
  const hx = tr.x - fwdX * 0.76;
  const hz = tr.z - fwdZ * 0.76;
  return dolly(
    [hx + fwdX * 2.55 - rightX * 0.95, 1.48, hz + fwdZ * 2.55 - rightZ * 0.95],
    [hx + fwdX * 0.10, 1.12, hz + fwdZ * 0.10],
    pushK(f, 655, 0.0026),
    {
      fov: 44,
      roll: -0.025,
    }
  );
};

// Beat 4: Creative Angle #2 Low-3/4 Sweeper Action Cam + Angle #3 Bird's-Eye Cleared Arc + Side-3/4 Hero Kick (750..980)
const B4_pov = (f: number) => {
  const tr = tractorPosAt(f);
  const fwdX = Math.sin(tr.rotY);
  const fwdZ = Math.cos(tr.rotY);
  const rightX = Math.cos(tr.rotY);
  const rightZ = -Math.sin(tr.rotY);
  return {
    // Front-left low 3/4 tracking shot: shows spinning yellow brush + emerging green turf + John Deere tractor & Henderson
    pos: [tr.x + fwdX * 2.55 - rightX * 1.45, 1.15, tr.z + fwdZ * 2.55 - rightZ * 1.45] as V3,
    look: [tr.x + fwdX * 0.22, 0.78, tr.z + fwdZ * 0.22] as V3,
    fov: 46,
    roll: -0.025,
  };
};
const B4_bird = (f: number) =>
  dolly([0.2, 4.8, 3.2], [0.0, 0.2, -2.5], pushK(f, 845, 0.0024), {
    fov: 46,
    roll: 0,
  });
const B4_kick = (f: number) => {
  // Side-3/4 low hero angle from right side: frames full-body John Smith (left) + football on tee (center-right) -> tracks ball through uprights!
  const liftU = smooth((f - 934) / 22);
  return dolly(
    [3.35, 1.16, -0.55],
    [-0.12 + liftU * 0.04, 0.96 + liftU * 0.42, -2.55 - liftU * 0.40],
    pushK(f, 882, 0.0022, 0.004, 16),
    {
      fov: 46,
      roll: -0.02,
    }
  );
};
const B4_goal = (f: number) =>
  // Dedicated goal-post shot (f942..980): frames both yellow uprights, full 3-0 scoreboard, and the leather football sailing straight through!
  dolly([0.45, 2.65, -2.6], [0.0, 4.95, -13.2], pushK(f, 942, 0.0018), {
    fov: 50,
    roll: -0.01,
  });

// Beat 5: Don Shula Protest & NFL Rulebook Zero Lines (980..1200)
const B5_shula = (f: number) =>
  dolly([PROTEST_ORIGIN[0] - 0.55, 1.62, PROTEST_ORIGIN[2] + 3.65], [PROTEST_ORIGIN[0] - 0.45, 1.3, PROTEST_ORIGIN[2]], pushK(f, 980, 0.0032), {
    fov: 42,
    roll: 0.04,
  });
const B5_rulebook = (f: number) =>
  dolly([PROTEST_ORIGIN[0] + 0.56, 1.58, PROTEST_ORIGIN[2] + 3.45], [PROTEST_ORIGIN[0] + 0.56, 1.24, PROTEST_ORIGIN[2]], pushK(f, 1082, 0.0034, 0.005, 18), {
    fov: 38,
    roll: -0.025,
  });

// Beat 6: Golf in a Snowstorm Diorama (1200..1329)
const B6_golf = (f: number) =>
  dolly([GOLF_ORIGIN[0] + 0.35, 2.55, GOLF_ORIGIN[2] + 6.0], [GOLF_ORIGIN[0] + 0.15, 0.95, GOLF_ORIGIN[2]], pushK(f, 1200, 0.0032), {
    fov: 45,
    roll: 0.025,
  });

// Beat 7: 1983 Snowplow Rule Gate & Plaque Slam (1329..1462)
const B7_rule = (f: number) =>
  dolly([RULE_ORIGIN[0] - 0.15, 1.95, RULE_ORIGIN[2] + 7.6], [RULE_ORIGIN[0] - 0.15, 1.32, RULE_ORIGIN[2]], pushK(f, 1329, 0.0032, 0.005, 18), {
    fov: 46,
    roll: -0.02,
  });

// Beat 8: Press Scrum & Henderson's Jailhouse Quip (1462..TOTAL)
const B8_press = (f: number) =>
  dolly([PRESS_ORIGIN[0] - 0.15, 1.92, PRESS_ORIGIN[2] + 6.7], [PRESS_ORIGIN[0] - 0.12, 1.24, PRESS_ORIGIN[2] - 0.2], pushK(f, 1462, 0.0022), {
    fov: 48,
    roll: 0.015,
  });
const B8_quip = (f: number) =>
  dolly([0.25, 1.68, 12.15], [0.57, 1.46, 9.01], pushK(f, 1545, 0.0036, 0.005, 18), {
    fov: 41,
    roll: -0.025,
  });

// Hard cuts (`cut: true`) on all big zone jumps per SKILL.md; smooth glides only within the same local staging zone
const CAMS: Record<number, Key[]> = {
  1: [
    { f: 0, s: B1_open },
    { f: 85, dur: 18, s: B1_henderson },
    { f: 150, dur: 16, s: B1_tractor },
    { f: 205, cut: true, s: B2_bowl },
    { f: 315, cut: true, s: B2_frozen },
    { f: 442, cut: true, s: B3_tee },
    { f: 575, cut: true, s: B3_meyer },
    { f: 655, cut: true, s: B3_inmate },
    { f: 752, cut: true, s: B4_pov },
    { f: 845, cut: true, s: B4_bird },
    { f: 882, cut: true, s: B4_kick },
    { f: 942, cut: true, s: B4_goal },
    { f: 980, cut: true, s: B5_shula },
    { f: 1082, dur: 18, s: B5_rulebook },
    { f: 1200, cut: true, s: B6_golf },
    { f: 1329, cut: true, s: B7_rule },
    { f: 1462, cut: true, s: B8_press },
    { f: 1545, dur: 18, s: B8_quip },
  ],
};

// Impact flip-shakes decaying over 7 frames on punch words
const KICKS: [number, number][] = [
  [196, 0.045],
  [948, 0.052],
  [1138, 0.038],
  [1378, 0.046],
  [1604, 0.042],
];

const kickAt = (f: number): [number, number, number] => {
  let y = 0, x = 0, r = 0;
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

// ---------------- DOF table (cInf <= 10 whenever text/scoreboards/rulebook must stay crisp) ----------------
export type Dof = { cInf: number; focus?: (f: number) => V3 };
export const dofAt = (f: number): Dof => {
  if (f < 205) return { cInf: 10, focus: () => [tractorPosAt(f).x, 1.25, tractorPosAt(f).z] };
  if (f < 442) return { cInf: 0 };
  if (f < 575) return { cInf: 9, focus: () => [0, 0.25, -2.6] };
  if (f < 750) return { cInf: 12, focus: () => [SIDELINE_ORIGIN[0], 1.3, SIDELINE_ORIGIN[2]] };
  if (f < 980) return { cInf: 0 };
  if (f < 1082) return { cInf: 12, focus: () => [PROTEST_ORIGIN[0] - 0.45, 1.3, PROTEST_ORIGIN[2]] };
  if (f < 1200) return { cInf: 8, focus: () => [PROTEST_ORIGIN[0] + 0.62, 1.25, PROTEST_ORIGIN[2]] };
  if (f < 1329) return { cInf: 10, focus: () => [GOLF_ORIGIN[0], 0.95, GOLF_ORIGIN[2]] };
  if (f < 1462) return { cInf: 8, focus: () => [RULE_ORIGIN[0], 1.3, RULE_ORIGIN[2]] };
  if (f < 1545) return { cInf: 10, focus: () => [PRESS_ORIGIN[0], 1.3, PRESS_ORIGIN[2]] };
  return { cInf: 12, focus: () => [0.35, 1.48, 9.5] };
};
