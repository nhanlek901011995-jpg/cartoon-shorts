// 2D bean-head cast & cartoon FX cards on the NOINK layer for "The Snowplow Game".
import * as THREE from "three";
import {
  Pen, bodyFront, fxSparks, fxContact,
  Outfit, FrontOpts, Expr, ExprBlend, exprKey,
} from "./toon";
import {
  FPS, SHOTS, V3,
  SIDELINE_ORIGIN, PROTEST_ORIGIN, GOLF_ORIGIN, RULE_ORIGIN, PRESS_ORIGIN,
  tractorPosAt, clamp01,
} from "./story";
import { NOINK } from "./ink";
import { cardShade, blobMaterial, CARD_K } from "./cardshade";
import { rulebookTex } from "./paint";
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
const fxRulebook = (p: Pen) => {
  const tex = rulebookTex();
  const img = tex.image as HTMLCanvasElement;
  p.g.clearRect(0, 0, 768, 512);
  p.g.drawImage(img, 0, 0, 768, 512);
};

const fxMic = (p: Pen) => {
  const g = p.g;
  g.clearRect(0, 0, 160, 220);
  g.strokeStyle = "#181a24";
  g.lineWidth = 6;
  g.fillStyle = "#2b3242";
  g.beginPath();
  g.roundRect(68, 86, 24, 118, 10);
  g.fill();
  g.stroke();
  g.fillStyle = "#f2c12e";
  g.fillRect(68, 118, 24, 26);
  g.strokeRect(68, 118, 24, 26);
  g.fillStyle = "#485266";
  g.beginPath();
  g.arc(80, 58, 34, 0, Math.PI * 2);
  g.fill();
  g.stroke();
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
const camLocal = new THREE.Vector3();
const camRight = new THREE.Vector3();
const camFwd = new THREE.Vector3();
const toSrgb = (v: number) => { const c = clamp01(v); return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055; };
const hexOf = (c: [number, number, number], k = 1) => "#" + c.map((v) => Math.round(255 * toSrgb(1 - (1 - v) * k)).toString(16).padStart(2, "0")).join("");

// ---------------- character outfits (bright white cartoon faces, varied silhouettes & winter gear) ----------------
// Mark Henderson: iconic cartoon orange inmate jumpsuit + winter knit beanie for immediate visual storytelling
const HENDERSON: Outfit = {
  jacket: "#e86a17", pants: "#334d6e", boots: "#181a22",
  hat: "beanie", cap: "#1e293b", beanieCuff: "#f97316", hairTufts: "#2b201b",
  skin: "#f8f9fc", beard: "#2b201b", collar: "#f4f6fa", sash: "#181a24",
  build: "adult", noButtons: true,
};
// Coach Ron Meyer (1982 Patriots Head Coach): navy sideline winter parka (no plaid) + red/navy Patriots cap + headset
const PAT_COACH: Outfit = {
  jacket: "#0f2c64", pants: "#252934", boots: "#161820",
  hat: "cap", cap: "#0f2c64", capPanel: "#c81d25", hairTufts: "#4a382c",
  skin: "#f8f9fc", collar: "#c81d25",
  build: "stout", belly: 1.08, headset: true, noButtons: true,
};
// John Smith #1 (1982 Patriots Home): white helmet w/ red-navy-red stripes & 1982 white facemask, red jersey, white pants
const PAT_KICKER: Outfit = {
  jacket: "#c81d25", pants: "#f2f4f8", boots: "#181a22",
  hat: "helmet", cap: "#f4f6f9", helmetStripe: ["#c81d25", "#0f2c64"], facemask: "#f4f6f9",
  skin: "#f8f9fc", collar: "#f4f6f9",
  build: "adult", jerseyNum: "1", buttons: "#ffffff", jerseyOutline: "#0f2c64", jerseyStripe: ["#f4f6f9", "#0f2c64"],
};
// Patriots Lineman #77 (1982 Patriots Home): white helmet w/ red-navy-red stripes & white facemask, red jersey, white pants
const PAT_PLAYER: Outfit = {
  jacket: "#c81d25", pants: "#f2f4f8", boots: "#181a22",
  hat: "helmet", cap: "#f4f6f9", helmetStripe: ["#c81d25", "#0f2c64"], facemask: "#f4f6f9",
  skin: "#f8f9fc", collar: "#f4f6f9",
  build: "adult", jerseyNum: "77", buttons: "#ffffff", jerseyOutline: "#0f2c64", jerseyStripe: ["#f4f6f9", "#0f2c64"],
};
// Dolphins #54 (1982 Miami Away at Schaefer Stadium): WHITE away jersey w/ aqua #54 outlined in orange, aqua pants, white helmet w/ orange-aqua stripes & grey facemask
const MIA_PLAYER: Outfit = {
  jacket: "#f4f6f9", pants: "#008e97", boots: "#181a22",
  hat: "helmet", cap: "#f4f6f9", helmetStripe: ["#f58220", "#008e97"], facemask: "#8b95a5",
  skin: "#f8f9fc", collar: "#008e97",
  build: "adult", jerseyNum: "54", buttons: "#008e97", jerseyOutline: "#f58220", jerseyStripe: ["#008e97", "#f58220"],
};
// Coach Don Shula (1982 Dolphins Head Coach): aqua winter sideline parka + orange collar + silver hair + headset
const MIA_COACH: Outfit = {
  jacket: "#008e97", pants: "#252934", boots: "#161820",
  hat: "cap", cap: "#008e97", capPanel: "#f58220", hairTufts: "#bcc2cc",
  skin: "#f8f9fc", collar: "#f58220",
  build: "stout", belly: 1.12, headset: true, noButtons: true,
};
// 1982 NFL Referee (Pat Haggerty): WHITE Referee cap + WHITE pants (NFL wore white pants until 2006) + black/white stripes
const REF_OUTFIT: Outfit = {
  jacket: "#f4f5f7", pants: "#f2f4f8", boots: "#14161e",
  hat: "cap", cap: "#f4f6f9", capPanel: "#f4f6f9", hairTufts: "#4a382c",
  skin: "#f8f9fc", collar: "#181a24",
  build: "adult", belly: 1.07, stripes: true,
};
// Snow Golfer (Beat 6): winter knit beanie + argyle/plaid sweater vest
const GOLFER: Outfit = {
  jacket: "#dce2ec", pants: "#2b3a55", boots: "#3b2618",
  hat: "beanie", cap: "#c81d25", beanieCuff: "#f4f5f7", hairTufts: "#4a382c",
  skin: "#f8f9fc", collar: "#1e3a5f", plaid: "#1e3a5f",
  build: "adult",
};
// 1982 Sideline Reporters (Beat 8): winter parka + knit beanie + PRESS lanyard
const REPORTER: Outfit = {
  jacket: "#6b5544", pants: "#252934", boots: "#181a22",
  hat: "beanie", cap: "#3a4354", beanieCuff: "#c82832", hairTufts: "#2b201b",
  skin: "#f8f9fc", collar: "#dce2ec", lanyard: true,
  build: "adult", noButtons: true,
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
  /** Optional parent Object3D (e.g., tractor driverSeatMount) for local-space attachment */
  parent?: THREE.Object3D;
  /** When set with parent, lock actor facing to parent +Z with yaw clamped to [-localYawMax, +localYawMax] */
  localYawMax?: number;
};
type FxItem = {
  key: string; cw: number; ch: number; draw: (p: Pen) => void;
  x: number; y: number; z: number; w: number; h: number; flat?: boolean; rot?: number; soft?: boolean;
};

const addShadow = (fx: FxItem[], x: number, y: number, z: number, light: "day" | "golden" | "night", sc = 1) => {
  const hl = Math.hypot(SUN.x, SUN.z) || 1, ox = -SUN.x / hl, oz = -SUN.z / hl, rot = Math.atan2(-ox, -oz);
  const cc = hexOf(light === "night" ? [0.22, 0.24, 0.38] : [0.32, 0.34, 0.52], 0.90);
  fx.push({ key: `blob|contact|${cc}`, cw: 128, ch: 128, draw: (p) => fxContact(p, cc), x, y: y + 0.018, z, w: 0.56 * sc, h: 0.42 * sc, flat: true, rot });
};

const addSparks = (fx: FxItem[], f: number, f0: number, at: V3, size = 1.15) => {
  const u = (f - f0) / 13;
  if (u < 0 || u >= 1) return;
  fx.push({ key: `sparks|${q(u, 24)}`, cw: 300, ch: 300, draw: (p) => fxSparks(p, q(u, 24)), x: at[0], y: at[1], z: at[2], w: size, h: size });
};

// ---------------- cast factory ----------------
export const createCast = (root: THREE.Group, driverSeatMount?: THREE.Object3D) => {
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
    const speaking = speechOpenAt(f, FPS);

    // ---- Mark Henderson seated on the John Deere Tractor (Beats 1, 3-end, 4, 8) ----
    if (f < 205 || (f >= 630 && f < 980) || f >= 1430) {
      const tr = tractorPosAt(f);
      const isQuipping = f >= 1545 && f <= 1621;
      const hendExpr: Expr | ExprBlend =
        f < 205 ? "grin" :
        f < 980 ? "smile" :
        isQuipping ? (speaking ? "deadpan_talk" : "deadpan") : "deadpan";
      // Mounted directly to tractorGroup.driverSeatMount at local (0, 0.701, -0.82):
      // y = -0.36 nests hips/lower torso down into seat pan (base Y=0.341, shoulders Y=0.847, hands Y=0.822 on wheel rim Y=0.849)
      // scale = 0.76 fits shoulder width (~0.24 m) cleanly inside seat bucket (0.458 m) & fenders
      // localYawMax = 0.21 rad (~12 deg) locks body to tractor +Z forward axis so steering wheel stays in front of torso
      const seatX = driverSeatMount ? 0 : tr.x - Math.sin(tr.rotY) * 0.72;
      const seatY = driverSeatMount ? 0.0 : 0.92;
      const seatZ = driverSeatMount ? 0 : tr.z - Math.cos(tr.rotY) * 0.72;
      chars.push({
        okey: "henderson_driver",
        outfit: HENDERSON,
        parent: driverSeatMount,
        localYawMax: driverSeatMount ? 0.26 : undefined,
        x: seatX,
        y: seatY,
        z: seatZ,
        scale: 0.68,
        shadow: true,
        fo: {
          mode: "sit",
          pose: "steer",
          phase: tr.driving ? (f % 36) / 36 : 0,
          expr: hendExpr,
          facing: 0,
          headYaw: isQuipping ? 0.0 : f < 980 ? -0.18 : -0.08,
          headTilt: isQuipping ? 0 : undefined,
          look: isQuipping ? 0 : undefined,
          tilt: isQuipping ? 0 : f < 980 ? 1.5 : 0,
          seed: 12,
        },
      });
    }

    // ---- Beat 2: Shivering Patriots & Dolphins Players on Snow-Buried Field (205..442, clear of Beat 1 tractor) ----
    if (f >= 205 && f < 442) {
      const shiver = Math.sin(t * 24) * 2.5;
      chars.push({
        okey: "field_pat", outfit: PAT_PLAYER, x: -0.68, y: 0, z: -3.6, scale: 0.96, shadow: true,
        fo: { mode: "stand", pose: "guard", expr: "nervous", facing: 1, tilt: q(shiver, 6), seed: 21 },
      });
      chars.push({
        okey: "field_mia", outfit: MIA_PLAYER, x: 0.68, y: 0, z: -3.6, scale: 0.96, shadow: true,
        fo: { mode: "stand", pose: "guard", expr: "nervous", facing: -1, tilt: q(-shiver, 6), seed: 22 },
      });
    }

    // ---- Beat 3: Coach Ron Meyer waving at SIDELINE_ORIGIN & Inmate Mark Henderson climbing up (550..760) ----
    if (f >= 550 && f < 750) {
      chars.push({
        okey: "ron_meyer", outfit: PAT_COACH, x: SIDELINE_ORIGIN[0], y: 0, z: SIDELINE_ORIGIN[2], scale: 1.02, shadow: true,
        fo: {
          mode: "stand",
          pose: "signal",
          phase: q((t * 2.2) % 1, 16),
          expr: f > 580 && speaking ? "shock" : "stern",
          facing: -1,
          seed: 31,
        },
      });
    }

    // ---- Beat 4: Kicker John Smith running up (f882..915), 4-phase physical kick (f916..938, impact f926) & 3-0 celebration (f940..985) ----
    if (f >= 882 && f < 985) {
      const runU = clamp01((f - 882) / 34);
      const isKicking = f >= 916 && f <= 939;
      const isCelebrating = f > 939;
      const kp = clamp01((f - 916) / 22);
      // From right-side 3/4 camera (+2.45, 1.12, -0.35), screen-right points toward the ball (0, -2.6) & goalposts (0, -13.2).
      // John Smith approaches from behind-left of KICK_SPOT (-0.18, -1.55 -> -0.14, -2.28), facing +1 (screen-right toward ball & goalposts!)
      const kx = -0.22 + runU * 0.07;
      const kz = -1.65 - runU * 0.70;
      const kickTilt = isKicking
        ? (kp < 0.38 ? 6 * (kp / 0.38) : kp < 0.52 ? 6 - 14 * ((kp - 0.38) / 0.14) : -8 * (1 - clamp01((kp - 0.52) / 0.48)))
        : isCelebrating ? -4 : 5;
      chars.push({
        okey: "john_smith_kick",
        outfit: PAT_KICKER,
        x: kx,
        y: 0,
        z: kz,
        scale: 1.0,
        shadow: true,
        fo: {
          mode: isKicking || isCelebrating ? "stand" : "march",
          pose: isKicking ? "kick" : isCelebrating ? "victory" : "default",
          kickPhase: isKicking ? q(kp, 32) : 0,
          phase: q((t * 2.8) % 1, 16),
          expr: isCelebrating ? blendExpr("stern", "grin", f, 942, 6) : "stern",
          facing: isCelebrating ? 0 : 1,
          yaw: isCelebrating ? turnAt(0.72, 0.0, f, 940, 10) : 0.72,
          headYaw: isCelebrating ? turnAt(0.65, 0.0, f, 940, 10) : 0.65,
          tilt: q(kickTilt, 8),
          seed: 41,
        },
      });
      addSparks(fxList, f, 926, [0, 0.35, -2.6], 1.1);
    }

    // ---- Beat 5: Angry Don Shula vs. NFL Referee with Giant Rulebook (960..1205) ----
    if (f >= 960 && f < 1205) {
      const [PX, , PZ] = PROTEST_ORIGIN;
      const shulaShout = f >= 1010 && f <= 1078 && speaking;
      chars.push({
        okey: "don_shula",
        outfit: MIA_COACH,
        x: PX - 0.72,
        y: 0,
        z: PZ,
        scale: 1.03,
        shadow: true,
        fo: {
          mode: "stand",
          pose: "signal",
          phase: q((t * 2.6) % 1, 16),
          expr: shulaShout ? "shock" : "stern",
          facing: 1,
          tilt: 5,
          seed: 51,
        },
      });
      chars.push({
        okey: "ref_rulebook",
        outfit: REF_OUTFIT,
        x: PX + 0.72,
        y: 0,
        z: PZ,
        scale: 1.0,
        shadow: true,
        fo: {
          mode: "stand",
          pose: "count",
          expr: blendExpr("neutral", "deadpan", f, 1105, 6),
          facing: -1,
          headYaw: turnAt(-0.55, 0.0, f, 1105, 16),
          seed: 52,
        },
      });
      fxList.push({
        key: "nfl_rulebook_fx",
        cw: 768,
        ch: 512,
        draw: fxRulebook,
        x: PX + 0.56,
        y: 1.08,
        z: PZ + 0.42,
        w: 0.92,
        h: 0.62,
      });
    }

    // ---- Beat 6: Shivering Golfer in Golf Diorama (1170..1365) ----
    if (f >= 1170 && f < 1365) {
      const [GX, , GZ] = GOLF_ORIGIN;
      chars.push({
        okey: "snow_golfer",
        outfit: GOLFER,
        x: GX + 0.62,
        y: 0.04,
        z: GZ - 0.25,
        scale: 0.98,
        shadow: true,
        fo: {
          mode: "stand",
          pose: f > 1275 ? "victory" : "guard",
          expr: blendExpr("nervous", "grin", f, 1275, 6),
          facing: -1,
          seed: 61,
        },
      });
    }

    // ---- Beat 7: Referee beside 1983 Snowplow Rule Gate (1300..1495) ----
    if (f >= 1300 && f < 1495) {
      const [RX, , RZ] = RULE_ORIGIN;
      chars.push({
        okey: "ref_1983",
        outfit: REF_OUTFIT,
        x: RX - 1.55,
        y: 0,
        z: RZ + 0.45,
        scale: 1.0,
        shadow: true,
        fo: { mode: "stand", pose: "count", expr: "stern", facing: 1, seed: 71 },
      });
      addSparks(fxList, f, 1378, [RX, 0.45, RZ + 0.65], 1.55);
    }

    // ---- Beat 8: Press Scrum Reporters + Lonely Kicker John Smith (1430..TOTAL) ----
    if (f >= 1430) {
      const [PRX, , PRZ] = PRESS_ORIGIN;
      // Reporters interviewing Henderson on tractor (cleanly in front of yellow brush & 100% inside 9:16 frame during B8_press)
      if (f < 1545) {
        for (let i = 0; i < 2; i++) {
          const rx = i === 0 ? PRX - 1.02 : PRX + 0.92;
          const rz = PRZ + 1.55;
          chars.push({
            okey: `reporter_${i}`,
            outfit: i === 0 ? REPORTER : { ...REPORTER, jacket: "#36455a", hat: "beanie", cap: "#252934", beanieCuff: "#dce2ec" },
            x: rx,
            y: 0,
            z: rz,
            scale: 0.92,
            shadow: true,
            fo: {
              mode: "stand",
              pose: "rps",
              phase: q((t * 1.4 + i * 0.3) % 1, 12),
              expr: "shock",
              facing: i === 0 ? 1 : -1,
              seed: 81 + i,
            },
          });
          fxList.push({
            key: "reporter_mic_fx",
            cw: 160,
            ch: 220,
            draw: fxMic,
            x: i === 0 ? rx + 0.32 : rx - 0.32,
            y: 1.22,
            z: rz - 0.14,
            w: 0.22,
            h: 0.30,
          });
        }
      }
      // Lonely kicker John Smith by bench holding the football (clearly visible behind-left, ignored by reporters!)
      chars.push({
        okey: "john_smith_lonely",
        outfit: PAT_KICKER,
        x: PRX - 0.56,
        y: 0,
        z: PRZ - 1.35,
        scale: 0.94,
        shadow: true,
        fo: { mode: "stand", pose: "hold_ball", expr: "deadpan", facing: 0, seed: 85 },
      });
      addSparks(fxList, f, 1480, [PRX - 0.9, 1.55, PRZ + 1.2], 0.95);
      addSparks(fxList, f, 1510, [PRX + 1.1, 1.60, PRZ + 1.0], 0.95);

    }

    // ---- Automatic Living Neck & Eye Motion + Pool Rendering ----
    const neckTiltAt = (seed: number) => q(Math.sin(t * 2.1 + seed * 1.7) * 2.6, 4);
    const neckYawAt = (seed: number) => q(Math.sin(t * 1.3 + seed * 2.3) * 0.08, 12);
    const eyeLookAt = (seed: number, facing: number): number => {
      const ph = Math.floor(t * 1.1 + seed) % 5;
      const dx = ph === 1 ? -0.5 : ph === 3 ? 0.5 : facing * 0.25;
      return q(dx, 4);
    };
    const blinkAt = (seed: number) => {
      const cyc = (f + seed * 17) % 68;
      return cyc < 4 ? 1 : 0;
    };

    chars.forEach((c, idx) => {
      const a = getActor(idx);
      const targetParent = c.parent ?? root;
      if (a.mesh.parent !== targetParent) targetParent.add(a.mesh);
      tmp.set(c.x, c.y + 1.0, c.z);
      if (c.parent) targetParent.localToWorld(tmp);
      const d = cam.position.distanceTo(tmp);
      const [cw, ch, k] = tier(d);
      const mirror = c.mirror ?? false;
      const l2d = light2D(mirror);
      const fo: FrontOpts = {
        ...c.fo,
        light: l2d,
        headTilt: c.fo.headTilt ?? neckTiltAt(c.fo.seed ?? idx),
        headYaw: c.fo.headYaw ?? neckYawAt(c.fo.seed ?? idx),
        look: c.fo.look ?? eyeLookAt(c.fo.seed ?? idx, c.fo.facing ?? 0),
        blink: c.fo.blink ?? blinkAt(c.fo.seed ?? idx),
      };
      const key = `${c.okey}|${exprKey(fo.expr)}|${fkey(fo)}|${l2d}`;
      a.r = pool.req(key, cw, ch, k, (p) => bodyFront(p, c.outfit, fo));
      a.mesh.position.set(c.x, c.y, c.z);
      a.mesh.scale.set(mirror ? -c.scale : c.scale, c.scale, 1);
      if (c.parent && c.localYawMax !== undefined) {
        camLocal.copy(cam.position);
        targetParent.worldToLocal(camLocal);
        const rawYaw = Math.atan2(camLocal.x - c.x, Math.max(0.25, camLocal.z - c.z));
        const clampedYaw = THREE.MathUtils.clamp(rawYaw, -c.localYawMax, c.localYawMax);
        a.mesh.rotation.set(0, clampedYaw, c.roll ?? 0);
      } else {
        const dxC = cam.position.x - c.x, dzC = cam.position.z - c.z;
        const horizD = Math.hypot(dxC, dzC) || 0.001;
        const elev = Math.atan2(cam.position.y - (c.y + 1.0), horizD);
        const pitchComp = elev > 0.28 ? -THREE.MathUtils.clamp((elev - 0.28) * 0.55, 0, 0.35) : 0;
        a.mesh.rotation.set(pitchComp, Math.atan2(dxC, dzC), c.roll ?? 0);
      }
      a.mesh.castShadow = !!c.shadow;
      a.mesh.receiveShadow = !c.parent;
      a.mesh.visible = true;
      if (!c.parent && c.y < 0.08) addShadow(fxList, c.x, c.y, c.z, shotLight, c.scale);
    });
    for (let i = chars.length; i < actors.length; i++) actors[i].mesh.visible = false;

    fxList.forEach((fx, idx) => {
      const o = getFx(idx);
      o.r = pool.req(fx.key, fx.cw, fx.ch, 1, fx.draw);
      o.use(!!fx.soft);
      o.mesh.position.set(fx.x, fx.y, fx.z);
      o.mesh.scale.set(fx.w, fx.h, 1);
      if (fx.flat) o.mesh.rotation.set(-Math.PI / 2, 0, fx.rot ?? 0);
      else o.mesh.rotation.set(0, Math.atan2(cam.position.x - fx.x, cam.position.z - fx.z), 0);
      o.mesh.visible = true;
    });
    for (let i = fxList.length; i < fxs.length; i++) fxs[i].mesh.visible = false;

    pool.flush();
    for (let i = 0; i < chars.length; i++) actors[i].bind();
    for (let i = 0; i < fxList.length; i++) fxs[i].bind();
  };

  return { update };
};
