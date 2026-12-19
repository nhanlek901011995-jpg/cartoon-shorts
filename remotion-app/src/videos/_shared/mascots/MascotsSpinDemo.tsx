import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { Owl2D, Raccoon2D, getMascotMotion } from "./index";

export const MascotsSpinDemo: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  // Smooth continuous 2.5D rotation back and forth (-0.80 rad to +0.80 rad)
  const raccoonTurn = Math.sin(t * Math.PI * 0.65) * 0.8;
  const owlTurn = Math.sin(t * Math.PI * 0.65 + 0.5) * 0.8;

  const raccoonMotion = getMascotMotion(frame, fps, {
    walking: true,
    talking: frame % 60 < 30,
    seed: 2,
    waveAmp: 22,
  });

  const owlMotion = getMascotMotion(frame, fps, {
    walking: false,
    talking: frame % 60 >= 30,
    seed: 9,
    waveAmp: 16,
  });

  return (
    <AbsoluteFill
      style={{
        background: "linear-gradient(180deg, #F6EED0 0%, #ECE1B6 72%, #D4E4DF 72%, #BFD6CF 100%)",
        fontFamily: "'Segoe UI', 'Inter', system-ui, sans-serif",
        padding: "36px 56px",
        boxSizing: "border-box",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
      }}
    >
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <span
            style={{
              display: "inline-block",
              background: "#251d20",
              color: "#FFF7EB",
              fontWeight: 800,
              fontSize: 16,
              letterSpacing: 1.4,
              padding: "6px 14px",
              borderRadius: 999,
              textTransform: "uppercase",
            }}
          >
            LIVE 2.5D ROTATION + FULL RIG DEMO
          </span>
          <h1
            style={{
              margin: "8px 0 0",
              fontSize: 40,
              fontWeight: 900,
              color: "#251d20",
              letterSpacing: -0.5,
            }}
          >
            Raccoon &amp; Owl — Coupled Body &amp; Head Turn
          </h1>
        </div>
        <div
          style={{
            background: "#FFFFFF",
            border: "4px solid #251d20",
            borderRadius: 16,
            padding: "10px 20px",
            fontWeight: 800,
            fontSize: 18,
            color: "#251d20",
          }}
        >
          Frame {frame} / 150
        </div>
      </div>

      {/* Stage */}
      <div
        style={{
          flex: 1,
          display: "flex",
          justifyContent: "space-around",
          alignItems: "center",
          gap: 48,
        }}
      >
        {/* Raccoon */}
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <Raccoon2D
            width={560}
            height={680}
            expression="happy"
            armLeft="hip"
            armRight="wave"
            torsoTurn={raccoonTurn}
            walkPhase={raccoonMotion.walkPhase}
            walkAmount={0.75}
            armRightWave={raccoonMotion.armRightWave}
            mouthOpen={raccoonMotion.mouthOpen}
            blink={raccoonMotion.blink}
            bob={raccoonMotion.bob}
            headTilt={raccoonMotion.headTilt}
            eyeLookX={raccoonMotion.eyeLookX}
            accentMotion={raccoonMotion.accentMotion}
          />
          <div
            style={{
              marginTop: 8,
              background: "#E85D43",
              color: "#FFFFFF",
              border: "4px solid #251d20",
              borderRadius: 999,
              padding: "8px 22px",
              fontWeight: 800,
              fontSize: 20,
            }}
          >
            Raccoon • torsoTurn = {raccoonTurn >= 0 ? "+" : ""}
            {raccoonTurn.toFixed(2)} rad
          </div>
        </div>

        {/* Owl */}
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <Owl2D
            width={560}
            height={680}
            expression="smug"
            armLeft="mug"
            armRight="point"
            torsoTurn={owlTurn}
            armRightWave={owlMotion.armRightWave}
            mouthOpen={owlMotion.mouthOpen}
            blink={owlMotion.blink}
            bob={owlMotion.bob}
            headTilt={owlMotion.headTilt}
            eyeLookX={owlMotion.eyeLookX}
            accentMotion={owlMotion.accentMotion}
          />
          <div
            style={{
              marginTop: 8,
              background: "#1B8F7E",
              color: "#FFFFFF",
              border: "4px solid #251d20",
              borderRadius: 999,
              padding: "8px 22px",
              fontWeight: 800,
              fontSize: 20,
            }}
          >
            Owl • torsoTurn = {owlTurn >= 0 ? "+" : ""}
            {owlTurn.toFixed(2)} rad
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
