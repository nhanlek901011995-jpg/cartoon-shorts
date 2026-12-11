import React, { useMemo } from "react";
import * as THREE from "three";
import {
  INK_COLOR,
  evalHeadPoint,
  makeBrightCelMaterial,
  makeHandDrawnVariableOutlineMaterial,
  makeVariableTubeGeometry,
  shiftHexColor,
} from "./core";

export type HairStyle =
  | "cowlick"
  | "short"
  | "bald"
  | "cowboyHat"
  | "beanie"
  | "cap"
  | "highTopFade"
  | "dreadlocks";

export interface HairConfig {
  style?: HairStyle;
  /** Hair color (default warm chestnut #7A4E2D) */
  color?: string;
  /** Hat primary color when style is cowboyHat / beanie / cap */
  hatColor?: string;
  /** Hat band or trim color */
  bandColor?: string;
  /** Optional dyed tip color for dreadlocks (e.g. Ja Morant blonde/gold tips) */
  tipColor?: string;
}



/** Sculpted 3D swept dreadlocks (e.g. Ja Morant) with optional blonde/gold tips & athletic headband */
const Dreadlocks3D: React.FC<{
  color: string;
  tipColor?: string;
  bandColor?: string;
  seed?: number;
}> = ({ color, tipColor, bandColor, seed = 4.2 }) => {
  const { capGeom, capMat, locMat, tipMat, bandMat, outlineMat, strands, bandGeom } = useMemo(() => {
    const cg = makeTightHairCapGeometry(0.32, 0.009);
    const cm = makeBrightCelMaterial(null, shiftHexColor(color, 0.05), shiftHexColor(color, -0.14));
    const lm = makeBrightCelMaterial(null, color, shiftHexColor(color, -0.18));
    const tm = tipColor
      ? makeBrightCelMaterial(null, tipColor, shiftHexColor(tipColor, -0.18))
      : lm;
    const bm = bandColor
      ? makeBrightCelMaterial(null, bandColor, shiftHexColor(bandColor, -0.18))
      : null;
    const om = makeHandDrawnVariableOutlineMaterial(0.014, seed);

    // 14 swept dreadlock strands fanning around crown, temples, sides & back (keeping face clear)
    const count = 14;
    const list: { geom: THREE.BufferGeometry; tipPos: [number, number, number]; tipR: number }[] = [];
    const hasTips = Boolean(tipColor);
    const lengthScale = hasTips ? 1.0 : 0.72; // Longer signature locs in 2019/NBA, shorter twists in 2016

    for (let i = 0; i < count; i++) {
      // Distribute azimuths from left temple through back to right temple, plus 3 swept bangs over top forehead
      const az = ((i / count) * Math.PI * 2) - Math.PI;
      const isFront = Math.abs(az) < 0.72;
      const baseEl = isFront ? 1.08 : 0.88 + (i % 2) * 0.16;
      const p0 = evalHeadPoint(
        Math.cos(baseEl) * Math.sin(az),
        Math.sin(baseEl),
        Math.cos(baseEl) * Math.cos(az),
        0.02
      );
      const outDir = new THREE.Vector3(Math.sin(az), isFront ? 0.42 : 0.25, Math.cos(az)).normalize();
      const sway = (i % 2 === 0 ? 1 : -1) * 0.04;
      const p1 = p0.clone().addScaledVector(outDir, 0.12 * lengthScale).add(new THREE.Vector3(sway, 0.05 * lengthScale, 0));
      const p2 = p1.clone().addScaledVector(outDir, 0.11 * lengthScale).add(new THREE.Vector3(sway * 1.4, (isFront ? -0.02 : -0.15) * lengthScale, 0));
      const p3 = p2.clone().add(new THREE.Vector3(outDir.x * 0.05 * lengthScale, (isFront ? -0.08 : -0.22) * lengthScale, outDir.z * 0.05 * lengthScale));

      const curve = new THREE.CatmullRomCurve3([p0, p1, p2, p3]);
      const rad = isFront ? 0.036 : 0.041;
      const geom = makeVariableTubeGeometry(curve, 14, 10, rad, false, seed + i * 0.7, 0.18);
      list.push({ geom, tipPos: [p3.x, p3.y, p3.z], tipR: rad * 1.05 });
    }

    // Optional tight athletic headband around forehead
    let bg: THREE.BufferGeometry | null = null;
    if (bandColor) {
      const bPts: THREE.Vector3[] = [];
      const bSegs = 40;
      for (let i = 0; i < bSegs; i++) {
        const a = (i / bSegs) * Math.PI * 2;
        const el = 0.56 + 0.05 * Math.cos(a);
        bPts.push(evalHeadPoint(Math.cos(el) * Math.sin(a), Math.sin(el), Math.cos(el) * Math.cos(a), 0.024));
      }
      bg = makeVariableTubeGeometry(new THREE.CatmullRomCurve3(bPts, true), 48, 10, 0.032, true, seed + 9.1, 0.08);
    }

    return { capGeom: cg, capMat: cm, locMat: lm, tipMat: tm, bandMat: bm, outlineMat: om, strands: list, bandGeom: bg };
  }, [color, tipColor, bandColor, seed]);

  return (
    <group>
      <mesh geometry={capGeom} material={capMat} />
      <mesh geometry={capGeom} material={outlineMat} />
      {bandGeom && bandMat && (
        <>
          <mesh geometry={bandGeom} material={bandMat} />
          <mesh geometry={bandGeom} material={outlineMat} />
        </>
      )}
      {strands.map((st, i) => (
        <group key={i}>
          <mesh geometry={st.geom} material={locMat} castShadow />
          <mesh geometry={st.geom} material={outlineMat} />
          <mesh position={st.tipPos} material={tipMat} castShadow>
            <sphereGeometry args={[st.tipR, 10, 10]} />
          </mesh>
          <mesh position={st.tipPos} material={outlineMat}>
            <sphereGeometry args={[st.tipR, 10, 10]} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

/** Sculpted 3D curly high-top fade (e.g. Victor Wembanyama) fitted tightly to evalHeadPoint */
const HighTopFade3D: React.FC<{ color: string; seed?: number }> = ({ color, seed = 2.5 }) => {
  const { capGeom, capMat, curlMat, outlineMat, curls } = useMemo(() => {
    const cg = makeTightHairCapGeometry(0.28, 0.009);
    const cm = makeBrightCelMaterial(null, shiftHexColor(color, 0.06), shiftHexColor(color, -0.14));
    const fm = makeBrightCelMaterial(null, color, shiftHexColor(color, -0.16));
    const om = makeHandDrawnVariableOutlineMaterial(0.014, seed);

    // Deterministic crown of tight rounded curls sitting cleanly on top of evalHeadPoint
    const pts: { pos: [number, number, number]; r: number }[] = [];
    const rings = [
      { el: 1.42, count: 1, r: 0.115 },
      { el: 1.18, count: 6, r: 0.095 },
      { el: 0.96, count: 9, r: 0.082 },
    ];
    let idx = 0;
    for (const ring of rings) {
      for (let i = 0; i < ring.count; i++) {
        const az = (i / ring.count) * Math.PI * 2 + (idx % 2) * 0.28;
        const ux = Math.cos(ring.el) * Math.sin(az);
        const uy = Math.sin(ring.el);
        const uz = Math.cos(ring.el) * Math.cos(az);
        const p = evalHeadPoint(ux, uy, uz, 0.032);
        pts.push({ pos: [p.x, p.y + 0.025, p.z], r: ring.r });
        idx++;
      }
    }
    return { capGeom: cg, capMat: cm, curlMat: fm, outlineMat: om, curls: pts };
  }, [color, seed]);

  return (
    <group>
      <mesh geometry={capGeom} material={capMat} />
      <mesh geometry={capGeom} material={outlineMat} />
      {curls.map((c, i) => (
        <group key={i} position={c.pos}>
          <mesh material={curlMat} castShadow>
            <sphereGeometry args={[c.r, 14, 12]} />
          </mesh>
          <mesh material={outlineMat}>
            <sphereGeometry args={[c.r, 14, 12]} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

/** Tight-fitting 3D hair cap covering top ~27% of the canonical warped head */
function makeTightHairCapGeometry(coverage = 0.37, inflate = 0.011): THREE.BufferGeometry {
  const geom = new THREE.SphereGeometry(1, 56, 28, 0, Math.PI * 2, 0, Math.PI * coverage);
  geom.rotateY(-Math.PI / 2);
  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const ux = pos.getX(i);
    let uy = pos.getY(i);
    const uz = pos.getZ(i);

    const edgeFactor = Math.max(0, 1.0 - (uy - 0.38) / 0.62);
    if (uz > 0) {
      const frontArch = Math.max(0, Math.cos(Math.atan2(Math.abs(ux), uz) * 1.1));
      uy += frontArch * edgeFactor * 0.08;
    }

    const len = Math.hypot(ux, uy, uz) || 1;
    const p = evalHeadPoint(ux / len, uy / len, uz / len, inflate);
    pos.setXYZ(i, p.x, p.y, p.z);
  }
  geom.computeVertexNormals();
  return geom;
}

/** Warm hair texture with highlight bands, subtle part line & variable-width hairline */
function makeHairCapTexture(baseHex: string): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  const g = cv.getContext("2d")!;

  g.fillStyle = baseHex;
  g.fillRect(0, 0, w, h);

  g.lineCap = "round";
  g.strokeStyle = shiftHexColor(baseHex, 0.14);
  g.lineWidth = 22;
  g.beginPath();
  g.moveTo(w * 0.18, h * 0.42);
  g.bezierCurveTo(w * 0.38, h * 0.35, w * 0.62, h * 0.46, w * 0.82, h * 0.38);
  g.stroke();

  g.strokeStyle = shiftHexColor(baseHex, 0.22);
  g.lineWidth = 12;
  g.beginPath();
  g.moveTo(w * 0.28, h * 0.56);
  g.bezierCurveTo(w * 0.45, h * 0.51, w * 0.58, h * 0.59, w * 0.74, h * 0.53);
  g.stroke();

  g.strokeStyle = shiftHexColor(baseHex, -0.16);
  g.lineWidth = 9;
  g.beginPath();
  g.moveTo(w * 0.53, h * 0.06);
  g.quadraticCurveTo(w * 0.54, h * 0.48, w * 0.51, h * 0.92);
  g.stroke();

  // Variable-thickness hand-inked hairline edge
  g.strokeStyle = INK_COLOR;
  for (let x = 0; x < w; x += 16) {
    const t = x / w;
    const lw = 15 + 9 * Math.sin(t * Math.PI * 5.0 + 0.6);
    g.lineWidth = lw;
    g.beginPath();
    g.moveTo(x, h - lw * 0.45);
    g.lineTo(x + 18, h - lw * 0.45);
    g.stroke();
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/** Slim curved cowlick hair tuft */
const SlimCowlick: React.FC<{ color: string; seed?: number }> = ({ color, seed = 4.1 }) => {
  const { geom, mat, outlineMat } = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.01, 0.33, 0.0),
      new THREE.Vector3(-0.005, 0.42, 0.0),
      new THREE.Vector3(0.025, 0.5, 0.0),
      new THREE.Vector3(0.065, 0.54, -0.005),
    ]);
    const segs = 20;
    const radSegs = 12;
    const g = new THREE.TubeGeometry(curve, segs, 1.0, radSegs, false);
    const pos = g.attributes.position;
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const center = curve.getPointAt(t);
      const r = 0.034 * Math.pow(1.0 - t * 0.96, 1.2);
      for (let j = 0; j <= radSegs; j++) {
        const idx = i * (radSegs + 1) + j;
        const vx = pos.getX(idx) - center.x;
        const vy = pos.getY(idx) - center.y;
        const vz = pos.getZ(idx) - center.z;
        pos.setXYZ(idx, center.x + vx * r, center.y + vy * r, center.z + vz * r * 0.72);
      }
    }
    g.computeVertexNormals();
    const m = makeBrightCelMaterial(null, color, shiftHexColor(color, -0.14), shiftHexColor(color, 0.16));
    const om = makeHandDrawnVariableOutlineMaterial(0.012, seed);
    return { geom: g, mat: m, outlineMat: om };
  }, [color, seed]);

  return (
    <group>
      <mesh geometry={geom} material={mat} />
      <mesh geometry={geom} material={outlineMat} />
    </group>
  );
};

/** 3D Cowboy Hat sitting cleanly on top of the canonical head (inspired by short04_0060) */
const CowboyHat3D: React.FC<{ hatColor: string; bandColor: string; seed?: number }> = ({
  hatColor,
  bandColor,
  seed = 3.2,
}) => {
  const { brimGeom, crownGeom, hatMat, bandMat, brimOutline, crownOutline } = useMemo(() => {
    const brim = new THREE.CylinderGeometry(0.62, 0.66, 0.034, 48, 1);
    const bPos = brim.attributes.position;
    for (let i = 0; i < bPos.count; i++) {
      const x = bPos.getX(i);
      const y = bPos.getY(i);
      const z = bPos.getZ(i);
      const sideCurl = Math.pow(Math.abs(x) / 0.66, 2) * 0.065;
      const frontDip = -Math.pow(Math.abs(z) / 0.66, 2) * 0.025;
      bPos.setY(i, y + sideCurl + frontDip);
    }
    brim.computeVertexNormals();

    const crown = new THREE.CylinderGeometry(0.22, 0.31, 0.3, 36, 8);
    const cPos = crown.attributes.position;
    for (let i = 0; i < cPos.count; i++) {
      const x = cPos.getX(i);
      const y = cPos.getY(i);
      const z = cPos.getZ(i);
      if (y > 0.03) {
        const crease = Math.exp(-Math.pow(x / 0.12, 2)) * 0.062 * ((y - 0.03) / 0.12);
        cPos.setY(i, y - crease);
      }
      cPos.setZ(i, z * 1.05);
    }
    crown.computeVertexNormals();

    return {
      brimGeom: brim,
      crownGeom: crown,
      hatMat: makeBrightCelMaterial(null, hatColor, shiftHexColor(hatColor, -0.18), shiftHexColor(hatColor, 0.18)),
      bandMat: makeBrightCelMaterial(null, bandColor, shiftHexColor(bandColor, -0.12)),
      brimOutline: makeHandDrawnVariableOutlineMaterial(0.015, seed),
      crownOutline: makeHandDrawnVariableOutlineMaterial(0.017, seed + 1.4),
    };
  }, [hatColor, bandColor, seed]);

  return (
    <group position={[0, 0.3, 0.01]} rotation={[0.04, 0, 0.02]}>
      <mesh geometry={brimGeom} material={hatMat} castShadow />
      <mesh geometry={brimGeom} material={brimOutline} />

      <mesh geometry={crownGeom} position={[0, 0.165, 0]} material={hatMat} castShadow />
      <mesh geometry={crownGeom} position={[0, 0.165, 0]} material={crownOutline} />

      <mesh position={[0, 0.055, 0]} scale={[1, 1, 1.05]} material={bandMat}>
        <cylinderGeometry args={[0.298, 0.314, 0.068, 36]} />
      </mesh>
    </group>
  );
};

/** Knit Beanie with pom-pom sitting snugly on the warped head (like short05_0060) */
const BeanieHat3D: React.FC<{ hatColor: string; bandColor: string; seed?: number }> = ({
  hatColor,
  bandColor,
  seed = 6.1,
}) => {
  const { domeGeom, domeMat, bandMat, outlineMat } = useMemo(() => {
    const dome = makeTightHairCapGeometry(0.42, 0.022);
    return {
      domeGeom: dome,
      domeMat: makeBrightCelMaterial(null, hatColor, shiftHexColor(hatColor, -0.16), shiftHexColor(hatColor, 0.14)),
      bandMat: makeBrightCelMaterial(null, bandColor, shiftHexColor(bandColor, -0.14)),
      outlineMat: makeHandDrawnVariableOutlineMaterial(0.018, seed),
    };
  }, [hatColor, bandColor, seed]);

  return (
    <group>
      <mesh geometry={domeGeom} material={domeMat} />
      <mesh geometry={domeGeom} material={outlineMat} />
      {/* Top pom-pom */}
      <mesh position={[0, 0.4, 0]} material={bandMat}>
        <sphereGeometry args={[0.075, 18, 16]} />
      </mesh>
      <mesh position={[0, 0.4, 0]} material={outlineMat}>
        <sphereGeometry args={[0.075, 18, 16]} />
      </mesh>
    </group>
  );
};

/** Renders the chosen hair or hat style locked onto the canonical warped head */
export const CharacterHairAndHat: React.FC<{ config?: HairConfig; seed?: number }> = ({
  config = {},
  seed = 2.8,
}) => {
  const {
    style = "cowlick",
    color = "#7A4E2D",
    hatColor = "#C9A26B",
    bandColor = "#4D3222",
  } = config;

  const { hairGeom, hairMat, hairOutline } = useMemo(() => {
    const geom = makeTightHairCapGeometry(0.37, 0.011);
    const tex = makeHairCapTexture(color);
    return {
      hairGeom: geom,
      hairMat: makeBrightCelMaterial(tex, "#FFFFFF", "#D4B8A3"),
      hairOutline: makeHandDrawnVariableOutlineMaterial(0.018, seed),
    };
  }, [color, seed]);

  if (style === "bald") return null;

  if (style === "dreadlocks") {
    return <Dreadlocks3D color={color} tipColor={config?.tipColor} bandColor={config?.bandColor} seed={seed} />;
  }

  if (style === "highTopFade") {
    return <HighTopFade3D color={color} seed={seed} />;
  }

  if (style === "cowboyHat") {
    return <CowboyHat3D hatColor={hatColor} bandColor={bandColor} seed={seed} />;
  }

  if (style === "beanie") {
    return <BeanieHat3D hatColor={hatColor} bandColor={bandColor} seed={seed} />;
  }

  if (style === "cap") {
    return (
      <group>
        <mesh geometry={hairGeom} material={makeBrightCelMaterial(null, hatColor, shiftHexColor(hatColor, -0.18))} />
        <mesh geometry={hairGeom} material={hairOutline} />
        {/* Front visor */}
        <mesh position={[0, 0.16, 0.34]} rotation={[0.16, 0, 0]} scale={[1.1, 0.16, 0.72]}>
          <sphereGeometry args={[0.26, 24, 16]} />
          <meshBasicMaterial color={hatColor} />
        </mesh>
      </group>
    );
  }

  // "cowlick" or "short"
  return (
    <group>
      <mesh geometry={hairGeom} material={hairMat} />
      <mesh geometry={hairGeom} material={hairOutline} />
      {style === "cowlick" && <SlimCowlick color={color} seed={seed + 1.3} />}
    </group>
  );
};

/** 3D Round Thin Glasses projected directly onto evalHeadPoint (zero clipping/floating at all angles) */
export const SurfaceFittedGlasses: React.FC = () => {
  const { leftRing, rightRing, bridge, leftTemple, rightTemple } = useMemo(() => {
    const offset = 0.011;
    const tubeR = 0.0115;

    const makeLensRing = (
      centerAz: number,
      centerEl: number,
      radiusAz: number,
      radiusEl: number,
      seed: number
    ) => {
      const pts: THREE.Vector3[] = [];
      const segs = 36;
      for (let i = 0; i < segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        const wobble = 1.0 + 0.04 * Math.sin(a * 2.0 + seed) + 0.025 * Math.cos(a * 3.0 - seed);
        const az = centerAz + Math.cos(a) * radiusAz * wobble;
        const el = centerEl + Math.sin(a) * radiusEl * wobble;
        const ux = Math.sin(az) * Math.cos(el);
        const uy = Math.sin(el);
        const uz = Math.cos(az) * Math.cos(el);
        pts.push(evalHeadPoint(ux, uy, uz, offset));
      }
      const curve = new THREE.CatmullRomCurve3(pts, true);
      return makeVariableTubeGeometry(curve, 44, 10, tubeR, true, seed, 0.26);
    };

    const makeSurfaceArc = (angles: [number, number][], r: number, seed: number) => {
      const pts = angles.map(([az, el]) => {
        const ux = Math.sin(az) * Math.cos(el);
        const uy = Math.sin(el);
        const uz = Math.cos(az) * Math.cos(el);
        return evalHeadPoint(ux, uy, uz, offset);
      });
      const curve = new THREE.CatmullRomCurve3(pts, false);
      return makeVariableTubeGeometry(curve, 20, 8, r, false, seed, 0.22);
    };

    const eyeAz = 0.21;
    const eyeEl = 0.025;
    const lensRadAz = 0.162;
    const lensRadEl = 0.17;

    return {
      leftRing: makeLensRing(-eyeAz, eyeEl, lensRadAz, lensRadEl, 1.1),
      rightRing: makeLensRing(eyeAz, eyeEl, lensRadAz, lensRadEl, 3.4),
      bridge: makeSurfaceArc(
        [
          [-eyeAz + lensRadAz - 0.01, eyeEl + 0.02],
          [0, eyeEl + 0.03],
          [eyeAz - lensRadAz + 0.01, eyeEl + 0.02],
        ],
        tubeR * 0.95,
        2.2
      ),
      leftTemple: makeSurfaceArc(
        [
          [-eyeAz - lensRadAz + 0.01, eyeEl + 0.03],
          [-0.62, eyeEl + 0.07],
          [-0.95, eyeEl + 0.1],
          [-1.22, eyeEl + 0.11],
        ],
        tubeR * 0.9,
        5.1
      ),
      rightTemple: makeSurfaceArc(
        [
          [eyeAz + lensRadAz - 0.01, eyeEl + 0.03],
          [0.62, eyeEl + 0.07],
          [0.95, eyeEl + 0.1],
          [1.22, eyeEl + 0.11],
        ],
        tubeR * 0.9,
        7.3
      ),
    };
  }, []);

  return (
    <group>
      <mesh geometry={leftRing}><meshBasicMaterial color={INK_COLOR} /></mesh>
      <mesh geometry={rightRing}><meshBasicMaterial color={INK_COLOR} /></mesh>
      <mesh geometry={bridge}><meshBasicMaterial color={INK_COLOR} /></mesh>
      <mesh geometry={leftTemple}><meshBasicMaterial color={INK_COLOR} /></mesh>
      <mesh geometry={rightTemple}><meshBasicMaterial color={INK_COLOR} /></mesh>
    </group>
  );
};
