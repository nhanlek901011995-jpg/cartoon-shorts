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
} from "./paint";
import { twoTone } from "./shade";
import { NOINK } from "./ink";
import { pbrWood, pbrConcrete, pbrMetal, pbrCarpet, pbrPlaster } from "../_shared/pbr";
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
  const ballMat = new THREE.MeshPhongMaterial({ color: "#e85d1a", specular: "#ffbe8f", shininess: 48 });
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
  boardTexs: Record<"nov" | "cup" | "up30" | "vegas", THREE.CanvasTexture>;
  briefcaseGroup: THREE.Group;
  briefcaseLid: THREE.Group;
  trophyPedestal: THREE.Group;
  mainBall: THREE.Group;
  dunkBall: THREE.Group;
  tvMat: THREE.MeshBasicMaterial;
  tvTexs: { dim: THREE.CanvasTexture; bright: THREE.CanvasTexture };
  tvGlowLight: THREE.PointLight;
  vegasLight: THREE.PointLight;
  vegasCheck: THREE.Group;
  crowdFlashes: THREE.Sprite[];
  dustUpdates: ((t: number) => void)[];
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
  for (const side of [-1, 1]) {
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
    root.add(bb);
    const shooterSq = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.44, 0.07), hoopFrameMat);
    shooterSq.position.set(0, 2.78, hz);
    shooterSq.layers.set(NOINK);
    root.add(shooterSq);
    if (rimSrc) {
      const rim = fitGlb(rimSrc, 0.42, true);
      rim.position.set(0, 2.45, hz + inward * 0.28);
      if (side === 1) rim.rotation.y = Math.PI;
      root.add(rim);
    } else {
      const rimTorus = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.025, 8, 20), hoopFrameMat);
      rimTorus.rotation.x = Math.PI / 2;
      rimTorus.position.set(0, 2.55, hz + inward * 0.28);
      root.add(rimTorus);
    }
  }

  // 4. Arena Crowd Bowl (North, West, East stands) + Rafter Lights
  const crowdMat = new THREE.MeshLambertMaterial({ map: crowdBowlTex(), color: "#d4dceb" });
  const bowlNorth = new THREE.Mesh(quad(V(-14, 0.4, -8.5), V(14, 0.4, -8.5), V(14, 6.2, -14.2), V(-14, 6.2, -14.2), 2, 1), crowdMat);
  bowlNorth.castShadow = false;
  bowlNorth.receiveShadow = true;
  root.add(bowlNorth);
  b.add(boxGeo(V(-14.2, 0, -14.8), V(14.2, 0.45, -8.3)), standBaseMat);

  const bowlWest = new THREE.Mesh(quad(V(-9.8, 0.4, 8.5), V(-9.8, 0.4, -8.5), V(-14.8, 5.8, -8.5), V(-14.8, 5.8, 8.5), 2, 1), crowdMat);
  bowlWest.castShadow = false;
  bowlWest.receiveShadow = true;
  root.add(bowlWest);

  const bowlEast = new THREE.Mesh(quad(V(9.8, 0.4, -8.5), V(9.8, 0.4, 8.5), V(14.8, 5.8, 8.5), V(14.8, 5.8, -8.5), 2, 1), crowdMat);
  bowlEast.castShadow = false;
  bowlEast.receiveShadow = true;
  root.add(bowlEast);

  // Rafter light trusses (high y = 8.4m so never obstructs camera)
  const hdrLight = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.85, 1.9, 2.1) });
  for (const rz of [-6.5, 0, 6.5]) {
    b.add(boxGeo(V(-8.5, 8.2, rz - 0.14), V(8.5, 8.5, rz + 0.14)), steelMat);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.16, 0.24), hdrLight);
    bar.position.set(0, 8.1, rz);
    bar.layers.set(NOINK);
    root.add(bar);
  }

  // 5. Overhead Jumbotron Scoreboard (with 3D Bezel & HDR LED Trim)
  const boardTexs = {
    nov: scoreboardTex("nov"),
    cup: scoreboardTex("cup"),
    up30: scoreboardTex("up30"),
    vegas: scoreboardTex("vegas"),
  };
  const boardMat = new THREE.MeshBasicMaterial({ map: boardTexs.cup });
  // Placed cleanly above north hoop at y = 4.6m, z = -7.2m (clearly legible in B2_launch and B5_dunk_pov!)
  b.add(boxGeo(V(-2.45, 3.65, -7.45), V(2.45, 5.85, -7.12)), fasciaMat);
  b.add(boxGeo(V(-2.55, 5.85, -7.52), V(2.55, 6.02, -7.05)), steelMat);
  b.add(boxGeo(V(-0.18, 5.95, -7.35), V(0.18, 8.25, -7.15)), steelMat);
  const boardFace = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 2.02), boardMat);
  boardFace.position.set(0, 4.75, -7.10);
  boardFace.layers.set(NOINK);
  root.add(boardFace);
  const boardLed = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.07, 0.08), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.4, 2.0, 2.4) }));
  boardLed.position.set(0, 3.63, -7.08);
  boardLed.layers.set(NOINK);
  root.add(boardLed);

  // 6. Center-Court Interactive Props: Briefcase ($500K), Golden Trophy Pedestal, Basketballs
  const briefcaseGroup = new THREE.Group();
  briefcaseGroup.position.set(0, 0.025, 0.15);
  const silverCase = new THREE.MeshPhongMaterial({ color: "#cfd8e8", specular: "#ffffff", shininess: 95 });
  const cashGreen = new THREE.MeshBasicMaterial({ color: "#28c96b" });
  const caseBase = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.18, 0.44), silverCase);
  caseBase.position.y = 0.09;
  caseBase.castShadow = true;
  briefcaseGroup.add(caseBase);
  const cashStack = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.08, 0.34), cashGreen);
  cashStack.position.y = 0.17;
  cashStack.layers.set(NOINK);
  briefcaseGroup.add(cashStack);
  const briefcaseLid = new THREE.Group();
  briefcaseLid.position.set(0, 0.18, -0.22);
  const lidMesh = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.06, 0.44), silverCase);
  lidMesh.position.set(0, 0.03, 0.22);
  lidMesh.castShadow = true;
  briefcaseLid.add(lidMesh);
  briefcaseGroup.add(briefcaseLid);
  root.add(briefcaseGroup);

  const trophyPedestal = new THREE.Group();
  trophyPedestal.position.set(0, 0.025, -0.75);
  const pedMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.4, 0.65, 20), steelMat);
  pedMesh.position.y = 0.325;
  pedMesh.castShadow = true;
  trophyPedestal.add(pedMesh);
  const cupTrophy = makeCupTrophy();
  cupTrophy.position.y = 0.65;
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
  // Team bench
  b.add(boxGeo(V(BX + 0.1, 0.04, BZ - 1.5), V(BX + 0.65, 0.46, BZ + 1.5)), cushionMat);
  b.add(boxGeo(V(BX + 0.62, 0.46, BZ - 1.5), V(BX + 0.74, 0.92, BZ + 1.5)), steelMat);
  // Scorer's table
  b.add(boxGeo(V(BX - 0.85, 0.04, BZ - 2.15), V(BX - 0.25, 0.78, BZ - 0.85)), woodMat);
  const calMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.95), new THREE.MeshBasicMaterial({ map: calendarTex() }));
  calMesh.position.set(BX + 0.85, 1.52, BZ - 1.35);
  calMesh.rotation.y = -Math.PI / 2;
  calMesh.layers.set(NOINK);
  root.add(calMesh);
  b.add(boxGeo(V(BX + 0.88, 0.04, BZ - 1.9), V(BX + 0.98, 2.05, BZ - 0.8)), darkWoodMat);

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

  // 3D bezel TV cabinet mounted on back wall / stand facing fans (+Z -> actually placed in front at z = LZ+1.3 facing -Z? Wait: camera is at LZ+2.45 looking at LZ-0.15!
  // So TV stands right on the wall/side at [LX, 1.95, LZ-1.76] glowing toward fans + spilling red light onto their faces!)
  b.add(boxGeo(V(LX - 1.18, 1.28, wz + 0.02), V(LX + 1.18, 2.52, wz + 0.12)), fasciaMat);
  const tvTexs = { dim: tvScreenTex(false), bright: tvScreenTex(true) };
  const tvMat = new THREE.MeshBasicMaterial({ map: tvTexs.bright });
  const tvScreen = new THREE.Mesh(new THREE.PlaneGeometry(2.14, 1.06), tvMat);
  tvScreen.position.set(LX, 1.9, wz + 0.13);
  tvScreen.layers.set(NOINK);
  root.add(tvScreen);

  const tvGlowLight = new THREE.PointLight("#ff2644", 0, 7.5);
  tvGlowLight.position.set(LX, 1.8, LZ + 0.75);
  root.add(tvGlowLight);

  // 9. Zone 4: Ice-Rink Monopoly Tabletop Diorama (ICE_ORIGIN = [7.4, 0, 4.8])
  const [IX, , IZ] = ICE_ORIGIN;
  b.add(boxGeo(V(IX - 1.95, 0.015, IZ - 1.45), V(IX + 1.95, 0.82, IZ + 1.45)), woodMat);
  const iceCS = makeContactShadow(4.2, 3.2, 0.4);
  iceCS.position.set(IX, 0.02, IZ);
  root.add(iceCS);
  const iceBoardMat = new THREE.MeshPhongMaterial({
    map: monopolyIceTex(),
    specular: "#ffffff",
    shininess: 110,
  });
  const iceBoard = new THREE.Mesh(new THREE.BoxGeometry(3.55, 0.05, 2.65), iceBoardMat);
  iceBoard.position.set(IX, 0.845, IZ);
  iceBoard.receiveShadow = true;
  root.add(iceBoard);
  // 3D Monopoly green houses & red hotel props
  const houseGreen = lam("nc_houseGreen", () => ({ color: "#19a95c" }));
  const hotelRed = lam("nc_hotelRed", () => ({ color: "#d92b3a" }));
  for (let i = -2; i <= 2; i++) {
    b.add(boxGeo(V(IX + i * 0.58 - 0.1, 0.87, IZ - 1.12), V(IX + i * 0.58 + 0.1, 1.04, IZ - 0.94)), houseGreen);
  }
  b.add(boxGeo(V(IX - 0.9, 0.87, IZ + 0.88), V(IX - 0.62, 1.12, IZ + 1.12)), hotelRed);
  b.add(boxGeo(V(IX + 0.62, 0.87, IZ + 0.88), V(IX + 0.9, 1.12, IZ + 1.12)), hotelRed);

  // 10. Zone 5: Las Vegas $500,000 Championship Bonus Stage (VEGAS_ORIGIN = [0, 0, 11.4])
  const [VX, , VZ] = VEGAS_ORIGIN;
  const vCarpet = new THREE.Mesh(
    quad(V(VX - 3.6, 0.028, VZ + 2.8), V(VX + 3.6, 0.028, VZ + 2.8), V(VX + 3.6, 0.028, VZ - 2.6), V(VX - 3.6, 0.028, VZ - 2.6), 2, 2),
    redCarpetMat
  );
  vCarpet.castShadow = false;
  vCarpet.receiveShadow = true;
  root.add(vCarpet);
  b.add(boxGeo(V(VX - 2.55, 0.028, VZ - 1.35), V(VX + 2.55, 0.38, VZ + 1.15)), steelMat);
  b.add(boxGeo(V(VX - 2.6, 0.34, VZ - 1.4), V(VX + 2.6, 0.40, VZ + 1.2)), goldTrimMat);
  // Vegas arch pillars & glowing header
  b.add(boxGeo(V(VX - 2.2, 0.4, VZ - 1.15), V(VX - 1.95, 3.05, VZ - 0.9)), goldTrimMat);
  b.add(boxGeo(V(VX + 1.95, 0.4, VZ - 1.15), V(VX + 2.2, 3.05, VZ - 0.9)), goldTrimMat);
  b.add(boxGeo(V(VX - 2.3, 2.85, VZ - 1.2), V(VX + 2.3, 3.25, VZ - 0.85)), fasciaMat);
  const vegasLed = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.14, 0.1), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.85, 0.45) }));
  vegasLed.position.set(VX, 3.05, VZ - 0.82);
  vegasLed.layers.set(NOINK);
  root.add(vegasLed);

  // Giant $500,000 Bonus Check centerpiece
  const vegasCheck = new THREE.Group();
  vegasCheck.position.set(VX, 1.56, VZ - 0.25);
  const chkFrame = new THREE.Mesh(new THREE.BoxGeometry(2.58, 1.32, 0.08), goldTrimMat);
  chkFrame.castShadow = true;
  vegasCheck.add(chkFrame);
  const chkFace = new THREE.Mesh(new THREE.PlaneGeometry(2.46, 1.2), new THREE.MeshBasicMaterial({ map: bonusCheckTex() }));
  chkFace.position.z = 0.045;
  chkFace.layers.set(NOINK);
  vegasCheck.add(chkFace);
  root.add(vegasCheck);

  const vegasCup = makeCupTrophy();
  vegasCup.position.set(VX - 1.55, 0.4, VZ - 0.35);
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
    boardTexs,
    briefcaseGroup,
    briefcaseLid,
    trophyPedestal,
    mainBall,
    dunkBall,
    tvMat,
    tvTexs,
    tvGlowLight,
    vegasLight,
    vegasCheck,
    crowdFlashes,
    dustUpdates,
    fgProps,
  };
}
