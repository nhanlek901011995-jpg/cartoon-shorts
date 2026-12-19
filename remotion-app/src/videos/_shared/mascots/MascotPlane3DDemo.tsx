import React, { useMemo } from "react";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { z } from "zod";
import { zColor } from "@remotion/zod-types";
import { BeanCharacter2D } from "./BeanCharacter2D";
import { Raccoon2D } from "./Raccoon2D";
import { CharacterPlane3D } from "./CharacterPlane3D";
import { getMascotMotion } from "./helpers";
import { clampCameraLookFor2D, type Vec3 } from "./stage3d";

export const mascotLightDemoSchema = z.object({
  autoOrbit: z.boolean(),
  camera: z.object({
    yawDeg: z.number().min(-180).max(180).step(1),
    height: z.number().min(0.8).max(3.4).step(0.05),
    distance: z.number().min(2.6).max(8.5).step(0.1),
  }),
  warmLamp: z.object({
    intensity: z.number().min(0).max(30).step(0.5),
    color: zColor(),
    x: z.number().min(-3.5).max(3.5).step(0.1),
    y: z.number().min(0.4).max(3.5).step(0.1),
    z: z.number().min(-2.5).max(3.0).step(0.1),
  }),
  sunLight: z.object({
    intensity: z.number().min(0).max(4).step(0.1),
    x: z.number().min(-6).max(6).step(0.2),
  }),
  cyanRim: z.object({
    intensity: z.number().min(0).max(20).step(0.5),
    color: zColor(),
    x: z.number().min(-3.5).max(3.5).step(0.1),
  }),
  room: z.object({
    ambient: z.number().min(0).max(1.2).step(0.05),
    normalStrength: z.number().min(0).max(1.5).step(0.05),
  }),
});

export type MascotLightDemoProps = z.infer<typeof mascotLightDemoSchema>;

export const MASCOT_LIGHT_DEMO_DEFAULTS: MascotLightDemoProps = {
  autoOrbit: false,
  camera: {
    yawDeg: -10,
    height: 2.15,
    distance: 5.4,
  },
  warmLamp: {
    intensity: 10,
    color: "#FF9B42",
    x: 0.3,
    y: 1.8,
    z: 1.4,
  },
  sunLight: {
    intensity: 1.9,
    x: -4.2,
  },
  cyanRim: {
    intensity: 7,
    color: "#46E5FF",
    x: 2.8,
  },
  room: {
    ambient: 0.45,
    normalStrength: 0.9,
  },
};

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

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

