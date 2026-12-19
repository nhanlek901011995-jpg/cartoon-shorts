import type React from "react";
import { normalizeAngle } from "./types";

/** Right-handed 3D world vector [x, y, z] (+X right, +Y up, +Z toward viewer). */
export type Vec3 = readonly [number, number, number];

export const DEFAULT_2D_PITCH_MIN_DEG = -18;
export const DEFAULT_2D_PITCH_MAX_DEG = 25;
export const DEFAULT_2D_MIN_Z_CLEARANCE = 0.25;

type MutableVec3 = [number, number, number];

const sub3 = (a: Vec3, b: Vec3): MutableVec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot3 = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross3 = (a: Vec3, b: Vec3): MutableVec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const norm3 = (v: Vec3): MutableVec3 => {
  const len = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / len, v[1] / len, v[2] / len];
};

const cameraBasis = (camPos: Vec3, camLook: Vec3) => {
  const forward = norm3(sub3(camLook, camPos));
  const worldUp: Vec3 = [0, 1, 0];
  let rightRaw = cross3(forward, worldUp);
  if (Math.hypot(rightRaw[0], rightRaw[1], rightRaw[2]) < 1e-5) {
    // Fallback if camera points straight up/down
    rightRaw = [1, 0, 0];
  }
  const right = norm3(rightRaw);
  const up = norm3(cross3(right, forward));
  return { forward, right, up };
};

/**
 * Y-axis cylindrical billboard yaw pointing the 2D actor plane horizontally toward `camPos`.
 * Never pitch the 2D plane on the X axis, or feet lift off the floor.
 */
export function computeActorBillboardYaw(actorPos: Vec3, camPos: Vec3): number {
  return Math.atan2(camPos[0] - actorPos[0], camPos[2] - actorPos[2]);
}

/**
 * Computes the normalized relative yaw (`[-π, π]`) for `<BeanCharacter2D torsoTurn={...} />`
 * so the 2D rig rotates smoothly (`front -> 3/4 -> profile -> rear 3/4 -> back`) as the 3D camera orbits.
 */
export function computeActorRelativeTurn(
  actorFacingYaw: number,
  actorPos: Vec3,
  camPos: Vec3
): number {
  const planeYaw = computeActorBillboardYaw(actorPos, camPos);
  return normalizeAngle(actorFacingYaw - planeYaw);
}

/**
 * Returns the camera's downward pitch angle in degrees relative to the horizon:
 * positive = looking down (`+20°` safe), negative = looking up (`-10°` safe).
 */
export function computeCameraPitchDeg(camPos: Vec3, camLook: Vec3): number {
  const dx = camLook[0] - camPos[0];
  const dz = camLook[2] - camPos[2];
  const horizDist = Math.hypot(dx, dz) || 1e-5;
  return (Math.atan2(camPos[1] - camLook[1], horizDist) * 180) / Math.PI;
}

/**
 * Clamps `camLook[1]` so the camera pitch remains safely inside `[minPitchDeg, maxPitchDeg]`
 * (default `-18°` upward to `+25°` downward) to prevent exposing flat 2D planes.
 */
export function clampCameraLookFor2D(
  camPos: Vec3,
  camLook: Vec3,
  minPitchDeg = DEFAULT_2D_PITCH_MIN_DEG,
  maxPitchDeg = DEFAULT_2D_PITCH_MAX_DEG
): [number, number, number] {
  const dx = camLook[0] - camPos[0];
  const dz = camLook[2] - camPos[2];
  const horizDist = Math.hypot(dx, dz) || 1e-5;
  const currentPitch = computeCameraPitchDeg(camPos, camLook);
  const clampedPitch = Math.max(minPitchDeg, Math.min(maxPitchDeg, currentPitch));
  const clampedRad = (clampedPitch * Math.PI) / 180;
  return [camLook[0], camPos[1] - Math.tan(clampedRad) * horizDist, camLook[2]];
}

/**
 * Projects a world-space direction pointing TOWARD the key light (`sunDirWorld`)
 * into camera screen space and converts it to `BeanCharacter2D`'s `lightAngle` (degrees, `(-180, 180]`).
 * Example: top-left key light (`[-1, 1, 0]` viewed from `+Z`) returns `-45°`; top-right returns `+45°`.
 */
export function computeScreenLightAngle(
  sunDirWorld: Vec3,
  camPos: Vec3,
  camLook: Vec3
): number {
  const { right, up } = cameraBasis(camPos, camLook);
  const sun = norm3(sunDirWorld);
  const rightDot = dot3(sun, right);
  const upDot = dot3(sun, up);
  // Screen coords: +x right, +y down; BeanCharacter2D uses screenLightRad = (lightAngle - 90) * PI / 180
  let deg = (Math.atan2(-upDot, rightDot) * 180) / Math.PI + 90;
  while (deg > 180) deg -= 360;
  while (deg <= -180) deg += 360;
  return deg;
}

export interface Project2DActorOptions {
  /** World-space foot-sole pivot on floor (y = 0 on ground) */
  actorPos: Vec3;
  /** World-space yaw the actor faces (0 = +Z, PI/2 = +X, PI = -Z) */
  actorFacingYaw: number;
  camPos: Vec3;
  camLook: Vec3;
  /** Vertical FOV in degrees matching `<ThreeCanvas camera={{ fov }}>` */
  fovDeg: number;
  viewportWidth: number;
  viewportHeight: number;
  /** Standing actor height in world meters (default 1.75 m) */
  actorHeightMeters?: number;
  /** Normalized or unnormalized direction pointing TOWARD the scene's key light */
  sunDirWorld?: Vec3;
  /** SVG viewBox dimensions (defaults match `BeanCharacter2D`: 400 x 780) */
  viewBoxWidth?: number;
  viewBoxHeight?: number;
  /** Y coordinate of foot soles inside SVG viewBox (default 736) */
  footAnchorY?: number;
  /** Height of standing actor inside SVG viewBox from crown to soles (default 650) */
  bodySpanViewBox?: number;
  pitchMinDeg?: number;
  pitchMaxDeg?: number;
}

