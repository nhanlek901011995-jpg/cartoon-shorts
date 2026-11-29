// Timeline for "The Christmas Ban": 2151 frames at 30 fps (71.70 s).
// Mapped 1:1 to christmas-ban-short/voice/lines.json (f0..f1).
export const FPS = 30;
export const TOTAL = 2151;
export const FLASH_AT = -100; // Disabled: continuous one-take camera glide from sign -> wide Boston Square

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

export type Cam = { pos: V3; look: V3; fov: number; roll: number };
export type ShotKey = Partial<Cam> & { pos: V3; look: V3 };
export type KeyNode = { f: number; dur?: number; cut?: boolean; s: (f: number) => ShotKey };

export const mixCam = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k) as V3,
  look: a.look.map((v, i) => v + (b.look[i] - v) * k) as V3,
  fov: a.fov + (b.fov - a.fov) * k,
  roll: a.roll + (b.roll - a.roll) * k,
});
export const fullCam = (c: ShotKey): Cam => ({ fov: 40, roll: 0, ...c });

export const runCams = (keys: KeyNode[], f: number): Cam => {
  let active = fullCam(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    const dur = k.dur ?? 20;
    if (k.cut) {
      if (f >= k.f) active = fullCam(k.s(f));
    } else {
      const a = k.f - dur / 2;
      const b = k.f + dur / 2;
      if (f >= b) active = fullCam(k.s(f));
      else if (f > a) {
        active = mixCam(active, fullCam(k.s(f)), glide((f - a) / dur));
        break;
      } else break;
    }
  }
  return active;
};

export const pushK = (f: number, f0: number, rate: number, punch = 0, n = 35) => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > rate) {
    for (let i = 0; i < Math.min(x, n); i++) {
      s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
    }
  }
  return Math.exp(-s);
};

export const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): ShotKey => ({
  pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k],
  look,
  ...rest,
});

export type LightKind = "day" | "golden" | "night";
export type Light = LightKind;
export type Shot = { id: number; a: number; b: number; light: LightKind };
export type ShotDef = Shot;

export const SHOTS: Shot[] = [
  { id: 1, a: 0, b: TOTAL, light: "day" }, // Single continuous 1-shot world timeline (0..2151)
];

/** Effective light preset for frame `f` across the single-shot timeline. */
export const lightAtFrame = (_id: number, f: number): LightKind => {
  if (f < 724) return "day";
  if (f < 1256) return "golden";
  if (f < 1356) return "day";
  if (f < 1784) return "night";
  return "golden";
};

export const XFADE: Record<number, number> = {};

export const shotAt = (f: number): Shot => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];

export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) {
      return [
        { id: s.id - 1, alpha: 1 },
        { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) },
      ];
    }
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

export type CamBeat = { f: number; pos: V3; look: V3; fov?: number; roll?: number; cut?: boolean };

const catmull = (p0: number, p1: number, p2: number, p3: number, t: number) => {
  const t2 = t * t, t3 = t2 * t;
  return 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
};
const catmull3 = (a: V3, b: V3, c: V3, d: V3, t: number): V3 => [
  catmull(a[0], b[0], c[0], d[0], t),
  catmull(a[1], b[1], c[1], d[1], t),
  catmull(a[2], b[2], c[2], d[2], t),
];

export const oneTakeCam = (
  beats: CamBeat[],
  f: number,
  opts?: { orbitAmp?: number; orbitFreq?: number; craneAmp?: number; craneFreq?: number },
): Cam => {
  if (!beats.length) return { pos: [0, 1.5, 4], look: [0, 1.2, 0], fov: 40, roll: 0 };
  let segA = 0, segB = beats.length - 1;
  for (let i = 1; i < beats.length; i++) {
    if (beats[i].cut) {
      if (f >= beats[i].f) segA = i;
      else { segB = i - 1; break; }
    }
  }
  const seg = beats.slice(segA, segB + 1);
  let i = 0;
  while (i + 1 < seg.length && f >= seg[i + 1].f) i++;
  const i0 = Math.max(0, i - 1), i1 = i, i2 = Math.min(seg.length - 1, i + 1), i3 = Math.min(seg.length - 1, i + 2);
  const b1 = seg[i1], b2 = seg[i2];
  const span = Math.max(1, b2.f - b1.f);
  const u = i1 === i2 ? 0 : smooth((f - b1.f) / span);
  const pos = catmull3(seg[i0].pos, b1.pos, b2.pos, seg[i3].pos, u);
  const look = catmull3(seg[i0].look, b1.look, b2.look, seg[i3].look, u);
  const fov = (b1.fov ?? 42) + ((b2.fov ?? 42) - (b1.fov ?? 42)) * u;
  const roll = (b1.roll ?? 0) + ((b2.roll ?? 0) - (b1.roll ?? 0)) * u;

  const tSec = f / FPS;
  const orbitAmp = opts?.orbitAmp ?? 0.08;
  const orbitFreq = opts?.orbitFreq ?? 0.45;
  const craneAmp = opts?.craneAmp ?? 0.03;
  const craneFreq = opts?.craneFreq ?? 0.65;
  pos[0] += Math.sin(tSec * orbitFreq) * orbitAmp;
  pos[1] += Math.sin(tSec * craneFreq + 0.8) * craneAmp;
  pos[2] += (Math.cos(tSec * orbitFreq) - 1) * orbitAmp * 0.4;
  return { pos, look, fov, roll };
};

