import React, { useMemo } from "react";
import * as THREE from "three";
import {
  INK_COLOR,
  makeBrightCelMaterial,
  makeHandDrawnVariableOutlineMaterial,
  makeHeadGeometry,
  makeOrganicCapsuleTorsoGeometry,
  makeVariableTubeGeometry,
  shiftHexColor,
} from "./core";
import { FaceConfig, makeFaceTexture } from "./expressions";
import { OutfitConfig, makeOutfitTexture } from "./outfits";
import { CharacterHairAndHat, HairConfig, SurfaceFittedGlasses } from "./hairAndHats";

export type ArmPose = "rest" | "wave" | "hip" | "holdFront" | "raise" | "dunk" | "offer";
export type PropType = "none" | "mug" | "mic";

export interface CharacterPose {
  bodyYaw?: number;
  torsoYaw?: number;
  headYaw?: number;
  headPitch?: number;
  headRoll?: number;
  leftArm?: ArmPose;
  rightArm?: ArmPose;
  /** Vertical idle breathing bob offset */
  bob?: number;
  /** Forward/back torso lean (radians, positive = lean forward) */
  torsoLean?: number;
  /** Sideways torso sway/tilt (radians) */
  torsoRoll?: number;
  /** Vertical squash-and-stretch factor anchored at feet (1.0 = neutral, <1 = squash, >1 = stretch) */
  squash?: number;
  /** 0..1 continuous basketball dribble pump on right arm (0 = hand up, 1 = pushing ball down) */
  rightArmDribble?: number;
  /** Continuous walk cycle phase in radians; when defined, legs & feet alternate in a natural 3D stride */
  walkPhase?: number;
  /** Stride amplitude multiplier for walkPhase (default 1.0) */
  walkStride?: number;
  /** 0..1 airborne knee tuck for athletic jumps / dunks */
  airTuck?: number;
  /** 0..1 continuous tomahawk dunk arm arc: 0=cocked far back, 0.5=overhead peak, 0.85=slam into rim, 1=follow-through */
  rightArmDunkPhase?: number;
}

export interface LimbScale {
  legLen?: number;
  armLen?: number;
}

export interface CharacterAccessories {
  leftArmSleeve?: string;
  rightWristband?: string;
  legSleeves?: string;
  barefoot?: boolean;
  sneakers?: { color: string; accent: string };
}

export interface ToonCharacter3DProps {
  position?: [number, number, number];
  scale?: number;
  hair?: HairConfig;
  outfit?: OutfitConfig;
  face?: FaceConfig;
  pose?: CharacterPose;
  prop?: PropType;
  /** Optional custom 3D prop attached directly to the left hand tip (zero floating/detachment) */
  leftHandProp?: React.ReactNode;
  /** Optional custom 3D prop attached directly to the right hand tip (zero floating/detachment) */
  rightHandProp?: React.ReactNode;
  limbScale?: LimbScale;
  accessories?: CharacterAccessories;
  /** Deterministic seed for subtle hand-drawn outline variation */
  seed?: number;
}

/** Hand-drawn variable-thickness stick limb */
const HandDrawnStickLimb: React.FC<{
  points: [number, number, number][];
  radius?: number;
  seed?: number;
}> = ({ points, radius = 0.0185, seed = 1.0 }) => {
  const geom = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(
      points.map((p) => new THREE.Vector3(p[0], p[1], p[2]))
    );
    return makeVariableTubeGeometry(curve, 24, 12, radius, false, seed, 0.24);
  }, [points, radius, seed]);

  const startPt = points[0];
  const endPt = points[points.length - 1];

  return (
    <group>
      <mesh geometry={geom} castShadow>
        <meshBasicMaterial color={INK_COLOR} />
      </mesh>
      <mesh position={startPt}>
        <sphereGeometry args={[radius * 0.9, 10, 10]} />
        <meshBasicMaterial color={INK_COLOR} />
      </mesh>
      <mesh position={endPt}>
        <sphereGeometry args={[radius * 0.85, 10, 10]} />
        <meshBasicMaterial color={INK_COLOR} />
      </mesh>
    </group>
  );
};

