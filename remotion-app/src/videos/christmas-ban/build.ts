// 3D geometry helpers, twoTone() materials, and procedural prop builders for "The Christmas Ban".
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { twoTone } from "./shade";
import { NOINK } from "./ink";

export type Kit = Record<string, THREE.Object3D>;
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// ---------------- materials (shared, cached) ----------------
const mats = new Map<string, THREE.Material>();
export const lam = (key: string, make: () => THREE.MeshLambertMaterialParameters) => {
  let m = mats.get(key) as THREE.MeshLambertMaterial | undefined;
  if (!m) {
    m = twoTone(new THREE.MeshLambertMaterial(make()));
    mats.set(key, m);
  }
  return m;
};

export const twoToneMat = (params: THREE.MeshLambertMaterialParameters, liftK = 1) =>
  twoTone(new THREE.MeshLambertMaterial(params), liftK);

export const unlitMat = (map: THREE.Texture, transparent = false) => {
  const m = new THREE.MeshBasicMaterial({ map, transparent, alphaTest: transparent ? 0.4 : 0, color: 0xf4f4f4 });
  m.toneMapped = false;
  return m;
};

// ---------------- geometry pieces ----------------
const f32 = (a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute) => {
  const out = new Float32Array(a.count * a.itemSize);
  for (let i = 0; i < a.count; i++) for (let k = 0; k < a.itemSize; k++) out[i * a.itemSize + k] = a.getComponent(i, k);
  return new THREE.Float32BufferAttribute(out, a.itemSize);
};

export const quad = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3, u1 = 1, v1 = 1, u0 = 0, v0 = 0) => {
  const g = new THREE.BufferGeometry();
  const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(d, a)).normalize();
  g.setAttribute("position", new THREE.Float32BufferAttribute([a, b, c, a, c, d].flatMap((v) => [v.x, v.y, v.z]), 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute([0, 1, 2, 3, 4, 5].flatMap(() => [n.x, n.y, n.z]), 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute([u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1], 2));
  return g;
};

export const tri = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3) => {
  const g = new THREE.BufferGeometry();
  const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a)).normalize();
  g.setAttribute("position", new THREE.Float32BufferAttribute([a, b, c].flatMap((v) => [v.x, v.y, v.z]), 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute([0, 1, 2].flatMap(() => [n.x, n.y, n.z]), 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 1, 0, 0.5, 1], 2));
  return g;
};

export const boxGeo = (min: THREE.Vector3, max: THREE.Vector3, tile = 0, bottom = false) => {
  const [x0, y0, z0] = [min.x, min.y, min.z], [x1, y1, z1] = [max.x, max.y, max.z];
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
    if (src.attributes.normal) x.setAttribute("normal", f32(src.attributes.normal)); else x.computeVertexNormals();
    x.setAttribute("uv", src.attributes.uv ? f32(src.attributes.uv) : new THREE.Float32BufferAttribute(new Float32Array(src.attributes.position.count * 2), 2));
    if (m) x.applyMatrix4(m);
    const l = this.g.get(mat);
    if (l) l.push(x); else this.g.set(mat, [x]);
  }
  build(parent: THREE.Object3D, cast = true) {
    for (const [mat, list] of this.g) {
      const mesh = new THREE.Mesh(mergeGeometries(list, false), mat);
      mesh.castShadow = cast; mesh.receiveShadow = true; mesh.matrixAutoUpdate = false;
      parent.add(mesh);
    }
    this.g.clear();
  }
}

// ---------------- Christmas Ban Procedural 3D Builders ----------------

/** Flat horizontal ground plane (`castShadow = false` to avoid shadow acne). */
export const makeGround = (w: number, d: number, mat: THREE.Material, y = 0, z = 0) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
  m.rotation.x = -Math.PI / 2;
  m.position.set(0, y, z);
  m.castShadow = false;
  m.receiveShadow = true;
  return m;
};