// Voice-synced continuous beat functions with strong focus/zoom-in on every time, place & key prop
const B1_hook = (f: number): ShotKey => {
  const u = clamp01(f / 73);
  return { pos: [0.15 - 0.1 * u, 1.85 - 0.05 * u, 4.5 - 0.7 * u], look: [0, 1.8 - 0.15 * u, 0], fov: 42, roll: -0.012 + 0.016 * u };
};
const B1_fine = (f: number): ShotKey => {
  const u = clamp01((f - 73) / (150 - 73));
  return { pos: [-0.25 - 0.05 * u, 1.75 - 0.03 * u, 3.1 - 0.15 * u], look: [0, 1.55 - 0.05 * u, 0], fov: 42, roll: 0.014 };
};
const B1_wide = (f: number): ShotKey => {
  const u = clamp01((f - 150) / (342 - 150));
  return { pos: [-2.4 + 3.2 * u, 2.35 - 0.35 * u, 5.6 - 0.8 * Math.sin(u * Math.PI)], look: [-0.3 + 0.6 * u, 1.2, 0], fov: 45 - 2 * u, roll: -0.012 + 0.024 * u };
};
const B2_bible = (f: number): ShotKey => {
  const u = clamp01((f - 342) / (425 - 342));
  return { pos: [4.95 - 0.1 * u, 1.68 - 0.06 * u, 4.7 - 0.5 * u], look: [4.9, 1.18, 0.0], fov: 42 - u, roll: -0.010 + 0.010 * u };
};
const B2_tavern = (f: number): ShotKey => {
  const u = clamp01((f - 425) / (505 - 425));
  return { pos: [7.95 + 0.15 * u, 1.72 - 0.06 * u, 5.4 - 0.5 * u], look: [8.0, 1.15, -0.1], fov: 44 - 2 * u, roll: 0.012 - 0.008 * u };
};
const B3_ord1647 = (f: number): ShotKey => {
  const u = clamp01((f - 505) / (610 - 505));
  return { pos: [23.30 + 0.22 * u, 1.72 - 0.03 * u, 4.35 - 0.75 * u], look: [23.28 + 0.25 * u, 1.55 + 0.12 * u, 0.2], fov: 42 - 2 * u, roll: -0.012 + 0.012 * u };
};
const B3_shop = (f: number): ShotKey => {
  const u = clamp01((f - 610) / (695 - 610));
  return { pos: [26.15 + 0.25 * u, 1.72 - 0.06 * u, 4.5 - 0.45 * u], look: [26.30, 1.25, -0.35], fov: 42 - u, roll: 0.010 - 0.006 * u };
};
const B4_wreaths = (f: number): ShotKey => {
  const u = clamp01((f - 695) / (840 - 695));
  return { pos: [25.65 + 0.35 * u, 1.78 + 0.06 * u, 6.2 - 0.6 * u], look: [25.75 + 0.15 * u, 1.48, -0.25], fov: 45 - u, roll: -0.012 + 0.018 * u };
};
const B4_pudding = (f: number): ShotKey => {
  const u = clamp01((f - 840) / (978 - 840));
  return { pos: [29.8 + 0.1 * u, 1.75 - 0.2 * u, 4.1 - 0.95 * u], look: [29.9, 1.1, -0.5], fov: 44 - 3 * u, roll: 0.012 - 0.008 * u };
};
const B5_crowd = (f: number): ShotKey => {
  const u = clamp01((f - 978) / (1060 - 978));
  return { pos: [35.35 + 0.25 * u, 1.75 - 0.06 * u, 4.7 - 0.45 * u], look: [35.45 + 0.1 * u, 1.22, 0.55], fov: 44 - u, roll: -0.014 + 0.014 * u };
};
const B5_clash = (f: number): ShotKey => {
  const u = clamp01((f - 1060) / (1157 - 1060));
  return { pos: [36.35 + 0.25 * u, 1.92 - 0.1 * u, 8.2 - 0.8 * u], look: [36.45, 1.25, 0.35], fov: 47 - u, roll: 0.016 - 0.008 * u };
};
const B6a_king = (f: number): ShotKey => {
  const u = clamp01((f - 1157) / (1256 - 1157));
  return { pos: [46.0 + 0.25 * Math.sin(u * Math.PI), 1.78 - 0.1 * u, 6.1 - 0.9 * u], look: [46.0, 1.3, 0.1], fov: 45 - 2 * u, roll: -0.010 + 0.008 * u };
};
const B6b_mag = (f: number): ShotKey => {
  const u = clamp01((f - 1256) / (1356 - 1256));
  return { pos: [0.15 - 0.25 * u, 1.75 - 0.1 * u, 4.5 - 0.8 * u], look: [0, 1.35, 0.5], fov: 42 - 2 * u, roll: 0.014 - 0.008 * u };
};
const B7_worker = (f: number): ShotKey => {
  const u = clamp01((f - 1356) / (1435 - 1356));
  return { pos: [-9.6 - 0.2 * u, 1.68 - 0.05 * u, 4.8 - 0.4 * u], look: [-9.6, 1.15, 0.0], fov: 43 - u, roll: -0.010 };
};
const B7_constable = (f: number): ShotKey => {
  const u = clamp01((f - 1435) / (1515 - 1435));
  return { pos: [-10.7 + 0.2 * u, 1.72 - 0.04 * u, 4.5 - 0.4 * u], look: [-10.6, 1.25, 0.4], fov: 42 - u, roll: 0.012 };
};
const B7_fine = (f: number): ShotKey => {
  const u = clamp01((f - 1515) / (1650 - 1515));
  return { pos: [-10.10 + 0.22 * Math.sin(u * Math.PI), 1.68 - 0.05 * u, 5.4 - 0.5 * u], look: [-10.10, 1.38, 0.15], fov: 44 - u, roll: 0.010 - 0.012 * u };
};
const B7_pie = (f: number): ShotKey => {
  const u = clamp01((f - 1650) / (1784 - 1650));
  return { pos: [-9.6 + 0.3 * u, 1.15 - 0.1 * u, 3.8 - 0.55 * u], look: [-9.6, 0.55, 0.2], fov: 40 - 2 * u, roll: -0.010 + 0.010 * u };
};
const B8_repeal = (f: number): ShotKey => {
  const u = clamp01((f - 1784) / (1885 - 1784));
  return { pos: [0.15 - 0.1 * u, 1.9 - 0.04 * u, 3.6 - 0.6 * u], look: [0, 1.85, 0.1], fov: 40 - 2 * u, roll: -0.008 + 0.012 * u };
};
const B8_cheer = (f: number): ShotKey => {
  const u = clamp01((f - 1885) / (1975 - 1885));
  return { pos: [-0.45 + 0.9 * u, 1.82 - 0.1 * u, 6.5 - 0.7 * u], look: [0.05, 1.25, 0.3], fov: 45 - u, roll: 0.010 - 0.010 * u };
};
const B8_coda = (f: number): ShotKey => {
  const u = clamp01((f - 1975) / (TOTAL - 1975));
  return { pos: [0.35 - 0.55 * Math.sin(u * Math.PI), 1.45 - 0.12 * u, 3.2 - 0.5 * u], look: [0.4, 0.9, 1.3], fov: 39 - u, roll: 0.006 - 0.010 * u };
};

