// 2D bean-head cast & cartoon FX cards on the NOINK layer for "The Sunglasses Spy".
import * as THREE from "three";
import {
  Pen, bodyFront, fxSparks, fxContact,
  Outfit, FrontOpts, Expr, ExprBlend, exprKey,
} from "./toon";
import {
  FPS, SHOTS, V3,
  WAR_ORIGIN, TV_ORIGIN, PARANOIA_ORIGIN, GYM_ORIGIN, HELMET_ORIGIN,
  clamp01,
} from "./story";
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
const fxRecOverlay = (p: Pen) => {
  const g = p.g;
  g.clearRect(0, 0, 512, 320);
  g.strokeStyle = "#ef4444";
  g.lineWidth = 10;
  // Corner viewfinder brackets
  for (const [sx, sy] of [[24, 24], [488, 24], [24, 296], [488, 296]] as const) {
    const dx = sx < 256 ? 44 : -44;
    const dy = sy < 160 ? 44 : -44;
    g.beginPath();
    g.moveTo(sx + dx, sy);
    g.lineTo(sx, sy);
    g.lineTo(sx, sy + dy);
    g.stroke();
  }
  g.fillStyle = "#ef4444";
  g.beginPath();
  g.arc(72, 64, 15, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#ffffff";
  g.font = "900 34px system-ui, sans-serif";
  g.textAlign = "left";
  g.textBaseline = "middle";
  g.fillText("REC · LIVE TV", 98, 66);
};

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

// ---------------- character outfits (bright cartoon white faces + tailored collars/caps/hair tufts) ----------------
const SPY_DISGUISE: Outfit = {
  jacket: "#8a1c28", pants: "#262b36", boots: "#181a22",
  hat: "cap", cap: "#8a1c28", capPanel: "#f2f4f8", hairTufts: "#2b201b",
  skin: "#f8f9fc", beard: "#2b201b", collar: "#e2e6f0",
  build: "adult", sunglasses: true, lanyard: true,
};
const SPY_MICHIGAN: Outfit = {
  jacket: "#0f3c7e", pants: "#242936", boots: "#181a22",
  hat: "cap", cap: "#0f3c7e", capPanel: "#f2c12e", hairTufts: "#2b201b",
  skin: "#f8f9fc", beard: "#2b201b", collar: "#f2c12e",
  build: "adult", sunglasses: true, buttons: "#f2c12e",
};
const RIVAL_COACH: Outfit = {
  jacket: "#b81b24", pants: "#252730", boots: "#1a1a20",
  hat: "cap", cap: "#b81b24", capPanel: "#ffffff", hairTufts: "#4a382c",
  skin: "#f8f9fc", collar: "#ffffff", plaid: "#94141c",
  build: "stout", belly: 1.14, headset: true, buttons: "#ffffff",
};
const MICH_COACH: Outfit = {
  jacket: "#0b2c5e", pants: "#252730", boots: "#1a1a20",
  hat: "cap", cap: "#0b2c5e", capPanel: "#f2c12e", hairTufts: "#3a2c24",
  skin: "#f8f9fc", collar: "#f2c12e", plaid: "#081f44",
  build: "adult", headset: true, buttons: "#f2c12e",
};
const MICH_PLAYER: Outfit = {
  jacket: "#0b2c5e", pants: "#f2c12e", boots: "#181a22",
  hat: "cap", cap: "#0b2c5e", capPanel: "#f2c12e", hairTufts: "#2c221e",
  skin: "#f8f9fc", collar: "#f2c12e",
  build: "adult", jerseyNum: "2", buttons: "#f2c12e",
};
const OHIO_PLAYER: Outfit = {
  jacket: "#b81b24", pants: "#cfd4dc", boots: "#181a22",
  hat: "cap", cap: "#b81b24", capPanel: "#e2e6ee", hairTufts: "#2c221e",
  skin: "#f8f9fc", collar: "#ffffff",
  build: "adult", jerseyNum: "1", buttons: "#ffffff",
};
const REF_OUTFIT: Outfit = {
  jacket: "#f4f5f7", pants: "#1a1c24", boots: "#14161e",
  hat: "cap", cap: "#14161e", capPanel: "#ffffff", hairTufts: "#4a382c",
  skin: "#f8f9fc",
  build: "adult", belly: 1.07, stripes: true,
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

    // ---- Beat 1: Hook (0..260) — Disguised Sunglasses Spy filming gesturing Rival Coach ----
    if (f < 260) {
      chars.push({
        okey: "hook_spy", outfit: SPY_DISGUISE, x: -1.0, y: 0, z: -4.2, scale: 1.0, shadow: true,
        fo: { mode: "stand", pose: "film", expr: "grin", facing: 1, tilt: 3.5, headTilt: -2, seed: 11 },
      });
      chars.push({
        okey: "hook_coach", outfit: RIVAL_COACH, x: 1.05, y: 0, z: -5.2, scale: 1.02, shadow: true,
        fo: { mode: "stand", pose: "signal", phase: q((t * 1.8) % 1, 16), expr: "stern", facing: -1, tilt: -2.5, headTilt: 2, seed: 14 },
      });
    }

    // ---- Beat 2: Midfield Clash Michigan #2 vs Ohio State #1 (450..650) ----
    if (f >= 450 && f < 650) {
      const clashU = clamp01((f - 495) / 22);
      const lunge = Math.sin(clashU * Math.PI) * 0.45;
      chars.push({
        okey: "mich_p2", outfit: MICH_PLAYER, x: -1.05 + lunge, y: 0, z: 0, scale: 1.05, shadow: true,
        fo: { mode: "stand", pose: "guard", expr: "stern", facing: 1, seed: 21 },
      });
      chars.push({
        okey: "ohio_p1", outfit: OHIO_PLAYER, x: 1.05 - lunge, y: 0, z: 0, scale: 1.05, shadow: true,
        fo: { mode: "stand", pose: "guard", expr: "stern", facing: -1, seed: 22 },
      });
      addSparks(fxList, f, 515, [0, 1.35, 0.15], 1.45);
    }

    // ---- Beat 3: War-Room Table & 30-Game Spy Ring (620..1110) ----
    if (f >= 620 && f < 1110) {
      const [WX, , WZ] = WAR_ORIGIN;
      // Stalions standing cleanly behind the war-room table (WZ - 0.85)
      chars.push({
        okey: "war_stalions", outfit: SPY_MICHIGAN, x: WX - 0.35, y: 0, z: WZ - 0.85, scale: 1.02, shadow: true,
        fo: { mode: "stand", pose: "count", expr: "grin", facing: 1, seed: 31 },
      });
      // 3 undercover scout clones in background holding smartphones
      for (let i = 0; i < 3; i++) {
        chars.push({
          okey: `scout_${i}`, outfit: SPY_DISGUISE, x: WX - 1.55 + i * 1.55, y: 0, z: WZ - 2.6, scale: 0.84, shadow: true,
          fo: { mode: "stand", pose: "film", expr: "smile", facing: i % 2 ? -1 : 1, seed: 40 + i },
        });
      }
    }

    // ---- Beat 4: Caught on Live TV — Sunglasses Disguise (1075..1350) ----
    if (f >= 1075 && f < 1350) {
      const [TX, , TZ] = TV_ORIGIN;
      chars.push({
        okey: "tv_stalions", outfit: SPY_DISGUISE, x: TX, y: 0, z: TZ, scale: 1.04, shadow: true,
        fo: {
          mode: "stand", pose: "film", expr: blendExpr("smile", "shock", f, 1188, 6), facing: -1,
          yaw: turnAt(-0.45, -0.05, f, 1185, 15), headYaw: turnAt(-0.75, 0.0, f, 1185, 15), seed: 51,
        },
      });
      chars.push({
        okey: "tv_p1", outfit: OHIO_PLAYER, x: TX - 1.5, y: 0, z: TZ - 0.45, scale: 1.0, shadow: true,
        fo: { mode: "stand", pose: "default", expr: "stern", facing: 1, seed: 52 },
      });
      chars.push({
        okey: "tv_p2", outfit: { ...OHIO_PLAYER, jerseyNum: "9" }, x: TX + 1.5, y: 0, z: TZ - 0.45, scale: 1.0, shadow: true,
        fo: { mode: "stand", pose: "default", expr: "shock", facing: -1, seed: 53 },
      });
      fxList.push({
        key: "rec_overlay", cw: 512, ch: 320, draw: fxRecOverlay,
        x: TX, y: 1.48, z: TZ + 0.55, w: 1.65, h: 1.05, soft: true,
      });
    }

    // ---- Beat 5 & Beat 9: Paranoia Sideline — Behind Giant Tarp & Cue-Card Boards ----
    if ((f >= 1315 && f < 1630) || f >= 2095) {
      const [PX, , PZ] = PARANOIA_ORIGIN;
      // Panicked coach hiding behind privacy tarp (tarp at PZ + 0.18, coach at PZ - 0.35)
      chars.push({
        okey: "tarp_coach", outfit: RIVAL_COACH, x: PX - 1.55, y: 0, z: PZ - 0.35, scale: 1.0, shadow: true,
        fo: { mode: "stand", pose: "signal", phase: q((t * 2.2) % 1, 16), expr: "nervous", facing: 1, seed: 61 },
      });
      // 3 assistants hoisting Pizza, Pikachu & Meme cue-card boards
      const count = f >= 2095 ? 2 : 3;
      for (let i = 0; i < count; i++) {
        chars.push({
          okey: `board_asst_${i}`, outfit: i === 0 ? MICH_COACH : RIVAL_COACH,
          x: PX - 0.05 + i * 1.2, y: 0, z: PZ + 0.12, scale: 0.96, shadow: true,
          fo: { mode: "stand", pose: "hold_sign", expr: "nervous", facing: 0, seed: 64 + i },
        });
      }
      // Beat 9 callback: Foreground spectator/spy quietly slips on sunglasses with mischievous grin!
      if (f >= 2116) {
        const dropK = clamp01((f - 2225) / 28);
        const dropAmt = 0.85 * (1 - dropK); // slides UP onto eyes or drops slightly for wink reveal
        chars.push({
          okey: "coda_spy",
          outfit: { ...SPY_DISGUISE, sunglassesDrop: q(dropAmt, 16) },
          x: PX + 2.35, y: 0, z: PZ + 2.65, scale: 1.04, shadow: true,
          fo: {
            mode: "stand", pose: "film", expr: "grin", facing: -1,
            yaw: turnAt(-0.35, 0.0, f, 2225, 35), headYaw: turnAt(-0.60, 0.05, f, 2225, 35), seed: 91,
          },
        });
      }
    }

    // ---- Beat 6: Deadpan Double Line at Midfield (1590..1865) ----
    if (f >= 1590 && f < 1865) {
      const illegal = f >= 1713;
      chars.push({
        okey: "mid_ref", outfit: REF_OUTFIT, x: -0.95, y: 0, z: 0.5, scale: 1.0, shadow: true,
        fo: {
          mode: "stand", pose: illegal ? "count" : "default", expr: blendExpr("deadpan", "stern", f, 1711, 6), facing: 1,
          yaw: turnAt(0.05, 0.45, f, 1708, 12), headYaw: turnAt(0.10, 0.95, f, 1708, 12), seed: 71,
        },
      });
      chars.push({
        okey: "mid_stalions", outfit: SPY_MICHIGAN, x: 0.95, y: 0, z: 0.5, scale: 1.0, shadow: true,
        fo: {
          mode: "stand", pose: "default", expr: blendExpr("grin", "shock", f, 1711, 6), facing: -1,
          yaw: turnAt(0.0, -0.40, f, 1709, 12), headYaw: turnAt(0.0, -0.85, f, 1709, 12), seed: 72,
        },
      });
      fxList.push({
        key: illegal ? "badge_illegal" : "badge_legal",
        cw: 512, ch: 160,
        draw: (p) =>
          illegal
            ? fxBadge(p, "ILLEGAL! 30 STADIUMS", "#d62828", "#ffffff")
            : fxBadge(p, "LIVE SIGNS: LEGAL ✓", "#15803d", "#ffffff"),
        x: 0.0, y: 2.38, z: 0.6, w: 1.85, h: 0.58,
      });
      addSparks(fxList, f, 1755, [0, 2.25, 0.7], 1.25);
    }

    // ---- Beat 7: Roaring Gym Rock-Paper-Scissors Diorama (1830..2035) ----
    if (f >= 1830 && f < 2035) {
      const [GX, , GZ] = GYM_ORIGIN;
      const rpsCycle = ["ROCK!", "PAPER!", "SCISSORS!"][Math.floor(t * 2.2) % 3];
      chars.push({
        okey: "gym_blue", outfit: MICH_COACH, x: GX - 0.95, y: 0.87, z: GZ + 0.15, scale: 0.64, shadow: true,
        fo: { mode: "stand", pose: "rps", phase: q((t * 2.2) % 1, 16), expr: "stern", facing: 1, seed: 81 },
      });
      chars.push({
        okey: "gym_red", outfit: RIVAL_COACH, x: GX + 0.95, y: 0.87, z: GZ + 0.15, scale: 0.64, shadow: true,
        fo: { mode: "stand", pose: "rps", phase: q((t * 2.2 + 0.5) % 1, 16), expr: "stern", facing: -1, seed: 82 },
      });
      // Tiny spy in gym bleachers filming hands in slow motion
      chars.push({
        okey: "gym_spy", outfit: SPY_DISGUISE, x: GX, y: 1.5, z: GZ - 1.22, scale: 0.56, shadow: true,
        fo: { mode: "stand", pose: "film", expr: "grin", facing: 0, seed: 83 },
      });
      fxList.push({
        key: `rps_${rpsCycle}`, cw: 512, ch: 160,
        draw: (p) => fxBadge(p, rpsCycle, "#f2c12e", "#181a24"),
        x: GX, y: 1.38, z: GZ + 0.25, w: 1.15, h: 0.36,
      });
    }

    // ---- Beat 8: 2024 NCAA Helmet Radio (1995..2135) ----
    if (f >= 1995 && f < 2135) {
      const [HX, , HZ] = HELMET_ORIGIN;
      chars.push({
        okey: "helmet_coach", outfit: MICH_COACH, x: HX + 1.55, y: 0, z: HZ, scale: 1.0, shadow: true,
        fo: { mode: "stand", pose: "count", expr: "grin", facing: -1, seed: 88 },
      });
      fxList.push({
        key: "badge_radio", cw: 512, ch: 160,
        draw: (p) => fxBadge(p, "HELMET RADIO ON", "#15803d", "#ffffff"),
        x: HX + 0.75, y: 2.58, z: HZ + 0.15, w: 1.65, h: 0.52,
      });
    }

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
    for (let i = 0; i < fxList.length; i++) fxs[i].bind();
  };

  return { update };
};
