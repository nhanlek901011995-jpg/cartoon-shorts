import React from "react";
import {
  MASCOT_BLUSH,
  Mascot2DProps,
  MascotArmPose,
  getHeadZone,
  normalizeAngle,
  projectCylinder,
} from "./types";

type P2 = [number, number];

type BlobSpec = {
  a: number;
  b: number;
  nTop: number;
  nBot: number;
  egg: number;
  asym: number;
  rot: number;
  noise: number;
  seed: number;
};

export const BEAN_INK = "#312119";

export type BeanHairStyle = "none" | "partedCowlick" | "shortSide";
export type BeanHatStyle = "none" | "cowboy" | "cap";
export type BeanGlassesStyle = "none" | "round";
export type BeanFacialHairStyle = "none" | "mustache";
export type BeanMouthProp = "none" | "straw";
export type BeanOutfitStyle = "sweater" | "cowboyVest";
export type BeanBeltStyle = "none" | "cowboyBelt";
export type BeanPresetName = "kitchenGuy" | "cowboy";

export interface BeanCharacterAppearance {
  hair?: BeanHairStyle;
  hairColor?: string;
  hairHighlight?: string;
  hairShadow?: string;
  hat?: BeanHatStyle;
  hatColor?: string;
  hatBandColor?: string;
  glasses?: BeanGlassesStyle;
  facialHair?: BeanFacialHairStyle;
  facialHairColor?: string;
  mouthProp?: BeanMouthProp;
  outfit?: BeanOutfitStyle;
  shirtLit?: string;
  shirtMid?: string;
  shirtDark?: string;
  vestLit?: string;
  vestDark?: string;
  sheriffStar?: boolean;
  belt?: BeanBeltStyle;
  holster?: boolean;
  collarNotch?: boolean;
}

export interface BeanCharacter2DProps extends Mascot2DProps {
  /** Built-in character preset (defaults to `"kitchenGuy"`) */
  preset?: BeanPresetName;
  /** Per-field overrides layered on top of the chosen preset */
  appearance?: BeanCharacterAppearance;
}

export const BEAN_PRESETS: Record<BeanPresetName, Required<BeanCharacterAppearance>> = {
  kitchenGuy: {
    hair: "partedCowlick",
    hairColor: "#5F3C22",
    hairHighlight: "#96643D",
    hairShadow: "#3D2414",
    hat: "none",
    hatColor: "#F2E2BA",
    hatBandColor: "#6B4728",
    glasses: "round",
    facialHair: "none",
    facialHairColor: "#4A3A35",
    mouthProp: "none",
    outfit: "sweater",
    shirtLit: "#31C4AF",
    shirtMid: "#149B8B",
    shirtDark: "#09695F",
    vestLit: "#AD7C49",
    vestDark: "#7C522B",
    sheriffStar: false,
    belt: "none",
    holster: false,
    collarNotch: true,
  },
  cowboy: {
    hair: "none",
    hairColor: "#5F3C22",
    hairHighlight: "#96643D",
    hairShadow: "#3D2414",
    hat: "cowboy",
    hatColor: "#F2E2BA",
    hatBandColor: "#6B4728",
    glasses: "none",
    facialHair: "mustache",
    facialHairColor: "#4A3A35",
    mouthProp: "straw",
    outfit: "cowboyVest",
    shirtLit: "#3AD2B6",
    shirtMid: "#22B59B",
    shirtDark: "#117A69",
    vestLit: "#AD7C49",
    vestDark: "#7C522B",
    sheriffStar: true,
    belt: "cowboyBelt",
    holster: true,
    collarNotch: false,
  },
};

const HEAD_LIT = "#FFFFFF";
const HEAD_MID = "#F0ECEA";
const HEAD_SHADOW = "#D6CDC8";
const HEAD_RIM = "#BEB3AD";
const LENS_TINT = "rgba(214, 228, 240, 0.28)";
const MOUTH_FILL = "#5A1E28";
const TONGUE_FILL = "#E86E78";
const CREAM_STITCH = "#F5E4B8";
const BRASS_BTN = "#E8C65B";
const SHERIFF_STAR = "#F4F4F0";

/** Deterministic pseudo-random in [0, 1) */
const rnd = (seed: number, k: number): number => {
  const x = Math.sin(seed * 127.1 + k * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/**
 * Superellipse "bean" running clockwise on screen (right -> down -> left -> up).
 */
const blobPts = (cx: number, cy: number, B: BlobSpec, n = 72): P2[] => {
  const ph0 = rnd(B.seed, 11) * Math.PI * 2;
  const ph1 = rnd(B.seed, 12) * Math.PI * 2;
  const ph2 = rnd(B.seed, 13) * Math.PI * 2;
  const cosR = Math.cos(B.rot);
  const sinR = Math.sin(B.rot);
  const pts: P2[] = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2;
    const c = Math.cos(t);
    const s = Math.sin(t);
    const e = 2 / (s < 0 ? B.nTop : B.nBot);
    let X = Math.sign(c) * Math.abs(c) ** e;
    const Y = Math.sign(s) * Math.abs(s) ** e;
    X *= (1 + B.egg * Y) * (1 + B.asym * Math.sign(X));
    const r =
      1 +
      B.noise *
        (Math.cos(2 * t + ph0) + 0.7 * Math.cos(3 * t + ph1) + 0.5 * Math.cos(4 * t + ph2));
    const x = B.a * X * r;
    const y = B.b * Y * r;
    pts.push([cx + x * cosR - y * sinR, cy + x * sinR + y * cosR]);
  }
  return pts;
};

const ptsToPath = (pts: P2[], closed = true): string => {
  if (pts.length === 0) return "";
  let d = `M ${pts[0][0].toFixed(2)} ${pts[0][1].toFixed(2)}`;
  for (let i = 1; i < pts.length; i++) {
    d += ` L ${pts[i][0].toFixed(2)} ${pts[i][1].toFixed(2)}`;
  }
  return closed ? `${d} Z` : d;
};

/**
 * Calligraphic one-hemisphere thick-thin outline ring (`fillRule="evenodd"`).
 * Razor-thin (`wThin`) on the lit side, sweeping boldly up to `wThick` along the shaded hemisphere.
 */
const inkRingPath = (
  pts: P2[],
  wThin: number,
  wThick: number,
  thickRad: number,
  power = 1.35,
  seed = 1
): string => {
  const n = pts.length;
  let cx = 0;
  let cy = 0;
  for (const [x, y] of pts) {
    cx += x / n;
    cy += y / n;
  }
  const outer: P2[] = [];
  const inner: P2[] = [];
  for (let i = 0; i < n; i++) {
    const a = pts[(i + n - 1) % n];
    const b = pts[(i + 1) % n];
    const q = pts[i];
    let nx = b[1] - a[1];
    let ny = a[0] - b[0];
    const len = Math.hypot(nx, ny) || 1;
    nx /= len;
    ny /= len;
    const theta = Math.atan2(q[1] - cy, q[0] - cx);
    const u = Math.max(0, Math.cos(theta - thickRad));
    const w = wThin + (wThick - wThin) * Math.pow(u, power) + 0.35 * Math.sin(3 * theta + seed);
    const h = Math.max(0.9, 0.5 * w);
    outer.push([q[0] + nx * h, q[1] + ny * h]);
    inner.push([q[0] - nx * h, q[1] - ny * h]);
  }
  return `${ptsToPath(outer, true)} ${ptsToPath(inner.reverse(), true)}`;
};

/**
 * Tapered variable-width hand-inked quadratic curve filled polygon with rounded ends.
 */
const taperStrokePath = (
  p0: P2,
  ctrl: P2,
  p1: P2,
  wStart: number,
  wMid: number,
  wEnd: number,
  steps = 16
): string => {
  const left: P2[] = [];
  const right: P2[] = [];
  const evalQ = (t: number): P2 => {
    const s = 1 - t;
    return [
      s * s * p0[0] + 2 * s * t * ctrl[0] + t * t * p1[0],
      s * s * p0[1] + 2 * s * t * ctrl[1] + t * t * p1[1],
    ];
  };
  const evalT = (t: number): P2 => [
    2 * (1 - t) * (ctrl[0] - p0[0]) + 2 * t * (p1[0] - ctrl[0]),
    2 * (1 - t) * (ctrl[1] - p0[1]) + 2 * t * (p1[1] - ctrl[1]),
  ];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const pt = evalQ(t);
    const tg = evalT(t);
    const len = Math.hypot(tg[0], tg[1]) || 1;
    const nx = -tg[1] / len;
    const ny = tg[0] / len;
    const w =
      (1 - t) * (1 - 2 * t) * wStart +
      4 * t * (1 - t) * wMid +
      t * (2 * t - 1) * wEnd;
    const h = Math.max(0.5, w * 0.5);
    left.push([pt[0] + nx * h, pt[1] + ny * h]);
    right.push([pt[0] - nx * h, pt[1] - ny * h]);
  }
  const t0 = evalT(0);
  const l0 = Math.hypot(t0[0], t0[1]) || 1;
  const startCap: P2 = [
    p0[0] - (t0[0] / l0) * wStart * 0.45,
    p0[1] - (t0[1] / l0) * wStart * 0.45,
  ];
  const t1 = evalT(1);
  const l1 = Math.hypot(t1[0], t1[1]) || 1;
  const endCap: P2 = [
    p1[0] + (t1[0] / l1) * wEnd * 0.45,
    p1[1] + (t1[1] / l1) * wEnd * 0.45,
  ];
  return ptsToPath([startCap, ...left, endCap, ...right.reverse()], true);
};