/** Wooden town/street post with an unlit readable sign face (`NOINK` layer on face, `>= 0.025m` offset). */
export const makeSignPost = (
  signTex: THREE.Texture,
  w: number,
  h: number,
  yCenter: number,
  woodMat: THREE.Material,
  ironMat: THREE.Material,
  twoPosts = false,
): THREE.Group => {
  const g = new THREE.Group();
  const postH = yCenter + h * 0.5 + 0.12;
  const xs = twoPosts ? [-w * 0.34, w * 0.34] : [0];
  for (const px of xs) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.11, postH, 0.11), woodMat);
    post.position.set(px, postH * 0.5, -0.06);
    post.castShadow = true; post.receiveShadow = true;
    g.add(post);
  }
  const backing = new THREE.Mesh(new THREE.BoxGeometry(w + 0.1, h + 0.1, 0.06), woodMat);
  backing.position.set(0, yCenter, 0);
  backing.castShadow = true; backing.receiveShadow = true;
  g.add(backing);

  const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), unlitMat(signTex));
  face.name = "signFace";
  face.position.set(0, yCenter, 0.045);
  face.layers.set(NOINK);
  g.add(face);

  for (const bx of [-w * 0.42, w * 0.42]) {
    for (const by of [yCenter - h * 0.4, yCenter + h * 0.4]) {
      const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.03, 6), ironMat);
      bolt.rotation.x = Math.PI / 2;
      bolt.position.set(bx, by, 0.048);
      g.add(bolt);
    }
  }
  return g;
};

/** Gabled colonial or London house with pitched roof, snow cap, and chimney. */
export const makeColonialHouse = (
  w: number,
  h: number,
  d: number,
  wallMat: THREE.Material,
  roofMat: THREE.Material,
  snowMat: THREE.Material,
  chimneyMat: THREE.Material,
): THREE.Group => {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
  body.position.y = h * 0.5;
  body.castShadow = true; body.receiveShadow = true;
  g.add(body);

  const ridgeH = Math.min(2.1, d * 0.42);
  const roofShape = new THREE.Shape();
  roofShape.moveTo(-d * 0.54, 0);
  roofShape.lineTo(d * 0.54, 0);
  roofShape.lineTo(0, ridgeH);
  roofShape.closePath();
  const roofGeo = new THREE.ExtrudeGeometry(roofShape, { depth: w + 0.3, bevelEnabled: false });
  roofGeo.rotateY(Math.PI / 2);
  roofGeo.translate(-(w + 0.3) * 0.5, h, 0);
  const roof = new THREE.Mesh(roofGeo, roofMat);
  roof.castShadow = true; roof.receiveShadow = true;
  g.add(roof);

  const snowCap = new THREE.Mesh(roofGeo.clone(), snowMat);
  snowCap.position.y = 0.06;
  snowCap.scale.set(1.01, 0.92, 0.96);
  g.add(snowCap);

  const chim = new THREE.Mesh(new THREE.BoxGeometry(0.48, 1.35, 0.48), chimneyMat);
  chim.position.set(w * 0.28, h + ridgeH * 0.72, -d * 0.14);
  chim.castShadow = true;
  g.add(chim);
  return g;
};

/** Open or shuttered shopfront with awning, counter, door, and optional holly wreath. */
export const makeShopfront = (
  w: number,
  h: number,
  d: number,
  wallMat: THREE.Material,
  woodMat: THREE.Material,
  roofMat: THREE.Material,
  snowMat: THREE.Material,
  wreathTex?: THREE.Texture,
): THREE.Group => {
  const g = makeColonialHouse(w, h, d, wallMat, roofMat, snowMat, wallMat);
  // Awning over front (+z)
  const awning = new THREE.Mesh(new THREE.BoxGeometry(w * 0.94, 0.08, 0.85), woodMat);
  awning.position.set(0, 2.35, d * 0.5 + 0.36);
  awning.rotation.x = 0.22;
  awning.castShadow = true;
  g.add(awning);
  const awningSnow = new THREE.Mesh(new THREE.BoxGeometry(w * 0.92, 0.05, 0.78), snowMat);
  awningSnow.position.set(0, 2.41, d * 0.5 + 0.35);
  awningSnow.rotation.x = 0.22;
  g.add(awningSnow);

  // Shop counter/ledge
  const counter = new THREE.Mesh(new THREE.BoxGeometry(w * 0.7, 0.85, 0.45), woodMat);
  counter.position.set(0, 0.425, d * 0.5 + 0.22);
  counter.castShadow = true; counter.receiveShadow = true;
  g.add(counter);

  if (wreathTex) {
    const wreath = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.68), unlitMat(wreathTex, true));
    wreath.position.set(0, 2.75, d * 0.5 + 0.04);
    wreath.layers.set(NOINK);
    g.add(wreath);
  }
  return g;
};

