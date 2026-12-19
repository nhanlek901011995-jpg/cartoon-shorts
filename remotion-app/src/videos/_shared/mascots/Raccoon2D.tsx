import React from "react";
import {
  MASCOT_INK,
  Mascot2DProps,
  MascotArmPose,
  getHeadZone,
  normalizeAngle,
  projectCylinder,
} from "./types";

const HAND_FILL = "#4A4E5D"; // Strict Hand Rule: locked fill color across all poses

const renderArm = (
  side: "left" | "right",
  pose: MascotArmPose,
  sx: number,
  waveDeg = 0,
  reachScale = 1
): React.ReactNode => {
  const isL = side === "left";
  const sy = 414;
  const dir = isL ? -1 : 1;

  let dx = 0;
  let dy = 0;
  let cx = 0;
  let cy = 0;
  let showMug = false;

  if (pose === "idle") {
    dx = dir * 30 * reachScale;
    dy = 62;
    cx = dir * 32 * reachScale;
    cy = 32;
  } else if (pose === "wave") {
    dx = dir * 56 * reachScale;
    dy = -66;
    cx = dir * 46 * reachScale;
    cy = -2;
  } else if (pose === "point") {
    dx = dir * 66 * reachScale;
    dy = -26;
    cx = dir * 32 * reachScale;
    cy = 0;
  } else if (pose === "mug") {
    dx = -dir * 32 * reachScale;
    dy = 42;
    cx = dir * 28 * reachScale;
    cy = 34;
    showMug = true;
  } else if (pose === "shrug") {
    dx = dir * 58 * reachScale;
    dy = -16;
    cx = dir * 36 * reachScale;
    cy = 26;
  } else if (pose === "hip") {
    dx = dir * 4 * reachScale;
    dy = 58;
    cx = dir * 46 * reachScale;
    cy = 30;
  } else if (pose === "think") {
    dx = -dir * 30 * reachScale;
    dy = -72;
    cx = dir * 36 * reachScale;
    cy = -12;
  }

  const hx = sx + dx;
  const hy = sy + dy;
  const path = `M ${sx} ${sy} Q ${sx + cx} ${sy + cy} ${hx} ${hy}`;

  return (
    <g
      key={`raccoon-arm-${side}`}
      transform={waveDeg ? `rotate(${waveDeg}, ${sx}, ${sy})` : undefined}
    >
      <path
        d={path}
        fill="none"
        stroke={MASCOT_INK}
        strokeWidth={24}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d={path}
        fill="none"
        stroke="#F26B4E"
        strokeWidth={11}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <g transform={`translate(${hx}, ${hy})`}>
        <ellipse
          cx={0}
          cy={0}
          rx={16}
          ry={13}
          fill={HAND_FILL}
          stroke={MASCOT_INK}
          strokeWidth={5.5}
        />
        <circle
          cx={isL ? 11 : -11}
          cy={-7}
          r={6.5}
          fill={HAND_FILL}
          stroke={MASCOT_INK}
          strokeWidth={4.5}
        />
      </g>
      {showMug && (
        <g transform={`translate(${hx - 18}, ${hy - 26})`}>
          <path
            d="M 34 9 C 47 9, 47 28, 34 28"
            fill="none"
            stroke={MASCOT_INK}
            strokeWidth={5.5}
            strokeLinecap="round"
          />
          <rect
            x={2}
            y={2}
            width={32}
            height={36}
            rx={7}
            fill="#FAF8F5"
            stroke={MASCOT_INK}
            strokeWidth={5.5}
          />
          <rect x={22} y={4} width={9} height={32} rx={3} fill="#DCE2EE" />
        </g>
      )}
    </g>
  );
};