export const MascotPlane3DDemo: React.FC<Partial<MascotLightDemoProps>> = (rawProps) => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();

  const props: MascotLightDemoProps = {
    autoOrbit: rawProps.autoOrbit ?? MASCOT_LIGHT_DEMO_DEFAULTS.autoOrbit,
    camera: { ...MASCOT_LIGHT_DEMO_DEFAULTS.camera, ...rawProps.camera },
    warmLamp: { ...MASCOT_LIGHT_DEMO_DEFAULTS.warmLamp, ...rawProps.warmLamp },
    sunLight: { ...MASCOT_LIGHT_DEMO_DEFAULTS.sunLight, ...rawProps.sunLight },
    cyanRim: { ...MASCOT_LIGHT_DEMO_DEFAULTS.cyanRim, ...rawProps.cyanRim },
    room: { ...MASCOT_LIGHT_DEMO_DEFAULTS.room, ...rawProps.room },
  };

  const t = frame / fps;
  const orbitAngle = props.autoOrbit
    ? (t / 6) * Math.PI * 1.1 - 0.15
    : (props.camera.yawDeg * Math.PI) / 180;
  const camRadius = props.camera.distance;
  const camHeight = props.camera.height;

  const camPos: Vec3 = [
    Math.sin(orbitAngle) * camRadius,
    camHeight,
    Math.cos(orbitAngle) * camRadius,
  ];
  const camLook: Vec3 = clampCameraLookFor2D(camPos, [0, 0.95, 0]);

  const sunPos: Vec3 = [props.sunLight.x, 5.5, 3.8];
  const sunIntensity = props.sunLight.intensity;

  const warmPos: Vec3 = props.autoOrbit
    ? [Math.sin(t * 1.8) * 2.4, props.warmLamp.y, props.warmLamp.z]
    : [props.warmLamp.x, props.warmLamp.y, props.warmLamp.z];
  const warmIntensity = props.warmLamp.intensity;
  const warmColor = props.warmLamp.color;

  const cyanPos: Vec3 = [props.cyanRim.x, 1.6, -1.2];
  const cyanIntensity = props.cyanRim.intensity;
  const cyanColor = props.cyanRim.color;

  const ambientIntensity = props.room.ambient;
  const hemiIntensity = ambientIntensity * (0.55 / 0.45);
  const normalStrength = props.room.normalStrength;

  // Room backdrop darkens cleanly as room.ambient drops so practical bulbs pop
  const roomTone = clamp(ambientIntensity / 0.45, 0.16, 1.15);
  const bgColor = useMemo(() => {
    const base = new THREE.Color("#F8EBA4");
    base.multiplyScalar(roomTone);
    return `#${base.getHexString()}`;
  }, [roomTone]);

  const motionA = getMascotMotion(frame, fps, { seed: 5, walking: false });
  const motionB = getMascotMotion(frame, fps, { seed: 19, walking: false });
  const motionR = getMascotMotion(frame, fps, { seed: 31, walking: false });

  const floorTex = useMemo(() => createCheckerFloorTexture(), []);

  return (
    <AbsoluteFill style={{ backgroundColor: bgColor }}>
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
        <color attach="background" args={[bgColor]} />
        <fog attach="fog" args={[bgColor, 12, 28]} />

        {/* Ambient & hemisphere light */}
        <ambientLight intensity={ambientIntensity} color="#FFF8EB" />
        <hemisphereLight args={["#FFFDF5", "#6BA59F", hemiIntensity]} />

        {/* Main directional key light casting crisp character cutout shadows */}
        <directionalLight
          position={[sunPos[0], sunPos[1], sunPos[2]]}
          intensity={sunIntensity}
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

        {/* Movable warm practical point light (the bulb!) */}
        <pointLight
          position={[warmPos[0], warmPos[1], warmPos[2]]}
          intensity={warmIntensity}
          distance={8}
          decay={1.8}
          color={warmColor}
        />

        {/* Cool cyan rim light from the back */}
        <pointLight
          position={[cyanPos[0], cyanPos[1], cyanPos[2]]}
          intensity={cyanIntensity}
          distance={8}
          decay={1.8}
          color={cyanColor}
        />

        {/* Visual glowing warm light bulb + socket cap */}
        {warmIntensity > 0.05 && (
          <group position={[warmPos[0], warmPos[1], warmPos[2]]}>
            <mesh position={[0, 0.085, 0]}>
              <cylinderGeometry args={[0.036, 0.045, 0.055, 16]} />
              <meshStandardMaterial color="#3A2A22" roughness={0.5} metalness={0.4} />
            </mesh>
            <mesh>
              <sphereGeometry args={[0.075, 20, 20]} />
              <meshBasicMaterial color="#FFF7D6" />
            </mesh>
            <mesh>
              <sphereGeometry args={[0.15, 20, 20]} />
              <meshBasicMaterial
                color={warmColor}
                transparent
                opacity={0.35}
                depthWrite={false}
              />
            </mesh>
          </group>
        )}

        {/* Visual glowing cyan rim light bulb */}
        {cyanIntensity > 0.05 && (
          <group position={[cyanPos[0], cyanPos[1], cyanPos[2]]}>
            <mesh>
              <sphereGeometry args={[0.06, 18, 18]} />
              <meshBasicMaterial color="#D6FBFF" />
            </mesh>
            <mesh>
              <sphereGeometry args={[0.12, 18, 18]} />
              <meshBasicMaterial
                color={cyanColor}
                transparent
                opacity={0.32}
                depthWrite={false}
              />
            </mesh>
          </group>
        )}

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

        {/* Hero 1: kitchenGuy behind counter */}
        <CharacterPlane3D
          position={[-0.1, 0, -0.2]}
          facingYaw={0.18}
          camPos={camPos}
          camLook={camLook}
          sunDirWorld={sunPos}
          heightMeters={1.92}
          normalProfile="bean"
          normalStrength={normalStrength}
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
        </CharacterPlane3D>

        {/* Hero 2: cowboy standing clear on left */}
        <CharacterPlane3D
          position={[-1.45, 0, 0.15]}
          facingYaw={0.3}
          camPos={camPos}
          camLook={camLook}
          sunDirWorld={sunPos}
          heightMeters={1.95}
          normalProfile="bean"
          normalStrength={normalStrength}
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
        </CharacterPlane3D>

        {/* Mascot 3: earless Raccoon2D peeking near the right side */}
        <CharacterPlane3D
          position={[1.72, 0, -0.15]}
          facingYaw={-0.35}
          camPos={camPos}
          camLook={camLook}
          sunDirWorld={sunPos}
          heightMeters={1.38}
          normalProfile="mascot"
          normalStrength={clamp(normalStrength - 0.05, 0, 1.5)}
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
        </CharacterPlane3D>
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
        CharacterPlane3D — Spherical Head + Cylindrical Torso Normal Lighting + Real Cutout Shadows
      </div>
    </AbsoluteFill>
  );
};

const CameraRig: React.FC<{ camPos: Vec3; camLook: Vec3 }> = ({ camPos, camLook }) => {
  const { camera } = useThree();
  camera.position.set(camPos[0], camPos[1], camPos[2]);
  camera.lookAt(camLook[0], camLook[1], camLook[2]);
  camera.updateMatrixWorld();
  return null;
};
