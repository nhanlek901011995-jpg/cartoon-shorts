// Canvas2D painted textures for the WWE WarGames 3D world (cached with SRGBColorSpace).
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
): THREE.CanvasTexture => {
  let t = cache.get(key);
  if (!t) {
    const cv = document.createElement("canvas");
    cv.width = w;
    cv.height = h;
    let hash = 0;
    for (let i = 0; i < key.length; i++) hash = (hash * 31 + key.charCodeAt(i)) | 0;
    draw(cv.getContext("2d")!, rng(Math.abs(hash) + 17));
    t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    cache.set(key, t);
  }
  return t;
};

/** Clone texture with independent UV repeat. */
export const rep = (t: THREE.Texture, x: number, y: number): THREE.Texture => {
  const c = t.clone();
  c.repeat.set(x, y);
  c.needsUpdate = true;
  return c;
};

const pick = <T>(r: () => number, a: T[]): T => a[Math.floor(r() * a.length) % a.length];

/** Off-white/grey wrestling canvas mat with subtle weave, scuff marks, and seam lines. */
export const matTex = () =>
  ctex("wargames_mat", 1024, 1024, (g, r) => {
    const S = 1024;
    g.fillStyle = "#dad8d2";
    g.fillRect(0, 0, S, S);

    // Subtle canvas weave & tonal blotches
    for (let i = 0; i < 40; i++) {
      const x = r() * S;
      const y = r() * S;
      const rad = 40 + r() * 110;
      const gr = g.createRadialGradient(x, y, 0, x, y, rad);
      const dark = r() > 0.45;
      gr.addColorStop(0, dark ? "rgba(130,126,118,0.08)" : "rgba(255,252,245,0.09)");
      gr.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = gr;
      g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }

    // Fine fabric cross-hatch
    g.strokeStyle = "rgba(90,88,82,0.045)";
    g.lineWidth = 1;
    for (let i = 0; i < S; i += 8) {
      g.beginPath();
      g.moveTo(i, 0);
      g.lineTo(i, S);
      g.stroke();
      g.beginPath();
      g.moveTo(0, i);
      g.lineTo(S, i);
      g.stroke();
    }

    // Panel seam lines
    g.strokeStyle = "rgba(85,82,76,0.22)";
    g.lineWidth = 2;
    for (const p of [S * 0.25, S * 0.5, S * 0.75]) {
      g.beginPath();
      g.moveTo(0, p);
      g.lineTo(S, p);
      g.stroke();
    }

    // Subtle boot scuffs
    g.lineCap = "round";
    for (let i = 0; i < 55; i++) {
      const x = 80 + r() * (S - 160);
      const y = 80 + r() * (S - 160);
      const ang = r() * Math.PI * 2;
      const len = 14 + r() * 34;
      g.strokeStyle = `rgba(75,72,68,${0.06 + r() * 0.08})`;
      g.lineWidth = 2 + r() * 4;
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(
        x + Math.cos(ang + 0.2) * len * 0.5,
        y + Math.sin(ang + 0.2) * len * 0.5,
        x + Math.cos(ang) * len,
        y + Math.sin(ang) * len
      );
      g.stroke();
    }

    // Outer mat border tape
    g.strokeStyle = "rgba(45,48,56,0.35)";
    g.lineWidth = 10;
    g.strokeRect(18, 18, S - 36, S - 36);
  });


