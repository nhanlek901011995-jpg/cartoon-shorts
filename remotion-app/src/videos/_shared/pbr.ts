// Lightweight GTX 1050 (3GB VRAM) PBR materials & RoomEnvironment helper for cartoon-shorts.
// Generates 512x512 cached procedural diffuse, bump, and roughness maps (zero external asset downloads).
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

const texCache = new Map<string, THREE.CanvasTexture>();
const matCache = new Map<string, THREE.MeshStandardMaterial>();

const rng = (seed: number) => {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
};

const mkTex = (
  key: string,
  w: number,
  h: number,
  srgb: boolean,
  draw: (g: CanvasRenderingContext2D, w: number, h: number, r: () => number) => void
): THREE.CanvasTexture => {
  let t = texCache.get(key);
  if (!t) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    let hash = 2166136261;
    for (let i = 0; i < key.length; i++) {
      hash = Math.imul(hash ^ key.charCodeAt(i), 16777619);
    }
    draw(c.getContext("2d")!, w, h, rng(hash));
    t = new THREE.CanvasTexture(c);
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 4;
    texCache.set(key, t);
  }
  return t;
};

/**
 * Attach lightweight RoomEnvironment PMREM lighting to an indoor/diorama scene.
 * Returns a cleanup callback that disposes the PMREMGenerator and RenderTarget.
 */
export function attachRoomEnv(
  gl: THREE.WebGLRenderer,
  scene: THREE.Scene,
  intensity = 0.45
): () => void {
  const pmrem = new THREE.PMREMGenerator(gl);
  const envTex = new RoomEnvironment();
  const envRT = pmrem.fromScene(envTex, 0.04);
  scene.environment = envRT.texture;
  const s = scene as THREE.Scene & { environmentIntensity?: number };
  if (typeof s.environmentIntensity === "number") {
    s.environmentIntensity = intensity;
  }
  envTex.dispose();
  return () => {
    if (scene.environment === envRT.texture) scene.environment = null;
    envRT.dispose();
    pmrem.dispose();
  };
}

export function pbrWood(
  key = "wood_default",
  opts: { base?: string; seam?: string; planks?: number; nails?: boolean; roughness?: number } = {}
): THREE.MeshStandardMaterial {
  const k = `pbrWood|${key}|${JSON.stringify(opts)}`;
  let m = matCache.get(k);
  if (m) return m;
  const base = opts.base ?? "#8a5a36";
  const seam = opts.seam ?? "#432814";
  const planks = opts.planks ?? 8;
  const rough = opts.roughness ?? 0.62;

  const map = mkTex(`${k}|diff`, 512, 512, true, (g, w, h, r) => {
    g.fillStyle = base;
    g.fillRect(0, 0, w, h);
    const ph = h / planks;
    for (let i = 0; i < planks; i++) {
      const y = i * ph;
      g.fillStyle = r() > 0.5 ? "rgba(255,220,175,0.08)" : "rgba(30,15,5,0.1)";
      g.fillRect(0, y, w, ph);
      for (let s = 0; s < 14; s++) {
        g.fillStyle = r() > 0.5 ? "rgba(40,20,8,0.1)" : "rgba(240,195,140,0.08)";
        g.fillRect(0, y + r() * ph, w, 1 + r() * 2);
      }
      g.fillStyle = seam;
      g.fillRect(0, y + ph - 2.5, w, 2.5);
      const joint = Math.floor(((i * 0.37 + 0.15) % 1) * w);
      g.fillRect(joint, y, 2.5, ph);
      if (opts.nails) {
        g.fillStyle = "#2b1c12";
        g.beginPath();
        g.arc(joint + 10, y + ph * 0.28, 2.6, 0, Math.PI * 2);
        g.arc(joint + 10, y + ph * 0.72, 2.6, 0, Math.PI * 2);
        g.fill();
      }
    }
  });

  const bumpMap = mkTex(`${k}|bump`, 512, 512, false, (g, w, h, r) => {
    g.fillStyle = "#989898";
    g.fillRect(0, 0, w, h);
    const ph = h / planks;
    for (let i = 0; i < planks; i++) {
      const y = i * ph;
      for (let s = 0; s < 16; s++) {
        g.fillStyle = r() > 0.5 ? "#aaaaaa" : "#808080";
        g.fillRect(0, y + r() * ph, w, 1.5);
      }
      g.fillStyle = "#252525";
      g.fillRect(0, y + ph - 2.5, w, 2.5);
      const joint = Math.floor(((i * 0.37 + 0.15) % 1) * w);
      g.fillRect(joint, y, 2.5, ph);
    }
  });

  m = new THREE.MeshStandardMaterial({
    map,
    bumpMap,
    bumpScale: 0.02,
    roughness: rough,
    metalness: 0.04,
  });
  matCache.set(k, m);
  return m;
}

