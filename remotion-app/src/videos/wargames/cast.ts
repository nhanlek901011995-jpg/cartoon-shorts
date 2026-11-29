// WWE WarGames cast & FX manager: Y-billboard characters and unlit FX/hornet cards on layer NOINK.
import * as THREE from "three";
import { NOINK } from "./ink";
import { cardShade, CARD_K } from "./cardshade";
import { MAT_Y, TV_X, TV_Z, JAR_X, JAR_Z, RING1_X, RING2_X, clamp01, smooth } from "./story";
import {
  drawWrestler,
  drawDusty,
  drawReferee,
  drawHornet,
  drawFxSign,
  drawFlyingChair,
  drawWoodSplinters,
  WrestlerOpts,
} from "./toon";

const CW = 600;
const CH = 1000;
const SU = 0.00216; // 1000 design units = 2.16 m
const CHAR_GEO = (() => {
  const g = new THREE.PlaneGeometry(CW * SU, CH * SU);
  // Soles sit at y = 975 in 600x1000 design space -> shift origin to feet
  g.translate(0, (975 - 500) * SU, 0);
  return g;
})();
const FX_GEO = new THREE.PlaneGeometry(1, 1);

const blankTex = (() => {
  const c = document.createElement("canvas");
  c.width = c.height = 2;
  return new THREE.CanvasTexture(c);
})();

/** Face a mesh horizontally toward the camera (Y-billboard) so characters stay grounded. */
function faceCameraY(obj: THREE.Object3D, cam: THREE.PerspectiveCamera) {
  obj.rotation.set(0, Math.atan2(cam.position.x - obj.position.x, cam.position.z - obj.position.z), 0);
}

class TexCache {
  private map = new Map<string, THREE.CanvasTexture>();

