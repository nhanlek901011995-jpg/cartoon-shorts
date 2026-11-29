// Flat 2D cartoon cast & FX for WWE WarGames, drawn onto a 600x1000 Canvas2D design space.
// Keeps the Pen API: plum ink (#241726), bean-head proportions (h/w ~ 0.94), eyes .26 W apart,
// no blush, stick limbs with ink-dot hands, and muscular heavyweight torso/shoulder silhouettes.

export const INK = "#241726";
export const SKIN = "#ffe2c2";
const WHITE = "#ffffff";
const MOUTH = "#5a1e28";
const TONGUE = "#e86e78";

type P2 = [number, number];
type C3 = [number, number, number];

const SH_SKIN: C3 = [0.96, 0.86, 0.84];
const SH_CLOTH: C3 = [0.64, 0.66, 0.74];

const rad = (d: number) => (d * Math.PI) / 180;
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));

export const mul = (c: string, m: C3): string => {
  const n = parseInt(c.slice(1), 16);
  const ch = (v: number, k: number) => Math.min(255, Math.round(v * k)).toString(16).padStart(2, "0");
  return `#${ch((n >> 16) & 255, m[0])}${ch((n >> 8) & 255, m[1])}${ch(n & 255, m[2])}`;
};

export const shade = (c: string, k: number): string => mul(c, [k, k, k]);

export const mix = (a: string, b: string, t: number): string => {
  const A = parseInt(a.slice(1), 16);
  const B = parseInt(b.slice(1), 16);
  const ch = (s: number) =>
    Math.round(((A >> s) & 255) * (1 - t) + ((B >> s) & 255) * t)
      .toString(16)
      .padStart(2, "0");
  return `#${ch(16)}${ch(8)}${ch(0)}`;
};

const rnd = (seed: number, k: number) => {
  const x = Math.sin(seed * 127.1 + k * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

export class Pen {
  g: CanvasRenderingContext2D;
  ol = 12;
  /** [angle, cx, cy] rotation about (cx, cy), optional post-translation [.., dx, dy] */
  rot: number[] | null = null;

  constructor(g: CanvasRenderingContext2D) {
    this.g = g;
  }

  P(x: number, y: number): P2 {
    if (!this.rot) return [x, y];
    const r = this.rot;
    const a = r[0], cx = r[1], cy = r[2];
    const dx = r.length > 3 ? r[3] : 0;
    const dy = r.length > 4 ? r[4] : 0;
    const c = Math.cos(a), s = Math.sin(a);
    return [cx + (x - cx) * c - (y - cy) * s + dx, cy + (x - cx) * s + (y - cy) * c + dy];
  }

  path(pts: P2[], close: boolean) {
    const g = this.g;
    g.beginPath();
    pts.forEach((p, i) => {
      const [x, y] = this.P(p[0], p[1]);
      if (i) g.lineTo(x, y);
      else g.moveTo(x, y);
    });
    if (close) g.closePath();
  }

  poly(pts: P2[], fill: string | null, ol?: number) {
    const g = this.g;
    const w = ol ?? this.ol;
    this.path(pts, true);
    if (fill) {
      g.fillStyle = fill;
      g.fill();
    }
    if (w) {
      g.lineWidth = w;
      g.strokeStyle = INK;
      g.lineJoin = "round";
      g.stroke();
    }
  }

  ell(cx: number, cy: number, rx: number, ry: number, fill: string | null, ol?: number, a0 = 0, a1 = 360, rot = 0) {
    this.poly(ellPts(cx, cy, rx, ry, a0, a1, rot), fill, ol);
  }

  line(pts: P2[], fill: string, w: number, ink = true) {
    const g = this.g;
    g.lineCap = "round";
    g.lineJoin = "round";
    if (ink) {
      this.path(pts, false);
      g.strokeStyle = INK;
      g.lineWidth = w + 2 * this.ol * 0.9;
      g.stroke();
    }
    this.path(pts, false);
    g.strokeStyle = fill;
    g.lineWidth = w;
    g.stroke();
  }

  stroke(pts: P2[], w: number, fill = INK) {
    const g = this.g;
    g.lineCap = "round";
    g.lineJoin = "round";
    this.path(pts, false);
    g.strokeStyle = fill;
    g.lineWidth = w;
    g.stroke();
  }

  arc(cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, w: number, fill = INK) {
    const pts: P2[] = [];
    for (let i = 0; i <= 24; i++) {
      const a = rad(a0 + ((a1 - a0) * i) / 24);
      pts.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]);
    }
    this.stroke(pts, w, fill);
  }

  dot(cx: number, cy: number, r: number, fill = INK) {
    const [x, y] = this.P(cx, cy);
    this.g.beginPath();
    this.g.arc(x, y, r, 0, Math.PI * 2);
    this.g.fillStyle = fill;
    this.g.fill();
  }

  clip(pts: P2[], fn: () => void) {
    const g = this.g;
    g.save();
    this.path(pts, true);
    g.clip();
    fn();
    g.restore();
  }

  shadedFill(pts: P2[], base: string, shadow: string, light: number, R: number, shift = 0.45, r0 = 1.05, r1 = 1.25) {
    const g = this.g, n = pts.length;
    let cx = 0, cy = 0;
    for (const [x, y] of pts) {
      cx += x / n;
      cy += y / n;
    }
    const [gx, gy] = this.P(cx + Math.cos(light) * shift * R, cy + Math.sin(light) * shift * R);
    const gr = g.createRadialGradient(gx, gy, 0, gx, gy, r1 * R);
    gr.addColorStop(0, base);
    gr.addColorStop(r0 / r1, base);
    gr.addColorStop(1, shadow);
    this.path(pts, true);
    g.fillStyle = gr;
    g.fill();
  }

  gradFill(pts: P2[], base: string, shadow: string, light: number, flat = 0.22) {
    const g = this.g, dx = Math.cos(light), dy = Math.sin(light), n = pts.length;
    let cx = 0, cy = 0, lo = Infinity, hi = -Infinity;
    for (const [x, y] of pts) {
      cx += x / n;
      cy += y / n;
      const d = x * dx + y * dy;
      lo = Math.min(lo, d);
      hi = Math.max(hi, d);
    }
    const dc = cx * dx + cy * dy;
    const [ax, ay] = this.P(cx + dx * (hi - dc), cy + dy * (hi - dc));
    const [bx, by] = this.P(cx + dx * (lo - dc), cy + dy * (lo - dc));
    const gr = g.createLinearGradient(ax, ay, bx, by);
    gr.addColorStop(0, base);
    gr.addColorStop(flat, base);
    gr.addColorStop(1, shadow);
    this.path(pts, true);
    g.fillStyle = gr;
    g.fill();
  }

  inkRing(pts: P2[], w0: number, thick: number, k = 0.45, col = INK) {
    const n = pts.length;
    let cx = 0, cy = 0;
    for (const [x, y] of pts) {
      cx += x / n;
      cy += y / n;
    }
    const out: P2[] = [], inn: P2[] = [];
    pts.forEach((q, i) => {
      const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n];
      let nx = b[1] - a[1], ny = a[0] - b[0];
      const l = Math.hypot(nx, ny) || 1;
      nx /= l;
      ny /= l;
      const h = 0.5 * w0 * (1 + k * Math.cos(Math.atan2(q[1] - cy, q[0] - cx) - thick));
      out.push([q[0] + nx * h, q[1] + ny * h]);
      inn.push([q[0] - nx * h, q[1] - ny * h]);
    });
    const g = this.g;
    const trace = (r: P2[]) => {
      r.forEach(([x0, y0], i) => {
        const [x, y] = this.P(x0, y0);
        if (i) g.lineTo(x, y);
        else g.moveTo(x, y);
      });
      g.closePath();
    };
    g.beginPath();
    trace(out);
    trace(inn.reverse());
    g.fillStyle = col;
    g.fill("evenodd");
  }

  band(pts: P2[], fill: string, w: number, rim: number, cap: CanvasLineCap = "butt") {
    const g = this.g;
    g.lineCap = cap;
    g.lineJoin = "round";
    this.path(pts, false);
    g.strokeStyle = INK;
    g.lineWidth = w + 2 * rim;
    g.stroke();
    this.path(pts, false);
    g.strokeStyle = fill;
    g.lineWidth = w;
    g.stroke();
    g.lineCap = "round";
  }
}