export function pbrPlaster(
  key = "plaster_default",
  opts: { base?: string; stripe?: string; floral?: boolean; roughness?: number } = {}
): THREE.MeshStandardMaterial {
  const k = `pbrPlaster|${key}|${JSON.stringify(opts)}`;
  let m = matCache.get(k);
  if (m) return m;
  const base = opts.base ?? "#cfe3db";

  const map = mkTex(`${k}|diff`, 512, 512, true, (g, w, h, r) => {
    g.fillStyle = base;
    g.fillRect(0, 0, w, h);
    if (opts.stripe) {
      g.fillStyle = opts.stripe;
      for (let x = 0; x < w; x += 64) {
        g.fillRect(x, 0, 22, h);
      }
    }
    if (opts.floral) {
      for (let y = 32; y < h; y += 96) {
        for (let x = 32; x < w; x += 64) {
          g.fillStyle = "rgba(195,110,120,0.45)";
          g.beginPath();
          g.arc(x, y, 6, 0, Math.PI * 2);
          g.fill();
          g.fillStyle = "rgba(85,135,95,0.45)";
          g.beginPath();
          g.ellipse(x + 7, y + 6, 5, 2.5, 0.5, 0, Math.PI * 2);
          g.fill();
        }
      }
    }
    for (let i = 0; i < 1200; i++) {
      g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.04)";
      g.fillRect(r() * w, r() * h, 4, 4);
    }
  });

  const bumpMap = mkTex(`${k}|bump`, 512, 512, false, (g, w, h, r) => {
    g.fillStyle = "#888888";
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 1800; i++) {
      g.fillStyle = r() > 0.5 ? "#9c9c9c" : "#747474";
      g.fillRect(r() * w, r() * h, 3, 3);
    }
  });

  m = new THREE.MeshStandardMaterial({
    map,
    bumpMap,
    bumpScale: 0.012,
    roughness: opts.roughness ?? 0.86,
    metalness: 0.0,
  });
  matCache.set(k, m);
  return m;
}

export function pbrCarpet(
  key = "carpet_default",
  opts: { rings?: string[]; roughness?: number } = {}
): THREE.MeshStandardMaterial {
  const k = `pbrCarpet|${key}|${JSON.stringify(opts)}`;
  let m = matCache.get(k);
  if (m) return m;
  const rings = opts.rings ?? ["#d6453a", "#f2b830", "#2f8a5c", "#2d64b8", "#7848a8", "#e87830"];

  const map = mkTex(`${k}|diff`, 512, 512, true, (g, w, h, r) => {
    const cx = w * 0.5;
    const cy = h * 0.5;
    const maxR = w * 0.49;
    for (let i = rings.length - 1; i >= 0; i--) {
      const rad = maxR * ((i + 1) / rings.length);
      g.fillStyle = rings[i];
      g.beginPath();
      g.arc(cx, cy, rad, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = "rgba(0,0,0,0.18)";
      g.lineWidth = 3;
      g.stroke();
    }
    for (let i = 0; i < 4500; i++) {
      const a = r() * Math.PI * 2;
      const d = Math.sqrt(r()) * maxR;
      g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.08)";
      g.fillRect(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 2.5, 2.5);
    }
  });

  const bumpMap = mkTex(`${k}|bump`, 512, 512, false, (g, w, h, r) => {
    const cx = w * 0.5;
    const cy = h * 0.5;
    const maxR = w * 0.49;
    g.fillStyle = "#808080";
    g.fillRect(0, 0, w, h);
    for (let rad = 8; rad < maxR; rad += 8) {
      g.strokeStyle = rad % 16 === 0 ? "#b8b8b8" : "#565656";
      g.lineWidth = 3.5;
      g.beginPath();
      g.arc(cx, cy, rad, 0, Math.PI * 2);
      g.stroke();
    }
    for (let i = 0; i < 3000; i++) {
      g.fillStyle = r() > 0.5 ? "#c8c8c8" : "#444444";
      g.fillRect(r() * w, r() * h, 2, 2);
    }
  });

  m = new THREE.MeshStandardMaterial({
    map,
    bumpMap,
    bumpScale: 0.032,
    roughness: opts.roughness ?? 0.94,
    metalness: 0.0,
  });
  matCache.set(k, m);
  return m;
}

