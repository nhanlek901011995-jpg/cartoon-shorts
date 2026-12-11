import * as THREE from "three";

// Warm dark charcoal-espresso ink (hand-drawn feel, never harsh pure black)
export const INK_COLOR = "#251d20";

/**
 * Hand-drawn, subtly warped organic head surface (canonical v6 shape).
 * Head, hair cap, hats, and 3D glasses all project onto evalHeadPoint() so they stay
 * 100% locked with ZERO floating and ZERO clipping at all 360° angles.
 */
export function evalHeadPoint(
  ux: number,
  uy: number,
  uz: number,
  inflate = 0
): THREE.Vector3 {
  const r = 0.37 + inflate;
  let x = ux * r * 1.12;
  let y = uy * r * 0.93;
  let z = uz * r * 0.8;

  const az = Math.atan2(ux, uz);
  const el = Math.asin(THREE.MathUtils.clamp(uy, -1, 1));

  // Smooth freehand oval/cheek asymmetry (confident hand-drawn circle, zero dents)
  const warpR =
    1.0 +
    0.042 * Math.sin(az * 2.0 + 0.55) * Math.cos(el) +
    0.028 * Math.sin(el * 2.0 - az * 1.0 + 0.4) +
    0.018 * Math.cos(az * 3.0 - 0.8) * Math.cos(el);

  x *= warpR;
  y *= 1.0 + 0.028 * Math.sin(az - 0.7) * Math.cos(el);

  if (uy < 0) {
    const chinTaper = 1.0 - Math.pow(-uy, 1.35) * 0.14;
    x *= chinTaper;
    y *= 0.955;
    x += Math.pow(-uy, 1.2) * 0.024;
  } else {
    y *= 1.0 - Math.pow(uy, 2.0) * 0.035;
  }

  return new THREE.Vector3(x, y, z);
}

/** Canonical v6 organic 3D head mesh */
export function makeHeadGeometry(): THREE.BufferGeometry {
  const geom = new THREE.SphereGeometry(1, 64, 48);
  geom.rotateY(-Math.PI / 2); // UV center u=0.5 faces +Z
  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const p = evalHeadPoint(pos.getX(i), pos.getY(i), pos.getZ(i), 0);
    pos.setXYZ(i, p.x, p.y, p.z);
  }
  geom.computeVertexNormals();
  return geom;
}

/** Canonical v6 plump capsule torso with subtle freehand lean & hip asymmetry */
export function makeOrganicCapsuleTorsoGeometry(): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [];
  const steps = 36;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const y = t * 0.68;
    let r: number;
    if (t < 0.24) {
      const u = t / 0.24;
      r = 0.272 * Math.pow(Math.sin(u * Math.PI * 0.5), 0.65);
    } else if (t > 0.82) {
      const u = (1 - t) / 0.18;
      r = 0.215 * Math.pow(Math.sin(u * Math.PI * 0.5), 0.65);
    } else {
      const u = (t - 0.24) / 0.58;
      r = 0.272 * (1 - u) + 0.215 * u + Math.sin(u * Math.PI) * 0.016;
    }
    pts.push(new THREE.Vector2(Math.max(0.001, r), y));
  }

  const geom = new THREE.LatheGeometry(pts, 48);
  // Align LatheGeometry UV center (u = 0.5) to face +Z directly (front of chest)
  geom.rotateY(Math.PI);
  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i) * 0.76;

    const h = y / 0.68;
    x += Math.sin(h * Math.PI) * 0.016;
    if (x < 0 && h < 0.5) x *= 1.045;
    if (x > 0 && h > 0.45) x *= 0.97;

    pos.setXYZ(i, x, y, z);
  }
  geom.computeVertexNormals();
  return geom;
}