export const ellPts = (cx: number, cy: number, rx: number, ry: number, a0 = 0, a1 = 360, rot = 0, n = 48): P2[] => {
  const r = rad(rot), pts: P2[] = [];
  for (let i = 0; i <= n; i++) {
    const a = rad(a0 + ((a1 - a0) * i) / n);
    const x = rx * Math.cos(a), y = ry * Math.sin(a);
    pts.push([cx + x * Math.cos(r) - y * Math.sin(r), cy + x * Math.sin(r) + y * Math.cos(r)]);
  }
  return pts;
};

const rrect = (x0: number, y0: number, x1: number, y1: number, r: number, n = 8): P2[] => {
  const pts: P2[] = [];
  for (const [cx, cy, a] of [
    [x1 - r, y0 + r, -90],
    [x1 - r, y1 - r, 0],
    [x0 + r, y1 - r, 90],
    [x0 + r, y0 + r, 180],
  ]) {
    for (let i = 0; i <= n; i++) {
      pts.push([cx + r * Math.cos(rad(a + (90 * i) / n)), cy + r * Math.sin(rad(a + (90 * i) / n))]);
    }
  }
  return pts;
};

const taper = (p: Pen, a: P2, b: P2, wa: number, wb: number, col = INK) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
  const nx = -dy / l, ny = dx / l;
  p.poly(
    [
      [a[0] + (nx * wa) / 2, a[1] + (ny * wa) / 2],
      [b[0] + (nx * wb) / 2, b[1] + (ny * wb) / 2],
      [b[0] - (nx * wb) / 2, b[1] - (ny * wb) / 2],
      [a[0] - (nx * wa) / 2, a[1] - (ny * wa) / 2],
    ],
    col,
    0
  );
  p.dot(a[0], a[1], wa / 2, col);
  p.dot(b[0], b[1], wb / 2, col);
};

export type Blob = { a: number; b: number; nTop: number; nBot: number; egg: number; asym: number; rot: number; noise: number; seed: number };