export interface Projected2DActor {
  visible: boolean;
  screenX: number;
  screenY: number;
  pixelWidth: number;
  pixelHeight: number;
  depth: number;
  zIndex: number;
  planeYaw: number;
  torsoTurn: number;
  lightAngle: number;
  cameraPitchDeg: number;
  isPitchSafe: boolean;
  overlayStyle: React.CSSProperties;
}

/**
 * Projects a 3D foot-anchored actor position through a perspective camera and outputs
 * exact `torsoTurn`, `lightAngle`, `pixelWidth/Height`, `zIndex`, and CSS `overlayStyle`
 * for crisp vector SVG overlay rendering over `<ThreeCanvas>`.
 */
export function project2DActorIn3D({
  actorPos,
  actorFacingYaw,
  camPos,
  camLook,
  fovDeg,
  viewportWidth,
  viewportHeight,
  actorHeightMeters = 1.75,
  sunDirWorld = [-0.6, 0.8, 0.5],
  viewBoxWidth = 400,
  viewBoxHeight = 780,
  footAnchorY = 736,
  bodySpanViewBox = 650,
  pitchMinDeg = DEFAULT_2D_PITCH_MIN_DEG,
  pitchMaxDeg = DEFAULT_2D_PITCH_MAX_DEG,
}: Project2DActorOptions): Projected2DActor {
  const { forward, right, up } = cameraBasis(camPos, camLook);
  const rel = sub3(actorPos, camPos);
  const depth = dot3(rel, forward);
  const visible = depth > 0.15;

  const tanHalfFov = Math.tan(((fovDeg * Math.PI) / 180) * 0.5);
  const safeDepth = Math.max(0.15, depth);
  const aspect = viewportWidth / Math.max(1, viewportHeight);

  const ndcX = dot3(rel, right) / (safeDepth * tanHalfFov * aspect);
  const ndcY = dot3(rel, up) / (safeDepth * tanHalfFov);

  const screenX = (ndcX * 0.5 + 0.5) * viewportWidth;
  const screenY = (-ndcY * 0.5 + 0.5) * viewportHeight;

  const visibleWorldHeight = 2 * safeDepth * tanHalfFov;
  const bodyPixelHeight = (actorHeightMeters / visibleWorldHeight) * viewportHeight;
  const pixelHeight = bodyPixelHeight * (viewBoxHeight / bodySpanViewBox);
  const pixelWidth = pixelHeight * (viewBoxWidth / viewBoxHeight);

  const zIndex = Math.max(1, Math.round(10000 - depth * 100));
  const planeYaw = computeActorBillboardYaw(actorPos, camPos);
  const torsoTurn = computeActorRelativeTurn(actorFacingYaw, actorPos, camPos);
  const lightAngle = computeScreenLightAngle(sunDirWorld, camPos, camLook);
  const cameraPitchDeg = computeCameraPitchDeg(camPos, camLook);
  const isPitchSafe = cameraPitchDeg >= pitchMinDeg && cameraPitchDeg <= pitchMaxDeg;
  const footAnchorPct = (footAnchorY / viewBoxHeight) * 100;

  return {
    visible,
    screenX,
    screenY,
    pixelWidth,
    pixelHeight,
    depth,
    zIndex,
    planeYaw,
    torsoTurn,
    lightAngle,
    cameraPitchDeg,
    isPitchSafe,
    overlayStyle: {
      position: "absolute",
      left: screenX,
      top: screenY,
      width: pixelWidth,
      height: pixelHeight,
      transform: `translate(-50%, -${footAnchorPct.toFixed(3)}%)`,
      zIndex,
      pointerEvents: "none",
      display: visible ? "block" : "none",
    },
  };
}

export interface ActorClearanceWarning {
  a: string;
  b: string;
  depthGap: number;
  horizDist: number;
}

/**
 * Flags pairs of 2D billboard actors that overlap horizontally in camera view while
 * sitting closer than `minDepthGap` meters in depth (risk of vertical plane slicing).
 */
export function checkActorClearance(
  actors: ReadonlyArray<{ id: string; pos: Vec3 }>,
  camPos: Vec3,
  camLook: Vec3,
  minDepthGap = DEFAULT_2D_MIN_Z_CLEARANCE,
  horizontalRadius = 0.55
): ActorClearanceWarning[] {
  const { forward, right } = cameraBasis(camPos, camLook);
  const warnings: ActorClearanceWarning[] = [];

  for (let i = 0; i < actors.length; i++) {
    const relA = sub3(actors[i].pos, camPos);
    const depthA = dot3(relA, forward);
    const latA = dot3(relA, right);
    for (let j = i + 1; j < actors.length; j++) {
      const relB = sub3(actors[j].pos, camPos);
      const depthB = dot3(relB, forward);
      const latB = dot3(relB, right);
      const horizDist = Math.abs(latA - latB);
      const depthGap = Math.abs(depthA - depthB);
      if (horizDist < horizontalRadius && depthGap < minDepthGap) {
        warnings.push({ a: actors[i].id, b: actors[j].id, depthGap, horizDist });
      }
    }
  }
  return warnings;
}
