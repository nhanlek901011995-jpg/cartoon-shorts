import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { LIGHTS } from "../../videos/bridge/lights";
import { TONE, CHAR, twoTone } from "../../videos/bridge/shade";
import { Pen, INK, exprKey, Outfit, ExprBlend } from "../../videos/bridge/toon";
import { cardShade, CARD_K } from "../../videos/bridge/cardshade";

const SOFT_HERO: Outfit = {
  jacket: "#3a785c",
  pants: "#1d1b22",
  boots: "#1d1a20",
  hat: null, // drawn custom below for soft 3-panel newsboy cap
  moustache: "#241918",
  skin: "#ffffff",
  build: "adult",
};

// Dense horizon grass blades (750 fine blades forming a lush grassy strip at the horizon)
const GRASS = Array.from({ length: 750 }, (_, i) => {
  const s1 = Math.sin(i * 91.7 + 2.3) * 43758.5453;
  const s2 = Math.sin(i * 173.1 + 5.1) * 43758.5453;
  const s3 = Math.sin(i * 257.9 + 1.7) * 43758.5453;
  const r1 = s1 - Math.floor(s1);
  const r2 = s2 - Math.floor(s2);
  const r3 = s3 - Math.floor(s3);
  return {
    x: -5.4 + (i / 749) * 10.8 + (r1 - 0.5) * 0.14,
    z: -2.6 - r2 * 2.8,
    h: 0.16 + r3 * 0.24,
    tilt: (r2 - 0.5) * 0.35,
  };
});