const starPoints = (cx: number, cy: number, outerR: number, innerR: number): string => {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    pts.push(`${(cx + Math.cos(a) * r).toFixed(2)},${(cy + Math.sin(a) * r).toFixed(2)}`);
  }
  return pts.join(" ");
};

const renderStickArm = (
  side: "left" | "right",
  pose: MascotArmPose,
  sx: number,
  sy: number,
  thickRad: number,
  waveDeg = 0,
  reachScale = 1
): React.ReactNode => {
  const isL = side === "left";
  const dir = isL ? -1 : 1;

  let dx = 0;
  let dy = 0;
  let cx = 0;
  let cy = 0;
  let showMug = false;

  if (pose === "idle") {
    dx = dir * 28 * reachScale;
    dy = 104;
    cx = dir * 32 * reachScale;
    cy = 52;
  } else if (pose === "wave") {
    dx = dir * 74 * reachScale;
    dy = -88;
    cx = dir * 64 * reachScale;
    cy = -8;
  } else if (pose === "point") {
    dx = dir * 96 * reachScale;
    dy = -30;
    cx = dir * 48 * reachScale;
    cy = -4;
  } else if (pose === "mug") {
    dx = -dir * 34 * reachScale;
    dy = 76;
    cx = dir * 38 * reachScale;
    cy = 62;
    showMug = true;
  } else if (pose === "shrug") {
    dx = dir * 78 * reachScale;
    dy = -20;
    cx = dir * 50 * reachScale;
    cy = 40;
  } else if (pose === "hip") {
    dx = dir * 6 * reachScale;
    dy = 96;
    cx = dir * 60 * reachScale;
    cy = 48;
  } else if (pose === "think") {
    dx = -dir * 34 * reachScale;
    dy = -96;
    cx = dir * 48 * reachScale;
    cy = -16;
  }

  const hx = sx + dx;
  const hy = sy + dy;
  const armPath = taperStrokePath(
    [sx, sy],
    [sx + cx, sy + cy],
    [hx, hy],
    isL ? 9.8 : 10.8,
    isL ? 8.6 : 9.4,
    isL ? 7.2 : 7.8,
    18
  );

  const mugPts = blobPts(
    0,
    0,
    {
      a: 15.5,
      b: 18,
      nTop: 3.1,
      nBot: 2.7,
      egg: -0.06,
      asym: 0.04,
      rot: -0.06,
      noise: 0.02,
      seed: 707,
    },
    36
  );
  const mugOutline = inkRingPath(mugPts, 2.8, 7.2, thickRad, 1.35, 7);

  return (
    <g
      key={`beanchar-arm-${side}`}
      transform={waveDeg ? `rotate(${waveDeg}, ${sx}, ${sy})` : undefined}
    >
      <path d={armPath} fill={BEAN_INK} />
      <ellipse
        cx={hx}
        cy={hy}
        rx={isL ? 6.8 : 7.4}
        ry={isL ? 6.0 : 6.4}
        transform={`rotate(${isL ? -12 : 14}, ${hx}, ${hy})`}
        fill={BEAN_INK}
      />
      {showMug && (
        <g transform={`translate(${hx + 1}, ${hy - 4}) rotate(-5)`}>
          <path
            d={taperStrokePath([13, -8], [26, -6], [14, 10], 4.2, 5.6, 4.4, 12)}
            fill={BEAN_INK}
          />
          <path d={ptsToPath(mugPts, true)} fill="#FAF8F5" />
          <path
            d="M 4 -15 Q 11 0 3 16 L 16 16 L 16 -15 Z"
            fill="#C7CFDA"
            opacity={0.78}
          />
          <ellipse
            cx={0}
            cy={-14}
            rx={12.5}
            ry={3.4}
            fill="#4B3224"
            stroke={BEAN_INK}
            strokeWidth={2.4}
          />
          <path d={mugOutline} fill={BEAN_INK} fillRule="evenodd" />
        </g>
      )}
    </g>
  );
};

