// Cast & 2D FX billboard staging for christmas-ban-short (2151 frames @ 30 fps).
// Characters are yaw-only 2D billboards on the NOINK layer shaded by cardShade(), with multiply contact blobs.
import * as THREE from "three";
import {
  Pen, bodyFront, bodySide, bodyRig,
  PURITAN, puritan, CONSTABLE, CLERK, cromwellSoldier, rioter, KING_CHARLES, COLONIAL_WORKER, MAGISTRATE, SHOPKEEPER,
  reveler, colonialFolk,
  fxNote, fxBurst, fxSplash, fxCreak, fxShadow, fxContact, fxSparks, fxDust, fxFiveShillings, fxSteam,
  Outfit, Expr, FrontOpts, SideOpts, RigDrawOpts, exprKey,
} from "./toon";
import { Pose3D, projectPose } from "./rig3d";
import { FPS, V3, smooth, clamp01, lightAtFrame } from "./story";
type BridgeState = unknown;
const SNAP = 34.62;
import { LightKey } from "./lights";
import { NOINK } from "./ink";
import { cardShade, blobMaterial, CARD_K } from "./cardshade";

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
export const SU_SWING = 2.3 / 1830;
const BODY = (() => { const g = new THREE.PlaneGeometry(600 * SU, 1000 * SU); g.translate(0, (975 - 500) * SU, 0); return g; })();
const CARD = new THREE.PlaneGeometry(1, 1);
const ROOTS = new Set<THREE.Object3D>();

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
    ROOTS.add(parent);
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

// ---------------- placements ----------------
export type Place = {
  key: string; draw: (p: Pen) => void; x: number; y: number; z: number;
  scale?: number; mirror?: boolean; yaw?: number; geo?: "body" | "swing"; roll?: number; size?: [number, number, number];
};
export type FxPlace = {
  key: string; cw: number; ch: number; draw: (p: Pen) => void; x: number; y: number; z: number;
  w: number; h: number; flat?: boolean; rot?: number; soft?: boolean;
};
export type CamInfo = { pos: THREE.Vector3; right: THREE.Vector3; sun?: THREE.Vector3 };
export type Stage = { places: Place[]; fx: FxPlace[] };

const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const q = (v: number, n = 120) => Math.round(v * n) / n;
const seedOf = (i: number) => ((i * 5 + 3) % 7) + 1;
const tier = (d: number): [number, number, number] =>
  d < 3.2 ? [1800, 3000, 3.0] : d < 6.5 ? [1080, 1800, 1.8] : d < 16 ? [480, 800, 0.8] : [240, 400, 0.4];

// ---------------- light ----------------
const SUN = new THREE.Vector3(0.5, 0.75, -0.4).normalize();
const tmp = new THREE.Vector3();
let LNAME: "day" | "golden" | "night" = "day";
const sunOf = (root: THREE.Object3D) => {
  let s: THREE.DirectionalLight | null = null;
  root.traverse((o) => { if (!s && o instanceof THREE.DirectionalLight && o.castShadow) s = o; });
  return s as THREE.DirectionalLight | null;
};
const findSun = (cam: CamInfo, out: THREE.Vector3) => {
  if (cam.sun) return out.copy(cam.sun).normalize();
  let best: THREE.DirectionalLight | null = null, err = Infinity;
  for (const r of ROOTS) {
    if (!r.parent) continue;
    const s = sunOf(r);
    if (!s) continue;
    const d = tmp.copy(s.target.position).sub(cam.pos), e = Math.abs(d.dot(cam.right)) / (d.length() || 1);
    if (e < err) { err = e; best = s; }
  }
  return best ? out.copy(best.position).sub(best.target.position).normalize() : out;
};
const light2D = (cam: CamInfo, mirror: boolean) => {
  const sx = SUN.dot(cam.right) * (mirror ? -1 : 1), sy = -SUN.y;
  return Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) * (Math.PI / 4);
};