const CAMS: KeyNode[] = [
  { f: 0, s: B1_hook },
  { f: 73, dur: 20, s: B1_fine },
  { f: 150, dur: 24, s: B1_wide },
  { f: 342, dur: 18, s: B2_bible },
  { f: 425, dur: 16, s: B2_tavern },
  { f: 505, dur: 18, s: B3_ord1647 },
  { f: 610, dur: 18, s: B3_shop },
  { f: 695, dur: 18, s: B4_wreaths },
  { f: 840, dur: 18, s: B4_pudding },
  { f: 978, dur: 18, s: B5_crowd },
  { f: 1060, dur: 18, s: B5_clash },
  { f: 1157, dur: 18, s: B6a_king },
  { f: 1256, dur: 18, s: B6b_mag },
  { f: 1356, dur: 16, s: B7_worker },
  { f: 1435, dur: 16, s: B7_constable },
  { f: 1515, dur: 16, s: B7_fine },
  { f: 1650, dur: 18, s: B7_pie },
  { f: 1784, dur: 18, s: B8_repeal },
  { f: 1885, dur: 18, s: B8_cheer },
  { f: 1975, dur: 22, s: B8_coda },
];

export const KICKS: Record<number, number> = {
  100: 0.022,  // Hook "five shillings" impact
  860: 0.024,  // Soldiers confiscating spiced puddings
  1060: 0.024, // Canterbury riot barricade clash
  1110: 0.024, // Plum Pudding Riots punch
  1295: 0.022, // Boston Magistrate passing colony law
};

