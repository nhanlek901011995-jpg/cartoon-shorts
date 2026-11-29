// Hand-painted Canvas2D textures (cached) for "Fury vs. Usyk II":
// Boxing Arena (ring canvas, apron, floor, crowd stands, scoreboard, gold belts),
// Swimming Pool (mosaic tiles, waterline, waterproof stopwatch 04:27->04:30),
// Sealed Room Diorama (wooden tabletop, exhaust smoke puff), plus sky clouds.
import * as THREE from "three";

export const rng = (seed: number) => {
  let s = (seed * 9301 + 49297) % 233280 || 1;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
};

const cache = new Map<string, THREE.CanvasTexture>();
export const ctex = (
  key: string,
  w: number,
  h: number,
  draw: (g: CanvasRenderingContext2D, r: () => number) => void
) => {
  let t = cache.get(key);
  if (!t) {
    const cv = document.createElement("canvas");
    cv.width = w;
    cv.height = h;
    draw(cv.getContext("2d")!, rng(key.length * 131 + key.charCodeAt(0)));
    t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    cache.set(key, t);
  }
  return t;
};

export const rep = (t: THREE.Texture, x: number, y: number) => {
  const c = t.clone();
  c.repeat.set(x, y);
  c.needsUpdate = true;
  return c;
};

const pick = <T,>(r: () => number, a: T[]) =>
  a[Math.floor(r() * a.length) % a.length];
const TAU = Math.PI * 2;
const U = (r: () => number, a: number, b: number) => a + (b - a) * r();

const rr = (
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  k: number
) => {
  k = Math.max(0, Math.min(k, w / 2, h / 2));
  g.beginPath();
  g.moveTo(x + k, y);
  g.arcTo(x + w, y, x + w, y + h, k);
  g.arcTo(x + w, y + h, x, y + h, k);
  g.arcTo(x, y + h, x, y, k);
  g.arcTo(x, y, x + w, y, k);
  g.closePath();
};

// ---------------- Boxing Arena Textures ----------------

export const ringCanvasTex = () =>
  ctex("ringCanvas", 1024, 1024, (g, r) => {
    g.fillStyle = "#e6ebf2";
    g.fillRect(0, 0, 1024, 1024);

    // Subtle woven canvas texture
    g.strokeStyle = "rgba(160,175,198,0.18)";
    g.lineWidth = 2;
    for (let i = 0; i < 1024; i += 16) {
      g.beginPath();
      g.moveTo(0, i);
      g.lineTo(1024, i);
      g.stroke();
      g.beginPath();
      g.moveTo(i, 0);
      g.lineTo(i, 1024);
      g.stroke();
    }

    // Soft scuff / chalk marks near center
    for (let i = 0; i < 36; i++) {
      g.fillStyle =
        r() > 0.5 ? "rgba(120,138,168,0.08)" : "rgba(255,255,255,0.16)";
      g.beginPath();
      g.ellipse(
        U(r, 180, 844),
        U(r, 180, 844),
        U(r, 18, 65),
        U(r, 8, 28),
        U(r, 0, Math.PI),
        0,
        TAU
      );
      g.fill();
    }

    // Outer royal-blue & gold ring border
    g.strokeStyle = "#1d3d7a";
    g.lineWidth = 28;
    g.strokeRect(44, 44, 936, 936);
    g.strokeStyle = "#d9a438";
    g.lineWidth = 6;
    g.strokeRect(66, 66, 892, 892);

    // Center championship ring crest
    g.strokeStyle = "rgba(29,61,122,0.28)";
    g.lineWidth = 10;
    g.beginPath();
    g.arc(512, 512, 165, 0, TAU);
    g.stroke();
    g.strokeStyle = "rgba(217,164,56,0.45)";
    g.lineWidth = 5;
    g.beginPath();
    g.arc(512, 512, 145, 0, TAU);
    g.stroke();

    // Corner red / blue zone markers
    g.fillStyle = "rgba(200,48,48,0.22)";
    g.fillRect(66, 66, 110, 110);
    g.fillStyle = "rgba(40,88,184,0.22)";
    g.fillRect(848, 848, 110, 110);
  });