const viewOf = (cam: CamInfo, x: number, z: number, dx: number, dz: number) => {
  const tx = cam.pos.x - x, tz = cam.pos.z - z, tl = Math.hypot(tx, tz) || 1;
  const dl = Math.hypot(dx, dz) || 1, ux = dx / dl, uz = dz / dl;
  const c = (tx * ux + tz * uz) / tl;
  return { side: c < 0.57, mirror: ux * cam.right.x + uz * cam.right.z < 0, fs: Math.round(Math.sqrt(Math.max(0, 1 - c * c)) * 20) / 20 };
};

// ---------------- blinks ----------------
const LID = [0.5, 1, 1, 0.5];
const lidAt = (t: number, i: number) => {
  const f = Math.round(t * FPS);
  let s = Math.round(-60 * hh(i, 9));
  for (let n = 0; s <= f && n < 400; n++) {
    const k = f - s;
    if (k >= 0 && k < 4) return LID[k];
    s += Math.round(15 + 54 * hh(i * 31 + n, 13));
  }
  return 0;
};
const fkey = (o: object) => JSON.stringify(o, (_k, v) => (typeof v === "number" ? q(v) : v));

type Who = { i: number; o: Outfit; okey: string };
const person = (cam: CamInfo, who: Who, x: number, y: number, z: number, view: { side: boolean; mirror: boolean }, fo: FrontOpts, so: SideOpts, scale = 1): Place => {
  const d = cam.pos.distanceTo(tmp.set(x, y + 1.2, z)) / scale;
  const [w, h, k] = tier(d);
  const mirror = view.side && view.mirror, light = light2D(cam, mirror), seed = seedOf(who.i);
  const f2: FrontOpts = { ...fo, light, seed }, s2: SideOpts = { ...so, light, seed };
  const key = view.side ? `S|${who.okey}|${fkey(s2)}` : `F|${who.okey}|${fkey(f2)}`;
  return {
    key, x, y, z, scale, mirror,
    draw: (p) => (view.side ? bodySide(p, who.o, s2) : bodyFront(p, who.o, f2)),
    size: [w, h, k],
  };
};

// ---------------- ground contact shadows ----------------
const CONTACT: Record<"day" | "golden" | "night", [number, number, number]> = {
  day: [0.2, 0.21, 0.33], golden: [0.24, 0.2, 0.33], night: [0.16, 0.16, 0.26],
};
const TAIL: [number, number, number] = [0.42, 0.44, 0.62];
const toSrgb = (v: number) => { const c = clamp01(v); return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055; };
const hexOf = (c: [number, number, number], k: number) => "#" + c.map((v) => Math.round(255 * toSrgb(1 - (1 - v) * k)).toString(16).padStart(2, "0")).join("");
const blob = (out: Stage, x: number, y: number, z: number, sc = 1, k = 1) => {
  const hl = Math.hypot(SUN.x, SUN.z) || 1, ox = -SUN.x / hl, oz = -SUN.z / hl, rot = Math.atan2(-ox, -oz);
  if (LNAME === "day") {
    const el = Math.asin(Math.min(0.99, Math.max(0.1, SUN.y)));
    const len = Math.min(2.4, Math.max(0.5, 1.6 / Math.tan(el))) * sc, h = len + 0.55 * sc, c = 0.3 * h;
    const tc = hexOf(TAIL, k);
    out.fx.push({ key: `blob|shadow|${tc}`, cw: 128, ch: 256, draw: (p) => fxShadow(p, tc), x: x + ox * c, y: y + 0.018, z: z + oz * c, w: 0.72 * sc, h, flat: true, rot });
  }
  const cc = hexOf(CONTACT[LNAME], k);
  out.fx.push({ key: `blob|contact|${cc}`, cw: 128, ch: 128, draw: (p) => fxContact(p, cc), x: x + ox * 0.03 * sc, y: y + 0.022, z: z + oz * 0.03 * sc, w: 0.52 * sc, h: 0.4 * sc, flat: true, rot });
};

const addFront = (out: Stage, cam: CamInfo, t: number, who: Who, x: number, y: number, z: number, fo: FrontOpts, scale = 1) => {
  out.places.push(person(cam, who, x, y, z, { side: false, mirror: false }, { blink: lidAt(t, who.i), ...fo }, {}, scale));
  blob(out, x, y, z, scale);
};

