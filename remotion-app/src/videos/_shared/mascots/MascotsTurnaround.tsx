import React from "react";
import { AbsoluteFill } from "remotion";
import { Owl2D, Raccoon2D } from "./index";

const ANGLES = [
  { label: "-0.75 rad (Left 3/4)", turn: -0.75 },
  { label: "-0.35 rad (Slight Left)", turn: -0.35 },
  { label: "0.00 rad (Front)", turn: 0 },
  { label: "+0.35 rad (Slight Right)", turn: 0.35 },
  { label: "+0.75 rad (Right 3/4)", turn: 0.75 },
];

export const MascotsTurnaround: React.FC = () => {
  return (
    <AbsoluteFill
      style={{
        background: "linear-gradient(180deg, #F6EED0 0%, #ECE1B6 100%)",
        fontFamily: "'Segoe UI', 'Inter', system-ui, sans-serif",
        padding: "32px 44px",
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
              padding: "5px 14px",
              borderRadius: 999,
              textTransform: "uppercase",
            }}
          >
            2.5D Cylinder Body + Coupled Head Turn
          </span>
          <h1 style={{ margin: "8px 0 0", fontSize: 38, fontWeight: 900, color: "#251d20" }}>
            Raccoon &amp; Owl — 5-Angle Turnaround Sheet
          </h1>
        </div>
        <div
          style={{
            background: "#FFFFFF",
            border: "4px solid #251d20",
            borderRadius: 16,
            padding: "10px 18px",
            fontWeight: 800,
            fontSize: 18,
            color: "#251d20",
          }}
        >
          torsoTurn = headTurn • Auto Arm Z-Order
        </div>
      </div>

      {/* Row 1: Raccoon Turnaround */}
      <div
        style={{
          background: "#FFF9EC",
          border: "5px solid #251d20",
          borderRadius: 28,
          padding: "14px 20px 18px",
          boxShadow: "0 10px 0 rgba(37,29,32,0.14)",
          display: "grid",
          gridTemplateColumns: "repeat(5, 1fr)",
          gap: 12,
        }}
      >
        {ANGLES.map((a) => (
          <div
            key={`rac-${a.turn}`}
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
            }}
          >
            <Raccoon2D
              expression="happy"
              armLeft="hip"
              armRight="wave"
              torsoTurn={a.turn}
              width={260}
              height={390}
            />
            <div
              style={{
                marginTop: -12,
                background: a.turn === 0 ? "#F26B4E" : "#251d20",
                color: "#FFFFFF",
                fontWeight: 800,
                fontSize: 16,
                padding: "5px 14px",
                borderRadius: 999,
              }}
            >
              {a.label}
            </div>
          </div>
        ))}
      </div>

      {/* Row 2: Owl Turnaround */}
      <div
        style={{
          background: "#EFFAF7",
          border: "5px solid #251d20",
          borderRadius: 28,
          padding: "14px 20px 18px",
          boxShadow: "0 10px 0 rgba(37,29,32,0.14)",
          display: "grid",
          gridTemplateColumns: "repeat(5, 1fr)",
          gap: 12,
        }}
      >
        {ANGLES.map((a) => (
          <div
            key={`owl-${a.turn}`}
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
            }}
          >
            <Owl2D
              expression="smug"
              armLeft="mug"
              armRight="point"
              torsoTurn={a.turn}
              width={260}
              height={390}
            />
            <div
              style={{
                marginTop: -12,
                background: a.turn === 0 ? "#178577" : "#251d20",
                color: "#FFFFFF",
                fontWeight: 800,
                fontSize: 16,
                padding: "5px 14px",
                borderRadius: 999,
              }}
            >
              {a.label}
            </div>
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};
