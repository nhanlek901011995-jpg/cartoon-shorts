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
  footballLeatherTex,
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

export type CrowdSpec = { x: number; y: number; z: number; phase: number; amp: number; sc: number };

export type StadiumRig = {
  tractorGroup: THREE.Group;
  brushCyl: THREE.Group;
  wheels: THREE.Mesh[];
  tractorSpray: THREE.Group;
  driverSeatMount: THREE.Group;
  driverLegs3D: THREE.Group;
  driverArms3D: THREE.Group;
  tractorSeatAnchor: THREE.Vector3;
  tractorSteeringAnchor: THREE.Vector3;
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
  crowdHeads: THREE.InstancedMesh;
  crowdBodies: THREE.InstancedMesh;
  crowdBeanies: THREE.InstancedMesh;
  crowdSpecs: CrowdSpec[];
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

function makeSnowplowTractor(parent: THREE.Object3D, kit: Kit = {}) {
  const g = new THREE.Group();
  const jdGreen = lam("jdGreen", () => ({ color: "#349e3e" }));
  const jdYellow = lam("jdYellow", () => ({ color: "#f5c82e" }));
  const snowMat = lam("snowBrush", () => ({ color: "#f4f8ff" }));
  const darkMetal = new THREE.MeshPhongMaterial({ color: "#1d222c", shininess: 48, specular: "#4a5468" });
  const rubberMat = new THREE.MeshPhongMaterial({ color: "#171920", shininess: 24, specular: "#363b48" });
  const seatMat = new THREE.MeshStandardMaterial({ color: "#6e4226", roughness: 0.65, metalness: 0.05 });

  const wheels: THREE.Mesh[] = [];
  if (kit.tractor) {
    const tractorGlb = fitGlb(kit.tractor, 1.18, false);
    // Shift back slightly so front tires clear the sweeper and steering wheel sits at chest height
    tractorGlb.position.set(0, 0, -0.22);
    g.add(tractorGlb);
  } else {
    // Narrowed central chassis so wheels sit cleanly outside on axles (no body clipping)
    const chassis = new THREE.Mesh(boxGeo(V(-0.32, 0.24, -0.78), V(0.32, 0.50, 0.72), 0, true), jdGreen);
    chassis.castShadow = chassis.receiveShadow = true;
    g.add(chassis);

    // Raised rear fenders above rear tires (y = 0.75..0.81 clears wheel top at 0.72)
    const fenderL = new THREE.Mesh(boxGeo(V(-0.63, 0.75, -0.76), V(-0.38, 0.81, -0.16), 0, true), jdGreen);
    const fenderR = new THREE.Mesh(boxGeo(V(0.38, 0.75, -0.76), V(0.63, 0.81, -0.16), 0, true), jdGreen);
    fenderL.castShadow = fenderR.castShadow = true;
    g.add(fenderL, fenderR);

    // Hood (front +Z)
    const hood = new THREE.Mesh(boxGeo(V(-0.34, 0.50, 0.08), V(0.34, 0.94, 0.82), 0, true), jdGreen);
    hood.castShadow = hood.receiveShadow = true;
    g.add(hood);

    // Yellow John Deere side stripes + front grille
    const stripeL = new THREE.Mesh(boxGeo(V(-0.355, 0.74, 0.12), V(-0.335, 0.84, 0.80), 0, true), jdYellow);
    const stripeR = new THREE.Mesh(boxGeo(V(0.335, 0.74, 0.12), V(0.355, 0.84, 0.80), 0, true), jdYellow);
    const grille = new THREE.Mesh(boxGeo(V(-0.28, 0.54, 0.80), V(0.28, 0.90, 0.85), 0, true), jdYellow);
    g.add(stripeL, stripeR, grille);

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

    // Front & rear axles connecting wheels cleanly to chassis
    const rearAxle = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.04, 10), darkMetal);
    rearAxle.rotation.z = Math.PI / 2;
    rearAxle.position.set(0, 0.36, -0.46);
    const frontAxle = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.96, 10), darkMetal);
    frontAxle.rotation.z = Math.PI / 2;
    frontAxle.position.set(0, 0.25, 0.52);
    g.add(rearAxle, frontAxle);

    // 4 Wheels (chunky tires + yellow rims) — clear of chassis & hood
    const wheelSpecs: [number, number, number, number, number][] = [
      [-0.52, 0.36, -0.46, 0.36, 0.24],
      [0.52, 0.36, -0.46, 0.36, 0.24],
      [-0.48, 0.25, 0.52, 0.25, 0.18],
      [0.48, 0.25, 0.52, 0.25, 0.18],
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
  }

  // Twin HDR glowing headlights (NOINK) — only on fallback primitive tractor (GLB has built-in headlights)
  if (!kit.tractor) {
    const lampMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.1, 1.4) });
    for (const sx of [-0.22, 0.22]) {
      const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.06, 12), lampMat);
      lamp.rotation.x = Math.PI / 2;
      lamp.position.set(sx, 0.76, 0.86);
      lamp.layers.set(NOINK);
      g.add(lamp);
    }
  }

  // Front rotary bristle snow sweeper (arms stop behind drum; angled sweeperGroup keeps shroud cleanly above brush)
  const armL = new THREE.Mesh(boxGeo(V(-0.30, 0.28, 0.72), V(-0.20, 0.36, 1.08), 0, true), darkMetal);
  const armR = new THREE.Mesh(boxGeo(V(0.20, 0.28, 0.72), V(0.30, 0.36, 1.08), 0, true), darkMetal);
  g.add(armL, armR);

  const sweeperGroup = new THREE.Group();
  sweeperGroup.position.set(0, 0, 1.34);
  sweeperGroup.rotation.y = 0.24; // angled like a real snow sweeper

  // Yellow hood sits cleanly ABOVE brush top (brush radius 0.25 at y=0.25 -> top 0.50; shroud y=0.52..0.62)
  const shroud = new THREE.Mesh(boxGeo(V(-0.78, 0.52, -0.26), V(0.78, 0.62, 0.26), 0, true), jdYellow);
  const endCapL = new THREE.Mesh(boxGeo(V(-0.79, 0.22, -0.24), V(-0.74, 0.54, 0.24), 0, true), jdYellow);
  const endCapR = new THREE.Mesh(boxGeo(V(0.74, 0.22, -0.24), V(0.79, 0.54, 0.24), 0, true), jdYellow);
  shroud.castShadow = endCapL.castShadow = endCapR.castShadow = true;
  sweeperGroup.add(shroud, endCapL, endCapR);

  const brushCyl = new THREE.Group();
  brushCyl.position.set(0, 0.25, 0);
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 1.44, 14), darkMetal);
  drum.rotation.z = Math.PI / 2;
  drum.castShadow = true;
  brushCyl.add(drum);
  for (let i = 0; i < 6; i++) {
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.08, 12), i % 2 === 0 ? jdYellow : snowMat);
    ring.rotation.z = Math.PI / 2;
    ring.position.x = -0.57 + i * 0.228;
    brushCyl.add(ring);
  }
  sweeperGroup.add(brushCyl);
  g.add(sweeperGroup);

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
  // Custom raised 3D saddle-brown tractor seat mounted over tractor.glb cockpit so driver sits clearly WITH full 2 legs & boots
  // Cushion top Y = 0.84, backrest Z = -0.96, footrest floor Y = 0.44..0.48
  // Classic John Deere yellow-tan 3D seat cushion + backrest + steel pedestal
  const jdSeatMat = new THREE.MeshStandardMaterial({ color: "#e0b63a", roughness: 0.62, metalness: 0.04 });
  const seatGroup = new THREE.Group();
  seatGroup.name = "tractorSeat3D";
  const seatPedestal = new THREE.Mesh(boxGeo(V(-0.07, 0.62, -0.96), V(0.07, 0.80, -0.86), 0, true), darkMetal);
  const seatCushion = new THREE.Mesh(boxGeo(V(-0.21, 0.80, -1.02), V(0.21, 0.86, -0.80), 0, true), jdSeatMat);
  const seatBack = new THREE.Mesh(boxGeo(V(-0.21, 0.85, -1.06), V(0.21, 1.08, -1.00), 0, true), jdSeatMat);
  const seatRim = new THREE.Mesh(boxGeo(V(-0.22, 0.79, -1.03), V(0.22, 0.81, -0.79), 0, true), darkMetal);
  seatCushion.castShadow = seatBack.castShadow = seatPedestal.castShadow = true;
  seatCushion.receiveShadow = seatBack.receiveShadow = true;
  seatGroup.add(seatPedestal, seatCushion, seatBack, seatRim);
  g.add(seatGroup);

  // 1) Programmatically derive exact local Box3 bounds of yellow seat cushion, backrest & pedestal
  g.updateMatrixWorld(true);
  const seatBox = new THREE.Box3().setFromObject(seatCushion);
  const backBox = new THREE.Box3().setFromObject(seatBack);
  const pedestalBox = new THREE.Box3().setFromObject(seatPedestal);
  const seatTopY = seatBox.max.y;
  const seatFrontZ = seatBox.max.z;
  const backrestFrontZ = backBox.max.z;

  // 2) True 3D L-Pose Slim Cartoon Stick-Legs (matching all other bean-head characters: slim dark-slate sticks + compact boots, zero chunky pelvis box)
  const driverLegs3D = new THREE.Group();
  driverLegs3D.name = "driverLegs3D";
  const stickLegMat = new THREE.MeshBasicMaterial({ color: "#283344" });
  const bootMat = new THREE.MeshBasicMaterial({ color: "#181a22" });

  const clearanceY = 0.015;
  const pelvisMinY = seatTopY + clearanceY;
  const hipZ = backrestFrontZ + 0.10; // strictly in front of backrestFrontZ
  const thighGroup = new THREE.Group();
  const shinGroup = new THREE.Group();

  // Slim stick-leg radius (~0.012m matches toon.ts legW = 5.8*u at scale 0.68!)
  const rLeg = 0.0125;
  const thighCenterY = pelvisMinY + rLeg; // thighBottomY === seatTopY + 0.015 (zero overlap!)
  const kneeZ = seatFrontZ + 0.048; // strictly in front of seatFrontZ with clearance
  const thighLen = kneeZ - hipZ;
  const ankleY = 0.61;
  const ankleZ = kneeZ + 0.028;

  for (const side of [-1, 1]) {
    const lx = side * 0.048; // matches character hip spacing (14*u)
    // Slim horizontal stick thigh resting ON TOP of yellow cushion
    const thighCyl = new THREE.Mesh(new THREE.CylinderGeometry(rLeg, rLeg, thighLen, 10), stickLegMat);
    thighCyl.rotation.x = Math.PI / 2;
    thighCyl.position.set(lx, thighCenterY, (hipZ + kneeZ) * 0.5);
    thighGroup.add(thighCyl);

    // Smooth rounded knee joint strictly in front of seatFrontZ
    const kneeSph = new THREE.Mesh(new THREE.SphereGeometry(rLeg * 1.05, 10, 8), stickLegMat);
    kneeSph.position.set(lx, thighCenterY, kneeZ);
    thighGroup.add(kneeSph);

    // Slim stick shin angling down into open footwell
    const kneePt = new THREE.Vector3(lx, thighCenterY, kneeZ);
    const anklePt = new THREE.Vector3(lx, ankleY, ankleZ);
    const shinVec = new THREE.Vector3().subVectors(anklePt, kneePt);
    const shinCyl = new THREE.Mesh(new THREE.CylinderGeometry(rLeg, rLeg, shinVec.length(), 10), stickLegMat);
    shinCyl.position.copy(kneePt).addScaledVector(shinVec, 0.5);
    shinCyl.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), shinVec.clone().normalize());
    shinGroup.add(shinCyl);

    // Compact rounded cartoon stick-foot matching toon.ts drawFoot
    const footCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.068, 10), bootMat);
    footCyl.rotation.x = Math.PI / 2;
    footCyl.position.set(lx, ankleY, ankleZ + 0.024);
    shinGroup.add(footCyl);
  }
  driverLegs3D.add(thighGroup, shinGroup);
  g.add(driverLegs3D);

  // 3) Programmatic Box3 verification assertions (pelvisMinY >= seatTopY, zero seat & pedestal clipping)
  g.updateMatrixWorld(true);
  const thighBox = new THREE.Box3().setFromObject(thighGroup);
  const shinBox = new THREE.Box3().setFromObject(shinGroup);
  const checks = {
    seatTopY: +seatTopY.toFixed(4),
    seatFrontZ: +seatFrontZ.toFixed(4),
    backrestFrontZ: +backrestFrontZ.toFixed(4),
    pelvisMinY: +pelvisMinY.toFixed(4),
    thighMinY: +thighBox.min.y.toFixed(4),
    shinMinZ: +shinBox.min.z.toFixed(4),
    thighIntersectsSeat: thighBox.intersectsBox(seatBox),
    shinIntersectsSeat: shinBox.intersectsBox(seatBox),
    shinIntersectsPedestal: shinBox.intersectsBox(pedestalBox),
  };
  if (
    pelvisMinY < seatTopY ||
    thighBox.min.y < seatTopY ||
    checks.thighIntersectsSeat ||
    checks.shinIntersectsSeat ||
    checks.shinIntersectsPedestal ||
    shinBox.min.z <= seatFrontZ
  ) {
    console.error("[SEAT_QA_ASSERT_FAIL]", JSON.stringify(checks));
  } else {
    console.log("[SEAT_QA_ASSERT_PASS]", JSON.stringify(checks));
  }

  // Mount 2D bean upper-body directly ON TOP of yellow cushion (pelvisMinY = seatTopY + 0.015), seamlessly joined to the slim stick thighs
  const tractorSeatAnchor = new THREE.Vector3(0, pelvisMinY, hipZ + 0.01);
  // Raised 3D Steering Column & Wheel at ergonomic chest height (Y=1.07, Z=-0.66) so driver's arms stay naturally short
  const tractorSteeringAnchor = new THREE.Vector3(0, 1.07, -0.66);
  // Anchor column base deeply into solid green tractor cowl/dashboard (Z=-0.42, Y=0.68) with mounting boss so it never floats!
  const steerBase = new THREE.Vector3(0, 0.68, -0.42);
  const colVec = new THREE.Vector3().subVectors(tractorSteeringAnchor, steerBase);
  const steerCol = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.028, colVec.length(), 12), darkMetal);
  steerCol.position.copy(steerBase).addScaledVector(colVec, 0.5);
  steerCol.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), colVec.clone().normalize());
  steerCol.castShadow = true;
  const steerBoss = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.056, 0.09, 12), darkMetal);
  steerBoss.position.set(0, 0.77, -0.48);
  steerBoss.quaternion.copy(steerCol.quaternion);
  g.add(steerCol, steerBoss);

  const wheelGroup = new THREE.Group();
  wheelGroup.position.copy(tractorSteeringAnchor);
  wheelGroup.rotation.x = 0.62; // tilted naturally toward driver
  const wheelRim = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.016, 10, 22), rubberMat);
  const wheelHub = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.026, 12), darkMetal);
  wheelHub.rotation.x = Math.PI / 2;
  wheelGroup.add(wheelRim, wheelHub);
  for (let sp = 0; sp < 3; sp++) {
    const ang = (sp * Math.PI * 2) / 3 + Math.PI / 2;
    const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.11, 8), darkMetal);
    spoke.position.set(Math.cos(ang) * 0.055, Math.sin(ang) * 0.055, 0);
    spoke.rotation.z = ang - Math.PI / 2;
    wheelGroup.add(spoke);
  }
  g.add(wheelGroup);

  const driverSeatMount = new THREE.Group();
  driverSeatMount.name = "driverSeatMount";
  driverSeatMount.position.copy(tractorSeatAnchor);
  g.add(driverSeatMount);

  // 4) True 3D Slim Cartoon Stick-Arms (natural short length) gripping the raised steering wheel at 10-and-2
  const driverArms3D = new THREE.Group();
  driverArms3D.name = "driverArms3D";
  const stickArmMat = new THREE.MeshBasicMaterial({ color: "#86411f" }); // matches toon.ts mix(HENDERSON.jacket, INK, 0.5)
  const handDotMat = new THREE.MeshBasicMaterial({ color: "#241726" });  // matches toon.ts INK hand dot
  const rArm = 0.0115;
  const shY = pelvisMinY + 0.325;
  const shZ = tractorSeatAnchor.z;

  for (const side of [-1, 1]) {
    const shPt = new THREE.Vector3(side * 0.084, shY, shZ);
    const elbPt = new THREE.Vector3(side * 0.132, shY - 0.10, (shZ + tractorSteeringAnchor.z) * 0.5);
    const gripPt = new THREE.Vector3(
      side * 0.104,
      tractorSteeringAnchor.y + 0.022,
      tractorSteeringAnchor.z - 0.015
    );
    const addSeg = (a: THREE.Vector3, b: THREE.Vector3) => {
      const vec = new THREE.Vector3().subVectors(b, a);
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(rArm, rArm, vec.length(), 10), stickArmMat);
      cyl.position.copy(a).addScaledVector(vec, 0.5);
      cyl.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), vec.clone().normalize());
      driverArms3D.add(cyl);
    };
    addSeg(shPt, elbPt);
    const elbSph = new THREE.Mesh(new THREE.SphereGeometry(rArm * 1.05, 8, 8), stickArmMat);
    elbSph.position.copy(elbPt);
    driverArms3D.add(elbSph);
    addSeg(elbPt, gripPt);
    const handSph = new THREE.Mesh(new THREE.SphereGeometry(0.0185, 10, 8), handDotMat);
    handSph.position.copy(gripPt);
    driverArms3D.add(handSph);
  }
  g.add(driverArms3D);

  return { tractorGroup: g, brushCyl, wheels, tractorSpray, driverSeatMount, driverLegs3D, driverArms3D, tractorSeatAnchor, tractorSteeringAnchor };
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

  // 2-tier Stepped Schaefer Stadium Bowl (North + West + East) with snow-dusted ledges & aisle stairs
  // Lower deck: 4 stepped bleacher tiers rising from z=-16.2 (y=1.95) to z=-21.4 (y=4.55)
  for (let tIdx = 0; tIdx < 4; tIdx++) {
    const yTop = 2.0 + tIdx * 0.65;
    const zF = -16.2 - tIdx * 1.3;
    const zB = zF - 1.35;
    b.add(boxGeo(V(-22, 0, zB), V(22, yTop, zF), 4, false), standBaseMat);
    b.add(boxGeo(V(-22, yTop, zB), V(22, yTop + 0.08, zF), 4, false), snowCapMat);
    // West & East side lower deck steps
    const xOut = 16.0 + tIdx * 1.35;
    b.add(boxGeo(V(-(xOut + 1.4), 0, -21.4), V(-xOut, yTop, 16), 4, false), standBaseMat);
    b.add(boxGeo(V(-(xOut + 1.4), yTop, -21.4), V(-xOut, yTop + 0.08, 16), 4, false), snowCapMat);
    b.add(boxGeo(V(xOut, 0, -21.4), V(xOut + 1.4, yTop, 16), 4, false), standBaseMat);
    b.add(boxGeo(V(xOut, yTop, -21.4), V(xOut + 1.4, yTop + 0.08, 16), 4, false), snowCapMat);
  }

  // Tier-2 Fascia Divider + Upper Deck (4 stepped tiers from y=5.0 to y=8.4) + Snow-Dusted Roof Overhang
  b.add(boxGeo(V(-23, 4.45, -21.75), V(23, 5.25, -21.35), 4, false), fasciaMat);
  b.add(boxGeo(V(-23, 5.05, -21.72), V(23, 5.25, -21.30), 4, false), patBlueMat);
  for (let tIdx = 0; tIdx < 4; tIdx++) {
    const yTop = 5.3 + tIdx * 0.78;
    const zF = -21.6 - tIdx * 1.3;
    const zB = zF - 1.35;
    b.add(boxGeo(V(-25, 4.4, zB), V(25, yTop, zF), 4, false), standBaseMat);
    b.add(boxGeo(V(-25, yTop, zB), V(25, yTop + 0.09, zF), 4, false), snowCapMat);
    const xOut = 21.4 + tIdx * 1.35;
    b.add(boxGeo(V(-(xOut + 1.4), 4.4, -26.8), V(-xOut, yTop, 18), 4, false), standBaseMat);
    b.add(boxGeo(V(-(xOut + 1.4), yTop, -26.8), V(-xOut, yTop + 0.09, 18), 4, false), snowCapMat);
    b.add(boxGeo(V(xOut, 4.4, -26.8), V(xOut + 1.4, yTop, 18), 4, false), standBaseMat);
    b.add(boxGeo(V(xOut, yTop, -26.8), V(xOut + 1.4, yTop + 0.09, 18), 4, false), snowCapMat);
  }
  // Rear upper parapet & snow-dusted press-box roof overhang
  b.add(boxGeo(V(-25.5, 8.2, -27.5), V(25.5, 9.25, -26.8), 4, false), fasciaMat);
  b.add(boxGeo(V(-25.6, 9.25, -27.6), V(25.6, 9.42, -25.4), 4, false), snowCapMat);

  // Concrete Aisle Stairs & Yellow Handrails dividing North lower deck sections
  for (const ax of [-11, -4, 4, 11]) {
    for (let s = 0; s < 6; s++) {
      b.add(boxGeo(V(ax - 0.45, 1.9 + s * 0.44, -16.4 - s * 0.85 - 0.85), V(ax + 0.45, 2.34 + s * 0.44, -16.4 - s * 0.85), 2, false), fasciaMat);
    }
    b.add(boxGeo(V(ax - 0.03, 2.55, -21.2), V(ax + 0.03, 2.63, -16.3), 0, false), uprightMat);
  }

  // Stadium front wall fascia + Patriots/NFL colored ribbon bands
  b.add(boxGeo(V(-16.2, 0, -16.3), V(16.2, 1.35, -16.0), 4, false), fasciaMat);
  b.add(boxGeo(V(-16.0, 1.35, -16.25), V(16.0, 1.72, -15.98), 4, false), patBlueMat);
  b.add(boxGeo(V(-16.0, 1.72, -16.25), V(16.0, 1.95, -15.98), 4, false), redRibbonMat);

  // Crowd slope backdrop cards sitting ABOVE the stepped tiers (never buried inside blocks!)
  const crowdBack1 = new THREE.Mesh(quad(V(-21, 2.15, -16.25), V(21, 2.15, -16.25), V(21, 4.75, -21.35), V(-21, 4.75, -21.35)), crowdMat);
  const crowdBack2 = new THREE.Mesh(quad(V(-24, 5.45, -21.65), V(24, 5.45, -21.65), V(24, 8.65, -26.85), V(-24, 8.65, -26.85)), crowdMat);
  const crowdLeft = new THREE.Mesh(quad(V(-16.05, 2.15, 15), V(-16.05, 2.15, -16), V(-21.35, 4.75, -16), V(-21.35, 4.75, 15)), crowdMat);
  const crowdRight = new THREE.Mesh(quad(V(16.05, 2.15, -16), V(16.05, 2.15, 15), V(21.35, 4.75, 15), V(21.35, 4.75, -16)), crowdMat);
  for (const cm of [crowdBack1, crowdBack2, crowdLeft, crowdRight]) {
    cm.layers.set(NOINK);
    root.add(cm);
  }

  // 3D Instanced Winter Spectators in stepped North Lower Deck rows (3 draw calls total!)
  const crowdSpecs: CrowdSpec[] = [];
  const rowDefs: [number, number][] = [
    [-16.75, 2.45],
    [-18.05, 3.10],
    [-19.35, 3.75],
    [-20.65, 4.40],
  ];
  for (let ri = 0; ri < rowDefs.length; ri++) {
    const [rz, ry] = rowDefs[ri];
    for (let sx = -15.5; sx <= 15.5; sx += 0.72) {
      // Leave aisle gaps at x = -11, -4, 4, 11
      if (Math.abs(sx + 11) < 0.65 || Math.abs(sx + 4) < 0.65 || Math.abs(sx - 4) < 0.65 || Math.abs(sx - 11) < 0.65) continue;
      const idx = crowdSpecs.length;
      const jitX = (((idx * 37 + ri * 13) % 9) - 4) * 0.025;
      crowdSpecs.push({
        x: sx + jitX,
        y: ry,
        z: rz,
        phase: (idx * 0.67 + ri * 1.4) % (Math.PI * 2),
        amp: 0.035 + (idx % 4) * 0.012,
        sc: 0.90 + (idx % 5) * 0.04,
      });
    }
  }
  const specMat = new THREE.MeshLambertMaterial({ color: "#ffffff" });
  const crowdBodies = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.18, 0.22, 0.52, 8), specMat, crowdSpecs.length);
  const crowdHeads = new THREE.InstancedMesh(new THREE.SphereGeometry(0.18, 8, 6), specMat, crowdSpecs.length);
  const crowdBeanies = new THREE.InstancedMesh(new THREE.SphereGeometry(0.19, 8, 5, 0, Math.PI * 2, 0, Math.PI * 0.55), specMat, crowdSpecs.length);
  for (const im of [crowdBodies, crowdHeads, crowdBeanies]) {
    im.layers.set(NOINK);
    im.castShadow = false;
    im.receiveShadow = false;
  }
  const coatPal = ["#8b2e34", "#1f3c70", "#465a70", "#b48a42", "#5d6574", "#325648", "#7c2d36"];
  const beaniePal = ["#c8383f", "#1d3868", "#e0ab38", "#e5eaf2", "#3a4354", "#d97706"];
  const facePal = ["#e8e4ec", "#f2edf5", "#dce2ec"];
  const cTmp = new THREE.Color();
  for (let i = 0; i < crowdSpecs.length; i++) {
    cTmp.set(coatPal[(i * 7) % coatPal.length]);
    crowdBodies.setColorAt(i, cTmp);
    cTmp.set(facePal[i % facePal.length]);
    crowdHeads.setColorAt(i, cTmp);
    cTmp.set(beaniePal[(i * 5) % beaniePal.length]);
    crowdBeanies.setColorAt(i, cTmp);
  }
  crowdBodies.instanceColor!.needsUpdate = true;
  crowdHeads.instanceColor!.needsUpdate = true;
  crowdBeanies.instanceColor!.needsUpdate = true;
  root.add(crowdBodies, crowdHeads, crowdBeanies);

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

  // 3D John Deere Snowplow Tractor (.glb + rotary snow sweeper)
  const { tractorGroup, brushCyl, wheels, tractorSpray, driverSeatMount, driverLegs3D, driverArms3D, tractorSeatAnchor, tractorSteeringAnchor } = makeSnowplowTractor(root, kit);

  // Kicking Tee + Football (.glb) at KICK_SPOT [0, 0, -2.6]
  const tee = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 0.08, 10), redRibbonMat);
  tee.position.set(KICK_SPOT[0], 0.04, KICK_SPOT[2]);
  root.add(tee);

  // High-res realistic pebbled leather NFL football (smooth prolate spheroid + cowhide texture + raised 3D white laces)
  const football = new THREE.Group();
  const fbTex = footballLeatherTex();
  const fbMat = new THREE.MeshStandardMaterial({
    map: fbTex,
    bumpMap: fbTex,
    bumpScale: 0.016,
    roughness: 0.58,
    metalness: 0.04,
  });
  const fbBody = new THREE.Mesh(new THREE.SphereGeometry(0.165, 36, 24), fbMat);
  fbBody.rotation.z = Math.PI / 2;
  fbBody.scale.set(0.60, 1.06, 0.60);
  fbBody.castShadow = true;
  fbBody.receiveShadow = true;
  football.add(fbBody);

  const laceMat = new THREE.MeshStandardMaterial({ color: "#f6f7fa", roughness: 0.52, metalness: 0.02 });
  const mainLace = new THREE.Mesh(new THREE.CapsuleGeometry(0.0055, 0.088, 6, 8), laceMat);
  mainLace.rotation.z = Math.PI / 2;
  mainLace.position.set(0, 0.098, 0);
  football.add(mainLace);
  for (let li = -3; li <= 3; li++) {
    const cross = new THREE.Mesh(new THREE.CapsuleGeometry(0.0042, 0.028, 4, 6), laceMat);
    cross.rotation.x = Math.PI / 2;
    cross.position.set(li * 0.015, 0.099 - Math.abs(li) * 0.0012, 0);
    football.add(cross);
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

  // 3D Push Lawnmower (.glb with procedural fallback)
  const mowerGroup = new THREE.Group();
  if (kit.lawnmower) {
    const lm = fitGlb(kit.lawnmower, 0.98, false);
    mowerGroup.add(lm);
  } else {
    const mowerDeck = new THREE.Mesh(boxGeo(V(-0.42, 0.10, -0.45), V(0.42, 0.34, 0.45), 0, true), lam("mowerRed", () => ({ color: "#d62828" })));
    const mowerEngine = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.20, 0.24, 12), steelMat);
    mowerEngine.position.set(0, 0.44, 0);
    const mowerHandle = new THREE.Mesh(boxGeo(V(-0.34, 0.34, -0.95), V(0.34, 0.98, -0.88), 0, true), railMat);
    mowerDeck.castShadow = mowerEngine.castShadow = true;
    mowerGroup.add(mowerDeck, mowerEngine, mowerHandle);
  }
  mowerGroup.position.set(-2.0, 0.03, 0.15);
  mowerGroup.rotation.y = Math.PI / 2;
  golfGroup.add(mowerGroup);

  if (kit.golfBag) {
    const gb = fitGlb(kit.golfBag, 1.05, false);
    gb.position.set(1.38, 0.04, 0.25);
    gb.rotation.y = -0.45;
    const gbCs = makeContactShadow(0.48, 0.48, 0.38);
    gbCs.position.set(1.38, 0.05, 0.25);
    golfGroup.add(gb, gbCs);
  }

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

  if (kit.sidelineBench) {
    const bench = fitGlb(kit.sidelineBench, 0.52, false);
    bench.position.set(-0.95, 0, -1.95);
    pressGroup.add(bench);
  } else {
    const woodMat = pbrWood("sideline_bench_wood", { base: "#7a5436", roughness: 0.72 });
    const benchTop = new THREE.Mesh(boxGeo(V(-3.4, 0.44, -1.6), V(-1.2, 0.52, -1.05), 1, true), woodMat);
    const benchLegL = new THREE.Mesh(boxGeo(V(-3.2, 0, -1.52), V(-3.05, 0.44, -1.12), 0, false), steelMat);
    const benchLegR = new THREE.Mesh(boxGeo(V(-1.5, 0, -1.52), V(-1.35, 0.44, -1.12), 0, false), steelMat);
    benchTop.castShadow = benchTop.receiveShadow = true;
    pressGroup.add(benchTop, benchLegL, benchLegR);
  }
  if (kit.waterCooler) {
    const cooler = fitGlb(kit.waterCooler, 0.68, false);
    cooler.position.set(-1.38, 0.50, -1.95);
    cooler.rotation.y = 0.25;
    pressGroup.add(cooler);
  }
  const benchCs = makeContactShadow(2.4, 0.75, 0.4);
  benchCs.position.set(-0.95, 0.02, -1.95);
  pressGroup.add(benchCs);

  if (kit.helmet) {
    const helm = fitGlb(kit.helmet, 0.38, false);
    helm.position.set(-0.68, 0.52, -1.95);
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
    driverSeatMount,
    driverLegs3D,
    driverArms3D,
    tractorSeatAnchor,
    tractorSteeringAnchor,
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
    crowdHeads,
    crowdBodies,
    crowdBeanies,
    crowdSpecs,
    dustUpdates,
  };
}
