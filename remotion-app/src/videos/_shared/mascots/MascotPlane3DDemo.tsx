import React, { useMemo } from "react";
import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { BeanCharacter2D } from "./BeanCharacter2D";
import { Raccoon2D } from "./Raccoon2D";
import { MascotPlane3D } from "./MascotPlane3D";
import { getMascotMotion } from "./helpers";
import { clampCameraLookFor2D, type Vec3 } from "./stage3d";

const createCheckerFloorTexture = (): THREE.CanvasTexture => {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const half = size / 2;
  ctx.fillStyle = "#FAF6EA";
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = "#1FA599";
  ctx.fillRect(0, 0, half, half);
  ctx.fillRect(half, half, half, half);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
};

export const MascotPlane3DDemo: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();

  // Gentle 3D camera orbit inside safe -18°..+25° pitch range
  const t = frame / fps;
  const orbitAngle = (t / 6) * Math.PI * 1.1 - 0.15;
  const camRadius = 5.4;
  const camPos: Vec3 = [
    Math.sin(orbitAngle) * camRadius,
    2.15,
    Math.cos(orbitAngle) * camRadius,
  ];
  const camLook: Vec3 = clampCameraLookFor2D(camPos, [0, 0.95, 0]);
  const sunPos: Vec3 = [-4.2, 5.5, 3.8];

  // Swinging warm orange point light + cool cyan rim light to prove spherical/cylindrical normal maps
  const lampX = Math.sin(t * 1.8) * 2.4;
  const motionA = getMascotMotion(frame, fps, { seed: 5, walking: false });
  const motionB = getMascotMotion(frame, fps, { seed: 19, walking: false });
  const motionR = getMascotMotion(frame, fps, { seed: 31, walking: false });

  const floorTex = useMemo(() => createCheckerFloorTexture(), []);

  return (
    <AbsoluteFill style={{ backgroundColor: "#F6E79B" }}>
      <ThreeCanvas
        shadows="percentage"
        width={width}
        height={height}
        camera={{ fov: 42, position: [camPos[0], camPos[1], camPos[2]], near: 0.1, far: 60 }}
        onCreated={({ camera }) => {
          camera.position.set(camPos[0], camPos[1], camPos[2]);
          camera.lookAt(camLook[0], camLook[1], camLook[2]);
        }}
      >
        <CameraRig camPos={camPos} camLook={camLook} />

        {/* Warm room backdrop */}
        <color attach="background" args={["#F8EBA4"]} />
        <fog attach="fog" args={["#F8EBA4", 12, 28]} />

        {/* Ambient & hemisphere light */}
        <ambientLight intensity={0.45} color="#FFF8EB" />
        <hemisphereLight args={["#FFFDF5", "#6BA59F", 0.55]} />

        {/* Main directional key light casting crisp character cutout shadows */}
        <directionalLight
          position={[sunPos[0], sunPos[1], sunPos[2]]}
          intensity={1.9}
          color="#FFF3D6"
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-camera-left={-6}
          shadow-camera-right={6}
          shadow-camera-top={6}
          shadow-camera-bottom={-6}
          shadow-camera-near={0.5}
          shadow-camera-far={20}
          shadow-radius={4}
          shadow-bias={-0.0005}
        />

        {/* Swinging warm practical point light */}
        <pointLight
          position={[lampX, 1.8, 1.4]}
          intensity={9}
          distance={7}
          decay={1.8}
          color="#FF9B42"
        />

        {/* Cool cyan rim light from the right-back */}
        <pointLight
          position={[2.8, 1.6, -1.2]}
          intensity={7}
          distance={7}
          decay={1.8}
          color="#46E5FF"
        />

        {/* Visual glowing lamp orb showing where the warm PointLight is */}
        <mesh position={[lampX, 1.8, 1.4]}>
          <sphereGeometry args={[0.09, 16, 16]} />
          <meshBasicMaterial color="#FFC370" />
        </mesh>

        {/* Checkered retro floor receiving cutout shadows */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
          <planeGeometry args={[18, 18]} />
          <meshStandardMaterial map={floorTex} roughness={0.78} metalness={0} />
        </mesh>

        {/* Back wall */}
        <mesh position={[0, 3.2, -3.2]} receiveShadow>
          <boxGeometry args={[18, 6.4, 0.25]} />
          <meshStandardMaterial color="#F7E48E" roughness={0.92} />
        </mesh>

        {/* Foreground wooden crate/counter proving REAL 3D depth occlusion */}
        <mesh position={[0.45, 0.42, 0.65]} castShadow receiveShadow>
          <boxGeometry args={[1.55, 0.84, 0.62]} />
          <meshStandardMaterial color="#8B5A36" roughness={0.8} />
        </mesh>
        <mesh position={[0.45, 0.86, 0.65]} castShadow receiveShadow>
          <boxGeometry args={[1.66, 0.08, 0.72]} />
          <meshStandardMaterial color="#FAF5EB" roughness={0.55} />
        </mesh>

        {/* Hero 1: kitchenGuy behind counter (real depth occlusion + spherical/cylindrical lighting!) */}
        <MascotPlane3D
          position={[-0.1, 0, -0.2]}
          facingYaw={0.18}
          camPos={camPos}
          camLook={camLook}
          sunDirWorld={sunPos}
          heightMeters={1.92}
          normalProfile="bean"
          normalStrength={0.9}
        >
          {({ torsoTurn, lightAngle }) => (
            <BeanCharacter2D
              preset="kitchenGuy"
              expression="deadpan"
              blink={motionA.blink}
              armLeft="mug"
              armRight="idle"
              torsoTurn={torsoTurn}
              headFollowRatio={1}
              lightAngle={lightAngle}
              bob={motionA.bob * 0.45}
            />
          )}
        </MascotPlane3D>

        {/* Hero 2: cowboy standing clear on left (full cutout shadow on floor!) */}
        <MascotPlane3D
          position={[-1.45, 0, 0.15]}
          facingYaw={0.3}
          camPos={camPos}
          camLook={camLook}
          sunDirWorld={sunPos}
          heightMeters={1.95}
          normalProfile="bean"
          normalStrength={0.9}
        >
          {({ torsoTurn, lightAngle }) => (
            <BeanCharacter2D
              preset="cowboy"
              expression="deadpan"
              blink={motionB.blink}
              armLeft="idle"
              armRight="hip"
              torsoTurn={torsoTurn}
              headFollowRatio={1}
              lightAngle={lightAngle}
              bob={motionB.bob * 0.4}
            />
          )}
        </MascotPlane3D>

        {/* Mascot 3: earless Raccoon2D peeking near the right side */}
        <MascotPlane3D
          position={[1.72, 0, -0.15]}
          facingYaw={-0.35}
          camPos={camPos}
          camLook={camLook}
          sunDirWorld={sunPos}
          heightMeters={1.38}
          normalProfile="mascot"
          normalStrength={0.85}
        >
          {({ torsoTurn, lightAngle }) => (
            <Raccoon2D
              expression="smug"
              blink={motionR.blink}
              armLeft="mug"
              armRight="wave"
              armRightWave={Math.sin(t * 5) * 12}
              torsoTurn={torsoTurn}
              headFollowRatio={1}
              lightAngle={lightAngle}
              bob={motionR.bob * 0.5}
            />
          )}
        </MascotPlane3D>
      </ThreeCanvas>

      {/* Subtle top badge */}
      <div
        style={{
          position: "absolute",
          top: 18,
          left: 22,
          padding: "8px 16px",
          borderRadius: 10,
          background: "rgba(49, 33, 25, 0.88)",
          color: "#FFFDF5",
          fontFamily: "system-ui, sans-serif",
          fontSize: 15,
          fontWeight: 700,
        }}
      >
        MascotPlane3D — Spherical Head + Cylindrical Torso Normal Lighting + Real Cutout Shadows
      </div>
    </AbsoluteFill>
  );
};

import { useThree } from "@react-three/fiber";

const CameraRig: React.FC<{ camPos: Vec3; camLook: Vec3 }> = ({ camPos, camLook }) => {
  const { camera } = useThree();
  camera.position.set(camPos[0], camPos[1], camPos[2]);
  camera.lookAt(camLook[0], camLook[1], camLook[2]);
  camera.updateMatrixWorld();
  return null;
};