export const apronTex = () =>
  ctex("ringApron", 512, 128, (g) => {
    g.fillStyle = "#152954";
    g.fillRect(0, 0, 512, 128);
    // Gold top and bottom trim bands
    g.fillStyle = "#e0ad3b";
    g.fillRect(0, 6, 512, 10);
    g.fillRect(0, 112, 512, 8);
    // Subtle vertical pleat lines
    g.strokeStyle = "rgba(8,14,32,0.45)";
    g.lineWidth = 3;
    for (let x = 32; x < 512; x += 48) {
      g.beginPath();
      g.moveTo(x, 18);
      g.lineTo(x, 110);
      g.stroke();
    }
    // Center emblem bar
    g.fillStyle = "rgba(224,173,59,0.2)";
    g.fillRect(156, 36, 200, 56);
    g.strokeStyle = "#e0ad3b";
    g.lineWidth = 2;
    g.strokeRect(156, 36, 200, 56);
  });

export const arenaFloorTex = () =>
  ctex("arenaFloor", 512, 512, (g, r) => {
    g.fillStyle = "#1c2233";
    g.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 8; x++) {
        g.fillStyle = pick(r, ["#1e2538", "#232b40", "#1a2030"]);
        g.fillRect(x * 64 + 2, y * 64 + 2, 60, 60);
      }
    }
  });

export const crowdStandTex = (rows = 8, repeatX = 6) =>
  ctex(`crowdStand_${rows}_${repeatX}`, 512, 256, (g, r) => {
    g.fillStyle = "#0b1018";
    g.fillRect(0, 0, 512, 256);
    const rowH = 256 / rows;
    for (let row = 0; row < rows; row++) {
      const y = row * rowH;
      // Bleacher step shadow & lip
      g.fillStyle = "#182130";
      g.fillRect(0, y + rowH * 0.68, 512, rowH * 0.32);
      g.fillStyle = "rgba(0,0,0,0.5)";
      g.fillRect(0, y + rowH * 0.62, 512, rowH * 0.1);

      const cols = 38;
      for (let k = 0; k < cols; k++) {
        const x = k * (512 / cols) + (r() - 0.5) * 5;
        const yy = y + rowH * 0.22 + r() * rowH * 0.38;
        const roll = r();
        const col =
          roll > 0.9
            ? "220,210,190"
            : roll > 0.78
              ? "168,48,56"
              : roll > 0.64
                ? "66,104,158"
                : roll > 0.5
                  ? "184,148,72"
                  : "56,64,84";
        g.fillStyle = `rgba(${col},${0.78 + r() * 0.2})`;
        g.beginPath();
        g.arc(x, yy, 1.8 + r() * 1.6, 0, TAU);
        g.fill();
      }
    }
    // Camera flashes
    for (let i = 0; i < 14; i++) {
      g.fillStyle = "rgba(255,248,225,0.88)";
      g.beginPath();
      g.arc(r() * 512, r() * 256, 1.6 + r() * 2.4, 0, TAU);
      g.fill();
    }
  });

export const scoreboardTex = () =>
  ctex("scoreboard", 1024, 512, (g) => {
    t_clamp(g);
    const bg = g.createLinearGradient(0, 0, 0, 512);
    bg.addColorStop(0, "#0b142b");
    bg.addColorStop(0.5, "#13234a");
    bg.addColorStop(1, "#091022");
    g.fillStyle = bg;
    g.fillRect(0, 0, 1024, 512);

    // Outer gold frame
    g.strokeStyle = "#f2c14e";
    g.lineWidth = 14;
    rr(g, 18, 18, 988, 476, 20);
    g.stroke();
    g.strokeStyle = "#fff0b5";
    g.lineWidth = 3;
    rr(g, 34, 34, 956, 444, 14);
    g.stroke();

    // Crown icon at top
    g.fillStyle = "#f2c14e";
    g.beginPath();
    g.moveTo(462, 108);
    g.lineTo(448, 64);
    g.lineTo(482, 86);
    g.lineTo(512, 54);
    g.lineTo(542, 86);
    g.lineTo(576, 64);
    g.lineTo(562, 108);
    g.closePath();
    g.fill();

    // Header text: DECEMBER · HEAVYWEIGHT CROWN
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillStyle = "#ffe599";
    g.font = "900 44px 'Arial Black', Impact, sans-serif";
    g.fillText("DECEMBER · HEAVYWEIGHT CROWN", 512, 164);

    // Divider line
    g.fillStyle = "#f2c14e";
    g.fillRect(160, 210, 704, 4);

    // Big $200M purse readout
    g.fillStyle = "#ffda66";
    g.font = "900 132px 'Arial Black', Impact, sans-serif";
    g.fillText("$200M", 512, 330);

    // Sub-banner
    g.fillStyle = "#b8d0ff";
    g.font = "bold 30px Arial, sans-serif";
    g.fillText("UNDISPUTED REMATCH · FURY vs. USYK II", 512, 434);
  });

