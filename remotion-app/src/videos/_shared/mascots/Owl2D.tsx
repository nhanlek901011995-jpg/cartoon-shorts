import React from "react";
import {
  MASCOT_INK,
  Mascot2DProps,
  MascotArmPose,
  getHeadZone,
  normalizeAngle,
  projectCylinder,
} from "./types";

const HAND_FILL = "#C68B59"; // Strict Hand Rule: locked fill color across all poses

const renderArm = (
  side: "left" | "right",
  pose: MascotArmPose,
  sx: number,
  waveDeg = 0,
  reachScale = 1
): React.ReactNode => {
  const isL = side === "left";
  const sy = 410;
  const dir = isL ? -1 : 1;

  let dx = 0;
  let dy = 0;
  let cx = 0;
  let cy = 0;
  let showMug = false;
  let showPointer = false;

  if (pose === "idle") {
    dx = dir * 28 * reachScale;
    dy = 62;
    cx = dir * 32 * reachScale;
    cy = 34;
  } else if (pose === "wave") {
    dx = dir * 54 * reachScale;
    dy = -64;
    cx = dir * 44 * reachScale;
    cy = -4;
  } else if (pose === "point") {
    dx = dir * 62 * reachScale;
    dy = -28;
    cx = dir * 30 * reachScale;
    cy = 0;
    showPointer = true;
  } else if (pose === "mug") {
    dx = -dir * 36 * reachScale;
    dy = 44;
    cx = dir * 26 * reachScale;
    cy = 36;
    showMug = true;
  } else if (pose === "shrug") {
    dx = dir * 54 * reachScale;
    dy = -12;
    cx = dir * 34 * reachScale;
    cy = 26;
  } else if (pose === "hip") {
    dx = dir * 2 * reachScale;
    dy = 58;
    cx = dir * 46 * reachScale;
    cy = 32;
  } else if (pose === "think") {
    dx = -dir * 32 * reachScale;
    dy = -70;
    cx = dir * 34 * reachScale;
    cy = -12;
  }

  const hx = sx + dx;
  const hy = sy + dy;
  const path = `M ${sx} ${sy} Q ${sx + cx} ${sy + cy} ${hx} ${hy}`;

  return (
    <g
      key={`owl-arm-${side}`}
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
        stroke="#178577"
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
      {showPointer && (
        <line
          x1={hx}
          y1={hy}
          x2={isL ? hx - 48 : hx + 48}
          y2={hy - 46}
          stroke="#A86B3D"
          strokeWidth={6.5}
          strokeLinecap="round"
        />
      )}
    </g>
  );
};

