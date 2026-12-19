import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { Owl2D } from "./Owl2D";
import { Raccoon2D } from "./Raccoon2D";
import { getHeadLeadsTorsoTurn, getMascotMotion } from "./helpers";
import { getHeadZone, normalizeAngle } from "./types";

export const mascotTestSchema = z.object({
  character: z.enum(["both", "raccoon", "owl"]),
  viewMode: z.enum(["interactive", "turnaround_4panel"]),
  torsoTurn: z.number().min(-3.14).max(3.14).step(0.05),
  headFollowRatio: z.number().min(0).max(1).step(0.05),
  headTurnOffset: z.number().min(-3.14).max(3.14).step(0.05),
  clothesOnCylinder: z.boolean(),
  lightAngle: z.number().min(-180).max(180).step(5),
  expression: z.enum(["happy", "curious", "deadpan", "shock", "smug", "excited"]),
  showDebugGrid: z.boolean(),
  autoAnimate360: z.boolean(),
});

export type MascotTestProps = z.infer<typeof mascotTestSchema>;

const FOUR_PANELS = [
  { label: "0° Front", deg: 0, rad: 0, zone: "ZONE 1" },
  { label: "35° 3/4", deg: 35, rad: (35 * Math.PI) / 180, zone: "ZONE 1" },
  { label: "90° Profile", deg: 90, rad: Math.PI / 2, zone: "ZONE 2" },
  { label: "145° Back", deg: 145, rad: (145 * Math.PI) / 180, zone: "ZONE 3" },
];