function t_clamp(_g: CanvasRenderingContext2D) {
  // helper marker for crisp non-repeating plates
}

export const beltTex = () =>
  ctex("goldBelt", 512, 256, (g) => {
    g.fillStyle = "#2b1c12";
    g.fillRect(0, 0, 512, 256);
    // Gold leather trim
    g.fillStyle = "#e6b43c";
    g.fillRect(0, 12, 512, 10);
    g.fillRect(0, 234, 512, 10);
    // Center medallion
    const gr = g.createRadialGradient(256, 128, 12, 256, 128, 110);
    gr.addColorStop(0, "#fff2a8");
    gr.addColorStop(0.6, "#f0b938");
    gr.addColorStop(1, "#a67518");
    g.fillStyle = gr;
    g.beginPath();
    g.ellipse(256, 128, 118, 92, 0, 0, TAU);
    g.fill();
    g.strokeStyle = "#4d3206";
    g.lineWidth = 6;
    g.stroke();
    // Side plates
    for (const sx of [96, 416]) {
      g.fillStyle = "#e8b43c";
      g.beginPath();
      g.ellipse(sx, 128, 42, 58, 0, 0, TAU);
      g.fill();
      g.stroke();
    }
  });

// ---------------- Swimming Pool Textures ----------------

export const poolTileTex = () =>
  ctex("poolTile", 512, 512, (g, r) => {
    g.fillStyle = "#bfeef5";
    g.fillRect(0, 0, 512, 512);
    const cols = ["#2db9cc", "#26adc2", "#38c5d6", "#229eb5", "#43cedb"];
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 8; x++) {
        g.fillStyle = pick(r, cols);
        g.fillRect(x * 64 + 3, y * 64 + 3, 58, 58);
        g.fillStyle = "rgba(255,255,255,0.18)";
        g.fillRect(x * 64 + 5, y * 64 + 5, 54, 6);
      }
    }
  });

export const poolWallTex = () =>
  ctex("poolWall", 512, 256, (g, r) => {
    g.fillStyle = "#b5e9f2";
    g.fillRect(0, 0, 512, 256);
    const cols = ["#26a8bd", "#1f99b0", "#32b7ca", "#2daec4"];
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 8; x++) {
        g.fillStyle = y === 0 ? "#13658a" : pick(r, cols);
        g.fillRect(x * 64 + 3, y * 64 + 3, 58, 58);
      }
    }
  });

export const stopwatchTex = (label: string) => {
  const t = ctex("stopwatch_" + label, 512, 256, (g) => {
    // Waterproof yellow-and-black sports bezel
    g.fillStyle = "#18202c";
    g.fillRect(0, 0, 512, 256);
    g.strokeStyle = "#f2c938";
    g.lineWidth = 14;
    rr(g, 12, 12, 488, 232, 22);
    g.stroke();

    // Inner backlit LCD screen
    g.fillStyle = "#bfe8d8";
    rr(g, 34, 58, 444, 160, 14);
    g.fill();
    g.strokeStyle = "#2b4248";
    g.lineWidth = 4;
    g.stroke();

    // Header label
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillStyle = "#f2c938";
    g.font = "bold 24px Arial, sans-serif";
    g.fillText("WATERPROOF · BREATH HOLD", 256, 34);

    // Bold digital timer readout (04:27 -> 04:30)
    g.fillStyle = "#0e1d24";
    g.font = "900 118px 'Courier New', monospace";
    g.fillText(label, 256, 142);
  });
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
};

