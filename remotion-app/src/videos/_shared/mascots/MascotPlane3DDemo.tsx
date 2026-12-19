import React, { useCallback, useMemo, useRef, useState } from "react";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import {
  AbsoluteFill,
  useCurrentFrame,
  useRemotionEnvironment,
  useVideoConfig,
} from "remotion";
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

interface DemoControls {
  camYawDeg: number;
  camHeight: number;
  camRadius: number;
  warmIntensity: number;
  warmX: number;
  warmY: number;
  warmZ: number;
  sunIntensity: number;
  sunX: number;
  cyanIntensity: number;
  cyanX: number;
  ambientIntensity: number;
  normalStrength: number;
}

const DEFAULT_CONTROLS: DemoControls = {
  camYawDeg: -10,
  camHeight: 2.15,
  camRadius: 5.4,
  warmIntensity: 10,
  warmX: 0.3,
  warmY: 1.8,
  warmZ: 1.4,
  sunIntensity: 1.9,
  sunX: -4.2,
  cyanIntensity: 7,
  cyanX: 2.8,
  ambientIntensity: 0.45,
  normalStrength: 0.9,
};

const wrapDeg = (deg: number): number => {
  let d = ((deg + 180) % 360 + 360) % 360 - 180;
  if (d === -180 && deg > 0) d = 180;
  return d;
};

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

interface SliderRowProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit?: string;
  accent?: string;
  onChange: (v: number) => void;
}

const SliderRow: React.FC<SliderRowProps> = ({
  label,
  value,
  min,
  max,
  step,
  unit = "",
  accent = "#FF9B42",
  onChange,
}) => (
  <label
    style={{
      display: "grid",
      gridTemplateColumns: "92px 1fr 44px",
      alignItems: "center",
      gap: 6,
      fontSize: 11,
      lineHeight: 1.2,
    }}
  >
    <span style={{ color: "#EAE0D5", whiteSpace: "nowrap" }}>{label}</span>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(parseFloat(e.target.value))}
      style={{
        width: "100%",
        margin: 0,
        cursor: "pointer",
        accentColor: accent,
      }}
    />
    <span
      style={{
        color: "#FFFDF5",
        textAlign: "right",
        fontVariantNumeric: "tabular-nums",
        fontSize: 10.5,
      }}
    >
      {step >= 1 ? Math.round(value) : value.toFixed(1)}
      {unit}
    </span>
  </label>
);

const SectionTitle: React.FC<{ color: string; children: React.ReactNode }> = ({
  color,
  children,
}) => (
  <div
    style={{
      display: "flex",
      alignItems: "center",
      gap: 6,
      marginTop: 6,
      marginBottom: 2,
      fontSize: 10.5,
      fontWeight: 700,
      letterSpacing: 0.4,
      textTransform: "uppercase",
      color,
    }}
  >
    <span
      style={{
        width: 7,
        height: 7,
        borderRadius: "50%",
        backgroundColor: color,
        display: "inline-block",
      }}
    />
    {children}
  </div>
);

