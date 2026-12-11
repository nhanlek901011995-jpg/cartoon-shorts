import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import {
  ToonCharacter3D,
  INK_COLOR,
  makeBrightCelMaterial,
  makeHandDrawnVariableOutlineMaterial,
} from "../../videos/_shared/toon-character";

/** Simple bright studio backdrop for the 3-character shared component showcase */
const StudioShowcaseRoom: React.FC = () => {
  const floorTex = useMemo(() => {
    const size = 512;
    const cv = document.createElement("canvas");
    cv.width = size;
    cv.height = size;
    const g = cv.getContext("2d")!;
    const half = size / 2;

    g.fillStyle = "#f4fafa";
    g.fillRect(0, 0, size, size);
    g.fillStyle = "#1FA398";
    g.fillRect(0, 0, half, half);
    g.fillRect(half, half, half, half);

    g.strokeStyle = "rgba(37, 29, 32, 0.1)";
    g.lineWidth = 3;
    g.strokeRect(0, 0, half, half);
    g.strokeRect(half, 0, half, half);
    g.strokeRect(0, half, half, half);
    g.strokeRect(half, half, half, half);

    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(8, 8);
    return tex;
  }, []);

  const wallMat = useMemo(() => makeBrightCelMaterial(null, "#FBE86C", "#F0D854"), []);
  const trimOutline = useMemo(() => makeHandDrawnVariableOutlineMaterial(0.015, 2.0), []);

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[18, 18]} />
        <meshStandardMaterial map={floorTex} roughness={0.95} />
      </mesh>

      {/* Contact shadows under each of the 3 showcase characters */}
      {[-1.12, 0, 1.12].map((x) => (
        <mesh key={x} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.004, 0.02]}>
          <circleGeometry args={[0.36, 32]} />
          <meshBasicMaterial color="#184244" transparent opacity={0.14} />
        </mesh>
      ))}

      <mesh position={[0, 3.2, -2.2]} material={wallMat}>
        <planeGeometry args={[18, 7]} />
      </mesh>

      <mesh position={[0, 0.1, -2.18]}>
        <boxGeometry args={[18, 0.2, 0.04]} />
        <meshBasicMaterial color="#F7FAFA" />
      </mesh>
      <mesh position={[0, 0.205, -2.15]} material={trimOutline}>
        <boxGeometry args={[18, 0.018, 0.02]} />
      </mesh>
      <mesh position={[0, 0.205, -2.14]}>
        <boxGeometry args={[18, 0.016, 0.01]} />
        <meshBasicMaterial color={INK_COLOR} />
      </mesh>
    </group>
  );
};

/** Showcase: 3 distinct characters built from the exact same <ToonCharacter3D /> component */
export const RickClipsCharTest: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();

  // Frame 0: 3/4 body turn + independent head turns
  // Frame 1: 90° side profile + head tilt/nod
  // Frame 2: 145° back 3/4 turn
  const angleSets = [
    [
      { bodyYaw: 0.55, torsoYaw: 0.12, headYaw: 0.35, headPitch: -0.05, headRoll: 0.04 },
      { bodyYaw: -0.52, torsoYaw: -0.1, headYaw: -0.32, headPitch: -0.08, headRoll: -0.04 },
      { bodyYaw: 0.62, torsoYaw: 0.14, headYaw: -0.45, headPitch: 0.08, headRoll: 0.05 },
    ],
    [
      { bodyYaw: 1.48, torsoYaw: 0.06, headYaw: -0.1, headPitch: 0.1, headRoll: -0.03 },
      { bodyYaw: -1.48, torsoYaw: -0.06, headYaw: 0.12, headPitch: -0.08, headRoll: 0.03 },
      { bodyYaw: 1.5, torsoYaw: 0.05, headYaw: -0.15, headPitch: 0.06, headRoll: -0.02 },
    ],
    [
      { bodyYaw: 2.52, torsoYaw: 0.1, headYaw: 0.3, headPitch: -0.04, headRoll: 0.02 },
      { bodyYaw: -2.52, torsoYaw: -0.1, headYaw: -0.28, headPitch: -0.04, headRoll: -0.02 },
      { bodyYaw: 2.48, torsoYaw: 0.08, headYaw: 0.25, headPitch: 0.05, headRoll: 0.02 },
    ],
  ];
  const poses = angleSets[frame % angleSets.length];

  return (
    <AbsoluteFill style={{ backgroundColor: "#FBE86C" }}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows
        dpr={1}
        camera={{ position: [0, 1.42, 6.6], fov: 36, near: 0.1, far: 50 }}
        onCreated={({ camera }) => {
          camera.lookAt(0, 1.16, 0);
        }}
      >
        <color attach="background" args={["#FBE86C"]} />
        <ambientLight intensity={1.3} color="#ffffff" />
        <directionalLight position={[-2.5, 4.5, 4.2]} intensity={0.9} color="#ffffff" />

        <StudioShowcaseRoom />

        {/* Character 1: Canonical v6 Bored Guy (cowlick + glasses + teal sweater + mug) */}
        <ToonCharacter3D
          position={[-1.12, 0, 0.05]}
          hair={{ style: "cowlick", color: "#7A4E2D" }}
          outfit={{ style: "sweater", primary: "#20B2AA" }}
          face={{ expression: "bored", glasses: true }}
          pose={{ ...poses[0], rightArm: "rest" }}
          prop="mug"
          seed={1.0}
        />

        {/* Character 2: Happy Businessman (short hair + brown suit & yellow tie + grin + raise/wave) */}
        <ToonCharacter3D
          position={[0, 0, 0.12]}
          hair={{ style: "cowlick", color: "#5C3A21" }}
          outfit={{ style: "suit", primary: "#8B5E3C", accent: "#F4C430" }}
          face={{ expression: "happy", blush: true }}
          pose={{ ...poses[1], leftArm: "raise", rightArm: "raise" }}
          seed={2.5}
        />

        {/* Character 3: Shocked Cowboy (3D cowboy hat + mustache + sweat drop + vest + hip pose) */}
        <ToonCharacter3D
          position={[1.12, 0, 0.05]}
          hair={{ style: "cowboyHat", hatColor: "#C99F66", bandColor: "#4D3222" }}
          outfit={{ style: "vest", primary: "#20B2AA", secondary: "#8C5E3C", accent: "#F0B429" }}
          face={{ expression: "shocked", mustache: true, sweatDrop: true }}
          pose={{ ...poses[2], leftArm: "hip", rightArm: "wave" }}
          seed={4.2}
        />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
