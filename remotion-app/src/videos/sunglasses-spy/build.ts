// Static & animated 3D world geometry for "The Sunglasses Spy" (Michigan vs. Ohio State — "The Big House"):
// Unified contiguous 3D Big House Stadium Bowl with 5 open zones on/beside the turf:
//   1. Main Field & 2-Tier Red/Blue Bowl [0, 0, 0]
//   2. War-Room Table & 600-Page Manifesto WAR_ORIGIN = [-9.5, 0, -5.5]
//   3. TV Sideline & Broadcast Boom Camera TV_ORIGIN = [9.5, 0, -5.5]
//   4. Paranoia Sideline (Tarp + Pizza / Pikachu / Meme Boards) PARANOIA_ORIGIN = [0.5, 0, 5.5]
//   5. Roaring Gym Rock-Paper-Scissors Diorama GYM_ORIGIN = [0, 0, 13.5]
//   6. Giant 3D Quarterback Helmet Radio HELMET_ORIGIN = [-9.5, 0, 5.5]
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import {
  WAR_ORIGIN,
  TV_ORIGIN,
  PARANOIA_ORIGIN,
  GYM_ORIGIN,
  HELMET_ORIGIN,
} from "./story";
import {
  turfTex,
  crowdBowlTex,
  scoreboardTex,
  manifestoTex,
  ticketTex,
  pizzaBoardTex,
  pikaBoardTex,
  memeBoardTex,
  gymFloorTex,
  rep,
} from "./paint";
import { twoTone } from "./shade";
import { NOINK } from "./ink";
import { pbrWood, pbrConcrete, pbrMetal, pbrTurf } from "../_shared/pbr";
import { makeContactShadow, makeLightShaft, makeDustMotes } from "../_shared/dressing";

export type Kit = Record<string, THREE.Object3D>;
export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

const mats = new Map<string, THREE.Material>();
export const lam = (
  key: string,
  make: () => THREE.MeshLambertMaterialParameters
) => {
  let m = mats.get(key) as THREE.MeshLambertMaterial | undefined;
  if (!m) {
    m = twoTone(new THREE.MeshLambertMaterial(make()));
    mats.set(key, m);
  }
  return m;
};

const f32 = (
  a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute
) => {
  const out = new Float32Array(a.count * a.itemSize);
  for (let i = 0; i < a.count; i++) {
    for (let k = 0; k < a.itemSize; k++) {
      out[i * a.itemSize + k] = a.getComponent(i, k);
    }
  }
  return new THREE.Float32BufferAttribute(out, a.itemSize);
};

export const quad = (
  a: THREE.Vector3,
  b: THREE.Vector3,
  c: THREE.Vector3,
  d: THREE.Vector3,
  u1 = 1,
  v1 = 1,
  u0 = 0,
  v0 = 0
) => {
  const g = new THREE.BufferGeometry();
  const n = new THREE.Vector3()
    .subVectors(b, a)
    .cross(new THREE.Vector3().subVectors(d, a))
    .normalize();
  g.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(
      [a, b, c, a, c, d].flatMap((v) => [v.x, v.y, v.z]),
      3
    )
  );
  g.setAttribute(
    "normal",
    new THREE.Float32BufferAttribute(
      [0, 1, 2, 3, 4, 5].flatMap(() => [n.x, n.y, n.z]),
      3
    )
  );
  g.setAttribute(
    "uv",
    new THREE.Float32BufferAttribute(
      [u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1],
      2
    )
  );
  return g;
};

export const boxGeo = (
  min: THREE.Vector3,
  max: THREE.Vector3,
  tile = 0,
  bottom = false
) => {
  const [x0, y0, z0] = [min.x, min.y, min.z],
    [x1, y1, z1] = [max.x, max.y, max.z];
  const t = (a: number) => (tile ? a / tile : 1);
  const w = x1 - x0,
    h = y1 - y0,
    d = z1 - z0;
  const faces = [
    quad(V(x0, y0, z1), V(x1, y0, z1), V(x1, y1, z1), V(x0, y1, z1), t(w), t(h)),
    quad(V(x1, y0, z0), V(x0, y0, z0), V(x0, y1, z0), V(x1, y1, z0), t(w), t(h)),
    quad(V(x0, y0, z0), V(x0, y0, z1), V(x0, y1, z1), V(x0, y1, z0), t(d), t(h)),
    quad(V(x1, y0, z1), V(x1, y0, z0), V(x1, y1, z0), V(x1, y1, z1), t(d), t(h)),
    quad(V(x0, y1, z1), V(x1, y1, z1), V(x1, y1, z0), V(x0, y1, z0), t(w), t(d)),
  ];
  if (bottom) {
    faces.push(
      quad(V(x0, y0, z0), V(x1, y0, z0), V(x1, y0, z1), V(x0, y0, z1), t(w), t(d))
    );
  }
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
        : new THREE.Float32BufferAttribute(
            new Float32Array(src.attributes.position.count * 2),
            2
          )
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

export type StadiumRig = {
  warGroup: THREE.Group;
  tvGroup: THREE.Group;
  tvTally: THREE.Mesh;
  paranoiaGroup: THREE.Group;
  tarpMesh: THREE.Mesh;
  boards: THREE.Group[];
  gymGroup: THREE.Group;
  helmetGroup: THREE.Group;
  helmetSpin: THREE.Group;
  radioWaves: THREE.Mesh[];
  cloudShadow: THREE.Mesh;
  crowdFlashes: THREE.Sprite[];
  dustUpdates: ((t: number) => void)[];
};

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
  clone.position.set(
    -ctr.x * s,
    centerY ? -ctr.y * s : -box.min.y * s,
    -ctr.z * s
  );
  return wrap;
}