export const blobPts = (cx: number, cy: number, B: Blob, n = 72): P2[] => {
  const ph = [rnd(B.seed, 11), rnd(B.seed, 12), rnd(B.seed, 13)].map((v) => v * Math.PI * 2);
  const pts: P2[] = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2;
    const c = Math.cos(t), s = Math.sin(t);
    const e = 2 / (s < 0 ? B.nTop : B.nBot);
    let X = Math.sign(c) * Math.abs(c) ** e;
    const Y = Math.sign(s) * Math.abs(s) ** e;
    X *= (1 + B.egg * Y) * (1 + B.asym * Math.sign(X));
    const r = 1 + B.noise * (Math.cos(2 * t + ph[0]) + 0.7 * Math.cos(3 * t + ph[1]) + 0.5 * Math.cos(4 * t + ph[2]));
    const x = B.a * X * r, y = B.b * Y * r;
    pts.push([cx + x * Math.cos(B.rot) - y * Math.sin(B.rot), cy + x * Math.sin(B.rot) + y * Math.cos(B.rot)]);
  }
  return pts;
};

/** Bean-head proportions: H/W ~ 0.94, slightly pointed crown (1.75), fuller jaw (2.3). */
export const headBlob = (seed: number, a = 114, facing = 0): Blob => ({
  a,
  b: a * 0.94,
  nTop: 1.75 + 0.15 * (rnd(seed, 2) - 0.5),
  nBot: 2.3 + 0.15 * (rnd(seed, 3) - 0.5),
  egg: -0.1,
  asym: 0.05 * facing,
  rot: rad(4 * (rnd(seed, 7) - 0.5)),
  noise: 0.006,
  seed,
});

export const thickAngle = (light: number) => Math.atan2(-Math.sin(light) + 0.8, -Math.cos(light));
const DEF_LIGHT = rad(-120);

/** Muscular heavyweight V-tapered torso contour (broad shoulders, tapered waist). */
const muscleTorsoPts = (cx: number, cy: number, shoulderW: number, waistW: number, h: number, n = 64): P2[] => {
  const pts: P2[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const ca = Math.cos(a), sa = Math.sin(a);
    const sx = Math.sign(ca) * Math.pow(Math.abs(ca), 0.58);
    const sy = Math.sign(sa) * Math.pow(Math.abs(sa), 0.65);
    const w = sa < 0 ? shoulderW : waistW + (shoulderW - waistW) * (1 - sa) * 0.5;
    pts.push([cx + sx * w, cy + sy * h]);
  }
  return pts;
};

// ---------------- shared face drawing ----------------
export type WrestlerExpr = "angry" | "shock" | "grin" | "hurt";

const drawFace = (p: Pen, cx: number, cy: number, headW: number, expr: WrestlerExpr, blink = false, look = 0) => {
  const u = headW / 236;
  const eyeSep = headW * 0.26; // .26 W apart
  const lx = cx - eyeSep * 0.5 + look * 4 * u;
  const rx = cx + eyeSep * 0.5 + look * 4 * u;
  const ey = cy - 4 * u;
  const lw = 4.2 * u;

  // Eyes (no blush, no catchlights)
  if (blink) {
    p.stroke([[lx - 9 * u, ey], [lx + 9 * u, ey]], lw);
    p.stroke([[rx - 9 * u, ey], [rx + 9 * u, ey]], lw);
  } else if (expr === "shock") {
    p.ell(lx, ey, 11 * u, 11 * u, WHITE, 3 * u);
    p.dot(lx + look * 2 * u, ey + u, 3.4 * u, INK);
    p.ell(rx, ey, 11 * u, 11 * u, WHITE, 3 * u);
    p.dot(rx + look * 2 * u, ey + u, 3.4 * u, INK);
  } else if (expr === "hurt") {
    // Wincing >< eyes
    p.stroke([[lx - 8 * u, ey - 6 * u], [lx + 6 * u, ey], [lx - 8 * u, ey + 6 * u]], lw);
    p.stroke([[rx + 8 * u, ey - 6 * u], [rx - 6 * u, ey], [rx + 8 * u, ey + 6 * u]], lw);
  } else if (expr === "grin") {
    p.ell(lx, ey - u, 7.5 * u, 6.5 * u, INK, 0);
    p.ell(rx, ey - u, 7.5 * u, 6.5 * u, INK, 0);
  } else {
    // angry
    p.ell(lx, ey, 7.5 * u, 5.5 * u, INK, 0, 0, 180);
    p.stroke([[lx - 9 * u, ey], [lx + 9 * u, ey]], lw);
    p.ell(rx, ey, 7.5 * u, 5.5 * u, INK, 0, 0, 180);
    p.stroke([[rx - 9 * u, ey], [rx + 9 * u, ey]], lw);
  }

  // Brows
  const by = ey - 16 * u;
  if (expr === "angry") {
    taper(p, [lx + 11 * u, by + 6 * u], [lx - 11 * u, by - 4 * u], 6.5 * u, 3.5 * u);
    taper(p, [rx - 11 * u, by + 6 * u], [rx + 11 * u, by - 4 * u], 6.5 * u, 3.5 * u);
  } else if (expr === "shock") {
    p.arc(lx, by - 4 * u, 10 * u, 5 * u, 200, 340, 4 * u);
    p.arc(rx, by - 4 * u, 10 * u, 5 * u, 200, 340, 4 * u);
  } else if (expr === "hurt") {
    taper(p, [lx - 10 * u, by + 4 * u], [lx + 9 * u, by - 4 * u], 5.5 * u, 3.5 * u);
    taper(p, [rx + 10 * u, by + 4 * u], [rx - 9 * u, by - 4 * u], 5.5 * u, 3.5 * u);
  } else {
    taper(p, [lx - 10 * u, by], [lx + 10 * u, by - 2 * u], 5.5 * u, 4 * u);
    taper(p, [rx + 10 * u, by], [rx - 10 * u, by - 2 * u], 5.5 * u, 4 * u);
  }

  // Mouth
  const mx = cx + look * 3 * u;
  const my = cy + 34 * u;
  if (expr === "shock") {
    p.ell(mx, my + 2 * u, 11 * u, 14 * u, MOUTH, 3.5 * u);
    p.ell(mx, my + 9 * u, 6 * u, 4 * u, TONGUE, 0);
  } else if (expr === "grin") {
    p.ell(mx, my - 3 * u, 17 * u, 11 * u, MOUTH, 0, 0, 180);
    p.clip(
      [
        [mx - 17 * u, my - 3 * u],
        [mx + 17 * u, my - 3 * u],
        [mx + 17 * u, my + 2 * u],
        [mx - 17 * u, my + 2 * u],
      ],
      () => p.ell(mx, my - 3 * u, 17 * u, 11 * u, WHITE, 0, 0, 180)
    );
    p.ell(mx, my - 3 * u, 17 * u, 11 * u, null, 3.5 * u, 0, 180);
  } else if (expr === "hurt") {
    p.poly(rrect(mx - 14 * u, my - 5 * u, mx + 14 * u, my + 7 * u, 5 * u), WHITE, 3.5 * u);
    p.stroke([[mx - 10 * u, my + u], [mx + 10 * u, my + u]], 2.2 * u);
  } else {
    // angry scowl / gritted teeth
    p.poly(rrect(mx - 13 * u, my - 4 * u, mx + 13 * u, my + 5 * u, 4 * u), WHITE, 3.5 * u);
    p.stroke([[mx - 5 * u, my - 4 * u], [mx - 5 * u, my + 5 * u]], 2 * u);
    p.stroke([[mx + 5 * u, my - 4 * u], [mx + 5 * u, my + 5 * u]], 2 * u);
  }
};

