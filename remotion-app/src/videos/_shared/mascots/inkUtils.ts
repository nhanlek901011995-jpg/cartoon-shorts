export type P2 = [number, number];

export type BlobSpec = {
  a: number;
  b: number;
  nTop: number;
  nBot: number;
  egg: number;
  asym: number;
  rot: number;
  noise: number;
  seed: number;
};

/** Deterministic pseudo-random in [0, 1) */
export const rnd = (seed: number, k: number): number => {
  const x = Math.sin(seed * 127.1 + k * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/**
 * Superellipse "bean" contour running clockwise on screen (right -> down -> left -> up).
 */
export const blobPts = (cx: number, cy: number, B: BlobSpec, n = 72): P2[] => {
  const ph0 = rnd(B.seed, 11) * Math.PI * 2;
  const ph1 = rnd(B.seed, 12) * Math.PI * 2;
  const ph2 = rnd(B.seed, 13) * Math.PI * 2;
  const cosR = Math.cos(B.rot);
  const sinR = Math.sin(B.rot);
  const pts: P2[] = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2;
    const c = Math.cos(t);
    const s = Math.sin(t);
    const e = 2 / (s < 0 ? B.nTop : B.nBot);
    let X = Math.sign(c) * Math.abs(c) ** e;
    const Y = Math.sign(s) * Math.abs(s) ** e;
    X *= (1 + B.egg * Y) * (1 + B.asym * Math.sign(X));
    const r =
      1 +
      B.noise *
        (Math.cos(2 * t + ph0) + 0.7 * Math.cos(3 * t + ph1) + 0.5 * Math.cos(4 * t + ph2));
    const x = B.a * X * r;
    const y = B.b * Y * r;
    pts.push([cx + x * cosR - y * sinR, cy + x * sinR + y * cosR]);
  }
  return pts;
};

export const ptsToPath = (pts: P2[], closed = true): string => {
  if (pts.length === 0) return "";
  let d = `M ${pts[0][0].toFixed(2)} ${pts[0][1].toFixed(2)}`;
  for (let i = 1; i < pts.length; i++) {
    d += ` L ${pts[i][0].toFixed(2)} ${pts[i][1].toFixed(2)}`;
  }
  return closed ? `${d} Z` : d;
};

/**
 * Calligraphic one-hemisphere thick-thin outline ring (`fillRule="evenodd"`).
 * Razor-thin (`wThin`) on the lit side, sweeping boldly up to `wThick` along the shaded hemisphere.
 */
export const inkRingPath = (
  pts: P2[],
  wThin: number,
  wThick: number,
  thickRad: number,
  power = 1.35,
  seed = 1
): string => {
  const n = pts.length;
  let cx = 0;
  let cy = 0;
  for (const [x, y] of pts) {
    cx += x / n;
    cy += y / n;
  }
  const outer: P2[] = [];
  const inner: P2[] = [];
  for (let i = 0; i < n; i++) {
    const a = pts[(i + n - 1) % n];
    const b = pts[(i + 1) % n];
    const q = pts[i];
    let nx = b[1] - a[1];
    let ny = a[0] - b[0];
    const len = Math.hypot(nx, ny) || 1;
    nx /= len;
    ny /= len;
    const theta = Math.atan2(q[1] - cy, q[0] - cx);
    const u = Math.max(0, Math.cos(theta - thickRad));
    const w = wThin + (wThick - wThin) * Math.pow(u, power) + 0.35 * Math.sin(3 * theta + seed);
    const h = Math.max(0.9, 0.5 * w);
    outer.push([q[0] + nx * h, q[1] + ny * h]);
    inner.push([q[0] - nx * h, q[1] - ny * h]);
  }
  return `${ptsToPath(outer, true)} ${ptsToPath(inner.reverse(), true)}`;
};

/**
 * Maps `lightAngle` degrees (default `-45` = top-left key light) to the screen-space
 * angle where the calligraphic outline reaches maximum thickness (`BeanCharacter2D` formula).
 */
export const computeScreenThickRad = (lightAngle: number): number => {
  const screenLightRad = ((lightAngle - 90) * Math.PI) / 180;
  return Math.atan2(-Math.sin(screenLightRad) + 0.32, -Math.cos(screenLightRad) * 1.15);
};