/** Wooden magistrate podium with flat bench top & gavel sound block for Boston Square (Shot 7b). */
export const makePodium = (woodMat: THREE.Material, goldMat: THREE.Material): THREE.Group => {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.12, 0.56), woodMat);
  base.position.y = 0.06;
  const col = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.68, 0.44), woodMat);
  col.position.y = 0.46;
  const desk = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.08, 0.48), woodMat);
  desk.position.y = 0.79;
  const trim = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.06, 0.04), goldMat);
  trim.position.set(0, 0.66, 0.23);
  const blockMat = twoToneMat({ color: "#5c3820" });
  const soundBlock = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.15, 0.07, 16), blockMat);
  soundBlock.position.set(0.46, 0.865, 0.02);
  for (const m of [base, col, desk, trim, soundBlock]) { m.castShadow = true; m.receiveShadow = true; g.add(m); }
  return g;
};

/** Sturdy wooden table with 4 legs. */
export const makeTable = (woodMat: THREE.Material, w = 1.2, d = 0.8, h = 0.76): THREE.Group => {
  const g = new THREE.Group();
  const top = new THREE.Mesh(new THREE.BoxGeometry(w, 0.07, d), woodMat);
  top.position.y = h - 0.035;
  top.castShadow = true; top.receiveShadow = true;
  g.add(top);
  for (const lx of [-w * 0.42, w * 0.42]) {
    for (const lz of [-d * 0.4, d * 0.4]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, h - 0.06, 0.08), woodMat);
      leg.position.set(lx, (h - 0.06) * 0.5, lz);
      leg.castShadow = true; leg.receiveShadow = true;
      g.add(leg);
    }
  }
  return g;
};

/** 3D Christmas plum pudding on a pewter platter with custard glaze and holly sprig. */
export const makePlumPudding = (_puddingTex: THREE.Texture, _pewterMat: THREE.Material): THREE.Group => {
  const g = new THREE.Group();
  const plateMat = new THREE.MeshBasicMaterial({ color: "#eef2f6" });
  const platter = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.22, 0.03, 18), plateMat);
  platter.position.y = 0.015;
  platter.layers.set(NOINK);
  g.add(platter);

  const pudMat = new THREE.MeshBasicMaterial({ color: "#6b3b1e" });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.2, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.58), pudMat);
  dome.position.y = 0.03;
  dome.scale.set(1, 0.88, 1);
  dome.layers.set(NOINK);
  g.add(dome);

  const icingMat = new THREE.MeshBasicMaterial({ color: "#faf3e3" });
  const icing = new THREE.Mesh(new THREE.SphereGeometry(0.185, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.38), icingMat);
  icing.position.y = 0.058;
  icing.scale.set(1.02, 0.9, 1.02);
  icing.layers.set(NOINK);
  g.add(icing);

  const leafMat = new THREE.MeshBasicMaterial({ color: "#2e8540" });
  const berryMat = new THREE.MeshBasicMaterial({ color: "#d92626" });
  for (const ang of [-0.6, 0.6]) {
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), leafMat);
    leaf.scale.set(1.6, 0.4, 0.7);
    leaf.position.set(Math.sin(ang) * 0.045, 0.22, Math.cos(ang) * 0.02);
    leaf.rotation.y = ang;
    leaf.layers.set(NOINK);
    g.add(leaf);
  }
  for (const [bx, bz] of [[0, 0], [-0.025, 0.02], [0.025, 0.02]]) {
    const berry = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 6), berryMat);
    berry.position.set(bx, 0.24, bz);
    berry.layers.set(NOINK);
    g.add(berry);
  }
  return g;
};