const drawBeanHead = (p: Pen, cx: number, cy: number, a: number, seed: number, skin = SKIN, facing = 0) => {
  const B = headBlob(seed, a, facing);
  const pts = blobPts(cx, cy, B);
  p.shadedFill(pts, skin, mul(skin, SH_SKIN), DEF_LIGHT, a);
  p.inkRing(pts, 12, thickAngle(DEF_LIGHT));
  return B;
};

const drawChairProp = (p: Pen, x: number, y: number, angDeg: number) => {
  const prev = p.rot;
  p.rot = [rad(angDeg), x, y];
  // Folded steel chair
  const frame = "#9ba4b0";
  const dark = "#646e7a";
  p.poly(rrect(x - 52, y - 34, x + 52, y + 34, 8), frame, 9);
  p.poly(rrect(x - 36, y - 18, x + 36, y + 18, 4), dark, 6);
  p.stroke([[x - 48, y + 34], [x - 56, y + 95]], 10, INK);
  p.stroke([[x + 48, y + 34], [x + 56, y + 95]], 10, INK);
  p.stroke([[x - 48, y + 34], [x - 56, y + 95]], 4, frame);
  p.stroke([[x + 48, y + 34], [x + 56, y + 95]], 4, frame);
  p.rot = prev;
};

// ---------------- 1. drawWrestler ----------------
export type WrestlerOpts = {
  team: "red" | "blue" | "gold";
  pose: "brawl" | "punch" | "thrown" | "climb" | "charge" | "chair";
  expr: WrestlerExpr;
  blink?: boolean;
  hasChair?: boolean;
  climbPhase?: 0 | 1;
  variant?: number;
};

type HairStyle = "long_dark" | "mohawk" | "bald" | "curly" | "buzz" | "swept" | "blonde_spikes" | "afro" | "long_brown";
type BeardStyle = "full" | "goatee" | "stache" | "strap" | "none";
type GearStyle = "vest" | "trunks" | "singlet" | "cut_tee";
type Profile = { skin: string; hair: HairStyle; beard: BeardStyle; gear: GearStyle; headband?: boolean };

