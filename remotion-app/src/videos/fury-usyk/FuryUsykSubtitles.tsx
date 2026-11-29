import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import subs from "./fury_usyk_subtitles_vi.json";

export const FuryUsykSubtitles: React.FC = () => {
  const f = useCurrentFrame();
  const cur = subs.find((s) => f >= s.f0 && f < s.f1);
  if (!cur) return null;
  return (
    <AbsoluteFill
      style={{
        justifyContent: "flex-end",
        alignItems: "center",
        paddingBottom: 180,
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          maxWidth: "86%",
          background: "rgba(10, 12, 20, 0.78)",
          color: "#ffffff",
          fontSize: 42,
          fontWeight: 700,
          fontFamily: "system-ui, -apple-system, sans-serif",
          lineHeight: 1.32,
          textAlign: "center",
          padding: "16px 26px",
          borderRadius: 18,
          border: "2px solid rgba(255, 215, 110, 0.55)",
          boxShadow: "0 8px 24px rgba(0,0,0,0.45)",
        }}
      >
        {cur.text}
      </div>
    </AbsoluteFill>
  );
};
