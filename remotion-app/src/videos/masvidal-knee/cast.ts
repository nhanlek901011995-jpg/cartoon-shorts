// 2D bean-head cast & reactive FX cards on the NOINK layer for "MasvidalKneeShort".
import * as THREE from "three";
import {
  Pen, bodyFront, fxSparks, fxDust, fxStars, fxContact,
  Outfit, FrontOpts, Expr, ExprBlend, exprKey,
} from "./toon";
import { FPS, MAT_Y, GYM_ORIGIN, DOOR_ORIGIN, V3, clamp01, easeOut, lightKeyAt } from "./story";
import { NOINK } from "./ink";
import { cardShade, blobMaterial, CARD_K } from "./cardshade";
import wordsData from "./words.json";

const WORDS = wordsData.words as { w: string; s: number; e: number }[];
const speakingAt = (f: number) => {
  const t = f / FPS;
  for (let i = 0; i < WORDS.length; i++) {
    const w = WORDS[i];
    if (t >= w.s && t <= w.e) return true;
  }
  return false;
};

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

const fxBadge = (p: Pen, text: string, bg: string, fg: string) => {
  const g = p.g;
  g.clearRect(0, 0, 512, 160);
  g.fillStyle = bg;
  g.strokeStyle = "#181a24";
  g.lineWidth = 12;
  g.beginPath();
  g.roundRect(16, 16, 480, 128, 22);
  g.fill();
  g.stroke();
  g.fillStyle = fg;
  const fontSize = Math.min(44, Math.floor(420 / Math.max(1, text.length * 0.58)));
  g.font = `900 ${fontSize}px system-ui, sans-serif`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(text, 256, 82);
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

// ---------------- character outfits ----------------
const MASVIDAL: Outfit = {
  jacket: "#181a24", pants: "#181a24", boots: "#f4d2bc",
  hat: "hair", hair: "#1e1a22", beard: "#1e1a22",
  skin: "#f8f9fc", shirtless: true, trunks: "#181a24", trunksTrim: "#facc15",
  gloves: "#1a1d26", build: "adult",
};
const ASKREN: Outfit = {
  jacket: "#1d56b8", pants: "#1d56b8", boots: "#f4d2bc",
  hat: "hair", hair: "#6e4e35",
  skin: "#f8f9fc", shirtless: true, trunks: "#1d56b8", trunksTrim: "#ffffff",
  gloves: "#1a1d26", build: "adult", belly: 1.07,
};
const REF_HERZOG: Outfit = {
  jacket: "#1c202c", pants: "#14161e", boots: "#11131a",
  hat: "hair", hair: "#2b221e", collar: "#3b4256",
  skin: "#f8f9fc", build: "adult", buttons: "#3b4256",
};
const COACH_BROWN: Outfit = {
  jacket: "#c82333", pants: "#1f2430", boots: "#181a22",
  hat: "cap", cap: "#181a24", capPanel: "#dc2626", hairTufts: "#3a2c24",
  collar: "#ffffff", skin: "#f8f9fc", build: "stout", belly: 1.10, buttons: "#ffffff",
};
const RUNNER: Outfit = {
  jacket: "#0284c7", pants: "#1e293b", boots: "#f8fafc",
  hat: "cap", cap: "#0284c7", capPanel: "#facc15", hairTufts: "#3a2c24",
  collar: "#facc15", skin: "#f8f9fc", build: "adult", buttons: "#facc15",
};
const WRESTLER_BLUE: Outfit = {
  ...ASKREN, trunks: "#0369a1", hair: "#2b2320", belly: 1.04,
};
const WRESTLER_RED: Outfit = {
  ...MASVIDAL, beard: undefined, trunks: "#b91c1c", hair: "#3b2c24",
};
const RING_GIRL: Outfit = {
  jacket: "#181b24", pants: "#181b24", boots: "#181b24",
  hat: "longHair", hair: "#f0be49",
  skin: "#f8f9fc", ringGirl: true, build: "adult", belly: 0.86,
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
  fx.push({ key: `blob|contact|${cc}`, cw: 128, ch: 128, draw: (p) => fxContact(p, cc), x, y: y + 0.015, z, w: 0.58 * sc, h: 0.42 * sc, flat: true, rot });
};

const addSparks = (fx: FxItem[], f: number, f0: number, at: V3, size = 1.25) => {
  const u = (f - f0) / 14;
  if (u < 0 || u >= 1) return;
  fx.push({ key: `sparks|${q(u, 24)}`, cw: 300, ch: 300, draw: (p) => fxSparks(p, q(u, 24)), x: at[0], y: at[1], z: at[2], w: size, h: size });
};

const addDust = (fx: FxItem[], f: number, f0: number, at: V3, size = 0.85) => {
  const u = (f - f0) / 15;
  if (u < 0 || u >= 1) return;
  fx.push({ key: `dust|${q(u, 24)}`, cw: 260, ch: 200, draw: (p) => fxDust(p, q(u, 24)), x: at[0], y: at[1], z: at[2], w: size, h: size * 0.77, soft: true });
};

const blinkAt = (f: number, seed: number) => {
  const period = 52 + (seed % 17);
  const phase = (f + seed * 11) % period;
  return phase < 4;
};

const idleBob = (f: number, seed: number) =>
  Math.round(((Math.sin((f / FPS) * 3.2 + seed) * 0.5 + 0.5) * 0.012) * 200) / 200;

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

  const update = (_id: number, f: number, cam: THREE.PerspectiveCamera) => {
    const chars: CastPlace[] = [];
    const fxList: FxItem[] = [];
    const shotLight = lightKeyAt(f);

    camRight.setFromMatrixColumn(cam.matrixWorld, 0);
    camFwd.set(0, 0, -1).applyQuaternion(cam.quaternion);
    const light2D = (mirror: boolean) => {
      const rx = camRight.dot(SUN) * (mirror ? -1 : 1), ry = SUN.y;
      return (Math.atan2(rx, ry) * 180) / Math.PI;
    };

    const talk = speakingAt(f);

    // ---------------- Beat 1: Hook (0..185) — Masvidal Flying In From Right + 00:05 Clock + Ref Sprint ----------------
    if (f < 185) {
      const flyU = easeOut(clamp01(f / 54));
      const hover = Math.sin((f / FPS) * 6.0) * 0.02;
      const lungeX = 0.72 - 0.96 * flyU;
      const lungeY = MAT_Y + Math.sin(clamp01(f / 68) * Math.PI * 0.72) * 0.72 + hover;
      chars.push({
        okey: "masvidal", outfit: MASVIDAL,
        x: lungeX, y: lungeY, z: 0.10, scale: 0.96,
        fo: { expr: "stern", mode: "stand", pose: "flyingKnee", facing: -1, tilt: -18, seed: 11 },
        shadow: true,
      });
      chars.push({
        okey: "askren", outfit: ASKREN,
        x: -0.82, y: MAT_Y, z: 0.12, scale: 0.94,
        fo: { expr: f >= 54 ? "dazed" : "shock", mode: "stand", pose: "crouchDive", facing: 1, tilt: 18, seed: 22 },
        shadow: true,
      });
      // Referee Jason Herzog sprinting in ("two of them were just the referee running over")
      const refU = clamp01((f - 45) / 115);
      const refX = 2.35 - 1.65 * refU;
      chars.push({
        okey: "ref", outfit: REF_HERZOG,
        x: refX, y: MAT_Y, z: 0.32, scale: 0.96,
        fo: {
          expr: "shock", mode: "march", phase: (f / 12) % 1, lift: 75,
          pose: refU > 0.7 ? "signal" : "default", facing: -1, tilt: -8, seed: 33,
        },
        shadow: true,
      });
      addDust(fxList, f, 2, [1.22, MAT_Y + 0.16, 0.12], 0.95);
      addSparks(fxList, f, 54, [-0.52, MAT_Y + 1.05, 0.15], 1.45);
      addSparks(fxList, f, 166, [-0.52, MAT_Y + 1.05, 0.15], 1.45);
    }

    // ---------------- Beat 2: Setting & Askren 19-0 Trash Talk + Real Leg-Grab Takedown (185..425) ----------------
    if (f >= 185 && f < 425) {
      const isDive = f >= 368;
      const diveU = clamp01((f - 368) / 24);
      const grabU = clamp01((f - 390) / 22);
      const askX = isDive ? -1.45 + 0.76 * diveU : -1.45;
      const askY = isDive ? MAT_Y - 0.10 * diveU - 0.08 * grabU : MAT_Y;
      const askExpr: Expr | ExprBlend = isDive
        ? blendExpr("grin", "stern", f, 368, 6)
        : talk ? "laugh" : "grin";
      chars.push({
        okey: "askren", outfit: ASKREN,
        x: askX, y: askY, z: 0.28, scale: 0.96,
        roll: f >= 384 ? -0.16 * grabU : 0,
        fo: {
          expr: askExpr,
          mode: isDive && diveU < 0.95 ? "march" : "stand",
          phase: isDive ? (f / 14) % 1 : 0,
          pose: f >= 384 ? "legGrab" : isDive ? "crouchDive" : f >= 295 && f < 355 ? "victory" : "guard",
          facing: 1, tilt: f >= 384 ? 24 : isDive ? 20 : 0, seed: 22,
        },
        shadow: true,
      });
      if (f >= 355) {
        chars.push({
          okey: "rival_demo", outfit: WRESTLER_RED,
          x: -0.18, y: MAT_Y + 0.14 * grabU, z: 0.02, scale: 0.96,
          roll: -0.24 * grabU,
          fo: {
            expr: f >= 390 ? "shock" : "stern",
            mode: "stand",
            pose: f >= 390 ? "signal" : "guard",
            facing: -1, tilt: 0, seed: 64,
          },
          shadow: true,
        });
      }
      if (f >= 265 && f < 365) {
        fxList.push({
          key: "badge_19_0", cw: 512, ch: 160,
          draw: (p) => fxBadge(p, "19 - 0 UNDEFEATED", "#1d56b8", "#ffffff"),
          x: -1.45, y: MAT_Y + 2.38, z: 0.15, w: 1.75, h: 0.54,
        });
      }
      if (isDive) {
        addDust(fxList, f, 392, [-0.45, MAT_Y + 0.16, 0.16], 0.95);
      }
    }

    // ---------------- Beat 3: ATT Gym Secret Drill & Cage-Mesh Smirk (425..595) ----------------
    if (f >= 425 && f < 555) {
      const [GX, GY, GZ] = GYM_ORIGIN;
      const gymHit = f >= 494;
      const gymJump = f >= 474 && f < 514 ? Math.sin(clamp01((f - 474) / 40) * Math.PI) * 0.55 : 0;
      const gymX = f < 474 ? GX - 0.85 : f < 494 ? GX - 0.85 + 1.10 * clamp01((f - 474) / 20) : GX + 0.25;
      chars.push({
        okey: "coach", outfit: COACH_BROWN,
        x: GX - 1.35, y: GY + 0.04, z: GZ - 0.2, scale: 0.96,
        fo: { expr: talk ? "grin" : "smile", mode: "stand", pose: "count", facing: 1, seed: 44 },
        shadow: true,
      });
      chars.push({
        okey: "masvidal_gym", outfit: MASVIDAL,
        x: gymX, y: GY + 0.04 + gymJump, z: GZ + 0.05, scale: 0.96,
        fo: {
          expr: "stern",
          mode: f >= 474 ? "stand" : "march",
          phase: (f / 12) % 1,
          pose: f >= 474 ? "flyingKnee" : "guard",
          facing: 1, tilt: f >= 474 ? 16 : 8, seed: 12,
        },
        shadow: true,
      });
      if (gymHit) addSparks(fxList, f, 494, [GX + 0.52, GY + 1.08, GZ + 0.08], 1.25);
    }

    // Cage-mesh smirk Masvidal inside Octagon (500..595)
    if (f >= 500 && f < 595) {
      chars.push({
        okey: "masvidal", outfit: MASVIDAL,
        x: 1.90, y: MAT_Y, z: 0.25, scale: 0.96,
        fo: {
          expr: blendExpr("deadpan", "smile", f, 575, 6),
          mode: "stand", pose: "handsBehind",
          facing: -1, headYaw: turnAt(-0.35, -0.1, f, 535, 20), seed: 11,
        },
        shadow: true,
      });
    }

    // ---------------- Beat 4 & 5: Opening Bell, Ring Girl, Full Sprint, Duck & CRACK! (595..918) ----------------
    if (f >= 595 && f < 918) {
      // Ring Girl walking briskly across Octagon holding ROUND 1 sign at opening bell (595..640)
      if (f < 640) {
        const rgU = clamp01((f - 595) / 42);
        const rgX = -1.85 + 3.85 * rgU;
        chars.push({
          okey: "ring_girl", outfit: RING_GIRL,
          x: rgX, y: MAT_Y, z: 0.72, scale: 0.92,
          fo: { expr: "grin", mode: "stroll", phase: (f / 11) % 1, pose: "hold_sign", facing: 1, seed: 77 },
          shadow: true,
        });
        fxList.push({
          key: "sign_round1", cw: 512, ch: 160,
          draw: (p) => fxBadge(p, "ROUND 1", "#f8fafc", "#111827"),
          x: rgX, y: MAT_Y + 2.02, z: 0.75, w: 1.15, h: 0.42,
        });
      }

      // Masvidal trajectory: stands handsBehind (595..618) -> sprints (618..786) -> leaps airborne flyingKnee (786..821) -> lands & celebrates (821..918)
      let mx = 2.35;
      let my = MAT_Y;
      let mPose: FrontOpts["pose"] = "handsBehind";
      let mMode: FrontOpts["mode"] = "stand";
      let mTilt = 0;
      let mExpr: Expr | ExprBlend = "smile";

      if (f < 618) {
        mx = 2.35;
        mPose = "handsBehind";
        mExpr = blendExpr("smile", "stern", f, 610, 6);
      } else if (f < 786) {
        const u = clamp01((f - 618) / 168);
        mx = 2.35 - 2.00 * u;
        mMode = "march";
        mPose = "guard";
        mTilt = -16;
        mExpr = "stern";
        if (f % 10 === 0 && f > 625) addDust(fxList, f, f, [mx + 0.3, MAT_Y + 0.14, 0.12], 0.85);
      } else if (f < 821) {
        const u = clamp01((f - 786) / 35);
        mx = 0.35 - 0.55 * u;
        my = MAT_Y + Math.sin(u * Math.PI * 0.68) * 0.64;
        mPose = "flyingKnee";
        mTilt = -18;
        mExpr = "stern";
      } else {
        const landU = clamp01((f - 821) / 18);
        mx = -0.20 + 1.15 * landU;
        my = MAT_Y + Math.max(0, 0.56 * (1 - landU));
        mPose = f >= 855 ? "victory" : "guard";
        mExpr = blendExpr("stern", "grin", f, 850, 6);
      }

      const isSprint = f >= 618 && f < 786;
      chars.push({
        okey: "masvidal", outfit: MASVIDAL,
        x: mx, y: my, z: 0.10, scale: 0.96,
        fo: { expr: mExpr, mode: mMode, phase: (f / (isSprint ? 6.5 : 10)) % 1, lift: isSprint ? 115 : 80, pose: mPose, facing: -1, tilt: mTilt, seed: 11 },
        shadow: true,
      });

      // Askren trajectory: stands guard (595..710) -> ducks low forward (710..821) -> CRACK! freezes stiff (821..862) -> topples flat as a board (862..918)
      let ax = -2.10;
      let ay = MAT_Y;
      let aRoll = 0;
      let aPose: FrontOpts["pose"] = "guard";
      let aMode: FrontOpts["mode"] = "stand";
      let aTilt = 0;
      let aExpr: Expr | ExprBlend = "stern";

      if (f < 710) {
        const u = clamp01((f - 620) / 90);
        ax = -2.10 + 0.75 * u;
        aMode = f > 620 ? "stroll" : "stand";
        aPose = "guard";
      } else if (f < 821) {
        const u = clamp01((f - 710) / 111);
        ax = -1.45 + 0.65 * u;
        aPose = "crouchDive";
        aTilt = 20;
        aExpr = f >= 805 ? blendExpr("stern", "shock", f, 805, 6) : "stern";
      } else if (f < 862) {
        ax = -0.80;
        aPose = "mummy";
        aTilt = -6;
        aExpr = "dazed";
      } else {
        const fallU = clamp01((f - 862) / 18);
        ax = -0.80 - 0.05 * fallU;
        ay = MAT_Y + 0.42 * fallU;
        aRoll = (Math.PI / 2) * fallU * fallU;
        aPose = "mummy";
        aExpr = "xx";
      }

      chars.push({
        okey: "askren", outfit: ASKREN,
        x: ax, y: ay, z: 0.12, scale: 0.95, roll: aRoll,
        fo: { expr: aExpr, mode: aMode, phase: (f / 14) % 1, pose: aPose, facing: 1, tilt: aTilt, seed: 22 },
        shadow: true,
      });

      // Referee Jason Herzog diving in to stop the bout (821..918)
      if (f >= 821) {
        const ru = clamp01((f - 821) / 45);
        chars.push({
          okey: "ref", outfit: REF_HERZOG,
          x: 2.1 - 2.05 * ru, y: MAT_Y, z: -0.55, scale: 0.96,
          fo: { expr: "shock", mode: ru < 0.85 ? "march" : "stand", phase: (f / 11) % 1, pose: "signal", facing: -1, seed: 33 },
          shadow: true,
        });
      }

      if (f >= 821 && f < 862) {
        const su = ((f - 821) % 24) / 24;
        fxList.push({
          key: `stars|${q(su, 24)}`, cw: 240, ch: 140,
          draw: (p) => fxStars(p, q(su, 24)),
          x: ax, y: MAT_Y + 1.85, z: 0.15, w: 0.95, h: 0.55,
        });
      }
      addSparks(fxList, f, 821, [-0.50, MAT_Y + 1.05, 0.15], 1.55);
      addDust(fxList, f, 876, [-0.85, MAT_Y + 0.18, 0.15], 1.1);
    }

    // ---------------- Beat 6: Luckily / Unluckily — Record Book (918..1147) ----------------
    if (f >= 918 && f < 1147) {
      chars.push({
        okey: "askren", outfit: ASKREN,
        x: -0.85, y: MAT_Y + 0.42, z: 0.12, scale: 0.95, roll: Math.PI / 2,
        fo: { expr: "xx", mode: "stand", pose: "mummy", facing: 1, seed: 22 },
        shadow: true,
      });
      chars.push({
        okey: "masvidal", outfit: MASVIDAL,
        x: 1.05, y: MAT_Y, z: -0.25, scale: 0.96,
        fo: { expr: "grin", mode: "stand", pose: "victory", facing: -1, seed: 11 },
        shadow: true,
      });
      chars.push({
        okey: "ref", outfit: REF_HERZOG,
        x: -0.05, y: MAT_Y, z: -0.45, scale: 0.96,
        fo: { expr: "neutral", mode: "stand", pose: "count", facing: -1, seed: 33 },
        shadow: true,
      });
    }

    // ---------------- Beat 7: Analogy — Slamming Door Physics Diorama (1147..1285) ----------------
    if (f >= 1147 && f < 1285) {
      const [DX, DY, DZ] = DOOR_ORIGIN;
      const runU = clamp01((f - 1170) / 45);
      const hit = f >= 1215;
      const rx = hit ? DX - 0.18 - 0.28 * clamp01((f - 1215) / 14) : DX - 2.15 + 1.97 * runU;
      chars.push({
        okey: "runner", outfit: RUNNER,
        x: rx, y: DY + 0.05, z: DZ + 0.05, scale: 0.96,
        roll: hit && f >= 1230 ? -0.35 * clamp01((f - 1230) / 14) : 0,
        fo: {
          expr: hit ? "dazed" : "stern",
          mode: hit ? "stand" : "march",
          phase: (f / 10) % 1,
          lift: 75,
          pose: hit ? "mummy" : "guard",
          facing: 1,
          tilt: hit ? -10 : 12,
          seed: 55,
        },
        shadow: true,
      });
      addSparks(fxList, f, 1215, [DX + 0.25, DY + 1.15, DZ + 0.05], 1.5);
      if (hit) {
        const su = ((f - 1215) % 24) / 24;
        fxList.push({
          key: `stars|${q(su, 24)}`, cw: 240, ch: 140,
          draw: (p) => fxStars(p, q(su, 24)),
          x: rx, y: DY + 1.85, z: DZ + 0.05, w: 0.9, h: 0.52,
        });
        fxList.push({
          key: "badge_2x", cw: 512, ch: 160,
          draw: (p) => fxBadge(p, "2x HEAD-ON IMPACT!", "#dc2626", "#ffffff"),
          x: DX - 0.08, y: DY + 2.38, z: DZ + 0.95, w: 1.25, h: 0.40,
        });
      }
    }

    // ---------------- Beat 8: Vegas Lesson & Coda — Cautious Feinting & Probing Sparring (1285..1476) ----------------
    if (f >= 1285) {
      const cyc = ((f - 1285) % 48) / 48;
      // Blue wrestler feints forward with a probing jab (0.15..0.38) then snaps back cautiously
      const bFeint = cyc >= 0.15 && cyc <= 0.38
        ? Math.sin(((cyc - 0.15) / 0.23) * Math.PI)
        : 0;
      const bPose: FrontOpts["pose"] = bFeint > 0.35 ? "punchR" : "guard";
      // Red wrestler counter-feints on offset half-cycle (0.60..0.84)
      const rFeint = cyc >= 0.60 && cyc <= 0.84
        ? Math.sin(((cyc - 0.60) / 0.24) * Math.PI)
        : 0;
      const rPose: FrontOpts["pose"] = rFeint > 0.35 ? "punchL" : "guard";

      chars.push({
        okey: "wrestler_b", outfit: WRESTLER_BLUE,
        x: -0.90 + 0.34 * bFeint, y: MAT_Y, z: 0.15, scale: 0.95,
        fo: {
          expr: "nervous", mode: "stroll", phase: (f / 14) % 1,
          pose: bPose, facing: 1, tilt: 8 * bFeint, seed: 61,
        },
        shadow: true,
      });
      chars.push({
        okey: "wrestler_r", outfit: WRESTLER_RED,
        x: 0.90 - 0.34 * rFeint, y: MAT_Y, z: 0.15, scale: 0.95,
        fo: {
          expr: "stern", mode: "stroll", phase: ((f + 7) / 14) % 1,
          pose: rPose, facing: -1, tilt: -8 * rFeint, seed: 62,
        },
        shadow: true,
      });
      chars.push({
        okey: "ref", outfit: REF_HERZOG,
        x: 0.0, y: MAT_Y, z: -1.15, scale: 0.95,
        fo: { expr: "neutral", mode: "stand", pose: "default", facing: 0, seed: 33 },
        shadow: true,
      });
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
      const key = `f|${c.okey}|${exprKey(fo.expr)}|${fkey({ ...fo, expr: undefined })}`;
      a.r = pool.req(key, cw, ch, k, (p) => bodyFront(p, c.outfit, fo));
      if (c.shadow && (c.roll ?? 0) === 0) addShadow(fxList, c.x, c.y, c.z, shotLight, c.scale);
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
    for (let i = 0; i < fxList.length; i++) fxs[i].bind();
  };

  return { update };
};