export function buildStadium(root: THREE.Group, kit: Kit = {}): StadiumRig {
  const b = new Batch();
  const railBatch = new Batch();

  const concourseMat = pbrConcrete("stadium_concourse", { base: "#323a4c", cracks: true, roughness: 0.88 });
  const turfMat = pbrTurf("bigHouse_turf_v3", {
    customMap: turfTex(),
    stripes: 12,
    bumpScale: 0.038,
    roughness: 0.88,
  });
  const standBaseMat = lam("standBase", () => ({ color: "#1c2230" }));
  const fasciaMat = pbrConcrete("stadium_fascia", { base: "#47526b", roughness: 0.78 });
  const railMat = pbrMetal("stadium_rail", { color: "#9aa5b8", metalness: 0.48, roughness: 0.38 });
  const steelMat = pbrMetal("stadium_steel", { color: "#7b869b", metalness: 0.45, roughness: 0.42 });
  const goldRibbonMat = new THREE.MeshBasicMaterial({ color: "#f2c12e" });
  const redRibbonMat = new THREE.MeshBasicMaterial({ color: "#d62828" });

  const blueCrowdMat = new THREE.MeshBasicMaterial({
    map: rep(crowdBowlTex("blue"), 7, 1),
    color: "#d4dceb",
    side: THREE.DoubleSide,
  });
  const redCrowdMat = new THREE.MeshBasicMaterial({
    map: rep(crowdBowlTex("red"), 7, 1),
    color: "#d4dceb",
    side: THREE.DoubleSide,
  });
  const splitCrowdMat = new THREE.MeshBasicMaterial({
    map: rep(crowdBowlTex("split"), 5, 1),
    color: "#d4dceb",
    side: THREE.DoubleSide,
  });

  // Outer stadium concrete apron at y = -0.04 (0.04m below turf to avoid Z-fighting)
  const concourse = new THREE.Mesh(
    quad(V(-42, -0.04, 42), V(42, -0.04, 42), V(42, -0.04, -42), V(-42, -0.04, -42), 1, 1),
    concourseMat
  );
  concourse.castShadow = false;
  concourse.receiveShadow = true;
  root.add(concourse);

  // Main Big House Football Turf at y = 0 (30m x 26m, castShadow = false)
  const turf = new THREE.Mesh(
    quad(V(-15, 0, 11), V(15, 0, 11), V(15, 0, -13), V(-15, 0, -13), 1, 1),
    turfMat
  );
  turf.castShadow = false;
  turf.receiveShadow = true;
  root.add(turf);

  // 1-draw-call InstancedMesh of 950 tiny 3D grass tufts (NOINK layer, castShadow = false)
  const bladeParts: THREE.BufferGeometry[] = [];
  for (let bIdx = 0; bIdx < 3; bIdx++) {
    const bg = new THREE.ConeGeometry(0.022, 0.11, 3);
    bg.translate(0, 0.055, 0);
    bg.rotateZ(0.22);
    bg.rotateY((bIdx * Math.PI * 2) / 3);
    bladeParts.push(bg);
  }
  const tuftGeo = mergeGeometries(bladeParts, false);
  const tuftMat = new THREE.MeshStandardMaterial({
    color: "#ffffff",
    roughness: 0.9,
    metalness: 0.0,
  });
  const TUFT_COUNT = 950;
  const tufts = new THREE.InstancedMesh(tuftGeo, tuftMat, TUFT_COUNT);
  tufts.castShadow = false;
  tufts.receiveShadow = true;
  tufts.layers.set(NOINK);
  tufts.matrixAutoUpdate = false;

  let seed = 20231021;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const dummy = new THREE.Object3D();
  const cDark0 = new THREE.Color("#2c7b3d");
  const cDark1 = new THREE.Color("#266b35");
  const cLight0 = new THREE.Color("#419a52");
  const cLight1 = new THREE.Color("#4aa85b");

  let placed = 0;
  let guard = 0;
  while (placed < TUFT_COUNT && guard < 12000) {
    guard++;
    const x = -14.2 + rand() * 28.4;
    let z: number;
    if (rand() < 0.5) {
      z = rand() < 0.5 ? -6.5 + rand() * 4.0 : 2.8 + rand() * 5.0;
    } else {
      z = -12.0 + rand() * 21.2;
    }
    if (Math.abs(x) > 11.8) continue;
    if (Math.abs(x - WAR_ORIGIN[0]) < 1.9 && Math.abs(z - WAR_ORIGIN[2]) < 1.3) continue;
    if (Math.abs(x - HELMET_ORIGIN[0]) < 1.5 && Math.abs(z - HELMET_ORIGIN[2]) < 1.5) continue;
    if ((x / 2.75) * (x / 2.75) + ((z + 1) / 2.25) * ((z + 1) / 2.25) < 1) continue;

    const sxz = 0.75 + rand() * 0.6;
    const sy = 0.65 + rand() * 0.7;
    dummy.position.set(x, 0, z);
    dummy.rotation.set(0, rand() * Math.PI * 2, 0);
    dummy.scale.set(sxz, sy, sxz);
    dummy.updateMatrix();
    tufts.setMatrixAt(placed, dummy.matrix);

    const stripeIdx = Math.floor(((x + 15) / 30) * 12);
    const isEven = stripeIdx % 2 === 0;
    const col = isEven ? (rand() > 0.5 ? cDark0 : cDark1) : rand() > 0.5 ? cLight0 : cLight1;
    tufts.setColorAt(placed, col);
    placed++;
  }
  tufts.count = placed;
  tufts.instanceMatrix.needsUpdate = true;
  if (tufts.instanceColor) tufts.instanceColor.needsUpdate = true;
  root.add(tufts);

  // Low sideline boundary walls & yard markers
  b.add(boxGeo(V(-15.4, 0, -13.4), V(15.4, 0.72, -13.1)), standBaseMat);
  b.add(boxGeo(V(-15.4, 0, -13.4), V(-15.1, 0.72, 11.2)), standBaseMat);
  b.add(boxGeo(V(15.1, 0, -13.4), V(15.4, 0.72, 11.2)), standBaseMat);

  // Sideline safety rail near Hook & Paranoia zones (thin, non-shadow-casting)
  railBatch.add(boxGeo(V(-14, 0.85, -6.4), V(14, 0.9, -6.34)), railMat);
  for (let px = -12; px <= 12; px += 3) {
    railBatch.add(boxGeo(V(px - 0.03, 0, -6.4), V(px + 0.03, 0.88, -6.34)), railMat);
  }

  // 2-Tier "The Big House" Grandstands (Left = Blue, Right = Scarlet Red, Back = Split)
  const addGrandstand = (
    w: number,
    cx: number,
    cz: number,
    rotY: number,
    crowdMat: THREE.Material,
    ribbonMat: THREE.Material
  ) => {
    const mStand = new THREE.Matrix4()
      .makeTranslation(cx, 0, cz)
      .multiply(new THREE.Matrix4().makeRotationY(rotY));

    // Concrete deck backing BEHIND the crowd slopes so all lower & upper tiers are 100% visible
    b.add(boxGeo(V(-w / 2, 0, -11.8), V(w / 2, 9.2, -10.8)), standBaseMat, mStand);
    b.add(boxGeo(V(-w / 2, 0, -0.2), V(w / 2, 0.9, 0.2)), standBaseMat, mStand);

    // Lower deck crowd slope (rises cleanly from y=0.8..3.9, z=0..-4.7)
    const lowerSlope = new THREE.PlaneGeometry(w, 6.2);
    lowerSlope.rotateX(-0.56);
    lowerSlope.translate(0, 2.35, -2.35);
    b.add(lowerSlope, crowdMat, mStand);

    // Concrete fascia + glowing team color ribbon
    b.add(boxGeo(V(-w / 2, 3.85, -5.05), V(w / 2, 4.55, -4.65)), fasciaMat, mStand);
    const ribbon = new THREE.PlaneGeometry(w, 0.34);
    ribbon.translate(0, 4.2, -4.62);
    b.add(ribbon, ribbonMat, mStand);

    // Upper deck crowd slope (rises cleanly from y=4.5..8.9, z=-4.7..-11.0)
    const upperSlope = new THREE.PlaneGeometry(w, 8.0);
    upperSlope.rotateX(-0.52);
    upperSlope.translate(0, 6.9, -7.8);
    b.add(upperSlope, crowdMat, mStand);
  };

  addGrandstand(34, -16.8, -1.5, Math.PI / 2, blueCrowdMat, goldRibbonMat); // Michigan Blue side
  addGrandstand(34, 16.8, -1.5, -Math.PI / 2, redCrowdMat, redRibbonMat);  // Ohio State Red side
  addGrandstand(35, 0, -14.8, 0, splitCrowdMat, goldRibbonMat);            // Back split endzone stands

  // 4 Corner + 2 Mid-Back Stadium Floodlight Towers + Giant Scoreboard at [0, 8.8, -13.6]
  const towerPositions: [number, number][] = [
    [-16.2, -14.6],
    [16.2, -14.6],
    [-16.2, 11.8],
    [16.2, 11.8],
  ];
  for (const [tx, tz] of towerPositions) {
    b.add(boxGeo(V(tx - 0.35, 0, tz - 0.35), V(tx + 0.35, 13.5, tz + 0.35)), steelMat);
    b.add(boxGeo(V(tx - 1.6, 13.2, tz - 0.3), V(tx + 1.6, 14.6, tz + 0.3)), steelMat);
  }
  const backTowers: [number, number][] = [
    [-8.5, -24.8],
    [8.5, -24.8],
  ];
  for (const [tx, tz] of backTowers) {
    b.add(boxGeo(V(tx - 0.35, 9.0, tz - 0.35), V(tx + 0.35, 14.8, tz + 0.35)), steelMat);
    b.add(boxGeo(V(tx - 1.65, 13.7, tz - 0.3), V(tx + 1.65, 15.1, tz + 0.3)), steelMat);
  }
  // 14 Alternating Maize & Scarlet Pennants along Top Back Grandstand Rim
  for (let i = 0; i < 14; i++) {
    const px = -13 + i * 2;
    if (Math.abs(px) < 5.2) continue;
    railBatch.add(boxGeo(V(px - 0.03, 9.0, -25.68), V(px + 0.03, 10.5, -25.62)), railMat);
    railBatch.add(
      quad(
        V(px + 0.03, 9.95, -25.64),
        V(px + 0.72, 10.18, -25.64),
        V(px + 0.72, 10.26, -25.64),
        V(px + 0.03, 10.48, -25.64)
      ),
      i % 2 === 0 ? goldRibbonMat : redRibbonMat
    );
  }
  // Broadcast Scoreboard Cabinet, Protruding 3D Bezel, Crown Cap, Speaker Wings & Braced Support Legs
  b.add(boxGeo(V(-4.95, 6.85, -14.15), V(4.95, 10.75, -13.55)), steelMat);
  // Protruding 3D Bezel Frame
  b.add(boxGeo(V(-4.98, 10.55, -13.55), V(4.98, 10.78, -13.4)), fasciaMat);
  b.add(boxGeo(V(-4.98, 6.82, -13.55), V(4.98, 7.05, -13.4)), fasciaMat);
  b.add(boxGeo(V(-4.98, 7.05, -13.55), V(-4.7, 10.55, -13.4)), fasciaMat);
  b.add(boxGeo(V(4.7, 7.05, -13.55), V(4.98, 10.55, -13.4)), fasciaMat);
  // Stepped Architectural Crown Cap + Gold Trim Strip
  b.add(boxGeo(V(-3.4, 10.75, -14.0), V(3.4, 11.22, -13.45)), standBaseMat);
  railBatch.add(boxGeo(V(-3.42, 10.82, -13.45), V(3.42, 10.95, -13.41)), goldRibbonMat);
  // Left & Right Speaker Grille Wings + Acoustic Louver Bars
  for (const [wx0, wx1] of [[-5.65, -4.95], [4.95, 5.65]] as [number, number][]) {
    b.add(boxGeo(V(wx0, 7.25, -14.0), V(wx1, 10.35, -13.52)), standBaseMat);
    for (const ly of [7.65, 8.35, 9.05, 9.75]) {
      b.add(boxGeo(V(wx0 + 0.08, ly - 0.07, -13.52), V(wx1 - 0.08, ly + 0.07, -13.44)), steelMat);
    }
  }
  // Support Legs & Thin Horizontal Steel Tie-Beams
  b.add(boxGeo(V(-2.25, 0, -14.12), V(-1.7, 6.9, -13.65)), steelMat);
  b.add(boxGeo(V(1.7, 0, -14.12), V(2.25, 6.9, -13.65)), steelMat);
  for (const ty of [2.4, 4.4, 6.2]) {
    railBatch.add(boxGeo(V(-1.72, ty - 0.05, -13.94), V(1.72, ty + 0.05, -13.84)), steelMat);
  }

  // Midfield-aligned Yellow Field-Goal Posts + Padded Base + Wind Streamers (non-shadow-casting)
  const padMat = lam("goalPad", () => ({ color: "#0b2c5e" }));
  for (const gx of [-11.8, 11.8]) {
    railBatch.add(boxGeo(V(gx - 0.14, 0, -1.14), V(gx + 0.14, 1.45, -0.86)), padMat);
    railBatch.add(boxGeo(V(gx - 0.07, 1.45, -1.07), V(gx + 0.07, 2.4, -0.93)), goldRibbonMat);
    railBatch.add(boxGeo(V(gx - 0.06, 2.35, -2.25), V(gx + 0.06, 2.5, 0.25)), goldRibbonMat);
    railBatch.add(boxGeo(V(gx - 0.05, 2.4, -2.25), V(gx + 0.05, 5.6, -2.14)), goldRibbonMat);
    railBatch.add(boxGeo(V(gx - 0.05, 2.4, 0.14), V(gx + 0.05, 5.6, 0.25)), goldRibbonMat);
    // Top wind-ribbon streamers
    railBatch.add(
      boxGeo(V(gx - 0.03, 5.55, -2.28), V(gx + 0.28, 5.72, -2.12)),
      gx < 0 ? goldRibbonMat : redRibbonMat
    );
    railBatch.add(
      boxGeo(V(gx - 0.03, 5.55, 0.12), V(gx + 0.28, 5.72, 0.28)),
      gx < 0 ? goldRibbonMat : redRibbonMat
    );
  }

  // Sideline Team Benches, Orange/Yellow Gatorade Coolers & Endzone Pylons (clear of camera/actor lanes)
  const benchMat = pbrMetal("benchAlum", { color: "#cfd6e2", metalness: 0.76, roughness: 0.3 });
  const orangeMat = lam("coolerOrange", () => ({ color: "#ef6c20" }));
  const whiteLidMat = lam("coolerLid", () => ({ color: "#f4f6fa" }));
  for (const bx of [-4.2, 4.2]) {
    b.add(boxGeo(V(bx - 1.35, 0.42, -7.25), V(bx + 1.35, 0.48, -6.82)), benchMat);
    b.add(boxGeo(V(bx - 1.25, 0, -7.15), V(bx - 1.15, 0.42, -6.92)), steelMat);
    b.add(boxGeo(V(bx + 1.15, 0, -7.15), V(bx + 1.25, 0.42, -6.92)), steelMat);
    const bs = makeContactShadow(3.0, 0.9, 0.34);
    bs.position.set(bx, 0.008, -7.02);
    root.add(bs);
  }
  for (const cx of [-2.35, 2.35]) {
    b.add(boxGeo(V(cx - 0.35, 0, -7.2), V(cx + 0.35, 0.56, -6.8)), steelMat);
    const jug = new THREE.CylinderGeometry(0.22, 0.22, 0.52, 14);
    b.add(jug, orangeMat, new THREE.Matrix4().makeTranslation(cx, 0.82, -7.0));
    const lid = new THREE.CylinderGeometry(0.23, 0.23, 0.09, 14);
    b.add(lid, whiteLidMat, new THREE.Matrix4().makeTranslation(cx, 1.1, -7.0));
    const cs = makeContactShadow(1.0, 1.0, 0.36);
    cs.position.set(cx, 0.008, -7.0);
    root.add(cs);
  }
  const conePositions: [number, number][] = [
    [-11.7, -9.9],
    [-11.7, 9.9],
    [11.7, -9.9],
    [11.7, 9.9],
    [-3.26, -4.46], // Beat 1 Hook sideline pylon
    [PARANOIA_ORIGIN[0] - 2.89, PARANOIA_ORIGIN[2] + 3.21], // Beat 5 lower-left pylon
  ];
  if (kit.cone) {
    for (const [cx, cz] of conePositions) {
      const cGlb = fitGlb(kit.cone, 0.50, false);
      cGlb.position.set(cx, 0, cz);
      root.add(cGlb);
    }
  } else {
    for (const [cx, cz] of conePositions) {
      b.add(boxGeo(V(cx - 0.09, 0, cz - 0.09), V(cx + 0.09, 0.48, cz + 0.09)), orangeMat);
    }
  }
  // Beat 4 lower-left gear case (foreground depth prop)
  b.add(boxGeo(V(TV_ORIGIN[0] - 2.35, 0, TV_ORIGIN[2] + 2.15), V(TV_ORIGIN[0] - 1.95, 0.44, TV_ORIGIN[2] + 2.48)), steelMat);

  if (kit.football) {
    for (const [fx, fz, ry] of [[-1.65, -2.55, 0.55], [1.75, -3.15, -0.8]] as [number, number, number][]) {
      const fb = fitGlb(kit.football, 0.24, false);
      fb.position.set(fx, 0, fz);
      fb.rotation.y = ry;
      root.add(fb);
    }
  }

  b.build(root);
  railBatch.build(root, false, false);

  // HDR emissive floodlight banks (NOINK so bloom pops cleanly)
  const floodMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(3.2, 2.9, 2.3),
  });
  for (const [tx, tz] of towerPositions) {
    const bank = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 1.0), floodMat);
    bank.position.set(tx, 13.9, tz + (tz < 0 ? 0.33 : -0.33));
    if (tz > 0) bank.rotation.y = Math.PI;
    bank.layers.set(NOINK);
    root.add(bank);
  }
  for (const [tx, tz] of backTowers) {
    const bank = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 1.05), floodMat);
    bank.position.set(tx, 14.4, tz + 0.33);
    bank.layers.set(NOINK);
    root.add(bank);
  }

  // 18 Animated Crowd Camera Flash Sprites across Back Grandstand (NOINK)
  const flashCanvas = document.createElement("canvas");
  flashCanvas.width = flashCanvas.height = 64;
  const fg = flashCanvas.getContext("2d")!;
  const fGrad = fg.createRadialGradient(32, 32, 2, 32, 32, 30);
  fGrad.addColorStop(0, "rgba(255,255,255,1)");
  fGrad.addColorStop(0.28, "rgba(235,245,255,0.75)");
  fGrad.addColorStop(1, "rgba(235,245,255,0)");
  fg.fillStyle = fGrad;
  fg.fillRect(0, 0, 64, 64);
  fg.fillStyle = "rgba(255,255,255,0.85)";
  fg.fillRect(30, 6, 4, 52);
  fg.fillRect(6, 30, 52, 4);
  const flashTex = new THREE.CanvasTexture(flashCanvas);

  const crowdFlashes: THREE.Sprite[] = [];
  let fSeed = 77123;
  const fRand = () => {
    fSeed = (fSeed * 1664525 + 1013904223) >>> 0;
    return fSeed / 4294967296;
  };
  for (let i = 0; i < 18; i++) {
    const isUpper = i >= 9;
    const x = isUpper ? -13 + fRand() * 26 : -12 + fRand() * 24;
    const u = isUpper ? -1.8 + fRand() * 3.5 : -1.4 + fRand() * 3.0;
    const y = isUpper ? 6.9 + u * 0.868 : 2.35 + u * 0.847;
    const z = (isUpper ? -22.6 - u * 0.497 : -17.15 - u * 0.531) + 0.35;
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: flashTex,
        color: new THREE.Color(2.4, 2.4, 2.6),
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    sp.position.set(x, y, z);
    sp.visible = false;
    sp.layers.set(NOINK);
    root.add(sp);
    crowdFlashes.push(sp);
  }

  // Unlit Big House Scoreboard Face + HDR Gold Bezel Accent Strips (NOINK)
  const sbFace = new THREE.Mesh(
    new THREE.PlaneGeometry(9.4, 3.5),
    new THREE.MeshBasicMaterial({ map: scoreboardTex() })
  );
  sbFace.position.set(0, 8.8, -13.52);
  sbFace.layers.set(NOINK);
  root.add(sbFace);

  const sbAccentMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(2.4, 1.85, 0.4),
  });
  for (const sy of [10.76, 6.84]) {
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(9.8, 0.08), sbAccentMat);
    strip.position.set(0, sy, -13.38);
    strip.layers.set(NOINK);
    root.add(strip);
  }

  // Subtle diagonal stadium floodlight shafts from back towers
  for (const dir of [-1, 1]) {
    const shaft = makeLightShaft({ w: 4.5, h: 14, color: "#fff2d0", opacity: 0.14 });
    shaft.position.set(dir * 13.5, 8.4, -12.2);
    shaft.rotation.z = dir * 0.28;
    root.add(shaft);
  }

  // ---------------- Zone 2: War-Room Table & 600-Page Manifesto ----------------
  const warGroup = new THREE.Group();
  const [WX, , WZ] = WAR_ORIGIN;
  const wb = new Batch();
  const woodMat = pbrWood("oak_war", { base: "#8b5a34", planks: 8, nails: true, roughness: 0.58 });
  const legMat = lam("warLegs", () => ({ color: "#232836" }));
  const binderSideMat = lam("binderSide", () => ({ color: "#0f2c5c" }));
  const pagesMat = lam("pages", () => ({ color: "#f4efe2" }));

  // Wooden table (top y = 0.86) + soft contact shadow
  wb.add(boxGeo(V(WX - 1.35, 0.76, WZ - 0.62), V(WX + 1.35, 0.86, WZ + 0.62)), woodMat);
  for (const dx of [-1.2, 1.2]) {
    for (const dz of [-0.5, 0.5]) {
      wb.add(boxGeo(V(WX + dx - 0.06, 0, WZ + dz - 0.06), V(WX + dx + 0.06, 0.76, WZ + dz + 0.06)), legMat);
    }
  }
  const warCS = makeContactShadow(3.1, 1.6, 0.38);
  warCS.position.set(WX, 0.008, WZ);
  warGroup.add(warCS);
  // Thick 600-Page Manifesto block standing upright on right side of table
  wb.add(boxGeo(V(WX + 0.36, 0.86, WZ - 0.12), V(WX + 1.08, 1.76, WZ + 0.14)), binderSideMat);
  wb.add(boxGeo(V(WX + 0.39, 0.88, WZ - 0.1), V(WX + 1.05, 1.74, WZ + 0.11)), pagesMat);
  wb.build(warGroup);

  // Unlit Manifesto front cover plate
  const manCover = new THREE.Mesh(
    new THREE.PlaneGeometry(0.72, 0.90),
    new THREE.MeshBasicMaterial({ map: manifestoTex() })
  );
  manCover.position.set(WX + 0.72, 1.31, WZ + 0.15);
  manCover.layers.set(NOINK);
  warGroup.add(manCover);

  // Fanned stack of 30+ rival tickets on left side of table (unlit)
  const tickMat = new THREE.MeshBasicMaterial({ map: ticketTex(), side: THREE.DoubleSide });
  for (let i = 0; i < 6; i++) {
    const tc = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.28), tickMat);
    tc.position.set(WX - 0.68 + i * 0.13, 0.88 + i * 0.02, WZ + 0.08 + (i % 2) * 0.08);
    tc.rotation.x = -Math.PI / 2 + 0.14;
    tc.rotation.z = -0.35 + i * 0.14;
    tc.layers.set(NOINK);
    warGroup.add(tc);
  }
  if (kit.laptop) {
    const lap = fitGlb(kit.laptop, 0.34, false);
    lap.position.set(WX + 0.12, 0.86, WZ - 0.35);
    lap.rotation.y = 0.45;
    warGroup.add(lap);
  }
  if (kit.football) {
    const wfb = fitGlb(kit.football, 0.22, false);
    wfb.position.set(WX - 0.96, 0.86, WZ - 0.34);
    wfb.rotation.y = 0.4;
    warGroup.add(wfb);
  }
  root.add(warGroup);

  // ---------------- Zone 3: TV Broadcast Boom Camera ----------------
  const tvGroup = new THREE.Group();
  const [TX, , TZ] = TV_ORIGIN;
  const camX = TX + 0.92;
  const camZ = TZ + 0.92;
  if (kit.tvCamera) {
    const camGlb = fitGlb(kit.tvCamera, 1.75, false);
    camGlb.position.set(camX, 0, camZ);
    camGlb.rotation.y = -0.55;
    tvGroup.add(camGlb);
  } else {
    const tvb = new Batch();
    const camBodyMat = lam("tvCamBody", () => ({ color: "#222736" }));
    const lensMat = twoTone(
      new THREE.MeshPhongMaterial({ color: "#151924", specular: "#8cc8ff", shininess: 90 })
    );
    // Tripod legs & camera housing
    tvb.add(boxGeo(V(camX - 0.06, 0, camZ - 0.06), V(camX + 0.06, 1.32, camZ + 0.06)), steelMat);
    tvb.add(boxGeo(V(camX - 0.45, 0, camZ - 0.35), V(camX + 0.45, 0.08, camZ + 0.35)), steelMat);
    const camHead = new THREE.Matrix4()
      .makeTranslation(camX, 1.45, camZ)
      .multiply(new THREE.Matrix4().makeRotationY(0.72));
    tvb.add(boxGeo(V(-0.24, -0.2, -0.42), V(0.24, 0.22, 0.42)), camBodyMat, camHead);
    const lensGeo = new THREE.CylinderGeometry(0.14, 0.16, 0.38, 16);
    lensGeo.rotateX(Math.PI / 2);
    lensGeo.translate(0, 0, -0.58);
    tvb.add(lensGeo, lensMat, camHead);
    tvb.build(tvGroup);
  }

  const tvTally = new THREE.Mesh(
    new THREE.SphereGeometry(0.065, 10, 10),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(3.5, 0.3, 0.3) })
  );
  tvTally.position.set(
    camX - (kit.tvCamera ? 0.02 : 0.15),
    kit.tvCamera ? 1.88 : 1.72,
    camZ - (kit.tvCamera ? 0.02 : 0.12)
  );
  tvTally.layers.set(NOINK);
  tvGroup.add(tvTally);
  const tvCS = makeContactShadow(1.2, 1.2, 0.35);
  tvCS.position.set(camX, 0.008, camZ);
  tvGroup.add(tvCS);
  root.add(tvGroup);

  // ---------------- Zone 4: Paranoia Sideline (Giant Tarp + Pizza / Pikachu / Meme Boards) ----------------
  const paranoiaGroup = new THREE.Group();
  const [PX, , PZ] = PARANOIA_ORIGIN;

  // Giant black & scarlet privacy tarp (clear of PIZZA! board on the right)
  const tarpMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(2.15, 1.55),
    lam("tarpCloth", () => ({ color: "#1c2233", side: THREE.DoubleSide }))
  );
  tarpMesh.position.set(PX - 1.85, 1.25, PZ + 0.18);
  tarpMesh.castShadow = true;
  tarpMesh.receiveShadow = true;
  paranoiaGroup.add(tarpMesh);

  // 3 Unlit Cue-Card Poster Boards on wooden handles (handle placed behind card)
  const boards: THREE.Group[] = [];
  const boardDefs: [number, THREE.CanvasTexture][] = [
    [PX - 0.05, pizzaBoardTex()],
    [PX + 1.15, pikaBoardTex()],
    [PX + 2.35, memeBoardTex()],
  ];
  for (const [bx, tex] of boardDefs) {
    const bg = new THREE.Group();
    bg.position.set(bx, 2.02, PZ + 0.28);
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035, 0.035, 0.8, 8),
      woodMat
    );
    pole.position.set(0, -0.88, -0.06);
    bg.add(pole);
    const card = new THREE.Mesh(
      new THREE.PlaneGeometry(0.96, 0.96),
      new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide })
    );
    card.layers.set(NOINK);
    bg.add(card);
    paranoiaGroup.add(bg);
    boards.push(bg);
  }
  root.add(paranoiaGroup);

  // ---------------- Zone 5: Roaring Gym Tabletop Diorama ----------------
  const gymGroup = new THREE.Group();
  const [GX, , GZ] = GYM_ORIGIN;
  const gb = new Batch();
  gb.add(boxGeo(V(GX - 2.45, 0, GZ - 1.55), V(GX + 2.45, 0.85, GZ + 1.55)), woodMat);
  // 3-step mini bleacher at back of gym floor for the tiny filming spy
  gb.add(boxGeo(V(GX - 1.8, 0.85, GZ - 1.48), V(GX + 1.8, 1.1, GZ - 1.25)), fasciaMat);
  gb.add(boxGeo(V(GX - 1.8, 0.85, GZ - 1.25), V(GX + 1.8, 1.38, GZ - 1.02)), standBaseMat);
  gb.add(boxGeo(V(GX - 1.8, 1.38, GZ - 1.48), V(GX + 1.8, 1.5, GZ - 1.22)), fasciaMat);
  // Mini basketball hoops on left & right court ends (clearly framed inside Beat 7)
  const hoopZ = GZ - 0.35;
  for (const side of [-1, 1]) {
    const hx = GX + side * 1.50;
    gb.add(boxGeo(V(hx - 0.04, 0.87, hoopZ - 0.04), V(hx + 0.04, 1.95, hoopZ + 0.04)), steelMat);
    gb.add(boxGeo(V(hx - side * 0.06, 1.75, hoopZ - 0.32), V(hx + side * 0.02, 2.25, hoopZ + 0.32)), pagesMat);
  }
  gb.build(gymGroup);

  if (kit.hoop) {
    const rimSrc = kit.hoop.clone(true);
    const detachedBall = rimSrc.getObjectByName("Sphere");
    if (detachedBall?.parent) detachedBall.parent.remove(detachedBall);
    for (const side of [-1, 1]) {
      const hx = GX + side * 1.50;
      const rim = fitGlb(rimSrc, 0.34, true);
      rim.position.set(hx - side * 0.22, 1.84, hoopZ);
      gymGroup.add(rim);
    }
  }

  const gymFloor = new THREE.Mesh(
    quad(
      V(GX - 2.35, 0.87, GZ + 1.45),
      V(GX + 2.35, 0.87, GZ + 1.45),
      V(GX + 2.35, 0.87, GZ - 0.95),
      V(GX - 2.35, 0.87, GZ - 0.95),
      1,
      1
    ),
    lam("gymCourt", () => ({ map: gymFloorTex() }))
  );
  gymFloor.castShadow = false;
  gymFloor.receiveShadow = true;
  gymGroup.add(gymFloor);
  const gymCS = makeContactShadow(5.3, 3.4, 0.4);
  gymCS.position.set(GX, 0.008, GZ);
  gymGroup.add(gymCS);
  root.add(gymGroup);

  // ---------------- Zone 6: Giant 3D Quarterback Helmet & Glowing Radio ----------------
  const helmetGroup = new THREE.Group();
  const [HX, , HZ] = HELMET_ORIGIN;
  const hb = new Batch();
  const helmetPedMat = pbrConcrete("helmet_pedestal", { base: "#56627a", roughness: 0.78 });
  hb.add(boxGeo(V(HX - 0.9, 0, HZ - 0.9), V(HX + 0.9, 0.82, HZ + 0.9)), helmetPedMat);
  hb.build(helmetGroup);
  const helmetCS = makeContactShadow(2.2, 2.2, 0.38);
  helmetCS.position.set(HX, 0.008, HZ);
  helmetGroup.add(helmetCS);

  const helmetSpin = new THREE.Group();
  helmetSpin.position.set(HX, 1.56, HZ);

  if (kit.helmet) {
    const helmGlb = fitGlb(kit.helmet, 1.38, true);
    helmGlb.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
      if (m && m.name === "Mat") {
        const cloned = m.clone();
        cloned.color.set("#0b2c5e");
        cloned.roughness = 0.32;
        cloned.metalness = 0.14;
        (o as THREE.Mesh).material = cloned;
      }
    });
    helmGlb.rotation.y = 0.52;
    helmetSpin.add(helmGlb);
  } else {
    // Smooth MeshPhongMaterial (no twoTone) for glossy Maize & Blue helmet shell per SKILL.md
    const shellMat = new THREE.MeshPhongMaterial({
      color: "#0b2c5e",
      specular: "#9dc6ff",
      shininess: 90,
    });
    const stripeMat = new THREE.MeshPhongMaterial({
      color: "#f2c12e",
      specular: "#fff0a8",
      shininess: 75,
    });
    const maskMat = new THREE.MeshPhongMaterial({
      color: "#cfd6e3",
      specular: "#ffffff",
      shininess: 65,
    });

    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.68, 24, 20), shellMat);
    dome.castShadow = true;
    helmetSpin.add(dome);

    // Maize center stripe + side wings
    const stripe = new THREE.Mesh(
      new THREE.TorusGeometry(0.685, 0.06, 10, 24, Math.PI * 1.15),
      stripeMat
    );
    stripe.rotation.y = Math.PI / 2;
    stripe.rotation.z = -0.15;
    helmetSpin.add(stripe);

    // Grey facemask cage bars
    for (const fy of [-0.12, -0.28, -0.44]) {
      const bar = new THREE.Mesh(
        new THREE.TorusGeometry(0.56, 0.032, 8, 18, Math.PI * 0.72),
        maskMat
      );
      bar.position.set(0.28, fy, 0);
      bar.rotation.x = Math.PI / 2;
      bar.rotation.z = -Math.PI * 0.36;
      helmetSpin.add(bar);
    }
  }

  // Glowing green in-helmet radio earpiece + animated pulse rings (NOINK)
  const earX = kit.helmet ? -0.16 : -0.08;
  const earY = kit.helmet ? -0.18 : -0.05;
  const earZ = kit.helmet ? 0.72 : 0.67;
  const radioEarpiece = new THREE.Mesh(
    new THREE.SphereGeometry(0.10, 14, 14),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0.4, 3.6, 1.2) })
  );
  radioEarpiece.position.set(earX, earY, earZ);
  radioEarpiece.layers.set(NOINK);
  helmetSpin.add(radioEarpiece);

  const radioWaves: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const wMesh = new THREE.Mesh(
      new THREE.RingGeometry(0.11, 0.145, 24),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(0.4, 3.2, 1.1),
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
      })
    );
    wMesh.position.set(earX - (kit.helmet ? 0.02 : 0), earY, earZ + 0.05);
    if (kit.helmet) wMesh.rotation.y = -0.22;
    wMesh.layers.set(NOINK);
    helmetSpin.add(wMesh);
    radioWaves.push(wMesh);
  }

  helmetGroup.add(helmetSpin);
  root.add(helmetGroup);

  // Subtle overhead alpha-mapped cloud shadow plane (castShadow only, outside camera frustum)
  const csCanvas = document.createElement("canvas");
  csCanvas.width = csCanvas.height = 256;
  const cg = csCanvas.getContext("2d")!;
  cg.clearRect(0, 0, 256, 256);
  cg.fillStyle = "#000000";
  for (const [cx, cy, rx, ry] of [[86, 102, 54, 34], [156, 128, 62, 38], [116, 152, 48, 32]]) {
    cg.beginPath();
    cg.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    cg.fill();
  }
  const csTex = new THREE.CanvasTexture(csCanvas);
  const cloudShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 14),
    new THREE.MeshBasicMaterial({ map: csTex, alphaTest: 0.5, transparent: true, opacity: 0.0, depthWrite: false })
  );
  cloudShadow.customDepthMaterial = new THREE.MeshDepthMaterial({
    depthPacking: THREE.RGBADepthPacking,
    map: csTex,
    alphaTest: 0.5,
  });
  cloudShadow.rotation.x = -Math.PI / 2;
  cloudShadow.position.set(0, 22, -2);
  cloudShadow.castShadow = true;
  cloudShadow.receiveShadow = false;
  cloudShadow.layers.set(NOINK);
  root.add(cloudShadow);

  // Atmospheric drifting dust motes across main field and close-up zones (NOINK, 1 shared texture)
  const dustUpdates: ((t: number) => void)[] = [];
  const mountDust = (
    parent: THREE.Object3D,
    at: [number, number, number],
    opts: { count: number; spread: [number, number, number]; opacity: number; seed: number }
  ) => {
    const dm = makeDustMotes(opts);
    dm.group.position.set(at[0], at[1], at[2]);
    parent.add(dm.group);
    dustUpdates.push(dm.update);
  };
  mountDust(root, [0, 0, -1.2], { count: 20, spread: [5.5, 2.8, 5.5], opacity: 0.48, seed: 11 });
  mountDust(warGroup, [WX, 0, WZ], { count: 12, spread: [4.2, 2.4, 3.2], opacity: 0.45, seed: 23 });
  mountDust(tvGroup, [TX, 0, TZ], { count: 12, spread: [4.2, 2.4, 3.2], opacity: 0.45, seed: 37 });
  mountDust(gymGroup, [GX, 0.85, GZ], { count: 12, spread: [4.2, 2.2, 3.0], opacity: 0.45, seed: 53 });

  return {
    warGroup,
    tvGroup,
    tvTally,
    paranoiaGroup,
    tarpMesh,
    boards,
    gymGroup,
    helmetGroup,
    helmetSpin,
    radioWaves,
    cloudShadow,
    crowdFlashes,
    dustUpdates,
  };
}