export const Owl2D: React.FC<Mascot2DProps> = ({
  expression = "smug",
  mouthOpen = 0,
  blink = false,
  armLeft = "mug",
  armRight = "point",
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

  // 2. Cylindrical Torso Projection (R_torso = 90)
  const torsoRadius = 90;
  const frontProj = clothesOnCylinder
    ? projectCylinder(0, tTurn, torsoRadius)
    : { angle: 0, visible: true, x: 0, scaleX: 1, z: 1 };
  const backProj = clothesOnCylinder
    ? projectCylinder(Math.PI, tTurn, torsoRadius)
    : { angle: Math.PI, visible: false, x: 0, scaleX: 0.06, z: -1 };
  const seamAngles = [-1.25, 1.25, -2.25, 2.25];

  // Shoulders anchored on virtual cylinder edges (-PI/2, +PI/2)
  const leftShoulder = projectCylinder(-Math.PI / 2, tTurn, 86);
  const rightShoulder = projectCylinder(Math.PI / 2, tTurn, 86);
  const leftShoulderX = 200 + leftShoulder.x;
  const rightShoulderX = 200 + rightShoulder.x;
  const leftArmInFront =
    leftShoulder.z > 0.05 || (frontProj.z > 0.3 && (armLeft === "mug" || armLeft === "think"));
  const rightArmInFront =
    rightShoulder.z > 0.05 || (frontProj.z > 0.3 && (armRight === "mug" || armRight === "think"));

  // Legs narrow slightly at side profile
  const legSpread = 38 * (0.45 + 0.55 * Math.abs(Math.cos(tTurn)));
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
  const leftTuftX = 200 + 114 * Math.sin(-1.12 + clampedZone1Turn * 0.72);
  const rightTuftX = 200 + 114 * Math.sin(1.12 + clampedZone1Turn * 0.72);
  const leftTuftScaleX = Math.max(0.35, Math.cos(-0.2 + clampedZone1Turn * 0.55));
  const rightTuftScaleX = Math.max(0.35, Math.cos(0.2 + clampedZone1Turn * 0.55));
  const showLeftTuftZone1 = clampedZone1Turn < 0.88;
  const showRightTuftZone1 = clampedZone1Turn > -0.88;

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
          <path d={`M ${leftEyeX - 40} ${eyeY - 12} L ${leftEyeX - 24} ${eyeY - 6}`} stroke="#E04848" strokeWidth={3} strokeLinecap="round" />
          <circle cx={leftEyeX - 8 + px} cy={eyeY - 2 + py} r={5} fill={MASCOT_INK} />
          <circle cx={rightEyeX + 10 + px} cy={eyeY + 10 + py} r={4.5} fill={MASCOT_INK} />
        </g>
      );
    }

    if (expression === "deadpan" || expression === "smug") {
      const isSmug = expression === "smug";
      return (
        <g>
          <ellipse cx={leftEyeX} cy={eyeY} rx={36} ry={36} fill="#FFFDF8" stroke={MASCOT_INK} strokeWidth={5.5} />
          <ellipse cx={rightEyeX} cy={eyeY} rx={36} ry={36} fill="#FFFDF8" stroke={MASCOT_INK} strokeWidth={5.5} />
          <path d={`M ${leftEyeX - 34} ${eyeY + 10} L ${leftEyeX - 18} ${eyeY + 12} L ${leftEyeX - 24} ${eyeY + 18}`} fill="none" stroke="#E05A5A" strokeWidth={2.8} strokeLinecap="round" />
          <path d={`M ${rightEyeX + 34} ${eyeY + 10} L ${rightEyeX + 18} ${eyeY + 12}`} fill="none" stroke="#E05A5A" strokeWidth={2.8} strokeLinecap="round" />
          <circle cx={leftEyeX + (isSmug ? -13 : 0) + px} cy={eyeY + (isSmug ? 12 : 16) + py} r={5.2} fill={MASCOT_INK} />
          <circle cx={rightEyeX + (isSmug ? -13 : 0) + px} cy={eyeY + (isSmug ? 12 : 16) + py} r={5.2} fill={MASCOT_INK} />
          <defs>
            <clipPath id={`${uid}-l-smug`}><ellipse cx={leftEyeX} cy={eyeY} rx={36} ry={36} /></clipPath>
            <clipPath id={`${uid}-r-smug`}><ellipse cx={rightEyeX} cy={eyeY} rx={36} ry={36} /></clipPath>
          </defs>
          <g clipPath={`url(#${uid}-l-smug)`}>
            <path d={`M ${leftEyeX - 40} ${eyeY - 40} L ${leftEyeX + 40} ${eyeY - 40} L ${leftEyeX + 40} ${eyeY + (isSmug ? 14 : 18)} L ${leftEyeX - 40} ${eyeY + (isSmug ? 2 : 18)} Z`} fill="#B57948" />
            <line x1={leftEyeX - 38} y1={eyeY + (isSmug ? 2 : 18)} x2={leftEyeX + 38} y2={eyeY + (isSmug ? 14 : 18)} stroke={MASCOT_INK} strokeWidth={6} strokeLinecap="round" />
          </g>
          <g clipPath={`url(#${uid}-r-smug)`}>
            <path d={`M ${rightEyeX - 40} ${eyeY - 40} L ${rightEyeX + 40} ${eyeY - 40} L ${rightEyeX + 40} ${eyeY + (isSmug ? -10 : 18)} L ${rightEyeX - 40} ${eyeY + (isSmug ? 10 : 18)} Z`} fill="#B57948" />
            <line x1={rightEyeX - 38} y1={eyeY + (isSmug ? 10 : 18)} x2={rightEyeX + 38} y2={eyeY + (isSmug ? -10 : 18)} stroke={MASCOT_INK} strokeWidth={6} strokeLinecap="round" />
          </g>
          <ellipse cx={leftEyeX} cy={eyeY} rx={36} ry={36} fill="none" stroke={MASCOT_INK} strokeWidth={5.5} />
          <ellipse cx={rightEyeX} cy={eyeY} rx={36} ry={36} fill="none" stroke={MASCOT_INK} strokeWidth={5.5} />
          <path d={`M ${leftEyeX - 30} ${eyeY + 34} Q ${leftEyeX} ${eyeY + 48} ${leftEyeX + 28} ${eyeY + 34}`} fill="none" stroke="#8C5D47" strokeWidth={5} strokeLinecap="round" />
          <path d={`M ${leftEyeX - 18} ${eyeY + 46} Q ${leftEyeX} ${eyeY + 53} ${leftEyeX + 16} ${eyeY + 46}`} fill="none" stroke="#8C5D47" strokeWidth={3.5} strokeLinecap="round" />
          <path d={`M ${rightEyeX - 28} ${eyeY + 34} Q ${rightEyeX} ${eyeY + 48} ${rightEyeX + 30} ${eyeY + 34}`} fill="none" stroke="#8C5D47" strokeWidth={5} strokeLinecap="round" />
          <path d={`M ${rightEyeX - 16} ${eyeY + 46} Q ${rightEyeX} ${eyeY + 53} ${rightEyeX + 18} ${eyeY + 46}`} fill="none" stroke="#8C5D47" strokeWidth={3.5} strokeLinecap="round" />
          <path d={`M ${leftEyeX - 24} ${eyeY - 44} Q 200 ${eyeY - 30} ${rightEyeX + 24} ${eyeY - 48}`} fill="none" stroke={MASCOT_INK} strokeWidth={5} strokeLinecap="round" />
          <path d={`M ${leftEyeX - 14} ${eyeY - 56} Q 200 ${eyeY - 45} ${rightEyeX + 14} ${eyeY - 58}`} fill="none" stroke={MASCOT_INK} strokeWidth={4.2} strokeLinecap="round" />
          <path d={`M ${leftEyeX - 2} ${eyeY - 66} Q 200 ${eyeY - 60} ${rightEyeX + 2} ${eyeY - 68}`} fill="none" stroke={MASCOT_INK} strokeWidth={3.5} strokeLinecap="round" />
        </g>
      );
    }

    if (expression === "curious") {
      return (
        <g>
          <ellipse cx={leftEyeX} cy={eyeY + 6} rx={32} ry={16} fill="#FFFFFF" stroke={MASCOT_INK} strokeWidth={5.5} />
          <circle cx={leftEyeX + 10 + px} cy={eyeY + 6 + py} r={4.8} fill={MASCOT_INK} />
          <ellipse cx={rightEyeX + 2} cy={eyeY - 4} rx={42} ry={46} fill="#FFFFFF" stroke={MASCOT_INK} strokeWidth={6} />
          <path d={`M ${rightEyeX + 38} ${eyeY - 14} L ${rightEyeX + 24} ${eyeY - 8}`} stroke="#E04848" strokeWidth={3} strokeLinecap="round" />
          <circle cx={rightEyeX - 10 + px} cy={eyeY - 10 + py} r={5.5} fill={MASCOT_INK} />
          <path d={`M ${rightEyeX - 24} ${eyeY - 58} Q ${rightEyeX + 4} ${eyeY - 76} ${rightEyeX + 30} ${eyeY - 54}`} fill="none" stroke={MASCOT_INK} strokeWidth={7} strokeLinecap="round" />
        </g>
      );
    }

    return (
      <g>
        <ellipse cx={leftEyeX} cy={eyeY} rx={34} ry={36} fill="#FFFFFF" stroke={MASCOT_INK} strokeWidth={5.5} />
        <ellipse cx={rightEyeX} cy={eyeY} rx={34} ry={36} fill="#FFFFFF" stroke={MASCOT_INK} strokeWidth={5.5} />
        <circle cx={leftEyeX + 10 + px} cy={eyeY + 2 + py} r={5.5} fill={MASCOT_INK} />
        <circle cx={rightEyeX - 10 + px} cy={eyeY + 2 + py} r={5.5} fill={MASCOT_INK} />
      </g>
    );
  };

  const renderBeakAndMouth = () => {
    const bx = 200;
    const by = 228;

    if (open > 0.15) {
      const rx = 20 + open * 10;
      const ry = 22 + open * 22;
      return (
        <g>
          <ellipse cx={bx} cy={by + 32} rx={rx} ry={ry} fill="#7A2220" stroke={MASCOT_INK} strokeWidth={5.5} />
          <ellipse cx={bx} cy={by + 32 + ry * 0.45} rx={rx * 0.65} ry={ry * 0.35} fill="#E85A5A" />
          <path
            d={`M ${bx - 22} ${by + 4} Q ${bx} ${by - 12} ${bx + 22} ${by + 4} L ${bx} ${by + 28} Z`}
            fill="#F4A938"
            stroke={MASCOT_INK}
            strokeWidth={5.5}
            strokeLinejoin="round"
          />
        </g>
      );
    }

    return (
      <g>
        <path
          d={`M ${bx - 22} ${by + 4} Q ${bx} ${by - 12} ${bx + 22} ${by + 4} L ${bx} ${by + 28} Z`}
          fill="#F4A938"
          stroke={MASCOT_INK}
          strokeWidth={5.5}
          strokeLinejoin="round"
        />
        <path d={`M ${bx - 8} ${by + 1} L ${bx + 2} ${by - 5} L ${bx - 1} ${by + 10} Z`} fill="#FFE29E" />

        {expression === "smug" && (
          <g>
            <path
              d={`M ${bx - 34} ${by + 42} Q ${bx + 4} ${by + 58} ${bx + 44} ${by + 32} Q ${bx + 12} ${by + 74} ${bx - 34} ${by + 42} Z`}
              fill="#FFFFFF"
              stroke={MASCOT_INK}
              strokeWidth={5}
              strokeLinejoin="round"
            />
            <line x1={bx - 10} y1={by + 48} x2={bx - 12} y2={by + 59} stroke={MASCOT_INK} strokeWidth={3.5} />
            <line x1={bx + 8} y1={by + 48} x2={bx + 8} y2={by + 60} stroke={MASCOT_INK} strokeWidth={3.5} />
            <line x1={bx + 24} y1={by + 42} x2={bx + 26} y2={by + 54} stroke={MASCOT_INK} strokeWidth={3.5} />
            <path d={`M ${bx + 40} ${by + 24} Q ${bx + 50} ${by + 30} ${bx + 48} ${by + 40}`} fill="none" stroke={MASCOT_INK} strokeWidth={4.5} strokeLinecap="round" />
          </g>
        )}

        {expression === "deadpan" && (
          <g>
            <path
              d={`M ${bx - 38} ${by + 56} Q ${bx} ${by + 30} ${bx + 38} ${by + 56} Q ${bx} ${by + 46} ${bx - 38} ${by + 56} Z`}
              fill="#7A2220"
              stroke={MASCOT_INK}
              strokeWidth={5}
              strokeLinejoin="round"
            />
            <path
              d={`M ${bx - 10} ${by + 48} C ${bx - 12} ${by + 78}, ${bx + 16} ${by + 78}, ${bx + 14} ${by + 48} Z`}
              fill="#F26D7D"
              stroke={MASCOT_INK}
              strokeWidth={4.5}
              strokeLinejoin="round"
            />
            <line x1={bx + 2} y1={by + 52} x2={bx + 2} y2={by + 66} stroke="#B83B4C" strokeWidth={3} strokeLinecap="round" />
          </g>
        )}

        {expression === "curious" && (
          <path
            d={`M ${bx - 24} ${by + 50} Q ${bx - 8} ${by + 38} ${bx + 8} ${by + 50} Q ${bx + 20} ${by + 58} ${bx + 30} ${by + 44}`}
            fill="none"
            stroke={MASCOT_INK}
            strokeWidth={6}
            strokeLinecap="round"
          />
        )}

        {expression === "shock" && (
          <path
            d={`M ${bx - 40} ${by + 56} Q ${bx} ${by + 20} ${bx + 40} ${by + 56} Q ${bx} ${by + 78} ${bx - 40} ${by + 56} Z`}
            fill="#C93832"
            stroke={MASCOT_INK}
            strokeWidth={5.5}
            strokeLinejoin="round"
          />
        )}
      </g>
    );
  };

  const headPath =
    "M 200 66 C 288 64, 342 106, 346 192 C 358 268, 326 334, 200 338 C 74 334, 42 268, 54 192 C 58 106, 112 64, 200 66 Z";
  const profileHeadPath =
    "M 192 66 C 276 66, 330 108, 336 192 C 340 270, 304 334, 198 338 C 102 336, 60 272, 64 192 C 68 108, 118 66, 192 66 Z";
  const torsoPath =
    "M 126 370 C 102 414, 90 480, 120 514 C 150 538, 250 538, 280 514 C 310 480, 298 414, 274 370 C 254 352, 146 352, 126 370 Z";

  const renderHeadShadow = (rightSide: boolean, cover: number) => {
    const w = 310 * cover;
    return rightSide ? (
      <path
        d={`M ${356 - w} 64 C ${376 - w * 0.6} 184, ${340 - w * 0.4} 296, 120 330 L 120 354 L 390 354 L 390 64 Z`}
        fill="#7D5C43"
        opacity={0.22}
      />
    ) : (
      <path
        d={`M ${44 + w} 64 C ${24 + w * 0.6} 184, ${60 + w * 0.4} 296, 280 330 L 280 354 L 10 354 L 10 64 Z`}
        fill="#7D5C43"
        opacity={0.22}
      />
    );
  };

  const renderHead = () => {
    // ZONE 2: SIDE PROFILE (60 deg - 115 deg)
    if (headZone === "profile") {
      return (
        <g transform={`translate(200, 210) scale(${profileDir}, 1) translate(-200, -210)`}>
          {/* Single near ear tuft */}
          <path
            d="M 132 104 C 106 54, 138 26, 178 58 C 192 68, 198 82, 200 92 Z"
            fill="#B97B4A"
            stroke={MASCOT_INK}
            strokeWidth={8.8}
            strokeLinejoin="round"
            transform={`rotate(${-6 - accentMotion * 0.3}, 160, 88)`}
          />

          <g clipPath={`url(#${uid}-profile-head-clip)`}>
            <rect x={48} y={60} width={310} height={286} fill="#C68B59" />
            {/* Cream facial disc on the front half */}
            <path
              d="M 218 112 C 294 108, 344 148, 342 206 C 340 278, 294 328, 232 328 C 196 328, 194 166, 218 112 Z"
              fill="#FAF0DC"
              stroke="#9E663B"
              strokeWidth={5}
            />
            {renderHeadShadow(profileDir > 0 ? headShadowOnRight : !headShadowOnRight, headShadowCover)}
          </g>

          <path d={profileHeadPath} fill="none" stroke={MASCOT_INK} strokeWidth={9.5} strokeLinejoin="round" />

          {/* Prominent curved orange beak jutting out in profile */}
          <path
            d="M 326 218 C 362 216, 376 238, 356 262 L 326 248 Z"
            fill="#F4A938"
            stroke={MASCOT_INK}
            strokeWidth={5.8}
            strokeLinejoin="round"
          />
          <path d="M 332 224 L 352 230 L 336 238 Z" fill="#FFE29E" />

          {/* Single side eye with heavy eyelid + bloodshot vein */}
          {blink ? (
            <path d="M 258 182 Q 286 192 312 182" fill="none" stroke={MASCOT_INK} strokeWidth={7} strokeLinecap="round" />
          ) : (
            <g>
              <ellipse cx={284} cy={176} rx={30} ry={expression === "shock" ? 40 : 34} fill="#FFFDF8" stroke={MASCOT_INK} strokeWidth={5.5} />
              <path d="M 258 184 L 274 186" stroke="#E05A5A" strokeWidth={2.8} strokeLinecap="round" />
              <circle cx={294 + px * 0.5} cy={184 + py} r={5.2} fill={MASCOT_INK} />
              {(expression === "smug" || expression === "deadpan") && (
                <>
                  <defs>
                    <clipPath id={`${uid}-owl-prof-eye`}>
                      <ellipse cx={284} cy={176} rx={30} ry={34} />
                    </clipPath>
                  </defs>
                  <g clipPath={`url(#${uid}-owl-prof-eye)`}>
                    <path d="M 248 136 L 320 136 L 320 184 L 248 176 Z" fill="#B57948" />
                    <line x1={250} y1={176} x2={318} y2={184} stroke={MASCOT_INK} strokeWidth={6} />
                  </g>
                  <ellipse cx={284} cy={176} rx={30} ry={34} fill="none" stroke={MASCOT_INK} strokeWidth={5.5} />
                </>
              )}
              <path d="M 260 214 Q 284 224 308 214" fill="none" stroke="#8C5D47" strokeWidth={4.5} strokeLinecap="round" />
            </g>
          )}

          {/* Profile glasses lens + temple arm */}
          <g>
            <ellipse cx={288} cy={182} rx={34} ry={38} fill="none" stroke={MASCOT_INK} strokeWidth={5} />
            <line x1={254} y1={178} x2={176} y2={168} stroke={MASCOT_INK} strokeWidth={5.5} strokeLinecap="round" />
          </g>

          {/* Forehead wrinkle */}
          <path d="M 256 130 Q 288 124 316 134" fill="none" stroke={MASCOT_INK} strokeWidth={4.5} strokeLinecap="round" />

          {/* Profile mouth under beak */}
          {open > 0.15 ? (
            <path
              d={`M 276 266 Q 312 260 330 270 C 328 ${286 + open * 28}, 284 ${292 + open * 24}, 276 266 Z`}
              fill="#7A2220"
              stroke={MASCOT_INK}
              strokeWidth={5.5}
              strokeLinejoin="round"
            />
          ) : (
            <path
              d="M 272 276 Q 304 288 328 268"
              fill="none"
              stroke={MASCOT_INK}
              strokeWidth={5.5}
              strokeLinecap="round"
            />
          )}
        </g>
      );
    }

    // ZONE 3: BACK VIEW (>115 deg) — Zero front facial bleed-through!
    if (headZone === "back") {
      const backShift = Math.sin(normalizeAngle(effectiveHeadTurn - Math.PI)) * 22;
      return (
        <g>
          {/* Back of both brown ear tufts */}
          <g transform={`translate(${backShift * 0.5}, 0)`}>
            <path
              d="M 86 114 C 58 64, 86 32, 128 62 C 142 70, 150 84, 154 92 Z"
              fill="#A86D3E"
              stroke={MASCOT_INK}
              strokeWidth={8.8}
              strokeLinejoin="round"
              transform={`rotate(${-10 - accentMotion * 0.4}, 110, 96)`}
            />
            <path
              d="M 314 114 C 340 72, 316 40, 272 64 C 258 72, 250 84, 246 92 Z"
              fill="#A86D3E"
              stroke={MASCOT_INK}
              strokeWidth={8.8}
              strokeLinejoin="round"
              transform={`rotate(${16 + accentMotion * 0.4}, 290, 96)`}
            />
          </g>

          <g clipPath={`url(#${uid}-head-clip)`}>
            <rect x={36} y={60} width={328} height={284} fill="#BD8050" />
            {/* Layered V-feather markings on back of owl head */}
            <g
              transform={`translate(${backShift}, 0)`}
              fill="none"
              stroke="#8F5930"
              strokeWidth={5.5}
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity={0.7}
            >
              <path d="M 142 150 Q 158 166 174 150" />
              <path d="M 226 150 Q 242 166 258 150" />
              <path d="M 184 188 Q 200 206 216 188" />
              <path d="M 128 228 Q 146 246 164 228" />
              <path d="M 236 228 Q 254 246 272 228" />
              <path d="M 184 268 Q 200 284 216 268" />
            </g>
            {renderHeadShadow(headShadowOnRight, headShadowCover)}
          </g>
          <path d={headPath} fill="none" stroke={MASCOT_INK} strokeWidth={9.5} strokeLinejoin="round" />
        </g>
      );
    }

    // ZONE 1: FRONT TO 3/4 (< 60 deg) — Preserves exact v5 bựa owl face!
    return (
      <g>
        {showLeftTuftZone1 && (
          <path
            d="M 86 114 C 58 64, 86 32, 128 62 C 142 70, 150 84, 154 92 Z"
            fill="#B97B4A"
            stroke={MASCOT_INK}
            strokeWidth={8.8}
            strokeLinejoin="round"
            transform={`translate(${leftTuftX - 110}, 0) translate(110, 96) scale(${leftTuftScaleX}, 1) rotate(${-10 - accentMotion * 0.4}) translate(-110, -96)`}
          />
        )}
        {showRightTuftZone1 && (
          <path
            d="M 314 114 C 340 72, 316 40, 272 64 C 258 72, 250 84, 246 92 Z"
            fill="#B97B4A"
            stroke={MASCOT_INK}
            strokeWidth={8.8}
            strokeLinejoin="round"
            transform={`translate(${rightTuftX - 290}, 0) translate(290, 96) scale(${rightTuftScaleX}, 1) rotate(${16 + accentMotion * 0.4}) translate(-290, -96)`}
          />
        )}

        <g clipPath={`url(#${uid}-head-clip)`}>
          <rect x={36} y={60} width={328} height={284} fill="#C68B59" />
          <g transform={`translate(${200 + headShiftX}, 210) scale(${faceScaleX}, 1) translate(-200, -210)`}>
            <path
              d="M 200 126 C 160 94, 64 110, 62 198 C 60 278, 126 326, 200 328 C 274 326, 340 278, 338 198 C 336 110, 240 94, 200 126 Z"
              fill="#FAF0DC"
              stroke="#9E663B"
              strokeWidth={5}
            />
            <path d="M 154 316 Q 200 326 246 316" fill="none" stroke="#C9B294" strokeWidth={4.5} strokeLinecap="round" />
          </g>
          {renderHeadShadow(headShadowOnRight, headShadowCover)}
        </g>

        <path d={headPath} fill="none" stroke={MASCOT_INK} strokeWidth={9.5} strokeLinejoin="round" />

        <g transform={`translate(${200 + headShiftX}, 210) scale(${faceScaleX}, 1) translate(-200, -210)`}>
          {renderEyes()}
          <g transform={`rotate(-5, 200, ${eyeY + 8})`}>
            <circle cx={leftEyeX - 2} cy={eyeY + 8} r={41} fill="none" stroke={MASCOT_INK} strokeWidth={5} />
            <circle cx={rightEyeX + 2} cy={eyeY + 8} r={41} fill="none" stroke={MASCOT_INK} strokeWidth={5} />
            <line x1={leftEyeX + 38} y1={eyeY + 8} x2={rightEyeX - 38} y2={eyeY + 8} stroke={MASCOT_INK} strokeWidth={5} />
          </g>
          {renderBeakAndMouth()}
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
      </defs>

      <g transform={`translate(200, 594) scale(${flipX ? -scale : scale}, ${scale}) translate(-200, -594)`}>
        <ellipse cx={200} cy={586} rx={100} ry={17} fill="rgba(37, 29, 32, 0.16)" />

        <g transform={`translate(0, ${bob}) rotate(${waddleTilt}, 200, 520)`}>
          {/* Short Stubby Orange Feet */}
          <g>
            <g transform={`translate(0, ${legLiftL}) rotate(${legSwingL}, ${leftHipX}, 514)`}>
              <path
                d={`M ${leftHipX} 514 L ${leftHipX - 6} 566 C ${leftHipX - 6} 578, ${leftHipX - 32} 580, ${leftHipX - 32} 570 C ${leftHipX - 32} 564, ${leftHipX - 20} 560, ${leftHipX - 12} 560`}
                fill="none"
                stroke={MASCOT_INK}
                strokeWidth={26}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path d={`M ${leftHipX} 514 L ${leftHipX - 6} 564`} fill="none" stroke="#E59836" strokeWidth={12} strokeLinecap="round" />
            </g>

            <g transform={`translate(0, ${legLiftR}) rotate(${legSwingR}, ${rightHipX}, 514)`}>
              <path
                d={`M ${rightHipX} 514 L ${rightHipX + 6} 566 C ${rightHipX + 6} 578, ${rightHipX + 32} 580, ${rightHipX + 32} 570 C ${rightHipX + 32} 564, ${rightHipX + 20} 560, ${rightHipX + 12} 560`}
                fill="none"
                stroke={MASCOT_INK}
                strokeWidth={26}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path d={`M ${rightHipX} 514 L ${rightHipX + 6} 564`} fill="none" stroke="#E59836" strokeWidth={12} strokeLinecap="round" />
            </g>
          </g>

          {/* Back Arms (behind cylinder) */}
          {!leftArmInFront && renderArm("left", armLeft, leftShoulderX, armLeftWave, 0.9)}
          {!rightArmInFront && renderArm("right", armRight, rightShoulderX, armRightWave, 0.9)}

          {/* Chubby 360-Degree Cylindrical Sweater Torso */}
          <g>
            <g clipPath={`url(#${uid}-torso-clip)`}>
              <rect x={86} y={346} width={228} height={198} fill="#178577" />

              {/* Dynamic Light-Reactive Cel Shadow */}
              {torsoShadowOnRight ? (
                <path
                  d={`M ${300 - torsoShadowCover * 154} 352 C ${310 - torsoShadowCover * 138} 428, ${286 - torsoShadowCover * 124} 492, 118 514 L 118 548 L 340 548 L 340 352 Z`}
                  fill="#0F6358"
                />
              ) : (
                <path
                  d={`M ${100 + torsoShadowCover * 154} 352 C ${90 + torsoShadowCover * 138} 428, ${114 + torsoShadowCover * 124} 492, 282 514 L 282 548 L 60 548 L 60 352 Z`}
                  fill="#0F6358"
                />
              )}

              {/* Vertical sweater knit seams wrapping around cylinder */}
              {clothesOnCylinder &&
                seamAngles.map((theta, idx) => {
                  const p = projectCylinder(theta, tTurn, torsoRadius);
                  if (!p.visible) return null;
                  return (
                    <path
                      key={`seam-${idx}`}
                      d={`M ${200 + p.x} 356 Q ${200 + p.x * 1.06} 444 ${200 + p.x * 0.96} 532`}
                      fill="none"
                      stroke={MASCOT_INK}
                      strokeWidth={2.8}
                      opacity={0.18 * p.scaleX + 0.08}
                    />
                  );
                })}

              {/* FRONT Cylinder Details (theta0 = 0): V-neck collar + red bowtie */}
              {frontProj.visible && (
                <g transform={`translate(${200 + frontProj.x}, 0) scale(${frontProj.scaleX}, 1) translate(-200, 0)`}>
                  <path d="M 168 352 L 200 392 L 232 352 Z" fill="#FFF6E8" stroke={MASCOT_INK} strokeWidth={5} strokeLinejoin="round" />
                  <g transform="translate(200, 394) rotate(-8)">
                    <path
                      d="M -25 -12 L 0 0 L -25 12 Z M 25 -12 L 0 0 L 25 12 Z"
                      fill="#E85042"
                      stroke={MASCOT_INK}
                      strokeWidth={5}
                      strokeLinejoin="round"
                    />
                    <circle cx={0} cy={0} r={6.5} fill="#F46B5E" stroke={MASCOT_INK} strokeWidth={4.5} />
                  </g>
                </g>
              )}

              {/* BACK Cylinder Details (theta0 = PI): Back sweater collar band + center knit seam + tail feathers */}
              {backProj.visible && (
                <g transform={`translate(${200 + backProj.x}, 0) scale(${backProj.scaleX}, 1) translate(-200, 0)`}>
                  <path
                    d="M 152 352 Q 200 374 248 352 L 248 368 Q 200 390 152 368 Z"
                    fill="#FFF6E8"
                    stroke={MASCOT_INK}
                    strokeWidth={4.5}
                    strokeLinejoin="round"
                  />
                  <line x1={200} y1={380} x2={200} y2={500} stroke={MASCOT_INK} strokeWidth={3.5} opacity={0.22} strokeDasharray="6 6" />
                </g>
              )}

              <line x1={112} y1={504} x2={288} y2={504} stroke={MASCOT_INK} strokeWidth={4.5} opacity={0.35} />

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
                      y1={352}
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

          {/* Small brown owl tail feathers peeking at back hem when turned around */}
          {backProj.visible && backProj.z > 0.2 && (
            <g transform={`translate(${200 + backProj.x * 0.75}, 520) scale(${backProj.scaleX}, 1)`}>
              <path
                d="M -26 0 L -14 26 L 0 10 L 14 26 L 26 0 Z"
                fill="#A86D3E"
                stroke={MASCOT_INK}
                strokeWidth={6}
                strokeLinejoin="round"
              />
            </g>
          )}

          {/* Front Arms (in front of cylinder) */}
          {leftArmInFront && renderArm("left", armLeft, leftShoulderX, armLeftWave, 1)}
          {rightArmInFront && renderArm("right", armRight, rightShoulderX, armRightWave, 1)}

          {/* Debug Shoulder Anchors */}
          {showDebugGrid && (
            <g>
              <circle cx={leftShoulderX} cy={410} r={7} fill={leftArmInFront ? "#22C55E" : "#EF4444"} stroke="#FFFFFF" strokeWidth={2.5} />
              <circle cx={rightShoulderX} cy={410} r={7} fill={rightArmInFront ? "#22C55E" : "#EF4444"} stroke="#FFFFFF" strokeWidth={2.5} />
            </g>
          )}

          {/* GIANT LUMPY BỰA OWL HEAD (3-Zone Rotation) */}
          <g transform={`translate(0, 46) rotate(${headTilt}, 200, 324)`}>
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
