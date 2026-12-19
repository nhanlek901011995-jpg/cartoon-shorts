import React, { useCallback, useRef, useState } from "react";
import { Player } from "@remotion/player";
import {
  MASCOT_LIGHT_DEMO_DEFAULTS,
  MascotPlane3DDemo,
  type MascotLightDemoProps,
} from "../videos/_shared/mascots/MascotPlane3DDemo";

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
const wrapDeg = (deg: number) => {
  let d = (((deg + 180) % 360) + 360) % 360 - 180;
  if (d === -180 && deg > 0) d = 180;
  return Math.round(d);
};

interface SliderControlProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit?: string;
  onChange: (v: number) => void;
}

const SliderControl: React.FC<SliderControlProps> = ({
  label,
  value,
  min,
  max,
  step,
  unit = "",
  onChange,
}) => {
  const pct = clamp(((value - min) / (max - min)) * 100, 0, 100);
  const formatted = step >= 1 ? String(Math.round(value)) : value.toFixed(step < 0.1 ? 2 : 1);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 7, padding: "4px 0" }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          fontSize: 12.5,
        }}
      >
        <span style={{ color: "#D4D8E1" }}>{label}</span>
        <span
          style={{
            color: "#60A5FA",
            fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
            fontSize: 12,
            fontVariantNumeric: "tabular-nums",
          }}
        >
          {formatted}
          {unit}
        </span>
      </div>
      <input
        type="range"
        className="pg-range"
        min={min}
        max={max}
        step={step}
        value={value}
        style={{ ["--pct" as string]: `${pct}%` }}
        onChange={(e) => onChange(parseFloat(e.target.value))}
      />
    </div>
  );
};

interface ToggleControlProps {
  label: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}

const ToggleControl: React.FC<ToggleControlProps> = ({ label, checked, onChange }) => (
  <div
    style={{
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      padding: "6px 0",
    }}
  >
    <span style={{ fontSize: 12.5, color: "#D4D8E1" }}>{label}</span>
    <button
      type="button"
      className="pg-switch"
      role="switch"
      aria-checked={checked}
      data-checked={checked ? "true" : "false"}
      onClick={() => onChange(!checked)}
    >
      <span className="pg-switch-knob" />
    </button>
  </div>
);

interface ColorControlProps {
  label: string;
  value: string;
  onChange: (hex: string) => void;
}

const ColorControl: React.FC<ColorControlProps> = ({ label, value, onChange }) => (
  <div
    style={{
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      padding: "4px 0",
    }}
  >
    <span style={{ fontSize: 12.5, color: "#D4D8E1" }}>{label}</span>
    <label
      style={{
        display: "flex",
        alignItems: "center",
        gap: 8,
        cursor: "pointer",
        fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
        fontSize: 12,
        color: "#A7B0C0",
      }}
    >
      <span>{value.toUpperCase()}</span>
      <input
        type="color"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        style={{
          width: 28,
          height: 22,
          padding: 0,
          border: "1px solid #383E4C",
          borderRadius: 5,
          background: "transparent",
          cursor: "pointer",
        }}
      />
    </label>
  </div>
);

const SectionHeading: React.FC<{ dotColor: string; title: string }> = ({ dotColor, title }) => (
  <div
    style={{
      display: "flex",
      alignItems: "center",
      gap: 7,
      marginTop: 14,
      marginBottom: 4,
      paddingTop: 10,
      borderTop: "1px solid #242934",
      fontSize: 11,
      fontWeight: 700,
      letterSpacing: 0.6,
      textTransform: "uppercase",
      color: "#9AA4B6",
    }}
  >
    <span
      style={{
        width: 8,
        height: 8,
        borderRadius: "50%",
        backgroundColor: dotColor,
        display: "inline-block",
      }}
    />
    {title}
  </div>
);