/** 3D Roast Meat platter on pewter dish for the London kitchen table. */
export const makeRoastMeat = (roastTex: THREE.Texture, pewterMat: THREE.Material): THREE.Group => {
  const g = new THREE.Group();
  const platter = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.24, 0.03, 18), pewterMat);
  platter.position.y = 0.015;
  platter.scale.set(1.2, 1, 0.85);
  platter.castShadow = true; platter.receiveShadow = true;
  g.add(platter);

  const meatMat = twoToneMat({ map: roastTex });
  const joint = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 12), meatMat);
  joint.position.set(0, 0.12, 0);
  joint.scale.set(1.45, 0.85, 0.95);
  joint.castShadow = true; joint.receiveShadow = true;
  g.add(joint);
  return g;
};

/** Open-front 17th-century London Kitchen with glowing brick hearth, wood floor, table, roast meat & removable plum pudding. */
export const makeKitchenSet = (
  brickMat: THREE.Material,
  woodMat: THREE.Material,
  darkWoodMat: THREE.Material,
  pewterMat: THREE.Material,
  roastTex: THREE.Texture,
  puddingTex: THREE.Texture,
): { group: THREE.Group; pudding: THREE.Group } => {
  const g = new THREE.Group();
  // Wood floor (y = 0.04 above cobble)
  g.add(makeGround(3.6, 3.2, darkWoodMat, 0.04, 0));

  // Back & recessed side timber walls (open front +z so soldiers enter cleanly without clipping)
  const back = new THREE.Mesh(new THREE.BoxGeometry(3.6, 3.0, 0.2), brickMat);
  back.position.set(0, 1.5, -1.55);
  back.castShadow = true; back.receiveShadow = true;
  const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.2, 3.0, 1.8), darkWoodMat);
  sideL.position.set(-1.75, 1.5, -0.7);
  sideL.castShadow = true; sideL.receiveShadow = true;
  const sideR = new THREE.Mesh(new THREE.BoxGeometry(0.2, 3.0, 1.8), darkWoodMat);
  sideR.position.set(1.75, 1.5, -0.7);
  sideR.castShadow = true; sideR.receiveShadow = true;
  g.add(back, sideL, sideR);

  // Stone/brick hearth fireplace on back wall
  const hearth = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.5, 0.45), brickMat);
  hearth.position.set(0, 0.75, -1.3);
  hearth.castShadow = true; hearth.receiveShadow = true;
  const fireBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.75, 0.65, 0.16),
    new THREE.MeshBasicMaterial({ color: "#ff7e26" }),
  );
  fireBox.position.set(0, 0.36, -1.06);
  fireBox.layers.set(NOINK);
  g.add(hearth, fireBox);

  // Kitchen table at local (0, 0, 0.3) -> world (28.6, 0, -0.5)
  const tbl = makeTable(woodMat, 1.4, 0.78, 0.74);
  tbl.position.set(0, 0, 0.3);
  g.add(tbl);

  const roast = makeRoastMeat(roastTex, pewterMat);
  roast.position.set(-0.34, 0.74, 0.3);
  const pud = makePlumPudding(puddingTex, pewterMat);
  pud.position.set(0.34, 0.74, 0.3);
  g.add(roast, pud);

  return { group: g, pudding: pud };
};

