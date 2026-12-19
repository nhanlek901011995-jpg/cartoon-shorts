import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { Owl2D, Raccoon2D, getMascotMotion } from "./index";

export const MascotsPreview: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const raccoonMotion = getMascotMotion(frame, fps, {
    walking: frame > 0,
    talking: frame > 0 && frame % 45 < 25,
    seed: 1,
    waveAmp: 18,
  });
  const owlMotion = getMascotMotion(frame, fps, {
    walking: false,
    talking: frame > 0 && frame % 45 >= 25,
    seed: 7,
    waveAmp: 14,
  });

  return (
    <AbsoluteFill
      style={{
        background: "linear-gradient(180deg, #F3EBC8 0%, #E7DCA9 62%, #1B8F7E 62%, #157768 100%)",
        fontFamily: "'Segoe UI', 'Inter', system-ui, sans-serif",
        display: "flex",
        flexDirection: "row",
        padding: 48,
        boxSizing: "border-box",
        gap: 36,
      }}
    >
      {/* Left Main Stage: Hero Duo (Raccoon & Owl) */}
      <div
        style={{
          flex: 1.35,
          background: "linear-gradient(180deg, #FAF3D8 0%, #EFE5BC 74%, #D9E8E4 74%, #C5DCD7 100%)",
          borderRadius: 32,
          border: "6px solid #251d20",
          boxShadow: "0 14px 0 rgba(37,29,32,0.18)",
          position: "relative",
          overflow: "hidden",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "32px 36px 24px",
        }}
      >
        {/* Subtle studio counter bar like rickclips_character_v4 */}
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 220,
            height: 16,
            background: "#FFFFFF",
            borderTop: "4px solid #251d20",
            borderBottom: "4px solid #251d20",
          }}
        />
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 132,
            height: 88,
            background: "#1B8F7E",
            borderBottom: "5px solid #251d20",
          }}
        />

        {/* Header badge */}
        <div style={{ zIndex: 2, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <div
              style={{
                display: "inline-block",
                background: "#251d20",
                color: "#FFF7EB",
                fontWeight: 800,
                fontSize: 18,
                letterSpacing: 1.5,
                padding: "6px 16px",
                borderRadius: 999,
                textTransform: "uppercase",
              }}
            >
              Cartoon-Shorts 2D Mascot Kit
            </div>
            <h1
              style={{
                margin: "12px 0 0",
                fontSize: 44,
                fontWeight: 900,
                color: "#251d20",
                lineHeight: 1.1,
              }}
            >
              Raccoon &amp; Owl
            </h1>
          </div>
        </div>

        {/* Hero Duo Standing Side-by-Side */}
        <div
          style={{
            zIndex: 2,
            display: "flex",
            alignItems: "flex-end",
            justifyContent: "center",
            gap: 20,
            marginBottom: 4,
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
            <Raccoon2D
              {...(frame > 0 ? raccoonMotion : {})}
              expression="happy"
              armLeft="hip"
              armRight="wave"
              facing={0.25}
              headTilt={frame > 0 ? raccoonMotion.headTilt : -4}
              accentMotion={frame > 0 ? raccoonMotion.accentMotion : 8}
              width={470}
              height={740}
              scale={0.94}
            />
            <div
              style={{
                marginTop: -26,
                background: "#F26B4E",
                color: "#FFFFFF",
                fontWeight: 800,
                fontSize: 22,
                padding: "8px 24px",
                borderRadius: 999,
                border: "4px solid #251d20",
              }}
            >
              RACCOON • Chaotic Sidekick
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
            <Owl2D
              {...(frame > 0 ? owlMotion : {})}
              expression="smug"
              armLeft="mug"
              armRight="point"
              facing={-0.25}
              headTilt={frame > 0 ? owlMotion.headTilt : 3}
              width={470}
              height={740}
              scale={1.0}
            />
            <div
              style={{
                marginTop: -26,
                background: "#178577",
                color: "#FFFFFF",
                fontWeight: 800,
                fontSize: 22,
                padding: "8px 24px",
                borderRadius: 999,
                border: "4px solid #251d20",
              }}
            >
              OWL • Smart Host
            </div>
          </div>
        </div>
      </div>

      {/* Right Column: Expression & Lip-Sync Sheet */}
      <div
        style={{
          flex: 0.9,
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gridTemplateRows: "1fr 1fr",
          gap: 24,
        }}
      >
        {[
          {
            label: "Raccoon • Shock",
            bg: "#FFE8E0",
            node: (
              <Raccoon2D
                expression="shock"
                armLeft="shrug"
                armRight="shrug"
                headTilt={5}
                width={260}
                height={400}
              />
            ),
          },
          {
            label: "Owl • Curious",
            bg: "#E0F4F1",
            node: (
              <Owl2D
                expression="curious"
                armLeft="think"
                armRight="idle"
                facing={-0.3}
                headTilt={-5}
                width={260}
                height={400}
              />
            ),
          },
          {
            label: "Raccoon • Talking",
            bg: "#FFF3D9",
            node: (
              <Raccoon2D
                expression="excited"
                mouthOpen={0.8}
                armLeft="point"
                armRight="wave"
                facing={0.3}
                width={260}
                height={400}
              />
            ),
          },
          {
            label: "Owl • Deadpan",
            bg: "#EAE6F8",
            node: (
              <Owl2D
                expression="deadpan"
                mouthOpen={0.45}
                armLeft="mug"
                armRight="hip"
                width={260}
                height={400}
              />
            ),
          },
        ].map((card) => (
          <div
            key={card.label}
            style={{
              background: card.bg,
              borderRadius: 28,
              border: "5px solid #251d20",
              boxShadow: "0 10px 0 rgba(37,29,32,0.16)",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "16px 12px 18px",
              overflow: "hidden",
            }}
          >
            <div style={{ marginTop: -6 }}>{card.node}</div>
            <div
              style={{
                background: "#251d20",
                color: "#FFFFFF",
                fontWeight: 800,
                fontSize: 18,
                padding: "6px 16px",
                borderRadius: 999,
              }}
            >
              {card.label}
            </div>
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};
