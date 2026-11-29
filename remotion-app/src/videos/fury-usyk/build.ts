// Static & animated 3D world geometry for "Fury vs. Usyk II":
// 1. Boxing Arena at [0, 0, 0]
// 2. Swimming Pool Zone at POOL_ORIGIN = [40, 0, 0]
// 3. Sealed Room Diorama Zone at DIORAMA_ORIGIN = [80, 0, 0]
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RING_Y, POOL_ORIGIN, DIORAMA_ORIGIN } from "./story";
import {
  ringCanvasTex,
  apronTex,
  arenaFloorTex,
  crowdStandTex,
  scoreboardTex,
  beltTex,
  poolTileTex,
  poolWallTex,
  stopwatchTex,
  woodTableTex,
  workshopWallTex,
  oxygenGaugeTex,
  truckPaintTex,
  tireTreadTex,
  subHullTex,
  hammeredMetalTex,
  smokePuffTex,
  rep,
} from "./paint";
import { twoTone } from "./shade";
import { NOINK } from "./ink";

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

// ---------------- Zone 1: Boxing Arena [0, 0, 0] ----------------

export type ArenaRig = {
  belts: THREE.Group;
  auras: THREE.Mesh[];
};

export function buildArena(root: THREE.Group): ArenaRig {
  const b = new Batch();
  const floorMat = lam("arenaFloor", () => ({
    map: rep(arenaFloorTex(), 14, 14),
  }));
  const apronMat = lam("apron", () => ({ map: apronTex() }));
  const steelMat = twoTone(
    new THREE.MeshPhongMaterial({
      color: "#8a929e",
      specular: "#c8d0dc",
      shininess: 55,
    })
  );
  const redPadMat = lam("redPad", () => ({ color: "#c83232" }));
  const bluePadMat = lam("bluePad", () => ({ color: "#2858b8" }));
  const ropeWhiteMat = lam("ropeWhite", () => ({ color: "#f0ece1" }));
  const ropeRedMat = lam("ropeRed", () => ({ color: "#d63b3b" }));
  const ropeBlueMat = lam("ropeBlue", () => ({ color: "#3264c8" }));
  const trussMat = lam("truss", () => ({ color: "#363d4d" }));
  const standBaseMat = lam("standBase", () => ({ color: "#19202c" }));
  const barrierPadMat = lam("barrierPad", () => ({ color: "#1d2a4a" }));
  const chairMat = lam("ringsideChair", () => ({ color: "#2a3348" }));
  const railMat = lam("standRail", () => ({ color: "#687387" }));
  const ribbonMat = new THREE.MeshBasicMaterial({ color: "#c99632" });
  const lowerCrowdMat = new THREE.MeshBasicMaterial({
    map: rep(crowdStandTex(8, 6), 6, 1),
    side: THREE.DoubleSide,
    color: "#9da8bc",
  });
  const upperCrowdMat = new THREE.MeshBasicMaterial({
    map: rep(crowdStandTex(8, 8), 8, 1),
    side: THREE.DoubleSide,
    color: "#68738a",
  });
  const railBatch = new Batch();

  // Arena floor at y = 0
  const arenaFloor = new THREE.Mesh(
    quad(V(-34, 0, 34), V(34, 0, 34), V(34, 0, -34), V(-34, 0, -34), 1, 1),
    floorMat
  );
  arenaFloor.receiveShadow = true;
  arenaFloor.castShadow = false;
  root.add(arenaFloor);

  // Ring base/apron: top at y = 0.82 (0.02m below canvas mat RING_Y = 0.84)
  b.add(boxGeo(V(-3.06, 0, -3.06), V(3.06, 0.82, 3.06)), apronMat);

  // 6m x 6m canvas mat at y = RING_Y (0.84), castShadow = false to avoid Z-fighting / shadow acne
  const canvasMat = lam("ringCanvas", () => ({ map: ringCanvasTex() }));
  const matMesh = new THREE.Mesh(
    quad(
      V(-3, RING_Y, 3),
      V(3, RING_Y, 3),
      V(3, RING_Y, -3),
      V(-3, RING_Y, -3),
      1,
      1
    ),
    canvasMat
  );
  matMesh.castShadow = false;
  matMesh.receiveShadow = true;
  root.add(matMesh);

  // 4 corner posts & pads at (+-2.95, 0.84..2.24, +-2.95)
  const corners: [number, number, THREE.Material][] = [
    [-2.95, -2.95, redPadMat],
    [-2.95, 2.95, redPadMat],
    [2.95, -2.95, bluePadMat],
    [2.95, 2.95, bluePadMat],
  ];
  for (const [cx, cz, padMat] of corners) {
    const post = new THREE.CylinderGeometry(0.06, 0.06, 1.4, 10);
    b.add(
      post,
      steelMat,
      new THREE.Matrix4().makeTranslation(cx, RING_Y + 0.7, cz)
    );
    const pad = new THREE.CylinderGeometry(0.14, 0.14, 1.15, 12);
    b.add(
      pad,
      padMat,
      new THREE.Matrix4().makeTranslation(cx, RING_Y + 0.65, cz)
    );
  }

  // 4 taut ropes at y = 1.15, 1.45, 1.75, 2.05
  const ropeSpecs: [number, THREE.Material][] = [
    [1.15, ropeBlueMat],
    [1.45, ropeWhiteMat],
    [1.75, ropeWhiteMat],
    [2.05, ropeRedMat],
  ];
  for (const [ry, rMat] of ropeSpecs) {
    for (const s of [-1, 1]) {
      // Along X (z = +-2.95)
      const rx = new THREE.CylinderGeometry(0.024, 0.024, 5.9, 8);
      rx.rotateZ(Math.PI / 2);
      b.add(rx, rMat, new THREE.Matrix4().makeTranslation(0, ry, s * 2.95));
      // Along Z (x = +-2.95)
      const rz = new THREE.CylinderGeometry(0.024, 0.024, 5.9, 8);
      rz.rotateX(Math.PI / 2);
      b.add(rz, rMat, new THREE.Matrix4().makeTranslation(s * 2.95, ry, 0));
    }
  }

  // RoyalRumble-style 2-tier stadium arena bowl (Lower Deck + Concrete Fascia + Upper Deck)
  // Keep +z camera corridor (z > 6.5) clear so S2a (z=11.5) & S9c (z=12.9) are unobstructed
  const addGrandstandSide = (w: number, px: number, pz: number, rotY: number) => {
    const mStand = new THREE.Matrix4().makeTranslation(px, 0, pz).multiply(new THREE.Matrix4().makeRotationY(rotY));

    // Lower crowd slope
    const lowerSlope = new THREE.PlaneGeometry(w, 6.8);
    lowerSlope.rotateX(-0.58);
    lowerSlope.translate(0, 2.3, 0);
    b.add(lowerSlope, lowerCrowdMat, mStand);

    // Concrete fascia divider + illuminated gold ribbon
    const fascia = new THREE.BoxGeometry(w, 0.55, 0.6);
    fascia.translate(0, 4.3, -2.1);
    b.add(fascia, standBaseMat, mStand);

    const fasciaRibbon = new THREE.BoxGeometry(w, 0.14, 0.08);
    fasciaRibbon.translate(0, 4.3, -1.78);
    b.add(fasciaRibbon, ribbonMat, mStand);

    // Upper deck crowd slope
    const upperSlope = new THREE.PlaneGeometry(w, 7.6);
    upperSlope.rotateX(-0.52);
    upperSlope.translate(0, 6.7, -4.6);
    b.add(upperSlope, upperCrowdMat, mStand);
  };

  addGrandstandSide(38, -11.5, -2.5, Math.PI / 2); // Left stands (x = -11.5..-18)
  addGrandstandSide(38, 11.5, -2.5, -Math.PI / 2); // Right stands (x = 11.5..18)
  addGrandstandSide(32, 0, -11.5, 0);              // Back stands behind ring & scoreboard

  // Front ringside barrier wall (d = 6.35) + thin steel safety railings (no shadow casting)
  b.add(boxGeo(V(-6.5, 0, -6.45), V(6.5, 0.92, -6.25)), barrierPadMat);
  b.add(boxGeo(V(-6.45, 0, -6.45), V(-6.25, 0.92, 6.2)), barrierPadMat);
  b.add(boxGeo(V(6.25, 0, -6.45), V(6.45, 0.92, 6.2)), barrierPadMat);

  railBatch.add(boxGeo(V(-18, 1.35, -7.02), V(18, 1.41, -6.96)), railMat);
  railBatch.add(boxGeo(V(-7.02, 1.35, -16), V(-6.96, 1.41, 16)), railMat);
  railBatch.add(boxGeo(V(6.96, 1.35, -16), V(7.02, 1.41, 16)), railMat);
  for (let px = -16; px <= 16; px += 2.0) {
    railBatch.add(boxGeo(V(px - 0.03, 0.65, -7.02), V(px + 0.03, 1.4, -6.96)), railMat);
  }
  for (let pz = -14; pz <= 14; pz += 2.0) {
    railBatch.add(boxGeo(V(-7.02, 0.65, pz - 0.03), V(-6.96, 1.4, pz + 0.03)), railMat);
    railBatch.add(boxGeo(V(6.96, 0.65, pz - 0.03), V(7.02, 1.4, pz + 0.03)), railMat);
  }

  // Ringside VIP folding chairs (back & sides, leaving +z camera lane clear)
  const addChair = (cx: number, cz: number, facingZ: number, facingX: number) => {
    b.add(boxGeo(V(cx - 0.22, 0.42, cz - 0.22), V(cx + 0.22, 0.48, cz + 0.22)), chairMat);
    b.add(boxGeo(V(cx - 0.2, 0, cz - 0.2), V(cx - 0.14, 0.42, cz - 0.14)), trussMat);
    b.add(boxGeo(V(cx + 0.14, 0, cz - 0.2), V(cx + 0.2, 0.42, cz - 0.14)), trussMat);
    b.add(boxGeo(V(cx - 0.2, 0, cz + 0.14), V(cx - 0.14, 0.42, cz + 0.2)), trussMat);
    b.add(boxGeo(V(cx + 0.14, 0, cz + 0.14), V(cx + 0.2, 0.42, cz + 0.2)), trussMat);
    const bx0 = facingX !== 0 ? cx - facingX * 0.22 : cx - 0.22;
    const bx1 = facingX !== 0 ? cx - facingX * 0.16 : cx + 0.22;
    const bz0 = facingZ !== 0 ? cz - facingZ * 0.22 : cz - 0.22;
    const bz1 = facingZ !== 0 ? cz - facingZ * 0.16 : cz + 0.22;
    b.add(boxGeo(V(bx0, 0.48, bz0), V(bx1, 0.92, bz1)), chairMat);
  };
  for (let i = -5; i <= 5; i++) {
    for (const r of [0, 1]) addChair(i * 0.95, -4.55 - r * 0.85, 1, 0);
  }
  for (let i = -4; i <= 4; i++) {
    for (const r of [0, 1]) {
      addChair(-4.55 - r * 0.85, i * 0.95, 0, 1);
      addChair(4.55 + r * 0.85, i * 0.95, 0, -1);
    }
  }

  // Overhead truss & spotlit arena lights (high at y = 9.8..10.4, pillars at +-7.2)
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      b.add(
        boxGeo(V(sx * 7.2 - 0.22, 0, sz * 7.2 - 0.22), V(sx * 7.2 + 0.22, 10.2, sz * 7.2 + 0.22)),
        trussMat
      );
    }
    b.add(boxGeo(V(-7.2, 9.8, sx * 4.5 - 0.18), V(7.2, 10.3, sx * 4.5 + 0.18)), trussMat);
    b.add(boxGeo(V(sx * 4.5 - 0.18, 9.8, -7.2), V(sx * 4.5 + 0.18, 10.3, 7.2)), trussMat);
  }
  b.build(root);
  railBatch.build(root, false, false);

  // Spotlit arena light cans + emissive lenses (NOINK)
  const spotLensMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(2.4, 2.0, 1.3),
  });
  for (const sx of [-3.2, -1.1, 1.1, 3.2]) {
    for (const sz of [-4.5, 4.5]) {
      const can = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.24, 0.38, 10),
        trussMat
      );
      can.position.set(sx, 9.6, sz);
      can.rotation.x = sz > 0 ? -0.35 : 0.35;
      root.add(can);

      const lens = new THREE.Mesh(
        new THREE.CircleGeometry(0.2, 12),
        spotLensMat
      );
      lens.position.set(sx, 9.42, sz + (sz > 0 ? -0.07 : 0.07));
      lens.rotation.x = Math.PI / 2 + (sz > 0 ? -0.35 : 0.35);
      lens.layers.set(NOINK);
      root.add(lens);
    }
  }

  // Unlit scoreboard plate at [0, 6.2, -10]
  const sbBack = new THREE.Mesh(
    new THREE.BoxGeometry(7.2, 3.5, 0.35),
    trussMat
  );
  sbBack.position.set(0, 6.2, -10.2);
  sbBack.castShadow = true;
  root.add(sbBack);

  const sbFace = new THREE.Mesh(
    new THREE.PlaneGeometry(6.9, 3.2),
    new THREE.MeshBasicMaterial({ map: scoreboardTex() })
  );
  sbFace.position.set(0, 6.2, -10.0);
  sbFace.layers.set(NOINK);
  root.add(sbFace);

  // $200M Golden Aura & Championship Belts (visible in Shots 2 and 9)
  const belts = new THREE.Group();
  const auras: THREE.Mesh[] = [];
  const goldMat = twoTone(
    new THREE.MeshPhongMaterial({
      color: "#f2c14e",
      specular: "#fff4b8",
      shininess: 80,
    })
  );
  const beltFaceMat = lam("goldBelt", () => ({ map: beltTex() }));

  for (const sx of [-2.4, 2.4]) {
    const g = new THREE.Group();
    g.position.set(sx, 4.4, -7.2);
    g.rotation.y = sx < 0 ? 0.2 : -0.2;

    // Belt strap & center gold plate
    const strap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.56, 0.56, 0.3, 18, 1, true),
      beltFaceMat
    );
    strap.castShadow = true;
    g.add(strap);

    const plate = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.28, 0.08, 16),
      goldMat
    );
    plate.rotation.x = Math.PI / 2;
    plate.position.set(0, 0, 0.56);
    g.add(plate);

    belts.add(g);
  }
  root.add(belts);

  return { belts, auras };
}