  get(key: string, draw: (ctx: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
    let tex = this.map.get(key);
    if (!tex) {
      const cv = document.createElement("canvas");
      cv.width = CW;
      cv.height = CH;
      const ctx = cv.getContext("2d")!;
      ctx.clearRect(0, 0, CW, CH);
      draw(ctx);
      tex = new THREE.CanvasTexture(cv);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      tex.needsUpdate = true;
      this.map.set(key, tex);
    }
    return tex;
  }
}

type CharSlot = {
  mesh: THREE.Mesh;
  mat: THREE.MeshLambertMaterial;
  dmat: THREE.MeshDepthMaterial;
};

type FxSlot = {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
};

const h01 = (i: number, k = 0) => {
  const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

export class CastManager {
  private root: THREE.Group;
  private cache = new TexCache();
  private chars: CharSlot[] = [];
  private fxs: FxSlot[] = [];
  private ci = 0;
  private fi = 0;

  constructor(root: THREE.Group) {
    this.root = root;
  }

  private nextChar(): CharSlot {
    if (this.ci >= this.chars.length) {
      const mat = cardShade(
        new THREE.MeshLambertMaterial({ map: blankTex, alphaTest: 0.45, side: THREE.DoubleSide })
      );
      mat.alphaToCoverage = false;
      const dmat = new THREE.MeshDepthMaterial({
        depthPacking: THREE.RGBADepthPacking,
        map: blankTex,
        alphaTest: 0.45,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(CHAR_GEO, mat);
      mesh.customDepthMaterial = dmat;
      mesh.onBeforeRender = (r) => {
        const rt = r.getRenderTarget();
        CARD_K.uPx.value = (rt ? rt.height : r.domElement.height) / 1920;
      };
      mesh.castShadow = false;
      mesh.receiveShadow = true;
      mesh.rotation.order = "YXZ";
      mesh.renderOrder = 1;
      mesh.layers.set(NOINK);
      mesh.visible = false;
      this.root.add(mesh);
      this.chars.push({ mesh, mat, dmat });
    }
    return this.chars[this.ci++];
  }

  private nextFx(): FxSlot {
    if (this.fi >= this.fxs.length) {
      const mat = new THREE.MeshBasicMaterial({
        map: blankTex,
        transparent: true,
        alphaTest: 0.45,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(FX_GEO, mat);
      mesh.renderOrder = 2;
      mesh.layers.set(NOINK);
      mesh.visible = false;
      this.root.add(mesh);
      this.fxs.push({ mesh, mat });
    }
    return this.fxs[this.fi++];
  }

  private placeWrestler(
    cam: THREE.PerspectiveCamera,
    opts: WrestlerOpts,
    x: number,
    y: number,
    z: number,
    scale = 1,
    mirror = false,
    roll = 0
  ) {
    const slot = this.nextChar();
    const key = `w|${opts.team}|${opts.pose}|${opts.expr}|${opts.blink ? 1 : 0}|${opts.hasChair ? 1 : 0}|${opts.climbPhase ?? 0}|${opts.variant ?? 0}`;
    const tex = this.cache.get(key, (ctx) => drawWrestler(ctx, opts));
    slot.mat.map = tex;
    slot.dmat.map = tex;
    slot.mesh.visible = true;
    slot.mesh.position.set(x, y, z);
    faceCameraY(slot.mesh, cam);
    slot.mesh.rotation.z = roll;
    slot.mesh.scale.set(mirror ? -scale : scale, scale, scale);
  }

  private placeDusty(
    cam: THREE.PerspectiveCamera,
    pose: "watch" | "point",
    blink: boolean,
    x: number,
    y: number,
    z: number,
    scale = 1
  ) {
    const slot = this.nextChar();
    const key = `dusty|${pose}|${blink ? 1 : 0}`;
    const tex = this.cache.get(key, (ctx) => drawDusty(ctx, { pose, blink }));
    slot.mat.map = tex;
    slot.dmat.map = tex;
    slot.mesh.visible = true;
    slot.mesh.position.set(x, y, z);
    faceCameraY(slot.mesh, cam);
    slot.mesh.scale.set(scale, scale, scale);
  }

  private placeReferee(
    cam: THREE.PerspectiveCamera,
    wave: boolean,
    x: number,
    y: number,
    z: number,
    scale = 0.95
  ) {
    const slot = this.nextChar();
    const key = `ref|${wave ? 1 : 0}`;
    const tex = this.cache.get(key, (ctx) => drawReferee(ctx, { wave }));
    slot.mat.map = tex;
    slot.dmat.map = tex;
    slot.mesh.visible = true;
    slot.mesh.position.set(x, y, z);
    faceCameraY(slot.mesh, cam);
    slot.mesh.scale.set(scale, scale, scale);
  }

  private placeHornet(cam: THREE.PerspectiveCamera, x: number, y: number, z: number, scale = 0.36, mirror = false) {
    const slot = this.nextFx();
    const tex = this.cache.get("hornet", (ctx) => drawHornet(ctx));
    slot.mat.map = tex;
    slot.mesh.visible = true;
    slot.mesh.position.set(x, y, z);
    slot.mesh.quaternion.copy(cam.quaternion);
    slot.mesh.scale.set((mirror ? -1 : 1) * scale * 0.75, scale, 1);
  }

  private placeSign(cam: THREE.PerspectiveCamera, text: string, bg: string, x: number, y: number, z: number, scale = 1.6) {
    const slot = this.nextFx();
    const key = `sign|${text}|${bg}`;
    const tex = this.cache.get(key, (ctx) => drawFxSign(ctx, text, bg));
    slot.mat.map = tex;
    slot.mesh.visible = true;
    slot.mesh.position.set(x, y, z);
    slot.mesh.quaternion.copy(cam.quaternion);
    slot.mesh.scale.set(scale * 0.75, scale, 1);
  }

  private placeFlyingChair(cam: THREE.PerspectiveCamera, x: number, y: number, z: number, rotZ: number, scale = 1.1) {
    const slot = this.nextFx();
    const tex = this.cache.get("flyingChair", (ctx) => drawFlyingChair(ctx));
    slot.mat.map = tex;
    slot.mesh.visible = true;
    slot.mesh.position.set(x, y, z);
    slot.mesh.quaternion.copy(cam.quaternion);
    slot.mesh.rotateZ(rotZ);
    slot.mesh.scale.set(scale * 0.75, scale, 1);
  }

  private placeSplinters(cam: THREE.PerspectiveCamera, x: number, y: number, z: number, rotZ: number, scale = 1.6) {
    const slot = this.nextFx();
    const tex = this.cache.get("splinters", (ctx) => drawWoodSplinters(ctx));
    slot.mat.map = tex;
    slot.mesh.visible = true;
    slot.mesh.position.set(x, y, z);
    slot.mesh.quaternion.copy(cam.quaternion);
    slot.mesh.rotateZ(rotZ);
    slot.mesh.scale.set(scale * 0.75, scale, 1);
  }

  update(shotId: number, f: number, cam: THREE.PerspectiveCamera, _sunDir: THREE.Vector3) {
    this.ci = 0;
    this.fi = 0;

    const blink = (seed: number) => (f + seed * 17) % 110 < 4;

    if (shotId === 1) {
      // Shot 1 (0..237): All 10 wrestlers (5 red vs 5 blue) brawling across Ring 1 & Ring 2
      for (let i = 0; i < 10; i++) {
        const team = i < 5 ? "red" : "blue";
        const pair = i % 5;
        const ringX = pair < 2 ? RING1_X : pair > 2 ? RING2_X : 0;
        const baseZ = (pair % 2 === 0 ? -0.75 : 0.75) + (h01(i, 1) - 0.5) * 0.5;
        const phase = f * 0.14 + i * 1.3;
        const dx = (team === "red" ? -0.48 : 0.48) + Math.sin(phase) * 0.25;
        const dz = Math.cos(phase * 0.8) * 0.22;
        const hop = Math.abs(Math.sin(phase * 1.5)) * 0.08;
        const pose = (f + i * 7) % 28 < 10 ? "punch" : "brawl";
        const expr = pose === "punch" ? "angry" : i % 3 === 0 ? "grin" : "angry";
        this.placeWrestler(
          cam,
          { team, pose, expr, blink: blink(i), variant: i },
          ringX + dx,
          MAT_Y + hop,
          baseZ + dz,
          0.95 + h01(i, 2) * 0.1,
          team === "blue"
        );
      }
    } else if (shotId === 2) {
      // Beat 2 (237..632): Dusty Rhodes watching retro TV (237..419), hidden during blueprint (419..632)
      if (f < 419) {
        const pose = f >= 330 ? "point" : "watch";
        this.placeDusty(cam, pose, blink(99), TV_X - 1.1, 0.01, TV_Z - 1.0, 1.0);
      }
    } else if (shotId === 3) {
      // Shot 3 (632..1017): 2 wrestlers brawling inside cage, 8 in holding shark cages, 1 charging at f=920..1017
      const p1 = f * 0.15;
      this.placeWrestler(
        cam,
        { team: "red", pose: f % 24 < 10 ? "punch" : "brawl", expr: "angry", blink: blink(1) },
        RING1_X + 0.5 + Math.sin(p1) * 0.35,
        MAT_Y + Math.abs(Math.sin(p1 * 1.3)) * 0.06,
        Math.cos(p1) * 0.3,
        1.0,
        false
      );
      this.placeWrestler(
        cam,
        { team: "blue", pose: (f + 12) % 24 < 10 ? "punch" : "brawl", expr: "angry", blink: blink(2) },
        RING2_X - 0.5 - Math.sin(p1) * 0.35,
        MAT_Y + Math.abs(Math.cos(p1 * 1.3)) * 0.06,
        -Math.cos(p1) * 0.3,
        1.0,
        true
      );

      // 8 wrestlers in the 2 holding shark cages (x = -2.8 / +2.8, z = 7.5)
      // At f = 920..1017, wrestler #0 (red) charges down the ramp z = 7.5 -> 2.0
      for (let i = 0; i < 8; i++) {
        const team = i < 4 ? "red" : "blue";
        const cageX = team === "red" ? -2.8 : 2.8;
        const slotIdx = i % 4;
        if (i === 0 && f >= 920) {
          const u = smooth((f - 920) / (1017 - 920));
          // 1) Run from holding cage (-2.8, 7.5) to doorway approach (-0.6, 4.6)
          // 2) Climb ramp to MAT_Y (0.835) BEFORE doorway (z=2.6), then leap cleanly OVER the top rope (y=2.055 at z=2.16)
          // 3) Angle slightly left (-0.6 -> -1.25) inside Ring 1 to clear the corner post at (-0.2, 2.2)
          const p1 = clamp01(u / 0.36);
          const p2 = clamp01((u - 0.36) / 0.64);
          const x = -2.8 + (-0.6 - -2.8) * smooth(p1) - 0.65 * smooth(p2);
          const z = 7.5 - 2.9 * smooth(p1) - 3.6 * p2;
          const baseH = MAT_Y * smooth(clamp01((u - 0.25) / 0.30));
          const jumpU = clamp01((u - 0.55) / 0.30);
          const jumpArc = jumpU > 0 && jumpU < 1 ? 1.45 * Math.sin(jumpU * Math.PI) : 0;
          const stride = jumpArc > 0 ? 0 : Math.abs(Math.sin(f * 0.35)) * 0.1;
          this.placeWrestler(
            cam,
            { team: "red", pose: jumpArc > 0.2 ? "charge" : "charge", expr: "angry", blink: false, variant: 0 },
            x,
            baseH + jumpArc + stride,
            z,
            1.08,
            false
          );
        } else {
          const ox = (slotIdx % 2 === 0 ? -0.35 : 0.35);
          const oz = (slotIdx < 2 ? -0.3 : 0.3);
          const bob = Math.abs(Math.sin(f * 0.1 + i)) * 0.03;
          this.placeWrestler(
            cam,
            { team, pose: "brawl", expr: i % 2 === 0 ? "angry" : "grin", blink: blink(i + 10) },
            cageX + ox,
            bob,
            7.5 + oz,
            0.95,
            team === "blue"
          );
        }
      }
    } else if (shotId === 4) {
      // Shot 4 (1017..1217): Flying steel chairs + shattering wooden table (1017..1083), then launch Ring 1 -> Ring 2
      if (f < 1083) {
        const u = clamp01((f - 1017) / (1083 - 1017));
        // Red #1 in Ring 1 hurling chairs
        this.placeWrestler(
          cam,
          { team: "red", pose: u < 0.35 ? "chair" : "punch", expr: "grin", hasChair: u < 0.35, blink: blink(3), variant: 0 },
          RING1_X - 0.3,
          MAT_Y,
          0.2,
          1.02,
          false
        );
        // Red #2 on Ring 2 slamming toward the wooden table (breaks at f = 1055)
        this.placeWrestler(
          cam,
          { team: "red", pose: f >= 1055 ? "punch" : "brawl", expr: "angry", blink: blink(11), variant: 1 },
          RING2_X - 0.65,
          MAT_Y + (f >= 1042 && f < 1058 ? 0.55 * Math.sin(clamp01((f - 1042) / 16) * Math.PI) : 0),
          -0.35,
          0.98,
          false
        );
        this.placeWrestler(
          cam,
          { team: "blue", pose: "brawl", expr: "shock", blink: blink(4), variant: 5 },
          RING1_X + 0.85,
          MAT_Y,
          -0.15,
          0.98,
          true
        );

        // 3 spinning steel chairs flying across the double-ring cage
        const c1 = clamp01((f - 1017) / 38);
        if (c1 < 1) {
          this.placeFlyingChair(cam, -2.0 + 4.4 * c1, 2.2 + 1.4 * Math.sin(c1 * Math.PI), 0.35, f * 0.28, 3.2);
        }
        const c2 = clamp01((f - 1026) / 42);
        if (c2 > 0 && c2 < 1) {
          this.placeFlyingChair(cam, 2.2 - 4.2 * c2, 2.4 + 1.5 * Math.sin(c2 * Math.PI), -0.35, -f * 0.32, 3.0);
        }
        const c3 = clamp01((f - 1038) / 40);
        if (c3 > 0 && c3 < 1) {
          this.placeFlyingChair(cam, -1.2 + 3.2 * c3, 2.6 + 1.2 * Math.sin(c3 * Math.PI), 0.1, f * 0.35, 3.0);
        }

        // Wood splinters + CRASH! when table shatters at f = 1055
        if (f >= 1055) {
          const su = clamp01((f - 1055) / 28);
          this.placeSplinters(cam, RING2_X, MAT_Y + 0.85 + 1.1 * Math.sin(su * Math.PI * 0.7), 0.15, su * 0.6, 1.7 + su * 0.4);
          this.placeSign(cam, "CRASH!", "#ff9f1c", RING2_X, MAT_Y + 1.9, 0.35, 1.45);
        }
      } else if (f < 1175) {
        const u = clamp01((f - 1083) / (1175 - 1083));
        // Hero in Ring 1
        this.placeWrestler(
          cam,
          { team: "red", pose: u < 0.25 ? "punch" : "brawl", expr: "angry", blink: false, variant: 0 },
          RING1_X - 0.4,
          MAT_Y,
          0.1,
          1.02,
          false
        );
        // 3rd wrestler watching/taunting from Ring 2 corner
        this.placeWrestler(
          cam,
          { team: "red", pose: "brawl", expr: "grin", blink: blink(11), variant: 1 },
          RING2_X + 1.15,
          MAT_Y,
          -0.8,
          0.98,
          true
        );
        // Rival launched in high parabolic arc from Ring 1 (-2.4) to Ring 2 (+2.4)
        const arcX = RING1_X + (RING2_X - RING1_X) * u;
        const arcY = MAT_Y + 2.6 * 4 * u * (1 - u);
        this.placeWrestler(
          cam,
          { team: "blue", pose: "thrown", expr: "shock", blink: false, variant: 5 },
          arcX,
          arcY,
          0,
          0.98,
          true,
          u * Math.PI * 1.5
        );
      } else {
        // Crash landing onto Ring 2 + BAM! FX
        this.placeWrestler(
          cam,
          { team: "red", pose: "brawl", expr: "grin", blink: blink(3), variant: 0 },
          RING1_X - 0.4,
          MAT_Y,
          0.1,
          1.02,
          false
        );
        this.placeWrestler(
          cam,
          { team: "red", pose: "brawl", expr: "grin", blink: blink(11), variant: 1 },
          RING2_X + 1.15,
          MAT_Y,
          -0.8,
          0.98,
          true
        );
        this.placeWrestler(
          cam,
          { team: "blue", pose: "thrown", expr: "hurt", blink: false, variant: 5 },
          RING2_X,
          MAT_Y + 0.48,
          0.45,
          0.98,
          true,
          Math.PI * 0.45
        );
        if (f < 1205) {
          const pop = 1 + Math.sin(clamp01((f - 1175) / 15) * Math.PI) * 0.35;
          this.placeSign(cam, "BAM!", "#ff4d2e", RING2_X, MAT_Y + 1.55, 0.35, 1.55 * pop);
        }
      }
    } else if (shotId === 5) {
      // Shot 5 (1217..1403): Keep 3 wrestlers in cage (2 Red + 1 Blue) + Referee FORFEIT!
      if (f < 1295) {
        this.placeWrestler(
          cam,
          { team: "red", pose: "chair", expr: "angry", hasChair: true, blink: blink(5), variant: 0 },
          -2.1,
          MAT_Y,
          0.2,
          1.02,
          false
        );
        this.placeWrestler(
          cam,
          { team: "red", pose: "brawl", expr: "grin", blink: blink(12), variant: 1 },
          RING1_X + 1.0,
          MAT_Y,
          -0.7,
          0.98,
          false
        );
        this.placeWrestler(
          cam,
          { team: "blue", pose: "brawl", expr: "hurt", blink: blink(6), variant: 5 },
          RING2_X,
          MAT_Y,
          -0.2,
          0.98,
          true
        );
      } else {
        let climbY = 1.15;
        if (f < 1365) {
          const u = smooth((f - 1295) / (1365 - 1295));
          climbY = 1.15 + 2.4 * u;
        } else {
          const u = smooth((f - 1365) / (1403 - 1365));
          climbY = 3.55 - 2.4 * u * u;
        }
        const climbPhase = (f < 1365 ? Math.floor((f - 1295) / 7) % 2 : 0) as 0 | 1;
        this.placeWrestler(
          cam,
          { team: "blue", pose: "climb", expr: f >= 1365 ? "hurt" : "shock", climbPhase, blink: false, variant: 5 },
          4.78,
          climbY,
          1.1,
          0.98,
          true
        );
        this.placeWrestler(
          cam,
          { team: "red", pose: "brawl", expr: "grin", blink: blink(13), variant: 0 },
          RING2_X - 0.6,
          MAT_Y,
          -0.5,
          1.02,
          false
        );
        this.placeWrestler(
          cam,
          { team: "red", pose: "brawl", expr: "angry", blink: blink(14), variant: 1 },
          RING1_X + 0.8,
          MAT_Y,
          -0.6,
          0.98,
          false
        );
        this.placeReferee(cam, true, 3.1, MAT_Y, 1.55, 0.95);
        this.placeSign(cam, "FORFEIT!", "#e63946", 3.25, MAT_Y + 2.35, 2.85, 1.5);
      }
    } else if (shotId === 6) {
      // Shot 6 (1403..1602): 10 cartoon hornets buzzing inside the mason jar at (OFFSTAGE_X, 1.3..2.3, 6.0)
      for (let i = 0; i < 10; i++) {
        const sp = 0.22 + h01(i, 1) * 0.16;
        const ph = i * 1.9;
        const hx = JAR_X + Math.sin(f * sp + ph) * 0.34;
        const hy = 1.65 + Math.sin(f * (sp * 1.3) + ph * 1.7) * 0.34;
        const hz = JAR_Z + Math.cos(f * sp * 0.9 + ph) * 0.30;
        const mirror = Math.cos(f * sp + ph) < 0;
        this.placeHornet(cam, hx, hy, hz, 0.34, mirror);
      }
    } else if (shotId === 7 || shotId === 8) {
      // Shot 7 & 8 (1602..2002): DING! card at 1602..1630, then 5v5 Bloodline collision in center
      if (f < 1630) {
        const pop = 1 + Math.sin(clamp01((f - 1602) / 14) * Math.PI) * 0.25;
        this.placeSign(cam, "DING!", "#f4c430", 0, 2.75, 0.8, 1.75 * pop);
      }
      const converge = clamp01((f - 1602) / 28);
      for (let i = 0; i < 10; i++) {
        const team = i < 5 ? "red" : "blue";
        const row = i % 5;
        const startX = team === "red" ? -2.8 : 2.8;
        const clashX = (team === "red" ? -0.55 : 0.55) + (row - 2) * 0.45;
        const x = startX + (clashX - startX) * smooth(converge) + Math.sin(f * 0.16 + i) * 0.2;
        const z = (row - 2) * 0.55 + Math.cos(f * 0.13 + i) * 0.2;
        const hop = Math.abs(Math.sin(f * 0.2 + i * 0.9)) * 0.08;
        const pose = converge < 0.85 ? "charge" : (f + i * 5) % 22 < 9 ? "punch" : "brawl";
        this.placeWrestler(
          cam,
          { team, pose, expr: "angry", blink: blink(i + 20), variant: i },
          x,
          MAT_Y + hop,
          z,
          0.98,
          team === "blue"
        );
      }
    }

    // Hide unused slots
    for (let i = this.ci; i < this.chars.length; i++) this.chars[i].mesh.visible = false;
    for (let i = this.fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
  }
}
