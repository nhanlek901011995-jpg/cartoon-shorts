import * as THREE from "three";
import { INK_COLOR, shiftHexColor } from "./core";

export type OutfitStyle = "sweater" | "suit" | "vest" | "jersey" | "spursJersey" | "tshirt";

export interface OutfitConfig {
  style?: OutfitStyle;
  /** Primary shirt/jacket color (default fresh teal #20B2AA) */
  primary?: string;
  /** Secondary color (jacket lapels, vest, or jersey trim) */
  secondary?: string;
  /** Accent color (tie, buttons, or jersey number) */
  accent?: string;
  /** Optional jersey number when style === "jersey" */
  jerseyNumber?: string;
}

/**
 * Generates a high-res outfit texture mapped onto the canonical capsule torso.
 * Note: Returns a color texture meant to be paired with makeBrightCelMaterial(tex, "#FFFFFF", "#C8D3DC")
 * so multi-colored outfits (suits, vests, jerseys) keep exact colors cleanly!
 */
export function makeOutfitTexture(cfg: OutfitConfig = {}): THREE.CanvasTexture {
  const {
    style = "sweater",
    primary = "#20B2AA",
    secondary,
    accent = "#F0B429",
    jerseyNumber = "23",
  } = cfg;

  const w = 1024;
  const h = 512;
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  const g = cv.getContext("2d")!;

  const cx = w * 0.5;
  g.lineCap = "round";
  g.lineJoin = "round";

  // Base fill
  g.fillStyle = primary;
  g.fillRect(0, 0, w, h);

  if (style === "sweater") {
    // Clean casual sweater with subtle collar button (short10_0060)
    g.fillStyle = "#FFFFFF";
    g.strokeStyle = shiftHexColor(primary, -0.18);
    g.lineWidth = 5.5;
    g.beginPath();
    g.arc(cx, 128, 9.5, 0, Math.PI * 2);
    g.fill();
    g.stroke();
  } else if (style === "suit") {
    // Classic RickClips suit jacket + white shirt V + tie + belt (short08_0180)
    const lapelCol = secondary ?? shiftHexColor(primary, -0.08);

    // White dress shirt V
    g.fillStyle = "#FFFFFF";
    g.strokeStyle = INK_COLOR;
    g.lineWidth = 7.5;
    g.beginPath();
    g.moveTo(cx - 56, 58);
    g.lineTo(cx + 56, 58);
    g.lineTo(cx, 245);
    g.closePath();
    g.fill();
    g.stroke();

    // Tie
    g.fillStyle = accent;
    g.lineWidth = 6.5;
    g.beginPath();
    g.moveTo(cx - 16, 86);
    g.lineTo(cx + 16, 86);
    g.lineTo(cx + 11, 118);
    g.lineTo(cx - 11, 118);
    g.closePath();
    g.fill();
    g.stroke();

    g.beginPath();
    g.moveTo(cx - 11, 118);
    g.lineTo(cx + 11, 118);
    g.lineTo(cx + 20, 224);
    g.lineTo(cx, 254);
    g.lineTo(cx - 20, 224);
    g.closePath();
    g.fill();
    g.stroke();

    // Lapels
    g.fillStyle = lapelCol;
    g.beginPath();
    g.moveTo(cx - 56, 58);
    g.lineTo(cx - 90, 118);
    g.lineTo(cx - 66, 144);
    g.lineTo(cx - 84, 166);
    g.lineTo(cx - 6, 248);
    g.closePath();
    g.fill();
    g.stroke();

    g.beginPath();
    g.moveTo(cx + 56, 58);
    g.lineTo(cx + 90, 118);
    g.lineTo(cx + 66, 144);
    g.lineTo(cx + 84, 166);
    g.lineTo(cx + 6, 248);
    g.closePath();
    g.fill();
    g.stroke();

    // Center seam + buttons
    g.beginPath();
    g.moveTo(cx, 248);
    g.lineTo(cx, 385);
    g.stroke();

    g.fillStyle = INK_COLOR;
    g.beginPath();
    g.arc(cx - 18, 290, 8, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.arc(cx - 18, 336, 8, 0, Math.PI * 2);
    g.fill();

    // Pocket square
    g.fillStyle = "#FFFFFF";
    g.beginPath();
    g.moveTo(cx + 62, 212);
    g.lineTo(cx + 98, 212);
    g.lineTo(cx + 88, 192);
    g.lineTo(cx + 70, 198);
    g.closePath();
    g.fill();
    g.stroke();
  } else if (style === "vest") {
    // Open western/work vest over shirt + belt buckle (short04_0060)
    const vestCol = secondary ?? "#8C5E3C";
    g.fillStyle = vestCol;
    g.strokeStyle = INK_COLOR;
    g.lineWidth = 7;

    // Wrap vest around back and open on front leaving shirt strip in center
    g.fillRect(0, 48, cx - 54, 326);
    g.fillRect(cx + 54, 48, w - (cx + 54), 326);

    // Crisp vest inner borders
    g.beginPath();
    g.moveTo(cx - 54, 48);
    g.lineTo(cx - 54, 374);
    g.moveTo(cx + 54, 48);
    g.lineTo(cx + 54, 374);
    g.stroke();

    // Brass vest buttons
    g.fillStyle = accent;
    for (const by of [185, 255]) {
      g.beginPath();
      g.arc(cx - 74, by, 9, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      g.beginPath();
      g.arc(cx + 74, by, 9, 0, Math.PI * 2);
      g.fill();
      g.stroke();
    }

    // Belt + buckle at bottom
    g.fillStyle = "#3E281B";
    g.fillRect(0, 368, w, 34);
    g.beginPath();
    g.moveTo(0, 368);
    g.lineTo(w, 368);
    g.moveTo(0, 402);
    g.lineTo(w, 402);
    g.stroke();

    g.fillStyle = accent;
    g.beginPath();
    g.ellipse(cx, 385, 30, 22, 0, 0, Math.PI * 2);
    g.fill();
    g.stroke();
  } else if (style === "jersey") {
    // Sports jersey with shoulder stripe & front number
    const stripeCol = secondary ?? "#FFFFFF";
    g.fillStyle = stripeCol;
    g.fillRect(0, 340, w, 26);

    g.strokeStyle = INK_COLOR;
    g.lineWidth = 6;
    g.beginPath();
    g.moveTo(0, 340);
    g.lineTo(w, 340);
    g.moveTo(0, 366);
    g.lineTo(w, 366);
    g.stroke();

    // Bold jersey number on chest
    g.fillStyle = accent;
    g.strokeStyle = INK_COLOR;
    g.lineWidth = 8;
    g.font = "900 124px sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.strokeText(jerseyNumber, cx, 215);
    g.fillText(jerseyNumber, cx, 215);
  } else if (style === "spursJersey") {
    // Authentic San Antonio Spurs Black & Metallic Silver #1 Jersey
    const silver = secondary ?? "#DCE3EE";
    // Twin vertical silver/white side stripes
    for (const sx of [cx - 210, cx + 178]) {
      g.fillStyle = silver;
      g.fillRect(sx, 20, 32, 420);
      g.fillStyle = "#FFFFFF";
      g.fillRect(sx + 10, 20, 12, 420);
    }
    // Silver & white V-neck collar trim
    g.strokeStyle = silver;
    g.lineWidth = 18;
    g.beginPath();
    g.moveTo(cx - 72, 44);
    g.lineTo(cx, 114);
    g.lineTo(cx + 72, 44);
    g.stroke();
    g.strokeStyle = "#FFFFFF";
    g.lineWidth = 6;
    g.stroke();

    // Hem band
    g.fillStyle = silver;
    g.fillRect(0, 368, w, 24);
    g.fillStyle = "#FFFFFF";
    g.fillRect(0, 376, w, 8);

    // Bold "SPURS" wordmark across chest
    g.font = "900 58px sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.strokeStyle = INK_COLOR;
    g.lineWidth = 10;
    g.strokeText("SPURS", cx, 168);
    g.fillStyle = silver;
    g.fillText("SPURS", cx, 168);

    // Oversized bold jersey number ("1") right below SPURS
    g.font = "900 132px sans-serif";
    g.strokeStyle = silver;
    g.lineWidth = 14;
    g.strokeText(jerseyNumber, cx, 276);
    g.fillStyle = accent;
    g.fillText(jerseyNumber, cx, 276);
  } else if (style === "tshirt") {
    // Simple crew-neck t-shirt
    g.strokeStyle = shiftHexColor(primary, -0.2);
    g.lineWidth = 8;
    g.beginPath();
    g.arc(cx, 56, 48, 0.15 * Math.PI, 0.85 * Math.PI);
    g.stroke();
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}