const strikeK = (f: number, period = 28, offset = 0) => {
  const n = (f + offset) % period;
  if (n < 8) return 1 - smooth(n / 8);
  if (n < 14) return 0;
  if (n < 16) return smooth((n - 14) / 2);
  if (n < 19) return 1 - 0.08 * Math.sin(((n - 16) / 3) * Math.PI);
  return 1;
};

// ---------------- 9-Shot Coordinate Contract (2151 frames @ 30 fps) ----------------
const stage9 = (f: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const t = f / FPS;

  if (f < 342) {
    // Beat 1 (f0-342, Boston (0,0,0)): Constable & 5 SHILLINGS sign stay nailed to the post throughout zoom-out (zero pop-out!)
    addFront(out, cam, t, { i: 1, o: CONSTABLE, okey: "constable" }, -1.25, 0, 0.2, { mode: "stand", expr: "stern", facing: 1, prop: "point" });
    if (f >= 95) {
      const pop = q(smooth((f - 95) / 10), 30);
      out.fx.push({ key: `5sh|${pop}`, cw: 500, ch: 320, draw: (p) => fxFiveShillings(p, pop), x: 0.0, y: 1.05, z: 0.25, w: 0.85, h: 0.54 });
    }
    if (f >= 145) {
      const lanes: [number, number, number, number, number][] = [
        [-3.4, 2.8, 0.75, 1, 0],
        [3.4, -2.8, 1.05, -1, 8],
        [-3.5, 2.8, 1.35, 1, 14],
        [3.5, -2.8, 1.65, -1, 20],
        [-3.2, 2.8, 1.95, 1, 26],
      ];
      lanes.forEach(([x0, x1, z, dir, delay], i) => {
        const localF = f - 145 - delay;
        if (localF < 0) return;
        const p0 = (localF / 160) % 1;
        const x = x0 + (x1 - x0) * p0;
        const phase = q((t * 1.35 + i * 0.23) % 1, 120);
        const expr: Expr = i % 2 ? "stern" : "neutral";
        const view = viewOf(cam, x, z, dir, 0);
        const who: Who = { i: 10 + i, o: puritan(i), okey: `pur${i}` };
        out.places.push(person(cam, who, x, 0, z, view, { mode: "march", phase, expr, facing: dir as -1 | 1, blink: lidAt(t, who.i) }, { mode: "march", phase, expr, stride: view.fs, blink: lidAt(t, who.i) }));
        blob(out, x, 0, z);
      });
    }
  } else if (f < 505) {
    // Beat 2 (f342-505, Bible vs Tavern (6.5, 0, 0)): Puritan scholar at (4.62, 0, -0.15) clear of lectern (5.1, 0, 0); 3 rowdy revelers clear of tavern table (7.9, 0, 0)
    addFront(out, cam, t, { i: 20, o: PURITAN, okey: "scholar" }, 4.62, 0, -0.15, { mode: "stand", expr: "stern", facing: 1, prop: "bible" });
    const revSpots: [number, number, number, Expr][] = [
      [7.55, 0, -0.58, "laugh"],
      [8.05, 0, -0.55, "grin"],
      [8.48, 0, 0.32, "whistle"],
    ];
    revSpots.forEach(([x, y, z, expr], i) => {
      const hop = Math.max(0, Math.sin(t * 5.5 + i * 1.4)) * 0.06;
      addFront(out, cam, t, { i: 21 + i, o: reveler(i), okey: `rev${i}` }, x, y + hop, z, { mode: "stand", expr, facing: -1, prop: "mug" });
      if (i === 2) {
        for (let n = 0; n < 3; n++) {
          const age = ((t + n * 0.45) % 1.35) / 1.35;
          const pop = Math.min(1, age * 6) * (age > 0.8 ? (1 - age) / 0.2 : 1);
          if (pop > 0.02) {
            out.fx.push({ key: `note${n % 2}`, cw: 220, ch: 260, draw: (p) => fxNote(p, n % 2), x: x + 0.18 * age, y: 1.55 + 0.7 * age, z: z - 0.1, w: 0.18 * pop, h: 0.21 * pop, rot: 0.25 * Math.sin(age * 6) });
          }
        }
      }
    });
  } else if (f < 978) {
    // Beats 3 & 4 (f505-978, London (25, 0, 0)): Clerk proclaims Ordinance 1647 scroll & exits left before soldiers march in (f690+)
    if (f < 655) {
      const leave = f > 615 ? smooth((f - 615) / 40) : 0;
      const cx = 22.95 - 1.35 * leave;
      const phase = q((t * 1.35) % 1, 120);
      addFront(out, cam, t, { i: 30, o: CLERK, okey: "clerk" }, cx, 0, 0.35, {
        mode: leave > 0.01 ? "march" : "stand",
        phase,
        expr: "stern",
        facing: leave > 0.01 ? -1 : 1,
        prop: "scroll",
      });
    }
    if (f < 835) {
      addFront(out, cam, t, { i: 31, o: SHOPKEEPER, okey: "shopkeeper" }, 26.35, 0, -0.15, { mode: "stand", expr: f >= 724 ? "shock" : "pained", facing: -1 });
    } else {
      // Shocked cook behind kitchen table (30.0, 0, -0.5) at (30.2, 0, -1.22)
      addFront(out, cam, t, { i: 32, o: colonialFolk(1), okey: "cook" }, 30.2, 0, -1.22, { mode: "stand", expr: "shock", facing: -1 });
    }

    if (f >= 690) {
      const enter = smooth((f - 690) / 45);
      const intoKitchen = smooth((f - 820) / 40);
      const sx0 = (24.1 + (25.05 - 24.1) * enter) + (29.0 - 25.05) * intoKitchen;
      const sx1 = (24.8 + (25.75 - 24.8) * enter) + (29.8 - 25.75) * intoKitchen;
      // Walk along street front past kitchen corner, then step into kitchen
      const szArc = Math.sin(intoKitchen * Math.PI) * 0.65;
      const marching = enter < 0.99 || (intoKitchen > 0.01 && intoKitchen < 0.99);
      const phase = q((t * 1.4) % 1, 120);
      const hasPudding = f >= 865;
      const c1Prop = hasPudding ? "pudding" : (!marching && f < 820 ? "point" : null);
      addFront(out, cam, t, { i: 40, o: cromwellSoldier(0), okey: "crom0" }, sx0, 0, 0.35 + szArc, { mode: marching ? "march" : "stand", phase, expr: "stern", facing: 1 });
      addFront(out, cam, t, { i: 41, o: cromwellSoldier(1), okey: "crom1" }, sx1, 0, 0.48 + szArc, { mode: marching ? "march" : "stand", phase, expr: "stern", facing: 1, prop: c1Prop });
      if (hasPudding) {
        const su = q((t * 0.7) % 1, 30);
        out.fx.push({ key: `steam|${su}`, cw: 240, ch: 320, draw: (p) => fxSteam(p, su), x: sx1 + 0.18, y: 1.48, z: 0.4, w: 0.48, h: 0.64, soft: true });
      }
    }
  } else if (f < 1157) {
    // Beat 5 (f978-1157, Canterbury (36.5, 0, 0)): 3 angry rioters left of cart vs 2 soldiers right, in front of cart (z = -0.55)
    const surge = 0.14 * Math.sin(t * 5.5);
    const riotCoords: [number, number, Expr, "cudgel" | "mug" | null][] = [
      [35.72 + surge, 0.62, "stern", "cudgel"],
      [35.18 + surge * 0.8, 0.38, "pained", null],
      [35.42 + surge * 0.9, 0.88, "shock", "mug"],
    ];
    riotCoords.forEach(([x, z, expr, prop], i) => {
      const bob = Math.max(0, Math.sin(t * 7 + i)) * 0.06;
      addFront(out, cam, t, { i: 50 + i, o: rioter(i), okey: `riot${i}` }, x, bob, z, { mode: "stand", expr, facing: 1, prop, wave: prop ? undefined : q(Math.sin(t * 9 + i), 30) });
    });
    const sBob = Math.max(0, Math.sin(t * 6.5 + 1.5)) * 0.04;
    addFront(out, cam, t, { i: 53, o: cromwellSoldier(0), okey: "crom0" }, 37.22 - surge * 0.6, sBob, 0.62, { mode: "stand", expr: "stern", facing: -1, prop: "point" });
    addFront(out, cam, t, { i: 54, o: cromwellSoldier(1), okey: "crom1" }, 37.72 - surge * 0.5, 0, 0.38, { mode: "stand", expr: "stern", facing: -1 });
  } else if (f < 1256) {
    // Beat 6a (f1157-1256, King (46, 0, 0)): King Charles II at (46, 0, 0) smiling with crown + 2 cheering townsfolk
    addFront(out, cam, t, { i: 60, o: KING_CHARLES, okey: "king" }, 46.0, 0, 0.0, { mode: "stand", expr: "grin", facing: 0 });
    addFront(out, cam, t, { i: 61, o: colonialFolk(0), okey: "cheer0" }, 45.25, Math.max(0, Math.sin(t * 7)) * 0.1, 0.35, { mode: "stand", expr: "laugh", facing: 1, wave: q(Math.sin(t * 9), 30) });
    addFront(out, cam, t, { i: 62, o: colonialFolk(2), okey: "cheer1" }, 46.75, Math.max(0, Math.sin(t * 7 + 1.2)) * 0.1, 0.35, { mode: "stand", expr: "grin", facing: -1, wave: q(Math.sin(t * 9 + 1.2), 30) });
  } else if (f < 1356) {
    // Beat 6b (f1256-1356, Boston (0, 0, 0)): Stern Magistrate at (0, 0, 0.70) behind bench (0, 0, 0.96) slamming gavel onto sound block
    const rawK = strikeK(f, 28, 4);
    const gk = q(rawK, 30);
    const nod = q(rawK, 15);
    addFront(out, cam, t, { i: 70, o: MAGISTRATE, okey: "magistrate" }, 0, 0, 0.70, {
      mode: "stand",
      expr: "stern",
      facing: 0,
      tilt: nod * 1.8,
      headTilt: nod * 2.8,
      prop: ["gavel", gk],
    });
    const hitPhase = (f + 4) % 28;
    if (hitPhase >= 16 && hitPhase < 21) {
      const u = q(0.35 + 0.65 * ((hitPhase - 16) / 5), 30);
      out.fx.push({ key: `burst|${u}`, cw: 500, ch: 500, draw: (p) => fxBurst(p, u), x: 0.46, y: 0.91, z: 1.08, w: 0.44, h: 0.44 });
    }
  } else if (f < 1784) {
    // Beat 7 (f1356-1784, Cellar (-10, 0, 0)): Colonial worker at (-9.55, 0, -0.42) BEHIND workbench; Constable at (-10.65, 0, 0.35)
    addFront(out, cam, t, { i: 80, o: COLONIAL_WORKER, okey: "worker" }, -9.55, 0, -0.42, { mode: "stand", expr: f >= 1520 ? "shock" : "nervous", facing: -1, prop: "pie" });
    addFront(out, cam, t, { i: 81, o: CONSTABLE, okey: "constable" }, -10.65, 0, 0.35, { mode: "stand", expr: "stern", facing: 1, prop: "lantern" });
    if (f >= 1520) {
      const pop = q(smooth((f - 1520) / 10), 30);
      out.fx.push({ key: `5sh|${pop}`, cw: 500, ch: 320, draw: (p) => fxFiveShillings(p, pop), x: -10.10, y: 1.82, z: 0.38, w: 0.92, h: 0.58 });
    }
  } else {
    // Shot 9 (f1784-2151, Boston (0,0,0)): 5 townsfolk cheering around post (0,0,0) + cozy citizen cleanly behind foreground pudding table (0.4, 0, 1.3)
    const cheerSpots: [number, number, Expr][] = [
      [-1.10, 0.35, "laugh"],
      [-0.62, 0.55, "grin"],
      [0.82, 0.35, "laugh"],
      [1.18, 0.55, "relief"],
      [-0.18, 0.65, "grin"],
    ];
    cheerSpots.forEach(([x, z, expr], i) => {
      const hop = Math.max(0, Math.sin(t * 7 + i * 1.1)) * 0.14;
      addFront(out, cam, t, { i: 90 + i, o: colonialFolk(i), okey: `folk${i}` }, x, hop, z, { mode: "stand", expr, facing: x < 0 ? 1 : -1, wave: q(Math.sin(t * 9 + i * 1.3), 30) });
    });
    addFront(out, cam, t, { i: 96, o: SHOPKEEPER, okey: "cozy" }, 0.4, 0, 0.72, { mode: "stand", expr: "smile_closed", facing: 0 });
    const su = q((t * 0.65) % 1, 30);
    out.fx.push({ key: `steam|${su}`, cw: 240, ch: 320, draw: (p) => fxSteam(p, su), x: 0.4, y: 1.15, z: 1.35, w: 0.35, h: 0.45, soft: true });
  }
  return out;
};