export const LightPlayground: React.FC = () => {
  const [props, setProps] = useState<MascotLightDemoProps>(MASCOT_LIGHT_DEMO_DEFAULTS);

  const updateCamera = useCallback(
    (patch: Partial<MascotLightDemoProps["camera"]>) => {
      setProps((prev) => ({
        ...prev,
        autoOrbit: false,
        camera: { ...prev.camera, ...patch },
      }));
    },
    []
  );

  const updateWarmLamp = useCallback(
    (patch: Partial<MascotLightDemoProps["warmLamp"]>) => {
      setProps((prev) => ({
        ...prev,
        autoOrbit: false,
        warmLamp: { ...prev.warmLamp, ...patch },
      }));
    },
    []
  );

  const updateSun = useCallback((patch: Partial<MascotLightDemoProps["sunLight"]>) => {
    setProps((prev) => ({
      ...prev,
      sunLight: { ...prev.sunLight, ...patch },
    }));
  }, []);

  const updateCyan = useCallback((patch: Partial<MascotLightDemoProps["cyanRim"]>) => {
    setProps((prev) => ({
      ...prev,
      cyanRim: { ...prev.cyanRim, ...patch },
    }));
  }, []);

  const updateRoom = useCallback((patch: Partial<MascotLightDemoProps["room"]>) => {
    setProps((prev) => ({
      ...prev,
      room: { ...prev.room, ...patch },
    }));
  }, []);

  const applyPreset = useCallback((next: Partial<MascotLightDemoProps>) => {
    setProps((prev) => ({
      ...prev,
      autoOrbit: false,
      camera: { ...prev.camera, ...next.camera },
      warmLamp: { ...prev.warmLamp, ...next.warmLamp },
      sunLight: { ...prev.sunLight, ...next.sunLight },
      cyanRim: { ...prev.cyanRim, ...next.cyanRim },
      room: { ...prev.room, ...next.room },
    }));
  }, []);

  // Mouse drag-to-orbit & wheel zoom on viewport
  const dragRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    startYaw: number;
    startHeight: number;
  }>({
    active: false,
    startX: 0,
    startY: 0,
    startYaw: MASCOT_LIGHT_DEMO_DEFAULTS.camera.yawDeg,
    startHeight: MASCOT_LIGHT_DEMO_DEFAULTS.camera.height,
  });

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.button !== 0) return;
      // Do not hijack clicks on the player control bar at the bottom
      const rect = e.currentTarget.getBoundingClientRect();
      if (e.clientY > rect.bottom - 52) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      dragRef.current = {
        active: true,
        startX: e.clientX,
        startY: e.clientY,
        startYaw: props.camera.yawDeg,
        startHeight: props.camera.height,
      };
    },
    [props.camera.yawDeg, props.camera.height]
  );

  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d.active) return;
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    setProps((prev) => ({
      ...prev,
      autoOrbit: false,
      camera: {
        ...prev.camera,
        yawDeg: wrapDeg(d.startYaw - dx * 0.45),
        height: Math.round(clamp(d.startHeight + dy * 0.01, 0.8, 3.4) * 20) / 20,
      },
    }));
  }, []);

  const handlePointerUp = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (dragRef.current.active) {
      dragRef.current.active = false;
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    }
  }, []);

  const handleWheel = useCallback((e: React.WheelEvent<HTMLDivElement>) => {
    setProps((prev) => ({
      ...prev,
      autoOrbit: false,
      camera: {
        ...prev.camera,
        distance: Math.round(clamp(prev.camera.distance + Math.sign(e.deltaY) * 0.3, 2.6, 8.5) * 10) / 10,
      },
    }));
  }, []);

  const presetBtnStyle: React.CSSProperties = {
    flex: 1,
    padding: "7px 8px",
    borderRadius: 7,
    border: "1px solid #2F3644",
    background: "#202530",
    color: "#E5E9F0",
    fontSize: 12,
    fontWeight: 600,
    cursor: "pointer",
  };

  return (
    <div
      style={{
        display: "flex",
        width: "100vw",
        height: "100vh",
        overflow: "hidden",
        background: "#0f1115",
      }}
    >
      {/* Left pane: Live 3D Player */}
      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          padding: 20,
          gap: 10,
          minWidth: 0,
        }}
      >
        <div
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onWheel={handleWheel}
          style={{
            width: "100%",
            maxWidth: 1280,
            aspectRatio: "16 / 9",
            maxHeight: "calc(100vh - 68px)",
            borderRadius: 12,
            overflow: "hidden",
            boxShadow: "0 18px 50px rgba(0, 0, 0, 0.55)",
            border: "1px solid #232833",
            cursor: "grab",
            userSelect: "none",
          }}
        >
          <Player
            component={MascotPlane3DDemo}
            inputProps={props}
            durationInFrames={180}
            compositionWidth={1280}
            compositionHeight={720}
            fps={30}
            loop
            controls
            style={{ width: "100%", height: "100%" }}
          />
        </div>
        <div style={{ fontSize: 12, color: "#8C95A6" }}>
          Kéo chuột trực tiếp lên màn hình để xoay camera · Cuộn chuột để zoom · Kéo thanh trượt xanh bên phải để test đèn &amp; góc nhìn
        </div>
      </div>

      {/* Right sidebar: Blue horizontal slider Props panel */}
      <aside
        className="pg-sidebar"
        style={{
          width: 340,
          flexShrink: 0,
          height: "100vh",
          overflowY: "auto",
          background: "#16181d",
          borderLeft: "1px solid #262a33",
          padding: "0 18px 24px",
        }}
      >
        {/* Top Props tab header */}
        <div
          style={{
            position: "sticky",
            top: 0,
            zIndex: 10,
            background: "#16181d",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "14px 0 0",
            marginBottom: 12,
            borderBottom: "1px solid #262a33",
          }}
        >
          <div
            style={{
              fontSize: 13.5,
              fontWeight: 600,
              color: "#60A5FA",
              paddingBottom: 10,
              borderBottom: "2px solid #2B82F6",
            }}
          >
            Props
          </div>
          <button
            type="button"
            onClick={() => setProps(MASCOT_LIGHT_DEMO_DEFAULTS)}
            style={{
              marginBottom: 8,
              padding: "4px 10px",
              borderRadius: 6,
              border: "1px solid #303645",
              background: "#1E222B",
              color: "#C9D1DF",
              fontSize: 11.5,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Reset
          </button>
        </div>

        {/* Preset buttons */}
        <div style={{ display: "flex", gap: 7, marginBottom: 10 }}>
          <button
            type="button"
            style={presetBtnStyle}
            onClick={() =>
              applyPreset({
                room: { ...props.room, ambient: 0.45 },
                sunLight: { ...props.sunLight, intensity: 1.9 },
                warmLamp: { ...props.warmLamp, intensity: 10, x: 0.3, y: 1.8, z: 1.4 },
                cyanRim: { ...props.cyanRim, intensity: 7, x: 2.8 },
              })
            }
          >
            Ban ngày
          </button>
          <button
            type="button"
            style={{
              ...presetBtnStyle,
              borderColor: "#2B82F6",
              background: "rgba(43, 130, 246, 0.16)",
              color: "#93C5FD",
            }}
            onClick={() =>
              applyPreset({
                room: { ...props.room, ambient: 0.05 },
                sunLight: { ...props.sunLight, intensity: 0.2 },
                warmLamp: { ...props.warmLamp, intensity: 18, x: 0.6, y: 1.6, z: 1.3 },
                cyanRim: { ...props.cyanRim, intensity: 4 },
              })
            }
          >
            Phòng tối
          </button>
          <button
            type="button"
            style={presetBtnStyle}
            onClick={() =>
              applyPreset({
                room: { ...props.room, ambient: 0.1 },
                sunLight: { ...props.sunLight, intensity: 0.4 },
                warmLamp: { ...props.warmLamp, intensity: 18, x: -1.4, y: 1.7, z: 1.3 },
                cyanRim: { ...props.cyanRim, intensity: 15, x: 1.8 },
              })
            }
          >
            Sân khấu
          </button>
        </div>

        {/* Auto-orbit toggle */}
        <ToggleControl
          label="Tự xoay camera & đèn"
          checked={props.autoOrbit}
          onChange={(next) => setProps((prev) => ({ ...prev, autoOrbit: next }))}
        />

        {/* Camera */}
        <SectionHeading dotColor="#F8EBA4" title="Camera" />
        <SliderControl
          label="Camera xoay ngang"
          value={props.camera.yawDeg}
          min={-180}
          max={180}
          step={1}
          unit="°"
          onChange={(v) => updateCamera({ yawDeg: v })}
        />
        <SliderControl
          label="Camera độ cao"
          value={props.camera.height}
          min={0.8}
          max={3.4}
          step={0.05}
          unit="m"
          onChange={(v) => updateCamera({ height: v })}
        />
        <SliderControl
          label="Camera khoảng cách"
          value={props.camera.distance}
          min={2.6}
          max={8.5}
          step={0.1}
          unit="m"
          onChange={(v) => updateCamera({ distance: v })}
        />

        {/* Warm Lamp */}
        <SectionHeading dotColor="#FF9B42" title="Bóng đèn cam (Warm Lamp)" />
        <SliderControl
          label="Độ sáng bóng đèn"
          value={props.warmLamp.intensity}
          min={0}
          max={30}
          step={0.5}
          onChange={(v) => updateWarmLamp({ intensity: v })}
        />
        <SliderControl
          label="Vị trí Trái / Phải (X)"
          value={props.warmLamp.x}
          min={-3.5}
          max={3.5}
          step={0.1}
          onChange={(v) => updateWarmLamp({ x: v })}
        />
        <SliderControl
          label="Vị trí Cao / Thấp (Y)"
          value={props.warmLamp.y}
          min={0.4}
          max={3.5}
          step={0.1}
          onChange={(v) => updateWarmLamp({ y: v })}
        />
        <SliderControl
          label="Vị trí Trước / Sau (Z)"
          value={props.warmLamp.z}
          min={-2.5}
          max={3.0}
          step={0.1}
          onChange={(v) => updateWarmLamp({ z: v })}
        />
        <ColorControl
          label="Màu bóng đèn"
          value={props.warmLamp.color}
          onChange={(hex) => updateWarmLamp({ color: hex })}
        />

        {/* Key Sun */}
        <SectionHeading dotColor="#FFF3D6" title="Đèn chính (Bóng đổ)" />
        <SliderControl
          label="Độ sáng đèn chính"
          value={props.sunLight.intensity}
          min={0}
          max={4}
          step={0.1}
          onChange={(v) => updateSun({ intensity: v })}
        />
        <SliderControl
          label="Hướng đèn (X)"
          value={props.sunLight.x}
          min={-6}
          max={6}
          step={0.2}
          onChange={(v) => updateSun({ x: v })}
        />

        {/* Cyan Rim */}
        <SectionHeading dotColor="#46E5FF" title="Đèn viền xanh (Cyan Rim)" />
        <SliderControl
          label="Độ sáng đèn viền"
          value={props.cyanRim.intensity}
          min={0}
          max={20}
          step={0.5}
          onChange={(v) => updateCyan({ intensity: v })}
        />
        <SliderControl
          label="Vị trí Trái / Phải (X)"
          value={props.cyanRim.x}
          min={-3.5}
          max={3.5}
          step={0.1}
          onChange={(v) => updateCyan({ x: v })}
        />
        <ColorControl
          label="Màu đèn viền"
          value={props.cyanRim.color}
          onChange={(hex) => updateCyan({ color: hex })}
        />

        {/* Room & 3D Volume */}
        <SectionHeading dotColor="#6EE7B7" title="Phòng & Khối 3D" />
        <SliderControl
          label="Ánh sáng nền phòng"
          value={props.room.ambient}
          min={0}
          max={1.2}
          step={0.05}
          onChange={(v) => updateRoom({ ambient: v })}
        />
        <SliderControl
          label="Độ nổi khối 3D"
          value={props.room.normalStrength}
          min={0}
          max={1.5}
          step={0.05}
          onChange={(v) => updateRoom({ normalStrength: v })}
        />
      </aside>
    </div>
  );
};
