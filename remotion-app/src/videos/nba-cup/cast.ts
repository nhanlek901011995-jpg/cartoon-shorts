// 2D bean-head cast & cartoon FX cards on the NOINK layer for "NbaCupShort".
import * as THREE from "three";
import {
  Pen, bodyFront, fxSparks, fxSteam, fxContact,
  Outfit, FrontOpts, Expr, ExprBlend, exprKey,
} from "./toon";
import {
  FPS, SHOTS, V3,
  BENCH_ORIGIN, LOUNGE_ORIGIN, ICE_ORIGIN, VEGAS_ORIGIN,
  briefcaseAt, dunkStateAt, clamp01,
} from "./story";
import { NOINK } from "./ink";
import { cardShade, blobMaterial, CARD_K } from "./cardshade";
import { speechOpenAt } from "./voiceWords";

// ---------------- canvas pool ----------------
type Entry = { cv: HTMLCanvasElement; tex: THREE.CanvasTexture; w: number; h: number };
export type Req = { key: string; w: number; h: number; k: number; draw: (p: Pen) => void; tex?: THREE.CanvasTexture };
const makeEntry = (w: number, h: number): Entry => {
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return { cv, tex, w, h };
};
export class Pool {
  private live = new Map<string, Entry>();
  private free: Entry[] = [];
  private reqs: Req[] = [];
  req(key: string, w: number, h: number, k: number, draw: (p: Pen) => void) {
    const r: Req = { key: `${w}x${h}|${key}`, w, h, k, draw };
    this.reqs.push(r);
    return r;
  }
  flush() {
    const want = new Map<string, Req[]>();
    for (const r of this.reqs) { const l = want.get(r.key); if (l) l.push(r); else want.set(r.key, [r]); }
    for (const [key, e] of this.live) if (!want.has(key)) { this.live.delete(key); this.free.push(e); }
    for (const [key, rs] of want) {
      let e = this.live.get(key);
      if (!e) {
        const r = rs[0], i = this.free.findIndex((x) => x.w === r.w && x.h === r.h);
        e = i >= 0 ? this.free.splice(i, 1)[0] : makeEntry(r.w, r.h);
        const g = e.cv.getContext("2d")!;
        g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, e.w, e.h); g.setTransform(r.k, 0, 0, r.k, 0, 0);
        r.draw(new Pen(g));
        e.tex.needsUpdate = true;
        this.live.set(key, e);
      }
      for (const r of rs) r.tex = e.tex;
    }
    this.reqs = [];
  }
}

// ---------------- sprite meshes ----------------
const blank = (() => { const c = document.createElement("canvas"); c.width = c.height = 2; return new THREE.CanvasTexture(c); })();
export const SU = 0.00216;
const BODY = (() => { const g = new THREE.PlaneGeometry(600 * SU, 1000 * SU); g.translate(0, (975 - 500) * SU, 0); return g; })();
const CARD = new THREE.PlaneGeometry(1, 1);

export class Actor {
  mesh: THREE.Mesh; mat: THREE.MeshLambertMaterial; dmat: THREE.MeshDepthMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D, geo: THREE.BufferGeometry = BODY) {
    this.mat = cardShade(new THREE.MeshLambertMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide }));
    this.mat.alphaToCoverage = false;
    this.dmat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(geo, this.mat);
    this.mesh.customDepthMaterial = this.dmat;
    this.mesh.onBeforeRender = (r) => { const rt = r.getRenderTarget(); CARD_K.uPx.value = (rt ? rt.height : r.domElement.height) / 1920; };
    this.mesh.castShadow = false; this.mesh.receiveShadow = true; this.mesh.visible = false;
    this.mesh.rotation.order = "YXZ"; this.mesh.renderOrder = 1; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }
  bind() { const t = this.r?.tex; if (t) { this.mat.map = t; this.dmat.map = t; } }
}

export class Fx {
  mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; soft: THREE.MeshBasicMaterial; blob: THREE.MeshBasicMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D) {
    this.mat = new THREE.MeshBasicMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mat.alphaToCoverage = false;
    this.soft = new THREE.MeshBasicMaterial({ map: blank, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    this.blob = blobMaterial(blank);
    this.mesh = new THREE.Mesh(CARD, this.mat);
    this.mesh.visible = false; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }
  use(soft: boolean) { this.mesh.material = soft ? this.soft : this.mat; }
  bind() {
    const t = this.r?.tex;
    if (!t) return;
    if (this.r!.key.includes("|blob|")) {
      if (t.generateMipmaps) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; }
      this.blob.map = t; this.mesh.material = this.blob; this.mesh.renderOrder = 0.5;
    } else {
      this.mat.map = t; this.soft.map = t; this.mesh.renderOrder = 0;
    }
  }
}