/** Build a soft organic foliage alpha texture so 3D planes cast real dappled leaf-edge shadows */
function makeLeafCanopyTex(): THREE.CanvasTexture {
  const cv = document.createElement("canvas");
  cv.width = 512;
  cv.height = 512;
  const g = cv.getContext("2d")!;
  g.clearRect(0, 0, 512, 512);
  g.fillStyle = "#4d7c3f";
  // Cluster leaves into organic twigs/bunches with sunlit gaps
  for (let c = 0; c < 42; c++) {
    const cs1 = Math.sin(c * 97.3 + 3.1) * 43758.5453;
    const cs2 = Math.sin(c * 181.7 + 7.4) * 43758.5453;
    const cx = 56 + (cs1 - Math.floor(cs1)) * 400;
    const cy = 56 + (cs2 - Math.floor(cs2)) * 400;
    for (let k = 0; k < 6; k++) {
      const idx = c * 6 + k;
      const s1 = Math.sin(idx * 127.1 + 1.3) * 43758.5453;
      const s2 = Math.sin(idx * 269.5 + 4.7) * 43758.5453;
      const s3 = Math.sin(idx * 419.2 + 8.9) * 43758.5453;
      const r1 = s1 - Math.floor(s1);
      const r2 = s2 - Math.floor(s2);
      const r3 = s3 - Math.floor(s3);
      const x = cx + (r1 - 0.5) * 58;
      const y = cy + (r2 - 0.5) * 58;
      const rx = 11 + r3 * 14;
      const ry = 8 + r1 * 10;
      g.save();
      g.translate(x, y);
      g.rotate(r3 * Math.PI * 2);
      g.beginPath();
      g.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Sample a smooth closed Bezier path into polygon points for p.shadedFill / p.inkRing */
function sampleClosed(steps: number, fn: (a: number) => [number, number]): [number, number][] {
  const pts: [number, number][] = [];
  for (let i = 0; i < steps; i++) pts.push(fn((i / steps) * Math.PI * 2));
  return pts;
}

/** Draw the soft, organic character: curved plaid vest + tie, hugging arms + hands, puffy 3-panel newsboy cap, side hair */
function drawSoftHero(p: Pen, expr: ExprBlend, blink: number, yaw: number, f: number) {
  const g = p.g;
  const cx = 300;
  const hipY = 684;
  const sole = 985;

  // 1) Slightly bowed organic legs
  p.stroke([[cx - 34, hipY - 12], [cx - 42, 835], [cx - 38, sole]], 17, INK);
  p.stroke([[cx + 34, hipY - 12], [cx + 42, 835], [cx + 38, sole]], 17, INK);

  // 2) Tailored capsule/vest torso (straighter sides, rounded corners — not a melon oval)
  const tx = cx, ty = 392, tw = 82, th = 150;
  const torsoPts = sampleClosed(64, (a) => {
    const ca = Math.cos(a), sa = Math.sin(a);
    const sx = Math.sign(ca) * Math.pow(Math.abs(ca), 0.56);
    const sy = Math.sign(sa) * Math.pow(Math.abs(sa), 0.68);
    const shoulderTaper = 1 - 0.06 * Math.max(0, -sa);
    return [tx + sx * tw * shoulderTaper, ty + th + sy * th];
  });
  p.gradFill(torsoPts, "#3e8263", "#24523d", -2.35);

  // Soft woven plaid lines + white collar + red tie clipped to torso
  p.clip(torsoPts, () => {
    // White shirt V + red tie at neck
    p.poly([[cx - 28, ty - 2], [cx + 28, ty - 2], [cx + 4, ty + 68]], "#f6f4ee", 3);
    p.poly([[cx - 7, ty + 8], [cx + 7, ty + 8], [cx + 10, ty + 78], [cx, ty + 92], [cx - 10, ty + 78]], "#c64236", 2.5);

    // Finer woven vertical plaid stripes wrapping around tailored torso
    for (let k = -5; k <= 5; k++) {
      const u = k / 5.2 + yaw * 0.35;
      const pts: [number, number][] = [];
      for (let j = 0; j <= 12; j++) {
        const s = j / 12;
        const y = ty + s * (th * 2);
        const belly = Math.sin(s * Math.PI);
        const x = tx + u * tw * (0.9 + 0.12 * belly);
        pts.push([x, y]);
      }
      g.save();
      g.strokeStyle = k % 2 === 0 ? "rgba(225, 244, 230, 0.28)" : "rgba(18, 44, 32, 0.26)";
      g.lineWidth = k % 2 === 0 ? 3.5 : 5;
      g.beginPath();
      pts.forEach(([x, y], idx) => (idx ? g.lineTo(x, y) : g.moveTo(x, y)));
      g.stroke();
      g.restore();
    }
    // Finer woven horizontal plaid stripes
    for (let j = 1; j <= 11; j++) {
      const s = j / 12;
      const y = ty + s * (th * 2);
      g.save();
      g.strokeStyle = j % 2 === 0 ? "rgba(225, 244, 230, 0.26)" : "rgba(18, 44, 32, 0.24)";
      g.lineWidth = j % 2 === 0 ? 3.5 : 4.5;
      g.beginPath();
      g.moveTo(tx - tw * 1.15, y - 7);
      g.quadraticCurveTo(tx, y + 11, tx + tw * 1.15, y - 7);
      g.stroke();
      g.restore();
    }
  });
  p.inkRing(torsoPts, 10, -2.35, 0.4, INK);

  // 3) Soft hugging arms curving forward around the held bomb + visible hands
  g.save();
  g.strokeStyle = INK;
  g.lineCap = "round";
  g.lineWidth = 15;
  // Left arm curving down and inward to cradle the bomb
  g.beginPath();
  g.moveTo(tx - 74, ty + 52);
  g.quadraticCurveTo(tx - 118, ty + 162, tx - 72, ty + 196);
  g.stroke();
  // Right arm curving down and inward to cradle the bomb
  g.beginPath();
  g.moveTo(tx + 74, ty + 52);
  g.quadraticCurveTo(tx + 104, ty + 160, tx + 40, ty + 194);
  g.stroke();
  g.restore();
  // Small rounded hands gripping the lower sides of the bomb
  p.ell(tx - 70, ty + 196, 12, 10, INK, 0);
  p.ell(tx + 38, ty + 194, 12, 10, INK, 0);

  // 4) Soft round head (white) with sleepy-stern expression + curly handlebar moustache
  const hx = cx, hy = 286, rx = 114, ry = 102;
  const headPts = sampleClosed(64, (a) => {
    const ca = Math.cos(a), sa = Math.sin(a);
    const taper = 1 + 0.05 * sa;
    return [hx + ca * rx * taper, hy + sa * ry];
  });
  p.shadedFill(headPts, "#ffffff", "#d8deea", -2.35, rx);
  p.inkRing(headPts, 11, -2.35, 0.4, INK);

  // Prominent spiky brown side hair tufts peeking from under the cap brim
  p.poly([[hx - 114, hy - 56], [hx - 144, hy - 58], [hx - 126, hy - 40], [hx - 140, hy - 26], [hx - 116, hy - 16], [hx - 104, hy - 44]], "#4c3224", 6);
  p.poly([[hx + 114, hy - 56], [hx + 144, hy - 58], [hx + 126, hy - 40], [hx + 140, hy - 26], [hx + 116, hy - 16], [hx + 104, hy - 44]], "#4c3224", 6);

  // Eyes (deadpan half-lidded or blink)
  const fx = hx + yaw * 14, ey = hy - 2;
  for (const side of [-1, 1]) {
    const ex = fx + side * 34;
    if (blink >= 1) {
      p.stroke([[ex - 16, ey], [ex + 16, ey]], 7, INK);
    } else {
      p.ell(ex, ey + 2, 13, 12, INK, 0, 0, 180);
      p.stroke([[ex - 18, ey], [ex + 18, ey]], 7, INK);
    }
    const browLift = expr.to === "stern" ? expr.t * 3 : 0;
    p.stroke([[ex - 17, ey - 18 + (side === -1 ? browLift : -browLift)], [ex + 17, ey - 18 + (side === -1 ? -browLift : browLift)]], 7, INK);
  }

  // Smooth curled handlebar moustache + small oval mouth
  const mx = fx, my = hy + 26;
  g.save();
  g.strokeStyle = "#2b1d18";
  g.lineWidth = 8.5;
  g.lineCap = "round";
  g.lineJoin = "round";
  g.beginPath();
  g.moveTo(mx, my - 2);
  g.bezierCurveTo(mx - 10, my + 8, mx - 24, my + 8, mx - 30, my - 5);
  g.moveTo(mx, my - 2);
  g.bezierCurveTo(mx + 10, my + 8, mx + 24, my + 8, mx + 30, my - 5);
  g.stroke();
  g.restore();
  p.ell(mx, my + 16, 10, 5, "#2b1d18", 0);

  // 5) Soft puffy 3-panel Newsboy / Gatsby cap (smooth rounded Bezier dome, cream center, soft curved brim)
  const capY = hy - 62;
  // Smooth puffy crown silhouette (40 sampled points along rounded superellipse/dome)
  const capCrown: [number, number][] = [];
  for (let i = 0; i <= 32; i++) {
    const s = i / 32; // 0 (left) -> 1 (right)
    const ang = Math.PI * (1 - s); // PI -> 0
    const x = hx + Math.cos(ang) * 140;
    const bulge = Math.sin(ang);
    const y = capY + 6 - Math.pow(bulge, 0.72) * 86;
    capCrown.push([x, y]);
  }
  p.shadedFill(capCrown, "#d85538", "#a83822", -2.35, 135);

  // Smooth cream center panel
  const midPanel: [number, number][] = [];
  for (let i = 0; i <= 16; i++) {
    const s = i / 16;
    const y = capY + 6 - s * 84;
    const w = 52 * Math.cos(s * Math.PI * 0.42);
    midPanel.push([hx - w, y]);
  }
  for (let i = 16; i >= 0; i--) {
    const s = i / 16;
    const y = capY + 6 - s * 84;
    const w = 52 * Math.cos(s * Math.PI * 0.42);
    midPanel.push([hx + w, y]);
  }
  p.shadedFill(midPanel, "#f4efe4", "#d6cfc2", -2.35, 45);
  p.poly(midPanel, null, 5);
  p.poly(capCrown, null, 7);

  // Top button
  p.ell(hx, capY - 82, 10, 6, "#d85538", 4.5);

  // Soft curved brim dipping slightly over forehead + subtle shadow under brim
  const brim: [number, number][] = [];
  for (let i = 0; i <= 20; i++) {
    const s = i / 20;
    const x = hx - 144 + s * 288;
    const arch = Math.sin(s * Math.PI);
    brim.push([x, capY + 1 + arch * 14]);
  }
  for (let i = 20; i >= 0; i--) {
    const s = i / 20;
    const x = hx - 144 + s * 288;
    const arch = Math.sin(s * Math.PI);
    brim.push([x, capY + 14 + arch * 18]);
  }
  // Subtle forehead shadow under the brim
  g.save();
  g.strokeStyle = "rgba(30, 20, 20, 0.22)";
  g.lineWidth = 7;
  g.beginPath();
  for (let i = 2; i <= 18; i++) {
    const [bx, by] = brim[brim.length - 1 - i];
    if (i === 2) g.moveTo(bx, by + 4);
    else g.lineTo(bx, by + 4);
  }
  g.stroke();
  g.restore();

  p.shadedFill(brim, "#d85538", "#a83822", -2.35, 135);
  p.poly(brim, null, 6.5);
  void f;
  void SOFT_HERO;
}

const Scene3s: React.FC = () => {
  const f = useCurrentFrame();
  const { camera, gl } = useThree();

  const res = useMemo(() => {
    const cv = document.createElement("canvas");
    cv.width = 500;
    cv.height = 833;
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    const mat = cardShade(new THREE.MeshLambertMaterial({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide }));
    const dmat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5, side: THREE.DoubleSide });
    const leafTex = makeLeafCanopyTex();
    const leafMat = new THREE.MeshLambertMaterial({ map: leafTex, alphaTest: 0.5, side: THREE.DoubleSide });
    const leafDepth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: leafTex, alphaTest: 0.5, side: THREE.DoubleSide });
    const sandMat = twoTone(new THREE.MeshLambertMaterial({ color: "#d8be98" }));
    const grassMat = twoTone(new THREE.MeshLambertMaterial({ color: "#7aa456" }));
    const benchMat = twoTone(new THREE.MeshLambertMaterial({ color: "#b56e3e" }));
    const bombMat = new THREE.MeshPhongMaterial({ color: "#1c1e24", specular: "#8a92a4", shininess: 48 });
    const bombRimMat = new THREE.MeshPhongMaterial({ color: "#2d303a", specular: "#6a7280", shininess: 35 });
    const brassMat = new THREE.MeshPhongMaterial({ color: "#c8a048", specular: "#ffe8a0", shininess: 58 });
    const fuseMat = new THREE.MeshLambertMaterial({ color: "#e0c898" });
    const sparkMat = new THREE.MeshBasicMaterial({ color: "#1a1a1e" });
    const fuseGeo = new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.16, 0),
        new THREE.Vector3(0.01, 0.22, 0.01),
        new THREE.Vector3(0.045, 0.26, 0.02),
        new THREE.Vector3(0.08, 0.25, 0.02),
      ]),
      14,
      0.01,
      8,
      false
    );
    const cloudMat = new THREE.MeshBasicMaterial({ color: "#eef3fb", transparent: true, opacity: 0.65 });
    return { cv, tex, mat, dmat, leafMat, leafDepth, sandMat, grassMat, benchMat, bombMat, bombRimMat, brassMat, fuseMat, sparkMat, fuseGeo, cloudMat, lastKey: "" };
  }, []);

  const cam = camera as THREE.PerspectiveCamera;
  cam.position.set(0, 1.28, 2.85);
  cam.lookAt(0, 1.24, 0);
  cam.fov = 39;
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();

  const L = LIGHTS.day;
  TONE.uLitCol.value.set(...L.lit);
  TONE.uShadeCol.value.set(...L.shade);
  TONE.uShadeLift.value.set(...L.lift);
  TONE.uLambert.value = L.lambert;
  TONE.uSideK.value = L.sideK;
  TONE.uTerm.value = L.term;
  TONE.uBounce.value.set(0, 0, 0);
  TONE.uSat.value = 1.06;
  CHAR.uCharTint.value.set(...L.charTint);
  CHAR.uCharShade.value = 0.66;
  CHAR.uGrad.value = L.charGrad;
  CHAR.uBodyGrad.value = L.bodyGrad;
  CHAR.uSideTint.value.set(...L.sideTint);
  CARD_K.uPx.value = gl.domElement.height / 1920;

  const t = f / 30;
  const cx = -1.62 + Math.sin(t * 1.5) * 0.08;
  const cz = 1.24 + Math.cos(t * 1.2) * 0.05;
  const yaw = -0.08 + Math.sin(t * 1.0) * 0.05;
  const expr: ExprBlend = f < 30 ? { from: "neutral", to: "neutral", t: 0 } : { from: "neutral", to: "stern", t: Math.min(1, (f - 30) / 22) };
  const blink = f >= 46 && f <= 49 ? 1 : 0;
  const key = `${exprKey(expr)}|${blink}|${Math.round(yaw * 20)}`;
  if (res.lastKey !== key) {
    const g = res.cv.getContext("2d")!;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, 500, 833);
    g.setTransform(500 / 600, 0, 0, 500 / 600, 0, 0);
    drawSoftHero(new Pen(g), expr, blink, yaw, f);
    res.tex.needsUpdate = true;
    res.lastKey = key;
  }

  return (
    <>
      <color attach="background" args={["#b4cae6"]} />
      <hemisphereLight args={["#dcecff", "#b49a78", 0.58]} />
      <directionalLight
        position={[-2.9, 4.4, 2.2]}
        intensity={2.8}
        color="#fff3e0"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-radius={4.8}
        shadow-camera-left={-2.4}
        shadow-camera-right={2.4}
        shadow-camera-top={2.8}
        shadow-camera-bottom={-2.4}
        shadow-camera-near={0.5}
        shadow-camera-far={12}
        shadow-bias={-0.0004}
        shadow-normalBias={0.015}
      />

      {/* Soft background clouds */}
      <mesh position={[-1.4, 2.25, -5.5]} scale={[1.9, 0.9, 1]} material={res.cloudMat}>
        <sphereGeometry args={[0.7, 12, 12]} />
      </mesh>
      <mesh position={[1.4, 1.95, -6.0]} scale={[2.1, 0.95, 1]} material={res.cloudMat}>
        <sphereGeometry args={[0.75, 12, 12]} />
      </mesh>

      {/* Sandy ground & dense horizon grass blades */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={res.sandMat}>
        <planeGeometry args={[24, 24]} />
      </mesh>
      {GRASS.map((gr, i) => (
        <mesh key={i} position={[gr.x, gr.h * 0.5, gr.z]} rotation={[0, 0, gr.tilt]} material={res.grassMat}>
          <coneGeometry args={[0.015, gr.h, 4]} />
        </mesh>
      ))}

      {/* Wooden bench behind the character */}
      <group position={[0.45, 0, -1.1]}>
        <mesh position={[0, 0.52, 0]} castShadow receiveShadow material={res.benchMat}>
          <boxGeometry args={[1.9, 0.08, 0.45]} />
        </mesh>
        <mesh position={[-0.7, 0.26, 0]} castShadow receiveShadow material={res.benchMat}>
          <boxGeometry args={[0.12, 0.52, 0.36]} />
        </mesh>
        <mesh position={[0.7, 0.26, 0]} castShadow receiveShadow material={res.benchMat}>
          <boxGeometry args={[0.12, 0.52, 0.36]} />
        </mesh>
      </group>

      {/* 2 layered alpha-mapped leaf canopy planes tilted toward the sun so leaf shadows are organic, not stretched */}
      <group position={[cx, 3.1, cz]} rotation={[0.45, 0.25, -0.35 + Math.sin(t * 1.8) * 0.03]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} castShadow material={res.leafMat} customDepthMaterial={res.leafDepth}>
          <planeGeometry args={[2.6, 2.6]} />
        </mesh>
        <mesh position={[0.2, 0.18, 0.15]} rotation={[-Math.PI / 2, 0, 0.85]} castShadow material={res.leafMat} customDepthMaterial={res.leafDepth}>
          <planeGeometry args={[2.5, 2.5]} />
        </mesh>
      </group>

      {/* 3D bomb held gently by the curving arms & hands */}
      <group position={[-0.07, 0.99, 0.22]}>
        <mesh castShadow receiveShadow material={res.bombMat}>
          <sphereGeometry args={[0.146, 28, 28]} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow material={res.bombRimMat}>
          <torusGeometry args={[0.145, 0.006, 8, 32]} />
        </mesh>
        <mesh position={[0, 0.145, 0]} castShadow material={res.brassMat}>
          <cylinderGeometry args={[0.04, 0.048, 0.04, 16]} />
        </mesh>
        <mesh position={[0, 0.165, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow material={res.brassMat}>
          <torusGeometry args={[0.042, 0.005, 8, 16]} />
        </mesh>
        <mesh geometry={res.fuseGeo} material={res.fuseMat} castShadow />
        <mesh position={[0.08, 0.25, 0.02]} material={res.sparkMat}>
          <octahedronGeometry args={[0.015, 0]} />
        </mesh>
      </group>

      {/* Character card anchored with soles at y = 0 */}
      <mesh
        position={[0, (1000 * 0.00216) * 0.5, 0]}
        receiveShadow
        material={res.mat}
        customDepthMaterial={res.dmat}
      >
        <planeGeometry args={[600 * 0.00216, 1000 * 0.00216]} />
      </mesh>
    </>
  );
};

export const Test3s: React.FC = () => {
  const { width, height } = useVideoConfig();
  return (
    <AbsoluteFill>
      <ThreeCanvas width={width} height={height} shadows={{ type: THREE.PCFSoftShadowMap }}>
        <Scene3s />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