// ---------------- imperative root cache for stage(root, pool, id, f, cam, lightPreset) ----------------
type RootState = { actors: Actor[]; fxs: Fx[]; frustum: THREE.Frustum; m4: THREE.Matrix4; sph: THREE.Sphere; v: THREE.Vector3 };
const ROOT_CACHE = new WeakMap<THREE.Object3D, RootState>();
const getRootState = (root: THREE.Object3D): RootState => {
  let st = ROOT_CACHE.get(root);
  if (!st) {
    st = { actors: [], fxs: [], frustum: new THREE.Frustum(), m4: new THREE.Matrix4(), sph: new THREE.Sphere(), v: new THREE.Vector3() };
    ROOT_CACHE.set(root, st);
  }
  return st;
};

export function stage(id: number, t: number, b: BridgeState, cam: CamInfo): Stage;
export function stage(root: THREE.Object3D, pool: Pool, id: number, f: number, cam: THREE.PerspectiveCamera, lightPreset?: LightKey): void;
export function stage(
  a1: number | THREE.Object3D,
  a2: number | Pool,
  a3: BridgeState | number,
  a4: CamInfo | number,
  a5?: THREE.PerspectiveCamera,
  a6?: LightKey,
): Stage | void {
  if (typeof a1 === "number") {
    const id = a1, t = a2 as number, cam = a4 as CamInfo;
    const fNum = Math.round(t * FPS);
    LNAME = lightAtFrame(id, fNum);
    findSun(cam, SUN);
    return stage9(fNum, cam);
  }
  const root = a1, pool = a2 as Pool, f = a4 as number, cam = a5!;
  LNAME = a6 ?? "day";
  const right = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0);
  const camInfo: CamInfo = { pos: cam.position, right };
  findSun(camInfo, SUN);
  const st = stage9(f, camInfo);
  const rs = getRootState(root);
  rs.frustum.setFromProjectionMatrix(rs.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));

  let ai = 0;
  const used: Actor[] = [];
  for (const p of st.places) {
    const sc = p.scale ?? 1;
    if (!rs.frustum.intersectsSphere(rs.sph.set(rs.v.set(p.x, p.y + 1.1 * sc, p.z), 3.5))) continue;
    if (ai >= rs.actors.length) rs.actors.push(new Actor(root));
    const a = rs.actors[ai++];
    const [w, h, k] = p.size ?? [300, 500, 0.5];
    a.r = pool.req(p.key, w, h, k, p.draw);
    a.mesh.visible = true;
    a.mesh.position.set(p.x, p.y, p.z);
    a.mesh.rotation.set(0, p.yaw ?? Math.atan2(cam.position.x - p.x, cam.position.z - p.z), p.roll ?? 0);
    a.mesh.scale.set(p.mirror ? -sc : sc, sc, sc);
    used.push(a);
  }
  for (let i = ai; i < rs.actors.length; i++) rs.actors[i].mesh.visible = false;

  let fi = 0;
  const fused: Fx[] = [];
  for (const p of st.fx) {
    if (!rs.frustum.intersectsSphere(rs.sph.set(rs.v.set(p.x, p.y, p.z), Math.max(p.w, p.h)))) continue;
    if (fi >= rs.fxs.length) rs.fxs.push(new Fx(root));
    const e = rs.fxs[fi++];
    e.r = pool.req(p.key, p.cw, p.ch, 1, p.draw);
    e.use(!!p.soft);
    e.mesh.visible = true;
    e.mesh.position.set(p.x, p.y, p.z);
    if (p.flat) e.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0);
    else { e.mesh.quaternion.copy(cam.quaternion); e.mesh.rotateZ(p.rot ?? 0); }
    e.mesh.scale.set(p.w, p.h, 1);
    fused.push(e);
  }
  for (let i = fi; i < rs.fxs.length; i++) rs.fxs[i].mesh.visible = false;

  pool.flush();
  for (const a of used) a.bind();
  for (const e of fused) e.bind();
}