// ---------------- custom 2D FX cards ----------------
const fxDust = (p: Pen, u: number) => {
  const g = p.g;
  g.clearRect(0, 0, 240, 240);
  g.save();
  g.globalAlpha = Math.max(0, (1 - u) * 0.85);
  for (let i = 0; i < 4; i++) {
    const dx = (i - 1.5) * 32 * (0.4 + u);
    const dy = -12 - u * 45 - (i % 2) * 18;
    p.ell(120 + dx, 180 + dy, 20 + u * 18, 16 + u * 14, "#f4f6fa", 4);
  }
  g.restore();
};

const fxZzz = (p: Pen, u: number) => {
  const g = p.g;
  g.clearRect(0, 0, 240, 240);
  g.save();
  g.globalAlpha = Math.sin(u * Math.PI) * 0.92;
  g.textAlign = "center";
  g.textBaseline = "middle";
  const letters: [string, number, number, number][] = [
    ["z", 92, 175 - u * 42, 34],
    ["z", 122, 138 - u * 56, 46],
    ["Z", 156, 96 - u * 72, 60],
  ];
  for (const [ch, x, y, sz] of letters) {
    g.font = `900 ${sz}px system-ui, sans-serif`;
    g.lineWidth = 7;
    g.strokeStyle = "#182038";
    g.strokeText(ch, x, y);
    g.fillStyle = "#bfe0ff";
    g.fillText(ch, x, y);
  }
  g.restore();
};

const fxDollar = (p: Pen, u: number) => {
  const g = p.g;
  g.clearRect(0, 0, 240, 240);
  g.save();
  g.globalAlpha = Math.sin(u * Math.PI) * 0.95;
  g.textAlign = "center";
  g.textBaseline = "middle";
  const items: [string, number, number, number][] = [
    ["$", 76, 155 - u * 45, 52],
    ["$", 164, 145 - u * 55, 52],
    ["2x", 120, 95 - u * 42, 46],
  ];
  for (const [ch, x, y, sz] of items) {
    g.font = `900 ${sz}px system-ui, sans-serif`;
    g.lineWidth = 8;
    g.strokeStyle = "#14261c";
    g.strokeText(ch, x, y);
    g.fillStyle = "#2ee59d";
    g.fillText(ch, x, y);
  }
  g.restore();
};

// ---------------- helpers ----------------
const q = (v: number, n = 60) => Math.round(v * n) / n;
const fkey = (o: object) => JSON.stringify(o, (_k, v) => (typeof v === "number" ? q(v) : v));
const tier = (d: number): [number, number, number] =>
  d < 3.5 ? [1440, 2400, 2.4] : d < 7.0 ? [960, 1600, 1.6] : [540, 900, 0.9];

const SUN = new THREE.Vector3(0.5, 0.75, -0.4).normalize();
const tmp = new THREE.Vector3();
const camRight = new THREE.Vector3();
const camFwd = new THREE.Vector3();
const toSrgb = (v: number) => { const c = clamp01(v); return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055; };
const hexOf = (c: [number, number, number], k = 1) => "#" + c.map((v) => Math.round(255 * toSrgb(1 - (1 - v) * k)).toString(16).padStart(2, "0")).join("");

// ---------------- character outfits (NBA Superstars, Rookies, Coaches, Ref, Fans, Billionaires) ----------------
const LEBRON: Outfit = {
  jacket: "#552583", pants: "#fdb927", boots: "#f4f6fa",
  hat: "hair", hair: "#1e1918", hairTufts: "#1e1918",
  skin: "#f8f9fc", beard: "#1e1918", collar: "#fdb927",
  build: "adult", jerseyNum: "23", buttons: "#fdb927",
};
const ROOKIE: Outfit = {
  jacket: "#fdb927", pants: "#552583", boots: "#f4f6fa",
  hat: "hair", hair: "#4a3325", hairTufts: "#4a3325",
  skin: "#f8f9fc", collar: "#552583",
  build: "kid", jerseyNum: "0", buttons: "#552583",
};
const LUKA: Outfit = {
  jacket: "#00538c", pants: "#182b49", boots: "#f4f6fa",
  hat: "hair", hair: "#6b4c35", hairTufts: "#6b4c35",
  skin: "#f8f9fc", beard: "#6b4c35", collar: "#ffffff",
  build: "adult", belly: 1.06, jerseyNum: "77", buttons: "#ffffff",
};
const JAYLEN: Outfit = {
  jacket: "#007a33", pants: "#005a24", boots: "#f4f6fa",
  hat: "hair", hair: "#211b19", hairTufts: "#211b19",
  skin: "#f8f9fc", beard: "#211b19", collar: "#ffffff",
  build: "adult", jerseyNum: "7", buttons: "#ffffff",
};
const OPP_COACH: Outfit = {
  jacket: "#b81b24", pants: "#202430", boots: "#151720",
  hat: "hair", hair: "#3d332d", hairTufts: "#3d332d",
  skin: "#f8f9fc", collar: "#ffffff", plaid: "#91131a",
  build: "stout", belly: 1.14, headset: true, buttons: "#ffffff",
};
const OPP_PLAYER: Outfit = {
  jacket: "#c9202b", pants: "#e2e6f0", boots: "#181a24",
  hat: "hair", hair: "#261f1c", hairTufts: "#261f1c",
  skin: "#f8f9fc", collar: "#ffffff",
  build: "adult", jerseyNum: "12", buttons: "#ffffff",
};
const REF_OUTFIT: Outfit = {
  jacket: "#f4f5f7", pants: "#1a1c24", boots: "#14161e",
  hat: "cap", cap: "#14161e", capPanel: "#ffffff", hairTufts: "#4a382c",
  skin: "#f8f9fc", build: "adult", belly: 1.07, stripes: true,
};
const FAN_BASE: Outfit = {
  jacket: "#3867d6", pants: "#2b3242", boots: "#1e222d",
  hat: "cap", cap: "#e2453c", capPanel: "#ffffff", hairTufts: "#3b2c23",
  skin: "#f8f9fc", collar: "#ffffff", build: "adult",
};
const BILLIONAIRE: Outfit = {
  jacket: "#1c2230", pants: "#151924", boots: "#0e1018",
  hat: "tophat", skin: "#f8f9fc", collar: "#ffffff", bowtie: true,
  moustache: "#4a3e38", build: "stout", belly: 1.12, buttons: "#f2c12e",
};
const INTERN: Outfit = {
  jacket: "#20bf6b", pants: "#384256", boots: "#181a24",
  hat: "hair", hair: "#4a3325", hairTufts: "#4a3325",
  skin: "#f8f9fc", collar: "#ffffff", lanyard: true, build: "kid",
};

