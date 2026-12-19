import React from "react";

export type MascotExpression =
  | "happy"
  | "curious"
  | "deadpan"
  | "shock"
  | "smug"
  | "excited";

export type MascotArmPose =
  | "idle"
  | "wave"
  | "point"
  | "mug"
  | "shrug"
  | "hip"
  | "think";

export type HeadZone = "front" | "profile" | "back";

export interface Mascot2DProps {
  /** Expression preset */
  expression?: MascotExpression;
  /** 0 = closed, 1 = wide open (drive from words.json for lip-sync) */
  mouthOpen?: number;
  /** True during blink frames (typically 4 frames every 1.5–2.5s) */
  blink?: boolean;
  /** Left arm pose */
  armLeft?: MascotArmPose;
  /** Right arm pose */
  armRight?: MascotArmPose;
  /** Continuous left arm rotation offset around shoulder in degrees */
  armLeftWave?: number;
  /** Continuous right arm rotation offset around shoulder in degrees */
  armRightWave?: number;
  /**
   * 2.5D cylindrical torso yaw in radians (-Math.PI to +Math.PI).
   * 0 = front, ±PI/2 = side profile, ±PI = back view.
   */
  torsoTurn?: number;
  /**
   * Ratio of torsoTurn that the head follows automatically (0 to 1, default 1).
   * effectiveHeadTurn = normalizeAngle(torsoTurn * headFollowRatio + headTurnOffset)
   */
  headFollowRatio?: number;
  /**
   * Independent head yaw offset in radians (-Math.PI to +Math.PI, default 0).
   */
  headTurnOffset?: number;
  /**
   * Optional direct override for head yaw in radians (bypasses headFollowRatio + headTurnOffset).
   */
  headTurn?: number;
  /**
   * Toggle cylinder projection for interior clothing details (default true).
   */
  clothesOnCylinder?: boolean;
  /**
   * Directional light angle in degrees (-180 to 180, default -45 = top-left key light).
   */
  lightAngle?: number;
  /**
   * Overlay virtual cylinder meridians, shoulder anchors, and current head zone badge.
   */
  showDebugGrid?: boolean;
  /** Walk cycle phase in radians (omit or 0 for standing still) */
  walkPhase?: number;
  /** Walk amplitude multiplier (0 = standing, 1 = full cute waddle walk) */
  walkAmount?: number;
  /** Legacy horizontal head look/slide in [-1, 1] (adds subtly to headTurn if headTurn is unset) */
  facing?: number;
  /** Fine pupil dart X in [-1, 1] */
  eyeLookX?: number;
  /** Fine pupil dart Y in [-1, 1] */
  eyeLookY?: number;
  /** Head tilt in degrees */
  headTilt?: number;
  /** Vertical bounce offset in viewBox units */
  bob?: number;
  /** Uniform scale multiplier */
  scale?: number;
  /** Flip horizontally */
  flipX?: boolean;
  /** Tail wag angle in degrees (Raccoon) or ear tuft flutter (Owl) */
  accentMotion?: number;
  /** Optional width/height CSS override */
  width?: number | string;
  height?: number | string;
  className?: string;
  style?: React.CSSProperties;
}

export const MASCOT_INK = "#251d20";
export const MASCOT_BLUSH = "rgba(244, 146, 168, 0.42)";

/** Normalize any angle in radians into [-Math.PI, Math.PI] */
export function normalizeAngle(rad: number): number {
  let a = rad % (Math.PI * 2);
  if (a > Math.PI) a -= Math.PI * 2;
  if (a < -Math.PI) a += Math.PI * 2;
  return a;
}

/**
 * 3-Zone Head Angle Classifier:
 * - Zone 1 ("front"): |a| < 1.05 rad (~60 deg)
 * - Zone 2 ("profile"): 1.05 <= |a| < 2.0 rad (60–115 deg)
 * - Zone 3 ("back"): |a| >= 2.0 rad (>115 deg)
 */
export function getHeadZone(effectiveHeadTurn: number): HeadZone {
  const abs = Math.abs(normalizeAngle(effectiveHeadTurn));
  if (abs < 1.05) return "front";
  if (abs < 2.0) return "profile";
  return "back";
}

export interface CylinderProjection {
  angle: number;
  visible: boolean;
  x: number;
  scaleX: number;
  z: number;
}

/**
 * Project a point at base angle `theta0` on a vertical cylinder rotated by `turn`.
 * theta0 = 0 is front center; theta0 = Math.PI is back center.
 */
export function projectCylinder(
  theta0: number,
  turn: number,
  radius: number
): CylinderProjection {
  const angle = normalizeAngle(theta0 + turn);
  const z = Math.cos(angle);
  const visible = z > 0;
  const x = radius * Math.sin(angle);
  const scaleX = Math.max(0.06, z);
  return { angle, visible, x, scaleX, z };
}