export const kickAt = (f: number) => {
  let acc = 0;
  for (const [kf, a] of Object.entries(KICKS)) {
    const k = Number(kf);
    if (f >= k && f < k + 7) {
      const u = (f - k) / 7;
      acc += (Math.floor(f - k) % 2 === 0 ? 1 : -1) * a * (1 - u);
    }
  }
  return acc;
};

export const camAt = (idOrF: number, f?: number): Cam => {
  const frame = f ?? idOrF;
  const c = runCams(CAMS, frame);
  const a = kickAt(frame);
  if (!a) return c;
  return {
    ...c,
    look: [c.look[0] + a * 0.8, c.look[1] + a * 0.5, c.look[2]],
    roll: c.roll + a * 0.35,
  };
};

export type DofPoint = { cInf: number; focus?: (f: number) => V3 };
export const dofAt = (f: number): DofPoint => {
  if (f < 167) return { cInf: 8, focus: () => [0, 1.8, 0] };          // Hook: <= 10 so NO CHRISTMAS text is razor sharp
  if (f < 255) return { cInf: 0 };                                     // Wide Boston street
  if (f < 342) return { cInf: 7, focus: () => [0, 1.2, 0] };           // Medium Boston street
  if (f < 425) return { cInf: 8, focus: () => [4.9, 1.18, 0.0] };         // Bible focus
  if (f < 505) return { cInf: 8, focus: () => [8.0, 1.15, -0.1] };        // Tavern focus
  if (f < 610) return { cInf: 7, focus: () => [23.5, 1.65, 0.2] };        // ORDINANCE 1647 zoom-in (<=10 crisp text)
  if (f < 695) return { cInf: 8, focus: () => [26.3, 1.25, -0.35] };      // Shopkeeper hero focus
  if (f < 840) return { cInf: 10, focus: () => [25.8, 1.3, -0.2] };       // Soldiers confronting shopkeeper
  if (f < 978) return { cInf: 10, focus: () => [29.9, 1.1, -0.5] };       // Kitchen pudding confiscation
  if (f < 1157) return { cInf: 0 };                                       // Canterbury riots wide
  if (f < 1256) return { cInf: 10, focus: () => [46.0, 1.3, 0] };         // King Charles II
  if (f < 1356) return { cInf: 11, focus: () => [0, 1.35, 0.5] };         // Boston Magistrate
  if (f < 1515) return { cInf: 8, focus: () => [-10.25, 1.1, 0.2] };      // Cellar/Workshop
  if (f < 1650) return { cInf: 8, focus: () => [-10.10, 1.45, 0.25] };    // 5 SHILLINGS fine ticket zoom-in
  if (f < 1784) return { cInf: 10, focus: () => [-9.6, 0.55, 0.2] };      // Hidden pie zoom-in
  if (f < 1975) return { cInf: 7, focus: () => [0, 1.85, 0.1] };          // 1681 REPEALED seal zoom-in (<=10 crisp text)
  return { cInf: 9, focus: () => [0.4, 0.9, 1.3] };                       // Pudding table callback
};

export const focusAt = (id: number, f: number): V3 => {
  const d = dofAt(f);
  return d.focus ? d.focus(f) : camAt(id, f).look;
};

export type Fg = { a: number; b: number; kit: string; pos: V3; s?: number; yaw?: number };
export const FOREGROUND: Fg[] = [];