const PROFILES: Profile[] = [
  { skin: "#d99f6c", hair: "long_dark", beard: "full", gear: "vest" },              // 0: Red Captain (Tribal Chief)
  { skin: "#f7d5b4", hair: "mohawk", beard: "goatee", gear: "trunks", headband: true }, // 1: Red Mohawk Brawler
  { skin: "#e5b486", hair: "bald", beard: "stache", gear: "singlet" },               // 2: Red Mustache Giant
  { skin: "#c88a58", hair: "curly", beard: "strap", gear: "cut_tee" },               // 3: Red Curly Flyer
  { skin: "#f2c499", hair: "buzz", beard: "goatee", gear: "trunks" },                // 4: Red Buzz Enforcer
  { skin: "#f7d5b4", hair: "swept", beard: "goatee", gear: "trunks", headband: true }, // 5: Blue Captain (Swept hair)
  { skin: "#f5c9a0", hair: "blonde_spikes", beard: "none", gear: "vest" },           // 6: Blue Blonde Spikes
  { skin: "#c98d5b", hair: "afro", beard: "full", gear: "singlet" },                 // 7: Blue Afro Heavyweight
  { skin: "#e8b88a", hair: "bald", beard: "full", gear: "cut_tee", headband: true }, // 8: Blue Bald Bearded
  { skin: "#d89d68", hair: "long_brown", beard: "stache", gear: "singlet" },         // 9: Blue Long Hair Giant
];

const drawHairBack = (p: Pen, cx: number, cy: number, a: number, hair: HairStyle) => {
  if (hair === "long_dark" || hair === "long_brown") {
    const col = hair === "long_dark" ? "#1e1924" : "#4a3022";
    p.poly([[cx - a * 0.95, cy - 20], [cx + a * 0.95, cy - 20], [cx + a * 1.12, cy + a * 1.35], [cx - a * 1.12, cy + a * 1.35]], col, 10);
  } else if (hair === "afro") {
    p.ell(cx, cy - 34, a * 1.24, a * 1.05, "#231c26", 10);
  }
};

const drawHairFrontAndBeard = (p: Pen, cx: number, cy: number, a: number, prof: Profile, teamCol: string) => {
  const b = a * 0.94;
  // Beard / Mustache
  if (prof.beard === "full") {
    p.ell(cx, cy + b * 0.56, a * 0.68, b * 0.42, "#241b26", 6, 0, 180);
  } else if (prof.beard === "goatee") {
    p.ell(cx, cy + b * 0.62, a * 0.28, b * 0.26, "#241b26", 5);
  } else if (prof.beard === "stache") {
    p.band([[cx - 48, cy + 28], [cx, cy + 16], [cx + 48, cy + 28]], "#3b2419", 16, 4);
  } else if (prof.beard === "strap") {
    p.ell(cx, cy + b * 0.42, a * 0.88, b * 0.55, null, 12, 10, 170);
  }

  // Headband
  if (prof.headband) {
    p.band([[cx - a * 0.92, cy - b * 0.36], [cx + a * 0.92, cy - b * 0.36]], teamCol, 22, 6);
  }

  // Top Hair
  if (prof.hair === "long_dark" || prof.hair === "long_brown") {
    const col = prof.hair === "long_dark" ? "#1e1924" : "#4a3022";
    p.ell(cx, cy - b * 0.58, a * 0.95, b * 0.42, col, 8, 180, 360);
  } else if (prof.hair === "mohawk") {
    p.poly([[cx - 26, cy - b * 0.65], [cx - 14, cy - b * 1.38], [cx + 14, cy - b * 1.38], [cx + 26, cy - b * 0.65]], "#241726", 8);
  } else if (prof.hair === "blonde_spikes") {
    p.poly([
      [cx - a * 0.8, cy - b * 0.55], [cx - a * 0.55, cy - b * 1.2], [cx - a * 0.2, cy - b * 0.9],
      [cx, cy - b * 1.3], [cx + a * 0.25, cy - b * 0.9], [cx + a * 0.6, cy - b * 1.2], [cx + a * 0.8, cy - b * 0.55]
    ], "#f2c94c", 8);
  } else if (prof.hair === "swept") {
    p.ell(cx - 10, cy - b * 0.62, a * 0.88, b * 0.42, "#2c222e", 8, 175, 355);
  } else if (prof.hair === "curly") {
    for (const dx of [-58, -28, 0, 28, 58]) {
      p.ell(cx + dx, cy - b * 0.78 + Math.abs(dx) * 0.25, 32, 26, "#2c222e", 6);
    }
  } else if (prof.hair === "buzz") {
    p.ell(cx, cy - b * 0.64, a * 0.84, b * 0.28, "#3a323d", 6, 185, 355);
  }
};

const TEAM_PAL: Record<WrestlerOpts["team"], { main: string; accent: string; boot: string; seed: number }> = {
  red: { main: "#c92a2a", accent: "#1f1b24", boot: "#1f1b24", seed: 11 },
  blue: { main: "#1e5cb3", accent: "#f4f6fa", boot: "#1e5cb3", seed: 23 },
  gold: { main: "#e5a922", accent: "#1f1b24", boot: "#1f1b24", seed: 37 },
};