const blendExpr = (from: Expr, to: Expr, f: number, f0: number, dur = 6): Expr | ExprBlend =>
  f < f0 ? from : f >= f0 + dur ? to : { from, to, t: clamp01((f - f0) / dur) };

const turnAt = (from: number, to: number, f: number, f0: number, dur: number) => {
  const u = clamp01((f - f0) / dur);
  const s = u * u * (3 - 2 * u);
  return q(from + (to - from) * s, 24);
};

type CastPlace = {
  okey: string; outfit: Outfit; x: number; y: number; z: number; scale: number;
  roll?: number; mirror?: boolean; fo: FrontOpts; shadow?: boolean;
};
type FxItem = {
  key: string; cw: number; ch: number; draw: (p: Pen) => void;
  x: number; y: number; z: number; w: number; h: number; flat?: boolean; rot?: number; soft?: boolean;
};

const addShadow = (fx: FxItem[], x: number, y: number, z: number, light: "day" | "golden" | "night", sc = 1) => {
  const hl = Math.hypot(SUN.x, SUN.z) || 1, ox = -SUN.x / hl, oz = -SUN.z / hl, rot = Math.atan2(-ox, -oz);
  const cc = hexOf(light === "night" ? [0.22, 0.24, 0.38] : [0.32, 0.30, 0.48], 0.90);
  fx.push({ key: `blob|contact|${cc}`, cw: 128, ch: 128, draw: (p) => fxContact(p, cc), x, y: y + 0.018, z, w: 0.56 * sc, h: 0.42 * sc, flat: true, rot });
};

const addSparks = (fx: FxItem[], f: number, f0: number, at: V3, size = 1.15) => {
  const u = (f - f0) / 13;
  if (u < 0 || u >= 1) return;
  fx.push({ key: `sparks|${q(u, 24)}`, cw: 300, ch: 300, draw: (p) => fxSparks(p, q(u, 24)), x: at[0], y: at[1], z: at[2], w: size, h: size });
};

const addDust = (fx: FxItem[], f: number, f0: number, at: V3, size = 0.95) => {
  const u = (f - f0) / 15;
  if (u < 0 || u >= 1) return;
  fx.push({ key: `dust|${q(u, 20)}`, cw: 240, ch: 240, draw: (p) => fxDust(p, q(u, 20)), x: at[0], y: at[1], z: at[2], w: size, h: size, soft: true });
};

const addZzz = (fx: FxItem[], f: number, at: V3, size = 0.72) => {
  const u = q(((f % 48) / 48), 16);
  fx.push({ key: `zzz|${u}`, cw: 240, ch: 240, draw: (p) => fxZzz(p, u), x: at[0], y: at[1], z: at[2], w: size, h: size, soft: true });
};

const addDollar = (fx: FxItem[], f: number, at: V3, size = 0.78) => {
  const u = q(((f % 36) / 36), 16);
  fx.push({ key: `dollar|${u}`, cw: 240, ch: 240, draw: (p) => fxDollar(p, u), x: at[0], y: at[1], z: at[2], w: size, h: size, soft: true });
};

const blinkAt = (f: number, seed: number) => {
  const period = 52 + (seed % 17);
  const phase = (f + seed * 11) % period;
  return phase < 4;
};

const idleBob = (f: number, seed: number) =>
  Math.round(((Math.sin((f / FPS) * 3.2 + seed) * 0.5 + 0.5) * 0.014) * 200) / 200;

