// Static & animated 3D world geometry for "The Snowplow Game" (1982 Schaefer Stadium, Foxborough).
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import {
  KICK_SPOT,
  GOLF_ORIGIN,
  RULE_ORIGIN,
  PRESS_ORIGIN,
  sweepArcPos,
} from "./story";
import {
  snowTurfTex,
  clearedTurfTex,
  winterCrowdBowlTex,
  scoreboardTex,
  snowplowRulePlaqueTex,
  noTractorsSignTex,
  golfSnowTex,
  rep,
} from "./paint";
import { twoTone } from "./shade";
import { NOINK } from "./ink";
import { pbrConcrete, pbrMetal, pbrWood, pbrTurf } from "../_shared/pbr";
import { makeContactShadow, makeLightShaft, makeDustMotes } from "../_shared/dressing";

export type Kit = Record<string, THREE.Object3D>;
export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

const mats = new Map<string, THREE.Material>();
export const lam = (key: string, make: () => THREE.MeshLambertMaterialParameters) => {
  let m = mats.get(key) as THREE.MeshLambertMaterial | undefined;
  if (!m) {
    m = twoTone(new THREE.MeshLambertMaterial(make()));
    mats.set(key, m);
  }
  return m;
};

const f32 = (a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute) => {
  const out = new Float32Array(a.count * a.itemSize);
  for (let i = 0; i < a.count; i++) {
    for (let k = 0; k < a.itemSize; k++) out[i * a.itemSize + k] = a.getComponent(i, k);
  }
  return new THREE.Float32BufferAttribute(out, a.itemSize);
};