function getArmPoints(side: "left" | "right", pose: ArmPose): [number, number, number][] {
  const s = side === "left" ? -1 : 1;
  switch (pose) {
    case "holdFront":
      return [
        [s * 0.21, 1.42, 0.02],
        [s * 0.33, 1.18, 0.14],
        [s * 0.18, 1.16, 0.30],
      ];
    case "offer":
      return [
        [s * 0.21, 1.42, 0.02],
        [s * 0.26, 1.30, 0.26],
        [s * 0.14, 1.28, 0.50],
      ];
    case "dunk":
      return [
        [s * 0.21, 1.42, 0.02],
        [s * 0.48, 1.76, 0.18],
        [s * 0.36, 2.16, 0.44],
      ];
    case "wave":
      return [
        [s * 0.21, 1.42, 0.02],
        [s * 0.42, 1.28, 0.06],
        [s * 0.52, 1.54, 0.14],
      ];
    case "raise":
      return [
        [s * 0.21, 1.42, 0.02],
        [s * 0.44, 1.56, 0.08],
        [s * 0.46, 1.88, 0.14],
      ];
    case "hip":
      return [
        [s * 0.21, 1.42, 0.02],
        [s * 0.44, 1.2, 0.04],
        [s * 0.25, 1.0, 0.08],
      ];
    case "rest":
    default:
      return [
        [s * 0.21, 1.42, 0.02],
        [s * 0.34, 1.16, 0.04],
        [s * 0.3, 0.92, 0.08],
      ];
  }
}

function getLegPoints(
  side: "left" | "right",
  hipY: number,
  legLen: number,
  walkPhase?: number,
  walkStride = 1.0,
  airTuck = 0
): {
  hip: [number, number, number];
  knee: [number, number, number];
  ankle: [number, number, number];
  toe: [number, number, number];
} {
  const isLeft = side === "left";
  const hipX = isLeft ? -0.11 : 0.11;
  const kneeX = isLeft ? -0.17 : 0.15;
  const ankleX = isLeft ? -0.24 : 0.19;
  const toeDx = isLeft ? -0.05 : 0.06;

  if (airTuck > 0.01) {
    const t = Math.max(0, Math.min(1, airTuck));
    // Iconic athletic dunk split: lead leg drives knee high forward, trail leg sweeps cleanly back
    const knee: [number, number, number] = isLeft
      ? [kneeX, 0.48 * legLen + 0.24 * t, 0.02 + 0.28 * t]
      : [kneeX, 0.48 * legLen + 0.06 * t, 0.01 - 0.12 * t];
    const ankle: [number, number, number] = isLeft
      ? [ankleX, 0.019 + 0.28 * t, -0.06 * t]
      : [ankleX, 0.019 + 0.14 * t, -0.30 * t];
    const toe: [number, number, number] = [
      ankle[0] + toeDx,
      ankle[1] - 0.03 * t,
      ankle[2] + 0.075,
    ];
    return { hip: [hipX, hipY, 0.0], knee, ankle, toe };
  }

  if (walkPhase !== undefined) {
    const phase = isLeft ? walkPhase : walkPhase + Math.PI;
    const s = Math.sin(phase);
    const lift = Math.max(0, Math.cos(phase));
    const st = walkStride;
    const footZ = s * 0.28 * st;
    const footY = 0.019 + lift * 0.15 * st;
    const kneeZ = 0.02 + s * 0.16 * st + lift * 0.14 * st;
    const kneeY = 0.48 * legLen + lift * 0.09 * st;
    const hip: [number, number, number] = [hipX, hipY, 0.0];
    const knee: [number, number, number] = [kneeX, kneeY, kneeZ];
    const ankle: [number, number, number] = [ankleX, footY, footZ];
    const toe: [number, number, number] = [ankleX + toeDx, footY, footZ + 0.085];
    return { hip, knee, ankle, toe };
  }

  return {
    hip: [hipX, hipY, 0.0],
    knee: [kneeX, 0.48 * legLen, 0.015],
    ankle: [ankleX, 0.019, 0.0],
    toe: [ankleX + toeDx, 0.019, 0.085],
  };
}