const neckTiltAt = (f: number, seed: number) => {
  const t = f / FPS;
  return q(Math.sin(t * 1.45 + seed * 1.7) * 2.1 + Math.sin(t * 2.65 + seed * 0.9) * 0.9, 4);
};

const neckYawAt = (f: number, seed: number) => {
  const t = f / FPS;
  return q(Math.sin(t * 1.15 + seed * 2.3) * 0.09, 16);
};

const eyeLookAt = (f: number, seed: number, facing: number) => {
  const step = Math.floor((f + seed * 19) / (38 + (seed % 15)));
  const r = Math.abs(Math.sin(step * 127.1 + seed * 311.7) * 43758.5453) % 1;
  const base = facing ? facing * 0.55 : 0;
  const dart = r < 0.45 ? base : r < 0.72 ? base + (facing ? -0.55 : 0.65) : r < 0.90 ? -base : (facing ? facing * 0.95 : -0.65);
  return q(Math.max(-1, Math.min(1, dart)), 8);
};

// ---------------- cast factory ----------------
export const createCast = (root: THREE.Group) => {
  const pool = new Pool();
  const actors: Actor[] = [];
  const fxs: Fx[] = [];
  const getActor = (i: number) => { while (actors.length <= i) actors.push(new Actor(root)); return actors[i]; };
  const getFx = (i: number) => { while (fxs.length <= i) fxs.push(new Fx(root)); return fxs[i]; };

  const update = (id: number, f: number, cam: THREE.PerspectiveCamera) => {
    const t = f / FPS;
    const shotLight = SHOTS[id - 1]?.light ?? "day";
    cam.updateMatrixWorld();
    cam.getWorldDirection(camFwd);
    camRight.crossVectors(camFwd, cam.up).normalize();

    let sunLight: THREE.DirectionalLight | null = null;
    root.traverse((o) => { if (!sunLight && o instanceof THREE.DirectionalLight && o.castShadow) sunLight = o; });
    if (sunLight) SUN.copy((sunLight as THREE.DirectionalLight).position).sub((sunLight as THREE.DirectionalLight).target.position).normalize();

    const light2D = (mirror: boolean) => {
      const sx = SUN.dot(camRight) * (mirror ? -1 : 1), sy = -SUN.y;
      return Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) * (Math.PI / 4);
    };

    const chars: CastPlace[] = [];
    const fxList: FxItem[] = [];
    const talking = speechOpenAt(f);

    // ---- Beat 1: Hook (0..212) — 3-beat acting: bored -> neon shock -> $500K briefcase slam & open ----
    if (f < 212) {
      const bc = briefcaseAt(f);
      const lebronExpr =
        f < 120
          ? "deadpan"
          : f < 164
          ? blendExpr("deadpan", "shock", f, 120, 5)
          : blendExpr("shock", "grin", f, 166, 6);
      const lebronPose = f < 120 ? undefined : f < 164 ? ("guard" as const) : ("victory" as const);
      const rookieExpr =
        f < 120
          ? "neutral"
          : f < 178
          ? blendExpr("neutral", "shock", f, 120, 5)
          : blendExpr("shock", "laugh", f, 178, 6);
      const rookiePose = f < 164 ? undefined : ("guard" as const);
      chars.push({
        okey: "hook_lebron", outfit: LEBRON, x: -0.74, y: 0.025, z: 0.25, scale: 1.02, shadow: true,
        fo: {
          mode: "stand",
          pose: lebronPose,
          expr: lebronExpr,
          facing: 1,
          headYaw: f >= 164 ? turnAt(0.55, 0.22, f, 164, 8) : undefined,
          tilt: f < 120 ? -3 : 0,
          seed: 11,
        },
      });
      chars.push({
        okey: "hook_rookie", outfit: ROOKIE, x: 0.74, y: 0.025, z: 0.25, scale: 0.98, shadow: true,
        fo: {
          mode: "stand",
          pose: rookiePose,
          expr: rookieExpr,
          facing: -1,
          headYaw: f >= 164 ? turnAt(-0.55, -0.25, f, 164, 8) : undefined,
          seed: 12,
        },
      });
      if (f >= 164) {
        addSparks(fxList, f, 164, [0.0, 0.36, 0.25], 0.85);
        addDust(fxList, f, 164, [-0.28, 0.12, 0.25], 0.75);
        addDust(fxList, f, 164, [0.28, 0.12, 0.25], 0.75);
      }
      void bc;
    }

    // ---- Beat 2a: Sleepy November Wide Court (212..288) — drowsy players strolling/yawning/dozing on empty hardwood ----
    if (f >= 212 && f < 288) {
      const drift = (f - 212) / 76;
      chars.push({
        okey: "wide_sleepy_1", outfit: OPP_PLAYER, x: -1.45 + drift * 0.45, y: 0.025, z: -2.4, scale: 1.0, shadow: true,
        fo: { mode: "stroll", phase: q((t * 0.45) % 1, 16), expr: "exhausted", facing: 1, tilt: 4, seed: 18 },
      });
      chars.push({
        okey: "wide_sleepy_2", outfit: JAYLEN, x: 1.35 - drift * 0.35, y: 0.025, z: -1.35, scale: 1.0, shadow: true,
        fo: { mode: "stand", expr: "deadpan", facing: -1, tilt: -5, seed: 19 },
      });
      chars.push({
        okey: "wide_sleepy_3", outfit: ROOKIE, x: -0.25, y: 0.025, z: 0.65, scale: 0.96, shadow: true,
        fo: { mode: "stand", expr: "exhausted", blink: true, facing: 0, tilt: 6, seed: 20 },
      });
      addZzz(fxList, f, [-0.05, 1.95, 0.65], 0.68);
    }

    // ---- Beat 2: Sleepy November Bench (210..392) & NBA Cup Trophy Launch (388..560) ----
    if (f >= 210 && f < 392) {
      const [BX, , BZ] = BENCH_ORIGIN;
      chars.push({
        okey: "bench_star", outfit: LEBRON, x: BX + 0.02, y: 0.04, z: BZ + 0.05, scale: 1.0, shadow: true,
        fo: { mode: "sit", expr: "deadpan", facing: -1, tilt: -4, seed: 21 },
      });
      chars.push({
        okey: "bench_mate", outfit: LUKA, x: BX + 0.02, y: 0.04, z: BZ + 0.95, scale: 0.98, shadow: true,
        fo: { mode: "sit", expr: "exhausted", blink: true, facing: -1, tilt: 7, seed: 22 },
      });
      if (f >= 280) {
        addZzz(fxList, f, [BX + 0.12, 1.95, BZ + 1.15], 0.65);
      }
    }
    if (f >= 460 && f < 535) {
      const hop = Math.abs(Math.sin(t * 5.5)) * 0.05;
      chars.push({
        okey: "launch_lebron", outfit: LEBRON, x: -0.92, y: 0.025 + hop, z: -0.55, scale: 1.02, shadow: true,
        fo: { mode: "stand", pose: "victory", expr: "grin", facing: 1, headYaw: q(0.35 + Math.sin(t * 3.5) * 0.2, 16), seed: 25 },
      });
      chars.push({
        okey: "launch_luka", outfit: LUKA, x: 0.92, y: 0.025 + hop, z: -0.55, scale: 1.02, shadow: true,
        fo: { mode: "stand", pose: "victory", expr: "grin", facing: -1, headYaw: q(-0.35 - Math.sin(t * 3.5) * 0.2, 16), seed: 26 },
      });
    } else if (f >= 388 && f < 460) {
      chars.push({
        okey: "launch_lebron", outfit: LEBRON, x: -0.92, y: 0.025, z: -0.55, scale: 1.02, shadow: true,
        fo: { mode: "stand", pose: "victory", expr: "grin", facing: 1, seed: 25 },
      });
      chars.push({
        okey: "launch_luka", outfit: LUKA, x: 0.92, y: 0.025, z: -0.55, scale: 1.02, shadow: true,
        fo: { mode: "stand", pose: "victory", expr: "grin", facing: -1, seed: 26 },
      });
      if (f >= 408 && f < 425) {
        addSparks(fxList, f, 408, [0.0, 1.45, -0.95], 1.15);
      }
    }

    // ---- Beat 3: Escalation 1 — Blinding Neon, Skater Slip & Lost Orange Ball (535..756) ----
    if (f >= 535 && f < 660) {
      const u = clamp01((f - 605) / 52);
      const sx = -0.85 + u * 1.75;
      const slipRoll = f >= 605 ? Math.sin(u * Math.PI) * 0.45 : 0;
      const lukaExpr = f < 576 ? "neutral" : f < 605 ? blendExpr("neutral", "shock", f, 576, 5) : "shock";
      chars.push({
        okey: "slip_luka", outfit: LUKA, x: sx, y: 0.025 + Math.sin(u * Math.PI) * 0.08, z: -0.25, scale: 1.04,
        roll: slipRoll, shadow: true,
        fo: { mode: f >= 608 ? "fall" : "stand", expr: lukaExpr, facing: 1, seed: 31 },
      });
      chars.push({
        okey: "slip_jaylen", outfit: JAYLEN, x: 0.88, y: 0.025, z: -0.45, scale: 1.0, shadow: true,
        fo: { mode: "stand", pose: "guard", expr: "nervous", facing: -1, seed: 32 },
      });
      addDust(fxList, f, 616, [sx - 0.35, 0.15, -0.25], 1.1);
      addDust(fxList, f, 632, [sx - 0.1, 0.15, -0.25], 1.05);
    }
    if (f >= 660 && f < 756) {
      // Bird's-eye overhead over RED neon wing: squinting & scanning left/right for orange basketball camouflaged on neon red floor
      const scan = q(Math.sin(t * 4.8) * 0.55, 8);
      chars.push({
        okey: "bird_luka", outfit: LUKA, x: -4.05, y: 0.025, z: -0.15, scale: 1.0, shadow: true,
        fo: { mode: "stand", pose: "guard", expr: "nervous", facing: 1, headYaw: scan, headTilt: 6, seed: 33 },
      });
      chars.push({
        okey: "bird_jaylen", outfit: JAYLEN, x: -2.45, y: 0.025, z: -0.15, scale: 1.0, shadow: true,
        fo: { mode: "stand", pose: "guard", expr: "nervous", facing: -1, headYaw: -scan, headTilt: -6, seed: 34 },
      });

    }

    // ---- Beat 4: Escalation 2 — $500,000 Shrug vs. Rookie 2x Pay & Superstar Dive (756..995) ----
    if (f >= 756 && f < 932) {
      chars.push({
        okey: "b4_lebron", outfit: LEBRON, x: -0.78, y: 0.025, z: 0.1, scale: 1.05, shadow: true,
        fo: { mode: "stand", pose: "default", expr: "deadpan", facing: 1, seed: 41 },
      });
      chars.push({
        okey: "b4_rookie", outfit: ROOKIE, x: 0.78, y: 0.025, z: 0.05, scale: 1.02, shadow: true,
        fo: {
          mode: "stand",
          pose: f >= 868 ? "victory" : undefined,
          expr: blendExpr("shock", "laugh", f, 868, 6),
          facing: -1,
          seed: 42,
        },
      });
      if (f >= 868) {
        addDollar(fxList, f, [0.78, 1.58, 0.15], 0.72);
      }
    }
    if (f >= 932 && f < 995) {
      const du = clamp01((f - 932) / 42);
      const dx = -0.75 + du * 0.95;
      const dy = 0.025 + Math.sin(du * Math.PI) * 0.42;
      chars.push({
        okey: "b4_cheer_rookie", outfit: ROOKIE, x: -1.15, y: 0.025, z: -0.65, scale: 0.96, shadow: true,
        fo: { mode: "stand", pose: "victory", expr: "laugh", facing: 1, seed: 44 },
      });
      chars.push({
        okey: "b4_dive_lebron", outfit: LEBRON, x: dx, y: dy, z: 0.45, scale: 1.05,
        roll: -1.12 * clamp01((f - 932) / 14), shadow: true,
        fo: { mode: "fall", expr: "stern", facing: 1, seed: 43 },
      });
      addDust(fxList, f, 953, [dx + 0.35, 0.2, 0.45], 1.25);
      addSparks(fxList, f, 953, [dx + 0.45, 0.45, 0.45], 1.15);
    }

    // ---- Beat 5: Escalation 3 (Snap) — Up 30 2-Hand Dunk (995..1145) & Sideline Shoving (1130..1200) ----
    if (f >= 995 && f < 1145) {
      const ds = dunkStateAt(f);
      chars.push({
        okey: "dunk_jaylen", outfit: JAYLEN, x: 0.44, y: ds.jaylenY, z: -5.44, scale: 1.04, shadow: true,
        fo: {
          mode: "stand",
          pose: f >= 1085 ? "dunk" : "guard",
          punch: q(ds.punch, 24),
          tilt: f >= 1110 && f <= 1128 ? -10 : 0,
          expr: f >= 1110 ? "stern" : "grin",
          facing: -1,
          seed: 51,
        },
      });
      chars.push({
        okey: "dunk_def", outfit: OPP_PLAYER, x: -0.68, y: 0.025, z: -5.20, scale: 1.02, shadow: true,
        fo: { mode: "stand", pose: "guard", expr: "shock", facing: 1, seed: 52 },
      });
      if (f >= 1119) {
        addSparks(fxList, f, 1119, [0, 2.46, -5.60], 0.95);
      }
    }
    if (f >= 1125 && f < 1205) {
      const [BX, , BZ] = BENCH_ORIGIN;
      const shove = Math.sin(clamp01((f - 1148) / 28) * Math.PI * 2) * 0.16;
      chars.push({
        okey: "shove_coach", outfit: OPP_COACH, x: BX - 0.42, y: 0.025, z: BZ - 0.58 + shove, scale: 1.04, shadow: true,
        fo: {
          mode: "stand", pose: "signal", phase: q((t * 2.4) % 1, 16), expr: talking ? "shock" : "stern", facing: 1,
          headTilt: talking ? 3 : -2, seed: 55,
        },
      });
      chars.push({
        okey: "shove_ref", outfit: REF_OUTFIT, x: BX - 0.72, y: 0.025, z: BZ + 0.18, scale: 1.0, shadow: true,
        fo: { mode: "stand", pose: "count", expr: "whistle", facing: 0, seed: 56 },
      });
      chars.push({
        okey: "shove_player", outfit: OPP_PLAYER, x: BX - 0.42, y: 0.025, z: BZ + 0.92 - shove, scale: 1.02, shadow: true,
        fo: { mode: "stand", pose: "punchL", punch: q(Math.abs(Math.sin(t * 6)), 12), expr: "stern", facing: -1, seed: 57 },
      });
      const steamU = ((f - 1145) % 24) / 24;
      if (f >= 1145) {
        fxList.push({
          key: `steam|${q(steamU, 12)}`, cw: 240, ch: 240, draw: (p) => fxSteam(p, q(steamU, 12)),
          x: BX - 0.52, y: 2.15, z: BZ - 0.65 + shove, w: 0.85, h: 0.85, soft: true,
        });
      }
    }

    // ---- Beat 6: VIP Lounge Fans Wake Up -> Put On Sunglasses (1190..1372) ----
    if (f >= 1190 && f < 1372) {
      const [LX, , LZ] = LOUNGE_ORIGIN;
      const shadesOn = f >= 1298;
      const dropVal = f < 1298 ? -1.8 : q(-1.8 * (1 - clamp01((f - 1298) / 7)), 12);
      for (let i = 0; i < 3; i++) {
        const capCols = ["#e2453c", "#2b6cb0", "#19a95c"];
        const fanOut: Outfit = {
          ...FAN_BASE,
          jacket: ["#3867d6", "#7b5ac9", "#d97706"][i],
          cap: capCols[i],
          sunglasses: shadesOn,
          sunglassesDrop: shadesOn ? dropVal : undefined,
        };
        const fanExpr: Expr | ExprBlend =
          f >= 1305
            ? "deadpan"
            : f < 1218
            ? "exhausted"
            : f < 1230
            ? blendExpr("exhausted", "shock", f, 1218, 6)
            : blendExpr("shock", "grin", f, 1230, 8);
        chars.push({
          okey: `vip_fan_${i}`, outfit: fanOut, x: LX - 0.62 + i * 0.62, y: 0.045, z: LZ + 0.31, scale: 0.92, shadow: true,
          fo: {
            mode: "sit",
            expr: fanExpr,
            facing: 0,
            seed: 61 + i,
          },
        });
      }
      if (f >= 1305) {
        addSparks(fxList, f, 1305, [LX + 0.08, 1.24, LZ + 0.32], 0.34);
      }
    }

    // ---- Beat 7: Monopoly on an Ice Rink Diorama (1362..1522) ----
    if (f >= 1362 && f < 1522) {
      const [IX, , IZ] = ICE_ORIGIN;
      const slip = Math.sin(t * 5.6) * 0.22;
      const lunge = q(Math.abs(Math.sin(t * 6.2)), 12);
      chars.push({
        okey: "ice_bill_1",
        outfit: { ...BILLIONAIRE, jacket: "#28467a", pants: "#1e2e4a" },
        x: IX - 0.68 + slip, y: 0.87 + Math.abs(slip) * 0.14, z: IZ + 0.06, scale: 0.62,
        roll: slip * 1.15, shadow: true,
        fo: { mode: "stand", pose: "punchL", punch: lunge, expr: "stern", facing: 1, seed: 71 },
      });
      chars.push({
        okey: "ice_bill_2",
        outfit: { ...BILLIONAIRE, jacket: "#8a223b", pants: "#4a1828" },
        x: IX - 0.06 - slip, y: 0.87 + Math.abs(slip) * 0.14, z: IZ + 0.06, scale: 0.62,
        roll: -slip * 1.15, shadow: true,
        fo: { mode: "stand", pose: "punchL", punch: q(1 - lunge, 12), expr: "stern", facing: -1, seed: 72 },
      });
      chars.push({
        okey: "ice_intern", outfit: INTERN, x: IX + 0.78, y: 0.87, z: IZ + 0.14, scale: 0.58, shadow: true,
        fo: { mode: "stand", pose: "victory", expr: "laugh", facing: -1, seed: 73 },
      });
      for (const df0 of [1374, 1406, 1438, 1470, 1500]) {
        addDust(fxList, f, df0, [IX - 0.36, 0.96, IZ + 0.12], 0.72);
      }
    }

    // ---- Beat 8: Consequence (Luka & Jaylen Complain -> Toned Wood) + Las Vegas Bonus Check (1512..1782) ----
    if (f >= 1512 && f < 1650) {
      const toned = f >= 1594;
      chars.push({
        okey: "comp_luka", outfit: LUKA, x: -0.76, y: 0.025, z: -0.55, scale: 1.02, shadow: true,
        fo: {
          mode: "stand",
          pose: toned ? "default" : "signal",
          phase: toned ? undefined : q((t * 2.2) % 1, 16),
          expr: !toned ? (talking ? "shock" : "stern") : blendExpr("stern", "relief", f, 1594, 6),
          facing: 1,
          headYaw: turnAt(0.45, 0.1, f, 1594, 16),
          seed: 81,
        },
      });
      chars.push({
        okey: "comp_jaylen", outfit: JAYLEN, x: 0.76, y: 0.025, z: -0.55, scale: 1.02, shadow: true,
        fo: {
          mode: "stand",
          pose: toned ? "victory" : "guard",
          tilt: toned ? 0 : 5,
          expr: !toned ? (talking ? "nervous" : "stern") : blendExpr("stern", "smile", f, 1594, 6),
          facing: -1,
          headYaw: turnAt(-0.45, -0.1, f, 1594, 16),
          seed: 82,
        },
      });
      if (toned) {
        addSparks(fxList, f, 1594, [0.0, 0.45, -0.35], 1.35);
      }
    }
    if (f >= 1640) {
      const [VX, , VZ] = VEGAS_ORIGIN;
      const hustle = Math.sin(t * 5.2) * 0.07;
      chars.push({
        okey: "vegas_lebron", outfit: LEBRON, x: VX - 0.84 + hustle, y: 0.38, z: VZ + 0.45, scale: 0.84,
        roll: 0.07, shadow: true,
        fo: {
          mode: "stand", pose: "punchL", punch: q(0.5 + 0.5 * Math.sin(t * 6.0), 12), expr: "grin", facing: 1,
          yaw: turnAt(0.45, 0.15, f, 1715, 25), headYaw: turnAt(0.55, 0.15, f, 1715, 25), seed: 91,
        },
      });
      chars.push({
        okey: "vegas_rookie", outfit: ROOKIE, x: VX, y: 0.38 + Math.abs(Math.sin(t * 4.5)) * 0.04, z: VZ + 0.62, scale: 0.78, shadow: true,
        fo: { mode: "stand", pose: "victory", expr: "laugh", facing: 0, seed: 92 },
      });
      chars.push({
        okey: "vegas_luka", outfit: LUKA, x: VX + 0.84 - hustle, y: 0.38, z: VZ + 0.45, scale: 0.84,
        roll: -0.07, shadow: true,
        fo: {
          mode: "stand", pose: "guard", expr: "grin", facing: -1,
          yaw: turnAt(-0.45, -0.15, f, 1715, 25), headYaw: turnAt(-0.55, -0.15, f, 1715, 25), seed: 93,
        },
      });
      if (f >= 1758) {
        addSparks(fxList, f, 1758, [VX, 2.25, VZ - 0.15], 1.6);
      }
    }

    // ---------------- Render Actor Pool & FX Cards ----------------
    for (let i = 0; i < chars.length; i++) {
      const c = chars[i], a = getActor(i);
      const seed = c.fo.seed ?? i;
      const bob = idleBob(f, seed);
      a.mesh.visible = true;
      a.mesh.castShadow = !!c.shadow;
      a.mesh.position.set(c.x, c.y + bob, c.z);
      a.mesh.scale.set((c.mirror ? -1 : 1) * c.scale, c.scale, c.scale);
      tmp.set(cam.position.x, c.y, cam.position.z);
      a.mesh.lookAt(tmp);
      a.mesh.rotation.z = c.roll ?? 0;

      const d = cam.position.distanceTo(a.mesh.position);
      const [cw, ch, k] = tier(d);
      const light = light2D(!!c.mirror);
      const blink = c.fo.blink ?? blinkAt(f, seed);
      const headTilt = q((c.fo.headTilt ?? 0) + neckTiltAt(f, seed), 4);
      const baseHy = c.fo.headYaw ?? (c.fo.facing ?? 0) * 0.65;
      const headYaw = q(Math.max(-1, Math.min(1, baseHy + neckYawAt(f, seed))), 16);
      const look = c.fo.look ?? eyeLookAt(f, seed, c.fo.facing ?? 0);
      const fo: FrontOpts = { ...c.fo, blink, light, headTilt, headYaw, look };
      const key = `f|${c.okey}|${JSON.stringify({ ...c.outfit, sunglassesDrop: c.outfit.sunglassesDrop })}|${exprKey(fo.expr)}|${fkey({ ...fo, expr: undefined })}`;
      a.r = pool.req(key, cw, ch, k, (p) => bodyFront(p, c.outfit, fo));
      if (c.shadow) addShadow(fxList, c.x, c.y, c.z, shotLight, c.scale);
    }
    for (let i = chars.length; i < actors.length; i++) actors[i].mesh.visible = false;

    for (let i = 0; i < fxList.length; i++) {
      const fx = fxList[i], m = getFx(i);
      m.mesh.visible = true;
      m.use(!!fx.soft);
      m.mesh.position.set(fx.x, fx.y, fx.z);
      m.mesh.scale.set(fx.w, fx.h, 1);
      if (fx.flat) m.mesh.rotation.set(-Math.PI / 2, 0, fx.rot ?? 0);
      else m.mesh.quaternion.copy(cam.quaternion);
      m.r = pool.req(fx.key, fx.cw, fx.ch, 1, fx.draw);
    }
    for (let i = fxList.length; i < fxs.length; i++) fxs[i].mesh.visible = false;

    pool.flush();
    for (let i = 0; i < chars.length; i++) actors[i].bind();
    for (let i = fxList.length; i < fxs.length; i++) { void i; }
    for (let i = 0; i < fxList.length; i++) fxs[i].bind();
  };

  return { update };
};