export const quad = (
  a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3,
  u1 = 1, v1 = 1, u0 = 0, v0 = 0
) => {
  const g = new THREE.BufferGeometry();
  const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(d, a)).normalize();
  g.setAttribute("position", new THREE.Float32BufferAttribute([a, b, c, a, c, d].flatMap((v) => [v.x, v.y, v.z]), 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute([0, 1, 2, 3, 4, 5].flatMap(() => [n.x, n.y, n.z]), 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute([u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1], 2));
  return g;
};

export const boxGeo = (min: THREE.Vector3, max: THREE.Vector3, tile = 0, bottom = false) => {
  const [x0, y0, z0] = [min.x, min.y, min.z];
  const [x1, y1, z1] = [max.x, max.y, max.z];
  const t = (a: number) => (tile ? a / tile : 1);
  const w = x1 - x0, h = y1 - y0, d = z1 - z0;
  const faces = [
    quad(V(x0, y0, z1), V(x1, y0, z1), V(x1, y1, z1), V(x0, y1, z1), t(w), t(h)),
    quad(V(x1, y0, z0), V(x0, y0, z0), V(x0, y1, z0), V(x1, y1, z0), t(w), t(h)),
    quad(V(x0, y0, z0), V(x0, y0, z1), V(x0, y1, z1), V(x0, y1, z0), t(d), t(h)),
    quad(V(x1, y0, z1), V(x1, y0, z0), V(x1, y1, z0), V(x1, y1, z1), t(d), t(h)),
    quad(V(x0, y1, z1), V(x1, y1, z1), V(x1, y1, z0), V(x0, y1, z0), t(w), t(d)),
  ];
  if (bottom) faces.push(quad(V(x0, y0, z0), V(x1, y0, z0), V(x1, y0, z1), V(x0, y0, z1), t(w), t(d)));
  return mergeGeometries(faces, false);
};

export class Batch {
  private g = new Map<THREE.Material, THREE.BufferGeometry[]>();
  add(geo: THREE.BufferGeometry, mat: THREE.Material, m?: THREE.Matrix4) {
    const src = geo.index ? geo.toNonIndexed() : geo;
    const x = new THREE.BufferGeometry();
    x.setAttribute("position", f32(src.attributes.position));
    if (src.attributes.normal) x.setAttribute("normal", f32(src.attributes.normal));
    else x.computeVertexNormals();
    x.setAttribute(
      "uv",
      src.attributes.uv
        ? f32(src.attributes.uv)
        : new THREE.Float32BufferAttribute(new Float32Array(src.attributes.position.count * 2), 2)
    );
    if (m) x.applyMatrix4(m);
    const l = this.g.get(mat);
    if (l) l.push(x);
    else this.g.set(mat, [x]);
  }
  build(parent: THREE.Object3D, cast = true, receive = true) {
    for (const [mat, list] of this.g) {
      const mesh = new THREE.Mesh(mergeGeometries(list, false), mat);
      mesh.castShadow = cast;
      mesh.receiveShadow = receive;
      mesh.matrixAutoUpdate = false;
      parent.add(mesh);
    }
    this.g.clear();
  }
}

function fitGlb(src: THREE.Object3D, targetH: number, centerY: boolean): THREE.Group {
  const wrap = new THREE.Group();
  const clone = src.clone(true);
  clone.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  wrap.add(clone);
  wrap.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(clone);
  const size = box.getSize(new THREE.Vector3());
  const ctr = box.getCenter(new THREE.Vector3());
  const s = targetH / Math.max(size.y, 1e-4);
  clone.scale.multiplyScalar(s);
  clone.position.set(-ctr.x * s, centerY ? -ctr.y * s : -box.min.y * s, -ctr.z * s);
  return wrap;
}

export type StadiumRig = {
  tractorGroup: THREE.Group;
  brushCyl: THREE.Group;
  wheels: THREE.Mesh[];
  tractorSpray: THREE.Group;
  clearedArc: THREE.Mesh;
  sbScreen0: THREE.Mesh;
  sbScreen3: THREE.Mesh;
  football: THREE.Object3D;
  golfGroup: THREE.Group;
  mowerGroup: THREE.Group;
  golfPatch: THREE.Mesh;
  ruleGroup: THREE.Group;
  plaqueGroup: THREE.Group;
  pressGroup: THREE.Group;
  snowPoints: THREE.Points;
  updateSnow: (t: number) => void;
  crowdFlashes: THREE.Sprite[];
  dustUpdates: ((t: number) => void)[];
};

function makeClearedArcRibbon(parent: THREE.Object3D): THREE.Mesh {
  const SEGS = 48;
  const halfW = 0.72;
  const pos: number[] = [];
  const norm: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];

  for (let i = 0; i <= SEGS; i++) {
    const u = i / SEGS;
    const { x, z, rotY } = sweepArcPos(u);
    const rx = Math.cos(rotY);
    const rz = -Math.sin(rotY);
    pos.push(x - rx * halfW, 0.024, z - rz * halfW);
    pos.push(x + rx * halfW, 0.024, z + rz * halfW);
    norm.push(0, 1, 0, 0, 1, 0);
    uv.push(0, u * 4, 1, u * 4);
    if (i < SEGS) {
      const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
      idx.push(a, c, b, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(norm, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.setDrawRange(0, 0);

  const mat = pbrTurf("cleared_green_arc_v1", {
    customMap: clearedTurfTex(),
    stripes: 6,
    bumpScale: 0.03,
    roughness: 0.84,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function makeSnowplowTractor(parent: THREE.Object3D) {
  const g = new THREE.Group();
  const jdGreen = lam("jdGreen", () => ({ color: "#349e3e" }));
  const jdYellow = lam("jdYellow", () => ({ color: "#f5c82e" }));
  const snowMat = lam("snowBrush", () => ({ color: "#f4f8ff" }));
  const darkMetal = new THREE.MeshPhongMaterial({ color: "#1d222c", shininess: 48, specular: "#4a5468" });
  const rubberMat = new THREE.MeshPhongMaterial({ color: "#171920", shininess: 24, specular: "#363b48" });
  const seatMat = new THREE.MeshStandardMaterial({ color: "#6e4226", roughness: 0.65, metalness: 0.05 });

  // Chassis + rear fenders
  const chassis = new THREE.Mesh(boxGeo(V(-0.46, 0.24, -0.78), V(0.46, 0.50, 0.72), 0, true), jdGreen);
  chassis.castShadow = chassis.receiveShadow = true;
  g.add(chassis);

  // Hood (front +Z)
  const hood = new THREE.Mesh(boxGeo(V(-0.34, 0.50, 0.08), V(0.34, 0.94, 0.82), 0, true), jdGreen);
  hood.castShadow = hood.receiveShadow = true;
  g.add(hood);

  // Yellow John Deere side stripes + front grille
  const stripeL = new THREE.Mesh(boxGeo(V(-0.355, 0.74, 0.12), V(-0.335, 0.84, 0.80), 0, true), jdYellow);
  const stripeR = new THREE.Mesh(boxGeo(V(0.335, 0.74, 0.12), V(0.355, 0.84, 0.80), 0, true), jdYellow);
  const grille = new THREE.Mesh(boxGeo(V(-0.28, 0.54, 0.80), V(0.28, 0.90, 0.85), 0, true), jdYellow);
  g.add(stripeL, stripeR, grille);

  // Twin HDR glowing headlights (NOINK)
  const lampMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.1, 1.4) });
  for (const sx of [-0.22, 0.22]) {
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.06, 12), lampMat);
    lamp.rotation.x = Math.PI / 2;
    lamp.position.set(sx, 0.76, 0.86);
    lamp.layers.set(NOINK);
    g.add(lamp);
  }

  // Exhaust stack
  const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.55, 10), darkMetal);
  stack.position.set(-0.24, 1.15, 0.56);
  stack.castShadow = true;
  g.add(stack);

  // Saddle-brown seat + steering wheel
  const seatBase = new THREE.Mesh(boxGeo(V(-0.26, 0.52, -0.52), V(0.26, 0.64, -0.14), 0, true), seatMat);
  const seatBack = new THREE.Mesh(boxGeo(V(-0.26, 0.64, -0.56), V(0.26, 0.92, -0.44), 0, true), seatMat);
  seatBase.castShadow = seatBack.castShadow = true;
  g.add(seatBase, seatBack);

  const steerCol = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 0.45, 8), darkMetal);
  steerCol.position.set(0, 0.82, 0.05);
  steerCol.rotation.x = -0.45;
  const steerRim = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.026, 8, 18), darkMetal);
  steerRim.position.set(0, 1.0, -0.05);
  steerRim.rotation.x = Math.PI / 2 - 0.45;
  g.add(steerCol, steerRim);

  // 4 Wheels (chunky tires + yellow rims)
  const wheels: THREE.Mesh[] = [];
  const wheelSpecs: [number, number, number, number, number][] = [
    [-0.50, 0.36, -0.46, 0.36, 0.24],
    [0.50, 0.36, -0.46, 0.36, 0.24],
    [-0.44, 0.25, 0.52, 0.25, 0.18],
    [0.44, 0.25, 0.52, 0.25, 0.18],
  ];
  for (const [wx, wy, wz, r, w] of wheelSpecs) {
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(r, r, w, 16), rubberMat);
    tire.rotation.z = Math.PI / 2;
    tire.position.set(wx, wy, wz);
    tire.castShadow = tire.receiveShadow = true;
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.56, r * 0.56, w + 0.02, 12), jdYellow);
    tire.add(rim);
    g.add(tire);
    wheels.push(tire);
  }

  // Front rotary bristle snow sweeper
  const armL = new THREE.Mesh(boxGeo(V(-0.32, 0.28, 0.72), V(-0.22, 0.38, 1.25), 0, true), darkMetal);
  const armR = new THREE.Mesh(boxGeo(V(0.22, 0.28, 0.72), V(0.32, 0.38, 1.25), 0, true), darkMetal);
  const shroud = new THREE.Mesh(boxGeo(V(-0.78, 0.38, 0.98), V(0.78, 0.54, 1.44), 0, true), jdYellow);
  shroud.castShadow = true;
  g.add(armL, armR, shroud);

  const brushCyl = new THREE.Group();
  brushCyl.position.set(0, 0.26, 1.22);
  brushCyl.rotation.y = 0.24; // angled like a real snow sweeper
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.23, 1.46, 14), darkMetal);
  drum.rotation.z = Math.PI / 2;
  drum.castShadow = true;
  brushCyl.add(drum);
  for (let i = 0; i < 6; i++) {
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.08, 12), i % 2 === 0 ? jdYellow : snowMat);
    ring.rotation.z = Math.PI / 2;
    ring.position.x = -0.58 + i * 0.23;
    brushCyl.add(ring);
  }
  g.add(brushCyl);

  // Snow spray puffs kicked ahead of the brush
  const tractorSpray = new THREE.Group();
  tractorSpray.position.set(-0.35, 0.25, 1.38);
  for (let i = 0; i < 6; i++) {
    const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(0.11 + (i % 3) * 0.05, 0), snowMat);
    puff.position.set(-i * 0.14, 0.08 + (i % 3) * 0.14, (i % 2 ? 1 : -1) * 0.18);
    puff.layers.set(NOINK);
    tractorSpray.add(puff);
  }
  g.add(tractorSpray);

  // Soft contact shadow under tractor
  const cs = makeContactShadow(1.85, 2.35, 0.42);
  cs.position.set(0, 0.022, 0.15);
  g.add(cs);

  parent.add(g);
  return { tractorGroup: g, brushCyl, wheels, tractorSpray };
}