/** Dark navy/crimson WWE WarGames ring apron. */
export const apronTex = () =>
  ctex("wargames_apron", 1024, 256, (g, r) => {
    const W = 1024;
    const H = 256;
    const gr = g.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, "#121a2e");
    gr.addColorStop(0.55, "#19243d");
    gr.addColorStop(1, "#0d1322");
    g.fillStyle = gr;
    g.fillRect(0, 0, W, H);

    // Crimson side bands
    g.fillStyle = "#8a1622";
    g.fillRect(0, 0, 140, H);
    g.fillRect(W - 140, 0, 140, H);

    // Diagonal hazard/cage accent stripes
    g.fillStyle = "rgba(18,26,46,0.45)";
    for (let x = -40; x < 160; x += 28) {
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x + 14, 0);
      g.lineTo(x - 16, H);
      g.lineTo(x - 30, H);
      g.closePath();
      g.fill();

      g.beginPath();
      g.moveTo(W - x, 0);
      g.lineTo(W - x - 14, 0);
      g.lineTo(W - x + 16, H);
      g.lineTo(W - x + 30, H);
      g.closePath();
      g.fill();
    }

    // Top & bottom metallic trim
    g.fillStyle = "#b89644";
    g.fillRect(0, 10, W, 6);
    g.fillRect(0, H - 18, W, 6);

    // Subtle fabric fold shading
    for (let i = 0; i < 18; i++) {
      const fx = r() * W;
      const fw = 12 + r() * 24;
      const fg = g.createLinearGradient(fx, 0, fx + fw, 0);
      fg.addColorStop(0, "rgba(0,0,0,0)");
      fg.addColorStop(0.5, "rgba(0,0,0,0.22)");
      fg.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = fg;
      g.fillRect(fx, 0, fw, H);
    }

    // Bold WarGames center emblem
    g.save();
    g.fillStyle = "#c82333";
    g.fillRect(W * 0.22, 46, W * 0.56, H - 92);
    g.strokeStyle = "#e0b85c";
    g.lineWidth = 4;
    g.strokeRect(W * 0.22, 46, W * 0.56, H - 92);

    g.fillStyle = "#f4f1ea";
    g.font = "900 76px Impact, 'Arial Black', sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("WARGAMES", W / 2, H / 2 + 4);
    g.restore();
  });


/** Dark charcoal/slate arena floor with subtle tile grid and rubberized scuffing. */
export const arenaFloorTex = () =>
  ctex("wargames_arena_floor", 1024, 1024, (g, r) => {
    const S = 1024;
    g.fillStyle = "#1d212b";
    g.fillRect(0, 0, S, S);

    // Subtle concrete/rubber tiles
    const N = 8;
    const step = S / N;
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        const shade = (r() - 0.5) * 10;
        g.fillStyle = `rgb(${29 + shade},${33 + shade},${43 + shade})`;
        g.fillRect(x * step + 2, y * step + 2, step - 4, step - 4);
      }
    }

    // Grid seams
    g.strokeStyle = "rgba(10,12,18,0.55)";
    g.lineWidth = 3;
    for (let i = 0; i <= N; i++) {
      g.beginPath();
      g.moveTo(i * step, 0);
      g.lineTo(i * step, S);
      g.stroke();
      g.beginPath();
      g.moveTo(0, i * step);
      g.lineTo(S, i * step);
      g.stroke();
    }

    // Subtle specular/wear patches
    for (let i = 0; i < 30; i++) {
      const x = r() * S;
      const y = r() * S;
      const rad = 30 + r() * 90;
      const gr = g.createRadialGradient(x, y, 0, x, y, rad);
      gr.addColorStop(0, "rgba(255,255,255,0.035)");
      gr.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = gr;
      g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
  });


/** Warm painted wood grain for tables, 1987 retro room floor, and Mason jar table. */
export const woodTableTex = () =>
  ctex("wargames_wood_table", 512, 512, (g, r) => {
    const S = 512;
    const planks = 6;
    const ph = S / planks;
    const cols = ["#9c683c", "#8f5d34", "#a87245", "#86552f"];

    for (let i = 0; i < planks; i++) {
      const y = i * ph;
      g.fillStyle = pick(r, cols);
      g.fillRect(0, y, S, ph);

      // Wood grain lines
      for (let k = 0; k < 10; k++) {
        const gy = y + 6 + r() * (ph - 12);
        g.strokeStyle = r() > 0.3 ? "rgba(55,28,12,0.22)" : "rgba(235,195,145,0.14)";
        g.lineWidth = 1.2 + r() * 1.8;
        g.beginPath();
        g.moveTo(0, gy);
        g.bezierCurveTo(160, gy + (r() - 0.5) * 8, 340, gy + (r() - 0.5) * 8, S, gy);
        g.stroke();
      }

      // Plank seam + top highlight
      g.fillStyle = "rgba(40,20,8,0.55)";
      g.fillRect(0, y, S, 3);
      g.fillStyle = "rgba(255,225,180,0.16)";
      g.fillRect(0, y + 3, S, 2);
    }
  });