export const MascotPlane3DDemo: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const { isRendering } = useRemotionEnvironment();

  const [autoPlay, setAutoPlay] = useState(false);
  const [panelOpen, setPanelOpen] = useState(true);
  const [controls, setControls] = useState<DemoControls>(DEFAULT_CONTROLS);

  const updateControl = useCallback(
    <K extends keyof DemoControls>(key: K, value: DemoControls[K]) => {
      setAutoPlay(false);
      setControls((prev) => ({ ...prev, [key]: value }));
    },
    []
  );

  const applyPreset = useCallback((patch: Partial<DemoControls>) => {
    setAutoPlay(false);
    setControls((prev) => ({ ...prev, ...patch }));
  }, []);

  const resetAll = useCallback(() => {
    setAutoPlay(false);
    setControls(DEFAULT_CONTROLS);
  }, []);

  // Mouse drag-to-orbit & wheel zoom on viewport (Studio only)
  const dragRef = useRef<{
    active: boolean;
    moved: boolean;
    startX: number;
    startY: number;
    startYaw: number;
    startHeight: number;
  }>({
    active: false,
    moved: false,
    startX: 0,
    startY: 0,
    startYaw: DEFAULT_CONTROLS.camYawDeg,
    startHeight: DEFAULT_CONTROLS.camHeight,
  });

  const handleViewportPointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (isRendering || e.button !== 0) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      dragRef.current = {
        active: true,
        moved: false,
        startX: e.clientX,
        startY: e.clientY,
        startYaw: controls.camYawDeg,
        startHeight: controls.camHeight,
      };
    },
    [isRendering, controls.camYawDeg, controls.camHeight]
  );

  const handleViewportPointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const d = dragRef.current;
      if (!d.active || isRendering) return;
      const dx = e.clientX - d.startX;
      const dy = e.clientY - d.startY;
      if (Math.hypot(dx, dy) > 4) {
        d.moved = true;
      }
      if (!d.moved) return;
      setAutoPlay(false);
      setControls((prev) => ({
        ...prev,
        camYawDeg: wrapDeg(d.startYaw - dx * 0.45),
        camHeight: clamp(d.startHeight + dy * 0.01, 0.8, 3.4),
      }));
    },
    [isRendering]
  );

  const handleViewportPointerUp = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (dragRef.current.active) {
      dragRef.current.active = false;
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore if pointer already released
      }
    }
  }, []);

  const handleViewportClick = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (dragRef.current.moved) {
      e.stopPropagation();
      e.preventDefault();
      dragRef.current.moved = false;
    }
  }, []);

  const handleViewportWheel = useCallback(
    (e: React.WheelEvent<HTMLDivElement>) => {
      if (isRendering) return;
      e.stopPropagation();
      setAutoPlay(false);
      setControls((prev) => ({
        ...prev,
        camRadius: clamp(prev.camRadius + Math.sign(e.deltaY) * 0.35, 2.6, 8.5),
      }));
    },
    [isRendering]
  );

  const stopEvent = useCallback((e: React.SyntheticEvent) => {
    e.stopPropagation();
  }, []);

  // Effective scene values: deterministic when rendering or autoPlay, interactive otherwise
  const t = frame / fps;
  const useAnimated = isRendering || autoPlay;

  const orbitAngle = useAnimated
    ? (t / 6) * Math.PI * 1.1 - 0.15
    : (controls.camYawDeg * Math.PI) / 180;
  const camRadius = useAnimated ? 5.4 : controls.camRadius;
  const camHeight = useAnimated ? 2.15 : controls.camHeight;

  const camPos: Vec3 = [
    Math.sin(orbitAngle) * camRadius,
    camHeight,
    Math.cos(orbitAngle) * camRadius,
  ];
  const camLook: Vec3 = clampCameraLookFor2D(camPos, [0, 0.95, 0]);

  const sunX = useAnimated ? -4.2 : controls.sunX;
  const sunIntensity = useAnimated ? 1.9 : controls.sunIntensity;
  const sunPos: Vec3 = [sunX, 5.5, 3.8];

  const warmPos: Vec3 = useAnimated
    ? [Math.sin(t * 1.8) * 2.4, 1.8, 1.4]
    : [controls.warmX, controls.warmY, controls.warmZ];
  const warmIntensity = useAnimated ? 9 : controls.warmIntensity;

  const cyanPos: Vec3 = useAnimated ? [2.8, 1.6, -1.2] : [controls.cyanX, 1.6, -1.2];
  const cyanIntensity = useAnimated ? 7 : controls.cyanIntensity;

  const ambientIntensity = useAnimated ? 0.45 : controls.ambientIntensity;
  const hemiIntensity = ambientIntensity * (0.55 / 0.45);
  const normalStrength = useAnimated ? 0.9 : controls.normalStrength;

  // Background tint darkens softly when ambient drops so dark-room lighting pops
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

  const btnStyle = (active = false): React.CSSProperties => ({
    padding: "4px 8px",
    borderRadius: 6,
    border: active ? "1px solid #FF9B42" : "1px solid rgba(255,253,245,0.2)",
    background: active ? "#FF9B42" : "rgba(255,253,245,0.08)",
    color: active ? "#2B1B12" : "#FFFDF5",
    fontSize: 10.5,
    fontWeight: 700,
    cursor: "pointer",
    whiteSpace: "nowrap",
  });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: bgColor,
        cursor: isRendering ? "default" : "grab",
        userSelect: "none",
      }}
      onPointerDown={handleViewportPointerDown}
      onPointerMove={handleViewportPointerMove}
      onPointerUp={handleViewportPointerUp}
      onPointerCancel={handleViewportPointerUp}
      onClick={handleViewportClick}
      onWheel={handleViewportWheel}
    >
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

        {/* Warm room backdrop (darkens when lowering room ambience) */}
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
          color="#FF9B42"
        />

        {/* Cool cyan rim light from the back */}
        <pointLight
          position={[cyanPos[0], cyanPos[1], cyanPos[2]]}
          intensity={cyanIntensity}
          distance={8}
          decay={1.8}
          color="#46E5FF"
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
                color="#FF9B42"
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
                color="#46E5FF"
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
        <MascotPlane3D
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
        </MascotPlane3D>

        {/* Hero 2: cowboy standing clear on left */}
        <MascotPlane3D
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
          pointerEvents: "none",
        }}
      >
        MascotPlane3D — Spherical Head + Cylindrical Torso Normal Lighting + Real Cutout Shadows
      </div>

      {/* Interactive control panel (Studio preview ONLY, hidden during headless render) */}
      {!isRendering && (
        <div
          onClick={stopEvent}
          onMouseDown={stopEvent}
          onPointerDown={stopEvent}
          onPointerMove={stopEvent}
          onWheel={stopEvent}
          style={{
            position: "absolute",
            top: 18,
            right: 18,
            width: panelOpen ? 286 : "auto",
            padding: panelOpen ? "10px 12px" : "6px 10px",
            borderRadius: 12,
            background: "rgba(35, 24, 18, 0.90)",
            backdropFilter: "blur(8px)",
            border: "1px solid rgba(255, 243, 214, 0.16)",
            color: "#FFFDF5",
            fontFamily: "system-ui, sans-serif",
            boxShadow: "0 10px 28px rgba(0, 0, 0, 0.32)",
            cursor: "default",
            display: "flex",
            flexDirection: "column",
            gap: 5,
            maxHeight: "calc(100% - 36px)",
            overflowY: "auto",
          }}
        >
          {/* Header buttons */}
          <div style={{ display: "flex", alignItems: "center", gap: 5, flexWrap: "wrap" }}>
            <button
              type="button"
              style={btnStyle(!autoPlay)}
              onClick={() => setAutoPlay((v) => !v)}
            >
              {autoPlay ? "Tự xoay" : "Tự điều khiển"}
            </button>
            <button type="button" style={btnStyle(false)} onClick={resetAll}>
              Reset
            </button>
            <button
              type="button"
              style={{ ...btnStyle(false), marginLeft: "auto" }}
              onClick={() => setPanelOpen((v) => !v)}
            >
              {panelOpen ? "Thu gọn" : "Mở bảng"}
            </button>
          </div>

          {panelOpen && (
            <>
              {/* Quick presets */}
              <div style={{ display: "flex", gap: 5, marginTop: 2 }}>
                <button
                  type="button"
                  style={{ ...btnStyle(false), flex: 1 }}
                  onClick={() =>
                    applyPreset({
                      ambientIntensity: 0.45,
                      sunIntensity: 1.9,
                      warmIntensity: 10,
                      cyanIntensity: 7,
                    })
                  }
                >
                  Ban ngày
                </button>
                <button
                  type="button"
                  style={{ ...btnStyle(false), flex: 1 }}
                  onClick={() =>
                    applyPreset({
                      ambientIntensity: 0.06,
                      sunIntensity: 0.2,
                      warmIntensity: 18,
                      cyanIntensity: 4,
                      warmX: 0.6,
                      warmY: 1.6,
                      warmZ: 1.3,
                    })
                  }
                >
                  Phòng tối
                </button>
                <button
                  type="button"
                  style={{ ...btnStyle(false), flex: 1 }}
                  onClick={() =>
                    applyPreset({
                      ambientIntensity: 0.1,
                      sunIntensity: 0.4,
                      warmIntensity: 18,
                      cyanIntensity: 15,
                      warmX: -1.4,
                      cyanX: 1.8,
                    })
                  }
                >
                  Sân khấu
                </button>
              </div>

              {/* Camera */}
              <SectionTitle color="#F8EBA4">Camera</SectionTitle>
              <SliderRow
                label="Xoay ngang"
                value={useAnimated ? (orbitAngle * 180) / Math.PI : controls.camYawDeg}
                min={-180}
                max={180}
                step={1}
                unit="°"
                accent="#F8EBA4"
                onChange={(v) => updateControl("camYawDeg", v)}
              />
              <SliderRow
                label="Độ cao"
                value={camHeight}
                min={0.8}
                max={3.4}
                step={0.05}
                unit="m"
                accent="#F8EBA4"
                onChange={(v) => updateControl("camHeight", v)}
              />
              <SliderRow
                label="Khoảng cách"
                value={camRadius}
                min={2.6}
                max={8.5}
                step={0.1}
                unit="m"
                accent="#F8EBA4"
                onChange={(v) => updateControl("camRadius", v)}
              />

              {/* Warm bulb */}
              <SectionTitle color="#FF9B42">Bóng đèn cam</SectionTitle>
              <SliderRow
                label="Độ sáng"
                value={warmIntensity}
                min={0}
                max={25}
                step={0.5}
                accent="#FF9B42"
                onChange={(v) => updateControl("warmIntensity", v)}
              />
              <SliderRow
                label="Trái/Phải (X)"
                value={warmPos[0]}
                min={-3.5}
                max={3.5}
                step={0.1}
                accent="#FF9B42"
                onChange={(v) => updateControl("warmX", v)}
              />
              <SliderRow
                label="Cao/Thấp (Y)"
                value={warmPos[1]}
                min={0.4}
                max={3.5}
                step={0.1}
                accent="#FF9B42"
                onChange={(v) => updateControl("warmY", v)}
              />
              <SliderRow
                label="Trước/Sau (Z)"
                value={warmPos[2]}
                min={-2.5}
                max={3.0}
                step={0.1}
                accent="#FF9B42"
                onChange={(v) => updateControl("warmZ", v)}
              />

              {/* Key directional sun */}
              <SectionTitle color="#FFF3D6">Đèn chính (Bóng đổ)</SectionTitle>
              <SliderRow
                label="Độ sáng"
                value={sunIntensity}
                min={0}
                max={4.0}
                step={0.1}
                accent="#FFF3D6"
                onChange={(v) => updateControl("sunIntensity", v)}
              />
              <SliderRow
                label="Hướng đèn (X)"
                value={sunX}
                min={-6}
                max={6}
                step={0.2}
                accent="#FFF3D6"
                onChange={(v) => updateControl("sunX", v)}
              />

              {/* Cyan rim light */}
              <SectionTitle color="#46E5FF">Đèn xanh (Viền)</SectionTitle>
              <SliderRow
                label="Độ sáng"
                value={cyanIntensity}
                min={0}
                max={18}
                step={0.5}
                accent="#46E5FF"
                onChange={(v) => updateControl("cyanIntensity", v)}
              />
              <SliderRow
                label="Trái/Phải (X)"
                value={cyanPos[0]}
                min={-3.5}
                max={3.5}
                step={0.1}
                accent="#46E5FF"
                onChange={(v) => updateControl("cyanX", v)}
              />

              {/* Room ambience & 3D volume */}
              <SectionTitle color="#A7F3D0">Phòng & Khối 3D</SectionTitle>
              <SliderRow
                label="Sáng nền phòng"
                value={ambientIntensity}
                min={0}
                max={1.2}
                step={0.02}
                accent="#A7F3D0"
                onChange={(v) => updateControl("ambientIntensity", v)}
              />
              <SliderRow
                label="Độ nổi khối 3D"
                value={normalStrength}
                min={0}
                max={1.5}
                step={0.05}
                accent="#A7F3D0"
                onChange={(v) => updateControl("normalStrength", v)}
              />

              <div
                style={{
                  marginTop: 4,
                  paddingTop: 5,
                  borderTop: "1px solid rgba(255,243,214,0.12)",
                  fontSize: 10,
                  color: "#CFC3B6",
                  textAlign: "center",
                }}
              >
                Kéo chuột lên màn hình để xoay camera · Cuộn để zoom
              </div>
            </>
          )}
        </div>
      )}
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
