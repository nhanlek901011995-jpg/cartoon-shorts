import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useThree } from "@react-three/fiber";
import { renderToStaticMarkup } from "react-dom/server";
import { continueRender, delayRender, useRemotionEnvironment } from "remotion";
import * as THREE from "three";
import {
  computeActorBillboardYaw,
  computeActorRelativeTurn,
  computeScreenLightAngle,
  type Vec3,
} from "./stage3d";

export type CharacterNormalProfile = "bean" | "mascot" | "flat";

const normalMapCache = new Map<string, THREE.CanvasTexture>();
const svgCanvasCache = new Map<string, HTMLCanvasElement>();
const MAX_CANVAS_CACHE = 96;

let contactShadowTex: THREE.CanvasTexture | null = null;
const getContactShadowTexture = (): THREE.CanvasTexture => {
  if (contactShadowTex) return contactShadowTex;
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  grad.addColorStop(0, "rgba(49, 33, 25, 0.34)");
  grad.addColorStop(0.55, "rgba(49, 33, 25, 0.14)");
  grad.addColorStop(1, "rgba(49, 33, 25, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  contactShadowTex = tex;
  return tex;
};

/**
 * Generates a cached tangent-space normal map so a flat 2D character plane receives
 * **spherical 3D lighting across the head** and **cylindrical 3D lighting across the torso**.
 */
export function createCharacterNormalMap(profile: "bean" | "mascot"): THREE.CanvasTexture {
  const cached = normalMapCache.get(profile);
  if (cached) return cached;

  const w = 256;
  const h = 512;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  const img = ctx.createImageData(w, h);
  const data = img.data;

  // Normalized UV regions matching BeanCharacter2D (400x780) or Raccoon2D/Owl2D (400x640)
  const head =
    profile === "bean"
      ? { cx: 0.5, cy: 182 / 780, rx: 105 / 400, ry: 96 / 780 }
      : { cx: 0.5, cy: 206 / 640, rx: 148 / 400, ry: 134 / 640 };
  const torso =
    profile === "bean"
      ? { cx: 0.5, y0: 260 / 780, y1: 488 / 780, rx: 64 / 400 }
      : { cx: 0.5, y0: 358 / 640, y1: 535 / 640, rx: 0.24 };

  for (let py = 0; py < h; py++) {
    const vNorm = (py + 0.5) / h; // 0 = top, 1 = bottom
    for (let px = 0; px < w; px++) {
      const uNorm = (px + 0.5) / w;
      let nx = 0;
      let ny = 0;
      let nz = 1;

      // 1. Spherical head normal (takes priority over torso overlap at chin)
      const hx = (uNorm - head.cx) / head.rx;
      const hy = (vNorm - head.cy) / head.ry;
      const hr2 = hx * hx + hy * hy;
      if (hr2 < 1.15) {
        const clampedR2 = Math.min(0.95, hr2);
        const weight = hr2 <= 0.85 ? 1 : Math.max(0, 1 - (hr2 - 0.85) / 0.3);
        const sx = hx / Math.max(1, Math.sqrt(hr2 / 0.95));
        const sy = -hy / Math.max(1, Math.sqrt(hr2 / 0.95));
        const sz = Math.sqrt(Math.max(0.05, 1 - clampedR2));
        nx = sx * weight;
        ny = sy * weight;
        nz = sz * weight + (1 - weight);
      } else if (vNorm >= torso.y0 && vNorm <= torso.y1) {
        // 2. Cylindrical torso normal
        const tx = (uNorm - torso.cx) / torso.rx;
        if (Math.abs(tx) < 1.25) {
          const clampedX = Math.max(-0.96, Math.min(0.96, tx));
          const xWeight = Math.abs(tx) <= 0.9 ? 1 : Math.max(0, 1 - (Math.abs(tx) - 0.9) / 0.35);
          const capFadeTop = Math.min(1, (vNorm - torso.y0) / 0.045);
          const capFadeBot = Math.min(1, (torso.y1 - vNorm) / 0.045);
          const weight = xWeight * Math.min(capFadeTop, capFadeBot);
          const cx = clampedX;
          const cz = Math.sqrt(Math.max(0.08, 1 - clampedX * clampedX));
          nx = cx * weight;
          ny = 0;
          nz = cz * weight + (1 - weight);
        }
      }

      const len = Math.hypot(nx, ny, nz) || 1;
      const idx = (py * w + px) * 4;
      data[idx] = Math.round(((nx / len) * 0.5 + 0.5) * 255);
      data[idx + 1] = Math.round(((ny / len) * 0.5 + 0.5) * 255);
      data[idx + 2] = Math.round(((nz / len) * 0.5 + 0.5) * 255);
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;
  normalMapCache.set(profile, tex);
  return tex;
}

const normalizeSvgMarkup = (raw: string, outW: number, outH: number): string => {
  const match = raw.match(/<svg[^>]*>/i);
  if (!match) return raw;
  let tag = match[0];
  if (!/xmlns=/i.test(tag)) {
    tag = tag.replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg"');
  }
  if (/width="[^"]*"/i.test(tag)) {
    tag = tag.replace(/width="[^"]*"/i, `width="${outW}"`);
  } else {
    tag = tag.replace("<svg", `<svg width="${outW}"`);
  }
  if (/height="[^"]*"/i.test(tag)) {
    tag = tag.replace(/height="[^"]*"/i, `height="${outH}"`);
  } else {
    tag = tag.replace("<svg", `<svg height="${outH}"`);
  }
  return raw.replace(match[0], tag);
};

const evictOldestIfNeeded = () => {
  if (svgCanvasCache.size <= MAX_CANVAS_CACHE) return;
  const oldestKey = svgCanvasCache.keys().next().value;
  if (oldestKey) {
    svgCanvasCache.delete(oldestKey);
  }
};

export interface CharacterPlane3DProps {
  /** World-space foot-sole pivot on floor (`y = 0` on ground). */
  position: Vec3;
  /** World-space yaw the actor faces (`0 = +Z`, `PI/2 = +X`, `PI = -Z`). */
  facingYaw?: number;
  /** Deterministic camera position from `story.ts`. */
  camPos: Vec3;
  /** Deterministic camera look target from `story.ts`. */
  camLook: Vec3;
  /** World direction pointing TOWARD the scene's key light (default `[-0.6, 0.8, 0.5]`). */
  sunDirWorld?: Vec3;
  /** Standing height of the character in world meters (default `1.75`). */
  heightMeters?: number;
  /** Tangent-space normal profile: `"bean"` (head sphere + torso cylinder), `"mascot"`, or `"flat"`. */
  normalProfile?: CharacterNormalProfile;
  /** Intensity of the fake 3D sphere/cylinder normal curvature (`0..1.5`, default `0.78`). */
  normalStrength?: number;
  /** Surface roughness (`0.75–0.95` keeps matte cartoon paint clean, default `0.86`). */
  roughness?: number;
  viewBoxWidth?: number;
  viewBoxHeight?: number;
  footAnchorY?: number;
  bodySpanViewBox?: number;
  /** Raster texture height in pixels (`>= 1024` recommended for sharp 2K close-ups). */
  textureHeight?: number;
  castShadow?: boolean;
  receiveShadow?: boolean;
  contactShadow?: boolean;
  /** Optional Three.js layer index (e.g. `3` = `NOINK` when using `ink.ts` post-processing). */
  noInkLayer?: number;
  /** Render prop receiving automatically computed camera-relative `torsoTurn`, `lightAngle`, and `planeYaw`. */
  children: (computed: {
    torsoTurn: number;
    lightAngle: number;
    planeYaw: number;
  }) => React.ReactElement;
}

/**
 * Three.js Y-axis billboard bridge for `BeanCharacter2D`, `Raccoon2D`, and `Owl2D`.
 * Rasterizes the live 2D SVG cleanly via `delayRender`/`continueRender`, applies a
 * **spherical-head + cylindrical-torso normal map** so 3D lights & colored `PointLight`s
 * wrap across the face and body, casts exact cutout shadows via `customDepthMaterial`,
 * and respects real 3D depth occlusion (`alphaTest: 0.45`).
 */
export const CharacterPlane3D: React.FC<CharacterPlane3DProps> = ({
  position,
  facingYaw = 0,
  camPos,
  camLook,
  sunDirWorld = [-0.6, 0.8, 0.5],
  heightMeters = 1.75,
  normalProfile = "bean",
  normalStrength = 0.78,
  roughness = 0.86,
  viewBoxWidth = 400,
  viewBoxHeight,
  footAnchorY,
  bodySpanViewBox,
  textureHeight = 1024,
  castShadow = true,
  receiveShadow = true,
  contactShadow = true,
  noInkLayer,
  children,
}) => {
  const { isRendering } = useRemotionEnvironment();
  const { advance, gl } = useThree();
  const isMascot = normalProfile === "mascot";
  const vbH = viewBoxHeight ?? (isMascot ? 640 : 780);
  const footY = footAnchorY ?? (isMascot ? 586 : 736);
  const bodySpan = bodySpanViewBox ?? (isMascot ? 515 : 650);

  const texH = Math.max(256, Math.round(textureHeight));
  const texW = Math.max(128, Math.round((texH * viewBoxWidth) / vbH));

  const planeYaw = computeActorBillboardYaw(position, camPos);
  const torsoTurn = computeActorRelativeTurn(facingYaw, position, camPos);
  const lightAngle = computeScreenLightAngle(sunDirWorld, camPos, camLook);

  // Quantize subtly so SVG strings stay cacheable while turning smoothly
  const qTorso = Math.round(torsoTurn * 60) / 60;
  const qLight = Math.round(lightAngle * 2) / 2;

  const svgMarkup = useMemo(() => {
    const el = children({ torsoTurn: qTorso, lightAngle: qLight, planeYaw });
    const raw = renderToStaticMarkup(el);
    return normalizeSvgMarkup(raw, texW, texH);
  }, [children, qTorso, qLight, planeYaw, texW, texH]);

  const cacheKey = `${texW}x${texH}|${svgMarkup}`;

  // Persistent canvas + WebGL texture so the mesh NEVER unmounts or flickers between frames
  const { canvas, texture } = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = texW;
    c.height = texH;
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return { canvas: c, texture: tex };
  }, [texW, texH]);

  useEffect(() => {
    return () => {
      texture.dispose();
    };
  }, [texture]);

  const [ready, setReady] = useState(false);
  const [renderTick, setRenderTick] = useState(0);
  const drawnKeyRef = useRef<string | null>(null);
  const pendingHandleRef = useRef<{ key: string; handle: number } | null>(null);

  useEffect(() => {
    setReady(false);
    drawnKeyRef.current = null;
  }, [canvas]);

  useEffect(() => {
    const paintCanvas = (src: CanvasImageSource) => {
      const ctx = canvas.getContext("2d")!;
      ctx.clearRect(0, 0, texW, texH);
      ctx.drawImage(src, 0, 0, texW, texH);
      texture.needsUpdate = true;
      gl.shadowMap.needsUpdate = true;
    };

    const hit = svgCanvasCache.get(cacheKey);
    if (hit) {
      paintCanvas(hit);
      drawnKeyRef.current = cacheKey;
      setReady(true);
      setRenderTick((t) => t + 1);
      return;
    }

    let cancelled = false;
    const handle = isRendering ? delayRender("CharacterPlane3D SVG rasterize") : null;
    if (handle !== null) {
      pendingHandleRef.current = { key: cacheKey, handle };
    }
    const img = new Image();
    const dataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgMarkup)}`;

    img.onload = () => {
      if (cancelled) {
        if (handle !== null && pendingHandleRef.current?.handle === handle) {
          pendingHandleRef.current = null;
          continueRender(handle);
        }
        return;
      }
      try {
        const cachedCanvas = document.createElement("canvas");
        cachedCanvas.width = texW;
        cachedCanvas.height = texH;
        const cctx = cachedCanvas.getContext("2d")!;
        cctx.clearRect(0, 0, texW, texH);
        cctx.drawImage(img, 0, 0, texW, texH);
        svgCanvasCache.set(cacheKey, cachedCanvas);
        evictOldestIfNeeded();

        paintCanvas(cachedCanvas);
        drawnKeyRef.current = cacheKey;
        setReady(true);
        setRenderTick((t) => t + 1);
      } catch (err) {
        console.error("CharacterPlane3D rasterize error:", err);
        if (handle !== null && pendingHandleRef.current?.handle === handle) {
          pendingHandleRef.current = null;
          continueRender(handle);
        }
      }
    };
    img.onerror = (err) => {
      console.error("CharacterPlane3D SVG image decode failed:", err);
      if (handle !== null && pendingHandleRef.current?.handle === handle) {
        pendingHandleRef.current = null;
        continueRender(handle);
      }
    };
    img.src = dataUrl;

    return () => {
      cancelled = true;
      if (handle !== null && pendingHandleRef.current?.handle === handle) {
        pendingHandleRef.current = null;
        continueRender(handle);
      }
    };
  }, [cacheKey, svgMarkup, texW, texH, canvas, texture, isRendering, gl]);

  const normalMap = useMemo(() => {
    if (normalProfile === "flat") return null;
    return createCharacterNormalMap(normalProfile);
  }, [normalProfile]);

  const normalScale = useMemo(
    () => new THREE.Vector2(normalStrength, normalStrength),
    [normalStrength]
  );

  const depthMaterial = useMemo(() => {
    return new THREE.MeshDepthMaterial({
      depthPacking: THREE.RGBADepthPacking,
      map: texture,
      alphaTest: 0.45,
      side: THREE.DoubleSide,
    });
  }, [texture]);

  useEffect(() => {
    return () => {
      depthMaterial.dispose();
    };
  }, [depthMaterial]);

  const meshRef = useRef<THREE.Mesh>(null);
  const shadowRef = useRef<THREE.Mesh>(null);

  useLayoutEffect(() => {
    if (!ready || drawnKeyRef.current !== cacheKey) return;
    gl.shadowMap.needsUpdate = true;
    if (isRendering) {
      advance(performance.now());
      if (pendingHandleRef.current && pendingHandleRef.current.key === cacheKey) {
        const h = pendingHandleRef.current.handle;
        pendingHandleRef.current = null;
        continueRender(h);
      }
    }
  }, [ready, renderTick, cacheKey, isRendering, advance, gl]);

  useEffect(() => {
    if (noInkLayer === undefined) return;
    meshRef.current?.layers.set(noInkLayer);
    shadowRef.current?.layers.set(noInkLayer);
  }, [noInkLayer, ready]);

  const worldH = heightMeters * (vbH / bodySpan);
  const worldW = worldH * (viewBoxWidth / vbH);
  // Shift plane upward so the SVG foot soles sit strictly at world y = position[1]
  const centerY = worldH * (footY / vbH - 0.5);

  return (
    <group position={[position[0], position[1], position[2]]}>
      {contactShadow && (
        <mesh
          ref={shadowRef}
          position={[0, 0.004, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          renderOrder={0}
        >
          <planeGeometry args={[worldW * 0.78, worldW * 0.36]} />
          <meshBasicMaterial
            map={getContactShadowTexture()}
            transparent
            depthWrite={false}
            opacity={0.9}
          />
        </mesh>
      )}
      <mesh
        ref={meshRef}
        visible={ready}
        position={[0, centerY, 0]}
        rotation={[0, planeYaw, 0]}
        castShadow={castShadow}
        receiveShadow={receiveShadow}
        customDepthMaterial={depthMaterial}
      >
        <planeGeometry args={[worldW, worldH]} />
        <meshStandardMaterial
          map={texture}
          normalMap={normalMap}
          normalScale={normalScale}
          roughness={roughness}
          metalness={0}
          alphaTest={0.45}
          transparent={false}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  );
};

/** @deprecated Use `CharacterPlane3D` instead. Kept as alias for backwards compatibility. */
export const MascotPlane3D = CharacterPlane3D;
/** @deprecated Use `CharacterPlane3DProps` instead. */
export type MascotPlane3DProps = CharacterPlane3DProps;
