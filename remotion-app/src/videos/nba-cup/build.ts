// Static & animated 3D world geometry for "Why the NBA Painted Its Courts Neon for $500,000" (NbaCupShort).
// Unified contiguous NBA Arena & Las Vegas Showdown world with 5 open zones:
//   1. Main Court & North/South Hoops   COURT_ORIGIN  = [0, 0, 0]
//   2. Sideline Bench & Scorer Table    BENCH_ORIGIN  = [6.8, 0, -1.2]
//   3. VIP Fan Lounge (3-Tier Wall+TV)  LOUNGE_ORIGIN = [-7.8, 0, 2.2]
//   4. Ice-Rink Monopoly Diorama        ICE_ORIGIN    = [7.4, 0, 4.8]
//   5. Las Vegas $500K Bonus Stage      VEGAS_ORIGIN  = [0, 0, 11.4]
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import {
  COURT_ORIGIN,
  BENCH_ORIGIN,
  LOUNGE_ORIGIN,
  ICE_ORIGIN,
  VEGAS_ORIGIN,
  FOREGROUND,
} from "./story";
import {
  courtTex,
  crowdBowlTex,
  scoreboardTex,
  calendarTex,
  tvScreenTex,
  monopolyIceTex,
  bonusCheckTex,
  cashStackTex,
  vegasHeaderTex,
  ribbonBoardTex,
  briefcaseLidTex,
  briefcaseInnerLidTex,
  cashBundleTopTex,
  cashBundleSideTex,
  briefcaseShellTex,
  loungePosterTex,
  vipLoungeSignTex,
  popcornTex,
} from "./paint";
import { twoTone } from "./shade";
import { NOINK } from "./ink";
import { pbrWood, pbrConcrete, pbrMetal, pbrCarpet, pbrPlaster } from "../_shared/pbr";
import { makeContactShadow, makeLightShaft, makeDustMotes, makeBraidedRug } from "../_shared/dressing";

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
  const w = x1 - x0;
  const h = y1 - y0;
  const d = z1 - z0;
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
  const c = src.clone(true);
  c.updateMatrixWorld(true);
  const b0 = new THREE.Box3().setFromObject(c);
  const s0 = new THREE.Vector3();
  const mid = new THREE.Vector3();
  b0.getSize(s0);
  b0.getCenter(mid);
  const scale = targetH / Math.max(0.001, s0.y);
  c.scale.setScalar(scale);
  c.position.set(-mid.x * scale, centerY ? -mid.y * scale : -b0.min.y * scale, -mid.z * scale);
  c.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh) {
      m.castShadow = true;
      m.receiveShadow = true;
      m.layers.set(0);
    }
  });
  wrap.add(c);
  return wrap;
}

function makeBasketball(radius = 0.145): THREE.Group {
  const g = new THREE.Group();
  const ballMat = new THREE.MeshPhongMaterial({
    color: "#f26622",
    specular: "#ffc899",
    shininess: 52,
    emissive: "#4a1602",
    emissiveIntensity: 0.35,
  });
  const seamMat = new THREE.MeshPhongMaterial({ color: "#191c24", specular: "#4a5164", shininess: 30 });
  const sph = new THREE.Mesh(new THREE.SphereGeometry(radius, 24, 18), ballMat);
  sph.castShadow = true;
  sph.receiveShadow = true;
  g.add(sph);
  for (const rot of [
    [0, 0, 0],
    [Math.PI / 2, 0, 0],
    [0, Math.PI / 2, 0],
  ] as [number, number, number][]) {
    const seam = new THREE.Mesh(new THREE.TorusGeometry(radius * 1.005, radius * 0.045, 6, 24), seamMat);
    seam.rotation.set(rot[0], rot[1], rot[2]);
    g.add(seam);
  }
  return g;
}

function makeCupTrophy(): THREE.Group {
  const g = new THREE.Group();
  const goldMat = new THREE.MeshPhongMaterial({ color: "#f5c542", specular: "#fff6cc", shininess: 110 });
  const baseMat = new THREE.MeshPhongMaterial({ color: "#141a2b", specular: "#52638f", shininess: 60 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.18, 20), baseMat);
  base.position.y = 0.09;
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.12, 0.34, 16), goldMat);
  stem.position.y = 0.35;
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.09, 0.36, 20), goldMat);
  bowl.position.y = 0.68;
  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 18, 14), goldMat);
  orb.position.y = 0.92;
  for (const m of [base, stem, bowl, orb]) {
    m.castShadow = true;
    g.add(m);
  }
  return g;
}

export type ArenaRig = {
  courtMat: THREE.MeshLambertMaterial;
  courtMats: THREE.MeshLambertMaterial[];
  courtMesh: THREE.Mesh;
  courtTexs: [THREE.CanvasTexture, THREE.CanvasTexture, THREE.CanvasTexture];
  courtPhong: THREE.MeshPhongMaterial;
  boardMat: THREE.MeshBasicMaterial;
  boardGroup: THREE.Group;
  boardTexs: Record<"nov" | "cup" | "up30" | "vegas", THREE.CanvasTexture>;
  briefcaseGroup: THREE.Group;
  briefcaseLid: THREE.Group;
  briefcaseCash: THREE.Group;
  trophyPedestal: THREE.Group;
  mainBall: THREE.Group;
  dunkBall: THREE.Group;
  northRim: THREE.Object3D | null;
  southHoopGroup: THREE.Group;
  calGroup: THREE.Group;
  tvGlowLight: THREE.PointLight;
  vegasLight: THREE.PointLight;
  vegasCheck: THREE.Group;
  crowdFlashes: THREE.Sprite[];
  dustUpdates: ((t: number) => void)[];
  confettiUpdate: (f: number) => void;
  fgProps: { mesh: THREE.Object3D; from: number; to: number }[];
};