// ---------------- Diorama Textures ----------------

export const woodTableTex = () =>
  ctex("woodTable", 512, 512, (g, r) => {
    const fills = ["#b97d49", "#ad723f", "#c48853", "#a56b3a"];
    for (let i = 0; i < 8; i++) {
      const y = i * 64;
      g.fillStyle = pick(r, fills);
      g.fillRect(0, y, 512, 64);
      // Subtle wood grain fibers
      g.strokeStyle = "rgba(75,38,14,0.32)";
      g.lineWidth = 1.8;
      for (let k = 0; k < 7; k++) {
        const gy = y + 6 + r() * 52;
        g.beginPath();
        g.moveTo(0, gy);
        g.bezierCurveTo(170, gy + (r() - 0.5) * 10, 340, gy + (r() - 0.5) * 10, 512, gy);
        g.stroke();
      }
      // Occasional wood knot
      if (r() > 0.45) {
        const kx = 40 + r() * 430;
        const ky = y + 18 + r() * 28;
        g.strokeStyle = "rgba(68,34,12,0.38)";
        g.beginPath();
        g.ellipse(kx, ky, 14, 6, (r() - 0.5) * 0.3, 0, TAU);
        g.stroke();
      }
      // Plank seam + bevel highlight
      g.fillStyle = "#4d2a12";
      g.fillRect(0, y, 512, 3);
      g.fillStyle = "rgba(255,218,175,0.16)";
      g.fillRect(0, y + 3, 512, 2);
    }
  });

export const workshopWallTex = () =>
  ctex("workshopWall", 512, 512, (g, r) => {
    // Warm plaster upper wall
    const grad = g.createLinearGradient(0, 0, 0, 340);
    grad.addColorStop(0, "#d8d1c5");
    grad.addColorStop(1, "#c7beb0");
    g.fillStyle = grad;
    g.fillRect(0, 0, 512, 340);
    // Subtle plaster speckles & vertical weather streaks
    for (let i = 0; i < 650; i++) {
      g.fillStyle = r() > 0.5 ? "rgba(80,70,58,0.06)" : "rgba(255,250,240,0.08)";
      g.fillRect(r() * 512, r() * 340, 2 + r() * 3, 2 + r() * 3);
    }
    // Wainscot molding rail
    g.fillStyle = "#5c4a3a";
    g.fillRect(0, 336, 512, 12);
    g.fillStyle = "#7a6450";
    g.fillRect(0, 348, 512, 164);
    // Vertical wood wainscot slats
    for (let x = 0; x < 512; x += 32) {
      g.fillStyle = "rgba(42,28,16,0.35)";
      g.fillRect(x, 348, 3, 164);
      g.fillStyle = "rgba(255,235,205,0.1)";
      g.fillRect(x + 3, 348, 2, 164);
    }
  });