export const BeanCharacter2D: React.FC<BeanCharacter2DProps> = ({
  preset = "kitchenGuy",
  appearance,
  expression = "deadpan",
  mouthOpen = 0,
  blink = false,
  armLeft = "mug",
  armRight = "idle",
  armLeftWave = 0,
  armRightWave = 0,
  torsoTurn = 0,
  headFollowRatio = 1,
  headTurnOffset = 0,
  headTurn,
  clothesOnCylinder = true,
  lightAngle = -45,
  showDebugGrid = false,
  walkPhase = 0,
  walkAmount = 0,
  eyeLookX = 0,
  eyeLookY = 0,
  facing = 0,
  headTilt = 0,
  bob = 0,
  scale = 1,
  flipX = false,
  accentMotion = 0,
  width = 400,
  height = 780,
  className,
  style,
}) => {
  const uid = React.useId().replace(/:/g, "");
  const look: Required<BeanCharacterAppearance> = {
    ...BEAN_PRESETS[preset],
    ...appearance,
  };

  // 1. Normalized 360-degree yaw angles
  const tTurn = normalizeAngle(torsoTurn);
  const effectiveHeadTurn =
    headTurn !== undefined
      ? normalizeAngle(headTurn)
      : normalizeAngle(tTurn * headFollowRatio + headTurnOffset + facing * 0.35);
  const headZone = getHeadZone(effectiveHeadTurn);
  const profileDir = effectiveHeadTurn >= 0 ? 1 : -1;

  // 2. Map lightAngle (default -45 = top-left key light) to screen-space & thick outline direction
  const screenLightRad = ((lightAngle - 90) * Math.PI) / 180;
  const thickRad = Math.atan2(
    -Math.sin(screenLightRad) + 0.32,
    -Math.cos(screenLightRad) * 1.15
  );
  const lightDX = Math.cos(screenLightRad);
  const lightDY = Math.sin(screenLightRad);

  // 3. Locked tall, slimmer wide-shouldered pear-bean torso tucked directly under the chin
  const torsoRadius = 62;
  const torsoPts = blobPts(
    200,
    366,
    {
      a: torsoRadius * (0.86 + 0.14 * Math.abs(Math.cos(tTurn))),
      b: 122,
      nTop: 2.9,
      nBot: 2.55,
      egg: 0.03,
      asym: -0.05 * Math.cos(tTurn) + 0.055 * Math.sin(tTurn),
      rot: 0.04,
      noise: 0.016,
      seed: 204,
    },
    72
  );
  const torsoPath = ptsToPath(torsoPts, true);
  const torsoInk = inkRingPath(torsoPts, 3.4, 13.5, thickRad, 1.35, 23);

  const frontProj = clothesOnCylinder
    ? projectCylinder(0, tTurn, torsoRadius)
    : { angle: 0, visible: true, x: 0, scaleX: 1, z: 1 };
  const backProj = clothesOnCylinder
    ? projectCylinder(Math.PI, tTurn, torsoRadius)
    : { angle: Math.PI, visible: false, x: 0, scaleX: 0.06, z: -1 };
  const seamAngles = [-1.25, 1.25, -2.25, 2.25];

  // Shoulders anchored cleanly on wider upper torso
  const leftShoulder = projectCylinder(-Math.PI / 2, tTurn, 56);
  const rightShoulder = projectCylinder(Math.PI / 2, tTurn, 56);
  const shoulderY = 294;
  const leftShoulderX = 200 + leftShoulder.x;
  const rightShoulderX = 200 + rightShoulder.x;
  const leftArmInFront =
    leftShoulder.z > 0.05 ||
    (frontProj.z > 0.3 && (armLeft === "mug" || armLeft === "think"));
  const rightArmInFront =
    rightShoulder.z > 0.05 ||
    (frontProj.z > 0.3 && (armRight === "mug" || armRight === "think"));

  // Holster anchored on left hip (for cowboy)
  const holsterProj = projectCylinder(-1.35, tTurn, 62);
  const holsterInFront = holsterProj.z > -0.1;

  // Long lanky tapered stick A-stance legs
  const hipSpread = 23 * (0.46 + 0.54 * Math.abs(Math.cos(tTurn)));
  const hipCenterShift = Math.sin(tTurn) * 7;
  const leftHipX = 200 - hipSpread + hipCenterShift;
  const rightHipX = 200 + hipSpread + hipCenterShift;
  const hipY = 478;
  const footSpread = 44 * (0.44 + 0.56 * Math.abs(Math.cos(tTurn)));
  const footBaseY = 736;

  const wAmt = Math.max(0, Math.min(1, walkAmount || (walkPhase !== 0 ? 1 : 0)));
  const legSwingL = Math.sin(walkPhase) * 28 * wAmt;
  const legSwingR = -Math.sin(walkPhase) * 28 * wAmt;
  const legLiftL = Math.max(0, Math.sin(walkPhase)) * -18 * wAmt;
  const legLiftR = Math.max(0, -Math.sin(walkPhase)) * -18 * wAmt;
  const waddleTilt = Math.sin(walkPhase) * 3.5 * wAmt;

  const footLX = 200 - footSpread + hipCenterShift + legSwingL;
  const footRX = 200 + footSpread + hipCenterShift + legSwingR;
  const footLY = footBaseY + legLiftL;
  const footRY = footBaseY + legLiftR;
  const footDir = Math.sin(tTurn) >= -0.15 ? 1 : -1;

  const legLPath = taperStrokePath(
    [leftHipX, hipY],
    [(leftHipX + footLX) * 0.5 - 3, (hipY + footLY) * 0.5],
    [footLX, footLY],
    9.8,
    8.6,
    7.4,
    14
  );
  const legRPath = taperStrokePath(
    [rightHipX, hipY],
    [(rightHipX + footRX) * 0.5 + 4, (hipY + footRY) * 0.5],
    [footRX, footRY],
    11.0,
    9.8,
    8.2,
    14
  );
  const footLPath = taperStrokePath(
    [footLX - 1, footLY],
    [footLX + footDir * 7, footLY + 4],
    [footLX + footDir * 16, footLY + 5],
    7.8,
    6.4,
    4.2,
    8
  );
  const footRPath = taperStrokePath(
    [footRX - 1, footRY],
    [footRX + footDir * 8, footRY + 4],
    [footRX + footDir * 18, footRY + 6],
    8.4,
    7.0,
    4.6,
    8
  );

  // 4. Locked organic hand-warped bean head contour
  const headPts = blobPts(
    200,
    182,
    {
      a: 105,
      b: 96,
      nTop: 1.82,
      nBot: 2.28,
      egg: 0.065,
      asym: 0.045 * Math.cos(effectiveHeadTurn) + 0.03 * Math.sin(effectiveHeadTurn),
      rot: -0.065,
      noise: 0.018,
      seed: 106,
    },
    72
  );
  const headPath = ptsToPath(headPts, true);
  const headInk = inkRingPath(headPts, 3.0, 15.5, thickRad, 1.35, 11);

  // Spherical head projection (Zone 1: Front -> 3/4)
  const clampedZone1Turn = Math.max(-1.05, Math.min(1.05, effectiveHeadTurn));
  const headShiftX = Math.sin(clampedZone1Turn) * 58;
  const faceScaleX = Math.max(0.54, Math.cos(clampedZone1Turn * 0.8));
  const tuftShiftX = Math.sin(clampedZone1Turn) * 16;
  const tuftFlutter = Math.sin(accentMotion * (Math.PI / 180)) * 4;

  const open = Math.max(0, Math.min(1, mouthOpen));
  const px = Math.max(-1, Math.min(1, eyeLookX)) * 3.5;
  const py = Math.max(-1, Math.min(1, eyeLookY)) * 2.5;

  // Shared eye coordinates
  const leftEyeX = 180;
  const rightEyeX = 222;
  const eyeY = look.glasses === "round" ? 184 : 182;

  const lensPtsL = blobPts(
    leftEyeX,
    eyeY,
    { a: 18.2, b: 17.6, nTop: 2.1, nBot: 2.0, egg: 0.04, asym: -0.04, rot: -0.06, noise: 0.018, seed: 31 },
    36
  );
  const lensPtsR = blobPts(
    rightEyeX,
    eyeY + 1,
    { a: 18.8, b: 17.2, nTop: 2.0, nBot: 2.15, egg: 0.05, asym: 0.04, rot: 0.05, noise: 0.018, seed: 32 },
    36
  );
  const lensPathL = ptsToPath(lensPtsL, true);
  const lensPathR = ptsToPath(lensPtsR, true);
  const lensInkL = inkRingPath(lensPtsL, 3.2, 6.6, thickRad, 1.35, 31);
  const lensInkR = inkRingPath(lensPtsR, 3.2, 6.6, thickRad, 1.35, 32);

  const profLensPts = blobPts(
    256,
    184,
    { a: 15.5, b: 18, nTop: 2.05, nBot: 2.1, egg: 0.04, asym: 0.04, rot: 0.04, noise: 0.018, seed: 44 },
    32
  );
  const profLensPath = ptsToPath(profLensPts, true);
  const profLensInk = inkRingPath(profLensPts, 3.2, 6.6, thickRad, 1.35, 44);

  const lensClipL = `beanchar-lensL-${uid}`;
  const lensClipR = `beanchar-lensR-${uid}`;
  const profLensClip = `beanchar-profLens-${uid}`;
  const headClipId = `beanchar-head-${uid}`;
  const torsoClipId = `beanchar-torso-${uid}`;
  const headGradId = `beanchar-headGrad-${uid}`;
  const torsoGradId = `beanchar-torsoGrad-${uid}`;
  const hatGradId = `beanchar-hatGrad-${uid}`;
  const vestGradId = `beanchar-vestGrad-${uid}`;

  const hgx = 50 + lightDX * 22;
  const hgy = 44 + lightDY * 22;
  const tgx1 = 50 + lightDX * 48;
  const tgy1 = 44 + lightDY * 32;
  const tgx2 = 50 - lightDX * 48;
  const tgy2 = 56 - lightDY * 32;

  const renderLensInterior = (cx: number, cy: number, isLeft: boolean, clipId: string) => {
    if (blink) {
      return (
        <g clipPath={`url(#${clipId})`}>
          <path
            d={taperStrokePath([cx - 17, cy + 1], [cx, cy + 6], [cx + 17, cy + 1], 3.4, 5.4, 3.4, 10)}
            fill={BEAN_INK}
          />
        </g>
      );
    }
    if (expression === "deadpan" || expression === "smug") {
      const yInner = expression === "smug" ? cy - 2.5 : cy - (isLeft ? 3.5 : 4.5);
      const yOuter = expression === "smug" ? cy + (isLeft ? 1.5 : -4) : cy - (isLeft ? 0.5 : 2.5);
      const lidLeftY = isLeft ? yOuter : yInner;
      const lidRightY = isLeft ? yInner : yOuter;
      return (
        <g clipPath={`url(#${clipId})`}>
          <rect x={cx - 24} y={cy - 24} width={48} height={48} fill={HEAD_LIT} />
          <rect x={cx - 24} y={cy - 24} width={48} height={48} fill={LENS_TINT} />
          <ellipse
            cx={cx + (isLeft ? 2 : -1) + px * 0.55}
            cy={cy + 3.5 + py * 0.4}
            rx={4.6}
            ry={4.8}
            fill={BEAN_INK}
          />
          <path
            d={`M ${cx - 24} ${lidLeftY} L ${cx + 24} ${lidRightY} L ${cx + 24} ${cy - 24} L ${cx - 24} ${cy - 24} Z`}
            fill={HEAD_MID}
          />
          <path
            d={taperStrokePath(
              [cx - 20, lidLeftY],
              [cx, (lidLeftY + lidRightY) * 0.5 + 1.2],
              [cx + 20, lidRightY],
              3.6,
              5.4,
              3.8,
              10
            )}
            fill={BEAN_INK}
          />
        </g>
      );
    }
    if (expression === "shock") {
      return (
        <g clipPath={`url(#${clipId})`}>
          <rect x={cx - 24} y={cy - 24} width={48} height={48} fill="#FFFFFF" />
          <circle cx={cx + px * 0.35} cy={cy + py * 0.35} r={3.4} fill={BEAN_INK} />
        </g>
      );
    }
    if (expression === "happy" || expression === "excited") {
      return (
        <g clipPath={`url(#${clipId})`}>
          <rect x={cx - 24} y={cy - 24} width={48} height={48} fill={HEAD_LIT} />
          <rect x={cx - 24} y={cy - 24} width={48} height={48} fill={LENS_TINT} />
          <ellipse cx={cx + px * 0.45} cy={cy + 1 + py * 0.4} rx={5.2} ry={5.8} fill={BEAN_INK} />
        </g>
      );
    }
    return (
      <g clipPath={`url(#${clipId})`}>
        <rect x={cx - 24} y={cy - 24} width={48} height={48} fill="#FFFFFF" />
        <rect x={cx - 24} y={cy - 24} width={48} height={48} fill={LENS_TINT} />
        <ellipse cx={cx + px * 0.6} cy={cy + 1 + py * 0.5} rx={4.8} ry={5.2} fill={BEAN_INK} />
      </g>
    );
  };

  /** Compact bold bare eyes (no glasses, e.g. cowboy reference) */
  const renderBareEye = (cx: number, cy: number, isLeft: boolean) => {
    if (blink) {
      return (
        <path
          d={taperStrokePath([cx - 10, cy + 1], [cx, cy + 5], [cx + 10, cy + 1], 3.6, 5.8, 3.6, 10)}
          fill={BEAN_INK}
        />
      );
    }
    if (expression === "deadpan" || expression === "smug") {
      const lidTilt = expression === "smug" ? (isLeft ? 2 : -1.5) : isLeft ? 0.5 : -0.5;
      return (
        <g>
          <ellipse cx={cx + px * 0.4} cy={cy + 3 + py * 0.3} rx={7.0} ry={7.6} fill={BEAN_INK} />
          <rect x={cx - 11} y={cy - 8} width={22} height={10} fill={HEAD_LIT} transform={`rotate(${lidTilt * 3}, ${cx}, ${cy})`} />
          <path
            d={taperStrokePath(
              [cx - 10, cy + 0.5 - lidTilt],
              [cx, cy + 1.5],
              [cx + 10, cy + 0.5 + lidTilt],
              4.6,
              6.2,
              4.4,
              10
            )}
            fill={BEAN_INK}
          />
        </g>
      );
    }
    if (expression === "shock") {
      return (
        <g>
          <circle cx={cx} cy={cy} r={10} fill="#FFFFFF" stroke={BEAN_INK} strokeWidth={4.2} />
          <circle cx={cx + px * 0.35} cy={cy + py * 0.35} r={3.2} fill={BEAN_INK} />
        </g>
      );
    }
    return (
      <ellipse
        cx={cx + px * 0.45}
        cy={cy + 1 + py * 0.4}
        rx={expression === "curious" ? 6.2 : 5.8}
        ry={expression === "curious" ? 8.2 : 7.8}
        fill={BEAN_INK}
      />
    );
  };

  const renderBrows = (offsetY = 0) => {
    const hasGlasses = look.glasses === "round";
    const byL = eyeY - (hasGlasses ? 26 : 22) + offsetY;
    const byR = eyeY - (hasGlasses ? 24 : 21) + offsetY;
    const wBoost = hasGlasses ? 0 : 1.4;
    if (expression === "deadpan") {
      return (
        <g fill={BEAN_INK}>
          <path
            d={taperStrokePath(
              [leftEyeX - 11, byL + (hasGlasses ? -1 : 1)],
              [leftEyeX + 1, byL + (hasGlasses ? -5 : -1)],
              [leftEyeX + 13, byL + (hasGlasses ? 3 : 2)],
              2.8 + wBoost * 0.5,
              5.6 + wBoost,
              3.4 + wBoost * 0.5,
              10
            )}
          />
          <path
            d={taperStrokePath(
              [rightEyeX - 12, byR + (hasGlasses ? 4 : 2)],
              [rightEyeX + 1, byR + (hasGlasses ? 1 : -1)],
              [rightEyeX + 13, byR + (hasGlasses ? 2 : 1)],
              3.8 + wBoost * 0.5,
              5.2 + wBoost,
              2.6 + wBoost * 0.5,
              10
            )}
          />
        </g>
      );
    }
    if (expression === "shock") {
      return (
        <g fill={BEAN_INK}>
          <path
            d={taperStrokePath(
              [leftEyeX - 12, byL - 6],
              [leftEyeX, byL - 16],
              [leftEyeX + 12, byL - 6],
              2.6 + wBoost * 0.4,
              5.4 + wBoost,
              2.6 + wBoost * 0.4,
              10
            )}
          />
          <path
            d={taperStrokePath(
              [rightEyeX - 12, byR - 6],
              [rightEyeX, byR - 16],
              [rightEyeX + 12, byR - 6],
              2.6 + wBoost * 0.4,
              5.4 + wBoost,
              2.6 + wBoost * 0.4,
              10
            )}
          />
        </g>
      );
    }
    if (expression === "curious") {
      return (
        <g fill={BEAN_INK}>
          <path
            d={taperStrokePath(
              [leftEyeX - 11, byL + 1],
              [leftEyeX, byL - 3],
              [leftEyeX + 11, byL + 2],
              3.0 + wBoost * 0.4,
              5.2 + wBoost,
              2.8 + wBoost * 0.4,
              10
            )}
          />
          <path
            d={taperStrokePath(
              [rightEyeX - 11, byR - 5],
              [rightEyeX, byR - 14],
              [rightEyeX + 12, byR - 6],
              3.0 + wBoost * 0.4,
              5.4 + wBoost,
              2.6 + wBoost * 0.4,
              10
            )}
          />
        </g>
      );
    }
    if (expression === "smug") {
      return (
        <g fill={BEAN_INK}>
          <path
            d={taperStrokePath(
              [leftEyeX - 12, byL + 3],
              [leftEyeX, byL + 5],
              [leftEyeX + 12, byL + 6],
              3.2 + wBoost * 0.4,
              5.2 + wBoost,
              3.0 + wBoost * 0.4,
              10
            )}
          />
          <path
            d={taperStrokePath(
              [rightEyeX - 11, byR - 1],
              [rightEyeX + 1, byR - 10],
              [rightEyeX + 13, byR - 2],
              3.0 + wBoost * 0.4,
              5.4 + wBoost,
              2.6 + wBoost * 0.4,
              10
            )}
          />
        </g>
      );
    }
    return (
      <g fill={BEAN_INK}>
        <path
          d={taperStrokePath(
            [leftEyeX - 11, byL - 1],
            [leftEyeX, byL - 9],
            [leftEyeX + 11, byL - 1],
            2.8 + wBoost * 0.4,
            5.2 + wBoost,
            2.8 + wBoost * 0.4,
            10
          )}
        />
        <path
          d={taperStrokePath(
            [rightEyeX - 11, byR - 1],
            [rightEyeX, byR - 9],
            [rightEyeX + 11, byR - 1],
            2.8 + wBoost * 0.4,
            5.2 + wBoost,
            2.8 + wBoost * 0.4,
            10
          )}
        />
      </g>
    );
  };

  const renderMouth = (mx: number, my: number) => {
    if (open > 0.12) {
      const mh = 5 + open * 16;
      const mw = 9 + open * 8;
      return (
        <g>
          <ellipse
            cx={mx}
            cy={my + mh * 0.25}
            rx={mw}
            ry={mh * 0.62}
            fill={MOUTH_FILL}
            stroke={BEAN_INK}
            strokeWidth={4.2}
          />
          {open > 0.35 && (
            <ellipse cx={mx} cy={my + mh * 0.52} rx={mw * 0.55} ry={mh * 0.24} fill={TONGUE_FILL} />
          )}
        </g>
      );
    }
    if (expression === "happy" || expression === "excited") {
      return (
        <path
          d={taperStrokePath([mx - 12, my - 2], [mx, my + 10], [mx + 12, my - 2], 3.0, 5.2, 3.0, 12)}
          fill={BEAN_INK}
        />
      );
    }
    if (expression === "smug") {
      return (
        <path
          d={taperStrokePath([mx - 9, my + 3], [mx + 2, my + 5], [mx + 12, my - 3], 2.8, 5.0, 2.8, 12)}
          fill={BEAN_INK}
        />
      );
    }
    if (expression === "shock") {
      return (
        <ellipse cx={mx} cy={my + 4} rx={7.2} ry={9.2} fill={MOUTH_FILL} stroke={BEAN_INK} strokeWidth={4.2} />
      );
    }
    if (expression === "curious") {
      return (
        <ellipse cx={mx} cy={my + 3} rx={4.8} ry={4.6} fill="none" stroke={BEAN_INK} strokeWidth={4.0} />
      );
    }
    return (
      <path
        d={taperStrokePath([mx - 7.5, my + 1.5], [mx + 0.5, my - 0.5], [mx + 7.5, my + 4.5], 3.0, 5.4, 2.4, 10)}
        fill={BEAN_INK}
      />
    );
  };

  /** Bushy walrus moustache (front & profile) */
  const renderMustacheFront = (mx: number, my: number) => (
    <g>
      <path
        d={`M ${mx - 31} ${my + 6} Q ${mx - 35} ${my - 14} ${mx - 14} ${my - 18} Q ${mx} ${my - 22} ${mx + 14} ${my - 18} Q ${mx + 35} ${my - 14} ${mx + 31} ${my + 6} Q ${mx + 24} ${my + 16} ${mx + 12} ${my + 12} Q ${mx} ${my + 8} ${mx - 12} ${my + 12} Q ${mx - 24} ${my + 16} ${mx - 31} ${my + 6} Z`}
        fill={look.facialHairColor}
        stroke={BEAN_INK}
        strokeWidth={4.6}
        strokeLinejoin="round"
      />
      {/* Vertical bristle ticks */}
      <g stroke="#7C665E" strokeWidth={2.4} strokeLinecap="round" opacity={0.85}>
        <line x1={mx - 19} y1={my - 9} x2={mx - 20} y2={my + 3} />
        <line x1={mx - 10} y1={my - 12} x2={mx - 10} y2={my + 1} />
        <line x1={mx} y1={my - 13} x2={mx} y2={my - 1} />
        <line x1={mx + 10} y1={my - 12} x2={mx + 10} y2={my + 1} />
        <line x1={mx + 19} y1={my - 9} x2={mx + 20} y2={my + 3} />
      </g>
    </g>
  );

  const renderMustacheProfile = (mx: number, my: number) => (
    <g>
      <path
        d={`M ${mx - 18} ${my - 10} Q ${mx + 2} ${my - 18} ${mx + 16} ${my - 4} Q ${mx + 20} ${my + 10} ${mx + 6} ${my + 12} Q ${mx - 10} ${my + 11} ${mx - 18} ${my - 10} Z`}
        fill={look.facialHairColor}
        stroke={BEAN_INK}
        strokeWidth={4.4}
        strokeLinejoin="round"
      />
      <g stroke="#7C665E" strokeWidth={2.2} strokeLinecap="round" opacity={0.85}>
        <line x1={mx - 6} y1={my - 8} x2={mx - 5} y2={my + 2} />
        <line x1={mx + 3} y1={my - 7} x2={mx + 5} y2={my + 3} />
      </g>
    </g>
  );

  /** Golden wheat chewing straw */
  const renderStrawFront = (mx: number, my: number) => (
    <g>
      <path
        d={`M ${mx - 6} ${my + 2} Q ${mx - 36} ${my + 8} ${mx - 56} ${my + 28}`}
        fill="none"
        stroke={BEAN_INK}
        strokeWidth={9.5}
        strokeLinecap="round"
      />
      <path
        d={`M ${mx - 6} ${my + 2} Q ${mx - 36} ${my + 8} ${mx - 56} ${my + 28}`}
        fill="none"
        stroke="#EFE08B"
        strokeWidth={4.5}
        strokeLinecap="round"
      />
      {/* Frayed tip strands */}
      <g stroke={BEAN_INK} strokeWidth={2.4} strokeLinecap="round">
        <line x1={mx - 56} y1={my + 28} x2={mx - 65} y2={my + 32} />
        <line x1={mx - 55} y1={my + 28} x2={mx - 59} y2={my + 39} />
        <line x1={mx - 56} y1={my + 27} x2={mx - 68} y2={my + 25} />
      </g>
    </g>
  );

  const renderStrawProfile = (mx: number, my: number) => (
    <g>
      <path
        d={`M ${mx + 2} ${my + 3} Q ${mx + 26} ${my + 8} ${mx + 44} ${my + 24}`}
        fill="none"
        stroke={BEAN_INK}
        strokeWidth={9}
        strokeLinecap="round"
      />
      <path
        d={`M ${mx + 2} ${my + 3} Q ${mx + 26} ${my + 8} ${mx + 44} ${my + 24}`}
        fill="none"
        stroke="#EFE08B"
        strokeWidth={4.2}
        strokeLinecap="round"
      />
      <g stroke={BEAN_INK} strokeWidth={2.2} strokeLinecap="round">
        <line x1={mx + 44} y1={my + 24} x2={mx + 53} y2={my + 26} />
        <line x1={mx + 43} y1={my + 24} x2={mx + 48} y2={my + 33} />
      </g>
    </g>
  );

  /** Unclipped wide-brimmed cowboy hat adapting smoothly across front / profile / back */
  const renderCowboyHat = () => {
    const shiftX = headZone === "front" ? headShiftX * 0.2 : 0;
    const isProfile = headZone === "profile";
    const isBack = headZone === "back";
    const crownW = isProfile ? 132 : 112;
    const brimLeftX = isProfile ? 48 : 34;
    const brimRightX = isProfile ? 344 : 366;

    return (
      <g
        transform={`translate(${shiftX}, 0) ${
          isProfile ? `translate(200, 0) scale(${profileDir}, 1) translate(-200, 0)` : ""
        }`}
      >
        {/* Pinched crown */}
        <path
          d={
            isBack
              ? "M 140 120 Q 144 64 166 52 Q 200 66 234 52 Q 256 64 260 120 Z"
              : isProfile
              ? "M 134 118 Q 142 54 176 48 Q 208 60 232 50 Q 256 58 266 118 Z"
              : `M ${200 - crownW * 0.52} 118 Q ${200 - crownW * 0.44} 48 ${200 - crownW * 0.24} 44 Q 200 62 ${200 + crownW * 0.24} 44 Q ${200 + crownW * 0.44} 48 ${200 + crownW * 0.52} 118 Z`
          }
          fill={`url(#${hatGradId})`}
          stroke={BEAN_INK}
          strokeWidth={6.5}
          strokeLinejoin="round"
        />
        {/* Subtle crease line inside crown */}
        {!isBack && (
          <path
            d={
              isProfile
                ? "M 164 62 Q 198 76 232 62"
                : "M 184 58 Q 200 80 216 58"
            }
            fill="none"
            stroke="#B49A6E"
            strokeWidth={4}
            strokeLinecap="round"
            opacity={0.75}
          />
        )}
        {/* Dark brown leather hatband */}
        <path
          d={
            isProfile
              ? "M 134 114 Q 200 122 266 114 L 264 98 Q 200 106 136 98 Z"
              : "M 142 114 Q 200 124 258 114 L 256 97 Q 200 107 144 97 Z"
          }
          fill={look.hatBandColor}
          stroke={BEAN_INK}
          strokeWidth={5}
          strokeLinejoin="round"
        />
        {/* Wide curved upturned brim */}
        <path
          d={
            isProfile
              ? `M ${brimLeftX} 102 Q 126 112 200 118 Q 278 124 ${brimRightX} 116 Q 278 140 200 136 Q 122 134 ${brimLeftX} 102 Z`
              : `M ${brimLeftX} 108 Q 112 114 200 122 Q 288 114 ${brimRightX} 106 Q 296 136 200 138 Q 104 136 ${brimLeftX} 108 Z`
          }
          fill={look.hatColor}
          stroke={BEAN_INK}
          strokeWidth={6.5}
          strokeLinejoin="round"
        />
        {/* Soft underside brim shadow */}
        <path
          d={
            isProfile
              ? `M 94 122 Q 200 138 308 126 Q 268 136 200 135 Q 132 133 94 122 Z`
              : `M 78 120 Q 200 138 322 120 Q 284 136 200 137 Q 116 136 78 120 Z`
          }
          fill="#BCA070"
          opacity={0.7}
        />
      </g>
    );
  };

  /** Leather gun holster on hip (depth-sorted) */
  const renderHolster = () => {
    const hx = 200 + holsterProj.x * 0.92;
    const hy = 456;
    const scaleX = Math.max(0.42, Math.abs(holsterProj.z) * 0.65 + 0.35);
    const tilt = holsterProj.x < 0 ? 10 : -10;
    return (
      <g transform={`translate(${hx}, ${hy}) rotate(${tilt}) scale(${scaleX}, 1)`}>
        {/* Revolver grip peeking out top */}
        <path
          d="M -9 -22 Q -2 -34 10 -24 L 8 -2 L -11 -2 Z"
          fill="#C8CED6"
          stroke={BEAN_INK}
          strokeWidth={5}
          strokeLinejoin="round"
        />
        {/* Dark leather holster strap */}
        <rect
          x={-16}
          y={-6}
          width={32}
          height={14}
          rx={5}
          fill="#4A3222"
          stroke={BEAN_INK}
          strokeWidth={4.5}
        />
        {/* Tapered stitched leather sheath */}
        <path
          d="M -16 6 L 16 6 L 10 68 Q 0 80 -10 68 Z"
          fill="#573D2B"
          stroke={BEAN_INK}
          strokeWidth={5.5}
          strokeLinejoin="round"
        />
        {/* Cream stitching ticks */}
        <path
          d="M -10 14 L -6 62 M 10 14 L 6 62"
          fill="none"
          stroke={CREAM_STITCH}
          strokeWidth={2}
          strokeDasharray="4 4"
          opacity={0.85}
        />
        {/* Tiny dangling leather tie cord */}
        <path
          d="M 4 74 Q 14 86 6 98"
          fill="none"
          stroke={BEAN_INK}
          strokeWidth={3.5}
          strokeLinecap="round"
        />
      </g>
    );
  };

  // Hair cowlick geometry (used only when look.hair === "partedCowlick")
  const tuftX = 191 + tuftShiftX;
  const tuftFill = `M ${tuftX - 24} 110 Q ${tuftX - 10} 88 ${tuftX + 1 + tuftFlutter * 0.4} 58 Q ${tuftX - 14} 52 ${tuftX - 12} 48 Q ${tuftX + 4} 50 ${tuftX + 14} 78 Q ${tuftX + 20} 96 ${tuftX + 25} 110 Z`;
  const tuftLeftEdge = taperStrokePath(
    [tuftX - 23, 100],
    [tuftX - 11, 80],
    [tuftX - 3 + tuftFlutter * 0.35, 50],
    5.8,
    4.6,
    2.6,
    12
  );
  const tuftRightEdge = taperStrokePath(
    [tuftX - 3 + tuftFlutter * 0.35, 50],
    [tuftX + 13, 72],
    [tuftX + 22, 102],
    2.6,
    5.4,
    7.8,
    12
  );
  const backShadowPath = "M 102 204 Q 198 232 298 202 L 306 238 L 94 238 Z";

  // Cowboy vest cylindrical panel projections
  const vestOpenLeft = projectCylinder(-0.46, tTurn, torsoRadius);
  const vestOpenRight = projectCylinder(0.46, tTurn, torsoRadius);
  const showBackVest = Math.abs(tTurn) > Math.PI * 0.58;

  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 400 780"
      className={className}
      style={{
        overflow: "visible",
        transform: `scale(${flipX ? -scale : scale}, ${scale})`,
        transformOrigin: "center bottom",
        ...style,
      }}
    >
      <defs>
        <clipPath id={headClipId}>
          <path d={headPath} />
        </clipPath>
        <clipPath id={torsoClipId}>
          <path d={torsoPath} />
        </clipPath>
        <clipPath id={lensClipL}>
          <path d={lensPathL} />
        </clipPath>
        <clipPath id={lensClipR}>
          <path d={lensPathR} />
        </clipPath>
        <clipPath id={profLensClip}>
          <path d={profLensPath} />
        </clipPath>
        <radialGradient
          id={headGradId}
          cx={`${hgx}%`}
          cy={`${hgy}%`}
          r="74%"
          fx={`${hgx}%`}
          fy={`${hgy}%`}
        >
          <stop offset="0%" stopColor={HEAD_LIT} />
          <stop offset="58%" stopColor={HEAD_LIT} />
          <stop offset="80%" stopColor={HEAD_MID} />
          <stop offset="93%" stopColor={HEAD_SHADOW} />
          <stop offset="100%" stopColor={HEAD_RIM} />
        </radialGradient>
        <linearGradient
          id={torsoGradId}
          x1={`${tgx1}%`}
          y1={`${tgy1}%`}
          x2={`${tgx2}%`}
          y2={`${tgy2}%`}
        >
          <stop offset="0%" stopColor={look.shirtLit} />
          <stop offset="28%" stopColor={look.shirtMid} />
          <stop offset="70%" stopColor={look.shirtMid} />
          <stop offset="100%" stopColor={look.shirtDark} />
        </linearGradient>
        <linearGradient id={hatGradId} x1="20%" y1="15%" x2="85%" y2="95%">
          <stop offset="0%" stopColor={look.hatColor} />
          <stop offset="62%" stopColor={look.hatColor} />
          <stop offset="100%" stopColor="#CBB489" />
        </linearGradient>
        <linearGradient id={vestGradId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={look.vestLit} />
          <stop offset="100%" stopColor={look.vestDark} />
        </linearGradient>
      </defs>

      <g transform={`translate(0, ${bob}) rotate(${waddleTilt}, 200, 640)`}>
        {/* Ground shadow ellipse */}
        <ellipse cx={200} cy={742} rx={68} ry={11} fill="rgba(49, 33, 25, 0.16)" />

        {/* Back holster (when turned away) */}
        {look.holster && !holsterInFront && renderHolster()}

        {/* Back Arm (far side from camera) */}
        {!leftArmInFront &&
          renderStickArm("left", armLeft, leftShoulderX, shoulderY, thickRad, armLeftWave, 1)}
        {!rightArmInFront &&
          renderStickArm("right", armRight, rightShoulderX, shoulderY, thickRad, armRightWave, 1)}

        {/* Long Lanky Tapered Stick A-Stance Legs */}
        <g fill={BEAN_INK}>
          <path d={legLPath} />
          <path d={legRPath} />
          <path d={footLPath} />
          <path d={footRPath} />
        </g>

        {/* Locked Tall/Slim Wide-Shouldered Pear-Bean Torso */}
        <g>
          <path d={torsoPath} fill={`url(#${torsoGradId})`} />
          <g clipPath={`url(#${torsoClipId})`}>
            {/* Subtle warm-lit rim sheen along lit edge */}
            <path
              d={taperStrokePath([150, 294], [142, 378], [156, 468], 3, 11, 3, 14)}
              fill="#62E2D2"
              opacity={0.34}
            />

            {/* Outfit: Open Leather Cowboy Vest */}
            {look.outfit === "cowboyVest" && (
              <g>
                {showBackVest ? (
                  <>
                    <rect x={120} y={240} width={160} height={260} fill={`url(#${vestGradId})`} />
                    {backProj.visible && (
                      <path
                        d={taperStrokePath(
                          [200 + backProj.x, 268],
                          [200 + backProj.x - 1, 360],
                          [200 + backProj.x + 1, 452],
                          2.6,
                          4.0,
                          2.6,
                          12
                        )}
                        fill={look.vestDark}
                        stroke={CREAM_STITCH}
                        strokeWidth={1.6}
                        strokeDasharray="5 5"
                      />
                    )}
                  </>
                ) : (
                  <>
                    {/* Left leather vest panel */}
                    {vestOpenLeft.z > -0.2 && (
                      <g>
                        <path
                          d={`M 120 240 L ${200 + vestOpenLeft.x} 240 Q ${200 + vestOpenLeft.x - 4} 364 ${200 + vestOpenLeft.x + 2} 496 L 120 496 Z`}
                          fill={look.vestLit}
                          stroke={BEAN_INK}
                          strokeWidth={4.5}
                          strokeLinejoin="round"
                        />
                        <path
                          d={`M ${200 + vestOpenLeft.x - 7} 260 Q ${200 + vestOpenLeft.x - 11} 348 ${200 + vestOpenLeft.x - 5} 444`}
                          fill="none"
                          stroke={CREAM_STITCH}
                          strokeWidth={2.2}
                          strokeDasharray="5 5"
                        />
                        {look.sheriffStar && vestOpenLeft.z > 0.35 && (
                          <polygon
                            points={starPoints(200 + vestOpenLeft.x - 19, 314, 10, 4.5)}
                            fill={SHERIFF_STAR}
                            stroke={BEAN_INK}
                            strokeWidth={2.6}
                            strokeLinejoin="round"
                          />
                        )}
                      </g>
                    )}
                    {/* Right leather vest panel */}
                    {vestOpenRight.z > -0.2 && (
                      <g>
                        <path
                          d={`M 280 240 L ${200 + vestOpenRight.x} 240 Q ${200 + vestOpenRight.x + 4} 364 ${200 + vestOpenRight.x - 2} 496 L 280 496 Z`}
                          fill={look.vestDark}
                          stroke={BEAN_INK}
                          strokeWidth={4.5}
                          strokeLinejoin="round"
                        />
                        <path
                          d={`M ${200 + vestOpenRight.x + 7} 260 Q ${200 + vestOpenRight.x + 11} 348 ${200 + vestOpenRight.x + 5} 444`}
                          fill="none"
                          stroke={CREAM_STITCH}
                          strokeWidth={2.2}
                          strokeDasharray="5 5"
                        />
                        {/* Two brass buttons */}
                        <circle
                          cx={200 + vestOpenRight.x + 16}
                          cy={346}
                          r={5.2}
                          fill={BRASS_BTN}
                          stroke={BEAN_INK}
                          strokeWidth={2.4}
                        />
                        <circle
                          cx={200 + vestOpenRight.x + 15}
                          cy={394}
                          r={5.2}
                          fill={BRASS_BTN}
                          stroke={BEAN_INK}
                          strokeWidth={2.4}
                        />
                      </g>
                    )}
                  </>
                )}
              </g>
            )}

            {/* Sweater collar notch */}
            {look.collarNotch && frontProj.visible && (
              <g transform={`translate(${200 + frontProj.x}, 278) scale(${frontProj.scaleX}, 1)`}>
                <path
                  d="M -7 0 Q 0 18 7 0 Z"
                  fill="#FAF9F6"
                  stroke={BEAN_INK}
                  strokeWidth={2.4}
                  strokeLinejoin="round"
                />
                <path
                  d={taperStrokePath([0, 12], [0.6, 24], [0, 34], 3.4, 2.8, 1.8, 8)}
                  fill={BEAN_INK}
                />
              </g>
            )}
            {look.outfit === "sweater" && backProj.visible && (
              <g transform={`translate(${200 + backProj.x}, 292) scale(${backProj.scaleX}, 1)`}>
                <path
                  d={taperStrokePath([0, 8], [-2, 88], [2, 178], 2.5, 4.5, 2.5, 12)}
                  fill={look.shirtDark}
                  opacity={0.45}
                />
              </g>
            )}

            {/* Cowboy Western Belt & Silver-Gold Buckle */}
            {look.belt === "cowboyBelt" && (
              <g>
                <rect
                  x={122}
                  y={442}
                  width={156}
                  height={20}
                  fill="#4A3222"
                  stroke={BEAN_INK}
                  strokeWidth={4}
                />
                {frontProj.visible && (
                  <g transform={`translate(${200 + frontProj.x}, 452) scale(${frontProj.scaleX}, 1)`}>
                    <ellipse
                      cx={0}
                      cy={0}
                      rx={20}
                      ry={13}
                      fill="#EBE9E2"
                      stroke={BEAN_INK}
                      strokeWidth={4}
                    />
                    <ellipse
                      cx={0}
                      cy={0}
                      rx={8}
                      ry={5.5}
                      fill="#E6C25A"
                      stroke={BEAN_INK}
                      strokeWidth={2.2}
                    />
                  </g>
                )}
              </g>
            )}

            {showDebugGrid &&
              seamAngles.map((a) => {
                const sp = projectCylinder(a, tTurn, torsoRadius);
                if (!sp.visible) return null;
                return (
                  <line
                    key={a}
                    x1={200 + sp.x}
                    y1={244}
                    x2={200 + sp.x}
                    y2={492}
                    stroke="#FF2E63"
                    strokeWidth={2}
                    strokeDasharray="6 5"
                  />
                );
              })}
          </g>
          {/* Calligraphic thick-thin torso outline */}
          <path d={torsoInk} fill={BEAN_INK} fillRule="evenodd" />
        </g>

        {/* Front holster (when facing camera/side) */}
        {look.holster && holsterInFront && renderHolster()}

        {/* Front Arm (near side to camera) */}
        {leftArmInFront &&
          renderStickArm("left", armLeft, leftShoulderX, shoulderY, thickRad, armLeftWave, 1)}
        {rightArmInFront &&
          renderStickArm("right", armRight, rightShoulderX, shoulderY, thickRad, armRightWave, 1)}

        {/* HEAD GROUP (locked organic bean + one-side bold brown outline + 3-zone 360° rig) */}
        <g transform={`rotate(${headTilt}, 200, 270)`}>
          <path d={headPath} fill={`url(#${headGradId})`} />

          {/* Clipped Head Interior */}
          <g clipPath={`url(#${headClipId})`}>
            {/* Subtle brim shadow under cowboy hat */}
            {look.hat === "cowboy" && (
              <path
                d="M 86 116 Q 200 134 314 116 L 314 142 Q 200 156 86 142 Z"
                fill={BEAN_INK}
                opacity={0.14}
              />
            )}

            {/* ZONE 1: FRONT -> 3/4 */}
            {headZone === "front" && (
              <g>
                {/* Hair (partedCowlick) */}
                {look.hair === "partedCowlick" && (
                  <g transform={`translate(${headShiftX * 0.2}, 0)`}>
                    <path
                      d="M 84 162 Q 146 122 192 134 Q 250 118 316 162 L 326 60 L 74 60 Z"
                      fill={look.hairColor}
                    />
                    <path
                      d="M 244 114 Q 286 130 318 164 L 322 72 L 260 72 Z"
                      fill={look.hairShadow}
                      opacity={0.72}
                    />
                    <path
                      d={taperStrokePath([110, 140], [148, 108], [184, 120], 3.5, 10.5, 3.0, 12)}
                      fill={look.hairHighlight}
                      opacity={0.85}
                    />
                    <path
                      d={taperStrokePath([192, 98], [190, 116], [192, 132], 2.2, 4.0, 2.4, 8)}
                      fill={look.hairShadow}
                    />
                    <path
                      d={taperStrokePath([84, 162], [146, 122], [192, 134], 7.0, 5.2, 4.6, 14)}
                      fill={BEAN_INK}
                    />
                    <path
                      d={taperStrokePath([192, 134], [250, 118], [316, 162], 4.6, 5.8, 7.6, 14)}
                      fill={BEAN_INK}
                    />
                  </g>
                )}

                {/* Local face cluster */}
                <g
                  transform={`translate(${headShiftX}, 0) translate(200, 0) scale(${faceScaleX}, 1) translate(-200, 0)`}
                >
                  {(expression === "happy" || expression === "excited") && (
                    <g fill={MASCOT_BLUSH}>
                      <ellipse cx={leftEyeX - 16} cy={eyeY + 24} rx={13} ry={7} />
                      <ellipse cx={rightEyeX + 16} cy={eyeY + 24} rx={13} ry={7} />
                    </g>
                  )}

                  {look.glasses === "round" ? (
                    <>
                      <path
                        d={taperStrokePath(
                          [leftEyeX - 18, eyeY - 1],
                          [leftEyeX - 46, eyeY - 6],
                          [leftEyeX - 88, eyeY - 15],
                          4.6,
                          4.0,
                          3.0,
                          10
                        )}
                        fill={BEAN_INK}
                      />
                      <path
                        d={taperStrokePath(
                          [rightEyeX + 18, eyeY],
                          [rightEyeX + 46, eyeY - 5],
                          [rightEyeX + 86, eyeY - 13],
                          4.8,
                          4.2,
                          3.0,
                          10
                        )}
                        fill={BEAN_INK}
                      />
                      {renderLensInterior(leftEyeX, eyeY, true, lensClipL)}
                      {renderLensInterior(rightEyeX, eyeY + 1, false, lensClipR)}
                      <path
                        d={taperStrokePath(
                          [leftEyeX + 17, eyeY],
                          [(leftEyeX + rightEyeX) * 0.5, eyeY - 5],
                          [rightEyeX - 18, eyeY],
                          4.0,
                          4.8,
                          4.0,
                          8
                        )}
                        fill={BEAN_INK}
                      />
                      <path d={lensInkL} fill={BEAN_INK} fillRule="evenodd" />
                      <path d={lensInkR} fill={BEAN_INK} fillRule="evenodd" />
                    </>
                  ) : (
                    <>
                      {renderBareEye(leftEyeX, eyeY, true)}
                      {renderBareEye(rightEyeX, eyeY + 1, false)}
                    </>
                  )}

                  {renderBrows(look.hat === "cowboy" ? 3 : 0)}

                  {look.facialHair === "mustache"
                    ? (
                      <>
                        {open > 0.12 && renderMouth(202, 232)}
                        {renderMustacheFront(201, 224)}
                      </>
                    )
                    : renderMouth(202, 224)}

                  {look.mouthProp === "straw" && renderStrawFront(196, 226)}
                </g>
              </g>
            )}

            {/* ZONE 2: SIDE PROFILE (±90°) */}
            {headZone === "profile" && (
              <g transform={`translate(200, 0) scale(${profileDir}, 1) translate(-200, 0)`}>
                {look.hair === "partedCowlick" && (
                  <>
                    <path
                      d="M 84 222 Q 126 178 148 138 Q 198 110 262 122 L 322 60 L 74 60 Z"
                      fill={look.hairColor}
                    />
                    <path
                      d="M 78 228 Q 108 206 128 168 L 116 232 Z"
                      fill={look.hairShadow}
                      opacity={0.78}
                    />
                    <path
                      d={taperStrokePath([116, 152], [150, 114], [194, 112], 3.5, 10.0, 3.0, 12)}
                      fill={look.hairHighlight}
                      opacity={0.85}
                    />
                    <path
                      d={taperStrokePath([84, 222], [126, 178], [148, 138], 8.2, 6.0, 5.0, 12)}
                      fill={BEAN_INK}
                    />
                    <path
                      d={taperStrokePath([148, 138], [198, 110], [262, 122], 5.0, 5.2, 6.2, 12)}
                      fill={BEAN_INK}
                    />
                  </>
                )}

                {look.glasses === "round" ? (
                  <>
                    <path
                      d={taperStrokePath([240, 182], [186, 176], [116, 168], 4.6, 4.0, 3.2, 10)}
                      fill={BEAN_INK}
                    />
                    <g clipPath={`url(#${profLensClip})`}>
                      <rect x={236} y={160} width={44} height={48} fill={HEAD_LIT} />
                      <rect x={236} y={160} width={44} height={48} fill={LENS_TINT} />
                      {blink ? (
                        <path
                          d={taperStrokePath([241, 185], [256, 189], [272, 184], 3.4, 5.2, 3.4, 10)}
                          fill={BEAN_INK}
                        />
                      ) : (
                        <>
                          <ellipse cx={260 + px * 0.4} cy={187 + py * 0.4} rx={4.5} ry={4.8} fill={BEAN_INK} />
                          {(expression === "deadpan" || expression === "smug") && (
                            <>
                              <path d="M 234 180 L 280 183 L 280 160 L 234 160 Z" fill={HEAD_MID} />
                              <path
                                d={taperStrokePath([236, 180], [256, 183], [278, 183], 3.6, 5.4, 3.8, 10)}
                                fill={BEAN_INK}
                              />
                            </>
                          )}
                        </>
                      )}
                    </g>
                    <path d={profLensInk} fill={BEAN_INK} fillRule="evenodd" />
                  </>
                ) : (
                  renderBareEye(258, 184, false)
                )}

                <path
                  d={taperStrokePath([244, 158], [256, 155], [268, 159], 3.2, 5.2, 2.8, 10)}
                  fill={BEAN_INK}
                />
                {look.facialHair === "mustache"
                  ? renderMustacheProfile(268, 222)
                  : renderMouth(270, 224)}
                {look.mouthProp === "straw" && renderStrawProfile(264, 224)}
              </g>
            )}

            {/* ZONE 3: BACK VIEW (±180°) */}
            {headZone === "back" && (
              <g>
                {look.hair === "partedCowlick" && (
                  <>
                    <path d="M 78 214 Q 198 242 322 212 L 322 60 L 78 60 Z" fill={look.hairColor} />
                    <path d={backShadowPath} fill={look.hairShadow} opacity={0.72} />
                    <path
                      d={taperStrokePath([132, 132], [194, 98], [258, 128], 3.5, 11.0, 3.5, 12)}
                      fill={look.hairHighlight}
                      opacity={0.85}
                    />
                    <path
                      d={taperStrokePath([84, 212], [198, 238], [314, 210], 7.0, 8.6, 7.6, 16)}
                      fill={BEAN_INK}
                    />
                  </>
                )}
                {look.glasses === "round" && (
                  <>
                    <path d={taperStrokePath([86, 174], [98, 176], [110, 177], 4.8, 4.4, 3.2, 6)} fill={BEAN_INK} />
                    <path d={taperStrokePath([314, 174], [302, 176], [290, 177], 4.8, 4.4, 3.2, 6)} fill={BEAN_INK} />
                  </>
                )}
              </g>
            )}
          </g>

          {/* Calligraphic one-hemisphere thick-thin brown head outline */}
          <path d={headInk} fill={BEAN_INK} fillRule="evenodd" />

          {/* Unclipped cowlick peak (when partedCowlick hair) */}
          {look.hair === "partedCowlick" && (
            <g>
              <path d={tuftFill} fill={look.hairColor} />
              <path d={tuftLeftEdge} fill={BEAN_INK} />
              <path d={tuftRightEdge} fill={BEAN_INK} />
            </g>
          )}

          {/* Unclipped cowboy hat */}
          {look.hat === "cowboy" && renderCowboyHat()}
        </g>

        {/* Debug zone badge */}
        {showDebugGrid && (
          <g transform="translate(200, 26)">
            <rect x={-64} y={-18} width={128} height={28} rx={10} fill={BEAN_INK} />
            <text x={0} y={1} textAnchor="middle" fill="#FFFFFF" fontSize={13} fontFamily="monospace">
              {headZone.toUpperCase()} {Math.round((effectiveHeadTurn * 180) / Math.PI)}°
            </text>
          </g>
        )}
      </g>
    </svg>
  );
};
