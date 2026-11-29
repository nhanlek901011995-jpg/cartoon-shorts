// 2D bean-head boxing cast & cartoon FX cards on the NOINK layer for "Fury vs. Usyk II".
// Exports createCast(root) -> { update(id, f, cam) }, plus Pool / Actor / Fx / drawHeroRig.
import * as THREE from "three";
import {
  Pen, bodyFront, bodyRig, fxBurst, fxSparks, fxContact, fxShadow, fxBubble, fxThoughtHeart, fxSteam, fxCountCard,
  Outfit, Expr, FrontOpts, RigDrawOpts, exprKey,
} from "./toon";
import { Pose3D, projectPose } from "./rig3d";
import { FPS, RING_Y, POOL_ORIGIN, SHOTS, V3, smooth, clamp01, easeOut } from "./story";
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
const FURY_BASE: Outfit = {
  jacket: "#ffe2c2", pants: "#f2efe8", boots: "#1f2028", hat: null,
  skin: "#ffe0c2", beard: "#2c221e", build: "stout",
  shirtless: true, trunks: "#f2efe8", trunksTrim: "#d4a638", gloves: "#c82832", belly: 1.24,
};
const USYK_BASE: Outfit = {
  jacket: "#f5cfa8", pants: "#2255aa", boots: "#1c2438", hat: "hair", hair: "#3a2c24",
  skin: "#f7d4b2", moustache: "#3a2c24", build: "adult",
  shirtless: true, trunks: "#2255aa", trunksTrim: "#f2c938", gloves: "#2255aa",
};
const WILDER_OUTFIT: Outfit = {
  jacket: "#6a422b", pants: "#1b1c24", boots: "#1b1c24", hat: "hair", hair: "#1a1718",
  skin: "#6a422b", beard: "#1a1718", build: "adult",
  shirtless: true, trunks: "#1b1c24", trunksTrim: "#e5b83b", gloves: "#1b1c24",
};
const REF_OUTFIT: Outfit = {
  jacket: "#7690b4", pants: "#252730", boots: "#1a1a20", hat: "hair", hair: "#4a382c",
  skin: "#f2c9a6", buttons: "#e8ecf2", build: "adult", bowtie: true,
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
  if (light === "day") {
    const tc = hexOf([0.42, 0.44, 0.62], 0.9);
    fx.push({ key: `blob|shadow|${tc}`, cw: 128, ch: 256, draw: (p) => fxShadow(p, tc), x: x + ox * 0.45 * sc, y: y + 0.015, z: z + oz * 0.45 * sc, w: 0.7 * sc, h: 1.5 * sc, flat: true, rot });
  }
  const cc = hexOf(light === "night" ? [0.18, 0.2, 0.32] : [0.24, 0.2, 0.33], 1);
  fx.push({ key: `blob|contact|${cc}`, cw: 128, ch: 128, draw: (p) => fxContact(p, cc), x, y: y + 0.018, z, w: 0.56 * sc, h: 0.42 * sc, flat: true, rot });
};