export const Raccoon2D: React.FC<Mascot2DProps> = ({
  expression = "happy",
  mouthOpen = 0,
  blink = false,
  armLeft = "hip",
  armRight = "wave",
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
  height = 640,
  className,
  style,
}) => {
  const uid = React.useId().replace(/:/g, "");

  // 1. Full 360-degree normalized yaw angles
  const tTurn = normalizeAngle(torsoTurn);
  const effectiveHeadTurn =
    headTurn !== undefined
      ? normalizeAngle(headTurn)
      : normalizeAngle(tTurn * headFollowRatio + headTurnOffset + facing * 0.35);
  const headZone = getHeadZone(effectiveHeadTurn);
  const profileDir = effectiveHeadTurn >= 0 ? 1 : -1;

  // 2. Cylindrical Torso Projection (R_torso = 88)
  const torsoRadius = 88;
  const frontProj = clothesOnCylinder
    ? projectCylinder(0, tTurn, torsoRadius)
    : { angle: 0, visible: true, x: 0, scaleX: 1, z: 1 };
  const backProj = clothesOnCylinder
    ? projectCylinder(Math.PI, tTurn, torsoRadius)
    : { angle: Math.PI, visible: false, x: 0, scaleX: 0.06, z: -1 };
  const seamAngles = [-1.25, 1.25, -2.25, 2.25];

  // Shoulders anchored on virtual cylinder edges (-PI/2, +PI/2)
  const leftShoulder = projectCylinder(-Math.PI / 2, tTurn, 84);
  const rightShoulder = projectCylinder(Math.PI / 2, tTurn, 84);
  const leftShoulderX = 200 + leftShoulder.x;
  const rightShoulderX = 200 + rightShoulder.x;
  // Arm turning toward camera renders IN FRONT of torso; far arm renders BEHIND
  const leftArmInFront =
    leftShoulder.z > 0.05 || (frontProj.z > 0.3 && (armLeft === "mug" || armLeft === "think"));
  const rightArmInFront =
    rightShoulder.z > 0.05 || (frontProj.z > 0.3 && (armRight === "mug" || armRight === "think"));

  // Striped Tail anchored at back center (theta0 = Math.PI)
  const tailProj = projectCylinder(Math.PI, tTurn, 66);
  const tailInFront = tailProj.z > 0.15;
  const tailSideFlip = tTurn < -0.15 && tTurn > -Math.PI + 0.15 ? -1 : 1;
  const tailShiftX = tailProj.x * 0.65;

  // Legs narrow slightly at side profile
  const legSpread = 36 * (0.45 + 0.55 * Math.abs(Math.cos(tTurn)));
  const legCenterShift = Math.sin(tTurn) * 8;
  const leftHipX = 200 - legSpread + legCenterShift;
  const rightHipX = 200 + legSpread + legCenterShift;

  // 3. Dynamic Light-Reactive Cel Shading driven by lightAngle + torso/head yaw
  const lightRad = (lightAngle * Math.PI) / 180;
  const torsoLightRel = normalizeAngle(lightRad - tTurn * 0.25);
  const torsoShadowOnRight = Math.sin(torsoLightRel) <= 0;
  const torsoShadowCover = 0.22 + 0.32 * Math.abs(Math.sin(torsoLightRel));
  const headLightRel = normalizeAngle(lightRad - effectiveHeadTurn * 0.25);
  const headShadowOnRight = Math.sin(headLightRel) <= 0;
  const headShadowCover = 0.2 + 0.3 * Math.abs(Math.sin(headLightRel));

  // 4. Spherical Head Projection (Zone 1: Front -> 3/4)
  const clampedZone1Turn = Math.max(-1.05, Math.min(1.05, effectiveHeadTurn));
  const headShiftX = Math.sin(clampedZone1Turn) * 68;
  const faceScaleX = Math.max(0.56, Math.cos(clampedZone1Turn * 0.78));
  const leftEarAngle = -1.12 + clampedZone1Turn * 0.72;
  const rightEarAngle = 1.12 + clampedZone1Turn * 0.72;
  const leftEarX = 200 + 114 * Math.sin(leftEarAngle);
  const rightEarX = 200 + 114 * Math.sin(rightEarAngle);
  const leftEarScaleX = Math.max(0.35, Math.cos(-0.2 + clampedZone1Turn * 0.55));
  const rightEarScaleX = Math.max(0.35, Math.cos(0.2 + clampedZone1Turn * 0.55));
  const showLeftEarZone1 = clampedZone1Turn < 0.88;
  const showRightEarZone1 = clampedZone1Turn > -0.88;
  const tuftShiftX = Math.sin(clampedZone1Turn) * 26;

  // Motion & expressions
  const open = Math.max(0, Math.min(1, mouthOpen));
  const wAmt = Math.max(0, Math.min(1, walkAmount || (walkPhase !== 0 ? 1 : 0)));
  const legSwingL = Math.sin(walkPhase) * 20 * wAmt;
  const legSwingR = -Math.sin(walkPhase) * 20 * wAmt;
  const legLiftL = Math.max(0, Math.sin(walkPhase)) * -14 * wAmt;
  const legLiftR = Math.max(0, -Math.sin(walkPhase)) * -14 * wAmt;
  const waddleTilt = Math.sin(walkPhase) * 4 * wAmt;
  const px = Math.max(-1, Math.min(1, eyeLookX)) * 5;
  const py = Math.max(-1, Math.min(1, eyeLookY)) * 4;

  const leftEyeX = 162;
  const rightEyeX = 238;
  const eyeY = 176;

  const renderEyes = () => {
    if (blink) {
      return (
        <g stroke={MASCOT_INK} strokeWidth={7} strokeLinecap="round" fill="none">
          <path d={`M ${leftEyeX - 24} ${eyeY + 6} Q ${leftEyeX} ${eyeY + 14} ${leftEyeX + 24} ${eyeY + 6}`} />
          <path d={`M ${rightEyeX - 24} ${eyeY + 6} Q ${rightEyeX} ${eyeY + 14} ${rightEyeX + 24} ${eyeY + 6}`} />
        </g>
      );
    }

    if (expression === "shock") {
      return (
        <g>
          <ellipse cx={leftEyeX - 4} cy={eyeY - 4} rx={42} ry={46} fill="#FFFFFF" stroke={MASCOT_INK} strokeWidth={6} />
          <ellipse cx={rightEyeX + 6} cy={eyeY + 8} rx={26} ry={28} fill="#FFFFFF" stroke={MASCOT_INK} strokeWidth={6} />
          <path d={`M ${leftEyeX - 42} ${eyeY - 12} L ${leftEyeX - 26} ${eyeY - 6} L ${leftEyeX - 32} ${eyeY + 4}`} fill="none" stroke="#E04848" strokeWidth={3} strokeLinecap="round" />
          <path d={`M ${leftEyeX + 34} ${eyeY - 18} L ${leftEyeX + 22} ${eyeY - 10}`} fill="none" stroke="#E04848" strokeWidth={3} strokeLinecap="round" />
          <circle cx={leftEyeX - 10 + px} cy={eyeY - 2 + py} r={5} fill={MASCOT_INK} />
          <circle cx={rightEyeX + 12 + px} cy={eyeY + 10 + py} r={4.5} fill={MASCOT_INK} />
          <path d={`M ${leftEyeX - 30} ${eyeY + 44} Q ${leftEyeX - 4} ${eyeY + 54} ${leftEyeX + 24} ${eyeY + 44}`} fill="none" stroke={MASCOT_INK} strokeWidth={4.2} strokeLinecap="round" />
          <g transform={`translate(${leftEyeX - 44}, ${eyeY - 54})`} stroke="#E04848" strokeWidth={4.5} fill="none" strokeLinecap="round">
            <path d="M -10 -4 Q -2 -2 -4 -10" />
            <path d="M 10 -4 Q 2 -2 4 -10" />
            <path d="M -10 10 Q -2 2 -4 12" />
            <path d="M 10 10 Q 2 2 4 12" />
          </g>
          <path
            d={`M ${rightEyeX + 54} ${eyeY - 46} Q ${rightEyeX + 68} ${eyeY - 18} ${rightEyeX + 54} ${eyeY - 8} Q ${rightEyeX + 40} ${eyeY - 18} ${rightEyeX + 54} ${eyeY - 46} Z`}
            fill="#7DD3FC"
            stroke={MASCOT_INK}
            strokeWidth={4.5}
          />
        </g>
      );
    }

    if (expression === "deadpan" || expression === "smug") {
      const isSmug = expression === "smug";
      return (
        <g>
          <ellipse cx={leftEyeX} cy={eyeY} rx={35} ry={34} fill="#FFFDF8" stroke={MASCOT_INK} strokeWidth={5.5} />
          <ellipse cx={rightEyeX} cy={eyeY} rx={35} ry={34} fill="#FFFDF8" stroke={MASCOT_INK} strokeWidth={5.5} />
          <path d={`M ${leftEyeX - 32} ${eyeY + 6} L ${leftEyeX - 18} ${eyeY + 8}`} stroke="#E05A5A" strokeWidth={2.5} strokeLinecap="round" />
          <path d={`M ${rightEyeX + 32} ${eyeY + 6} L ${rightEyeX + 18} ${eyeY + 8}`} stroke="#E05A5A" strokeWidth={2.5} strokeLinecap="round" />
          <circle cx={leftEyeX + 15 + px} cy={eyeY + 10 + py} r={5} fill={MASCOT_INK} />
          <circle cx={rightEyeX + 15 + px} cy={eyeY + 10 + py} r={5} fill={MASCOT_INK} />
          <defs>
            <clipPath id={`${uid}-l-smug`}><ellipse cx={leftEyeX} cy={eyeY} rx={35} ry={34} /></clipPath>
            <clipPath id={`${uid}-r-smug`}><ellipse cx={rightEyeX} cy={eyeY} rx={35} ry={34} /></clipPath>
          </defs>
          <g clipPath={`url(#${uid}-l-smug)`}>
            <path d={`M ${leftEyeX - 38} ${eyeY - 38} L ${leftEyeX + 38} ${eyeY - 38} L ${leftEyeX + 38} ${eyeY + (isSmug ? 6 : 10)} L ${leftEyeX - 38} ${eyeY + (isSmug ? -4 : 10)} Z`} fill="#6A7387" />
            <line x1={leftEyeX - 36} y1={eyeY + (isSmug ? -4 : 10)} x2={leftEyeX + 36} y2={eyeY + (isSmug ? 6 : 10)} stroke={MASCOT_INK} strokeWidth={6} strokeLinecap="round" />
          </g>
          <g clipPath={`url(#${uid}-r-smug)`}>
            <path d={`M ${rightEyeX - 38} ${eyeY - 38} L ${rightEyeX + 38} ${eyeY - 38} L ${rightEyeX + 38} ${eyeY + (isSmug ? -10 : 10)} L ${rightEyeX - 38} ${eyeY + (isSmug ? 8 : 10)} Z`} fill="#6A7387" />
            <line x1={rightEyeX - 36} y1={eyeY + (isSmug ? 8 : 10)} x2={rightEyeX + 36} y2={eyeY + (isSmug ? -10 : 10)} stroke={MASCOT_INK} strokeWidth={6} strokeLinecap="round" />
          </g>
          <ellipse cx={leftEyeX} cy={eyeY} rx={35} ry={34} fill="none" stroke={MASCOT_INK} strokeWidth={5.5} />
          <ellipse cx={rightEyeX} cy={eyeY} rx={35} ry={34} fill="none" stroke={MASCOT_INK} strokeWidth={5.5} />
          <path d={`M ${leftEyeX - 28} ${eyeY + 32} Q ${leftEyeX} ${eyeY + 46} ${leftEyeX + 26} ${eyeY + 32}`} fill="none" stroke={MASCOT_INK} strokeWidth={4.5} strokeLinecap="round" />
          <path d={`M ${rightEyeX - 26} ${eyeY + 32} Q ${rightEyeX} ${eyeY + 46} ${rightEyeX + 28} ${eyeY + 32}`} fill="none" stroke={MASCOT_INK} strokeWidth={4.5} strokeLinecap="round" />
          <path d={`M ${leftEyeX - 20} ${eyeY - 42} Q 200 ${eyeY - 32} ${rightEyeX + 20} ${eyeY - 46}`} fill="none" stroke={MASCOT_INK} strokeWidth={4.8} strokeLinecap="round" />
          <path d={`M ${leftEyeX - 10} ${eyeY - 54} Q 200 ${eyeY - 46} ${rightEyeX + 10} ${eyeY - 56}`} fill="none" stroke={MASCOT_INK} strokeWidth={4} strokeLinecap="round" />
        </g>
      );
    }

    if (expression === "curious") {
      return (
        <g>
          <ellipse cx={leftEyeX} cy={eyeY + 4} rx={32} ry={18} fill="#FFFFFF" stroke={MASCOT_INK} strokeWidth={5.5} />
          <ellipse cx={rightEyeX} cy={eyeY - 4} rx={38} ry={42} fill="#FFFFFF" stroke={MASCOT_INK} strokeWidth={5.5} />
          <circle cx={leftEyeX + 10 + px} cy={eyeY + 4 + py} r={5} fill={MASCOT_INK} />
          <circle cx={rightEyeX - 10 + px} cy={eyeY - 8 + py} r={5.5} fill={MASCOT_INK} />
          <path d={`M ${rightEyeX - 22} ${eyeY - 54} Q ${rightEyeX} ${eyeY - 68} ${rightEyeX + 24} ${eyeY - 50}`} fill="none" stroke={MASCOT_INK} strokeWidth={6.5} strokeLinecap="round" />
        </g>
      );
    }

    return (
      <g>
        <ellipse cx={leftEyeX - 2} cy={eyeY + 2} rx={36} ry={32} fill="#FFFFFF" stroke={MASCOT_INK} strokeWidth={5.5} />
        <ellipse cx={rightEyeX + 2} cy={eyeY - 4} rx={34} ry={40} fill="#FFFFFF" stroke={MASCOT_INK} strokeWidth={5.5} />
        <circle cx={leftEyeX - 14 + px} cy={eyeY + 8 + py} r={5.8} fill={MASCOT_INK} />
        <circle cx={rightEyeX + 14 + px} cy={eyeY - 12 + py} r={5.5} fill={MASCOT_INK} />
        <defs>
          <clipPath id={`${uid}-l-happy`}><ellipse cx={leftEyeX - 2} cy={eyeY + 2} rx={36} ry={32} /></clipPath>
        </defs>
        <g clipPath={`url(#${uid}-l-happy)`}>
          <path d={`M ${leftEyeX - 40} ${eyeY - 36} L ${leftEyeX + 40} ${eyeY - 36} L ${leftEyeX + 40} ${eyeY - 4} L ${leftEyeX - 40} ${eyeY - 14} Z`} fill="#6A7387" />
          <line x1={leftEyeX - 38} y1={eyeY - 14} x2={leftEyeX + 38} y2={eyeY - 4} stroke={MASCOT_INK} strokeWidth={6} strokeLinecap="round" />
        </g>
        <ellipse cx={leftEyeX - 2} cy={eyeY + 2} rx={36} ry={32} fill="none" stroke={MASCOT_INK} strokeWidth={5.5} />
        <path d={`M ${leftEyeX - 24} ${eyeY + 37} Q ${leftEyeX} ${eyeY + 44} ${leftEyeX + 22} ${eyeY + 37}`} fill="none" stroke={MASCOT_INK} strokeWidth={4} strokeLinecap="round" />
        <path d={`M ${rightEyeX - 20} ${eyeY + 40} Q ${rightEyeX + 4} ${eyeY + 46} ${rightEyeX + 24} ${eyeY + 38}`} fill="none" stroke={MASCOT_INK} strokeWidth={4} strokeLinecap="round" />
      </g>
    );
  };

  const renderMouth = () => {
    const mx = 200;
    const my = 266;

    if (open > 0.15) {
      const rx = 24 + open * 12;
      const ry = 26 + open * 28;
      return (
        <g>
          <ellipse cx={mx} cy={my + 14} rx={rx} ry={ry} fill="#7A2220" stroke={MASCOT_INK} strokeWidth={6} />
          <rect x={mx - 12} y={my + 14 - ry + 2} width={11} height={14} rx={2} fill="#FFFFFF" stroke={MASCOT_INK} strokeWidth={3.5} />
          <rect x={mx + 1} y={my + 14 - ry + 2} width={11} height={14} rx={2} fill="#FFFFFF" stroke={MASCOT_INK} strokeWidth={3.5} />
          <ellipse cx={mx + 2} cy={my + 14 + ry * 0.48} rx={rx * 0.65} ry={ry * 0.34} fill="#E85A5A" />
        </g>
      );
    }

    if (expression === "shock") {
      return (
        <g>
          <path
            d={`M ${mx - 48} ${my + 10} Q ${mx} ${my - 14} ${mx + 48} ${my + 10} C ${mx + 54} ${my + 66}, ${mx - 54} ${my + 66}, ${mx - 48} ${my + 10} Z`}
            fill="#8C1D1B"
            stroke={MASCOT_INK}
            strokeWidth={6}
            strokeLinejoin="round"
          />
          <path
            d={`M ${mx - 42} ${my + 12} L ${mx - 28} ${my + 26} L ${mx - 14} ${my + 10} L ${mx} ${my + 28} L ${mx + 14} ${my + 10} L ${mx + 28} ${my + 26} L ${mx + 42} ${my + 12} Z`}
            fill="#FFFFFF"
            stroke={MASCOT_INK}
            strokeWidth={3.8}
            strokeLinejoin="round"
          />
          <path
            d={`M ${mx - 22} ${my + 52} Q ${mx + 8} ${my + 32} ${mx + 32} ${my + 58} Q ${mx + 8} ${my + 74} ${mx - 22} ${my + 52} Z`}
            fill="#F26D7D"
            stroke={MASCOT_INK}
            strokeWidth={4.5}
          />
        </g>
      );
    }

    if (expression === "deadpan") {
      return (
        <path
          d={`M ${mx - 46} ${my + 32} Q ${mx} ${my - 6} ${mx + 46} ${my + 32} Q ${mx} ${my + 14} ${mx - 46} ${my + 32} Z`}
          fill="#D99B8C"
          stroke={MASCOT_INK}
          strokeWidth={5.5}
          strokeLinejoin="round"
        />
      );
    }

    if (expression === "curious") {
      return (
        <path
          d={`M ${mx - 26} ${my + 14} Q ${mx - 10} ${my + 4} ${mx + 4} ${my + 16} Q ${mx + 18} ${my + 24} ${mx + 28} ${my + 10}`}
          fill="none"
          stroke={MASCOT_INK}
          strokeWidth={6}
          strokeLinecap="round"
        />
      );
    }

    return (
      <g>
        <path
          d={`M ${mx + 12} ${my + 14} C ${mx + 14} ${my + 44}, ${mx + 44} ${my + 44}, ${mx + 38} ${my + 8} Z`}
          fill="#F26D7D"
          stroke={MASCOT_INK}
          strokeWidth={5}
          strokeLinejoin="round"
        />
        <line x1={mx + 25} y1={my + 15} x2={mx + 28} y2={my + 30} stroke="#B83B4C" strokeWidth={3.5} strokeLinecap="round" />
        <path
          d={`M ${mx - 42} ${my + 12} Q ${mx - 6} ${my + 30} ${mx + 46} ${my - 4}`}
          fill="none"
          stroke={MASCOT_INK}
          strokeWidth={6.5}
          strokeLinecap="round"
        />
        <path
          d={`M ${mx - 12} ${my + 18} L ${mx - 10} ${my + 33} L ${mx + 4} ${my + 32} L ${mx + 4} ${my + 18} Z`}
          fill="#FFFFFF"
          stroke={MASCOT_INK}
          strokeWidth={4.2}
          strokeLinejoin="round"
        />
        <path
          d={`M ${mx + 40} ${my + 22} Q ${mx + 48} ${my + 40} ${mx + 40} ${my + 46} Q ${mx + 32} ${my + 40} ${mx + 40} ${my + 22} Z`}
          fill="#93C5FD"
          stroke={MASCOT_INK}
          strokeWidth={3.5}
        />
      </g>
    );
  };

  const headPath =
    "M 200 72 C 288 70, 342 112, 346 196 C 358 272, 326 336, 200 340 C 74 336, 42 272, 54 196 C 58 112, 112 70, 200 72 Z";
  const profileHeadPath =
    "M 186 72 C 266 72, 316 114, 322 184 C 324 202, 360 218, 362 246 C 364 274, 330 294, 304 304 C 288 330, 246 340, 194 340 C 102 340, 62 278, 66 196 C 70 114, 118 72, 186 72 Z";
  const torsoPath =
    "M 132 376 C 108 416, 94 480, 124 514 C 154 538, 246 538, 276 514 C 306 480, 292 416, 268 376 C 248 358, 152 358, 132 376 Z";

  const renderTail = () => (
    <g
      transform={`translate(${tailShiftX}, 0) translate(200, 476) scale(${tailSideFlip}, 1) translate(-200, -476) rotate(${accentMotion}, 132, 476)`}
    >
      <g clipPath={`url(#${uid}-tail-clip)`}>
        <rect x={16} y={336} width={144} height={180} fill="#8E9AAF" />
        <path d="M 22 384 L 108 374 L 110 398 L 24 408 Z" fill="#3A3D4A" />
        <path d="M 28 424 L 118 414 L 120 438 L 30 448 Z" fill="#3A3D4A" />
        <path d="M 50 466 L 136 454 L 142 478 L 56 490 Z" fill="#3A3D4A" />
        <circle cx={62} cy={356} r={26} fill="#3A3D4A" />
      </g>
      <path
        d="M 132 492 C 66 504, 24 460, 32 400 C 40 350, 90 350, 96 396 C 100 428, 118 454, 148 462 Z"
        fill="none"
        stroke={MASCOT_INK}
        strokeWidth={8}
        strokeLinejoin="round"
      />
    </g>
  );

  const renderHeadShadow = (rightSide: boolean, cover: number) => {
    const w = 310 * cover;
    return rightSide ? (
      <path
        d={`M ${356 - w} 68 C ${376 - w * 0.6} 186, ${340 - w * 0.4} 296, 120 332 L 120 356 L 390 356 L 390 68 Z`}
        fill="#6C768E"
        opacity={0.24}
      />
    ) : (
      <path
        d={`M ${44 + w} 68 C ${24 + w * 0.6} 186, ${60 + w * 0.4} 296, 280 332 L 280 356 L 10 356 L 10 68 Z`}
        fill="#6C768E"
        opacity={0.24}
      />
    );
  };

  const renderHead = () => {
    // ZONE 2: SIDE PROFILE (60 deg - 115 deg), mirrored by Math.sign(effectiveHeadTurn)
    if (headZone === "profile") {
      return (
        <g transform={`translate(200, 210) scale(${profileDir}, 1) translate(-200, -210)`}>
          {/* Single near ear slightly back on crown */}
          <g transform="translate(-14, 2)">
            <path
              d="M 132 108 C 110 52, 144 28, 184 58 C 198 70, 204 86, 204 98 Z"
              fill="#8E9AAF"
              stroke={MASCOT_INK}
              strokeWidth={9}
              strokeLinejoin="round"
            />
            <path d="M 142 96 C 130 68, 148 54, 172 68 C 182 74, 188 84, 188 94 Z" fill="#E3D7D0" />
          </g>
          {/* Bedhead fur spikes on top */}
          <path
            d="M 192 74 L 186 40 L 210 66 L 228 38 L 234 72 L 254 56 L 244 80 Z"
            fill="#6A7387"
            stroke={MASCOT_INK}
            strokeWidth={7}
            strokeLinejoin="round"
          />

          <g clipPath={`url(#${uid}-profile-head-clip)`}>
            <rect x={48} y={64} width={332} height={290} fill="#919DB3" />
            {/* Dark bandit mask wrapping back from eye */}
            <path
              d="M 182 146 C 244 134, 336 144, 344 188 C 346 218, 284 228, 224 214 C 196 208, 174 184, 182 146 Z"
              fill="#3A3D4A"
            />
            {/* Cream protruding muzzle */}
            <path
              d="M 218 220 C 266 206, 368 210, 368 258 C 368 308, 304 338, 238 338 C 204 338, 198 252, 218 220 Z"
              fill="#F6F3EC"
              stroke={MASCOT_INK}
              strokeWidth={5.5}
            />
            {renderHeadShadow(profileDir > 0 ? headShadowOnRight : !headShadowOnRight, headShadowCover)}
          </g>

          <path d={profileHeadPath} fill="none" stroke={MASCOT_INK} strokeWidth={9.5} strokeLinejoin="round" />

          {/* Button nose on snout tip */}
          <ellipse cx={356} cy={238} rx={15} ry={12} fill={MASCOT_INK} />
          <ellipse cx={352} cy={234} rx={4.5} ry={2.8} fill="#FFFFFF" opacity={0.65} />

          {/* Single side eye retaining v5 bựa expression */}
          {blink ? (
            <path d="M 254 182 Q 282 192 308 182" fill="none" stroke={MASCOT_INK} strokeWidth={7} strokeLinecap="round" />
          ) : (
            <g>
              <ellipse cx={280} cy={176} rx={30} ry={expression === "shock" ? 40 : 34} fill="#FFFFFF" stroke={MASCOT_INK} strokeWidth={5.5} />
              <circle cx={292 + px * 0.5} cy={178 + py} r={5.2} fill={MASCOT_INK} />
              {(expression === "deadpan" || expression === "smug" || expression === "happy") && (
                <>
                  <defs>
                    <clipPath id={`${uid}-prof-eye`}>
                      <ellipse cx={280} cy={176} rx={30} ry={34} />
                    </clipPath>
                  </defs>
                  <g clipPath={`url(#${uid}-prof-eye)`}>
                    <path
                      d={`M 244 136 L 316 136 L 316 ${expression === "happy" ? 168 : 182} L 244 ${expression === "happy" ? 160 : 176} Z`}
                      fill="#6A7387"
                    />
                    <line
                      x1={246}
                      y1={expression === "happy" ? 160 : 176}
                      x2={314}
                      y2={expression === "happy" ? 168 : 182}
                      stroke={MASCOT_INK}
                      strokeWidth={6}
                    />
                  </g>
                  <ellipse cx={280} cy={176} rx={30} ry={34} fill="none" stroke={MASCOT_INK} strokeWidth={5.5} />
                </>
              )}
              <path d="M 254 214 Q 280 224 306 212" fill="none" stroke={MASCOT_INK} strokeWidth={4} strokeLinecap="round" />
            </g>
          )}

          {/* Profile mouth: open talk or derpy buck tooth + tongue */}
          {open > 0.15 ? (
            <path
              d={`M 278 274 Q 320 264 342 276 C 340 ${292 + open * 30}, 288 ${296 + open * 28}, 278 274 Z`}
              fill="#7A2220"
              stroke={MASCOT_INK}
              strokeWidth={5.5}
              strokeLinejoin="round"
            />
          ) : (
            <g>
              <path d="M 268 278 Q 306 290 338 274" fill="none" stroke={MASCOT_INK} strokeWidth={6} strokeLinecap="round" />
              <path d="M 304 282 L 306 296 L 318 294 L 318 280 Z" fill="#FFFFFF" stroke={MASCOT_INK} strokeWidth={4} strokeLinejoin="round" />
              {expression !== "deadpan" && (
                <path
                  d="M 320 280 C 322 306, 344 306, 340 276 Z"
                  fill="#F26D7D"
                  stroke={MASCOT_INK}
                  strokeWidth={4.5}
                  strokeLinejoin="round"
                />
              )}
            </g>
          )}

          {/* Side cheek whiskers */}
          <g stroke={MASCOT_INK} strokeWidth={4.5} strokeLinecap="round">
            <line x1={250} y1={256} x2={216} y2={264} />
            <line x1={252} y1={276} x2={218} y2={280} />
          </g>
        </g>
      );
    }

    // ZONE 3: BACK VIEW (>115 deg) — Zero front facial bleed-through!
    if (headZone === "back") {
      const backShift = Math.sin(normalizeAngle(effectiveHeadTurn - Math.PI)) * 22;
      return (
        <g>
          {/* Back of both ears (solid grey fur, no pink inner ear) */}
          <g transform={`translate(${backShift * 0.5}, 0)`}>
            <path
              d="M 86 130 C 56 68, 86 34, 134 62 C 154 72, 162 92, 162 106 Z"
              fill="#7C889E"
              stroke={MASCOT_INK}
              strokeWidth={9}
              strokeLinejoin="round"
            />
            <path d="M 96 106 Q 112 76 134 86" fill="none" stroke="#596378" strokeWidth={5} strokeLinecap="round" />
            <g transform="rotate(14, 290, 96)">
              <path
                d="M 314 130 C 340 72, 314 40, 266 64 C 246 74, 238 92, 238 106 Z"
                fill="#7C889E"
                stroke={MASCOT_INK}
                strokeWidth={9}
                strokeLinejoin="round"
              />
              <path d="M 304 106 Q 288 76 266 86" fill="none" stroke="#596378" strokeWidth={5} strokeLinecap="round" />
            </g>
          </g>

          {/* Bedhead fur spikes on crown */}
          <path
            transform={`translate(${backShift}, 0)`}
            d="M 180 76 L 172 44 L 198 68 L 214 38 L 222 72 L 242 54 L 234 78 Z"
            fill="#6A7387"
            stroke={MASCOT_INK}
            strokeWidth={7}
            strokeLinejoin="round"
          />

          <g clipPath={`url(#${uid}-head-clip)`}>
            <rect x={36} y={66} width={328} height={284} fill="#8894AA" />
            {/* Subtle dark fur crown patch & cheek-edge mask wrap */}
            <path d={`M ${150 + backShift} 72 Q ${200 + backShift} 130 ${250 + backShift} 72 Z`} fill="#6A7387" opacity={0.45} />
            <path d="M 36 168 C 72 164, 78 214, 36 220 Z" fill="#3A3D4A" opacity={0.75} />
            <path d="M 364 168 C 328 164, 322 214, 364 220 Z" fill="#3A3D4A" opacity={0.75} />
            {/* Back-of-head fur tuft strokes */}
            <path
              d={`M ${186 + backShift} 214 L ${198 + backShift} 232 L ${212 + backShift} 214`}
              fill="none"
              stroke="#596378"
              strokeWidth={5.5}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {renderHeadShadow(headShadowOnRight, headShadowCover)}
          </g>
          <path d={headPath} fill="none" stroke={MASCOT_INK} strokeWidth={9.5} strokeLinejoin="round" />
        </g>
      );
    }

    // ZONE 1: FRONT TO 3/4 (< 60 deg) — Preserves exact v5 bựa face!
    return (
      <g>
        {showLeftEarZone1 && (
          <g transform={`translate(${leftEarX - 110}, 0) translate(110, 96) scale(${leftEarScaleX}, 1) translate(-110, -96)`}>
            <path
              d="M 86 130 C 56 68, 86 34, 134 62 C 154 72, 162 92, 162 106 Z"
              fill="#8E9AAF"
              stroke={MASCOT_INK}
              strokeWidth={9}
              strokeLinejoin="round"
            />
            <path d="M 96 114 C 82 82, 98 64, 126 76 C 138 80, 144 94, 144 104 Z" fill="#E3D7D0" />
          </g>
        )}
        {showRightEarZone1 && (
          <g transform={`translate(${rightEarX - 290}, 0) translate(290, 96) scale(${rightEarScaleX}, 1) rotate(14) translate(-290, -96)`}>
            <path
              d="M 314 130 C 340 72, 314 40, 266 64 C 246 74, 238 92, 238 106 Z"
              fill="#8E9AAF"
              stroke={MASCOT_INK}
              strokeWidth={9}
              strokeLinejoin="round"
            />
            <path d="M 304 114 C 316 84, 302 68, 274 78 C 262 82, 256 94, 256 104 Z" fill="#E3D7D0" />
          </g>
        )}

        <path
          transform={`translate(${tuftShiftX}, 0)`}
          d="M 180 76 L 172 44 L 198 68 L 214 38 L 222 72 L 242 54 L 234 78 Z"
          fill="#6A7387"
          stroke={MASCOT_INK}
          strokeWidth={7}
          strokeLinejoin="round"
        />

        <g clipPath={`url(#${uid}-head-clip)`}>
          <rect x={36} y={66} width={328} height={284} fill="#919DB3" />
          <g transform={`translate(${200 + headShiftX}, 210) scale(${faceScaleX}, 1) translate(-200, -210)`}>
            <path
              d="M 48 184 C 48 134, 154 132, 192 166 L 208 166 C 246 132, 352 134, 352 184 C 352 234, 248 238, 210 206 L 190 206 C 152 238, 48 234, 48 184 Z"
              fill="#3A3D4A"
            />
            <path
              d="M 68 270 C 68 218, 140 210, 200 214 C 260 210, 332 218, 332 270 C 332 328, 266 342, 200 342 C 134 342, 68 328, 68 270 Z"
              fill="#F6F3EC"
              stroke={MASCOT_INK}
              strokeWidth={5.5}
            />
            <path d="M 156 326 Q 200 336 244 326" fill="none" stroke="#C5BEB0" strokeWidth={4.5} strokeLinecap="round" />
          </g>
          {renderHeadShadow(headShadowOnRight, headShadowCover)}
        </g>

        <path d={headPath} fill="none" stroke={MASCOT_INK} strokeWidth={9.5} strokeLinejoin="round" />

        <g stroke={MASCOT_INK} strokeWidth={4.5} strokeLinecap="round">
          {clampedZone1Turn > -0.65 && (
            <>
              <line x1={48 + Math.max(0, clampedZone1Turn) * 20} y1={258} x2={78 + Math.max(0, clampedZone1Turn) * 14} y2={264} />
              <line x1={42 + Math.max(0, clampedZone1Turn) * 20} y1={278} x2={76 + Math.max(0, clampedZone1Turn) * 14} y2={276} />
            </>
          )}
          {clampedZone1Turn < 0.65 && (
            <>
              <line x1={352 + Math.min(0, clampedZone1Turn) * 20} y1={254} x2={322 + Math.min(0, clampedZone1Turn) * 14} y2={264} />
              <line x1={358 + Math.min(0, clampedZone1Turn) * 20} y1={278} x2={324 + Math.min(0, clampedZone1Turn) * 14} y2={276} />
            </>
          )}
        </g>

        <g transform={`translate(${200 + headShiftX}, 210) scale(${faceScaleX}, 1) translate(-200, -210)`}>
          {renderEyes()}
          <ellipse cx={200} cy={234} rx={18} ry={13} fill={MASCOT_INK} />
          <ellipse cx={194} cy={229} rx={5.5} ry={3} fill="#FFFFFF" opacity={0.65} />
          {renderMouth()}
        </g>
      </g>
    );
  };

  const zoneBadgeText =
    headZone === "front"
      ? "ZONE 1: FRONT/3-4"
      : headZone === "profile"
      ? "ZONE 2: PROFILE"
      : "ZONE 3: BACK";
  const headDeg = Math.round((effectiveHeadTurn * 180) / Math.PI);

  return (
    <svg
      viewBox="0 0 400 640"
      width={width}
      height={height}
      className={className}
      style={{ overflow: "visible", ...style }}
    >
      <defs>
        <clipPath id={`${uid}-head-clip`}>
          <path d={headPath} />
        </clipPath>
        <clipPath id={`${uid}-profile-head-clip`}>
          <path d={profileHeadPath} />
        </clipPath>
        <clipPath id={`${uid}-torso-clip`}>
          <path d={torsoPath} />
        </clipPath>
        <clipPath id={`${uid}-tail-clip`}>
          <path d="M 132 492 C 66 504, 24 460, 32 400 C 40 350, 90 350, 96 396 C 100 428, 118 454, 148 462 Z" />
        </clipPath>
      </defs>

      <g transform={`translate(200, 594) scale(${flipX ? -scale : scale}, ${scale}) translate(-200, -594)`}>
        <ellipse cx={200} cy={586} rx={98} ry={17} fill="rgba(37, 29, 32, 0.16)" />

        <g transform={`translate(0, ${bob}) rotate(${waddleTilt}, 200, 520)`}>
          {/* Tail renders BEHIND torso when facing front */}
          {!tailInFront && renderTail()}

          {/* Short Stubby Legs */}
          <g>
            <g transform={`translate(0, ${legLiftL}) rotate(${legSwingL}, ${leftHipX}, 514)`}>
              <path
                d={`M ${leftHipX} 514 L ${leftHipX - 6} 566 C ${leftHipX - 6} 578, ${leftHipX - 30} 580, ${leftHipX - 30} 570 C ${leftHipX - 30} 564, ${leftHipX - 20} 560, ${leftHipX - 12} 560`}
                fill="none"
                stroke={MASCOT_INK}
                strokeWidth={26}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path d={`M ${leftHipX} 514 L ${leftHipX - 6} 564`} fill="none" stroke={HAND_FILL} strokeWidth={12} strokeLinecap="round" />
            </g>

            <g transform={`translate(0, ${legLiftR}) rotate(${legSwingR}, ${rightHipX}, 514)`}>
              <path
                d={`M ${rightHipX} 514 L ${rightHipX + 6} 566 C ${rightHipX + 6} 578, ${rightHipX + 30} 580, ${rightHipX + 30} 570 C ${rightHipX + 30} 564, ${rightHipX + 20} 560, ${rightHipX + 12} 560`}
                fill="none"
                stroke={MASCOT_INK}
                strokeWidth={26}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path d={`M ${rightHipX} 514 L ${rightHipX + 6} 564`} fill="none" stroke={HAND_FILL} strokeWidth={12} strokeLinecap="round" />
            </g>
          </g>

          {/* Back Arms (behind cylinder) */}
          {!leftArmInFront && renderArm("left", armLeft, leftShoulderX, armLeftWave, 0.9)}
          {!rightArmInFront && renderArm("right", armRight, rightShoulderX, armRightWave, 0.9)}

          {/* Chubby 360-Degree Cylindrical Hoodie Torso */}
          <g>
            <g clipPath={`url(#${uid}-torso-clip)`}>
              <rect x={90} y={352} width={220} height={192} fill="#F26B4E" />

              {/* Dynamic Light-Reactive Cel Shadow */}
              {torsoShadowOnRight ? (
                <path
                  d={`M ${296 - torsoShadowCover * 150} 356 C ${306 - torsoShadowCover * 135} 430, ${282 - torsoShadowCover * 120} 492, 118 514 L 118 548 L 340 548 L 340 356 Z`}
                  fill="#D44F34"
                />
              ) : (
                <path
                  d={`M ${104 + torsoShadowCover * 150} 356 C ${94 + torsoShadowCover * 135} 430, ${118 + torsoShadowCover * 120} 492, 282 514 L 282 548 L 60 548 L 60 356 Z`}
                  fill="#D44F34"
                />
              )}

              {/* Vertical hoodie side seams wrapping both front and back arcs */}
              {clothesOnCylinder &&
                seamAngles.map((theta, idx) => {
                  const p = projectCylinder(theta, tTurn, torsoRadius);
                  if (!p.visible) return null;
                  return (
                    <path
                      key={`seam-${idx}`}
                      d={`M ${200 + p.x} 362 Q ${200 + p.x * 1.06} 446 ${200 + p.x * 0.96} 532`}
                      fill="none"
                      stroke={MASCOT_INK}
                      strokeWidth={2.8}
                      opacity={0.18 * p.scaleX + 0.08}
                    />
                  );
                })}

              {/* FRONT Cylinder Details (theta0 = 0): Kangaroo pocket + drawstrings */}
              {frontProj.visible && (
                <g transform={`translate(${200 + frontProj.x}, 0) scale(${frontProj.scaleX}, 1) translate(-200, 0)`}>
                  <path
                    d="M 150 460 L 250 460 L 258 502 C 232 512, 168 512, 142 502 Z"
                    fill="rgba(37, 29, 32, 0.14)"
                    stroke={MASCOT_INK}
                    strokeWidth={4.5}
                    strokeLinejoin="round"
                  />
                  <path d="M 182 376 Q 174 404 186 424" fill="none" stroke="#FFF6EE" strokeWidth={5} strokeLinecap="round" />
                  <path d="M 218 376 Q 228 398 216 410" fill="none" stroke="#FFF6EE" strokeWidth={5} strokeLinecap="round" />
                </g>
              )}

              {/* BACK Cylinder Details (theta0 = PI): Draped Hoodie Hood on Back */}
              {backProj.visible && (
                <g transform={`translate(${200 + backProj.x}, 0) scale(${backProj.scaleX}, 1) translate(-200, 0)`}>
                  <path
                    d="M 136 360 C 128 408, 152 444, 200 448 C 248 444, 272 408, 264 360 Z"
                    fill="#DF573B"
                    stroke={MASCOT_INK}
                    strokeWidth={5.5}
                    strokeLinejoin="round"
                  />
                  <path
                    d="M 158 374 Q 200 416 242 374"
                    fill="none"
                    stroke={MASCOT_INK}
                    strokeWidth={4}
                    opacity={0.5}
                    strokeLinecap="round"
                  />
                </g>
              )}

              {/* Debug Cylinder Meridians */}
              {showDebugGrid &&
                [-1.57, -1.05, -0.52, 0, 0.52, 1.05, 1.57, 2.09, 2.62, Math.PI, -2.62, -2.09].map((theta, idx) => {
                  const p = projectCylinder(theta, tTurn, torsoRadius);
                  if (!p.visible) return null;
                  const isCenter = theta === 0 || Math.abs(theta - Math.PI) < 0.01;
                  return (
                    <line
                      key={`dbg-${idx}`}
                      x1={200 + p.x}
                      y1={356}
                      x2={200 + p.x}
                      y2={536}
                      stroke={theta === 0 ? "#06B6D4" : isCenter ? "#F59E0B" : "#38BDF8"}
                      strokeWidth={isCenter ? 3 : 1.5}
                      strokeDasharray={isCenter ? undefined : "5 5"}
                      opacity={0.75}
                    />
                  );
                })}
            </g>
            <path d={torsoPath} fill="none" stroke={MASCOT_INK} strokeWidth={9} strokeLinejoin="round" />
          </g>

          {/* Tail renders IN FRONT of lower back when turned around! */}
          {tailInFront && renderTail()}

          {/* Front Arms (in front of cylinder) */}
          {leftArmInFront && renderArm("left", armLeft, leftShoulderX, armLeftWave, 1)}
          {rightArmInFront && renderArm("right", armRight, rightShoulderX, armRightWave, 1)}

          {/* Debug Shoulder Anchors */}
          {showDebugGrid && (
            <g>
              <circle cx={leftShoulderX} cy={414} r={7} fill={leftArmInFront ? "#22C55E" : "#EF4444"} stroke="#FFFFFF" strokeWidth={2.5} />
              <circle cx={rightShoulderX} cy={414} r={7} fill={rightArmInFront ? "#22C55E" : "#EF4444"} stroke="#FFFFFF" strokeWidth={2.5} />
            </g>
          )}

          {/* GIANT LUMPY BỰA RACCOON HEAD (3-Zone Rotation) */}
          <g transform={`translate(0, 46) rotate(${headTilt}, 200, 328)`}>
            {renderHead()}
          </g>
        </g>

        {/* Debug Zone Badge */}
        {showDebugGrid && (
          <g transform="translate(200, 24)">
            <rect x={-130} y={-18} width={260} height={32} rx={16} fill="#111827" opacity={0.92} />
            <text
              x={0}
              y={4}
              textAnchor="middle"
              fill="#38BDF8"
              fontSize={14}
              fontWeight={800}
              fontFamily="monospace"
            >
              {`${zoneBadgeText} (${headDeg >= 0 ? "+" : ""}${headDeg}°)`}
            </text>
          </g>
        )}
      </g>
    </svg>
  );
};
