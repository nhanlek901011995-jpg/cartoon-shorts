// Reusable 3D set-dressing helpers (curtains, light shafts, panel doors, braided rugs, contact/cloud shadows)
// Designed to hit ~80% studio realism on GTX 1050 3GB VRAM without heavy SSAO or path tracing.
import * as THREE from "three";
import { pbrCarpet, pbrFabric, pbrMetal, pbrWood } from "./pbr";

const NOINK_LAYER = 3;

const cache = new Map<string, THREE.CanvasTexture>();
const ctex = (
  key: string,
  w: number,
  h: number,
  draw: (g: CanvasRenderingContext2D, w: number, h: number) => void
) => {
  let t = cache.get(key);
  if (!t) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    draw(c.getContext("2d")!, w, h);
    t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    cache.set(key, t);
  }
  return t;
};

/** 3D pleated sheer curtain panel with metallic rod and optional tie-back pinch. */
export function makeSheerCurtain(
  opts: {
    w?: number;
    h?: number;
    color?: string;
    pattern?: "plain" | "dots" | "stars";
    opacity?: number;
    tieBack?: boolean;
  } = {}
): THREE.Group {
  const w = opts.w ?? 0.95;
  const h = opts.h ?? 2.05;
  const g = new THREE.Group();

  const geo = new THREE.PlaneGeometry(w, h, 24, 16);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const u = (x / w) + 0.5;
    const v = 0.5 - y / h;
    let z = Math.sin(u * Math.PI * 10) * 0.035;
    if (opts.tieBack) {
      const pinch = Math.exp(-(((v - 0.58) / 0.14) ** 2));
      pos.setX(i, x * (1 - 0.42 * pinch));
      z *= 1 - 0.5 * pinch;
    }
    pos.setZ(i, z);
  }
  geo.computeVertexNormals();

  const mat = pbrFabric(`curtain_${opts.color ?? "gray"}_${opts.pattern ?? "stars"}_${opts.opacity ?? 0.72}`, {
    color: opts.color ?? "#7a706b",
    pattern: opts.pattern ?? "stars",
    opacity: opts.opacity ?? 0.72,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  mesh.layers.set(NOINK_LAYER);
  g.add(mesh);

  const rod = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.018, w + 0.14, 10),
    pbrMetal("curtain_rod", { color: "#4a4f5c", metalness: 0.75, roughness: 0.35 })
  );
  rod.rotation.z = Math.PI / 2;
  rod.position.set(0, h * 0.5 + 0.03, 0.02);
  g.add(rod);

  return g;
}

/** Soft volumetric window/spotlight beam using AdditiveBlending (NOINK). */
export function makeLightShaft(
  opts: { w?: number; h?: number; color?: string; opacity?: number } = {}
): THREE.Mesh {
  const w = opts.w ?? 1.8;
  const h = opts.h ?? 3.4;
  const col = opts.color ?? "#fff3d1";
  const op = opts.opacity ?? 0.24;

  const tex = ctex(`shaft_${col}`, 128, 256, (g, cw, ch) => {
    const lg = g.createLinearGradient(0, 0, 0, ch);
    lg.addColorStop(0, "rgba(255,255,255,0.95)");
    lg.addColorStop(0.55, "rgba(255,255,255,0.38)");
    lg.addColorStop(1, "rgba(255,255,255,0.0)");
    g.fillStyle = lg;
    g.fillRect(0, 0, cw, ch);
    const hg = g.createLinearGradient(0, 0, cw, 0);
    hg.addColorStop(0, "rgba(0,0,0,1)");
    hg.addColorStop(0.18, "rgba(0,0,0,0)");
    hg.addColorStop(0.82, "rgba(0,0,0,0)");
    hg.addColorStop(1, "rgba(0,0,0,1)");
    g.globalCompositeOperation = "destination-out";
    g.fillStyle = hg;
    g.fillRect(0, 0, cw, ch);
  });

  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({
      map: tex,
      color: col,
      transparent: true,
      opacity: op,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    })
  );
  m.layers.set(NOINK_LAYER);
  return m;
}

/** 3D recessed-panel wooden door with frame trim and brass knob. */
export function makePanelDoor(
  opts: { w?: number; h?: number; woodColor?: string; trimColor?: string } = {}
): THREE.Group {
  const w = opts.w ?? 0.95;
  const h = opts.h ?? 2.1;
  const g = new THREE.Group();
  const wood = pbrWood(`door_${opts.woodColor ?? "oak"}`, { base: opts.woodColor ?? "#7d4f2d", planks: 4 });
  const trim = pbrWood(`door_trim_${opts.trimColor ?? "dark"}`, { base: opts.trimColor ?? "#59351c", planks: 2 });

  const slab = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.06), wood);
  slab.position.y = h * 0.5;
  slab.castShadow = true;
  slab.receiveShadow = true;
  g.add(slab);

  // Outer casing trim
  const topTrim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, 0.08, 0.09), trim);
  topTrim.position.set(0, h + 0.04, 0.01);
  g.add(topTrim);
  for (const sx of [-1, 1]) {
    const sideTrim = new THREE.Mesh(new THREE.BoxGeometry(0.08, h + 0.04, 0.09), trim);
    sideTrim.position.set(sx * (w * 0.5 + 0.04), h * 0.5, 0.01);
    g.add(sideTrim);
  }

  // Brass doorknob
  const knob = new THREE.Mesh(
    new THREE.SphereGeometry(0.036, 12, 10),
    pbrMetal("brass_knob", { color: "#d4a642", metalness: 0.85, roughness: 0.25 })
  );
  knob.position.set(w * 0.36, h * 0.46, 0.055);
  g.add(knob);

  return g;
}