export const oxygenGaugeTex = () =>
  ctex("oxygenGauge", 512, 256, (g) => {
    g.fillStyle = "#16202e";
    g.fillRect(0, 0, 512, 256);
    g.strokeStyle = "#d9a73e";
    g.lineWidth = 8;
    g.strokeRect(12, 12, 488, 232);
    // Corner bolts
    g.fillStyle = "#8a96a8";
    for (const [bx, by] of [[28, 28], [484, 28], [28, 228], [484, 228]]) {
      g.beginPath();
      g.arc(bx, by, 7, 0, TAU);
      g.fill();
    }
    g.fillStyle = "#f4f6fa";
    g.font = "900 28px system-ui, sans-serif";
    g.textAlign = "center";
    g.fillText("SEALED ROOM · 12 ROUNDS", 256, 60);
    // Left dial: V8 FUEL (Red/Empty)
    g.fillStyle = "#0e1520";
    g.beginPath();
    g.arc(140, 152, 58, 0, TAU);
    g.fill();
    g.strokeStyle = "#e84838";
    g.lineWidth = 6;
    g.beginPath();
    g.arc(140, 152, 46, Math.PI * 0.85, Math.PI * 1.45);
    g.stroke();
    g.strokeStyle = "#ffffff";
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(140, 152);
    g.lineTo(106, 168);
    g.stroke();
    g.fillStyle = "#ff6b5b";
    g.font = "800 18px system-ui, sans-serif";
    g.fillText("V8: GAS OUT", 140, 226);
    // Right dial: SUB O2 (Cyan/Full)
    g.fillStyle = "#0e1520";
    g.beginPath();
    g.arc(372, 152, 58, 0, TAU);
    g.fill();
    g.strokeStyle = "#2cd4e8";
    g.lineWidth = 6;
    g.beginPath();
    g.arc(372, 152, 46, Math.PI * 0.85, Math.PI * 2.15);
    g.stroke();
    g.strokeStyle = "#ffffff";
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(372, 152);
    g.lineTo(408, 134);
    g.stroke();
    g.fillStyle = "#5be9fa";
    g.font = "800 18px system-ui, sans-serif";
    g.fillText("SUB: O2 FULL", 372, 226);
  });

export const truckPaintTex = () =>
  ctex("truckPaint", 512, 512, (g, r) => {
    g.fillStyle = "#c92b24";
    g.fillRect(0, 0, 512, 512);
    // Hammered metallic mottling
    for (let i = 0; i < 240; i++) {
      g.fillStyle = r() > 0.5 ? "rgba(255,140,120,0.08)" : "rgba(70,12,10,0.1)";
      g.beginPath();
      g.arc(r() * 512, r() * 512, 6 + r() * 18, 0, TAU);
      g.fill();
    }
    // Twin white racing stripes
    g.fillStyle = "#f2efe9";
    g.fillRect(198, 0, 36, 512);
    g.fillRect(278, 0, 36, 512);
    // Panel seams & rivets
    g.strokeStyle = "rgba(45,8,8,0.55)";
    g.lineWidth = 4;
    g.strokeRect(14, 14, 484, 484);
    g.beginPath();
    g.moveTo(0, 256);
    g.lineTo(512, 256);
    g.stroke();
    g.fillStyle = "#e6e8ec";
    for (let x = 32; x <= 480; x += 64) {
      g.beginPath();
      g.arc(x, 28, 4, 0, TAU);
      g.arc(x, 484, 4, 0, TAU);
      g.fill();
    }
    // Grime & mud splatters near bottom
    for (let i = 0; i < 180; i++) {
      g.fillStyle = "rgba(42,30,20,0.16)";
      g.beginPath();
      g.arc(r() * 512, 340 + r() * 172, 2 + r() * 6, 0, TAU);
      g.fill();
    }
  });

export const tireTreadTex = () =>
  ctex("tireTread", 256, 256, (g, r) => {
    g.fillStyle = "#1f2228";
    g.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 32) {
      g.fillStyle = "#2f343d";
      g.fillRect(12, y + 4, 96, 18);
      g.fillRect(148, y + 14, 96, 18);
    }
    for (let i = 0; i < 200; i++) {
      g.fillStyle = "rgba(120,105,85,0.14)";
      g.fillRect(r() * 256, r() * 256, 3, 3);
    }
  });

export const subHullTex = () =>
  ctex("subHull", 512, 512, (g, r) => {
    const grad = g.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, "#ffd447");
    grad.addColorStop(0.55, "#f2bc24");
    grad.addColorStop(1, "#c98f12");
    g.fillStyle = grad;
    g.fillRect(0, 0, 512, 512);
    // Steel plate seams
    g.strokeStyle = "rgba(95,62,8,0.45)";
    g.lineWidth = 4;
    for (const y of [128, 256, 384]) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(512, y);
      g.stroke();
    }
    for (const x of [170, 340]) {
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x, 512);
      g.stroke();
    }
    // Rivet rows
    g.fillStyle = "rgba(255,245,200,0.7)";
    for (let x = 16; x < 512; x += 28) {
      for (const y of [118, 138, 246, 266, 374, 394]) {
        g.beginPath();
        g.arc(x, y, 3, 0, TAU);
        g.fill();
      }
    }
    // Subtle underwater wear blotches
    for (let i = 0; i < 120; i++) {
      g.fillStyle = "rgba(40,95,90,0.08)";
      g.beginPath();
      g.arc(r() * 512, r() * 512, 5 + r() * 14, 0, TAU);
      g.fill();
    }
  });