const OutlinedCoffeeMug: React.FC<{ seed?: number }> = ({ seed = 7.2 }) => {
  const mugMat = useMemo(() => makeBrightCelMaterial(null, "#FFFFFF", "#DCE3EC"), []);
  const outlineMat = useMemo(() => makeHandDrawnVariableOutlineMaterial(0.015, seed), [seed]);

  return (
    <group position={[-0.08, 1.15, 0.26]} rotation={[0.05, 0.2, 0.04]}>
      <mesh material={mugMat} castShadow>
        <cylinderGeometry args={[0.066, 0.062, 0.14, 24]} />
      </mesh>
      <mesh material={outlineMat}>
        <cylinderGeometry args={[0.066, 0.062, 0.14, 24]} />
      </mesh>
      <mesh position={[0, 0.069, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.056, 20]} />
        <meshBasicMaterial color="#2C1E18" />
      </mesh>
    </group>
  );
};

const OutlinedMicrophone: React.FC<{ seed?: number }> = ({ seed = 8.1 }) => {
  const headMat = useMemo(() => makeBrightCelMaterial(null, "#8B95A3", "#5F6875"), []);
  const outlineMat = useMemo(() => makeHandDrawnVariableOutlineMaterial(0.012, seed), [seed]);

  return (
    <group position={[-0.1, 1.19, 0.26]} rotation={[0.25, 0, -0.35]}>
      <mesh position={[0, -0.05, 0]}>
        <cylinderGeometry args={[0.018, 0.014, 0.16, 14]} />
        <meshBasicMaterial color={INK_COLOR} />
      </mesh>
      <mesh position={[0, 0.05, 0]} material={headMat}>
        <sphereGeometry args={[0.042, 16, 16]} />
      </mesh>
      <mesh position={[0, 0.05, 0]} material={outlineMat}>
        <sphereGeometry args={[0.042, 16, 16]} />
      </mesh>
    </group>
  );
};

/**
 * Canonical 3D Cartoon Character Component (v7 Standard).
 * Locks the hand-warped head, plump capsule torso, bright 2-tone cel shading,
 * calligraphic variable-thickness outlines, hip-pivoted torso, animated 2-leg walk cycle,
 * dunk/offer arm poses, and exact hand-tip prop attachment slots.
 */