export function pbrFabric(
  key = "fabric_default",
  opts: { color?: string; pattern?: "plain" | "dots" | "stars"; opacity?: number } = {}
): THREE.MeshStandardMaterial {
  const k = `pbrFabric|${key}|${JSON.stringify(opts)}`;
  let m = matCache.get(k);
  if (m) return m;
  const col = opts.color ?? "#7a706b";
  const opacity = opts.opacity ?? 1.0;

  const map = mkTex(`${k}|diff`, 512, 512, true, (g, w, h) => {
    g.fillStyle = col;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "rgba(255,255,255,0.08)";
    g.lineWidth = 1;
    for (let i = 0; i < w; i += 6) {
      g.beginPath();
      g.moveTo(i, 0);
      g.lineTo(i, h);
      g.moveTo(0, i);
      g.lineTo(w, i);
      g.stroke();
    }
    if (opts.pattern === "dots" || opts.pattern === "stars") {
      g.fillStyle = "rgba(255,255,255,0.65)";
      for (let y = 32; y < h; y += 64) {
        for (let x = 32; x < w; x += 64) {
          if (opts.pattern === "dots") {
            g.beginPath();
            g.arc(x, y, 5, 0, Math.PI * 2);
            g.fill();
          } else {
            g.fillRect(x - 6, y - 1.5, 12, 3);
            g.fillRect(x - 1.5, y - 6, 3, 12);
          }
        }
      }
    }
  });

  const bumpMap = mkTex(`${k}|bump`, 512, 512, false, (g, w, h) => {
    g.fillStyle = "#808080";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "#a4a4a4";
    g.lineWidth = 1.5;
    for (let i = 0; i < w; i += 6) {
      g.beginPath();
      g.moveTo(i, 0);
      g.lineTo(i, h);
      g.moveTo(0, i);
      g.lineTo(w, i);
      g.stroke();
    }
  });

  m = new THREE.MeshStandardMaterial({
    map,
    bumpMap,
    bumpScale: 0.015,
    roughness: 0.9,
    metalness: 0.0,
    transparent: opacity < 0.999,
    opacity,
    side: opacity < 0.999 ? THREE.DoubleSide : THREE.FrontSide,
  });
  matCache.set(k, m);
  return m;
}

export function pbrConcrete(
  key = "concrete_default",
  opts: { base?: string; cracks?: boolean; roughness?: number } = {}
): THREE.MeshStandardMaterial {
  const k = `pbrConcrete|${key}|${JSON.stringify(opts)}`;
  let m = matCache.get(k);
  if (m) return m;
  const base = opts.base ?? "#6b7280";

  const map = mkTex(`${k}|diff`, 512, 512, true, (g, w, h, r) => {
    g.fillStyle = base;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 3200; i++) {
      g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.06)" : "rgba(10,12,18,0.08)";
      g.fillRect(r() * w, r() * h, 2 + r() * 4, 2 + r() * 4);
    }
    if (opts.cracks) {
      g.strokeStyle = "rgba(20,22,28,0.45)";
      g.lineWidth = 2;
      for (let c = 0; c < 4; c++) {
        let cx = r() * w;
        let cy = r() * h;
        g.beginPath();
        g.moveTo(cx, cy);
        for (let s = 0; s < 6; s++) {
          cx += (r() - 0.5) * 70;
          cy += (r() - 0.5) * 70;
          g.lineTo(cx, cy);
        }
        g.stroke();
      }
    }
  });

  const bumpMap = mkTex(`${k}|bump`, 512, 512, false, (g, w, h, r) => {
    g.fillStyle = "#848484";
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 3000; i++) {
      g.fillStyle = r() > 0.5 ? "#a6a6a6" : "#626262";
      g.fillRect(r() * w, r() * h, 3, 3);
    }
  });

  m = new THREE.MeshStandardMaterial({
    map,
    bumpMap,
    bumpScale: 0.025,
    roughness: opts.roughness ?? 0.88,
    metalness: 0.02,
  });
  matCache.set(k, m);
  return m;
}

