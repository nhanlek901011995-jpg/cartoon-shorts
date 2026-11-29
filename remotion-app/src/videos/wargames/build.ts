// WWE WarGames 3D world builder: dual rings, steel cage + hinged door, entrance ramp,
// holding "shark" cages, LED countdown gate, tiered arena stands, Shot 4 props, and
// offstage 1987 room (CRT TV, 2-ring blueprint tabletop, double-wide Mason jar).
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import {
  RING1_X,
  RING2_X,
  RING_Z,
  RING_SIZE,
  APRON_Y,
  MAT_Y,
  CAGE_W,
  CAGE_D,
  CAGE_TOP,
  TV_X,
  TV_Z,
  BP_X,
  BP_Z,
  JAR_X,
  JAR_Z,
} from "./story";
import {
  matTex,
  apronTex,
  arenaFloorTex,
  woodTableTex,
  thunderdomeTex,
  countdownTex,
  blueprintTex,
  crowdStandTex,
  rep,
} from "./paint";
import { twoTone } from "./shade";
import { NOINK } from "./ink";

export interface ArenaRefs {
  cageDoor: THREE.Group;
  updateCountdown: (text: string) => void;
  tableIntact: THREE.Group;
  tableBroken: THREE.Group;
  chairsGroup: THREE.Group;
  blueprintRing1: THREE.Group;
  blueprintRing2: THREE.Group;
  blueprintCage: THREE.Group;
  jarGroup: THREE.Group;
  crtMat: THREE.MeshBasicMaterial;
  thunderdomeMap: THREE.Texture;
}

// ---------------- material & batch helpers ----------------
const mats = new Map<string, THREE.Material>();

const lam = (key: string, make: () => THREE.MeshLambertMaterialParameters): THREE.MeshLambertMaterial => {
  let m = mats.get(key) as THREE.MeshLambertMaterial | undefined;
  if (!m) {
    m = twoTone(new THREE.MeshLambertMaterial(make()));
    mats.set(key, m);
  }
  return m;
};

const phong = (key: string, make: () => THREE.MeshPhongMaterialParameters): THREE.MeshPhongMaterial => {
  let m = mats.get(key) as THREE.MeshPhongMaterial | undefined;
  if (!m) {
    m = twoTone(new THREE.MeshPhongMaterial(make()));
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

class Batch {
  private groups = new Map<THREE.Material, THREE.BufferGeometry[]>();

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
    const list = this.groups.get(mat);
    if (list) list.push(x);
    else this.groups.set(mat, [x]);
  }

  box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    mat: THREE.Material
  ) {
    const g = new THREE.BoxGeometry(w, h, d);
    this.add(g, mat, new THREE.Matrix4().makeTranslation(x, y, z));
  }

  cyl(
    ax: number,
    ay: number,
    az: number,
    bx: number,
    by: number,
    bz: number,
    r: number,
    mat: THREE.Material,
    segs = 8
  ) {
    const a = new THREE.Vector3(ax, ay, az);
    const b = new THREE.Vector3(bx, by, bz);
    const len = a.distanceTo(b);
    if (len < 1e-4) return;
    const g = new THREE.CylinderGeometry(r, r, len, segs);
    const mid = a.clone().add(b).multiplyScalar(0.5);
    const dir = b.clone().sub(a).normalize();
    const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    this.add(g, mat, new THREE.Matrix4().compose(mid, quat, new THREE.Vector3(1, 1, 1)));
  }

  build(parent: THREE.Object3D, castShadow = true, receiveShadow = true) {
    for (const [mat, list] of this.groups) {
      const merged = mergeGeometries(list, false);
      const mesh = new THREE.Mesh(merged, mat);
      mesh.castShadow = castShadow;
      mesh.receiveShadow = receiveShadow;
      mesh.matrixAutoUpdate = false;
      parent.add(mesh);
    }
    this.groups.clear();
  }
}