/** Bright 2-tone cel-shading shader (no muddy dark 3D shadows) */
export function makeBrightCelMaterial(
  map: THREE.Texture | null,
  baseColor: string,
  shadowColor: string,
  highlightColor?: string
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uMap: { value: map },
      uHasMap: { value: map ? 1.0 : 0.0 },
      uBaseColor: { value: new THREE.Color(baseColor) },
      uShadowColor: { value: new THREE.Color(shadowColor) },
      uHighlightColor: { value: new THREE.Color(highlightColor ?? baseColor) },
      uHasHighlight: { value: highlightColor ? 1.0 : 0.0 },
      uLightDir: { value: new THREE.Vector3(-0.55, 0.55, 0.62).normalize() },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vWorldNormal;
      void main() {
        vUv = uv;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      uniform float uHasMap;
      uniform vec3 uBaseColor;
      uniform vec3 uShadowColor;
      uniform vec3 uHighlightColor;
      uniform float uHasHighlight;
      uniform vec3 uLightDir;
      varying vec2 vUv;
      varying vec3 vWorldNormal;

      void main() {
        vec3 n = normalize(vWorldNormal);
        float ndl = dot(n, uLightDir);
        float lit = smoothstep(-0.22, -0.02, ndl);
        vec3 shade = mix(uShadowColor, uBaseColor, lit);

        if (uHasHighlight > 0.5) {
          float hi = smoothstep(0.68, 0.84, ndl);
          shade = mix(shade, uHighlightColor, hi * 0.45);
        }

        if (uHasMap > 0.5) {
          shade *= texture2D(uMap, vUv).rgb;
        }

        gl_FragColor = vec4(shade, 1.0);
      }
    `,
  });
}

/** Hand-drawn calligraphic variable-thickness Inverted Hull outline shader */
export function makeHandDrawnVariableOutlineMaterial(
  baseThickness = 0.021,
  seed = 1.0
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: {
      uBaseThickness: { value: baseThickness },
      uSeed: { value: seed },
      uLightDir: { value: new THREE.Vector3(-0.58, 0.68, 0.45).normalize() },
      uInkDark: { value: new THREE.Color("#211a1d") },
      uInkSoft: { value: new THREE.Color("#3c3135") },
    },
    vertexShader: /* glsl */ `
      uniform float uBaseThickness;
      uniform float uSeed;
      uniform vec3 uLightDir;
      varying float vLit;

      void main() {
        vec3 n = normalize(normal);
        vec3 worldNormal = normalize(mat3(modelMatrix) * n);

        float ndl = dot(worldNormal, uLightDir);
        vLit = clamp(ndl * 0.5 + 0.5, 0.0, 1.0);
        float dirWeight = mix(1.68, 0.42, pow(vLit, 0.85));

        float angle = atan(position.y, position.x);
        float brushWave =
          0.95 +
          0.34 * sin(angle * 2.0 + uSeed * 2.1) +
          0.18 * cos(angle * 3.0 - uSeed * 1.3 + position.z * 3.0);

        float thickness = max(0.006, uBaseThickness * dirWeight * brushWave);
        vec3 displaced = position + n * thickness;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(displaced, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uInkDark;
      uniform vec3 uInkSoft;
      varying float vLit;

      void main() {
        vec3 col = mix(uInkDark, uInkSoft, pow(vLit, 1.15) * 0.65);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

/** Variable-radius hand-drawn 3D tube along a CatmullRomCurve3 */
export function makeVariableTubeGeometry(
  curve: THREE.CatmullRomCurve3,
  tubularSegments: number,
  radialSegments: number,
  baseR: number,
  closed: boolean,
  seed: number,
  variation = 0.26
): THREE.BufferGeometry {
  const g = new THREE.TubeGeometry(curve, tubularSegments, 1.0, radialSegments, closed);
  const pos = g.attributes.position;
  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    const center = curve.getPointAt(t);
    const wave =
      1.0 +
      variation * Math.sin(t * Math.PI * 2.0 + seed) +
      variation * 0.45 * Math.cos(t * Math.PI * 4.0 - seed * 1.7);
    const r = Math.max(baseR * 0.55, baseR * wave);
    for (let j = 0; j <= radialSegments; j++) {
      const idx = i * (radialSegments + 1) + j;
      const vx = pos.getX(idx) - center.x;
      const vy = pos.getY(idx) - center.y;
      const vz = pos.getZ(idx) - center.z;
      pos.setXYZ(idx, center.x + vx * r, center.y + vy * r, center.z + vz * r);
    }
  }
  g.computeVertexNormals();
  return g;
}

/** Draw a variable-pressure hand-inked stroke on a 2D Canvas */
export function drawBrushStroke(
  g: CanvasRenderingContext2D,
  pts: [number, number][],
  baseW: number,
  color = INK_COLOR,
  seed = 1
): void {
  g.strokeStyle = color;
  g.lineCap = "round";
  g.lineJoin = "round";
  for (let i = 0; i < pts.length - 1; i++) {
    const t = i / Math.max(1, pts.length - 2);
    const taper = 0.62 + 0.38 * Math.sin(t * Math.PI);
    const pulse = 1.0 + 0.25 * Math.sin(t * 7.5 + seed * 1.9);
    g.lineWidth = Math.max(1.8, baseW * taper * pulse);
    g.beginPath();
    g.moveTo(pts[i][0], pts[i][1]);
    g.lineTo(pts[i + 1][0], pts[i + 1][1]);
    g.stroke();
  }
}

/** Darken or lighten a hex color by factor (e.g. -0.22 for shadow, +0.2 for highlight) */
export function shiftHexColor(hex: string, amount: number): string {
  const c = new THREE.Color(hex);
  const hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);
  hsl.l = THREE.MathUtils.clamp(hsl.l + amount, 0.06, 0.96);
  c.setHSL(hsl.h, hsl.s, hsl.l);
  return `#${c.getHexString()}`;
}