/** Wooden lectern with large open Bible. */
export const makeLectern = (woodMat: THREE.Material, bibleTex: THREE.Texture): THREE.Group => {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.1, 0.58), woodMat);
  base.position.y = 0.05;
  const col = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.05, 0.32), woodMat);
  col.position.y = 0.57;
  const desk = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.06, 0.62), woodMat);
  desk.position.y = 1.12; desk.rotation.x = 0.26;
  const cover = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.04, 0.52), twoToneMat({ color: "#522318" }));
  cover.position.set(0, 1.16, 0.01); cover.rotation.x = 0.26;
  const pages = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.48), unlitMat(bibleTex));
  pages.rotation.x = -Math.PI / 2 + 0.26;
  pages.position.set(0, 1.195, 0.018);
  pages.layers.set(NOINK);
  for (const m of [base, col, desk, cover]) { m.castShadow = true; m.receiveShadow = true; g.add(m); }
  g.add(pages);
  return g;
};

/** Wooden tavern barrel with iron hoops. */
export const makeBarrel = (woodMat: THREE.Material, ironMat: THREE.Material, h = 0.92, r = 0.34): THREE.Group => {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.88, r * 0.88, h, 14), woodMat);
  body.position.y = h * 0.5;
  body.castShadow = true; body.receiveShadow = true;
  g.add(body);
  for (const hy of [h * 0.2, h * 0.8]) {
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(r * 0.9, 0.02, 6, 16), ironMat);
    hoop.rotation.x = Math.PI / 2;
    hoop.position.y = hy;
    g.add(hoop);
  }
  return g;
};

/** Frothy tavern mug. */
export const makeMug = (woodMat: THREE.Material): THREE.Group => {
  const g = new THREE.Group();
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.055, 0.15, 10), woodMat);
  cup.position.y = 0.075;
  cup.castShadow = true;
  const foam = new THREE.Mesh(new THREE.CylinderGeometry(0.063, 0.063, 0.03, 10), twoToneMat({ color: "#faf5e6" }));
  foam.position.y = 0.155;
  g.add(cup, foam);
  return g;
};

/** Canterbury stone archway with piers, lintel, and snow caps. */
export const makeStoneArch = (stoneMat: THREE.Material, snowMat: THREE.Material): THREE.Group => {
  const g = new THREE.Group();
  for (const px of [-2.2, 2.2]) {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(1.3, 4.2, 1.3), stoneMat);
    pier.position.set(px, 2.1, 0);
    pier.castShadow = true; pier.receiveShadow = true;
    g.add(pier);
  }
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(5.8, 1.35, 1.45), stoneMat);
  lintel.position.set(0, 4.4, 0);
  lintel.castShadow = true; lintel.receiveShadow = true;
  g.add(lintel);
  const snow = new THREE.Mesh(new THREE.BoxGeometry(5.88, 0.16, 1.5), snowMat);
  snow.position.set(0, 5.12, 0);
  g.add(snow);
  return g;
};

/** Overturned wooden cart barricade with spoked wheel. */
export const makeOverturnedCart = (woodMat: THREE.Material, ironMat: THREE.Material): THREE.Group => {
  const g = new THREE.Group();
  const bed = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.14, 1.25), woodMat);
  bed.position.set(0, 0.56, 0);
  bed.rotation.set(0.68, 0.12, -0.18);
  bed.castShadow = true; bed.receiveShadow = true;
  g.add(bed);
  for (const sx of [-0.9, 0.9]) {
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.055, 8, 16), ironMat);
    wheel.position.set(sx, 0.44, 0.35);
    wheel.rotation.set(0.35, Math.PI / 2 - 0.2, 0.2);
    wheel.castShadow = true;
    g.add(wheel);
  }
  return g;
};

/** Stone balustrade for King's Return plaza. */
export const makeBalustrade = (stoneMat: THREE.Material, w = 8): THREE.Group => {
  const g = new THREE.Group();
  const rail = new THREE.Mesh(new THREE.BoxGeometry(w, 0.14, 0.34), stoneMat);
  rail.position.y = 0.92;
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(w, 0.18, 0.38), stoneMat);
  plinth.position.y = 0.09;
  for (const m of [rail, plinth]) { m.castShadow = true; m.receiveShadow = true; g.add(m); }
  const count = Math.max(2, Math.floor(w / 0.55));
  for (let i = 0; i <= count; i++) {
    const bx = -w * 0.5 + (i / count) * w;
    const bal = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 0.68, 8), stoneMat);
    bal.position.set(bx, 0.51, 0);
    bal.castShadow = true;
    g.add(bal);
  }
  return g;
};