// ---------------- shared world builder ----------------
export function buildArenaWorld(root: THREE.Group): ArenaRefs {
  const staticBatch = new Batch();
  const cageBatch = new Batch();

  // Materials
  const floorMat = lam("arenaFloor", () => ({ map: rep(arenaFloorTex(), 14, 14) }));
  const apronMat = lam("ringApron", () => ({ map: apronTex() }));
  const canvasMat = lam("ringCanvas", () => ({ map: matTex() }));
  const steelDark = phong("steelDark", () => ({ color: "#2b303a", specular: "#6e7785", shininess: 35 }));
  const steelBridge = phong("steelBridge", () => ({ color: "#454c59", specular: "#8a94a6", shininess: 42 }));
  const postPadMat = lam("postPad", () => ({ color: "#19233c" }));
  const turnbuckleRed = lam("tbRed", () => ({ color: "#9e1c28" }));
  const ropeRed = lam("ropeRed", () => ({ color: "#b82532" }));
  const ropeWhite = lam("ropeWhite", () => ({ color: "#dcdad4" }));
  const ropeNavy = lam("ropeNavy", () => ({ color: "#1c2d52" }));
  const ropeMats = [ropeNavy, ropeWhite, ropeRed];
  const riserMat = lam("arenaRiser", () => ({ color: "#222630" }));
  const woodMat = lam("woodTable", () => ({ map: woodTableTex() }));
  const woodFloorMat = lam("woodFloor", () => ({ map: rep(woodTableTex(), 4, 4) }));
  const roomWallMat = lam("roomWall", () => ({ color: "#6d482d" }));
  const tvBodyMat = lam("tvBody", () => ({ color: "#2a221d" }));
  const silverMat = phong("silverMetal", () => ({ color: "#b8c0c8", specular: "#ffffff", shininess: 65 }));

  // ---------------- 1. Arena Floor ----------------
  const arenaFloor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), floorMat);
  arenaFloor.rotation.x = -Math.PI / 2;
  arenaFloor.position.set(0, 0, 0);
  arenaFloor.castShadow = false;
  arenaFloor.receiveShadow = true;
  root.add(arenaFloor);

  // ---------------- 2. Dual Rings (Ring 1 & Ring 2) + Bridge Plate ----------------
  const half = RING_SIZE / 2; // 2.2
  const matThick = MAT_Y - APRON_Y; // 0.015

  for (const [ringIdx, rx] of [
    [1, RING1_X],
    [2, RING2_X],
  ] as const) {
    // Apron base (0 -> APRON_Y)
    staticBatch.box(rx, APRON_Y / 2, RING_Z, RING_SIZE, APRON_Y, RING_SIZE, apronMat);

    // Canvas mat (APRON_Y -> MAT_Y) with castShadow = false to avoid shadow acne
    const matMesh = new THREE.Mesh(
      new THREE.BoxGeometry(RING_SIZE - 0.04, matThick, RING_SIZE - 0.04),
      canvasMat
    );
    matMesh.position.set(rx, APRON_Y + matThick / 2, RING_Z);
    matMesh.castShadow = false;
    matMesh.receiveShadow = true;
    root.add(matMesh);

    // 4 Corner Posts & Turnbuckles
    const postOffset = half - 0.04;
    const postTop = MAT_Y + 1.35;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const px = rx + sx * postOffset;
        const pz = RING_Z + sz * postOffset;
        staticBatch.cyl(px, 0, pz, px, postTop, pz, 0.065, postPadMat, 10);
        // Turnbuckle pads on the 3 rope heights
        for (let rIdx = 0; rIdx < 3; rIdx++) {
          const ry = MAT_Y + 0.42 + rIdx * 0.4;
          staticBatch.box(
            px - sx * 0.09,
            ry,
            pz - sz * 0.09,
            0.09,
            0.14,
            0.09,
            rIdx === 1 ? postPadMat : turnbuckleRed
          );
        }
      }
    }

    // 3 Tensioned Ropes per outer side (leave the inner touching gap at x = 0 open!)
    const ropeR = 0.022;
    for (let rIdx = 0; rIdx < 3; rIdx++) {
      const ry = MAT_Y + 0.42 + rIdx * 0.4;
      const rm = ropeMats[rIdx];
      // Front & Back sides (z = +-postOffset)
      staticBatch.cyl(rx - postOffset, ry, RING_Z + postOffset, rx + postOffset, ry, RING_Z + postOffset, ropeR, rm, 8);
      staticBatch.cyl(rx - postOffset, ry, RING_Z - postOffset, rx + postOffset, ry, RING_Z - postOffset, ropeR, rm, 8);
      // Outer side only (Ring 1: left x = rx - postOffset; Ring 2: right x = rx + postOffset)
      const outerX = ringIdx === 1 ? rx - postOffset : rx + postOffset;
      staticBatch.cyl(outerX, ry, RING_Z - postOffset, outerX, ry, RING_Z + postOffset, ropeR, rm, 8);
    }
  }

  // Steel bridge plate spanning the 0.4 m gap between Ring 1 and Ring 2 at x = 0
  staticBatch.box(0, MAT_Y - 0.01, RING_Z, 0.46, 0.02, RING_SIZE - 0.24, steelBridge);

  // ---------------- 3. WarGames Steel Cage ----------------
  const cageHalfW = CAGE_W / 2; // 4.9
  const cageHalfD = CAGE_D / 2; // 2.6
  const cageBot = APRON_Y; // 0.82
  const barR = 0.028;
  const doorX0 = -1.1;
  const doorX1 = 0.1;
  const doorTop = cageBot + 2.18; // 3.0

  // 4 Main Corner Stanchions
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      cageBatch.cyl(sx * cageHalfW, 0, sz * cageHalfD, sx * cageHalfW, CAGE_TOP, sz * cageHalfD, 0.06, steelDark, 10);
    }
  }

  // Horizontal Cage Perimeter Rails
  const horizYs = [cageBot + 0.04, cageBot + 1.15, doorTop, cageBot + 3.45, CAGE_TOP];
  for (const hy of horizYs) {
    // Back wall
    cageBatch.cyl(-cageHalfW, hy, -cageHalfD, cageHalfW, hy, -cageHalfD, barR, steelDark, 6);
    // Left & Right walls
    cageBatch.cyl(-cageHalfW, hy, -cageHalfD, -cageHalfW, hy, cageHalfD, barR, steelDark, 6);
    cageBatch.cyl(cageHalfW, hy, -cageHalfD, cageHalfW, hy, cageHalfD, barR, steelDark, 6);
    // Front wall (split around the doorway for rails below doorTop)
    if (hy < doorTop - 0.02) {
      cageBatch.cyl(-cageHalfW, hy, cageHalfD, doorX0, hy, cageHalfD, barR, steelDark, 6);
      cageBatch.cyl(doorX1, hy, cageHalfD, cageHalfW, hy, cageHalfD, barR, steelDark, 6);
    } else {
      cageBatch.cyl(-cageHalfW, hy, cageHalfD, cageHalfW, hy, cageHalfD, barR, steelDark, 6);
    }
  }

  // Vertical Bars along Back & Front (open spacing ~0.7 m for character visibility)
  const xStep = CAGE_W / 14;
  for (let i = 1; i < 14; i++) {
    const bx = -cageHalfW + i * xStep;
    cageBatch.cyl(bx, cageBot, -cageHalfD, bx, CAGE_TOP, -cageHalfD, barR * 0.8, steelDark, 6);
    // Front wall: leave doorway opening [doorX0, doorX1] x [cageBot, doorTop]
    if (bx > doorX0 + 0.05 && bx < doorX1 - 0.05) {
      cageBatch.cyl(bx, doorTop, cageHalfD, bx, CAGE_TOP, cageHalfD, barR * 0.8, steelDark, 6);
    } else {
      cageBatch.cyl(bx, cageBot, cageHalfD, bx, CAGE_TOP, cageHalfD, barR * 0.8, steelDark, 6);
    }
  }

  // Door frame posts
  cageBatch.cyl(doorX0, cageBot, cageHalfD, doorX0, CAGE_TOP, cageHalfD, 0.042, steelBridge, 8);
  cageBatch.cyl(doorX1, cageBot, cageHalfD, doorX1, CAGE_TOP, cageHalfD, 0.042, steelBridge, 8);

  // Vertical Bars along Left & Right sides
  const zStep = CAGE_D / 8;
  for (let i = 1; i < 8; i++) {
    const bz = -cageHalfD + i * zStep;
    cageBatch.cyl(-cageHalfW, cageBot, bz, -cageHalfW, CAGE_TOP, bz, barR * 0.8, steelDark, 6);
    cageBatch.cyl(cageHalfW, cageBot, bz, cageHalfW, CAGE_TOP, bz, barR * 0.8, steelDark, 6);
  }

  // Arched Dome Truss Ribs Overhead (spanning z = -2.6 -> +2.6)
  const archXPositions = [-cageHalfW, -2.45, 0, 2.45, cageHalfW];
  const archSegs = 8;
  const archRise = 0.65;
  for (const ax of archXPositions) {
    for (let s = 0; s < archSegs; s++) {
      const u0 = s / archSegs;
      const u1 = (s + 1) / archSegs;
      const z0 = -cageHalfD + u0 * CAGE_D;
      const z1 = -cageHalfD + u1 * CAGE_D;
      const y0 = CAGE_TOP + Math.sin(u0 * Math.PI) * archRise;
      const y1 = CAGE_TOP + Math.sin(u1 * Math.PI) * archRise;
      cageBatch.cyl(ax, y0, z0, ax, y1, z1, 0.036, steelDark, 6);
    }
  }
  // Longitudinal overhead purlins
  for (const u of [0.25, 0.5, 0.75]) {
    const pz = -cageHalfD + u * CAGE_D;
    const py = CAGE_TOP + Math.sin(u * Math.PI) * archRise;
    cageBatch.cyl(-cageHalfW, py, pz, cageHalfW, py, pz, 0.026, steelDark, 6);
  }

  cageBatch.build(root, true, true);

  // Hinged Cage Door (pivoted at x = -1.1, y = 0.82, z = 2.6)
  const cageDoor = new THREE.Group();
  cageDoor.position.set(doorX0, cageBot, cageHalfD);
  const doorBatch = new Batch();
  const doorW = doorX1 - doorX0; // 1.2
  const doorH = doorTop - cageBot; // 2.18
  doorBatch.cyl(0, 0, 0, 0, doorH, 0, 0.036, steelBridge, 8);
  doorBatch.cyl(doorW, 0, 0, doorW, doorH, 0, 0.036, steelBridge, 8);
  for (const dy of [0.04, doorH * 0.5, doorH - 0.04]) {
    doorBatch.cyl(0, dy, 0, doorW, dy, 0, 0.028, steelBridge, 6);
  }
  for (const dx of [0.3, 0.6, 0.9]) {
    doorBatch.cyl(dx, 0, 0, dx, doorH, 0, 0.022, steelDark, 6);
  }
  doorBatch.build(cageDoor, true, true);
  root.add(cageDoor);

  // ---------------- 4. Entrance Ramp, 2 Holding "Shark" Cages, & LED Entrance Gate ----------------
  // Entrance Ramp (z = 3.2 -> 15.0, width = 3.2 m) + short threshold step to cage door
  staticBatch.box(0, 0.2, 9.1, 3.2, 0.4, 11.8, riserMat);
  staticBatch.box(0, 0.41, 9.1, 3.0, 0.02, 11.6, steelBridge);
  staticBatch.box(0, 0.4, 2.9, 2.2, 0.8, 0.6, riserMat); // step up to door at z = 2.6

  // 2 Holding "Shark" Cages at x = -2.8 and x = +2.8, z = 7.5
  for (const sx of [-2.8, 2.8]) {
    const sz = 7.5;
    const sw = 1.7;
    const sh = 2.35;
    const sBase = 0.2;
    staticBatch.box(sx, sBase / 2, sz, sw + 0.14, sBase, sw + 0.14, riserMat);
    const hw = sw / 2;
    for (const cx of [-hw, hw]) {
      for (const cz of [-hw, hw]) {
        staticBatch.cyl(sx + cx, sBase, sz + cz, sx + cx, sBase + sh, sz + cz, 0.04, steelBridge, 8);
      }
    }
    for (const hy of [sBase + 0.04, sBase + sh * 0.5, sBase + sh]) {
      staticBatch.cyl(sx - hw, hy, sz - hw, sx + hw, hy, sz - hw, 0.026, steelDark, 6);
      staticBatch.cyl(sx - hw, hy, sz + hw, sx + hw, hy, sz + hw, 0.026, steelDark, 6);
      staticBatch.cyl(sx - hw, hy, sz - hw, sx - hw, hy, sz + hw, 0.026, steelDark, 6);
      staticBatch.cyl(sx + hw, hy, sz - hw, sx + hw, hy, sz + hw, 0.026, steelDark, 6);
    }
    for (const off of [-0.42, 0, 0.42]) {
      staticBatch.cyl(sx + off, sBase, sz + hw, sx + off, sBase + sh, sz + hw, 0.02, steelDark, 6);
      staticBatch.cyl(sx + off, sBase, sz - hw, sx + off, sBase + sh, sz - hw, 0.02, steelDark, 6);
      staticBatch.cyl(sx - hw, sBase, sz + off, sx - hw, sBase + sh, sz + off, 0.02, steelDark, 6);
      staticBatch.cyl(sx + hw, sBase, sz + off, sx + hw, sBase + sh, sz + off, 0.02, steelDark, 6);
    }
  }

  // Entrance Gate at z = 14.5 with unlit LED Countdown Screen at (0, 3.6, 14.0)
  staticBatch.cyl(-2.6, 0, 14.5, -2.6, 5.2, 14.5, 0.16, steelDark, 10);
  staticBatch.cyl(2.6, 0, 14.5, 2.6, 5.2, 14.5, 0.16, steelDark, 10);
  staticBatch.box(0, 5.0, 14.5, 5.8, 0.55, 0.45, steelDark);
  staticBatch.box(0, 3.6, 14.22, 3.5, 1.85, 0.25, steelBridge);

  const ledMat = new THREE.MeshBasicMaterial({ map: countdownTex("00:03") });
  const ledScreen = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.6), ledMat);
  ledScreen.position.set(0, 3.6, 14.08);
  ledScreen.rotation.y = Math.PI; // face -z toward the arena & Shot 3b camera
  root.add(ledScreen);

  let lastCountdown = "00:03";
  const updateCountdown = (text: string) => {
    if (text === lastCountdown) return;
    lastCountdown = text;
    ledMat.map = countdownTex(text);
    ledMat.needsUpdate = true;
  };

  // ---------------- 5. Arena 2-Tier Stadium Bowl (FuryUsykShort-style) ----------------
  const standBaseMat = lam("standBase", () => ({ color: "#19202c" }));
  const ribbonMat = new THREE.MeshBasicMaterial({ color: "#d63848" });
  const lowerCrowdMat = new THREE.MeshBasicMaterial({
    map: rep(crowdStandTex(8, 6), 6, 1),
    side: THREE.DoubleSide,
  });
  const upperCrowdMat = new THREE.MeshBasicMaterial({
    map: rep(crowdStandTex(8, 8), 8, 1),
    side: THREE.DoubleSide,
  });

  const addGrandstandSide = (w: number, px: number, pz: number, rotY: number) => {
    const stand = new THREE.Group();
    stand.position.set(px, 0, pz);
    stand.rotation.y = rotY;

    const lowerSlope = new THREE.Mesh(new THREE.PlaneGeometry(w, 6.8), lowerCrowdMat);
    lowerSlope.rotation.x = -0.58;
    lowerSlope.position.set(0, 2.3, 0);
    stand.add(lowerSlope);

    const fascia = new THREE.Mesh(new THREE.BoxGeometry(w, 0.55, 0.6), standBaseMat);
    fascia.position.set(0, 4.3, -2.1);
    stand.add(fascia);

    const fasciaRibbon = new THREE.Mesh(new THREE.BoxGeometry(w, 0.14, 0.08), ribbonMat);
    fasciaRibbon.position.set(0, 4.3, -1.78);
    stand.add(fasciaRibbon);

    const upperSlope = new THREE.Mesh(new THREE.PlaneGeometry(w, 7.6), upperCrowdMat);
    upperSlope.rotation.x = -0.52;
    upperSlope.position.set(0, 6.7, -4.6);
    stand.add(upperSlope);

    root.add(stand);
  };

  addGrandstandSide(24, -13.5, -4.0, Math.PI / 2); // Left stands (clear z > 8 concourse)
  addGrandstandSide(24, 13.5, -4.0, -Math.PI / 2); // Right stands (clear z > 8 concourse)
  addGrandstandSide(34, 0, -11.5, 0);              // Back stands behind rings

  // ---------------- 6. Shot 4 Props (Intact Table, Broken Table, Folding Chairs) ----------------
  // Intact wooden table at Ring 2
  const tableIntact = new THREE.Group();
  tableIntact.position.set(RING2_X, MAT_Y, 0);
  const tiBatch = new Batch();
  tiBatch.box(0, 0.74, 0, 1.65, 0.06, 0.78, woodMat);
  for (const lx of [-0.72, 0.72]) {
    for (const lz of [-0.3, 0.3]) {
      tiBatch.cyl(lx, 0, lz, lx, 0.72, lz, 0.022, steelBridge, 6);
    }
  }
  tiBatch.build(tableIntact, true, true);
  root.add(tableIntact);

  // Broken wooden table (two snapped halves collapsed in a V)
  const tableBroken = new THREE.Group();
  tableBroken.position.set(RING2_X, MAT_Y, 0);
  tableBroken.visible = false;
  for (const side of [-1, 1]) {
    const halfGrp = new THREE.Group();
    halfGrp.position.set(side * 0.42, 0.18, 0);
    halfGrp.rotation.z = side * 0.42;
    const hb = new Batch();
    hb.box(0, 0, 0, 0.82, 0.06, 0.78, woodMat);
    hb.cyl(side * 0.3, -0.22, -0.28, side * 0.3, 0, -0.28, 0.02, steelBridge, 6);
    hb.cyl(side * 0.3, -0.22, 0.28, side * 0.3, 0, 0.28, 0.02, steelBridge, 6);
    hb.build(halfGrp, true, true);
    tableBroken.add(halfGrp);
  }
  root.add(tableBroken);

  // Folding steel chairs inside the rings
  const chairsGroup = new THREE.Group();
  const chairPositions: [number, number, number][] = [
    [RING1_X - 0.8, 0.9, 0.4],
    [RING1_X + 1.1, -1.1, -0.8],
    [0.15, 1.2, 0.2],
  ];
  const cb = new Batch();
  for (const [cx, cz, yaw] of chairPositions) {
    const cMat = new THREE.Matrix4().makeRotationY(yaw).setPosition(cx, MAT_Y, cz);
    const addChairPart = (px: number, py: number, pz: number, w: number, h: number, d: number, rotX = 0) => {
      const g = new THREE.BoxGeometry(w, h, d);
      const local = new THREE.Matrix4().makeRotationX(rotX).setPosition(px, py, pz);
      cb.add(g, steelBridge, cMat.clone().multiply(local));
    };
    addChairPart(0, 0.44, 0, 0.44, 0.04, 0.42); // seat
    addChairPart(0, 0.68, -0.2, 0.44, 0.46, 0.035, -0.15); // backrest
    addChairPart(-0.19, 0.22, 0.17, 0.03, 0.44, 0.03);
    addChairPart(0.19, 0.22, 0.17, 0.03, 0.44, 0.03);
    addChairPart(-0.19, 0.22, -0.17, 0.03, 0.44, 0.03);
    addChairPart(0.19, 0.22, -0.17, 0.03, 0.44, 0.03);
  }
  cb.build(chairsGroup, true, true);
  root.add(chairsGroup);

  // ---------------- 7. One-Take Concourse Zones (1987 TV/Blueprint on Front-Right, Mason Jar on Front-Left) ----------------
  // Warm wood floor & backdrop wall behind 1987 TV/Blueprint (facing -z toward arena)
  const roomFloor = new THREE.Mesh(new THREE.PlaneGeometry(10, 7), woodFloorMat);
  roomFloor.rotation.x = -Math.PI / 2;
  roomFloor.position.set(10.0, 0.01, 11.5);
  roomFloor.castShadow = false;
  roomFloor.receiveShadow = true;
  root.add(roomFloor);

  staticBatch.box(10.0, 2.2, 14.5, 10, 4.4, 0.25, roomWallMat); // backdrop wall behind TV/Blueprint

  // Retro CRT TV at (TV_X, 0, TV_Z) facing -z
  staticBatch.box(TV_X, 0.65, TV_Z, 1.35, 1.3, 0.85, woodMat);
  staticBatch.box(TV_X, 1.82, TV_Z, 1.25, 1.0, 0.82, tvBodyMat);
  const thunderdomeMap = thunderdomeTex();
  const crtMat = new THREE.MeshBasicMaterial({ map: thunderdomeMap });
  const crtScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.86, 0.66),
    crtMat
  );
  crtScreen.rotation.y = Math.PI;
  crtScreen.position.set(TV_X + 0.1, 1.84, TV_Z - 0.42);
  crtScreen.layers.set(NOINK);
  root.add(crtScreen);

  // Blueprint Tabletop at (BP_X, 0, BP_Z)
  const bpX = BP_X;
  const bpZ = BP_Z;
  const bpTopY = 0.96;
  staticBatch.box(bpX, bpTopY - 0.04, bpZ, 2.8, 0.08, 1.8, woodMat);
  for (const lx of [-1.25, 1.25]) {
    for (const lz of [-0.75, 0.75]) {
      staticBatch.box(bpX + lx, (bpTopY - 0.08) / 2, bpZ + lz, 0.09, bpTopY - 0.08, 0.09, woodMat);
    }
  }
  const bpSheet = new THREE.Mesh(
    new THREE.PlaneGeometry(2.4, 1.5),
    lam("blueprintSheet", () => ({ map: blueprintTex() }))
  );
  bpSheet.rotation.x = -Math.PI / 2;
  bpSheet.position.set(bpX, bpTopY + 0.005, bpZ);
  bpSheet.castShadow = false;
  bpSheet.receiveShadow = true;
  root.add(bpSheet);

  // Miniature sliding 2 rings & dropping cage on the blueprint tabletop
  const makeMiniRing = () => {
    const grp = new THREE.Group();
    const b = new Batch();
    b.box(0, 0.06, 0, 0.66, 0.12, 0.66, apronMat);
    b.box(0, 0.125, 0, 0.62, 0.01, 0.62, canvasMat);
    for (const sx of [-0.31, 0.31]) {
      for (const sz of [-0.31, 0.31]) {
        b.cyl(sx, 0, sz, sx, 0.28, sz, 0.016, postPadMat, 6);
      }
    }
    b.build(grp, true, true);
    return grp;
  };

  const blueprintRing1 = makeMiniRing();
  blueprintRing1.position.set(bpX - 0.55, bpTopY + 0.01, bpZ);
  root.add(blueprintRing1);

  const blueprintRing2 = makeMiniRing();
  blueprintRing2.position.set(bpX + 0.55, bpTopY + 0.01, bpZ);
  root.add(blueprintRing2);

  const blueprintCage = new THREE.Group();
  blueprintCage.position.set(bpX, bpTopY + 0.01, bpZ);
  const bcBatch = new Batch();
  const bcW = 1.44;
  const bcD = 0.78;
  const bcH = 0.64;
  for (const sx of [-bcW / 2, bcW / 2]) {
    for (const sz of [-bcD / 2, bcD / 2]) {
      bcBatch.cyl(sx, 0, sz, sx, bcH, sz, 0.014, steelDark, 6);
    }
  }
  for (const hy of [0.02, bcH * 0.5, bcH]) {
    bcBatch.cyl(-bcW / 2, hy, -bcD / 2, bcW / 2, hy, -bcD / 2, 0.01, steelDark, 6);
    bcBatch.cyl(-bcW / 2, hy, bcD / 2, bcW / 2, hy, bcD / 2, 0.01, steelDark, 6);
    bcBatch.cyl(-bcW / 2, hy, -bcD / 2, -bcW / 2, hy, bcD / 2, 0.01, steelDark, 6);
    bcBatch.cyl(bcW / 2, hy, -bcD / 2, bcW / 2, hy, bcD / 2, 0.01, steelDark, 6);
  }
  bcBatch.build(blueprintCage, true, true);
  root.add(blueprintCage);

  // Mason Jar Table & Double-Wide Transparent Glass Mason Jar at (JAR_X, 0, JAR_Z)
  const jarFloor = new THREE.Mesh(new THREE.PlaneGeometry(7, 6), woodFloorMat);
  jarFloor.rotation.x = -Math.PI / 2;
  jarFloor.position.set(JAR_X, 0.01, JAR_Z);
  jarFloor.castShadow = false;
  jarFloor.receiveShadow = true;
  root.add(jarFloor);
  staticBatch.box(JAR_X, 2.2, JAR_Z + 3.0, 7, 4.4, 0.25, roomWallMat);

  const jarTableX = JAR_X;
  const jarTableZ = JAR_Z;
  const jarTableTop = 1.1;
  staticBatch.box(jarTableX, jarTableTop - 0.05, jarTableZ, 2.6, 0.1, 1.8, woodMat);
  for (const lx of [-1.1, 1.1]) {
    for (const lz of [-0.7, 0.7]) {
      staticBatch.box(jarTableX + lx, (jarTableTop - 0.1) / 2, jarTableZ + lz, 0.1, jarTableTop - 0.1, 0.1, woodMat);
    }
  }

  staticBatch.build(root, true, true);

  const jarGroup = new THREE.Group();
  jarGroup.position.set(jarTableX, jarTableTop, jarTableZ);

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: "#dff4ff",
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
    roughness: 0.08,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });

  // Double-wide Mason jar body + shoulder + neck + glass base
  const jarBody = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.54, 0.92, 28, 1, true), glassMat);
  jarBody.position.y = 0.48;
  jarBody.renderOrder = 2;
  jarGroup.add(jarBody);

  const jarBottom = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.52, 0.04, 28), glassMat);
  jarBottom.position.y = 0.02;
  jarBottom.renderOrder = 2;
  jarGroup.add(jarBottom);

  const jarShoulder = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.54, 0.14, 28, 1, true), glassMat);
  jarShoulder.position.y = 1.01;
  jarShoulder.renderOrder = 2;
  jarGroup.add(jarShoulder);

  // Silver screw lid + rim
  const jarLid = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.11, 28), silverMat);
  jarLid.position.y = 1.12;
  jarLid.castShadow = true;
  jarGroup.add(jarLid);

  const jarRim = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.022, 10, 28), silverMat);
  jarRim.rotation.x = Math.PI / 2;
  jarRim.position.y = 1.07;
  jarGroup.add(jarRim);

  root.add(jarGroup);

  return {
    cageDoor,
    updateCountdown,
    tableIntact,
    tableBroken,
    chairsGroup,
    blueprintRing1,
    blueprintRing2,
    blueprintCage,
    jarGroup,
    crtMat,
    thunderdomeMap,
  };
}