export function buildStadium(root: THREE.Group, kit: Kit = {}): StadiumRig {
  const b = new Batch();
  const railBatch = new Batch();

  const concourseMat = pbrConcrete("sp_concourse", { base: "#364054", cracks: true, roughness: 0.90 });
  const snowFieldMat = pbrTurf("sp_snow_turf_v1", {
    customMap: snowTurfTex(),
    stripes: 4,
    bumpScale: 0.045,
    roughness: 0.92,
  });
  const standBaseMat = lam("sp_standBase", () => ({ color: "#222938" }));
  const snowCapMat = lam("sp_snowCap", () => ({ color: "#eef4fc" }));
  const fasciaMat = pbrConcrete("sp_fascia", { base: "#525e78", roughness: 0.82 });
  const railMat = pbrMetal("sp_rail", { color: "#9da8bc", metalness: 0.48, roughness: 0.38 });
  const steelMat = pbrMetal("sp_steel", { color: "#768299", metalness: 0.45, roughness: 0.42 });
  const uprightMat = lam("sp_upright", () => ({ color: "#f2c12e" }));
  const redRibbonMat = new THREE.MeshBasicMaterial({ color: "#d62828" });
  const patBlueMat = new THREE.MeshBasicMaterial({ color: "#153672" });

  const crowdMat = new THREE.MeshBasicMaterial({
    map: rep(winterCrowdBowlTex(), 7, 1),
    color: "#d4dceb",
    side: THREE.DoubleSide,
  });

  // Outer stadium concrete apron at y = -0.04 (0.04m below field to avoid Z-fighting)
  const concourse = new THREE.Mesh(
    quad(V(-45, -0.04, 45), V(45, -0.04, 45), V(45, -0.04, -45), V(-45, -0.04, -45), 1, 1),
    concourseMat
  );
  concourse.castShadow = false;
  concourse.receiveShadow = true;
  root.add(concourse);

  // Main Schaefer Stadium Snow-Covered Field at y = 0 (32m x 32m, castShadow = false)
  const turf = new THREE.Mesh(
    quad(V(-16, 0, 15), V(16, 0, 15), V(16, 0, -17), V(-16, 0, -17), 1, 1),
    snowFieldMat
  );
  turf.castShadow = false;
  turf.receiveShadow = true;
  root.add(turf);

  // Reactive Green Cleared Arc (drawn progressively behind the John Deere brush!)
  const clearedArc = makeClearedArcRibbon(root);

  // 2-tier Schaefer Stadium Bowl (back + left + right) with snow-dusted ledges
  const addWallStand = (x0: number, x1: number, z0: number, z1: number, h: number) => {
    b.add(boxGeo(V(x0, 0, z0), V(x1, h, z1), 4, false), standBaseMat);
    b.add(boxGeo(V(x0, h, z0), V(x1, h + 0.12, z1), 4, false), snowCapMat);
  };
  addWallStand(-22, 22, -22, -16.2, 4.4);
  addWallStand(-25, 25, -27, -22, 8.2);
  addWallStand(-22, -16, -22, 16, 4.4);
  addWallStand(-27, -22, -26, 18, 8.2);
  addWallStand(16, 22, -22, 16, 4.4);
  addWallStand(22, 27, -26, 18, 8.2);

  // Stadium wall fascia + Patriots/NFL colored ribbon bands
  b.add(boxGeo(V(-16.2, 0, -16.3), V(16.2, 1.35, -16.0), 4, false), fasciaMat);
  b.add(boxGeo(V(-16.0, 1.35, -16.25), V(16.0, 1.72, -15.98), 4, false), patBlueMat);
  b.add(boxGeo(V(-16.0, 1.72, -16.25), V(16.0, 1.95, -15.98), 4, false), redRibbonMat);

  // Crowd slope cards (bundled winter fans)
  const crowdBack1 = new THREE.Mesh(quad(V(-20, 1.95, -16.2), V(20, 1.95, -16.2), V(20, 4.5, -21.8), V(-20, 4.5, -21.8)), crowdMat);
  const crowdBack2 = new THREE.Mesh(quad(V(-23, 4.7, -22.0), V(23, 4.7, -22.0), V(23, 8.3, -26.8), V(-23, 8.3, -26.8)), crowdMat);
  const crowdLeft = new THREE.Mesh(quad(V(-16.0, 1.8, 15), V(-16.0, 1.8, -16), V(-21.8, 4.5, -16), V(-21.8, 4.5, 15)), crowdMat);
  const crowdRight = new THREE.Mesh(quad(V(16.0, 1.8, -16), V(16.0, 1.8, 15), V(21.8, 4.5, 15), V(21.8, 4.5, -16)), crowdMat);
  for (const cm of [crowdBack1, crowdBack2, crowdLeft, crowdRight]) {
    cm.layers.set(NOINK);
    root.add(cm);
  }

  // Yellow 3D Field-Goal Uprights at [0, 0, -11.5]
  const uZ = -11.5;
  b.add(boxGeo(V(-0.14, 0, uZ - 0.14), V(0.14, 3.0, uZ + 0.14), 0, false), uprightMat);
  b.add(boxGeo(V(-2.85, 2.85, uZ - 0.10), V(2.85, 3.05, uZ + 0.10), 0, false), uprightMat);
  b.add(boxGeo(V(-2.85, 3.05, uZ - 0.08), V(-2.65, 8.2, uZ + 0.08), 0, false), uprightMat);
  b.add(boxGeo(V(2.65, 3.05, uZ - 0.08), V(2.85, 8.2, uZ + 0.08), 0, false), uprightMat);

  // 3D Scoreboard at [0, 6.2, -16.8] with 3D bezel + HDR LED trim
  b.add(boxGeo(V(-6.2, 4.0, -17.3), V(6.2, 9.8, -16.5), 2, false), steelMat);
  b.add(boxGeo(V(-5.85, 4.3, -16.5), V(5.85, 9.5, -16.32), 2, false), standBaseMat);
  const ledGold = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.75, 0.35) });
  const ledTop = new THREE.Mesh(boxGeo(V(-6.0, 9.5, -16.45), V(6.0, 9.65, -16.28)), ledGold);
  ledTop.layers.set(NOINK);
  root.add(ledTop);

  const sbScreen0 = new THREE.Mesh(
    quad(V(-5.6, 4.5, -16.24), V(5.6, 4.5, -16.24), V(5.6, 9.3, -16.24), V(-5.6, 9.3, -16.24)),
    new THREE.MeshBasicMaterial({ map: scoreboardTex(0) })
  );
  const sbScreen3 = new THREE.Mesh(
    quad(V(-5.6, 4.5, -16.24), V(5.6, 4.5, -16.24), V(5.6, 9.3, -16.24), V(-5.6, 9.3, -16.24)),
    new THREE.MeshBasicMaterial({ map: scoreboardTex(3) })
  );
  sbScreen3.visible = false;
  sbScreen0.layers.set(NOINK);
  sbScreen3.layers.set(NOINK);
  root.add(sbScreen0, sbScreen3);

  // 4 Floodlight Towers around the rim + HDR emissive bulbs
  const lightPoleMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 2.5, 2.2) });
  for (const [lx, lz] of [[-19, -18], [19, -18], [-19, 12], [19, 12]]) {
    b.add(boxGeo(V(lx - 0.35, 0, lz - 0.35), V(lx + 0.35, 13.5, lz + 0.35), 2, false), steelMat);
    b.add(boxGeo(V(lx - 2.1, 12.6, lz - 0.45), V(lx + 2.1, 14.4, lz + 0.45), 2, false), standBaseMat);
    const bulb = new THREE.Mesh(boxGeo(V(lx - 1.85, 12.85, lz - 0.5), V(lx + 1.85, 14.15, lz + 0.5)), lightPoleMat);
    bulb.layers.set(NOINK);
    root.add(bulb);
  }

  // Sideline Railings & Patriots Bench
  for (let x = -14; x < 14; x += 2) {
    railBatch.add(boxGeo(V(x, 0, -15.8), V(x + 0.08, 0.85, -15.72)), railMat);
  }
  railBatch.add(boxGeo(V(-14, 0.80, -15.82), V(14, 0.88, -15.70)), railMat);

  // 3D John Deere Snowplow Tractor
  const { tractorGroup, brushCyl, wheels, tractorSpray } = makeSnowplowTractor(root);

  // Kicking Tee + Football (.glb) at KICK_SPOT [0, 0, -2.6]
  const tee = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 0.08, 10), redRibbonMat);
  tee.position.set(KICK_SPOT[0], 0.04, KICK_SPOT[2]);
  root.add(tee);

  let football: THREE.Object3D;
  if (kit.football) {
    football = fitGlb(kit.football, 0.32, true);
  } else {
    football = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), lam("fb_fb", () => ({ color: "#8c4a24" })));
    football.scale.set(1, 0.62, 0.62);
  }
  football.position.set(KICK_SPOT[0], 0.16, KICK_SPOT[2]);
  root.add(football);

  // ---------------- Zone 4: Cutaway Snowy Golf Diorama (GOLF_ORIGIN = [-9.2, 0, 6.2]) ----------------
  const golfGroup = new THREE.Group();
  golfGroup.position.set(...GOLF_ORIGIN);
  root.add(golfGroup);

  const golfBase = new THREE.Mesh(
    boxGeo(V(-3.0, 0, -2.4), V(3.0, 0.04, 2.4), 1, true),
    pbrTurf("golf_snow_mat", { customMap: golfSnowTex(), stripes: 2, bumpScale: 0.03, roughness: 0.9 })
  );
  golfBase.castShadow = false;
  golfBase.receiveShadow = true;
  golfGroup.add(golfBase);

  // Shaved green circle around the tee (scales from 0.001 -> 1 as lawnmower passes)
  const golfPatch = new THREE.Mesh(
    new THREE.CircleGeometry(1.15, 24),
    pbrTurf("golf_green_patch", { customMap: clearedTurfTex(), stripes: 4, bumpScale: 0.025, roughness: 0.85 })
  );
  golfPatch.rotation.x = -Math.PI / 2;
  golfPatch.position.set(-0.15, 0.055, 0.15);
  golfPatch.receiveShadow = true;
  golfGroup.add(golfPatch);

  // Golf tee + giant ball + red flag pin
  const gTee = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.015, 0.16, 8), lam("golfTee", () => ({ color: "#f2c12e" })));
  gTee.position.set(-0.15, 0.11, 0.15);
  const gBall = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 12), lam("golfBall", () => ({ color: "#ffffff" })));
  gBall.position.set(-0.15, 0.27, 0.15);
  gBall.castShadow = true;
  const fPole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.1, 8), railMat);
  fPole.position.set(1.25, 1.08, -0.85);
  const fFlag = new THREE.Mesh(boxGeo(V(1.25, 1.65, -0.87), V(1.92, 2.08, -0.83), 0, true), redRibbonMat);
  golfGroup.add(gTee, gBall, fPole, fFlag);

  // Red cartoon lawnmower
  const mowerGroup = new THREE.Group();
  const mowerDeck = new THREE.Mesh(boxGeo(V(-0.42, 0.10, -0.45), V(0.42, 0.34, 0.45), 0, true), lam("mowerRed", () => ({ color: "#d62828" })));
  const mowerEngine = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.20, 0.24, 12), steelMat);
  mowerEngine.position.set(0, 0.44, 0);
  const mowerHandle = new THREE.Mesh(boxGeo(V(-0.34, 0.34, -0.95), V(0.34, 0.98, -0.88), 0, true), railMat);
  mowerDeck.castShadow = mowerEngine.castShadow = true;
  mowerGroup.add(mowerDeck, mowerEngine, mowerHandle);
  for (const [wx, wz] of [[-0.44, -0.32], [0.44, -0.32], [-0.44, 0.32], [0.44, 0.32]]) {
    const mw = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.08, 10), standBaseMat);
    mw.rotation.z = Math.PI / 2;
    mw.position.set(wx, 0.14, wz);
    mowerGroup.add(mw);
  }
  mowerGroup.position.set(-2.0, 0.03, 0.15);
  mowerGroup.rotation.y = Math.PI / 2;
  golfGroup.add(mowerGroup);

  // ---------------- Zone 5: 1983 Snowplow Rule Gate (RULE_ORIGIN = [9.2, 0, 5.8]) ----------------
  const ruleGroup = new THREE.Group();
  ruleGroup.position.set(...RULE_ORIGIN);
  root.add(ruleGroup);

  const brickMat = pbrConcrete("rule_brick", { base: "#6e3b38", roughness: 0.88 });
  const pillarL = new THREE.Mesh(boxGeo(V(-2.2, 0, -1.6), V(-1.5, 2.8, -0.9), 1, false), brickMat);
  const pillarR = new THREE.Mesh(boxGeo(V(1.5, 0, -1.6), V(2.2, 2.8, -0.9), 1, false), brickMat);
  const lintel = new THREE.Mesh(boxGeo(V(-2.3, 2.8, -1.65), V(2.3, 3.4, -0.85), 1, false), fasciaMat);
  pillarL.castShadow = pillarR.castShadow = lintel.castShadow = true;
  ruleGroup.add(pillarL, pillarR, lintel);

  // NO TRACTORS gate barricade sign
  const signPostL = new THREE.Mesh(boxGeo(V(-0.85, 0, -0.6), V(-0.77, 1.5, -0.52), 0, false), steelMat);
  const signPostR = new THREE.Mesh(boxGeo(V(0.77, 0, -0.6), V(0.85, 1.5, -0.52), 0, false), steelMat);
  const noTracBoard = new THREE.Mesh(
    boxGeo(V(-0.98, 0.72, -0.58), V(0.98, 2.1, -0.50), 0, true),
    steelMat
  );
  const noTracFace = new THREE.Mesh(
    quad(V(-0.94, 0.76, -0.49), V(0.94, 0.76, -0.49), V(0.94, 2.06, -0.49), V(-0.94, 2.06, -0.49)),
    new THREE.MeshBasicMaterial({ map: noTractorsSignTex() })
  );
  noTracFace.layers.set(NOINK);
  ruleGroup.add(signPostL, signPostR, noTracBoard, noTracFace);

  // Slamming 1983 SNOWPLOW RULE brass plaque
  const plaqueGroup = new THREE.Group();
  const plaqueBody = new THREE.Mesh(boxGeo(V(-1.35, 0.0, -0.10), V(1.35, 1.80, 0.06), 0, true), pbrMetal("brass_plaque", { color: "#c9982b", metalness: 0.45, roughness: 0.35 }));
  plaqueBody.castShadow = true;
  const plaqueFace = new THREE.Mesh(
    quad(V(-1.30, 0.05, 0.07), V(1.30, 0.05, 0.07), V(1.30, 1.75, 0.07), V(-1.30, 1.75, 0.07)),
    new THREE.MeshBasicMaterial({ map: snowplowRulePlaqueTex() })
  );
  plaqueFace.layers.set(NOINK);
  plaqueGroup.add(plaqueBody, plaqueFace);
  plaqueGroup.position.set(0.0, 0.03, 0.65);
  ruleGroup.add(plaqueGroup);

  if (kit.cone) {
    for (const cx of [-1.45, 1.45]) {
      const cone = fitGlb(kit.cone, 0.56, false);
      cone.position.set(cx, 0, 0.3);
      const csCone = makeContactShadow(0.45, 0.45, 0.4);
      csCone.position.set(cx, 0.02, 0.3);
      ruleGroup.add(cone, csCone);
    }
  }

  // ---------------- Zone 6: Postgame Press Scrum Props (PRESS_ORIGIN = [0, 0, 9.8]) ----------------
  const pressGroup = new THREE.Group();
  pressGroup.position.set(...PRESS_ORIGIN);
  root.add(pressGroup);

  const woodMat = pbrWood("sideline_bench_wood", { base: "#7a5436", roughness: 0.72 });
  const benchTop = new THREE.Mesh(boxGeo(V(-3.4, 0.44, -1.6), V(-1.2, 0.52, -1.05), 1, true), woodMat);
  const benchLegL = new THREE.Mesh(boxGeo(V(-3.2, 0, -1.52), V(-3.05, 0.44, -1.12), 0, false), steelMat);
  const benchLegR = new THREE.Mesh(boxGeo(V(-1.5, 0, -1.52), V(-1.35, 0.44, -1.12), 0, false), steelMat);
  benchTop.castShadow = benchTop.receiveShadow = true;
  pressGroup.add(benchTop, benchLegL, benchLegR);
  const benchCs = makeContactShadow(2.4, 0.75, 0.4);
  benchCs.position.set(-2.3, 0.02, -1.32);
  pressGroup.add(benchCs);

  if (kit.helmet) {
    const helm = fitGlb(kit.helmet, 0.38, false);
    helm.position.set(-2.6, 0.52, -1.32);
    helm.rotation.y = 0.42;
    pressGroup.add(helm);
  }
  if (kit.tvCamera) {
    const camProp = fitGlb(kit.tvCamera, 1.52, false);
    camProp.position.set(-1.35, 0, 1.35);
    camProp.rotation.y = 2.45;
    const camCs = makeContactShadow(0.75, 0.75, 0.42);
    camCs.position.set(-1.35, 0.02, 1.35);
    pressGroup.add(camProp, camCs);
  }

  b.build(root, true, true);
  railBatch.build(root, false, false);

  // ---------------- Deterministic 3D Blizzard Snowflakes (NOINK, zero flicker) ----------------
  const SNOW_COUNT = 850;
  const snowSeeds: number[] = [];
  const snowPos = new Float32Array(SNOW_COUNT * 3);
  let sSeed = 19821212;
  const srand = () => {
    sSeed = (sSeed * 1664525 + 1013904223) >>> 0;
    return sSeed / 4294967296;
  };
  for (let i = 0; i < SNOW_COUNT; i++) {
    const x0 = (srand() - 0.5) * 34;
    const y0 = srand() * 14;
    const z0 = -16 + srand() * 32;
    const vx = -1.6 - srand() * 1.4;
    const vy = -2.2 - srand() * 1.8;
    const vz = 0.4 - srand() * 0.8;
    snowSeeds.push(x0, y0, z0, vx, vy, vz);
    snowPos[i * 3] = x0;
    snowPos[i * 3 + 1] = y0;
    snowPos[i * 3 + 2] = z0;
  }
  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute("position", new THREE.BufferAttribute(snowPos, 3));
  const snowMat = new THREE.PointsMaterial({
    color: "#ffffff",
    size: 0.11,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0.88,
    depthWrite: false,
  });
  const snowPoints = new THREE.Points(snowGeo, snowMat);
  snowPoints.frustumCulled = false;
  snowPoints.layers.set(NOINK);
  root.add(snowPoints);

  const updateSnow = (t: number) => {
    const attr = snowGeo.getAttribute("position") as THREE.BufferAttribute;
    const arr = attr.array as Float32Array;
    for (let i = 0; i < SNOW_COUNT; i++) {
      const k = i * 6;
      const x = (((snowSeeds[k] + snowSeeds[k + 3] * t + Math.sin(t * 2.1 + i) * 0.25 + 17) % 34 + 34) % 34) - 17;
      const y = ((snowSeeds[k + 1] + snowSeeds[k + 4] * t) % 14 + 14) % 14;
      const z = (((snowSeeds[k + 2] + snowSeeds[k + 5] * t + 16) % 32 + 32) % 32) - 16;
      arr[i * 3] = x;
      arr[i * 3 + 1] = y;
      arr[i * 3 + 2] = z;
    }
    attr.needsUpdate = true;
  };

  // Light shafts + floodlight dust motes + crowd camera flashes
  const dustUpdates: ((t: number) => void)[] = [];
  for (const [dx, dy, dz] of [[0, 3.2, -2.5], [0, 3.0, 9.5]]) {
    const dm = makeDustMotes({ count: 36, spread: [4.5, 3.2, 4.5], size: 0.04, color: "#ffffff", opacity: 0.55 });
    dm.group.position.set(dx, dy, dz);
    root.add(dm.group);
    dustUpdates.push(dm.update);
  }
  const shaft = makeLightShaft({ w: 2.8, h: 12.0, color: "#dce8ff", opacity: 0.11 });
  shaft.position.set(0, 6.2, -3.0);
  shaft.rotation.z = -0.22;
  root.add(shaft);

  const flashTex = new THREE.CanvasTexture((() => {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const g = c.getContext("2d")!;
    const gr = g.createRadialGradient(32, 32, 2, 32, 32, 30);
    gr.addColorStop(0, "rgba(255,255,255,1)");
    gr.addColorStop(0.35, "rgba(255,248,215,0.85)");
    gr.addColorStop(1, "rgba(255,248,215,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, 64, 64);
    return c;
  })());
  const crowdFlashes: THREE.Sprite[] = [];
  for (let i = 0; i < 14; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: flashTex, color: new THREE.Color(2.2, 2.1, 1.8), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    sp.position.set(-14 + (i % 7) * 4.6, 3.0 + (i % 3) * 1.4, -18.5 - (i % 2) * 3.5);
    sp.layers.set(NOINK);
    sp.visible = false;
    root.add(sp);
    crowdFlashes.push(sp);
  }

  return {
    tractorGroup,
    brushCyl,
    wheels,
    tractorSpray,
    clearedArc,
    sbScreen0,
    sbScreen3,
    football,
    golfGroup,
    mowerGroup,
    golfPatch,
    ruleGroup,
    plaqueGroup,
    pressGroup,
    snowPoints,
    updateSnow,
    crowdFlashes,
    dustUpdates,
  };
}