export function buildArena(root: THREE.Group, kit: Kit): ArenaRig {
  const b = new Batch();

  // Shared PBR Materials (GTX 1050 3GB friendly 512px)
  const arenaApronMat = pbrConcrete("nc_apron", { base: "#20283d", roughness: 0.72 });
  const steelMat = pbrMetal("nc_steel", { color: "#2d3548", metalness: 0.65, roughness: 0.38 });
  const goldTrimMat = pbrMetal("nc_gold", { color: "#d6a428", metalness: 0.72, roughness: 0.28 });
  const woodMat = pbrWood("nc_wood", { base: "#7c5234", roughness: 0.56 });
  const darkWoodMat = pbrWood("nc_darkwood", { base: "#4d3221", roughness: 0.62 });
  const plasterMat = pbrPlaster("nc_plaster", { base: "#e6e9f2", roughness: 0.82 });
  const carpetMat = pbrCarpet("nc_carpet", { rings: ["#2b3d64", "#364c7c", "#243456"], roughness: 0.90 });
  const redCarpetMat = pbrCarpet("nc_redcarpet", { rings: ["#8c1d30", "#a6243a", "#721626"], roughness: 0.88 });
  const standBaseMat = lam("nc_standBase", () => ({ color: "#28324a" }));
  const fasciaMat = lam("nc_fascia", () => ({ color: "#151c2e" }));
  const cushionMat = lam("nc_cushion", () => ({ color: "#182442" }));

  // 1. Contiguous Arena Floor Slab (y = 0)
  b.add(boxGeo(V(-24, -0.4, -20), V(24, 0, 22), 4, false), arenaApronMat);

  // 2. Main Basketball Court Surface (y = 0.025m -> prevents any Z-fighting)
  const courtTexs: [THREE.CanvasTexture, THREE.CanvasTexture, THREE.CanvasTexture] = [
    courtTex(0),
    courtTex(1),
    courtTex(2),
  ];
  const courtPhong = new THREE.MeshPhongMaterial({
    map: courtTexs[1],
    specular: "#ffffff",
    shininess: 85,
  });
  const courtMesh = new THREE.Mesh(
    quad(V(-5.8, 0.025, 6.8), V(5.8, 0.025, 6.8), V(5.8, 0.025, -6.8), V(-5.8, 0.025, -6.8), 1, 1),
    courtPhong
  );
  courtMesh.castShadow = false;
  courtMesh.receiveShadow = true;
  root.add(courtMesh);

  // Subtle court apron border frame (y = 0.015m)
  b.add(boxGeo(V(-6.15, 0, -7.15), V(6.15, 0.015, 7.15)), steelMat);

  // 3. North & South Basketball Hoops (z = -5.85 and z = +5.85)
  const glassMat = new THREE.MeshPhongMaterial({
    color: "#d8eeff",
    specular: "#ffffff",
    shininess: 110,
    transparent: true,
    opacity: 0.52,
  });
  const hoopFrameMat = new THREE.MeshBasicMaterial({ color: "#ff3355" });
  const rimSrc = kit.hoop ? kit.hoop.clone(true) : undefined;
  if (rimSrc) {
    const detachedBall = rimSrc.getObjectByName("Sphere");
    if (detachedBall?.parent) detachedBall.parent.remove(detachedBall);
  }
  let northRim: THREE.Object3D | null = null;
  const southHoopGroup = new THREE.Group();
  root.add(southHoopGroup);
  for (const side of [-1, 1]) {
    const hoopParent = side === 1 ? southHoopGroup : root;
    const hz = side * 5.95;
    const inward = -side; // north (-1) faces +Z (+1); south (+1) faces -Z (-1)
    // Stanchion base & neck
    b.add(boxGeo(V(-0.45, 0.015, hz + side * 0.45 - 0.35), V(0.45, 0.72, hz + side * 0.45 + 0.35)), cushionMat);
    b.add(boxGeo(V(-0.1, 0.015, hz + side * 0.45 - 0.08), V(0.1, 2.78, hz + side * 0.45 + 0.08)), steelMat);
    b.add(
      boxGeo(
        V(-0.1, 2.68, Math.min(hz, hz + side * 0.45)),
        V(0.1, 2.86, Math.max(hz, hz + side * 0.45))
      ),
      steelMat
    );
    // Backboard glass + red LED perimeter
    const bb = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.08, 0.06), glassMat);
    bb.position.set(0, 2.85, hz);
    hoopParent.add(bb);
    // Hollow shooter's square border on glass backboard
    const sqW = 0.56, sqH = 0.44, sqT = 0.038;
    const sqBars: [number, number, number, number][] = [
      [0, 2.78 + sqH / 2, sqW, sqT],
      [0, 2.78 - sqH / 2, sqW, sqT],
      [-sqW / 2 + sqT / 2, 2.78, sqT, sqH],
      [sqW / 2 - sqT / 2, 2.78, sqT, sqH],
    ];
    for (const [bx, by, bw, bh] of sqBars) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 0.068), hoopFrameMat);
      bar.position.set(bx, by, hz);
      bar.layers.set(NOINK);
      hoopParent.add(bar);
    }
    let rimObj: THREE.Object3D;
    if (rimSrc) {
      const rim = fitGlb(rimSrc, 0.42, true);
      rim.position.set(0, 2.45, hz + inward * 0.28);
      if (side === 1) rim.rotation.y = Math.PI;
      hoopParent.add(rim);
      rimObj = rim;
    } else {
      const rimTorus = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.025, 8, 20), hoopFrameMat);
      rimTorus.rotation.x = Math.PI / 2;
      rimTorus.position.set(0, 2.55, hz + inward * 0.28);
      hoopParent.add(rimTorus);
      rimObj = rimTorus;
    }
    if (side === -1) northRim = rimObj;
  }

  // 4. Full Indoor NBA Arena Enclosure, Multi-Tier Stands, LED Ribbons & InstancedMesh Spectators (Zero Blue Sky!)
  const arenaWallMat = lam("nc_arenaWall", () => ({ color: "#121a30" }));
  const arenaCeilMat = lam("nc_arenaCeil", () => ({ color: "#0c1224" }));
  const tierStepMat = lam("nc_tierStep", () => ({ color: "#23304f" }));
  const aisleMat = lam("nc_aisle", () => ({ color: "#34446b" }));
  const railMat = pbrMetal("nc_rail", { color: "#8ba0c8", metalness: 0.6, roughness: 0.35 });
  const ribbonNorthMat = new THREE.MeshBasicMaterial({ map: ribbonBoardTex(4.5) });
  const ribbonSideMat = new THREE.MeshBasicMaterial({ map: ribbonBoardTex(3.6) });

  // 360° dark indoor arena walls + ceiling enclosure (eliminates any exterior sky/cloud leak in all scenes)
  b.add(boxGeo(V(-22, 0, -21), V(22, 13.5, -20.2)), arenaWallMat);   // North wall
  b.add(boxGeo(V(-22, 0, 20.2), V(22, 13.5, 21)), arenaWallMat);     // South wall
  b.add(boxGeo(V(-22, 0, -21), V(-21.2, 13.5, 21)), arenaWallMat);   // West wall
  b.add(boxGeo(V(21.2, 0, -21), V(22, 13.5, 21)), arenaWallMat);     // East wall
  b.add(boxGeo(V(-22, 12.8, -21), V(22, 13.5, 21)), arenaCeilMat);   // Arena roof ceiling

  // Multi-tier Lower Bowl (5 steps) + Concourse Rail + LED Ribbon + Upper Deck (4 steps) on North, East, West
  const seatPositions: [number, number, number][] = [];
  // North stands (z = -8.4 -> -18.5)
  for (let r = 0; r < 5; r++) {
    const z0 = -8.6 - r * 1.05;
    const yTop = 0.55 + r * 0.62;
    b.add(boxGeo(V(-14.5, 0, z0 - 1.05), V(14.5, yTop, z0)), tierStepMat);
    for (let x = -12.5; x <= 12.5; x += 0.95) {
      if (Math.abs(x) < 0.8 || Math.abs(Math.abs(x) - 6.5) < 0.7) continue; // stair aisles
      seatPositions.push([x, yTop, z0 - 0.52]);
    }
  }
  for (const ax of [0, -6.5, 6.5]) {
    b.add(boxGeo(V(ax - 0.55, 0.05, -13.9), V(ax + 0.55, 3.25, -8.55)), aisleMat);
  }
  // North LED Ribbon Board + safety railing
  b.add(boxGeo(V(-14.6, 3.35, -14.2), V(14.6, 4.15, -13.85)), fasciaMat);
  const northRibbon = new THREE.Mesh(new THREE.PlaneGeometry(28.5, 0.72), ribbonNorthMat);
  northRibbon.position.set(0, 3.75, -13.82);
  northRibbon.layers.set(NOINK);
  root.add(northRibbon);
  b.add(boxGeo(V(-14.6, 4.15, -14.0), V(14.6, 4.24, -13.9)), railMat);
  // North Upper Deck
  for (let r = 0; r < 4; r++) {
    const z0 = -14.2 - r * 1.15;
    const yTop = 4.35 + r * 0.78;
    b.add(boxGeo(V(-15.5, 3.35, z0 - 1.15), V(15.5, yTop, z0)), tierStepMat);
    for (let x = -13.2; x <= 13.2; x += 1.05) {
      if (Math.abs(x) < 0.8 || Math.abs(Math.abs(x) - 6.5) < 0.7) continue;
      seatPositions.push([x, yTop, z0 - 0.58]);
    }
  }

  // East & West multi-tier stands (facing inward toward court & bench!)
  for (const side of [-1, 1]) {
    for (let r = 0; r < 5; r++) {
      const xNear = side * (10.2 + r * 1.05);
      const xFar = side * (11.25 + r * 1.05);
      const yTop = 0.55 + r * 0.62;
      b.add(boxGeo(V(Math.min(xNear, xFar), 0, -11.5), V(Math.max(xNear, xFar), yTop, 11.5)), tierStepMat);
      for (let z = -9.5; z <= 9.5; z += 1.05) {
        if (Math.abs(z) < 0.75 || Math.abs(Math.abs(z) - 5.5) < 0.65) continue;
        seatPositions.push([(xNear + xFar) * 0.5, yTop, z]);
      }
    }
    const rx = side * 15.35;
    b.add(boxGeo(V(rx - 0.18, 3.35, -12.0), V(rx + 0.18, 4.15, 12.0)), fasciaMat);
    const sideRibbon = new THREE.Mesh(new THREE.PlaneGeometry(23.5, 0.72), ribbonSideMat);
    sideRibbon.position.set(rx - side * 0.22, 3.75, 0);
    sideRibbon.rotation.y = side === 1 ? -Math.PI / 2 : Math.PI / 2;
    sideRibbon.layers.set(NOINK);
    root.add(sideRibbon);
    for (let r = 0; r < 4; r++) {
      const xNear = side * (15.5 + r * 1.15);
      const xFar = side * (16.65 + r * 1.15);
      const yTop = 4.35 + r * 0.78;
      b.add(boxGeo(V(Math.min(xNear, xFar), 3.35, -12.5), V(Math.max(xNear, xFar), yTop, 12.5)), tierStepMat);
      for (let z = -10.5; z <= 10.5; z += 1.15) {
        if (Math.abs(z) < 0.75) continue;
        seatPositions.push([(xNear + xFar) * 0.5, yTop, z]);
      }
    }
  }

  // GPU-friendly InstancedMesh spectators (2 draw calls total, desaturated ~25% so hero actors pop!)
  const specCount = seatPositions.length;
  const specBodyGeo = new THREE.BoxGeometry(0.42, 0.48, 0.28);
  const specHeadGeo = new THREE.SphereGeometry(0.16, 8, 6);
  const specBodyMat = new THREE.MeshLambertMaterial({ color: "#ffffff" });
  const specHeadMat = new THREE.MeshLambertMaterial({ color: "#cfd6e6" });
  const specBodies = new THREE.InstancedMesh(specBodyGeo, specBodyMat, specCount);
  const specHeads = new THREE.InstancedMesh(specHeadGeo, specHeadMat, specCount);
  specBodies.castShadow = false; specBodies.receiveShadow = true; specBodies.layers.set(NOINK);
  specHeads.castShadow = false; specHeads.receiveShadow = true; specHeads.layers.set(NOINK);
  const jerseyPalette = [
    new THREE.Color("#5b3b7c"), new THREE.Color("#9e7c36"), new THREE.Color("#2d5a80"),
    new THREE.Color("#2b6e49"), new THREE.Color("#8c3340"), new THREE.Color("#455475"),
    new THREE.Color("#6b5c7a"), new THREE.Color("#3a4866"),
  ];
  const dummy = new THREE.Object3D();
  for (let i = 0; i < specCount; i++) {
    const [sx, sy, sz] = seatPositions[i];
    const jitter = Math.sin(i * 12.9898) * 0.08;
    dummy.position.set(sx + jitter, sy + 0.24, sz);
    dummy.scale.set(1, 0.92 + ((i * 7) % 5) * 0.04, 1);
    dummy.updateMatrix();
    specBodies.setMatrixAt(i, dummy.matrix);
    specBodies.setColorAt(i, jerseyPalette[i % jerseyPalette.length]);
    dummy.position.set(sx + jitter, sy + 0.60, sz);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    specHeads.setMatrixAt(i, dummy.matrix);
  }
  specBodies.instanceMatrix.needsUpdate = true;
  if (specBodies.instanceColor) specBodies.instanceColor.needsUpdate = true;
  specHeads.instanceMatrix.needsUpdate = true;
  root.add(specBodies, specHeads);

  // Overhead steel roof trusses & arena spotlight bars
  const hdrLight = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.9, 1.95, 2.2) });
  for (const rz of [-12, -6.5, 0, 6.5, 12]) {
    b.add(boxGeo(V(-16.5, 9.6, rz - 0.16), V(16.5, 10.0, rz + 0.16)), steelMat);
    b.add(boxGeo(V(-16.5, 10.4, rz - 0.12), V(16.5, 10.65, rz + 0.12)), steelMat);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.18, 0.28), hdrLight);
    bar.position.set(0, 9.48, rz);
    bar.layers.set(NOINK);
    root.add(bar);
  }
  for (const rx of [-11, 0, 11]) {
    b.add(boxGeo(V(rx - 0.16, 9.9, -18), V(rx + 0.16, 10.35, 18)), steelMat);
  }

  // 5. Overhead Jumbotron Scoreboard (with 3D Bezel & HDR LED Trim)
  const boardTexs = {
    nov: scoreboardTex("nov"),
    cup: scoreboardTex("cup"),
    up30: scoreboardTex("up30"),
    vegas: scoreboardTex("vegas"),
  };
  const boardMat = new THREE.MeshBasicMaterial({ map: boardTexs.cup });
  const boardGroup = new THREE.Group();
  const boardHousing = new THREE.Mesh(boxGeo(V(-2.45, 3.65, -7.45), V(2.45, 5.85, -7.12)), fasciaMat);
  const boardCap = new THREE.Mesh(boxGeo(V(-2.55, 5.85, -7.52), V(2.55, 6.02, -7.05)), steelMat);
  const boardStem = new THREE.Mesh(boxGeo(V(-0.18, 5.95, -7.35), V(0.18, 8.25, -7.15)), steelMat);
  const boardFace = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 2.02), boardMat);
  boardFace.position.set(0, 4.75, -7.10);
  boardFace.layers.set(NOINK);
  const boardLed = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.07, 0.08), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.4, 2.0, 2.4) }));
  boardLed.position.set(0, 3.63, -7.08);
  boardLed.layers.set(NOINK);
  boardGroup.add(boardHousing, boardCap, boardStem, boardFace, boardLed);
  root.add(boardGroup);

  // 6. Center-Court Interactive Props: Hero Aluminum $500,000 Cash Briefcase, 3D Trophy Pedestal, Basketballs
  const briefcaseGroup = new THREE.Group();
  briefcaseGroup.position.set(0, 0.025, 0.15);

  const shellTex = briefcaseShellTex();
  const shellMat = new THREE.MeshStandardMaterial({
    map: shellTex,
    emissiveMap: shellTex,
    color: "#ffffff",
    metalness: 0.14,
    roughness: 0.32,
    emissive: "#ffffff",
    emissiveIntensity: 0.62,
  });
  const trimDarkMat = new THREE.MeshStandardMaterial({
    color: "#f5c542",
    metalness: 0.25,
    roughness: 0.28,
    emissive: "#d49a18",
    emissiveIntensity: 0.48,
  });
  const latchGoldMat = new THREE.MeshStandardMaterial({
    color: "#ffe57a",
    metalness: 0.35,
    roughness: 0.20,
    emissive: "#f0b824",
    emissiveIntensity: 0.55,
  });
  const gripDarkMat = new THREE.MeshStandardMaterial({
    color: "#384664",
    metalness: 0.25,
    roughness: 0.45,
    emissive: "#1b2438",
    emissiveIntensity: 0.25,
  });
  const velvetMat = new THREE.MeshLambertMaterial({ color: "#1b2236" });
  const lidTopMat = new THREE.MeshStandardMaterial({
    map: briefcaseLidTex(),
    metalness: 0.22,
    roughness: 0.32,
    emissive: "#364460",
    emissiveIntensity: 0.28,
  });
  const lidInnerMat = new THREE.MeshBasicMaterial({ map: briefcaseInnerLidTex() });
  const bundleTopMat = new THREE.MeshBasicMaterial({ map: cashBundleTopTex() });
  const bundleSideMat = new THREE.MeshBasicMaterial({ map: cashBundleSideTex() });
  const bundleMats = [bundleSideMat, bundleSideMat, bundleTopMat, bundleSideMat, bundleSideMat, bundleSideMat];

  // Lower case hollow-look body (outer shell + aluminum rim + dark velvet bed)
  const bw = 0.76, bh = 0.19, bd = 0.50;
  const caseBase = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), shellMat);
  caseBase.position.y = bh / 2;
  caseBase.castShadow = true;
  caseBase.receiveShadow = true;
  briefcaseGroup.add(caseBase);

  // Extruded aluminum perimeter frame lip on base
  const rimFrame = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.024, 0.032, bd + 0.024), trimDarkMat);
  rimFrame.position.y = bh - 0.012;
  briefcaseGroup.add(rimFrame);

  // Dark velvet recessed cavity floor
  const cavity = new THREE.Mesh(new THREE.BoxGeometry(bw - 0.06, 0.015, bd - 0.06), velvetMat);
  cavity.position.y = bh + 0.002;
  briefcaseGroup.add(cavity);

  // 4 reinforced rubberized bottom corner bumpers
  for (const cx of [-1, 1]) {
    for (const cz of [-1, 1]) {
      const bumper = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.09), trimDarkMat);
      bumper.position.set(cx * (bw / 2 - 0.02), 0.045, cz * (bd / 2 - 0.02));
      briefcaseGroup.add(bumper);
    }
  }

  // Front ergonomic 3D carry handle (2 chrome brackets + U-shaped grip)
  for (const hx of [-0.11, 0.11]) {
    const brk = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.045, 0.045), latchGoldMat);
    brk.position.set(hx, bh * 0.55, bd / 2 + 0.018);
    briefcaseGroup.add(brk);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.026, 0.075), trimDarkMat);
    arm.position.set(hx, bh * 0.55, bd / 2 + 0.055);
    briefcaseGroup.add(arm);
  }
  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.246, 0.034, 0.036), gripDarkMat);
  grip.position.set(0, bh * 0.55, bd / 2 + 0.09);
  briefcaseGroup.add(grip);

  // Dual gold combination latches on front lip + back hinges
  for (const lx of [-0.23, 0.23]) {
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.068, 0.036), latchGoldMat);
    housing.position.set(lx, bh - 0.01, bd / 2 + 0.016);
    briefcaseGroup.add(housing);
    const dial = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.026, 0.042), gripDarkMat);
    dial.position.set(lx, bh - 0.01, bd / 2 + 0.022);
    briefcaseGroup.add(dial);
    const hinge = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.04, 0.03), trimDarkMat);
    hinge.position.set(lx, bh, -bd / 2 - 0.01);
    briefcaseGroup.add(hinge);
  }

  // Individual 3D stacked $100 cash bundles (visible when lid opens so zero clipping when closed!)
  const briefcaseCash = new THREE.Group();
  const bundleGeo = new THREE.BoxGeometry(0.145, 0.052, 0.175);
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 4; col++) {
      const bx = -0.245 + col * 0.164;
      const bz = -0.095 + row * 0.192;
      const tiers = (row + col) % 2 === 0 ? 2 : 1;
      for (let tIdx = 0; tIdx < tiers; tIdx++) {
        const brick = new THREE.Mesh(bundleGeo, bundleMats);
        brick.position.set(bx + (tIdx ? 0.008 : 0), bh + 0.028 + tIdx * 0.052, bz + (tIdx ? -0.006 : 0));
        brick.rotation.y = ((row * 4 + col + tIdx) % 3 - 1) * 0.035;
        brick.layers.set(NOINK);
        briefcaseCash.add(brick);
      }
    }
  }
  // Two crisp fanned top bonus stacks angled slightly for hero richness
  for (const [fx, fz, fyRot] of [[-0.08, 0.02, 0.18], [0.10, -0.02, -0.22]] as [number, number, number][]) {
    const topBrick = new THREE.Mesh(bundleGeo, bundleMats);
    topBrick.position.set(fx, bh + 0.118, fz);
    topBrick.rotation.set(0.06, fyRot, 0.05);
    topBrick.layers.set(NOINK);
    briefcaseCash.add(topBrick);
  }
  briefcaseGroup.add(briefcaseCash);

  // Articulated hinged lid (top brushed "$500,000" plaque + 4 top corner bumpers + quilted inside lid)
  const briefcaseLid = new THREE.Group();
  briefcaseLid.position.set(0, bh, -bd / 2);
  const lidH = 0.075;
  const lidMesh = new THREE.Mesh(new THREE.BoxGeometry(bw, lidH, bd), shellMat);
  lidMesh.position.set(0, lidH / 2, bd / 2);
  lidMesh.castShadow = true;
  briefcaseLid.add(lidMesh);

  const lidTopPlane = new THREE.Mesh(new THREE.PlaneGeometry(bw - 0.03, bd - 0.03), lidTopMat);
  lidTopPlane.rotation.x = -Math.PI / 2;
  lidTopPlane.position.set(0, lidH + 0.002, bd / 2);
  lidTopPlane.layers.set(NOINK);
  briefcaseLid.add(lidTopPlane);

  const lidInnerPlane = new THREE.Mesh(new THREE.PlaneGeometry(bw - 0.06, bd - 0.06), lidInnerMat);
  lidInnerPlane.rotation.x = Math.PI / 2;
  lidInnerPlane.position.set(0, -0.002, bd / 2);
  lidInnerPlane.layers.set(NOINK);
  briefcaseLid.add(lidInnerPlane);

  const lidRim = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.024, 0.026, bd + 0.024), trimDarkMat);
  lidRim.position.set(0, 0.012, bd / 2);
  briefcaseLid.add(lidRim);

  for (const cx of [-1, 1]) {
    for (const cz of [-1, 1]) {
      const bumper = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.065, 0.09), trimDarkMat);
      bumper.position.set(cx * (bw / 2 - 0.02), lidH * 0.55, bd / 2 + cz * (bd / 2 - 0.02));
      briefcaseLid.add(bumper);
    }
  }
  briefcaseGroup.add(briefcaseLid);
  root.add(briefcaseGroup);

  const trophyPedestal = new THREE.Group();
  trophyPedestal.position.set(0, 0.025, -0.95);
  const pedMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.39, 0.62, 20), steelMat);
  pedMesh.position.y = 0.31;
  pedMesh.castShadow = true;
  const pedTopRing = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.04, 20), goldTrimMat);
  pedTopRing.position.y = 0.62;
  const pedBotRing = new THREE.Mesh(new THREE.CylinderGeometry(0.41, 0.41, 0.045, 20), goldTrimMat);
  pedBotRing.position.y = 0.022;
  trophyPedestal.add(pedMesh, pedTopRing, pedBotRing);
  const buildGoldTrophy = (h: number) => {
    if (kit.trophy) {
      const m = fitGlb(kit.trophy, h, false);
      const goldPbr = new THREE.MeshStandardMaterial({
        color: "#ffd046",
        metalness: 0.78,
        roughness: 0.22,
        emissive: "#8c5c00",
        emissiveIntensity: 0.45,
      });
      m.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (mesh.isMesh) {
          mesh.material = goldPbr;
          mesh.castShadow = true;
          mesh.receiveShadow = true;
        }
      });
      return m;
    }
    return makeCupTrophy();
  };
  const cupTrophy = buildGoldTrophy(0.86);
  cupTrophy.position.y = 0.64;
  trophyPedestal.add(cupTrophy);
  root.add(trophyPedestal);

  const mainBall = makeBasketball(0.15);
  mainBall.position.set(-0.6, 0.17, 0.55);
  root.add(mainBall);

  const dunkBall = makeBasketball(0.15);
  dunkBall.position.set(0, 2.55, -5.5);
  root.add(dunkBall);

  // 7. Zone 2: Sideline Bench & Scorer Table (BENCH_ORIGIN = [6.8, 0, -1.2])
  const [BX, , BZ] = BENCH_ORIGIN;
  b.add(boxGeo(V(BX - 1.15, 0.015, BZ - 2.35), V(BX + 1.55, 0.04, BZ + 2.35)), woodMat);
  // Team bench (front edge recessed to BX + 0.18 so sitting actor billboards never clip the seat)
  b.add(boxGeo(V(BX + 0.18, 0.04, BZ - 1.5), V(BX + 0.72, 0.46, BZ + 1.5)), cushionMat);
  b.add(boxGeo(V(BX + 0.68, 0.46, BZ - 1.5), V(BX + 0.80, 0.92, BZ + 1.5)), steelMat);
  // Scorer's table
  b.add(boxGeo(V(BX - 0.85, 0.04, BZ - 2.15), V(BX - 0.25, 0.78, BZ - 0.85)), woodMat);
  const calGroup = new THREE.Group();
  const calMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.95), new THREE.MeshBasicMaterial({ map: calendarTex() }));
  calMesh.position.set(BX + 0.85, 1.88, BZ - 1.35);
  calMesh.rotation.y = -Math.PI / 2;
  calMesh.layers.set(NOINK);
  const calStand = new THREE.Mesh(boxGeo(V(BX + 0.88, 0.04, BZ - 1.9), V(BX + 0.98, 2.42, BZ - 0.8)), darkWoodMat);
  calGroup.add(calMesh, calStand);
  root.add(calGroup);

  if (kit.laptop) {
    const lap = fitGlb(kit.laptop, 0.34, false);
    lap.position.set(BX - 0.55, 0.78, BZ - 1.5);
    lap.rotation.y = -Math.PI * 0.65;
    root.add(lap);
  }
  if (kit.tvCamera) {
    const tvc = fitGlb(kit.tvCamera, 1.55, false);
    tvc.position.set(4.9, 0.025, -4.1);
    tvc.rotation.y = -0.58;
    root.add(tvc);
  }

  // 8. Zone 3: VIP Fan Lounge (LOUNGE_ORIGIN = [-7.8, 0, 2.2]) — 3-tier interior wall + couch + glowing TV
  const [LX, , LZ] = LOUNGE_ORIGIN;
  const loungeFloor = new THREE.Mesh(
    quad(V(LX - 2.4, 0.028, LZ + 2.2), V(LX + 2.4, 0.028, LZ + 2.2), V(LX + 2.4, 0.028, LZ - 2.0), V(LX - 2.4, 0.028, LZ - 2.0), 2, 2),
    carpetMat
  );
  loungeFloor.castShadow = false;
  loungeFloor.receiveShadow = true;
  root.add(loungeFloor);

  // 3-tier interior back wall: wainscoting (0..0.95m) + PBR plaster (0.95..2.85m) + crown molding (2.85..3.05m)
  const wz = LZ - 1.85;
  b.add(boxGeo(V(LX - 2.4, 0.028, wz - 0.16), V(LX + 2.4, 0.95, wz)), darkWoodMat);
  b.add(boxGeo(V(LX - 2.4, 0.95, wz - 0.16), V(LX + 2.4, 2.85, wz)), plasterMat);
  b.add(boxGeo(V(LX - 2.45, 2.85, wz - 0.22), V(LX + 2.45, 3.05, wz + 0.05)), darkWoodMat);

  // Lounge couch
  b.add(boxGeo(V(LX - 1.45, 0.03, LZ - 0.55), V(LX + 1.45, 0.44, LZ + 0.25)), cushionMat);
  b.add(boxGeo(V(LX - 1.45, 0.44, LZ - 0.55), V(LX + 1.45, 0.96, LZ - 0.35)), cushionMat);
  const couchCS = makeContactShadow(3.1, 1.0, 0.38);
  couchCS.position.set(LX, 0.032, LZ - 0.15);
  root.add(couchCS);
  const loungeRug = makeBraidedRug({ radius: 1.55, rings: ["#2b3d64", "#455c8c", "#d6a428", "#202d4c"] });
  loungeRug.position.set(LX, 0.031, LZ + 0.55);
  root.add(loungeRug);
  b.add(boxGeo(V(LX - 0.65, 0.032, LZ + 1.15), V(LX + 0.65, 0.36, LZ + 1.65)), woodMat);
  const tableCS = makeContactShadow(1.45, 0.65, 0.34);
  tableCS.position.set(LX, 0.033, LZ + 1.40);
  root.add(tableCS);
  // Popcorn bucket & 2 soda cups with straws on VIP coffee table
  const popBucket = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.08, 0.20, 12),
    new THREE.MeshLambertMaterial({ map: popcornTex() })
  );
  popBucket.position.set(LX - 0.14, 0.46, LZ + 1.38);
  popBucket.castShadow = true;
  root.add(popBucket);
  const popKernMat = new THREE.MeshLambertMaterial({ color: "#ffe999" });
  for (const [kx, ky, kz] of [[-0.04, 0.11, 0.02], [0.04, 0.12, -0.02], [0, 0.13, 0.03], [-0.02, 0.12, -0.04]] as [number, number, number][]) {
    const kMesh = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), popKernMat);
    kMesh.position.set(LX - 0.14 + kx, 0.46 + ky, LZ + 1.38 + kz);
    root.add(kMesh);
  }
  const cupMat = new THREE.MeshLambertMaterial({ color: "#2563eb" });
  const strawMat = new THREE.MeshBasicMaterial({ color: "#ffffff" });
  for (const cx of [0.16, 0.34]) {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.042, 0.15, 10), cupMat);
    cup.position.set(LX + cx, 0.435, LZ + 1.42);
    cup.castShadow = true;
    const straw = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.09, 6), strawMat);
    straw.position.set(LX + cx, 0.54, LZ + 1.42);
    straw.rotation.z = 0.18;
    root.add(cup, straw);
  }
  // Two framed basketball posters flanking the VIP Lounge plaque
  for (const [idx, px] of [[0, LX - 1.25], [1, LX + 1.25]] as [0 | 1, number][]) {
    b.add(boxGeo(V(px - 0.34, 1.45, wz + 0.01), V(px + 0.34, 2.38, wz + 0.06)), darkWoodMat);
    const pFace = new THREE.Mesh(new THREE.PlaneGeometry(0.60, 0.86), new THREE.MeshBasicMaterial({ map: loungePosterTex(idx) }));
    pFace.position.set(px, 1.915, wz + 0.065);
    pFace.layers.set(NOINK);
    root.add(pFace);
  }

  // Framed VIP Lounge plaque on back wall (TV is on camera side -> lights shine from front onto fans' faces)
  b.add(boxGeo(V(LX - 0.76, 1.56, wz + 0.02), V(LX + 0.76, 2.34, wz + 0.10)), fasciaMat);
  const vipSign = new THREE.Mesh(new THREE.PlaneGeometry(1.40, 0.70), new THREE.MeshBasicMaterial({ map: vipLoungeSignTex() }));
  vipSign.position.set(LX, 1.95, wz + 0.11);
  vipSign.layers.set(NOINK);
  root.add(vipSign);

  const tvGlowLight = new THREE.PointLight("#ff2644", 0, 8.5);
  tvGlowLight.position.set(LX, 1.75, LZ + 2.25);
  root.add(tvGlowLight);

  // 9. Zone 4: Ice-Rink Monopoly Tabletop Diorama (ICE_ORIGIN = [7.4, 0, 4.8])
  const [IX, , IZ] = ICE_ORIGIN;
  b.add(boxGeo(V(IX - 1.95, 0.015, IZ - 1.45), V(IX + 1.95, 0.82, IZ + 1.45)), woodMat);
  const iceCS = makeContactShadow(4.2, 3.2, 0.4);
  iceCS.position.set(IX, 0.02, IZ);
  root.add(iceCS);
  const iceBoardTex = monopolyIceTex();
  const iceBoardMat = new THREE.MeshPhongMaterial({
    map: iceBoardTex,
    emissiveMap: iceBoardTex,
    emissive: new THREE.Color("#7ad0ff"),
    emissiveIntensity: 0.42,
    specular: "#ffffff",
    shininess: 120,
  });
  const iceBoard = new THREE.Mesh(new THREE.BoxGeometry(3.55, 0.05, 2.65), iceBoardMat);
  iceBoard.position.set(IX, 0.845, IZ);
  iceBoard.receiveShadow = true;
  root.add(iceBoard);
  // Low frosted ice-rink dasher rail along back & sides
  const rinkRailMat = lam("nc_rinkRail", () => ({ color: "#dceeff", emissive: "#1a3b5c", emissiveIntensity: 0.25 }));
  b.add(boxGeo(V(IX - 1.85, 0.84, IZ - 1.42), V(IX + 1.85, 1.12, IZ - 1.32)), rinkRailMat);
  b.add(boxGeo(V(IX - 1.85, 0.84, IZ - 1.42), V(IX - 1.75, 1.12, IZ + 1.36)), rinkRailMat);
  b.add(boxGeo(V(IX + 1.75, 0.84, IZ - 1.42), V(IX + 1.85, 1.12, IZ + 1.36)), rinkRailMat);
  // 3D Monopoly green houses & red hotels with pitched roofs (placed clear of center text!)
  const houseGreen = lam("nc_houseGreen", () => ({ color: "#22c55e", emissive: "#0c4a24", emissiveIntensity: 0.25 }));
  const hotelRed = lam("nc_hotelRed", () => ({ color: "#ef4444", emissive: "#5c1010", emissiveIntensity: 0.28 }));
  const makeMonoBuilding = (x: number, z: number, w: number, h: number, d: number, mat: THREE.Material) => {
    b.add(boxGeo(V(x - w / 2, 0.87, z - d / 2), V(x + w / 2, 0.87 + h, z + d / 2)), mat);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.72, h * 0.65, 4), mat);
    roof.position.set(x, 0.87 + h + h * 0.32, z);
    roof.rotation.y = Math.PI / 4;
    roof.castShadow = true;
    root.add(roof);
  };
  for (let i = -2; i <= 2; i++) {
    makeMonoBuilding(IX + i * 0.58, IZ - 1.08, 0.18, 0.14, 0.16, houseGreen);
  }
  makeMonoBuilding(IX - 1.42, IZ + 0.94, 0.26, 0.22, 0.22, hotelRed);
  makeMonoBuilding(IX + 1.42, IZ + 0.94, 0.26, 0.22, 0.22, hotelRed);
  // 3D Rent Cash Stack between the wrestling billionaires and the intern
  for (let sIdx = 0; sIdx < 3; sIdx++) {
    const rentBrick = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.055, 0.22), bundleMats);
    rentBrick.position.set(IX + 0.36 + (sIdx % 2) * 0.02, 0.895 + sIdx * 0.055, IZ + 0.12);
    rentBrick.rotation.y = (sIdx - 1) * 0.18;
    rentBrick.layers.set(NOINK);
    root.add(rentBrick);
  }

  // 10. Zone 5: Las Vegas $500,000 Championship Bonus Stage (VEGAS_ORIGIN = [0, 0, 11.4])
  const [VX, , VZ] = VEGAS_ORIGIN;
  const vCarpetMat = lam("nc_vegasCarpet", () => ({ color: "#8c182a" }));
  const vCarpet = new THREE.Mesh(
    quad(V(VX - 3.6, 0.028, VZ + 2.8), V(VX + 3.6, 0.028, VZ + 2.8), V(VX + 3.6, 0.028, VZ - 2.6), V(VX - 3.6, 0.028, VZ - 2.6), 1, 1),
    vCarpetMat
  );
  vCarpet.castShadow = false;
  vCarpet.receiveShadow = true;
  root.add(vCarpet);
  b.add(boxGeo(V(VX - 2.55, 0.028, VZ - 1.35), V(VX + 2.55, 0.38, VZ + 1.15)), steelMat);
  b.add(boxGeo(V(VX - 2.6, 0.34, VZ - 1.4), V(VX + 2.6, 0.40, VZ + 1.2)), goldTrimMat);
  // Tall Vegas backdrop wall + arch pillars & dedicated Finals header
  b.add(boxGeo(V(VX - 3.6, 0.38, VZ - 1.42), V(VX + 3.6, 5.6, VZ - 1.24)), fasciaMat);
  b.add(boxGeo(V(VX - 1.85, 0.4, VZ - 1.15), V(VX - 1.62, 3.85, VZ - 0.9)), goldTrimMat);
  b.add(boxGeo(V(VX + 1.62, 0.4, VZ - 1.15), V(VX + 1.85, 3.85, VZ - 0.9)), goldTrimMat);
  b.add(boxGeo(V(VX - 1.95, 3.22, VZ - 1.2), V(VX + 1.95, 3.96, VZ - 0.85)), fasciaMat);
  const vegasHeader = new THREE.Mesh(new THREE.PlaneGeometry(2.15, 0.58), new THREE.MeshBasicMaterial({ map: vegasHeaderTex() }));
  vegasHeader.position.set(VX, 3.58, VZ - 0.83);
  vegasHeader.layers.set(NOINK);
  root.add(vegasHeader);
  const vegasLed = new THREE.Mesh(new THREE.BoxGeometry(3.65, 0.08, 0.08), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.85, 0.45) }));
  vegasLed.position.set(VX, 3.20, VZ - 0.82);
  vegasLed.layers.set(NOINK);
  root.add(vegasLed);
  // Warm Vegas marquee bulbs along both gold arch pillars
  const bulbMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.8, 0.6) });
  for (const px of [VX - 1.735, VX + 1.735]) {
    for (let bi = 0; bi < 6; bi++) {
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), bulbMat);
      bulb.position.set(px, 0.85 + bi * 0.42, VZ - 0.88);
      bulb.layers.set(NOINK);
      root.add(bulb);
    }
  }

  // Giant $500,000 Bonus Check raised cleanly above the 3 players so "$500,000" is 100% unobstructed
  const vegasCheck = new THREE.Group();
  vegasCheck.position.set(VX, 2.50, VZ - 0.25);
  const chkFrame = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.98, 0.08), goldTrimMat);
  chkFrame.castShadow = true;
  vegasCheck.add(chkFrame);
  const chkFace = new THREE.Mesh(new THREE.PlaneGeometry(1.84, 0.88), new THREE.MeshBasicMaterial({ map: bonusCheckTex() }));
  chkFace.position.z = 0.045;
  chkFace.layers.set(NOINK);
  vegasCheck.add(chkFace);
  root.add(vegasCheck);

  const vegasCup = buildGoldTrophy(0.88);
  vegasCup.position.set(VX - 1.48, 0.4, VZ + 0.05);
  root.add(vegasCup);

  const vegasLight = new THREE.PointLight("#ffd075", 0, 9.0);
  vegasLight.position.set(VX, 3.2, VZ + 1.2);
  root.add(vegasLight);

  b.build(root, true, true);

  // 11. Atmospheric Dust Motes & Arena Light Shafts
  const dustUpdates: ((t: number) => void)[] = [];
  const dCourt = makeDustMotes({ count: 38, spread: [9, 3.4, 9], color: "#ffdfe4", size: 0.042, seed: 11 });
  dCourt.group.position.set(COURT_ORIGIN[0], 0.2, COURT_ORIGIN[2]);
  root.add(dCourt.group);
  dustUpdates.push(dCourt.update);
  const dVegas = makeDustMotes({ count: 28, spread: [6, 2.8, 5], color: "#ffe7aa", size: 0.045, seed: 22 });
  dVegas.group.position.set(VEGAS_ORIGIN[0], 0.4, VEGAS_ORIGIN[2]);
  root.add(dVegas.group);
  dustUpdates.push(dVegas.update);

  const shaft1 = makeLightShaft({ w: 3.4, h: 7.2, color: "#fff1d0", opacity: 0.065 });
  shaft1.position.set(0, 3.6, 0);
  root.add(shaft1);
  const shaft2 = makeLightShaft({ w: 2.8, h: 5.8, color: "#ffe09a", opacity: 0.075 });
  shaft2.position.set(VX, 3.0, VZ);
  root.add(shaft2);

  // 11b. Las Vegas Championship Golden Confetti (InstancedMesh, 1 draw call, NOINK)
  const confCount = 64;
  const confGeo = new THREE.PlaneGeometry(0.085, 0.045);
  const confMat = new THREE.MeshBasicMaterial({ color: "#ffffff", side: THREE.DoubleSide });
  const confMesh = new THREE.InstancedMesh(confGeo, confMat, confCount);
  confMesh.layers.set(NOINK);
  confMesh.visible = false;
  const confColors = [
    new THREE.Color("#ffd84d"),
    new THREE.Color("#fff3b0"),
    new THREE.Color("#f59e0b"),
    new THREE.Color("#38bdf8"),
    new THREE.Color("#ffffff"),
  ];
  const confSeeds = Array.from({ length: confCount }, (_, i) => ({
    x0: VX + (Math.sin(i * 78.233) * 2.1),
    y0: 0.9 + ((i * 37) % 100) / 100 * 3.1,
    z0: VZ - 0.35 + (Math.cos(i * 45.164) * 1.15),
    speed: 0.45 + ((i * 19) % 10) * 0.06,
    sway: 0.14 + ((i * 13) % 7) * 0.03,
    phase: i * 1.37,
  }));
  for (let i = 0; i < confCount; i++) confMesh.setColorAt(i, confColors[i % confColors.length]);
  if (confMesh.instanceColor) confMesh.instanceColor.needsUpdate = true;
  root.add(confMesh);
  const confDummy = new THREE.Object3D();
  const confettiUpdate = (f: number) => {
    const active = f >= 1640;
    confMesh.visible = active;
    if (!active) return;
    const dt = (f - 1640) / 30;
    for (let i = 0; i < confCount; i++) {
      const s = confSeeds[i];
      const y = 3.95 - ((3.95 - s.y0 + dt * s.speed) % 3.45);
      const x = s.x0 + Math.sin(dt * 2.4 + s.phase) * s.sway;
      const z = s.z0 + Math.cos(dt * 1.9 + s.phase) * 0.08;
      confDummy.position.set(x, y, z);
      confDummy.rotation.set(dt * 3.2 + s.phase, dt * 2.5 + s.phase * 0.7, dt * 1.8);
      confDummy.updateMatrix();
      confMesh.setMatrixAt(i, confDummy.matrix);
    }
    confMesh.instanceMatrix.needsUpdate = true;
  };

  // 12. Crowd Camera Flashes in Bleachers
  const crowdFlashes: THREE.Sprite[] = [];
  const flashMat = new THREE.SpriteMaterial({ color: new THREE.Color(2.5, 2.5, 2.7), transparent: true, opacity: 0, blending: THREE.AdditiveBlending });
  for (let i = 0; i < 8; i++) {
    const sp = new THREE.Sprite(flashMat.clone());
    sp.position.set(-9 + i * 2.5, 2.2 + (i % 3) * 1.1, -10.8 - (i % 2) * 1.4);
    sp.scale.set(0.42, 0.42, 1);
    sp.layers.set(NOINK);
    root.add(sp);
    crowdFlashes.push(sp);
  }

  // 13. Foreground Framing Props (distance-checked > 2.2m from lens)
  const fgProps: { mesh: THREE.Object3D; from: number; to: number }[] = [];
  for (const fp of FOREGROUND) {
    let m: THREE.Object3D;
    if (fp.kind === "cone" && kit.cone) {
      m = fitGlb(kit.cone, 0.55 * fp.scale, false);
    } else if (fp.kind === "plant") {
      const pot = new THREE.Group();
      const pMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.34, 12), woodMat);
      pMesh.position.y = 0.17;
      const leaves = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), houseGreen);
      leaves.position.y = 0.52;
      pot.add(pMesh, leaves);
      m = pot;
    } else {
      const st = new THREE.Group();
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.92 * fp.scale, 12), goldTrimMat);
      post.position.y = 0.46 * fp.scale;
      st.add(post);
      m = st;
    }
    m.position.set(...fp.pos);
    root.add(m);
    fgProps.push({ mesh: m, from: fp.from, to: fp.to });
  }

  return {
    courtMat: standBaseMat,
    courtMats: [standBaseMat],
    courtMesh,
    courtTexs,
    courtPhong,
    boardMat,
    boardGroup,
    boardTexs,
    briefcaseGroup,
    briefcaseLid,
    briefcaseCash,
    trophyPedestal,
    mainBall,
    dunkBall,
    northRim,
    southHoopGroup,
    calGroup,
    tvGlowLight,
    vegasLight,
    vegasCheck,
    crowdFlashes,
    dustUpdates,
    confettiUpdate,
    fgProps,
  };
}