export function drawWrestler(ctx: CanvasRenderingContext2D, opts: WrestlerOpts) {
  const p = new Pen(ctx);
  const pal = TEAM_PAL[opts.team];
  const prof = PROFILES[(opts.variant ?? (opts.team === "blue" ? 5 : 0)) % PROFILES.length];
  const skin = prof.skin;

  // Pose transforms (soles at y = 975 in upright poses)
  if (opts.pose === "thrown") {
    p.rot = [rad(-16), 300, 540, 20, 20];
  } else if (opts.pose === "charge") {
    p.rot = [rad(10), 300, 975];
  } else if (opts.pose === "climb") {
    p.rot = [rad(8), 300, 620, 0, 15];
  }

  const hipY = 690;
  const torsoY = 550;
  const shY = 445;
  const headY = 292;

  // Legs (stick limbs with ink-dot boots/knee pads)
  let lFoot: P2 = [235, 965], rFoot: P2 = [365, 965];
  let lKnee: P2 = [245, 835], rKnee: P2 = [355, 835];
  if (opts.pose === "thrown") {
    lKnee = [215, 800]; lFoot = [165, 910];
    rKnee = [385, 780]; rFoot = [455, 885];
  } else if (opts.pose === "climb") {
    if (opts.climbPhase === 1) {
      lKnee = [210, 680]; lFoot = [235, 815];
      rKnee = [395, 795]; rFoot = [375, 935];
    } else {
      lKnee = [205, 795]; lFoot = [225, 935];
      rKnee = [390, 680]; rFoot = [365, 815];
    }
  } else if (opts.pose === "charge") {
    lKnee = [210, 825]; lFoot = [175, 955];
    rKnee = [375, 795]; rFoot = [415, 935];
  } else if (opts.pose === "punch") {
    lKnee = [225, 830]; lFoot = [210, 965];
    rKnee = [380, 835]; rFoot = [405, 965];
  }

  // Draw legs + knee pads + wrestling boots
  for (const [hip, knee, foot] of [
    [[258, hipY] as P2, lKnee, lFoot],
    [[342, hipY] as P2, rKnee, rFoot],
  ]) {
    p.line([hip, knee, foot], skin, 22);
    p.dot(knee[0], knee[1], 18, pal.accent);
    p.ell(knee[0], knee[1], 18, 18, null, 8);
    p.line([[(knee[0] + foot[0]) * 0.5, (knee[1] + foot[1]) * 0.5], foot], pal.boot, 26);
    p.ell(foot[0] + (foot[0] < 300 ? -8 : 8), foot[1] + 2, 22, 12, pal.boot, 9);
  }

  // Muscular heavyweight torso (broad shoulders -> tapered waist)
  const torso = muscleTorsoPts(300, torsoY, 114, 78, 145);
  if (prof.gear === "cut_tee") {
    p.gradFill(torso, pal.main, mul(pal.main, SH_CLOTH), DEF_LIGHT);
    p.band([[246, torsoY - 25], [354, torsoY - 25]], pal.accent, 22, 5);
  } else {
    p.gradFill(torso, skin, mul(skin, SH_SKIN), DEF_LIGHT);
  }
  // Wrestling vest / singlet straps & trunks
  const trunks = muscleTorsoPts(300, hipY - 22, 86, 82, 58);
  p.gradFill(trunks, pal.main, mul(pal.main, SH_CLOTH), DEF_LIGHT);
  p.inkRing(trunks, 10, thickAngle(DEF_LIGHT));
  // Belt / waistband
  p.band([[218, hipY - 56], [382, hipY - 56]], pal.accent, 22, 6);
  if (prof.gear === "singlet") {
    p.band([[246, shY - 24], [254, hipY - 56]], pal.main, 26, 6);
    p.band([[354, shY - 24], [346, hipY - 56]], pal.main, 26, 6);
  } else if (prof.gear === "vest") {
    const vest = muscleTorsoPts(300, torsoY - 10, 102, 76, 112);
    p.gradFill(vest, "#1c1e26", "#101116", DEF_LIGHT);
    p.band([[225, torsoY - 35], [375, torsoY - 35]], pal.main, 18, 4);
    p.band([[228, torsoY + 20], [372, torsoY + 20]], pal.main, 18, 4);
    p.inkRing(vest, 8, thickAngle(DEF_LIGHT));
  }
  p.inkRing(torso, 12, thickAngle(DEF_LIGHT));
  if (prof.gear === "trunks" || prof.gear === "singlet") {
    p.arc(272, torsoY - 30, 26, 12, 15, 165, 5, INK);
    p.arc(328, torsoY - 30, 26, 12, 15, 165, 5, INK);
  }

  // Arms (stick limbs with ink-dot hands)
  let lElbow: P2 = [175, 515], lHand: P2 = [215, 455];
  let rElbow: P2 = [425, 515], rHand: P2 = [385, 455];
  if (opts.pose === "punch") {
    lElbow = [170, 495]; lHand = [150, 435];
    rElbow = [435, 455]; rHand = [530, 445];
  } else if (opts.pose === "thrown") {
    lElbow = [145, 395]; lHand = [110, 320];
    rElbow = [455, 395]; rHand = [490, 320];
  } else if (opts.pose === "climb") {
    if (opts.climbPhase === 1) {
      lElbow = [170, 395]; lHand = [215, 365];
      rElbow = [435, 305]; rHand = [395, 225];
    } else {
      lElbow = [165, 305]; lHand = [205, 225];
      rElbow = [430, 395]; rHand = [385, 365];
    }
  } else if (opts.pose === "charge") {
    lElbow = [165, 495]; lHand = [195, 560];
    rElbow = [435, 475]; rHand = [465, 410];
  } else if (opts.pose === "chair" || opts.hasChair) {
    lElbow = [195, 360]; lHand = [235, 250];
    rElbow = [405, 360]; rHand = [365, 250];
  }

  for (const [sh, elb, hand] of [
    [[204, shY] as P2, lElbow, lHand],
    [[396, shY] as P2, rElbow, rHand],
  ]) {
    p.line([sh, elb, hand], skin, 20);
    // Wrist tape
    p.dot(hand[0], hand[1], 18, INK);
    p.dot(hand[0], hand[1], 11, pal.accent);
  }

  // Chair prop if pose === "chair" or hasChair
  if (opts.pose === "chair" || opts.hasChair) {
    drawChairProp(p, 300, 200, -8);
  }

  // Bean Head + Hair + Beard
  drawHairBack(p, 300, headY, 114, prof.hair);
  const B = drawBeanHead(p, 300, headY, 114, pal.seed + (opts.variant ?? 0), skin, opts.pose === "punch" || opts.pose === "charge" ? 1 : 0);
  drawFace(p, 300, headY, B.a * 2, opts.expr, opts.blink, opts.pose === "punch" ? 0.5 : 0);
  drawHairFrontAndBeard(p, 300, headY, 114, prof, pal.main);

  p.rot = null;
}