// ---------------- compatibility exports for world.ts ----------------
export const SIGN_AT: V3 = [2.25, 6.0, -30.9];
export const snapFx = (tau: number, at: V3, out: Stage) => {
  if (tau >= SNAP && tau < SNAP + 0.45) {
    const u = (tau - SNAP) / 0.45;
    out.fx.push({ key: `bigburst${q(u, 30)}`, cw: 500, ch: 500, draw: (p) => fxBurst(p, q(u, 30)), x: at[0], y: at[1] + 0.12, z: at[2] - 0.15, w: 1.5, h: 1.5 });
  }
};
export const splashFx = (tau: number, out: Stage) => {
  if (tau < 36.95 || tau >= 38.05) return;
  const u = (tau - 36.95) / 1.1;
  out.fx.push({ key: `splash${q(u, 30)}`, cw: 800, ch: 800, draw: (p) => fxSplash(p, q(u, 30)), x: 0, y: 2.6, z: -27.5, w: 7, h: 7 });
};
export const creakFx = (t: number, pts: V3[], out: Stage, size = 0.8) =>
  pts.forEach(([x, y, z], i) => {
    const u = q((t * 1.3 + i * 0.37) % 1, 30);
    out.fx.push({ key: `creak${u}`, cw: 300, ch: 300, draw: (p) => fxCreak(p, u), x, y, z, w: size, h: size, rot: i * 0.6 - 0.6 });
  });