const addSparks = (fx: FxItem[], f: number, f0: number, at: V3, size = 1.15) => {
  const u = (f - f0) / 13;
  if (u < 0 || u >= 1) return;
  fx.push({ key: `sparks|${q(u, 24)}`, cw: 300, ch: 300, draw: (p) => fxSparks(p, q(u, 24)), x: at[0], y: at[1], z: at[2], w: size, h: size });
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
    const shotLight = SHOTS[id - 1]?.light ?? "golden";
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

    // ---- TYSON FURY (2.06m tall, beer belly, pink ballet slippers in Hook & Ballet) ----
    const hasSlippers = f < 200 || (f >= 317 && f < 506);
    const furyOutfit: Outfit = {
      ...FURY_BASE,
      slippers: hasSlippers ? "#f5a3c7" : undefined,
      boots: hasSlippers ? "#f5a3c7" : "#1f2028",
    };
    const furyScale = 1.22;

    if (f < 200) {
      if (f < 135) {
        const bob = Math.abs(Math.sin(t * 7)) * 0.03;
        chars.push({
          okey: "fury1", outfit: furyOutfit, x: -0.95, y: RING_Y + bob, z: 0, scale: furyScale, shadow: true,
          fo: { mode: "stand", phase: q((t * 1.4) % 1), pose: "guard", expr: "stern", facing: 1, seed: 3 },
        });
      } else if (f < 168) {
        const dropK = clamp01((f - 135) / 10);
        chars.push({
          okey: "fury1", outfit: furyOutfit, x: -0.95 + 0.55 * dropK, y: RING_Y + 0.28 * dropK, z: 0, scale: furyScale,
          roll: (Math.PI / 2) * dropK, shadow: false,
          fo: { mode: "stand", pose: "mummy", expr: "xx", facing: 1, seed: 3 },
        });
      } else {
        const rise = easeOut(clamp01((f - 168) / 9));
        chars.push({
          okey: "fury1", outfit: furyOutfit, x: -0.4 - 0.55 * rise, y: RING_Y + 0.28 * (1 - rise), z: 0, scale: furyScale,
          roll: (Math.PI / 2) * (1 - rise), shadow: rise > 0.7,
          fo: { mode: "stand", pose: "mummy", expr: "shock", facing: 1, seed: 3 },
        });
        addSparks(fxList, f, 168, [-0.35, RING_Y + 1.8, 0.25], 0.75);
      }
    } else if (f < 317) {
      const bob = Math.abs(Math.sin(t * 6.5)) * 0.03;
      const u2 = clamp01((f - 200) / 20);
      chars.push({
        okey: "fury2", outfit: furyOutfit, x: -0.95 - 0.25 * u2, y: RING_Y + bob, z: 0, scale: furyScale, shadow: true,
        fo: { mode: "stand", phase: q((t * 1.3) % 1), pose: "guard", expr: "grin", facing: 1, seed: 3 },
      });
    } else if (f < 506) {
      const u = smooth(clamp01((f - 317) / (506 - 317)));
      const x = -1.2 + 1.8 * u + 0.08 * Math.sin(t * 4.5);
      const y = RING_Y + Math.abs(Math.sin(t * 7.5)) * 0.08;
      const spin = Math.sin(t * 5.2);
      chars.push({
        okey: "fury3", outfit: furyOutfit, x, y, z: 0, scale: furyScale, mirror: Math.cos(t * 5.2) < 0, shadow: true,
        fo: { mode: "stand", phase: q((t * 1.6) % 1), pose: "ballet", expr: "smile_closed", facing: 1, yaw: q(spin, 20), seed: 3 },
      });
    } else if (f < 665) {
      const u4 = smooth(clamp01((f - 506) / 26));
      const x4 = 0.6 * (1 - u4) - 1.1 * u4;
      const z4 = -0.6 * u4;
      const y = RING_Y + Math.abs(Math.sin(t * 6.0)) * 0.06;
      chars.push({
        okey: "fury4", outfit: furyOutfit, x: x4, y, z: z4, scale: furyScale, shadow: true,
        fo: { mode: "stand", phase: q((t * 1.4) % 1), pose: "ballet", expr: "grin", facing: 1, yaw: q(Math.sin(t * 4), 20), seed: 3 },
      });
    } else if (f < 921) {
      if (f < 755) {
        chars.push({
          okey: "fury5", outfit: furyOutfit, x: -0.65, y: RING_Y + Math.abs(Math.sin(t * 6)) * 0.02, z: 0, scale: furyScale, shadow: true,
          fo: { mode: "stand", phase: q((t * 1.2) % 1), pose: "guard", expr: "stern", facing: 1, seed: 3 },
        });
      } else if (f < 870) {
        const fall = clamp01((f - 755) / 10);
        chars.push({
          okey: "fury5", outfit: furyOutfit, x: -0.65 + 0.35 * fall, y: RING_Y + 0.28 * fall, z: 0, scale: furyScale,
          roll: (Math.PI / 2) * fall, shadow: false,
          fo: { mode: "stand", pose: "mummy", expr: "xx", facing: 1, seed: 3 },
        });
        addSparks(fxList, f, 755, [-0.52, RING_Y + 1.5, 0.15], 1.4);
      } else {
        const rise = easeOut(clamp01((f - 870) / 9));
        chars.push({
          okey: "fury5", outfit: furyOutfit, x: -0.3 - 0.65 * rise, y: RING_Y + 0.28 * (1 - rise), z: 0, scale: furyScale,
          roll: (Math.PI / 2) * (1 - rise), shadow: rise > 0.7,
          fo: { mode: "stand", pose: "mummy", expr: "shock", facing: 1, seed: 3 },
        });
      }
    } else if (f < 1248) {
      // Pool beat: keep Fury standing idle in the ring for continuous world
      chars.push({
        okey: "furyPool", outfit: furyOutfit, x: -0.95, y: RING_Y, z: 0, scale: furyScale, shadow: true,
        fo: { mode: "stand", pose: "guard", expr: "stern", facing: 1, seed: 3 },
      });
    } else if (f < 1399) {
      const hitRecoil = f >= 1304 && f < 1314 ? -20 * Math.sin(((f - 1304) / 10) * Math.PI) : 0;
      const expr: Expr = f < 1305 ? "stern" : f < 1323 ? "grin" : "nervous";
      const pose = f >= 1305 && f < 1323 ? "default" : "guard";
      chars.push({
        okey: "fury7", outfit: furyOutfit, x: -0.85, y: RING_Y, z: 0, scale: furyScale, shadow: true,
        fo: { mode: "stand", pose, expr, headTilt: q(hitRecoil, 20), facing: 1, seed: 3 },
      });
      addSparks(fxList, f, 1305, [-0.55, RING_Y + 1.55, 0.16], 1.35);
    } else if (f < 1672) {
      // Diorama beat: Fury already leaning exhausted in the background ring
      chars.push({
        okey: "fury9", outfit: furyOutfit, x: -1.2, y: RING_Y, z: 0, scale: furyScale, shadow: true,
        fo: { mode: "stand", pose: "default", expr: "exhausted", tilt: -10, headTilt: -6, facing: 1, seed: 3 },
      });
    } else {
      chars.push({
        okey: "fury9", outfit: furyOutfit, x: -1.2, y: RING_Y, z: 0, scale: furyScale, shadow: true,
        fo: { mode: "stand", pose: "default", expr: "exhausted", tilt: -10, headTilt: -6, facing: 1, seed: 3 },
      });
      if (f < 1912) {
        for (let k = 0; k < 3; k++) {
          const u = ((t * 0.9 + k * 0.33) % 1);
          fxList.push({
            key: `steam|${q(u, 24)}`, cw: 240, ch: 240, draw: (p) => fxSteam(p, q(u, 24)),
            x: -1.32 + k * 0.08, y: RING_Y + 2.05 + u * 0.28, z: 0.05, w: 0.52, h: 0.52, soft: true,
          });
        }
      }
    }

    // ---- OLEKSANDR USYK (1.82m tall, leaner, huge wide-open unblinking staring eyes) ----
    const inPool = f >= 921 && f < 1248;
    const usykOutfit: Outfit = {
      ...USYK_BASE,
      gloves: inPool ? undefined : "#2255aa",
    };
    const usykScale = 1.04;

    if (f < 200) {
      chars.push({
        okey: "usyk", outfit: usykOutfit, x: 0.95, y: RING_Y + Math.abs(Math.sin(t * 7.5)) * 0.025, z: 0, scale: usykScale, shadow: true,
        fo: { mode: "stand", phase: q((t * 1.5) % 1), pose: "guard", expr: "stare", facing: -1, blink: 0, seed: 5 },
      });
    } else if (f < 317) {
      const u2 = clamp01((f - 200) / 20);
      chars.push({
        okey: "usyk", outfit: usykOutfit, x: 0.95 + 0.25 * u2, y: RING_Y + Math.abs(Math.sin(t * 8)) * 0.03, z: 0, scale: usykScale, shadow: true,
        fo: { mode: "stand", phase: q((t * 1.6) % 1), pose: "guard", expr: "stare", facing: -1, blink: 0, seed: 5 },
      });
    } else if (f < 506) {
      const u3 = smooth(clamp01((f - 317) / 20));
      chars.push({
        okey: "usyk", outfit: usykOutfit, x: 1.2 - 0.15 * u3, y: RING_Y + Math.abs(Math.sin(t * 7)) * 0.02, z: 0, scale: usykScale, shadow: true,
        fo: { mode: "stand", phase: q((t * 1.4) % 1), pose: "guard", expr: "stare", facing: -1, blink: 0, seed: 5 },
      });
    } else if (f < 665) {
      const u4 = smooth(clamp01((f - 506) / 20));
      chars.push({
        okey: "usyk", outfit: usykOutfit, x: 1.05 - 0.2 * u4, y: RING_Y, z: 0, scale: usykScale, shadow: true,
        fo: { mode: "stand", pose: "guard", expr: "stare", facing: 0, blink: 0, seed: 5 },
      });
    } else if (f < 921) {
      // Wilder flashback: Usyk not in ring
    } else if (f < 1248) {
      const [px, , pz] = POOL_ORIGIN;
      chars.push({
        okey: "usykPool", outfit: usykOutfit, x: px, y: 0.05, z: pz, scale: usykScale, shadow: false,
        fo: { mode: "sit", pose: "crossleg", expr: "stare", facing: 0, blink: 0, seed: 5 },
      });
      for (let b = 0; b < 5; b++) {
        const age = (t * 0.55 + b * 0.2) % 1;
        const bx = px + 0.08 * Math.sin(age * 9 + b * 1.7) + (b - 2) * 0.04;
        const by = 0.82 + age * 1.55;
        const sz = 0.11 + 0.04 * (b % 3);
        fxList.push({ key: "bubble", cw: 180, ch: 180, draw: fxBubble, x: bx, y: by, z: pz + 0.12, w: sz, h: sz, soft: true });
      }
      const pulse = q((t * 0.6) % 1, 20);
      fxList.push({
        key: `heart|${pulse}`, cw: 320, ch: 280, draw: (p) => fxThoughtHeart(p, pulse),
        x: px + 0.56, y: 1.52, z: pz + 0.08, w: 0.62, h: 0.54,
      });
    } else if (f < 1399) {
      const punching = f >= 1296 && f <= 1314;
      const pAmt = punching ? Math.sin(((f - 1296) / 18) * Math.PI) : 0;
      chars.push({
        okey: "usyk", outfit: usykOutfit, x: 0.85 - 0.35 * pAmt, y: RING_Y, z: 0, scale: usykScale, shadow: true,
        fo: { mode: "stand", pose: punching ? "punchR" : "guard", punch: q(pAmt, 20), expr: "stare", facing: -1, blink: 0, seed: 5 },
      });
    } else if (f < 1672) {
      // Diorama beat: Usyk bouncing in background ring
      chars.push({
        okey: "usyk", outfit: usykOutfit, x: 0.72, y: RING_Y + Math.abs(Math.sin(t * 7.5)) * 0.03, z: 0, scale: usykScale, shadow: true,
        fo: { mode: "stand", phase: q((t * 1.5) % 1), pose: "guard", expr: "stare", facing: -1, blink: 0, seed: 5 },
      });
    } else {
      if (f < 1912) {
        const c1 = f >= 1704 && f <= 1718 ? Math.sin(((f - 1704) / 14) * Math.PI) : 0;
        const c2 = f >= 1824 && f <= 1838 ? Math.sin(((f - 1824) / 14) * Math.PI) : 0;
        const pose = c1 > 0.05 ? "punchL" : c2 > 0.05 ? "punchR" : "guard";
        const punch = Math.max(c1, c2);
        const ux = 0.72 - 0.35 * punch + 0.18 * Math.sin(t * 2.4);
        const uy = RING_Y + Math.abs(Math.sin(t * 8.5)) * 0.04;
        chars.push({
          okey: "usyk", outfit: usykOutfit, x: ux, y: uy, z: 0, scale: usykScale, shadow: true,
          fo: { mode: "stand", phase: q((t * 1.8) % 1), pose, punch: q(punch, 20), expr: "stare", facing: -1, blink: 0, seed: 5 },
        });
        addSparks(fxList, f, 1710, [-0.55, RING_Y + 1.48, 0.15], 1.25);
        addSparks(fxList, f, 1830, [-0.52, RING_Y + 1.52, 0.15], 1.35);
      } else {
        chars.push({
          okey: "usyk", outfit: usykOutfit, x: 0.45, y: RING_Y, z: 0, scale: usykScale, shadow: true,
          fo: { mode: "stand", pose: "victory", expr: "stare", facing: 0, blink: 0, seed: 5 },
        });
        if (f >= 1950) {
          const bobB = 0.08 * Math.sin(t * 2.6);
          fxList.push({
            key: "bubble", cw: 180, ch: 180, draw: fxBubble,
            x: 0.56, y: RING_Y + 2.08 + bobB, z: 0.08, w: 0.22, h: 0.22, soft: true,
          });
        }
      }
    }

    // ---- DEONTAY WILDER & REFEREE (Wilder flashback: 665..921) ----
    if (f >= 665 && f < 921) {
      const punching = f >= 748 && f <= 772;
      const pAmt = punching ? Math.sin(((f - 748) / 24) * Math.PI) : 0;
      const wx = 0.35 - 0.28 * pAmt;
      chars.push({
        okey: "wilder", outfit: WILDER_OUTFIT, x: wx, y: RING_Y, z: 0, scale: 1.15, shadow: true,
        fo: { mode: "stand", pose: punching ? "punchR" : "guard", punch: q(pAmt, 20), expr: f >= 765 ? "grin" : "stern", facing: -1, seed: 9 },
      });

      const counting = f >= 780 && f < 870;
      chars.push({
        okey: "ref", outfit: REF_OUTFIT, x: 0.05, y: RING_Y, z: -0.65, scale: 1.0, shadow: true,
        fo: { mode: "stand", pose: counting ? "count" : "default", expr: counting ? "stern" : "neutral", facing: -1, seed: 11 },
      });
      if (counting) {
        const label = f < 810 ? "7!" : f < 840 ? "8!" : "9!";
        fxList.push({
          key: `cnt|${label}`, cw: 260, ch: 260, draw: (p) => fxCountCard(p, label),
          x: -0.15, y: RING_Y + 1.98, z: -0.5, w: 0.55, h: 0.55,
        });
      }
    }

    // ---- flush actors & fx ----
    let ai = 0;
    for (const c of chars) {
      const a = getActor(ai++);
      const d = cam.position.distanceTo(tmp.set(c.x, c.y + 1.1, c.z)) / c.scale;
      const [w, h, k] = tier(d);
      const mirror = !!c.mirror;
      const fo: FrontOpts = { ...c.fo, light: light2D(mirror) };
      const key = `C|${c.okey}|${w}|${fkey(fo)}`;
      a.r = pool.req(key, w, h, k, (p) => bodyFront(p, c.outfit, fo));
      a.mesh.position.set(c.x, c.y, c.z);
      const yaw = Math.atan2(cam.position.x - c.x, cam.position.z - c.z);
      a.mesh.rotation.set(0, yaw, c.roll ?? 0);
      a.mesh.scale.set(mirror ? -c.scale : c.scale, c.scale, c.scale);
      a.mesh.visible = true;
      if (c.shadow) addShadow(fxList, c.x, RING_Y, c.z, shotLight, c.scale);
    }
    for (let i = ai; i < actors.length; i++) actors[i].mesh.visible = false;

    let fi = 0;
    for (const x of fxList) {
      const fx = getFx(fi++);
      fx.r = pool.req(x.key, x.cw, x.ch, 1, x.draw);
      fx.use(!!x.soft);
      fx.mesh.position.set(x.x, x.y, x.z);
      if (x.flat) {
        fx.mesh.rotation.set(-Math.PI / 2, 0, x.rot ?? 0);
      } else {
        fx.mesh.quaternion.copy(cam.quaternion);
        if (x.rot) fx.mesh.rotateZ(x.rot);
      }
      fx.mesh.scale.set(x.w, x.h, 1);
      fx.mesh.visible = true;
    }
    for (let i = fi; i < fxs.length; i++) fxs[i].mesh.visible = false;

    pool.flush();
    for (let i = 0; i < ai; i++) actors[i].bind();
    for (let i = 0; i < fi; i++) fxs[i].bind();
  };

  return { update };
};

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
