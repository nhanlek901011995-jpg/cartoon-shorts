// Static & reactive 3D world geometry for "MasvidalKneeShort":
//   Zone 1: T-Mobile Arena Octagon [0, 0, 0] (MAT_Y = 0.725)
//   Zone 2: ATT Gym Rehearsal Corner [10.5, 0, -2.5]
//   Zone 3: Slamming-Door Physics Diorama [-10.5, 0, -2.5]
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { MAT_Y, GYM_ORIGIN, DOOR_ORIGIN, clamp01 } from "./story";
import {
  octagonCanvasTex,
  apronBannerTex,
  chainlinkTex,
  jumbotronTex,
  JumbotronMode,
  gymSignTex,
  doorHazardTex,
  crowdTierTex,
  rep,
} from "./paint";
import { twoTone } from "./shade";
import { NOINK } from "./ink";
import { pbrWood, pbrPlaster, pbrConcrete, pbrFabric, pbrMetal } from "../_shared/pbr";
import { makeLightShaft, makeDustMotes, makeContactShadow } from "../_shared/dressing";

export type Kit = Record<string, THREE.Object3D | undefined>;
export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

function fitGlb(src: THREE.Object3D, targetH: number, centerY: boolean): THREE.Group {
  const wrap = new THREE.Group();
  const clone = src.clone(true);
  clone.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
      o.layers.set(0);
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

export type ArenaRig = {
  update: (f: number) => void;
};

export const buildArena = (root: THREE.Group, kit: Kit): ArenaRig => {
  const statCast = new Batch();
  const statFlat = new Batch();
  const M = new THREE.Matrix4();
  const Q = new THREE.Quaternion();
  const E = new THREE.Euler();
  const S = new THREE.Vector3(1, 1, 1);

  const mkMat = (tx: number, ty: number, tz: number, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => {
    Q.setFromEuler(E.set(rx, ry, rz));
    return M.clone().compose(V(tx, ty, tz), Q, S.set(sx, sy, sz));
  };

  // ---------------- Global Arena Floor (y = 0, zero void) ----------------
  const floorMat = pbrConcrete("arena_concrete", { base: "#323c54", roughness: 0.85 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 60), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.updateMatrix();
  floor.receiveShadow = true;
  floor.castShadow = false;
  floor.matrixAutoUpdate = false;
  root.add(floor);

  // Connecting Red-Carpet Fighter Tunnel (Octagon -> ATT Gym) & Arena Walkway (Octagon -> Physics Diorama)
  const carpetMat = pbrFabric("tunnel_carpet", { color: "#8c1d2e", pattern: "plain", opacity: 1 });
  statFlat.add(new THREE.BoxGeometry(4.4, 0.03, 2.8), carpetMat, mkMat(6.4, 0.015, -1.5));
  const walkMat = pbrWood("walkway_wood", { base: "#5e4636", seam: "#2e2017", planks: 6 });
  statFlat.add(new THREE.BoxGeometry(4.4, 0.03, 2.8), walkMat, mkMat(-6.4, 0.015, -1.5));

  // ---------------- Zone 1: T-Mobile Arena Octagon [0, 0, 0] ----------------
  const apronMat = lam("apron_dark", () => ({ color: "#191f2e" }));
  const apronG = new THREE.CylinderGeometry(4.68, 4.78, 0.70, 8);
  apronG.rotateY(Math.PI / 8);
  statCast.add(apronG, apronMat, mkMat(0, 0.35, 0));

  // Octagon Canvas Mat (y = 0.725, 0.025m above apron top to prevent any Z-fighting)
  const canvasMat = twoTone(
    new THREE.MeshLambertMaterial({ map: octagonCanvasTex() })
  );
  const matG = new THREE.CylinderGeometry(4.52, 4.52, 0.05, 8);
  matG.rotateY(Math.PI / 8);
  statFlat.add(matG, canvasMat, mkMat(0, MAT_Y - 0.025, 0));

  // Unlit Octagon Apron Banners (front & diagonal panels)
  const ufcBannerMat = new THREE.MeshBasicMaterial({ map: apronBannerTex("UFC · LAS VEGAS · JULY 2019", "#dc2626") });
  const arenaBannerMat = new THREE.MeshBasicMaterial({ map: apronBannerTex("T-MOBILE ARENA", "#eab308") });
  for (let i = 0; i < 8; i++) {
    const ang = (i * Math.PI) / 4;
    const bx = Math.sin(ang) * 4.44;
    const bz = Math.cos(ang) * 4.44;
    const banner = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 0.52),
      i % 2 === 0 ? ufcBannerMat : arenaBannerMat
    );
    banner.position.set(bx, 0.36, bz);
    banner.rotation.y = ang;
    banner.layers.set(NOINK);
    root.add(banner);
  }

  // 8 Corner Pads & Perimeter Cage Rails + Selective Chain-Link Fence
  const padRed = lam("pad_red", () => ({ color: "#c82333" }));
  const padBlue = lam("pad_blue", () => ({ color: "#1d56b8" }));
  const padDark = lam("pad_dark", () => ({ color: "#202636" }));
  const metalRail = pbrMetal("cage_rail", { color: "#1c202c", metalness: 0.45, roughness: 0.45 });
  const linkMat = new THREE.MeshBasicMaterial({
    map: rep(chainlinkTex(), 5, 3),
    transparent: true,
    opacity: 0.42,
    alphaTest: 0.15,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const postR = 4.46;
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + Math.PI / 8;
    const px = Math.sin(a) * postR;
    const pz = Math.cos(a) * postR;
    pts.push(V(px, MAT_Y, pz));
    const pMat = i === 1 || i === 2 ? padBlue : i === 5 || i === 6 ? padRed : padDark;
    statCast.add(new THREE.CylinderGeometry(0.11, 0.11, 1.82, 10), pMat, mkMat(px, MAT_Y + 0.91, pz));
  }

  // Perimeter rails & chain-link panels (keep front i=7 open for clean wide views; keep i=0 for Beat 3 cage-mesh MCU)
  for (let i = 0; i < 8; i++) {
    const p0 = pts[i];
    const p1 = pts[(i + 1) % 8];
    const mid = p0.clone().add(p1).multiplyScalar(0.5);
    const len = p0.distanceTo(p1);
    const dir = p1.clone().sub(p0).normalize();
    const ang = Math.atan2(dir.x, dir.z);
    const railQ = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), dir);
    const railMat4 = (yOff: number) => new THREE.Matrix4().compose(V(mid.x, yOff, mid.z), railQ, V(1, 1, 1));

    if (i !== 7) {
      statFlat.add(new THREE.CylinderGeometry(0.045, 0.045, len, 8), metalRail, railMat4(MAT_Y + 0.12));
      statFlat.add(new THREE.CylinderGeometry(0.065, 0.065, len, 8), padDark, railMat4(MAT_Y + 1.80));
      const fence = new THREE.Mesh(new THREE.PlaneGeometry(len - 0.14, 1.62), linkMat);
      fence.position.set(mid.x, MAT_Y + 0.96, mid.z);
      fence.rotation.y = ang + Math.PI / 2;
      fence.castShadow = false;
      fence.receiveShadow = false;
      fence.layers.set(NOINK);
      root.add(fence);
    }
  }

  // Overhead Octagonal Lighting Truss + HDR Spotlights + Light Shafts + Dust Motes
  const trussMat = pbrMetal("truss_steel", { color: "#2b3244", metalness: 0.65, roughness: 0.35 });
  const hdrSpotMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 2.0, 1.6) });
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const rx = Math.sin(a) * 4.2;
    const rz = Math.cos(a) * 4.2;
    statFlat.add(new THREE.BoxGeometry(3.4, 0.24, 0.24), trussMat, mkMat(rx, 5.95, rz, 0, a, 0));
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.20, 10, 8), hdrSpotMat);
    lamp.position.set(rx * 0.92, 5.80, rz * 0.92);
    lamp.layers.set(NOINK);
    root.add(lamp);
  }
  const shaftL = makeLightShaft({ w: 3.8, h: 6.2, color: "#fff2d0", opacity: 0.28 });
  shaftL.position.set(-1.55, 3.6, -1.1);
  shaftL.rotation.z = -0.26;
  root.add(shaftL);
  const shaftR = makeLightShaft({ w: 3.8, h: 6.2, color: "#ffd8b0", opacity: 0.28 });
  shaftR.position.set(1.55, 3.6, -1.1);
  shaftR.rotation.z = 0.26;
  root.add(shaftR);
  const shaftOuterL = makeLightShaft({ w: 3.0, h: 6.0, color: "#7ab8ff", opacity: 0.22 });
  shaftOuterL.position.set(-3.1, 3.5, -1.6);
  shaftOuterL.rotation.z = -0.40;
  root.add(shaftOuterL);
  const shaftOuterR = makeLightShaft({ w: 3.0, h: 6.0, color: "#ff9b70", opacity: 0.22 });
  shaftOuterR.position.set(3.1, 3.5, -1.6);
  shaftOuterR.rotation.z = 0.40;
  root.add(shaftOuterR);

  const dust = makeDustMotes({ count: 140, spread: [10.5, 4.6, 9.0], size: 0.065, opacity: 0.72 });
  dust.group.position.set(0, MAT_Y + 2.2, 0);
  root.add(dust.group);

  // 3D Bezel-Framed Overhead Jumbotron [0, 3.38, -4.35] (clearly legible behind Octagon fighters)
  const jumboGroup = new THREE.Group();
  jumboGroup.position.set(0, 3.38, -4.35);
  const bezel = new THREE.Mesh(new THREE.BoxGeometry(3.65, 1.95, 0.36), trussMat);
  bezel.castShadow = true;
  jumboGroup.add(bezel);
  const ledStrip = new THREE.Mesh(
    new THREE.BoxGeometry(3.72, 2.02, 0.12),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(1.4, 0.35, 0.35) })
  );
  ledStrip.position.z = 0.05;
  ledStrip.layers.set(NOINK);
  jumboGroup.add(ledStrip);

  const jumboMat = new THREE.MeshBasicMaterial({ map: jumbotronTex("hook") });
  const jumboFace = new THREE.Mesh(new THREE.PlaneGeometry(3.38, 1.68), jumboMat);
  jumboFace.position.z = 0.19;
  jumboFace.layers.set(NOINK);
  jumboGroup.add(jumboFace);
  root.add(jumboGroup);

  // 2-Tier Arena Crowd Bowl (backdrop with desaturated crowd texture)
  const crowdMat = new THREE.MeshBasicMaterial({ map: rep(crowdTierTex(), 6, 1) });
  const bowl1 = new THREE.Mesh(new THREE.CylinderGeometry(16, 12.5, 4.2, 24, 1, true, Math.PI * 0.65, Math.PI * 0.7), crowdMat);
  bowl1.material.side = THREE.BackSide;
  bowl1.position.set(0, 2.1, -1.2);
  bowl1.layers.set(NOINK);
  root.add(bowl1);

  const bowl2 = new THREE.Mesh(new THREE.CylinderGeometry(20, 16.5, 4.6, 24, 1, true, Math.PI * 0.60, Math.PI * 0.8), crowdMat);
  bowl2.material.side = THREE.BackSide;
  bowl2.position.set(0, 6.0, -1.2);
  bowl2.layers.set(NOINK);
  root.add(bowl2);

  // Curved HDR Arena LED Ribbons & Vertical Accent Pillars across crowd tiers
  const ledRibbons: [number, number, number, number, number, THREE.Color][] = [
    [12.35, 0.24, 0.25, Math.PI * 0.64, Math.PI * 0.72, new THREE.Color(2.4, 0.35, 0.35)],
    [16.0, 0.28, 4.25, Math.PI * 0.60, Math.PI * 0.80, new THREE.Color(0.35, 1.45, 2.6)],
    [19.6, 0.28, 8.45, Math.PI * 0.58, Math.PI * 0.84, new THREE.Color(2.4, 1.85, 0.45)],
  ];
  for (const [r, h, y, thetaStart, thetaLen, col] of ledRibbons) {
    const ribbon = new THREE.Mesh(
      new THREE.CylinderGeometry(r, r, h, 32, 1, true, thetaStart, thetaLen),
      new THREE.MeshBasicMaterial({ color: col, side: THREE.BackSide })
    );
    ribbon.position.set(0, y, -1.2);
    ribbon.layers.set(NOINK);
    root.add(ribbon);
  }
  const ledRedMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 0.32, 0.32) });
  const ledBlueMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.32, 1.35, 2.5) });
  for (let i = 0; i < 6; i++) {
    const ang = Math.PI * (0.68 + (i / 5) * 0.64);
    const pr = 16.1;
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 7.8, 0.18), i % 2 === 0 ? ledRedMat : ledBlueMat);
    pillar.position.set(Math.sin(ang) * pr, 4.2, Math.cos(ang) * pr - 1.2);
    pillar.rotation.y = ang;
    pillar.layers.set(NOINK);
    root.add(pillar);
  }

  // Reactive Arena Camera Flashes (26 flashes across both crowd tiers)
  const flashes: { m: THREE.Mesh; phase: number; speed: number }[] = [];
  const flashMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.4, 2.6), transparent: true, opacity: 0 });
  for (let i = 0; i < 26; i++) {
    const ang = Math.PI * (0.66 + (i / 25) * 0.68);
    const r = 13.0 + (i % 3) * 2.4;
    const fm = new THREE.Mesh(new THREE.SphereGeometry(0.18, 6, 6), flashMat.clone());
    fm.position.set(Math.sin(ang) * r, 1.8 + (i % 4) * 1.55, Math.cos(ang) * r - 1.2);
    fm.layers.set(NOINK);
    root.add(fm);
    flashes.push({ m: fm, phase: i * 1.13, speed: 0.48 + (i % 5) * 0.16 });
  }

  // ---------------- Zone 2: ATT Gym Rehearsal Corner [10.5, 0, -2.5] ----------------
  const [GX, GY, GZ] = GYM_ORIGIN;
  const gymMat = pbrFabric("gym_mat", { color: "#2d4c7a", pattern: "plain", opacity: 1 });
  statFlat.add(new THREE.BoxGeometry(5.6, 0.04, 4.6), gymMat, mkMat(GX, GY + 0.02, GZ));

  // 3-Tier Gym Back Wall (Wainscoting + PBR Plaster + Crown Molding)
  const wainscotMat = pbrWood("gym_wainscot", { base: "#5e3e28", seam: "#2e1c11", planks: 6 });
  const plasterMat = pbrPlaster("gym_plaster", { base: "#cfd5e2" });
  const crownMat = pbrWood("gym_crown", { base: "#e2e6ef", seam: "#b4bac8", planks: 2 });
  statCast.add(new THREE.BoxGeometry(5.6, 0.95, 0.24), wainscotMat, mkMat(GX, GY + 0.48, GZ - 2.2));
  statCast.add(new THREE.BoxGeometry(5.6, 2.40, 0.20), plasterMat, mkMat(GX, GY + 2.15, GZ - 2.22));
  statCast.add(new THREE.BoxGeometry(5.7, 0.18, 0.28), crownMat, mkMat(GX, GY + 3.40, GZ - 2.18));

  // Unlit ATT Gym Sign with bezel
  const gymSign = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 0.98),
    new THREE.MeshBasicMaterial({ map: gymSignTex() })
  );
  gymSign.position.set(GX, GY + 2.45, GZ - 2.09);
  gymSign.layers.set(NOINK);
  root.add(gymSign);

  // Heavy Bag & Weight Bench grounded with makeContactShadow()
  const bagMat = lam("heavy_bag", () => ({ color: "#b91c1c" }));
  statCast.add(new THREE.CylinderGeometry(0.24, 0.24, 1.35, 12), bagMat, mkMat(GX - 1.9, GY + 1.55, GZ - 1.35));
  statCast.add(new THREE.CylinderGeometry(0.03, 0.03, 1.2, 6), metalRail, mkMat(GX - 1.9, GY + 2.8, GZ - 1.35));
  const bagShadow = makeContactShadow(0.7, 0.7, 0.35);
  bagShadow.position.set(GX - 1.9, GY + 0.055, GZ - 1.35);
  root.add(bagShadow);

  // ATT Gym Overhead Light Shaft + Dust Motes
  const gymShaft = makeLightShaft({ w: 2.8, h: 4.0, color: "#ffecc8", opacity: 0.24 });
  gymShaft.position.set(GX, GY + 2.8, GZ - 0.5);
  gymShaft.rotation.z = -0.15;
  root.add(gymShaft);
  const gymDust = makeDustMotes({ count: 55, spread: [5.0, 3.2, 4.2], size: 0.055, opacity: 0.65 });
  gymDust.group.position.set(GX, GY + 1.8, GZ);
  root.add(gymDust.group);

  // Reactive Grappling Dummy [GX + 0.72, GY + 0.04, GZ]
  const dummyPivot = new THREE.Group();
  dummyPivot.position.set(GX + 0.72, GY + 0.04, GZ);
  const dummyBase = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.24, 12), padDark);
  dummyBase.position.y = 0.12;
  dummyBase.castShadow = true;
  dummyPivot.add(dummyBase);
  const dummyTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.19, 0.95, 12), lam("dummy_skin", () => ({ color: "#c26d4f" })));
  dummyTorso.position.y = 0.75;
  dummyTorso.castShadow = true;
  dummyPivot.add(dummyTorso);
  const dummyHead = new THREE.Mesh(new THREE.SphereGeometry(0.20, 12, 10), lam("dummy_skin", () => ({ color: "#c26d4f" })));
  dummyHead.position.y = 1.38;
  dummyHead.castShadow = true;
  dummyPivot.add(dummyHead);
  // High-contrast Bullseye Target + Short Padded Arms for unmistakable striking dummy silhouette
  const targetOuter = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.18, 0.04, 16),
    lam("dummy_target_red", () => ({ color: "#dc2626" }))
  );
  targetOuter.rotation.x = Math.PI / 2;
  targetOuter.position.set(0, 0.92, 0.21);
  dummyPivot.add(targetOuter);
  const targetInner = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.09, 0.05, 16),
    lam("dummy_target_white", () => ({ color: "#f8fafc" }))
  );
  targetInner.rotation.x = Math.PI / 2;
  targetInner.position.set(0, 0.92, 0.215);
  dummyPivot.add(targetInner);
  for (const sx of [-1, 1]) {
    const padArm = new THREE.Mesh(
      new THREE.CylinderGeometry(0.075, 0.065, 0.42, 8),
      lam("dummy_pad_arm", () => ({ color: "#991b1b" }))
    );
    padArm.position.set(sx * 0.28, 0.95, 0.04);
    padArm.rotation.z = sx * 0.45;
    padArm.castShadow = true;
    dummyPivot.add(padArm);
  }
  root.add(dummyPivot);

  // ---------------- GLB Hero Props (Total ~0.31 MB: tv_camera, laptop, cone) ----------------
  if (kit.tvCamera) {
    for (const [cx, cz, ry] of [
      [-4.85, 2.75, 2.45],
      [4.85, 2.75, -2.45],
    ] as [number, number, number][]) {
      const camProp = fitGlb(kit.tvCamera, 1.65, false);
      camProp.position.set(cx, 0, cz);
      camProp.rotation.y = ry;
      const camCs = makeContactShadow(0.85, 0.85, 0.40);
      camCs.position.set(cx, 0.02, cz);
      root.add(camProp, camCs);
    }
  }
  if (kit.laptop) {
    statCast.add(new THREE.BoxGeometry(0.75, 0.54, 0.55), wainscotMat, mkMat(GX - 1.35, GY + 0.27, GZ - 1.45));
    const tableCs = makeContactShadow(0.95, 0.75, 0.35);
    tableCs.position.set(GX - 1.35, GY + 0.045, GZ - 1.45);
    const lapProp = fitGlb(kit.laptop, 0.34, false);
    lapProp.position.set(GX - 1.35, GY + 0.54, GZ - 1.45);
    lapProp.rotation.y = 0.45;
    root.add(lapProp, tableCs);
  }
  if (kit.cone) {
    for (const [cx, cz] of [
      [GX - 1.55, GZ + 0.55],
      [GX + 1.65, GZ + 0.65],
    ] as [number, number][]) {
      const coneProp = fitGlb(kit.cone, 0.42, false);
      coneProp.position.set(cx, GY + 0.04, cz);
      const coneCs = makeContactShadow(0.45, 0.45, 0.35);
      coneCs.position.set(cx, GY + 0.045, cz);
      root.add(coneProp, coneCs);
    }
  }

  // ---------------- Zone 3: Slamming-Door Physics Diorama [-10.5, 0, -2.5] ----------------
  const [DX, DY, DZ] = DOOR_ORIGIN;
  const stageMat = pbrWood("door_stage", { base: "#9c6b43", seam: "#472c18", planks: 8, nails: true });
  statFlat.add(new THREE.BoxGeometry(5.6, 0.05, 4.6), stageMat, mkMat(DX, DY + 0.025, DZ));

  // Unlit Floor Hazard & Velocity Arrow Plate
  const hazardPlate = new THREE.Mesh(
    new THREE.PlaneGeometry(3.4, 2.2),
    new THREE.MeshBasicMaterial({ map: doorHazardTex() })
  );
  hazardPlate.rotation.x = -Math.PI / 2;
  hazardPlate.position.set(DX, DY + 0.056, DZ + 0.1);
  hazardPlate.layers.set(NOINK);
  root.add(hazardPlate);

  // Doorframe Jambs + Header
  const frameMat = pbrMetal("door_frame", { color: "#1e2433", metalness: 0.4, roughness: 0.5 });
  statCast.add(new THREE.BoxGeometry(0.22, 2.35, 0.28), frameMat, mkMat(DX + 0.65, DY + 1.22, DZ - 0.75));
  statCast.add(new THREE.BoxGeometry(0.22, 2.35, 0.28), frameMat, mkMat(DX + 0.65, DY + 1.22, DZ + 0.75));
  statCast.add(new THREE.BoxGeometry(0.26, 0.22, 1.78), frameMat, mkMat(DX + 0.65, DY + 2.42, DZ));

  // Hinged Reactive Red 3D Door (swings violently shut at f1190..1215)
  const doorPivot = new THREE.Group();
  doorPivot.position.set(DX + 0.65, DY + 0.05, DZ - 0.62);
  const doorSlab = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 2.24, 1.24),
    lam("red_door", () => ({ color: "#dc2626" }))
  );
  doorSlab.position.set(0, 1.12, 0.62);
  doorSlab.castShadow = true;
  doorSlab.receiveShadow = true;
  doorPivot.add(doorSlab);
  const doorHandle = new THREE.Mesh(
    new THREE.SphereGeometry(0.08, 10, 8),
    pbrMetal("door_knob", { color: "#facc15", metalness: 0.85, roughness: 0.25 })
  );
  doorHandle.position.set(-0.09, 1.05, 1.08);
  doorPivot.add(doorHandle);
  root.add(doorPivot);

  statCast.build(root, true, true);
  statFlat.build(root, false, true);

  let curJumboMode: JumbotronMode = "hook";

  const update = (f: number) => {
    // 1. Dynamic Jumbotron Screen Mode
    const nextMode: JumbotronMode =
      f < 185 ? "hook" : f < 918 ? "vegas" : f < 995 ? "timer15" : "record";
    if (nextMode !== curJumboMode) {
      curJumboMode = nextMode;
      jumboMat.map = jumbotronTex(nextMode);
      jumboMat.needsUpdate = true;
    }

    // 2. Reactive Crowd Camera Flashes (active during Hook & KO, subtle ambient pulse throughout)
    const flashBoost = f < 185 || (f >= 821 && f < 1147) ? 1 : 0.30;
    for (const fl of flashes) {
      const pulse = Math.max(0, Math.sin(f * fl.speed + fl.phase) - 0.82) / 0.18;
      (fl.m.material as THREE.MeshBasicMaterial).opacity = pulse * flashBoost;
    }

    // 3. Dust mote drift
    dust.update(f / 30);
    gymDust.update(f / 30);

    // 4. Gym Dummy Recoil on Masvidal's practice knee (f494)
    if (f >= 494 && f < 528) {
      const u = (f - 494) / 34;
      dummyPivot.rotation.z = -Math.sin(u * Math.PI) * 0.58 * Math.exp(-u * 1.8);
    } else {
      dummyPivot.rotation.z = 0;
    }

    // 5. Slamming Door Swing (Zone 3: f1170..1285 — wide open -> slams shut at f1215)
    if (f < 1185) {
      doorPivot.rotation.y = -1.25;
    } else if (f < 1215) {
      const u = clamp01((f - 1185) / 30);
      doorPivot.rotation.y = -1.25 * (1 - u * u);
    } else if (f < 1235) {
      const u = (f - 1215) / 20;
      doorPivot.rotation.y = -0.14 * Math.sin(u * Math.PI) * (1 - u);
    } else {
      doorPivot.rotation.y = 0;
    }
  };

  return { update };
};
