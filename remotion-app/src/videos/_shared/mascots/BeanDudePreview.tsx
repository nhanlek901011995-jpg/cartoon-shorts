import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { BeanCharacter2D } from "./BeanCharacter2D";
import { getMascotMotion } from "./helpers";
import type { MascotExpression } from "./types";

const ANGLES = [
  { label: "0° Front", rad: 0 },
  { label: "35° 3/4", rad: (35 * Math.PI) / 180 },
  { label: "90° Profile", rad: Math.PI / 2 },
  { label: "135° Rear 3/4", rad: (3 * Math.PI) / 4 },
  { label: "180° Back", rad: Math.PI },
];

export const BeanDudeSpinDemo: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const spinTurn = (frame / (fps * 6)) * Math.PI * 2;
  const motionA = getMascotMotion(frame, fps, { seed: 42, walking: false });
  const motionB = getMascotMotion(frame, fps, { seed: 17, walking: false });
  const expressions: MascotExpression[] = [
    "deadpan",
    "curious",
    "shock",
    "smug",
    "happy",
    "excited",
  ];
  const expr = expressions[Math.floor(frame / (fps * 2.5)) % expressions.length];

  return (
    <AbsoluteFill
      style={{
        background: "linear-gradient(180deg, #F6E9A8 0%, #FFF9DF 65%, #D9F1EE 100%)",
        fontFamily: "system-ui, sans-serif",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "30px 36px",
      }}
    >
      <div style={{ textAlign: "center" }}>
        <div
          style={{
            fontSize: 32,
            fontWeight: 800,
            color: "#312119",
            letterSpacing: -0.5,
          }}
        >
          BeanCharacter2D — Canonical 360° Base Rig
        </div>
        <div style={{ fontSize: 17, color: "#5E4A40", marginTop: 4 }}>
          Presets: <b>kitchenGuy</b> &amp; <b>cowboy</b> · Expression: <b>{expr}</b> · Yaw:{" "}
          <b>{Math.round(((spinTurn * 180) / Math.PI) % 360)}°</b>
        </div>
      </div>

      {/* Main animated side-by-side 360° spin stage */}
      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "center", gap: 68 }}>
        <div style={{ textAlign: "center" }}>
          <BeanCharacter2D
            preset="kitchenGuy"
            expression={expr}
            mouthOpen={Math.max(0, Math.sin(frame * 0.28) * 0.45)}
            blink={motionA.blink}
            armLeft="mug"
            armRight={expr === "shock" ? "shrug" : expr === "curious" ? "think" : "wave"}
            armRightWave={expr === "happy" || expr === "excited" ? Math.sin(frame * 0.22) * 14 : 0}
            torsoTurn={spinTurn}
            headFollowRatio={1}
            headTilt={Math.sin(frame * 0.08) * 3}
            bob={motionA.bob * 0.8}
            accentMotion={frame * 6}
            lightAngle={-45}
            width={288}
            height={562}
          />
          <div style={{ fontSize: 16, fontWeight: 700, color: "#312119", marginTop: 2 }}>
            kitchenGuy
          </div>
        </div>

        <div style={{ textAlign: "center" }}>
          <BeanCharacter2D
            preset="cowboy"
            expression={expr}
            mouthOpen={Math.max(0, Math.sin(frame * 0.24) * 0.35)}
            blink={motionB.blink}
            armLeft="idle"
            armRight="hip"
            torsoTurn={spinTurn}
            headFollowRatio={1}
            headTilt={Math.sin(frame * 0.07 + 1.2) * 2.5}
            bob={motionB.bob * 0.7}
            lightAngle={-45}
            width={288}
            height={562}
          />
          <div style={{ fontSize: 16, fontWeight: 700, color: "#312119", marginTop: 2 }}>
            cowboy
          </div>
        </div>
      </div>

      {/* 5-angle turnaround strip (cowboy preset) */}
      <div
        style={{
          display: "flex",
          gap: 18,
          background: "rgba(255,255,255,0.75)",
          borderRadius: 20,
          padding: "14px 24px 16px",
          border: "3px solid #312119",
        }}
      >
        {ANGLES.map((a) => (
          <div key={a.label} style={{ textAlign: "center" }}>
            <BeanCharacter2D
              preset="cowboy"
              expression="deadpan"
              armLeft="idle"
              armRight="hip"
              torsoTurn={a.rad}
              headFollowRatio={1}
              lightAngle={-45}
              width={116}
              height={226}
            />
            <div style={{ fontSize: 14, fontWeight: 700, color: "#312119", marginTop: 2 }}>
              {a.label}
            </div>
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};