// ---------------- 2. drawDusty ----------------
export type DustyOpts = {
  pose: "watch" | "point";
  blink?: boolean;
};

export function drawDusty(ctx: CanvasRenderingContext2D, opts: DustyOpts) {
  const p = new Pen(ctx);
  const hipY = 695;
  const torsoY = 555;
  const shY = 450;
  const headY = 305;

  // Boots & Slacks
  for (const [hip, foot] of [
    [[262, hipY] as P2, [248, 965] as P2],
    [[338, hipY] as P2, [352, 965] as P2],
  ]) {
    p.line([hip, foot], "#2b2d38", 24);
    p.ell(foot[0] + (foot[0] < 300 ? -8 : 8), foot[1] + 2, 24, 13, "#4a2c1d", 9);
  }

  // Torso: black shirt with yellow polka dots
  const torso = muscleTorsoPts(300, torsoY, 108, 94, 146);
  p.gradFill(torso, "#1e1b24", "#110f15", DEF_LIGHT);
  p.clip(torso, () => {
    const dots: P2[] = [
      [255, 480], [315, 470], [355, 500],
      [240, 540], [295, 535], [350, 555],
      [260, 605], [320, 610], [235, 650], [360, 645],
    ];
    for (const [dx, dy] of dots) {
      p.dot(dx, dy, 13, "#f2c938");
    }
  });
  p.inkRing(torso, 12, thickAngle(DEF_LIGHT));

  // Arms
  const lHand: P2 = [195, 600];
  const rHand: P2 = opts.pose === "point" ? [510, 440] : [405, 600];
  const rElb: P2 = opts.pose === "point" ? [445, 455] : [425, 525];
  p.line([[204, shY], [175, 525], lHand], "#1e1b24", 20);
  p.dot(lHand[0], lHand[1], 16, INK);
  p.line([[396, shY], rElb, rHand], "#1e1b24", 20);
  p.dot(rHand[0], rHand[1], 16, INK);

  // Bean head
  const B = drawBeanHead(p, 300, headY, 114, 71, SKIN, opts.pose === "point" ? 1 : 0);
  drawFace(p, 300, headY + 8, B.a * 2, opts.pose === "point" ? "grin" : "grin", opts.blink, 0.4);

  // Cowboy hat (tan/cream Stetson with dark band)
  const hatCol = "#d9b77c";
  const crown: P2[] = [
    [225, 225], [242, 135], [285, 152], [318, 152], [358, 135], [375, 225],
  ];
  p.gradFill(crown, hatCol, shade(hatCol, 0.72), DEF_LIGHT);
  p.inkRing(crown, 10, thickAngle(DEF_LIGHT));
  p.band([[225, 212], [375, 212]], "#4a2c1d", 18, 5);
  // Curved brim
  p.band([[152, 215], [300, 232], [448, 215]], hatCol, 22, 8, "round");
}

// ---------------- 3. drawReferee ----------------
export type RefereeOpts = {
  wave: boolean;
};

export function drawReferee(ctx: CanvasRenderingContext2D, opts: RefereeOpts) {
  const p = new Pen(ctx);
  const hipY = 695;
  const torsoY = 555;
  const shY = 452;
  const headY = 300;

  // Black slacks & shoes
  for (const [hip, foot] of [
    [[264, hipY] as P2, [252, 965] as P2],
    [[336, hipY] as P2, [348, 965] as P2],
  ]) {
    p.line([hip, foot], "#1d1d24", 20);
    p.ell(foot[0] + (foot[0] < 300 ? -7 : 7), foot[1] + 2, 20, 11, INK, 6);
  }

  // Striped black-and-white referee shirt
  const torso = muscleTorsoPts(300, torsoY, 92, 78, 140);
  p.gradFill(torso, WHITE, "#dcdce6", DEF_LIGHT);
  p.clip(torso, () => {
    for (let x = 220; x <= 380; x += 28) {
      p.stroke([[x, torsoY - 150], [x, torsoY + 150]], 13, "#1b1b22");
    }
  });
  p.inkRing(torso, 11, thickAngle(DEF_LIGHT));

  // Whistle on lanyard
  p.stroke([[275, 420], [300, 505], [325, 420]], 5, INK);
  p.ell(300, 512, 16, 11, "#cfd6df", 5);

  // Arms
  const lHand: P2 = opts.wave ? [145, 290] : [205, 590];
  const lElb: P2 = opts.wave ? [175, 385] : [185, 520];
  const rHand: P2 = opts.wave ? [455, 290] : [395, 590];
  const rElb: P2 = opts.wave ? [425, 385] : [415, 520];
  p.line([[214, shY], lElb, lHand], WHITE, 18);
  p.dot(lHand[0], lHand[1], 15, INK);
  p.line([[386, shY], rElb, rHand], WHITE, 18);
  p.dot(rHand[0], rHand[1], 15, INK);

  // Bean head
  const B = drawBeanHead(p, 300, headY, 108, 53, SKIN, 0);
  drawFace(p, 300, headY, B.a * 2, opts.wave ? "shock" : "angry", false, 0);
}