/** Unlit retro CRT screen showing a desert steel dome + "THUNDERDOME 1985". */
export const thunderdomeTex = () =>
  ctex("wargames_thunderdome_crt", 512, 384, (g) => {
    const W = 512;
    const H = 384;

    // Desert sunset gradient
    const sky = g.createLinearGradient(0, 0, 0, H * 0.72);
    sky.addColorStop(0, "#4a1b2d");
    sky.addColorStop(0.45, "#c9532b");
    sky.addColorStop(0.85, "#f0a943");
    sky.addColorStop(1, "#fbd872");
    g.fillStyle = sky;
    g.fillRect(0, 0, W, H);

    // Desert sun disc
    g.fillStyle = "rgba(255,240,180,0.85)";
    g.beginPath();
    g.arc(W * 0.5, H * 0.44, 52, 0, Math.PI * 2);
    g.fill();

    // Desert floor
    const sand = g.createLinearGradient(0, H * 0.66, 0, H);
    sand.addColorStop(0, "#7c3c1d");
    sand.addColorStop(1, "#2d140c");
    g.fillStyle = sand;
    g.fillRect(0, H * 0.66, W, H * 0.34);

    // Steel geodesic Thunderdome silhouette
    const cx = W * 0.5;
    const baseY = H * 0.68;
    const R = 148;
    g.save();
    g.beginPath();
    g.arc(cx, baseY, R, Math.PI, 0);
    g.closePath();
    g.fillStyle = "rgba(26,18,22,0.55)";
    g.fill();
    g.strokeStyle = "#1a1418";
    g.lineWidth = 5;
    g.stroke();

    // Geodesic lattice ribs
    g.strokeStyle = "rgba(32,24,28,0.85)";
    g.lineWidth = 3;
    for (let i = 1; i <= 5; i++) {
      const rx = R * (i / 6);
      g.beginPath();
      g.ellipse(cx, baseY, rx, R, 0, Math.PI, 0);
      g.stroke();
    }
    for (let i = 1; i <= 3; i++) {
      const y = baseY - (R * i) / 4;
      const hw = Math.sqrt(Math.max(0, R * R - (baseY - y) * (baseY - y)));
      g.beginPath();
      g.moveTo(cx - hw, y);
      g.lineTo(cx + hw, y);
      g.stroke();
    }
    g.restore();

    // Retro title typography
    g.fillStyle = "#180d0a";
    g.fillRect(0, H - 86, W, 86);
    g.fillStyle = "#ffae34";
    g.font = "900 40px Impact, 'Arial Black', sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("THUNDERDOME", W / 2, H - 54);
    g.fillStyle = "#f4e6c8";
    g.font = "bold 22px 'Courier New', monospace";
    g.fillText("1985", W / 2, H - 22);

    // CRT scanlines
    g.fillStyle = "rgba(0,0,0,0.22)";
    for (let y = 0; y < H; y += 4) {
      g.fillRect(0, y, W, 1.5);
    }

    // CRT vignette
    const vig = g.createRadialGradient(W / 2, H / 2, W * 0.25, W / 2, H / 2, W * 0.65);
    vig.addColorStop(0, "rgba(0,0,0,0)");
    vig.addColorStop(1, "rgba(0,0,0,0.55)");
    g.fillStyle = vig;
    g.fillRect(0, 0, W, H);
  });


