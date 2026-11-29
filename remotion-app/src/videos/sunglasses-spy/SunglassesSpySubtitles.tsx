import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import subs from "./sunglasses_spy_subtitles_vi.json";

export const SunglassesSpySubtitles: React.FC = () => {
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
          background: "rgba(10, 14, 26, 0.8)",
          color: "#ffffff",
          fontSize: 42,
          fontWeight: 700,
          fontFamily: "system-ui, -apple-system, sans-serif",
          lineHeight: 1.32,
          textAlign: "center",
          padding: "16px 26px",
          borderRadius: 18,
          border: "2px solid rgba(242, 193, 46, 0.65)",
          boxShadow: "0 8px 24px rgba(0,0,0,0.45)",
        }}
      >
        {cur.text}
      </div>
    </AbsoluteFill>
  );
};