export const ToonCharacter3D: React.FC<ToonCharacter3DProps> = ({
  position = [0, 0, 0],
  scale = 1,
  hair = { style: "cowlick", color: "#7A4E2D" },
  outfit = { style: "sweater", primary: "#20B2AA" },
  face = { expression: "bored", glasses: false },
  pose = {},
  prop = "none",
  leftHandProp,
  rightHandProp,
  limbScale = {},
  accessories = {},
  seed = 1.0,
}) => {
  const {
    bodyYaw = 0,
    torsoYaw = 0,
    headYaw = 0,
    headPitch = 0,
    headRoll = -0.02,
    leftArm = prop !== "none" ? "holdFront" : "rest",
    rightArm = "rest",
    bob = 0,
    torsoLean = 0,
    torsoRoll = 0,
    squash = 1.0,
    rightArmDribble,
    walkPhase,
    walkStride = 1.0,
    airTuck = 0,
    rightArmDunkPhase,
  } = pose;

  const headGeom = useMemo(() => makeHeadGeometry(), []);
  const torsoGeom = useMemo(() => makeOrganicCapsuleTorsoGeometry(), []);

  const faceTex = useMemo(
    () => makeFaceTexture(face),
    [face.expression, face.glasses, face.mustache, face.sweatDrop, face.blush, face.mouthOpen, face.skinColor]
  );
  const outfitTex = useMemo(
    () => makeOutfitTexture(outfit),
    [outfit.style, outfit.primary, outfit.secondary, outfit.accent, outfit.jerseyNumber]
  );

  const headShade = face.skinColor && face.skinColor !== "#FFFFFF" ? shiftHexColor(face.skinColor, -0.22) : "#E6ECF5";
  const headMat = useMemo(() => makeBrightCelMaterial(faceTex, "#FFFFFF", headShade), [faceTex, headShade]);
  const torsoMat = useMemo(
    () => makeBrightCelMaterial(outfitTex, "#FFFFFF", "#C6D3DC", "#FFFFFF"),
    [outfitTex]
  );

  const headOutline = useMemo(() => makeHandDrawnVariableOutlineMaterial(0.022, seed + 0.3), [seed]);
  const torsoOutline = useMemo(() => makeHandDrawnVariableOutlineMaterial(0.023, seed + 4.4), [seed]);

  const legLen = limbScale.legLen ?? 1.0;
  const armLen = limbScale.armLen ?? 1.0;
  const legLift = (legLen - 1.0) * 0.96;
  const hipY = 0.96 + bob + legLift;

  const scaleArm = (pts: [number, number, number][]): [number, number, number][] => {
    if (armLen === 1.0) return pts;
    const p0 = pts[0];
    return pts.map((p, idx) =>
      idx === 0
        ? p
        : [p0[0] + (p[0] - p0[0]) * armLen, p0[1] + (p[1] - p0[1]) * armLen, p0[2] + (p[2] - p0[2]) * armLen]
    );
  };
  const leftArmPts = useMemo(() => scaleArm(getArmPoints("left", leftArm)), [leftArm, armLen]);
  const rightArmPts = useMemo(() => {
    if (rightArmDunkPhase !== undefined) {
      const p = Math.max(0, Math.min(1, rightArmDunkPhase));
      const lerp3 = (
        a: [number, number, number],
        b: [number, number, number],
        u: number
      ): [number, number, number] => [
        a[0] + (b[0] - a[0]) * u,
        a[1] + (b[1] - a[1]) * u,
        a[2] + (b[2] - a[2]) * u,
      ];
      // 4-stage explosive tomahawk slam arc: cock-back -> high apex -> rim slam -> follow-through
      const k0: [[number, number, number], [number, number, number]] = [[0.50, 1.74, -0.16], [0.46, 2.26, -0.32]];
      const k1: [[number, number, number], [number, number, number]] = [[0.48, 1.92, 0.14], [0.36, 2.38, 0.24]];
      const k2: [[number, number, number], [number, number, number]] = [[0.46, 1.72, 0.28], [0.28, 2.04, 0.56]];
      const k3: [[number, number, number], [number, number, number]] = [[0.46, 1.50, 0.26], [0.34, 1.64, 0.46]];
      let elbow: [number, number, number];
      let hand: [number, number, number];
      if (p < 0.48) {
        const u = p / 0.48;
        elbow = lerp3(k0[0], k1[0], u);
        hand = lerp3(k0[1], k1[1], u);
      } else if (p < 0.82) {
        const u = (p - 0.48) / 0.34;
        elbow = lerp3(k1[0], k2[0], u);
        hand = lerp3(k1[1], k2[1], u);
      } else {
        const u = (p - 0.82) / 0.18;
        elbow = lerp3(k2[0], k3[0], u);
        hand = lerp3(k2[1], k3[1], u);
      }
      return scaleArm([[0.21, 1.42, 0.02], elbow, hand]);
    }
    if (rightArmDribble !== undefined) {
      const d = Math.max(0, Math.min(1, rightArmDribble));
      const base: [number, number, number][] = [
        [0.21, 1.42, 0.02],
        [0.36, 1.24 - 0.14 * d, 0.12],
        [0.30, 1.14 - 0.34 * d, 0.24],
      ];
      return scaleArm(base);
    }
    return scaleArm(getArmPoints("right", rightArm));
  }, [rightArm, rightArmDribble, rightArmDunkPhase, armLen]);

  const leftLeg = useMemo(
    () => getLegPoints("left", hipY, legLen, walkPhase, walkStride, airTuck),
    [hipY, legLen, walkPhase, walkStride, airTuck]
  );
  const rightLeg = useMemo(
    () => getLegPoints("right", hipY, legLen, walkPhase, walkStride, airTuck),
    [hipY, legLen, walkPhase, walkStride, airTuck]
  );

  const invSq = squash > 0.2 ? 1 / Math.sqrt(squash) : 1;
  return (
    <group
      position={position}
      scale={[scale * invSq, scale * squash, scale * invSq]}
      rotation={[0, bodyYaw, 0]}
    >
      <group position={[0, hipY, 0]} rotation={[torsoLean, torsoYaw, torsoRoll]}>
        <group position={[0, -0.96, 0]}>
          {/* 1. CANONICAL WARPED HEAD + CALLIGRAPHIC OUTLINE + HAIR/HAT + SURFACE-FITTED GLASSES */}
          <group position={[0, 1.77, 0.06]} rotation={[headPitch, headYaw, headRoll]}>
            <mesh geometry={headGeom} material={headMat} castShadow />
            <mesh geometry={headGeom} material={headOutline} />

            <CharacterHairAndHat config={hair} seed={seed + 1.8} />
            {face.glasses && <SurfaceFittedGlasses />}
          </group>

          {/* 2. CANONICAL PLUMP CAPSULE TORSO + CALLIGRAPHIC OUTLINE */}
          <group position={[0, 0.9, -0.01]}>
            <mesh geometry={torsoGeom} material={torsoMat} castShadow />
            <mesh geometry={torsoGeom} material={torsoOutline} />
          </group>

          {/* 3. VARIABLE-THICKNESS HAND-DRAWN ARMS + EXACT HAND-TIP PROP SLOTS */}
          <HandDrawnStickLimb points={leftArmPts} radius={0.018} seed={seed + 0.5} />
          {accessories.leftArmSleeve && (
            <mesh
              position={[
                (leftArmPts[1][0] + leftArmPts[2][0]) * 0.5,
                (leftArmPts[1][1] + leftArmPts[2][1]) * 0.5,
                (leftArmPts[1][2] + leftArmPts[2][2]) * 0.5,
              ]}
            >
              <sphereGeometry args={[0.029, 10, 10]} />
              <meshBasicMaterial color={accessories.leftArmSleeve} />
            </mesh>
          )}
          {prop === "mug" && <OutlinedCoffeeMug seed={seed + 6.2} />}
          {prop === "mic" && <OutlinedMicrophone seed={seed + 7.1} />}
          {leftHandProp && <group position={leftArmPts[2]}>{leftHandProp}</group>}

          <HandDrawnStickLimb points={rightArmPts} radius={0.018} seed={seed + 2.2} />
          {accessories.rightWristband && (
            <mesh
              position={[
                rightArmPts[1][0] + (rightArmPts[2][0] - rightArmPts[1][0]) * 0.78,
                rightArmPts[1][1] + (rightArmPts[2][1] - rightArmPts[1][1]) * 0.78,
                rightArmPts[1][2] + (rightArmPts[2][2] - rightArmPts[1][2]) * 0.78,
              ]}
            >
              <cylinderGeometry args={[0.029, 0.029, 0.055, 12]} />
              <meshBasicMaterial color={accessories.rightWristband} />
            </mesh>
          )}
          {(rightArm === "wave" || rightArm === "raise" || rightArm === "dunk" || rightArm === "offer") && (
            <mesh position={rightArmPts[2]}>
              <sphereGeometry args={[0.025, 12, 12]} />
              <meshBasicMaterial color={INK_COLOR} />
            </mesh>
          )}
          {rightHandProp && <group position={rightArmPts[2]}>{rightHandProp}</group>}
        </group>
      </group>

      {/* 4. ANIMATED STICK LEGS + NATURAL DIAGONAL FEET (supports walkPhase & airTuck) */}
      <HandDrawnStickLimb
        points={[leftLeg.hip, leftLeg.knee, leftLeg.ankle]}
        radius={0.0185}
        seed={seed + 1.4}
      />
      <HandDrawnStickLimb
        points={[leftLeg.ankle, leftLeg.toe]}
        radius={0.017}
        seed={seed + 4.1}
      />

      <HandDrawnStickLimb
        points={[rightLeg.hip, rightLeg.knee, rightLeg.ankle]}
        radius={0.0185}
        seed={seed + 3.8}
      />
      <HandDrawnStickLimb
        points={[rightLeg.ankle, rightLeg.toe]}
        radius={0.017}
        seed={seed + 5.9}
      />
      {accessories.legSleeves &&
        ([leftLeg, rightLeg] as const).map((leg, idx) => {
          const kneeV = new THREE.Vector3(...leg.knee);
          const ankleV = new THREE.Vector3(...leg.ankle);
          const mid = ankleV.clone().lerp(kneeV, 0.5);
          const dir = kneeV.clone().sub(ankleV);
          const len = dir.length() * 0.62;
          const q = new THREE.Quaternion().setFromUnitVectors(
            new THREE.Vector3(0, 1, 0),
            dir.clone().normalize()
          );
          return (
            <mesh key={idx} position={[mid.x, mid.y, mid.z + 0.003]} quaternion={q}>
              <cylinderGeometry args={[0.0265, 0.025, len, 14]} />
              <meshBasicMaterial color={accessories.legSleeves} />
            </mesh>
          );
        })}
      {accessories.barefoot && (
        <>
          {([leftLeg, rightLeg] as const).map((leg, sideIdx) => (
            <group key={sideIdx} position={[leg.toe[0], leg.toe[1] + 0.007, leg.toe[2] - 0.02]}>
              <mesh scale={[1.0, 0.55, 1.55]}>
                <sphereGeometry args={[0.042, 12, 10]} />
                <meshBasicMaterial color={face.skinColor && face.skinColor !== "#FFFFFF" ? face.skinColor : "#D8A47F"} />
              </mesh>
              {[-0.025, 0, 0.025].map((tx, ti) => (
                <mesh key={ti} position={[tx, -0.004, 0.068]}>
                  <sphereGeometry args={[0.014, 8, 8]} />
                  <meshBasicMaterial color={face.skinColor && face.skinColor !== "#FFFFFF" ? face.skinColor : "#D8A47F"} />
                </mesh>
              ))}
            </group>
          ))}
        </>
      )}
      {accessories.sneakers && (
        <>
          {([leftLeg, rightLeg] as const).map((leg, sideIdx) => (
            <group key={sideIdx} position={[leg.toe[0], leg.toe[1] + 0.021, leg.toe[2] - 0.025]}>
              <mesh scale={[1.05, 0.72, 1.75]}>
                <boxGeometry args={[0.085, 0.08, 0.095]} />
                <meshBasicMaterial color={accessories.sneakers!.color} />
              </mesh>
              <mesh position={[0, -0.024, 0.005]} scale={[1.1, 0.25, 1.8]}>
                <boxGeometry args={[0.085, 0.06, 0.095]} />
                <meshBasicMaterial color={accessories.sneakers!.accent} />
              </mesh>
            </group>
          ))}
        </>
      )}
    </group>
  );
};