/** Bold LED red/amber countdown digits (e.g. "00:03", "00:02", "00:01", "00:00") on black. */
export const countdownTex = (label: string) =>
  ctex("wargames_countdown_" + label, 512, 256, (g) => {
    const W = 512;
    const H = 256;
    g.fillStyle = "#08090c";
    g.fillRect(0, 0, W, H);

    // Outer LED bezel border
    g.strokeStyle = "#2b303c";
    g.lineWidth = 10;
    g.strokeRect(8, 8, W - 16, H - 16);

    // Subtle LED matrix grid
    g.fillStyle = "rgba(255,40,20,0.06)";
    for (let y = 20; y < H - 20; y += 10) {
      for (let x = 20; x < W - 20; x += 10) {
        g.fillRect(x, y, 4, 4);
      }
    }

    const isZero = label.trim() === "00:00";
    const mainCol = isZero ? "#ff2a1f" : "#ff6a1a";
    const glowCol = isZero ? "rgba(255,35,20,0.65)" : "rgba(255,110,20,0.55)";

    // Glowing LED text
    g.save();
    g.font = "900 132px 'Courier New', Impact, monospace";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.shadowColor = glowCol;
    g.shadowBlur = 24;
    g.fillStyle = mainCol;
    g.fillText(label, W / 2, H / 2 + 6);
    g.shadowBlur = 0;
    g.fillStyle = isZero ? "#ff9880" : "#ffd080";
    g.fillText(label, W / 2, H / 2 + 6);
    g.restore();
  });


/** Blueprint sheet texture for the Shot 2 drafting tabletop. */
export const blueprintTex = () =>
  ctex("wargames_blueprint", 512, 512, (g) => {
    const S = 512;
    g.fillStyle = "#123b6e";
    g.fillRect(0, 0, S, S);

    // Blueprint grid
    g.strokeStyle = "rgba(140,200,255,0.16)";
    g.lineWidth = 1;
    for (let i = 0; i <= S; i += 32) {
      g.beginPath();
      g.moveTo(i, 0);
      g.lineTo(i, S);
      g.stroke();
      g.beginPath();
      g.moveTo(0, i);
      g.lineTo(S, i);
      g.stroke();
    }

    // Technical border & title block
    g.strokeStyle = "rgba(220,242,255,0.75)";
    g.lineWidth = 4;
    g.strokeRect(18, 18, S - 36, S - 36);
    g.strokeRect(S - 190, S - 64, 172, 46);

    g.fillStyle = "rgba(220,242,255,0.85)";
    g.font = "bold 16px 'Courier New', monospace";
    g.fillText("2-RING CAGE", S - 178, S - 42);
    g.font = "12px 'Courier New', monospace";
    g.fillText("NWA / 1987", S - 178, S - 25);
  });


export const crowdStandTex = (rows = 8, repeatX = 6) =>
  ctex(`crowdStand_${rows}_${repeatX}`, 512, 256, (g, r) => {
    g.fillStyle = "#0b1018";
    g.fillRect(0, 0, 512, 256);
    const rowH = 256 / rows;
    for (let row = 0; row < rows; row++) {
      const y = row * rowH;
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
        g.arc(x, yy, 1.8 + r() * 1.6, 0, Math.PI * 2);
        g.fill();
      }
    }
    for (let i = 0; i < 14; i++) {
      g.fillStyle = "rgba(255,248,225,0.88)";
      g.beginPath();
      g.arc(r() * 512, r() * 256, 1.6 + r() * 2.4, 0, Math.PI * 2);
      g.fill();
    }
  });

export const crtStaticTex = (seed: number) =>
  ctex(`crtStatic_${seed % 4}`, 256, 192, (g, r) => {
    g.fillStyle = "#0e1218";
    g.fillRect(0, 0, 256, 192);
    for (let y = 0; y < 192; y += 4) {
      const band = r() > 0.72;
      for (let x = 0; x < 256; x += 6) {
        const v = band ? Math.floor(170 + r() * 85) : Math.floor(25 + r() * 140);
        g.fillStyle = `rgb(${v},${v},${Math.min(255, v + 18)})`;
        g.fillRect(x, y, 6, 3);
      }
    }
    // Bright horizontal CRT sync flash bar
    const barY = Math.floor(r() * 160);
    g.fillStyle = "rgba(230,248,255,0.85)";
    g.fillRect(0, barY, 256, 10);
  });