// ---------------- Zone 2: Swimming Pool [40, 0, 0] ----------------

export type PoolRig = {
  waterSurface: THREE.Mesh;
  stopwatchFace: THREE.Mesh;
  stopwatchMats: Record<string, THREE.MeshBasicMaterial>;
};

export function buildPool(root: THREE.Group): PoolRig {
  const [px, py, pz] = POOL_ORIGIN;
  const b = new Batch();
  const tileMat = lam("poolTile", () => ({
    map: rep(poolTileTex(), 4, 2),
  }));
  const wallMat = lam("poolWall", () => ({
    map: rep(poolWallTex(), 4, 2),
  }));
  const deckMat = lam("poolDeck", () => ({ color: "#e6edf5" }));
  const cutEdgeMat = lam("poolCut", () => ({ color: "#19435e" }));

  // Cutaway turquoise 3D pool tank: 8m (x) x 4m (y) x 3m (z)
  // Back wall (z = -1.5, y = 0..4)
  b.add(
    quad(
      V(px - 4, py, pz - 1.5),
      V(px + 4, py, pz - 1.5),
      V(px + 4, py + 4, pz - 1.5),
      V(px - 4, py + 4, pz - 1.5),
      1,
      1
    ),
    wallMat
  );
  // Left wall (x = px - 4) & Right wall (x = px + 4)
  b.add(
    quad(
      V(px - 4, py, pz + 1.5),
      V(px - 4, py, pz - 1.5),
      V(px - 4, py + 4, pz - 1.5),
      V(px - 4, py + 4, pz + 1.5),
      0.5,
      1
    ),
    wallMat
  );
  b.add(
    quad(
      V(px + 4, py, pz - 1.5),
      V(px + 4, py, pz + 1.5),
      V(px + 4, py + 4, pz + 1.5),
      V(px + 4, py + 4, pz - 1.5),
      0.5,
      1
    ),
    wallMat
  );

  // Outer tank shell & cutaway cross-section frame (top at py - 0.02 to avoid coplanar Z-fighting with floor)
  b.add(boxGeo(V(px - 4.3, py - 0.16, pz - 1.75), V(px + 4.3, py - 0.02, pz + 1.55)), cutEdgeMat);
  b.add(boxGeo(V(px - 4.3, py, pz - 1.75), V(px - 4.02, py + 4.05, pz + 1.55)), cutEdgeMat);
  b.add(boxGeo(V(px + 4.02, py, pz - 1.75), V(px + 4.3, py + 4.05, pz + 1.55)), cutEdgeMat);
  b.add(boxGeo(V(px - 4.3, py, pz - 1.75), V(px + 4.3, py + 4.05, pz - 1.52)), cutEdgeMat);
  // Top deck coping rim
  b.add(boxGeo(V(px - 4.5, py + 4.0, pz - 1.9), V(px + 4.5, py + 4.18, pz - 1.45)), deckMat);
  b.add(boxGeo(V(px - 4.5, py + 4.0, pz - 1.45), V(px - 3.95, py + 4.18, pz + 1.55)), deckMat);
  b.add(boxGeo(V(px + 3.95, py + 4.0, pz - 1.45), V(px + 4.5, py + 4.18, pz + 1.55)), deckMat);
  b.build(root);

  // Pool tiled floor at y = py + 0.03 (0.03m above arenaFloor y=0 to guarantee zero coplanar Z-fighting)
  const poolFloor = new THREE.Mesh(new THREE.PlaneGeometry(8, 3), tileMat);
  poolFloor.rotation.x = -Math.PI / 2;
  poolFloor.position.set(px, py + 0.03, pz);
  poolFloor.castShadow = false;
  poolFloor.receiveShadow = false;
  root.add(poolFloor);

  // Translucent water surface at y = 3.2 (single clean quad, frustumCulled=false, no grazing triangle self-overlap)
  const waterSurface = new THREE.Mesh(
    new THREE.PlaneGeometry(7.9, 2.9),
    new THREE.MeshBasicMaterial({
      color: "#4be0ef",
      transparent: true,
      opacity: 0.52,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  waterSurface.rotation.x = -Math.PI / 2;
  waterSurface.position.set(px, 3.2, pz - 0.02);
  waterSurface.renderOrder = 2;
  waterSurface.frustumCulled = false;
  waterSurface.layers.set(NOINK);
  root.add(waterSurface);

  // Translucent cutaway water volume tint (front plane y = 0..3.2 at z = pz + 1.48)
  const waterFront = new THREE.Mesh(
    new THREE.PlaneGeometry(7.96, 3.2),
    new THREE.MeshBasicMaterial({
      color: "#1fb8d4",
      transparent: true,
      opacity: 0.16,
      side: THREE.FrontSide,
      depthWrite: false,
    })
  );
  waterFront.position.set(px, 1.6, pz + 1.48);
  waterFront.renderOrder = 3;
  waterFront.layers.set(NOINK);
  root.add(waterFront);

  // Unlit 3D waterproof stopwatch plate at [px + 1.18, 1.55, pz - 0.4] (04:27 -> 04:30)
  const bezel = new THREE.Mesh(
    new THREE.BoxGeometry(1.16, 0.68, 0.12),
    lam("swBezel", () => ({ color: "#1c2430" }))
  );
  bezel.position.set(px + 1.18, 1.55, pz - 0.46);
  bezel.rotation.y = -0.18;
  bezel.castShadow = true;
  root.add(bezel);

  const stopwatchMats: Record<string, THREE.MeshBasicMaterial> = {
    "04:27": new THREE.MeshBasicMaterial({ map: stopwatchTex("04:27") }),
    "04:28": new THREE.MeshBasicMaterial({ map: stopwatchTex("04:28") }),
    "04:29": new THREE.MeshBasicMaterial({ map: stopwatchTex("04:29") }),
    "04:30": new THREE.MeshBasicMaterial({ map: stopwatchTex("04:30") }),
  };

  const stopwatchFace = new THREE.Mesh(
    new THREE.PlaneGeometry(1.06, 0.56),
    stopwatchMats["04:27"]
  );
  stopwatchFace.position.set(px + 1.18, 1.55, pz - 0.39);
  stopwatchFace.rotation.y = -0.18;
  stopwatchFace.layers.set(NOINK);
  root.add(stopwatchFace);

  return { waterSurface, stopwatchFace, stopwatchMats };
}

// ---------------- Zone 3: Sealed Room Diorama [80, 0, 0] ----------------

export type DioramaRig = {
  truck: THREE.Group;
  smokePuffs: { m: THREE.Mesh; mat: THREE.MeshBasicMaterial; phase: number }[];
  submarine: THREE.Group;
  propeller: THREE.Mesh;
  bubbles: { m: THREE.Mesh; phase: number; bx: number; bz: number }[];
};

export function buildDiorama(root: THREE.Group): DioramaRig {
  const [dx, , dz] = DIORAMA_ORIGIN;
  const b = new Batch();
  const floorMat = lam("dioramaFloor", () => ({ color: "#cfc7ba" }));
  const wallMat = lam("dioramaWall", () => ({ map: rep(workshopWallTex(), 4, 1) }));
  const woodMat = lam("woodTable", () => ({ map: rep(woodTableTex(), 2, 1) }));
  const frameMat = lam("boxFrame", () => ({ color: "#232a36" }));
  const brassMat = new THREE.MeshPhongMaterial({
    color: "#d4a23a",
    specular: "#fff3c4",
    shininess: 80,
  });
  const tireMat = lam("tire", () => ({ map: rep(tireTreadTex(), 3, 1) }));
  const rimMat = new THREE.MeshPhongMaterial({
    color: "#d2dae4",
    specular: "#ffffff",
    shininess: 75,
  });
  const truckRedMat = twoTone(
    new THREE.MeshPhongMaterial({
      map: truckPaintTex(),
      specular: "#ffcfbf",
      shininess: 48,
    })
  );
  const chromeMat = new THREE.MeshPhongMaterial({
    map: hammeredMetalTex(),
    color: "#d4dce6",
    specular: "#ffffff",
    shininess: 90,
  });
  const windowMat = new THREE.MeshPhongMaterial({
    color: "#5ca8e6",
    specular: "#ffffff",
    shininess: 95,
  });
  const subYellowMat = twoTone(
    new THREE.MeshPhongMaterial({
      map: subHullTex(),
      specular: "#fff1a8",
      shininess: 55,
    })
  );
  const subDarkMat = lam("subDark", () => ({ color: "#263345" }));
  const sandMat = lam("tankSand", () => ({ color: "#cbb88c" }));

  // Open-air Wooden tabletop inside the Arena at DIORAMA_ORIGIN [dx, 0, dz] (no closed room wall so ring is visible behind!)
  b.add(boxGeo(V(dx - 3.6, 0.72, dz - 1.9), V(dx + 3.6, 0.8, dz + 1.9)), woodMat);
  b.add(boxGeo(V(dx - 3.66, 0.68, dz - 1.94), V(dx + 3.66, 0.73, dz + 1.94)), frameMat);
  for (const sx of [-3.2, 3.2]) {
    for (const sz of [-1.5, 1.5]) {
      b.add(
        boxGeo(V(dx + sx - 0.14, 0, dz + sz - 0.14), V(dx + sx + 0.14, 0.72, dz + sz + 0.14)),
        woodMat
      );
    }
  }

  // Sealed glass box frame (5m x 2.6m x 2.8m) sitting on tabletop y = 0.8
  const bx0 = dx - 2.5,
    bx1 = dx + 2.5,
    by0 = 0.8,
    by1 = 3.4,
    bz0 = dz - 1.4,
    bz1 = dz + 1.4;
  const st = 0.05;
  for (const x of [bx0, bx1]) {
    for (const z of [bz0, bz1]) {
      b.add(boxGeo(V(x - st, by0, z - st), V(x + st, by1, z + st)), frameMat);
      // Corner brass brackets
      b.add(boxGeo(V(x - 0.07, by0, z - 0.07), V(x + 0.07, by0 + 0.14, z + 0.07)), brassMat);
      b.add(boxGeo(V(x - 0.07, by1 - 0.14, z - 0.07), V(x + 0.07, by1, z + 0.07)), brassMat);
    }
    b.add(boxGeo(V(x - st, by0, bz0), V(x + st, by0 + st, bz1)), frameMat);
    b.add(boxGeo(V(x - st, by1 - st, bz0), V(x + st, by1, bz1)), frameMat);
  }
  for (const z of [bz0, bz1]) {
    b.add(boxGeo(V(bx0, by0, z - st), V(bx1, by0 + st, z + st)), frameMat);
    b.add(boxGeo(V(bx0, by1 - st, z - st), V(bx1, by1, z + st)), frameMat);
  }

  // Center divider inside the ONE sealed glass box (left = dry V8 truck, right = flooded submarine half — no redundant inner tank)
  b.add(boxGeo(V(dx - 0.025, by0, bz0), V(dx + 0.025, by0 + 1.35, bz1)), frameMat);
  b.add(boxGeo(V(dx + 0.03, by0, bz0 + 0.04), V(bx1 - 0.04, by0 + 0.06, bz1 - 0.04)), sandMat);
  b.build(root);

  // Unlit Oxygen/Fuel Gauge Plate mounted above the glass box
  const gaugePlate = new THREE.Mesh(
    new THREE.PlaneGeometry(2.8, 1.4),
    new THREE.MeshBasicMaterial({ map: oxygenGaugeTex() })
  );
  gaugePlate.position.set(dx, 4.25, dz - 1.42);
  gaugePlate.layers.set(NOINK);
  root.add(gaugePlate);

  // Translucent glass panes for sealed glass box (NOINK layer)
  const glassMat = new THREE.MeshBasicMaterial({
    color: "#dff2ff",
    transparent: true,
    opacity: 0.14,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const frontGlass = new THREE.Mesh(new THREE.PlaneGeometry(5.0, 2.6), glassMat);
  frontGlass.position.set(dx, 2.1, bz1);
  frontGlass.layers.set(NOINK);
  const topGlass = new THREE.Mesh(new THREE.PlaneGeometry(5.0, 2.8), glassMat);
  topGlass.rotation.x = Math.PI / 2;
  topGlass.position.set(dx, by1, dz);
  topGlass.layers.set(NOINK);
  root.add(frontGlass, topGlass);

  // Left (dx - 1.3, y = 0.8, dz): Detailed Red Cartoon V8 Monster Truck
  const truck = new THREE.Group();
  truck.position.set(dx - 1.3, 0.8, dz);
  truck.rotation.y = 0.28;

  // 4 oversized treaded tires with lug-nut alloy hubs
  for (const wx of [-0.56, 0.56]) {
    for (const wz of [-0.47, 0.47]) {
      const tire = new THREE.Mesh(
        new THREE.CylinderGeometry(0.29, 0.29, 0.25, 16),
        tireMat
      );
      tire.rotation.x = Math.PI / 2;
      tire.position.set(wx, 0.29, wz);
      tire.castShadow = true;
      truck.add(tire);

      const rim = new THREE.Mesh(
        new THREE.CylinderGeometry(0.15, 0.15, 0.26, 12),
        rimMat
      );
      rim.rotation.x = Math.PI / 2;
      rim.position.set(wx, 0.29, wz);
      truck.add(rim);

      const cap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.06, 0.28, 8),
        brassMat
      );
      cap.rotation.x = Math.PI / 2;
      cap.position.set(wx, 0.29, wz);
      truck.add(cap);
    }
  }

  // Chassis, suspension struts & steel bumpers
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.16, 0.72), frameMat);
  chassis.position.set(0, 0.42, 0);
  chassis.castShadow = true;
  truck.add(chassis);

  for (const bx of [-0.78, 0.78]) {
    const bumper = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 0.96), chromeMat);
    bumper.position.set(bx, 0.48, 0);
    bumper.castShadow = true;
    truck.add(bumper);
  }

  // Textured red monster truck body + cab + fender flares
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.36, 0.92), truckRedMat);
  body.position.set(0, 0.66, 0);
  body.castShadow = true;
  truck.add(body);

  const cab = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.36, 0.84), truckRedMat);
  cab.position.set(-0.08, 0.98, 0);
  cab.castShadow = true;
  truck.add(cab);

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.22, 0.72), windowMat);
  windshield.position.set(-0.06, 0.99, 0);
  truck.add(windshield);

  // Front radiator grille + glowing headlights
  const grille = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.22, 0.52), chromeMat);
  grille.position.set(0.76, 0.65, 0);
  truck.add(grille);

  const headlightMat = new THREE.MeshBasicMaterial({ color: "#ffe799" });
  for (const hz of [-0.34, 0.34]) {
    const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.05, 10), headlightMat);
    hl.rotation.z = Math.PI / 2;
    hl.position.set(0.76, 0.68, hz);
    hl.layers.set(NOINK);
    truck.add(hl);
  }

  // Hammered-metal V8 supercharger blower + intake scoop + 4 side exhaust headers
  const blower = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.22, 0.36), chromeMat);
  blower.position.set(0.46, 0.92, 0);
  blower.castShadow = true;
  truck.add(blower);

  const scoop = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.11, 0.28), truckRedMat);
  scoop.position.set(0.46, 1.07, 0);
  truck.add(scoop);

  for (const ez of [-0.36, 0.36]) {
    const stack = new THREE.Mesh(
      new THREE.CylinderGeometry(0.048, 0.048, 0.72, 10),
      chromeMat
    );
    stack.position.set(-0.52, 1.08, ez);
    stack.castShadow = true;
    truck.add(stack);
  }
  root.add(truck);

  // Animated black smoke puffs sputtering from exhaust (NOINK layer)
  const smokeTex = smokePuffTex();
  const smokePuffs: DioramaRig["smokePuffs"] = [];
  for (let i = 0; i < 6; i++) {
    const mat = new THREE.MeshBasicMaterial({
      map: smokeTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.85,
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 0.45), mat);
    m.layers.set(NOINK);
    smokePuffs.push({ m, mat, phase: i / 6 });
    root.add(m);
  }

  // Right half (dx..dx+2.46, y = 0.8..2.12, dz): Water volume directly inside the right half of the main glass box
  const miniWater = new THREE.Mesh(
    new THREE.BoxGeometry(2.44, 1.24, 2.72),
    new THREE.MeshBasicMaterial({
      color: "#2ac5dc",
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    })
  );
  miniWater.position.set(dx + 1.24, 1.46, dz);
  miniWater.layers.set(NOINK);
  root.add(miniWater);

  const submarine = new THREE.Group();
  submarine.position.set(dx + 1.3, 1.44, dz);
  submarine.rotation.y = -0.22;

  // Riveted yellow steel hull
  const hull = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.25, 0.78, 10, 18),
    subYellowMat
  );
  hull.rotation.z = Math.PI / 2;
  hull.castShadow = true;
  submarine.add(hull);

  // Conning tower, brass hatch rim & periscope
  const tower = new THREE.Mesh(
    new THREE.CylinderGeometry(0.13, 0.15, 0.25, 14),
    subYellowMat
  );
  tower.position.set(0.06, 0.27, 0);
  tower.castShadow = true;
  submarine.add(tower);

  const hatchRim = new THREE.Mesh(
    new THREE.CylinderGeometry(0.145, 0.145, 0.04, 14),
    brassMat
  );
  hatchRim.position.set(0.06, 0.39, 0);
  submarine.add(hatchRim);

  const periscope = new THREE.Mesh(
    new THREE.CylinderGeometry(0.024, 0.024, 0.24, 8),
    chromeMat
  );
  periscope.position.set(0.08, 0.48, 0);
  submarine.add(periscope);

  // Brass-framed portholes with glossy cyan glass
  for (const px of [-0.22, 0.04, 0.28]) {
    const brassRing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.095, 0.095, 0.03, 14),
      brassMat
    );
    brassRing.rotation.x = Math.PI / 2;
    brassRing.position.set(px, 0.02, 0.235);
    submarine.add(brassRing);

    const port = new THREE.Mesh(
      new THREE.CylinderGeometry(0.072, 0.072, 0.04, 12),
      windowMat
    );
    port.rotation.x = Math.PI / 2;
    port.position.set(px, 0.02, 0.24);
    submarine.add(port);
  }

  // Diving fins + rear 4-blade brass propeller
  for (const fz of [-0.22, 0.22]) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.03, 0.14), subDarkMat);
    fin.position.set(-0.38, -0.02, fz);
    submarine.add(fin);
  }

  const propeller = new THREE.Mesh(
    new THREE.BoxGeometry(0.04, 0.36, 0.09),
    brassMat
  );
  propeller.position.set(-0.65, 0, 0);
  submarine.add(propeller);

  root.add(submarine);

  // Calm rising mini bubbles in submarine tank (NOINK)
  const bubbles: DioramaRig["bubbles"] = [];
  const bubbleMat = new THREE.MeshBasicMaterial({
    color: "#d8fbff",
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });
  for (let i = 0; i < 6; i++) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), bubbleMat);
    m.layers.set(NOINK);
    bubbles.push({
      m,
      phase: i / 6,
      bx: dx + 0.72 + (i % 3) * 0.12,
      bz: dz - 0.15 + (i % 2) * 0.25,
    });
    root.add(m);
  }

  return { truck, smokePuffs, submarine, propeller, bubbles };
}
