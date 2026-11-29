// Vietnamese subtitle cards, enabled in Studio preview or via `inputProps: { subtitles: true }`.
// Gated with `!getRemotionEnvironment().isRendering` so clean master renders stay uncaptioned.
import React from "react";
import { getInputProps, getRemotionEnvironment, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import viCues from "./christmas_ban_subtitles_vi.json";

interface Cue {
  start: number;
  end: number;
  text: string;
}

const cues = (viCues as { cues: Cue[] }).cues;

export const ChristmasBanSubtitles: React.FC<{ bottom?: number }> = ({ bottom = 260 }) => {
  const frame = useCurrentFrame();
  const { fps, width } = useVideoConfig();
  const input = (getInputProps() as { subtitles?: boolean; subs?: boolean }) ?? {};
  const enabled = input.subtitles ?? input.subs ?? !getRemotionEnvironment().isRendering;
  if (!enabled) return null;

  const k = width / 1080;
  const t = frame / fps;

  const active = cues.find((c) => t >= c.start && t <= c.end);
  if (!active) return null;

  const fadeIn = interpolate(t, [active.start, active.start + 0.08], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const fadeOut = interpolate(t, [active.end - 0.1, active.end], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const pop = interpolate(t, [active.start, active.start + 0.14], [0.96, 1.0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const px = (v: number) => Math.round(v * k);
  const text = active.text.replace(/\s*\n\s*/g, " ");

  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom: px(bottom),
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        pointerEvents: "none",
        zIndex: 999,
        paddingLeft: px(40),
        paddingRight: px(40),
      }}
    >
      <div
        style={{
          maxWidth: px(980),
          padding: `${px(16)}px ${px(36)}px`,
          backgroundColor: "rgba(252, 250, 242, 0.96)",
          border: `${px(4)}px solid #14171a`,
          borderRadius: px(14),
          boxShadow: `${px(6)}px ${px(6)}px 0 #14171a`,
          opacity: Math.min(fadeIn, fadeOut),
          transform: `scale(${pop})`,
        }}
      >
        <div
          style={{
            fontFamily: "'Inter', 'Montserrat', 'Segoe UI', system-ui, sans-serif",
            fontSize: px(40),
            fontWeight: 800,
            lineHeight: 1.36,
            letterSpacing: "0.01em",
            color: "#14171a",
            textAlign: "center",
            whiteSpace: "pre-wrap",
            wordBreak: "break-word",
            textWrap: "balance",
          }}
        >
          {text}
        </div>
      </div>
    </div>
  );
};