/** Royal heraldic banner on a wooden pole. */
export const makeBanner = (bannerTex: THREE.Texture, woodMat: THREE.Material, goldMat: THREE.Material): THREE.Group => {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 3.8, 8), woodMat);
  pole.position.y = 1.9; pole.castShadow = true;
  const crossbar = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.05, 8), goldMat);
  crossbar.rotation.z = Math.PI / 2;
  crossbar.position.set(0, 3.55, 0.05);
  const cloth = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 1.85), unlitMat(bannerTex));
  cloth.position.set(0, 2.58, 0.06);
  cloth.layers.set(NOINK);
  g.add(pole, crossbar, cloth);
  return g;
};

/** Warm glowing iron lantern (HDR emissive > 1.0 for Bloom). */
export const makeLantern = (ironMat: THREE.Material): THREE.Group => {
  const g = new THREE.Group();
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.16, 6), ironMat);
  cap.position.y = 0.22;
  const glowMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.55, 0.55) });
  glowMat.toneMapped = false;
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.22, 6), glowMat);
  glass.position.y = 0.06;
  glass.layers.set(NOINK);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.05, 6), ironMat);
  base.position.y = -0.07;
  g.add(cap, glass, base);
  return g;
};

/** Hidden mince/christmas pie under the Boston cellar workbench. */
export const makePie = (): THREE.Group => {
  const g = new THREE.Group();
  const tin = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.18, 0.07, 14), twoToneMat({ color: "#8e949c" }));
  tin.position.y = 0.035;
  const crust = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.04, 14), twoToneMat({ color: "#c98b44" }));
  crust.position.y = 0.075;
  crust.castShadow = true;
  g.add(tin, crust);
  return g;
};

/** Snow-dusted pine tree. */
export const makePineTree = (pineMat: THREE.Material, snowMat: THREE.Material, trunkMat: THREE.Material, scale = 1): THREE.Group => {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 0.9, 8), trunkMat);
  trunk.position.y = 0.45; trunk.castShadow = true;
  g.add(trunk);
  for (const [y, r, h] of [[1.25, 0.95, 1.35], [2.05, 0.72, 1.15], [2.75, 0.48, 0.95]] as const) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(r, h, 10), pineMat);
    cone.position.y = y; cone.castShadow = true; cone.receiveShadow = true;
    g.add(cone);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(r * 0.56, h * 0.42, 10), snowMat);
    cap.position.y = y + h * 0.32;
    g.add(cap);
  }
  g.scale.setScalar(scale);
  return g;
};

/** Merge static opaque world meshes inside `group` by material & castShadow flag to cut draw calls. */
export const batchStaticGroup = (
  group: THREE.Group,
  noinkLayer: number,
  skip: Set<THREE.Object3D> = new Set(),
): void => {
  group.updateMatrixWorld(true);
  const invRoot = group.matrixWorld.clone().invert();
  const noinkBit = 1 << noinkLayer;
  const castBatch = new Batch();
  const noCastBatch = new Batch();
  const toRemove: THREE.Mesh[] = [];

  const visit = (obj: THREE.Object3D): void => {
    if (skip.has(obj)) return;
    if (obj instanceof THREE.Mesh) {
      const mat = obj.material;
      if ((obj.layers.mask & noinkBit) !== 0 || Array.isArray(mat) || mat.transparent) return;
      const localM = invRoot.clone().multiply(obj.matrixWorld);
      (obj.castShadow ? castBatch : noCastBatch).add(obj.geometry, mat, localM);
      toRemove.push(obj);
      return;
    }
    for (const child of [...obj.children]) visit(child);
  };
  visit(group);

  for (const m of toRemove) m.parent?.remove(m);
  castBatch.build(group, true);
  noCastBatch.build(group, false);
};