/** Low-profile concentric braided rug (castShadow=false to avoid Z-fighting). */
export function makeBraidedRug(
  opts: { radius?: number; rings?: string[] } = {}
): THREE.Mesh {
  const r = opts.radius ?? 1.45;
  const rug = new THREE.Mesh(
    new THREE.CylinderGeometry(r, r, 0.016, 36),
    pbrCarpet(`rug_${r}`, { rings: opts.rings })
  );
  rug.position.y = 0.008;
  rug.castShadow = false;
  rug.receiveShadow = true;
  return rug;
}

/** Baked soft contact shadow plane to ground furniture, benches, or props with zero SSAO cost. */
export function makeContactShadow(w: number, d: number, opacity = 0.36): THREE.Mesh {
  const tex = ctex("contact_soft_v1", 128, 128, (g, cw, ch) => {
    const rg = g.createRadialGradient(cw * 0.5, ch * 0.5, 4, cw * 0.5, ch * 0.5, cw * 0.5);
    rg.addColorStop(0, "rgba(12, 14, 24, 1.0)");
    rg.addColorStop(0.55, "rgba(12, 14, 24, 0.45)");
    rg.addColorStop(1, "rgba(12, 14, 24, 0.0)");
    g.fillStyle = rg;
    g.fillRect(0, 0, cw, ch);
  });
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w, d),
    new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      opacity,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    })
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.006;
  m.layers.set(NOINK_LAYER);
  return m;
}

/** Overhead alpha-mapped drifting cloud shadow plane (castShadow only). */
export function makeCloudShadow(
  opts: { w?: number; d?: number; y?: number } = {}
): THREE.Mesh {
  const w = opts.w ?? 18;
  const d = opts.d ?? 14;
  const y = opts.y ?? 22;
  const tex = ctex("cloud_shadow_v1", 256, 256, (g) => {
    g.clearRect(0, 0, 256, 256);
    g.fillStyle = "#000000";
    for (const [cx, cy, rx, ry] of [
      [86, 102, 54, 34],
      [156, 128, 62, 38],
      [116, 152, 48, 32],
    ]) {
      g.beginPath();
      g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      g.fill();
    }
  });
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w, d),
    new THREE.MeshBasicMaterial({ map: tex, alphaTest: 0.5, transparent: true, opacity: 0.0, depthWrite: false })
  );
  m.customDepthMaterial = new THREE.MeshDepthMaterial({
    depthPacking: THREE.RGBADepthPacking,
    map: tex,
    alphaTest: 0.5,
  });
  m.rotation.x = -Math.PI / 2;
  m.position.set(0, y, -2);
  m.castShadow = true;
  m.receiveShadow = false;
  m.layers.set(NOINK_LAYER);
  return m;
}

/** Soft drifting atmospheric dust motes (NOINK, AdditiveBlending) for close-up/medium depth. */
export function makeDustMotes(
  opts: {
    count?: number;
    spread?: [number, number, number];
    color?: string;
    opacity?: number;
    size?: number;
    seed?: number;
  } = {}
): { group: THREE.Group; update: (t: number) => void } {
  const count = opts.count ?? 22;
  const [sx, sy, sz] = opts.spread ?? [4.5, 2.8, 3.2];
  const color = opts.color ?? "#f4f7ff";
  const opacity = opts.opacity ?? 0.55;
  const baseSize = opts.size ?? 0.055;
  const seed = opts.seed ?? 17;

  const tex = ctex("dust_mote_v1", 64, 64, (g, cw, ch) => {
    const rg = g.createRadialGradient(cw * 0.5, ch * 0.5, 0, cw * 0.5, ch * 0.5, cw * 0.5);
    rg.addColorStop(0, "rgba(255,255,255,0.95)");
    rg.addColorStop(0.45, "rgba(255,255,255,0.35)");
    rg.addColorStop(1, "rgba(255,255,255,0.0)");
    g.fillStyle = rg;
    g.fillRect(0, 0, cw, ch);
  });

  const rnd = (i: number, k: number) => {
    const v = Math.sin((seed + i) * 127.1 + k * 311.7) * 43758.5453;
    return v - Math.floor(v);
  };

  const group = new THREE.Group();
  group.layers.set(NOINK_LAYER);
  const motes: { sp: THREE.Sprite; bx: number; by: number; bz: number; ph: number; spd: number }[] = [];

  for (let i = 0; i < count; i++) {
    const mat = new THREE.SpriteMaterial({
      map: tex,
      color,
      transparent: true,
      opacity: opacity * (0.45 + 0.55 * rnd(i, 4)),
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const sp = new THREE.Sprite(mat);
    const s = baseSize * (0.65 + 0.7 * rnd(i, 5));
    sp.scale.set(s, s, 1);
    sp.layers.set(NOINK_LAYER);
    const bx = (rnd(i, 1) - 0.5) * sx;
    const by = 0.25 + rnd(i, 2) * sy;
    const bz = (rnd(i, 3) - 0.5) * sz;
    sp.position.set(bx, by, bz);
    group.add(sp);
    motes.push({ sp, bx, by, bz, ph: rnd(i, 6) * Math.PI * 2, spd: 0.45 + 0.55 * rnd(i, 7) });
  }

  const update = (t: number) => {
    for (const m of motes) {
      m.sp.position.set(
        m.bx + Math.sin(t * m.spd + m.ph) * 0.14,
        m.by + Math.cos(t * m.spd * 0.8 + m.ph) * 0.10,
        m.bz + Math.sin(t * m.spd * 0.6 + m.ph * 1.3) * 0.08
      );
    }
  };

  return { group, update };
}