// ---------------- 4. drawHornet ----------------
export function drawHornet(ctx: CanvasRenderingContext2D) {
  const p = new Pen(ctx);
  const cx = 300, cy = 520;

  // Buzzing translucent wings behind body
  p.ell(cx - 45, cy - 115, 85, 44, "#e8f6ff", 9, 0, 360, -28);
  p.ell(cx + 55, cy - 115, 85, 44, "#e8f6ff", 9, 0, 360, 28);
  p.stroke([[cx - 20, cy - 95], [cx - 90, cy - 130]], 4, INK);
  p.stroke([[cx + 30, cy - 95], [cx + 100, cy - 130]], 4, INK);

  // Stinger
  p.poly([[cx - 135, cy + 45], [cx - 210, cy + 75], [cx - 125, cy + 80]], INK, 4);

  // Striped yellow-and-black chunky abdomen
  const abd = ellPts(cx - 55, cy + 40, 105, 68, 0, 360, -14);
  p.gradFill(abd, "#f5c524", "#d49812", DEF_LIGHT);
  p.clip(abd, () => {
    for (const sx of [cx - 120, cx - 70, cx - 20]) {
      p.stroke([[sx, cy - 40], [sx - 18, cy + 120]], 26, "#1f1b24");
    }
  });
  p.inkRing(abd, 12, thickAngle(DEF_LIGHT));

  // Thorax & Head
  p.ell(cx + 55, cy + 8, 58, 52, "#1f1b24", 10);
  p.ell(cx + 125, cy - 12, 54, 48, "#f5c524", 10);

  // Angry hornet eye + brow + mandibles
  p.ell(cx + 138, cy - 18, 14, 16, WHITE, 4);
  p.dot(cx + 142, cy - 18, 5, INK);
  p.stroke([[cx + 115, cy - 36], [cx + 158, cy - 24]], 8, INK);
  p.stroke([[cx + 140, cy - 58], [cx + 162, cy - 95]], 6, INK);
  p.stroke([[cx + 120, cy - 55], [cx + 132, cy - 98]], 6, INK);

  // Little legs
  for (const lx of [cx + 25, cx + 55, cx + 82]) {
    p.stroke([[lx, cy + 48], [lx - 10, cy + 92]], 7, INK);
  }
}

export function drawFlyingChair(ctx: CanvasRenderingContext2D) {
  const p = new Pen(ctx);
  drawChairProp(p, 300, 500, 18);
}

export function drawWoodSplinters(ctx: CanvasRenderingContext2D) {
  const p = new Pen(ctx);
  const wood = "#c88642";
  const planks: [number, number, number, number, number][] = [
    [160, 460, 110, 26, -28],
    [320, 380, 125, 24, 22],
    [430, 520, 100, 22, -45],
    [220, 610, 115, 24, 38],
    [390, 660, 95, 20, -18],
  ];
  for (const [x, y, w, h, ang] of planks) {
    p.rot = [rad(ang), x, y];
    p.poly(rrect(x - w / 2, y - h / 2, x + w / 2, y + h / 2, 4), wood, 8);
    p.stroke([[x - w * 0.35, y], [x + w * 0.35, y]], 3, "#7a4a1c");
    p.rot = null;
  }
}

// ---------------- 5. drawFxSign ----------------
export function drawFxSign(ctx: CanvasRenderingContext2D, text: string, bg: string) {
  const p = new Pen(ctx);
  const cx = 300, cy = 500;
  const pts: P2[] = [];
  const spikes = 14;
  for (let i = 0; i < spikes * 2; i++) {
    const a = (i / (spikes * 2)) * Math.PI * 2;
    const rx = i % 2 === 0 ? 275 : 215;
    const ry = i % 2 === 0 ? 155 : 108;
    pts.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
  }
  // Drop shadow
  const shadowPts: P2[] = pts.map(([x, y]) => [x + 12, y + 14]);
  p.poly(shadowPts, INK, 0);
  // Burst card
  p.poly(pts, bg, 14);

  // Bold comic text
  ctx.save();
  ctx.font = "900 94px Impact, 'Arial Black', sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.lineWidth = 18;
  ctx.strokeStyle = INK;
  ctx.strokeText(text, cx, cy + 4);
  ctx.fillStyle = WHITE;
  ctx.fillText(text, cx, cy + 4);
  ctx.restore();
}