export const MascotsTestRig: React.FC<MascotTestProps> = ({
  character = "both",
  viewMode = "turnaround_4panel",
  torsoTurn = 0,
  headFollowRatio = 1,
  headTurnOffset = 0,
  clothesOnCylinder = true,
  lightAngle = -45,
  expression = "happy",
  showDebugGrid = true,
  autoAnimate360 = false,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Optional 3-beat head-leads-torso 360 demo when autoAnimate360 is enabled
  let activeTorso = torsoTurn;
  let activeHeadOffset = headTurnOffset;
  if (autoAnimate360 && viewMode === "interactive") {
    // 0->45: 0 to +90deg, 45->90: +90deg to +165deg, 90->135: +165deg to -90deg, 135->180: -90deg to 0
    if (frame < 45) {
      const res = getHeadLeadsTorsoTurn(frame, 4, 34, 0, Math.PI / 2, 3);
      activeTorso = res.torsoTurn;
      activeHeadOffset = res.headTurnOffset;
    } else if (frame < 90) {
      const res = getHeadLeadsTorsoTurn(frame, 49, 34, Math.PI / 2, (165 * Math.PI) / 180, 3);
      activeTorso = res.torsoTurn;
      activeHeadOffset = res.headTurnOffset;
    } else if (frame < 135) {
      const res = getHeadLeadsTorsoTurn(frame, 94, 34, (165 * Math.PI) / 180, -Math.PI / 2, 3);
      activeTorso = res.torsoTurn;
      activeHeadOffset = res.headTurnOffset;
    } else {
      const res = getHeadLeadsTorsoTurn(frame, 139, 34, -Math.PI / 2, 0, 3);
      activeTorso = res.torsoTurn;
      activeHeadOffset = res.headTurnOffset;
    }
  }

  const raccoonMotion = getMascotMotion(frame, fps, {
    walking: false,
    talking: false,
    seed: 1,
  });
  const owlMotion = getMascotMotion(frame, fps, {
    walking: false,
    talking: false,
    seed: 7,
  });

  if (viewMode === "turnaround_4panel") {
    const showRaccoon = character === "both" || character === "raccoon";
    const showOwl = character === "both" || character === "owl";
    const singleRow = !(showRaccoon && showOwl);

    return (
      <AbsoluteFill
        style={{
          background: "linear-gradient(180deg, #F6EED0 0%, #ECE1B6 100%)",
          fontFamily: "'Segoe UI', 'Inter', system-ui, sans-serif",
          padding: "26px 40px",
          boxSizing: "border-box",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          gap: 16,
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
                fontSize: 15,
                letterSpacing: 1.3,
                padding: "5px 14px",
                borderRadius: 999,
                textTransform: "uppercase",
              }}
            >
              360° FLAT-CARD PUPPET • 3-ZONE TURNAROUND RIG
            </span>
            <h1 style={{ margin: "6px 0 0", fontSize: 34, fontWeight: 900, color: "#251d20" }}>
              0° Front • 35° 3/4 • 90° Profile • 145° Back
            </h1>
          </div>
          <div
            style={{
              background: "#FFFFFF",
              border: "4px solid #251d20",
              borderRadius: 14,
              padding: "8px 18px",
              fontWeight: 800,
              fontSize: 16,
              color: "#251d20",
            }}
          >
            lightAngle: {lightAngle}° • cylinder: {clothesOnCylinder ? "ON" : "OFF"}
          </div>
        </div>

        {/* Raccoon Row */}
        {showRaccoon && (
          <div
            style={{
              flex: 1,
              background: "#FFFDF6",
              border: "5px solid #251d20",
              borderRadius: 24,
              padding: "14px 20px",
              display: "flex",
              justifyContent: "space-around",
              alignItems: "center",
            }}
          >
            {FOUR_PANELS.map((p) => (
              <div
                key={`r-${p.deg}`}
                style={{ display: "flex", flexDirection: "column", alignItems: "center" }}
              >
                <Raccoon2D
                  width={singleRow ? 360 : 250}
                  height={singleRow ? 540 : 355}
                  expression={expression}
                  armLeft="hip"
                  armRight="wave"
                  torsoTurn={p.rad}
                  headFollowRatio={headFollowRatio}
                  headTurnOffset={headTurnOffset}
                  clothesOnCylinder={clothesOnCylinder}
                  lightAngle={lightAngle}
                  showDebugGrid={showDebugGrid}
                />
                <div
                  style={{
                    marginTop: 6,
                    background: p.deg === 90 ? "#E85D43" : "#251d20",
                    color: "#FFFFFF",
                    borderRadius: 999,
                    padding: "5px 16px",
                    fontWeight: 800,
                    fontSize: 16,
                  }}
                >
                  {p.label} ({p.zone})
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Owl Row */}
        {showOwl && (
          <div
            style={{
              flex: 1,
              background: "#F4FBF9",
              border: "5px solid #251d20",
              borderRadius: 24,
              padding: "14px 20px",
              display: "flex",
              justifyContent: "space-around",
              alignItems: "center",
            }}
          >
            {FOUR_PANELS.map((p) => (
              <div
                key={`o-${p.deg}`}
                style={{ display: "flex", flexDirection: "column", alignItems: "center" }}
              >
                <Owl2D
                  width={singleRow ? 360 : 250}
                  height={singleRow ? 540 : 355}
                  expression={expression === "happy" ? "smug" : expression}
                  armLeft="mug"
                  armRight="point"
                  torsoTurn={p.rad}
                  headFollowRatio={headFollowRatio}
                  headTurnOffset={headTurnOffset}
                  clothesOnCylinder={clothesOnCylinder}
                  lightAngle={lightAngle}
                  showDebugGrid={showDebugGrid}
                />
                <div
                  style={{
                    marginTop: 6,
                    background: p.deg === 90 ? "#1B8F7E" : "#251d20",
                    color: "#FFFFFF",
                    borderRadius: 999,
                    padding: "5px 16px",
                    fontWeight: 800,
                    fontSize: 16,
                  }}
                >
                  {p.label} ({p.zone})
                </div>
              </div>
            ))}
          </div>
        )}
      </AbsoluteFill>
    );
  }

  // INTERACTIVE MODE
  const effHead = normalizeAngle(activeTorso * headFollowRatio + activeHeadOffset);
  const zone = getHeadZone(effHead);
  const torsoDeg = Math.round((normalizeAngle(activeTorso) * 180) / Math.PI);
  const headDeg = Math.round((effHead * 180) / Math.PI);

  return (
    <AbsoluteFill
      style={{
        background: "linear-gradient(180deg, #F6EED0 0%, #ECE1B6 74%, #D4E4DF 74%, #BFD6CF 100%)",
        fontFamily: "'Segoe UI', 'Inter', system-ui, sans-serif",
        padding: "32px 48px",
        boxSizing: "border-box",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <span
            style={{
              display: "inline-block",
              background: "#251d20",
              color: "#FFF7EB",
              fontWeight: 800,
              fontSize: 15,
              letterSpacing: 1.3,
              padding: "5px 14px",
              borderRadius: 999,
              textTransform: "uppercase",
            }}
          >
            INTERACTIVE ZOD RIG • 360° PUPPET
          </span>
          <h1 style={{ margin: "6px 0 0", fontSize: 36, fontWeight: 900, color: "#251d20" }}>
            Torso: {torsoDeg}° • Head: {headDeg}° ({zone.toUpperCase()})
          </h1>
        </div>
        <div
          style={{
            background: "#FFFFFF",
            border: "4px solid #251d20",
            borderRadius: 14,
            padding: "8px 18px",
            fontWeight: 800,
            fontSize: 16,
            color: "#251d20",
          }}
        >
          follow: {headFollowRatio} • light: {lightAngle}° • grid: {showDebugGrid ? "ON" : "OFF"}
        </div>
      </div>

      <div
        style={{
          flex: 1,
          display: "flex",
          justifyContent: "space-around",
          alignItems: "center",
          gap: 40,
        }}
      >
        {(character === "both" || character === "raccoon") && (
          <Raccoon2D
            width={520}
            height={740}
            expression={expression}
            armLeft="hip"
            armRight="wave"
            torsoTurn={activeTorso}
            headFollowRatio={headFollowRatio}
            headTurnOffset={activeHeadOffset}
            clothesOnCylinder={clothesOnCylinder}
            lightAngle={lightAngle}
            showDebugGrid={showDebugGrid}
            blink={raccoonMotion.blink}
            bob={raccoonMotion.bob}
            accentMotion={raccoonMotion.accentMotion}
          />
        )}
        {(character === "both" || character === "owl") && (
          <Owl2D
            width={520}
            height={740}
            expression={expression === "happy" ? "smug" : expression}
            armLeft="mug"
            armRight="point"
            torsoTurn={activeTorso}
            headFollowRatio={headFollowRatio}
            headTurnOffset={activeHeadOffset}
            clothesOnCylinder={clothesOnCylinder}
            lightAngle={lightAngle}
            showDebugGrid={showDebugGrid}
            blink={owlMotion.blink}
            bob={owlMotion.bob}
            accentMotion={owlMotion.accentMotion}
          />
        )}
      </div>
    </AbsoluteFill>
  );
};
