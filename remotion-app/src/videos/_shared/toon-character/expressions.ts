import * as THREE from "three";
import { INK_COLOR, drawBrushStroke } from "./core";

export type ExpressionName =
  | "bored"
  | "smirk"
  | "happy"
  | "shocked"
  | "angry"
  | "talking";

export interface FaceConfig {
  expression?: ExpressionName;
  glasses?: boolean;
  mustache?: boolean;
  sweatDrop?: boolean;
  blush?: boolean;
  /** 0..1 mouth openness for lip-sync when expression is "talking" */
  mouthOpen?: number;
  /** Optional natural skin tone for the canonical head (defaults to #FFFFFF) */
  skinColor?: string;
}

/** Renders the canonical hand-inked 2D face texture mapped onto the 3D warped head */
export function makeFaceTexture(cfg: FaceConfig = {}): THREE.CanvasTexture {
  const {
    expression = "bored",
    glasses = false,
    mustache = false,
    sweatDrop = false,
    blush = false,
    mouthOpen = 0.5,
    skinColor = "#FFFFFF",
  } = cfg;

  const w = 1024;
  const h = 512;
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  const g = cv.getContext("2d")!;

  g.fillStyle = skinColor;
  g.fillRect(0, 0, w, h);

  const cx = w * 0.5;
  const cy = h * 0.5;
  const leftX = cx - 34;
  const rightX = cx + 34;
  const eyeY = cy - 4;

  g.lineCap = "round";
  g.lineJoin = "round";

  if (blush) {
    g.fillStyle = "rgba(244, 156, 150, 0.25)";
    g.beginPath();
    g.ellipse(cx - 72, cy + 22, 18, 10, 0, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.ellipse(cx + 72, cy + 22, 18, 10, 0, 0, Math.PI * 2);
    g.fill();
  }

  // --- EYES & BROWS ---
  if (expression === "happy") {
    // Cheerful curved ^ ^ eyes (like short08_0180)
    drawBrushStroke(
      g,
      [
        [leftX - 22, eyeY + 6],
        [leftX - 8, eyeY - 12],
        [leftX + 8, eyeY - 12],
        [leftX + 22, eyeY + 6],
      ],
      9.2,
      INK_COLOR,
      1.1
    );
    drawBrushStroke(
      g,
      [
        [rightX - 22, eyeY + 6],
        [rightX - 8, eyeY - 12],
        [rightX + 8, eyeY - 12],
        [rightX + 22, eyeY + 6],
      ],
      9.2,
      INK_COLOR,
      2.3
    );
    drawBrushStroke(
      g,
      [
        [leftX - 20, eyeY - 34],
        [leftX, eyeY - 40],
        [leftX + 18, eyeY - 34],
      ],
      7.8,
      INK_COLOR,
      3.1
    );
    drawBrushStroke(
      g,
      [
        [rightX - 18, eyeY - 34],
        [rightX, eyeY - 40],
        [rightX + 20, eyeY - 34],
      ],
      7.8,
      INK_COLOR,
      4.2
    );
  } else if (expression === "shocked") {
    // Wide round cartoon eyes (like short04_0180)
    for (const [ex, px, seed] of [
      [leftX, 3, 1.4],
      [rightX, 1, 2.9],
    ] as [number, number, number][]) {
      g.fillStyle = "#FFFFFF";
      g.strokeStyle = INK_COLOR;
      g.lineWidth = 7.2;
      g.beginPath();
      g.ellipse(ex, eyeY, 24, 27, 0, 0, Math.PI * 2);
      g.fill();
      if (!glasses) g.stroke();

      g.fillStyle = INK_COLOR;
      g.beginPath();
      g.arc(ex + px, eyeY + 2, 6.2, 0, Math.PI * 2);
      g.fill();
    }
    // Raised worried eyebrows
    drawBrushStroke(
      g,
      [
        [leftX - 24, eyeY - 36],
        [leftX - 4, eyeY - 44],
        [leftX + 18, eyeY - 48],
      ],
      8.2,
      INK_COLOR,
      5.1
    );
    drawBrushStroke(
      g,
      [
        [rightX - 18, eyeY - 48],
        [rightX + 4, eyeY - 44],
        [rightX + 24, eyeY - 36],
      ],
      8.2,
      INK_COLOR,
      6.4
    );
  } else if (expression === "angry") {
    // Fierce slanted eyelids + sharp V brows
    for (const [ex, tilt, seed] of [
      [leftX, 7.5, 1.2],
      [rightX, -7.5, 2.8],
    ] as [number, number, number][]) {
      g.fillStyle = "#FFFFFF";
      g.beginPath();
      g.arc(ex, eyeY, 24, 0, Math.PI * 2);
      g.fill();

      g.fillStyle = INK_COLOR;
      g.beginPath();
      g.arc(ex + 2, eyeY + 5, 7.2, 0, Math.PI * 2);
      g.fill();

      g.save();
      g.beginPath();
      g.arc(ex, eyeY, 26, 0, Math.PI * 2);
      g.clip();
      g.fillStyle = "#FFFFFF";
      g.beginPath();
      g.moveTo(ex - 30, eyeY - 30);
      g.lineTo(ex + 30, eyeY - 30);
      g.lineTo(ex + 30, eyeY - 2 + tilt);
      g.lineTo(ex - 30, eyeY - 2 - tilt);
      g.closePath();
      g.fill();
      drawBrushStroke(
        g,
        [
          [ex - 26, eyeY - 2 - tilt],
          [ex, eyeY - 2],
          [ex + 26, eyeY - 2 + tilt],
        ],
        8.2,
        INK_COLOR,
        seed
      );
      g.restore();
    }
    drawBrushStroke(
      g,
      [
        [leftX - 24, eyeY - 36],
        [leftX, eyeY - 30],
        [leftX + 22, eyeY - 20],
      ],
      9.0,
      INK_COLOR,
      7.1
    );
    drawBrushStroke(
      g,
      [
        [rightX - 22, eyeY - 20],
        [rightX, eyeY - 30],
        [rightX + 24, eyeY - 36],
      ],
      9.0,
      INK_COLOR,
      8.3
    );
  } else {
    // Default "bored" / "smirk" / "talking": crisp half-lidded eyes (short10_0060 & short20_0180)
    const drawBoredEye = (ex: number, ey: number, lidTilt: number, seed: number) => {
      g.fillStyle = "#FFFFFF";
      g.beginPath();
      g.arc(ex, ey, 26, 0, Math.PI * 2);
      g.fill();

      g.fillStyle = INK_COLOR;
      g.beginPath();
      g.ellipse(ex + 3, ey + 5, 7.4, 6.6, 0.12, 0, Math.PI * 2);
      g.fill();

      g.fillStyle = "#FFFFFF";
      g.beginPath();
      g.arc(ex + 5.2, ey + 2.8, 1.8, 0, Math.PI * 2);
      g.fill();

      g.save();
      g.beginPath();
      g.arc(ex, ey, 27, 0, Math.PI * 2);
      g.clip();
      g.fillStyle = "#FFFFFF";
      g.beginPath();
      g.moveTo(ex - 32, ey - 32);
      g.lineTo(ex + 32, ey - 32);
      g.lineTo(ex + 32, ey - 1.5 + lidTilt);
      g.lineTo(ex - 32, ey - 1.5 - lidTilt);
      g.closePath();
      g.fill();

      drawBrushStroke(
        g,
        [
          [ex - 27, ey - 1.5 - lidTilt],
          [ex - 8, ey - 2.0],
          [ex + 10, ey - 1.0 + lidTilt * 0.5],
          [ex + 27, ey - 1.5 + lidTilt],
        ],
        7.8,
        INK_COLOR,
        seed
      );
      g.restore();
    };

    drawBoredEye(leftX, eyeY, 2.2, 1.3);
    drawBoredEye(rightX, eyeY, -1.8, 3.7);

    drawBrushStroke(
      g,
      [
        [leftX - 24, eyeY - 38],
        [leftX - 4, eyeY - 42],
        [leftX + 10, eyeY - 38],
        [leftX + 22, eyeY - 33],
      ],
      8.6,
      INK_COLOR,
      2.1
    );
    drawBrushStroke(
      g,
      [
        [rightX - 20, eyeY - 34],
        [rightX - 2, eyeY - 37.5],
        [rightX + 12, eyeY - 36.5],
        [rightX + 24, eyeY - 35],
      ],
      8.0,
      INK_COLOR,
      4.5
    );
  }

  // --- MUSTACHE (optional) ---
  if (mustache) {
    g.fillStyle = INK_COLOR;
    g.beginPath();
    g.moveTo(cx, cy + 28);
    g.bezierCurveTo(cx - 16, cy + 16, cx - 38, cy + 34, cx - 48, cy + 44);
    g.bezierCurveTo(cx - 34, cy + 48, cx - 16, cy + 38, cx, cy + 38);
    g.bezierCurveTo(cx + 16, cy + 38, cx + 34, cy + 48, cx + 48, cy + 44);
    g.bezierCurveTo(cx + 38, cy + 34, cx + 16, cy + 16, cx, cy + 28);
    g.closePath();
    g.fill();
  }

  // --- MOUTH ---
  const mouthY = mustache ? cy + 50 : cy + 36;
  if (expression === "happy") {
    // Big toothy cartoon grin (like short08_0180)
    g.fillStyle = "#FFFFFF";
    g.strokeStyle = INK_COLOR;
    g.lineWidth = 7;
    g.beginPath();
    g.roundRect(cx - 28, mouthY - 12, 56, 28, 12);
    g.fill();
    g.stroke();

    // Teeth grid lines
    g.lineWidth = 3.5;
    g.beginPath();
    g.moveTo(cx - 28, mouthY + 2);
    g.lineTo(cx + 28, mouthY + 2);
    g.moveTo(cx - 10, mouthY - 12);
    g.lineTo(cx - 10, mouthY + 16);
    g.moveTo(cx + 10, mouthY - 12);
    g.lineTo(cx + 10, mouthY + 16);
    g.stroke();
  } else if (expression === "smirk") {
    drawBrushStroke(
      g,
      [
        [cx - 16, mouthY + 1],
        [cx - 2, mouthY + 6],
        [cx + 10, mouthY + 4],
        [cx + 19, mouthY - 4],
      ],
      7.6,
      INK_COLOR,
      5.5
    );
  } else if (expression === "shocked") {
    drawBrushStroke(
      g,
      [
        [cx - 14, mouthY + 4],
        [cx, mouthY - 2],
        [cx + 14, mouthY + 4],
      ],
      7.2,
      INK_COLOR,
      6.1
    );
  } else if (expression === "angry") {
    drawBrushStroke(
      g,
      [
        [cx - 18, mouthY + 6],
        [cx, mouthY - 3],
        [cx + 18, mouthY + 6],
      ],
      7.8,
      INK_COLOR,
      6.8
    );
  } else if (expression === "talking") {
    const openH = 6 + mouthOpen * 16;
    g.fillStyle = "#4a2228";
    g.strokeStyle = INK_COLOR;
    g.lineWidth = 6.5;
    g.beginPath();
    g.ellipse(cx, mouthY + 2, 15, openH, 0, 0, Math.PI * 2);
    g.fill();
    g.stroke();
  } else {
    // "bored": small flat slanted mouth tucked right under eyes
    drawBrushStroke(
      g,
      [
        [cx - 12, mouthY],
        [cx - 1, mouthY - 1.5],
        [cx + 6, mouthY + 1],
        [cx + 13, mouthY + 4.5],
      ],
      8.0,
      INK_COLOR,
      6.2
    );
  }

  // --- SWEAT DROP (optional) ---
  if (sweatDrop) {
    const sx = cx - 78;
    const sy = cy - 40;
    g.fillStyle = "#8ee3ff";
    g.strokeStyle = INK_COLOR;
    g.lineWidth = 6.2;
    g.beginPath();
    g.moveTo(sx, sy - 22);
    g.bezierCurveTo(sx + 16, sy - 2, sx + 16, sy + 16, sx, sy + 18);
    g.bezierCurveTo(sx - 16, sy + 16, sx - 16, sy - 2, sx, sy - 22);
    g.closePath();
    g.fill();
    g.stroke();

    g.fillStyle = "#FFFFFF";
    g.beginPath();
    g.ellipse(sx - 3.5, sy + 2, 3.5, 7, -0.25, 0, Math.PI * 2);
    g.fill();
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}