export const hammeredMetalTex = () =>
  ctex("hammeredMetal", 256, 256, (g, r) => {
    g.fillStyle = "#b7c0cc";
    g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 220; i++) {
      const cx = r() * 256;
      const cy = r() * 256;
      const rad = 6 + r() * 14;
      const gr = g.createRadialGradient(cx, cy, 1, cx, cy, rad);
      gr.addColorStop(0, r() > 0.5 ? "rgba(255,255,255,0.28)" : "rgba(65,75,90,0.24)");
      gr.addColorStop(1, "rgba(180,190,200,0)");
      g.fillStyle = gr;
      g.beginPath();
      g.arc(cx, cy, rad, 0, TAU);
      g.fill();
    }
  });

export const smokePuffTex = () => {
  const t = ctex("smokePuffDark", 256, 256, (g) => {
    const drawLobe = (x: number, y: number, r: number, a: number) => {
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, `rgba(28,30,36,${a})`);
      gr.addColorStop(0.65, `rgba(38,40,48,${a * 0.85})`);
      gr.addColorStop(1, "rgba(38,40,48,0)");
      g.fillStyle = gr;
      g.beginPath();
      g.arc(x, y, r, 0, TAU);
      g.fill();
    };
    drawLobe(128, 128, 86, 0.92);
    drawLobe(88, 138, 62, 0.85);
    drawLobe(168, 132, 58, 0.85);
    drawLobe(124, 92, 60, 0.88);
  });
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
};

// ---------------- Sky Cloud Sprites ----------------

export const CLOUD_DAY = { lit: "#fbf8f1", mid: "#e1e5f3", shade: "#c3cbe9" };
export const cloudHD = (seed: number, pal = CLOUD_DAY) =>
  ctex(`cloudHD_${pal.lit}_${seed}`, 1024, 512, (g) => {
    const r = rng(seed * 7919 + 17);
    const W = 1024,
      H = 512,
      base = 400;
    const n = 6 + Math.floor(r() * 4),
      lobes: { x: number; y: number; r: number }[] = [];
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n,
        rad = (60 + 110 * Math.sin(Math.PI * t) ** 0.8) * U(r, 0.75, 1.15);
      lobes.push({
        x: 150 + t * 724 + U(r, -30, 30),
        y: base - rad * U(r, 0.35, 0.65),
        r: rad,
      });
    }
    for (let i = 0; i < Math.floor(n / 2); i++) {
      const t = U(r, 0.25, 0.75),
        rad = U(r, 60, 110);
      lobes.push({
        x: 150 + t * 724,
        y: base - 150 - rad * U(r, 0.3, 0.7),
        r: rad,
      });
    }
    const layer = (
      dx: number,
      dy: number,
      k: number,
      col: string,
      blur: number
    ) => {
      g.save();
      g.filter = `blur(${blur}px)`;
      g.fillStyle = col;
      g.beginPath();
      for (const l of lobes) {
        const x = l.x + dx * l.r,
          y = l.y + dy * l.r;
        g.moveTo(x + l.r * k, y);
        g.arc(x, y, l.r * k, 0, TAU);
      }
      g.fill();
      g.restore();
    };
    layer(0, 0, 1.0, pal.shade, 6);
    layer(-0.04, -0.12, 0.9, pal.mid, 8);
    layer(-0.1, -0.26, 0.72, pal.lit, 10);
    g.globalCompositeOperation = "destination-in";
    const m = g.createLinearGradient(0, base - 18, 0, base + 6);
    m.addColorStop(0, "rgba(0,0,0,1)");
    m.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = m;
    g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = "source-over";
  });