export const sparksFx = (t: number, startT: number, dur: number, at: V3, out: Stage, size = 1.2) => {
  const u = (t - startT) / dur;
  if (u < 0 || u >= 1) return;
  out.fx.push({ key: `sparks${q(u, 30)}`, cw: 300, ch: 300, draw: (p) => fxSparks(p, q(u, 30)), x: at[0], y: at[1], z: at[2], w: size, h: size });
};
export const dustFx = (t: number, startT: number, dur: number, at: V3, out: Stage, size = 1.6) => {
  const u = (t - startT) / dur;
  if (u < 0 || u >= 1) return;
  out.fx.push({ key: `dust${q(u, 30)}`, cw: 320, ch: 240, draw: (p) => fxDust(p, q(u, 30)), x: at[0], y: at[1], z: at[2], w: size, h: size * 0.75, soft: true });
};
export { FPS };

export const drawHeroRig = (
  actor: Actor,
  pool: Pool,
  cam: THREE.PerspectiveCamera,
  o: Outfit,
  okey: string,
  pose: Pose3D,
  opts: RigDrawOpts & { keySuffix?: string } = {},
) => {
  const proj = projectPose(pose, cam);
  const w = 500, h = 833, k = w / 600;
  const key = `rig|${okey}|${exprKey(opts.expr)}|${Math.round(proj.yaw * 20)}|${opts.keySuffix ?? ""}`;
  actor.r = pool.req(key, w, h, k, (p) => bodyRig(p, o, proj, opts));
  actor.mesh.position.set(proj.anchor[0], proj.anchor[1], proj.anchor[2]);
  const dx = cam.position.x - proj.anchor[0], dz = cam.position.z - proj.anchor[2];
  actor.mesh.rotation.set(0, Math.atan2(dx, dz), 0);
  actor.mesh.scale.set(1, 1, 1);
  actor.mesh.visible = true;
};