export function pbrMetal(
  key = "metal_default",
  opts: { color?: string; metalness?: number; roughness?: number } = {}
): THREE.MeshStandardMaterial {
  const k = `pbrMetal|${key}|${JSON.stringify(opts)}`;
  let m = matCache.get(k);
  if (m) return m;
  const col = opts.color ?? "#8a929e";

  const bumpMap = mkTex(`${k}|bump`, 512, 512, false, (g, w, h, r) => {
    g.fillStyle = "#808080";
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 400; i++) {
      g.fillStyle = r() > 0.5 ? "#949494" : "#6b6b6b";
      g.beginPath();
      g.arc(r() * w, r() * h, 6 + r() * 14, 0, Math.PI * 2);
      g.fill();
    }
  });

  m = new THREE.MeshStandardMaterial({
    color: col,
    bumpMap,
    bumpScale: 0.008,
    metalness: opts.metalness ?? 0.72,
    roughness: opts.roughness ?? 0.36,
  });
  matCache.set(k, m);
  return m;
}

export function pbrTurf(
  key = "turf_default",
  opts: {
    base?: string;
    stripe?: string;
    customMap?: THREE.CanvasTexture;
    stripes?: number;
    bumpScale?: number;
    roughness?: number;
  } = {}
): THREE.MeshStandardMaterial {
  const { customMap, ...serializableOpts } = opts;
  const k = `pbrTurf|${key}|${JSON.stringify(serializableOpts)}|${customMap ? customMap.uuid : "auto"}`;
  let m = matCache.get(k);
  if (m) return m;
  const c0 = opts.base ?? "#2f7a3e";
  const c1 = opts.stripe ?? "#388848";
  const stripes = opts.stripes ?? 12;

  const map =
    customMap ??
    mkTex(`${k}|diff`, 512, 512, true, (g, w, h, r) => {
      for (let i = 0; i < stripes; i++) {
        g.fillStyle = i % 2 === 0 ? c0 : c1;
        g.fillRect((w / stripes) * i, 0, w / stripes + 1, h);
      }
      for (let i = 0; i < 4000; i++) {
        g.fillStyle = r() > 0.5 ? "rgba(255,255,220,0.08)" : "rgba(15,45,20,0.1)";
        g.fillRect(r() * w, r() * h, 2, 5);
      }
    });

  const bumpMap = mkTex(`${k}|bump`, 1024, 1024, false, (g, w, h, r) => {
    g.fillStyle = "#808080";
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 14000; i++) {
      const x = r() * w;
      const y = r() * h;
      const len = 6 + r() * 8;
      const dx = (r() - 0.5) * 3;
      g.strokeStyle =
        r() > 0.5
          ? `rgb(${150 + Math.floor(r() * 34)},${150 + Math.floor(r() * 34)},${150 + Math.floor(r() * 34)})`
          : `rgb(${85 + Math.floor(r() * 28)},${85 + Math.floor(r() * 28)},${85 + Math.floor(r() * 28)})`;
      g.lineWidth = 1.4 + r() * 1.1;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + dx, y - len);
      g.stroke();
    }
  });

  const roughnessMap = mkTex(`${k}|rough`, 1024, 1024, false, (g, w, h, r) => {
    const sw = w / stripes;
    for (let i = 0; i < stripes; i++) {
      g.fillStyle = i % 2 === 0 ? "#d6d6d6" : "#ececec";
      g.fillRect(sw * i, 0, sw + 1, h);
    }
    for (let i = 0; i < 8000; i++) {
      g.fillStyle = r() > 0.5 ? "rgba(244,244,244,0.28)" : "rgba(200,200,200,0.28)";
      g.fillRect(r() * w, r() * h, 2 + r() * 2, 3 + r() * 4);
    }
  });

  m = new THREE.MeshStandardMaterial({
    map,
    bumpMap,
    bumpScale: opts.bumpScale ?? 0.036,
    roughnessMap,
    roughness: opts.roughness ?? 0.9,
    metalness: 0.0,
  });
  matCache.set(k, m);
  return m;
}
