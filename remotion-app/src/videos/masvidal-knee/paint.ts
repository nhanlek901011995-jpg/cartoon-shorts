// Procedural Canvas2D textures for MasvidalKneeShort (Octagon canvas, Jumbotron, chain-link, signs, crowd).
import * as THREE from "three";

const cache = new Map<string, THREE.CanvasTexture>();
export const ctex = (
  key: string,
  w: number,
  h: number,
  draw: (g: CanvasRenderingContext2D, w: number, h: number) => void,
  srgb = true
) => {
  let t = cache.get(key);
  if (!t) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    draw(c.getContext("2d")!, w, h);
    t = new THREE.CanvasTexture(c);
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.anisotropy = 8;
    cache.set(key, t);
  }
  return t;
};

export const rep = (t: THREE.CanvasTexture, u: number, v: number) => {
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(u, v);
  return t;
};

const rng = (seed: number) => {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
};

const drawOctagon = (g: CanvasRenderingContext2D, cx: number, cy: number, r: number) => {
  g.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + Math.PI / 8;
    const x = cx + Math.sin(a) * r;
    const y = cy + Math.cos(a) * r;
    if (i === 0) g.moveTo(x, y);
    else g.lineTo(x, y);
  }
  g.closePath();
};

export const octagonCanvasTex = () =>
  ctex("octagonCanvas", 2048, 2048, (g, w, h) => {
    const r = rng(23905);
    const cx = w / 2, cy = h / 2;

    const bgGrad = g.createRadialGradient(cx, cy, 80, cx, cy, w * 0.52);
    bgGrad.addColorStop(0, "#e1e6ee");
    bgGrad.addColorStop(0.65, "#cfd6e0");
    bgGrad.addColorStop(1, "#b4becc");
    g.fillStyle = bgGrad;
    g.fillRect(0, 0, w, h);

    // Tight woven MMA vinyl crosshatch grain
    for (let i = 0; i < 9500; i++) {
      g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.09)" : "rgba(35,44,64,0.055)";
      if (i % 2 === 0) g.fillRect(r() * w, r() * h, 6 + r() * 18, 2 + r() * 3);
      else g.fillRect(r() * w, r() * h, 2 + r() * 3, 6 + r() * 18);
    }

    // Stitched vinyl panel seams + subtle grommet dots
    g.strokeStyle = "rgba(60,72,96,0.24)";
    g.lineWidth = 4;
    for (let x = 256; x < w; x += 256) {
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x, h);
      g.stroke();
      g.strokeStyle = "rgba(255,255,255,0.22)";
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(x + 3, 0);
      g.lineTo(x + 3, h);
      g.stroke();
      g.strokeStyle = "rgba(60,72,96,0.24)";
      g.lineWidth = 4;
    }

    // Outer octagonal warning track & perimeter border
    g.strokeStyle = "#263147";
    g.lineWidth = 18;
    drawOctagon(g, cx, cy, 835);
    g.stroke();

    g.strokeStyle = "rgba(185, 28, 28, 0.72)";
    g.lineWidth = 12;
    drawOctagon(g, cx, cy, 780);
    g.stroke();

    // Center championship ring + inner UFC-style crest
    g.strokeStyle = "#2b374f";
    g.lineWidth = 18;
    g.beginPath();
    g.arc(cx, cy, 330, 0, Math.PI * 2);
    g.stroke();

    g.strokeStyle = "rgba(56, 70, 98, 0.35)";
    g.lineWidth = 6;
    g.beginPath();
    g.arc(cx, cy, 290, 0, Math.PI * 2);
    g.stroke();

    // Subtle sponsor/arena floor watermark inside center ring
    g.save();
    g.fillStyle = "rgba(38, 49, 71, 0.20)";
    g.font = "900 84px system-ui, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("LAS VEGAS", cx, cy - 34);
    g.font = "800 44px system-ui, sans-serif";
    g.fillText("2019", cx, cy + 44);
    g.restore();

    // Red & Blue fighter starting corner arcs
    g.strokeStyle = "#c82333";
    g.lineWidth = 28;
    g.beginPath();
    g.arc(cx, cy, 675, -0.46, 0.46);
    g.stroke();

    g.strokeStyle = "#1d56b8";
    g.lineWidth = 28;
    g.beginPath();
    g.arc(cx, cy, 675, Math.PI - 0.46, Math.PI + 0.46);
    g.stroke();

    // Realistic fight-night scuff & skid marks near center
    for (let i = 0; i < 140; i++) {
      const a = r() * Math.PI * 2;
      const rad = 50 + r() * 520;
      g.strokeStyle = r() > 0.3 ? "rgba(30,36,52,0.13)" : "rgba(95,60,45,0.08)";
      g.lineWidth = 2 + r() * 5;
      g.beginPath();
      const x0 = cx + Math.cos(a) * rad;
      const y0 = cy + Math.sin(a) * rad;
      g.moveTo(x0, y0);
      g.lineTo(x0 + (r() - 0.5) * 48, y0 + (r() - 0.5) * 32);
      g.stroke();
    }
  });

export const octagonBumpTex = () =>
  ctex(
    "octagonBump",
    1024,
    1024,
    (g, w, h) => {
      const r = rng(23906);
      g.fillStyle = "#888888";
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 6500; i++) {
        g.fillStyle = r() > 0.5 ? "#9c9c9c" : "#747474";
        g.fillRect(r() * w, r() * h, 3 + r() * 6, 2);
      }
      g.fillStyle = "#3c3c3c";
      for (let x = 128; x < w; x += 128) g.fillRect(x - 1, 0, 3, h);
    },
    false
  );

export const octagonRoughTex = () =>
  ctex(
    "octagonRough",
    1024,
    1024,
    (g, w, h) => {
      const r = rng(23907);
      const gr = g.createRadialGradient(w / 2, h / 2, 40, w / 2, h / 2, w * 0.5);
      gr.addColorStop(0, "#9e9e9e"); // worn center slightly glossier under arena lights
      gr.addColorStop(0.65, "#c4c4c4");
      gr.addColorStop(1, "#d8d8d8");
      g.fillStyle = gr;
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 120; i++) {
        g.strokeStyle = r() > 0.5 ? "#888888" : "#dcdcdc";
        g.lineWidth = 2 + r() * 4;
        const x = w * 0.2 + r() * w * 0.6;
        const y = h * 0.2 + r() * h * 0.6;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + (r() - 0.5) * 32, y + (r() - 0.5) * 20);
        g.stroke();
      }
    },
    false
  );

export const apronBannerTex = (label: string, accent = "#e11d48") =>
  ctex(`apron_${label}_${accent}`, 1024, 256, (g, w, h) => {
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, "#0e1320");
    bg.addColorStop(0.5, "#192234");
    bg.addColorStop(1, "#0b0f1a");
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);

    // Subtle carbon diagonal weave
    g.strokeStyle = "rgba(255,255,255,0.04)";
    g.lineWidth = 3;
    for (let x = -h; x < w + h; x += 24) {
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x + h, h);
      g.stroke();
    }

    // Accent trim & silver metallic pinstripe
    g.fillStyle = accent;
    g.fillRect(0, 0, w, 24);
    g.fillRect(0, h - 24, w, 24);
    g.fillStyle = "#cbd5e1";
    g.fillRect(0, 26, w, 4);
    g.fillRect(0, h - 30, w, 4);

    g.fillStyle = "#f8fafc";
    g.font = "900 70px system-ui, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.shadowColor = "rgba(0,0,0,0.65)";
    g.shadowBlur = 10;
    g.fillText(label, w / 2, h / 2 + 4);
    g.shadowBlur = 0;
  });

export const chainlinkTex = () =>
  ctex("chainlink", 256, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.strokeStyle = "#2b3242";
    g.lineWidth = 5;
    const step = 32;
    for (let x = -h; x < w + h; x += step) {
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x + h, h);
      g.stroke();
      g.beginPath();
      g.moveTo(x, h);
      g.lineTo(x + h, 0);
      g.stroke();
    }
  });

export type JumbotronMode = "hook" | "vegas" | "timer15" | "record";

export const jumbotronTex = (mode: JumbotronMode) =>
  ctex(`jumbo_${mode}`, 1024, 512, (g, w, h) => {
    const bg = g.createRadialGradient(w / 2, h / 2, 40, w / 2, h / 2, w * 0.6);
    bg.addColorStop(0, "#152340");
    bg.addColorStop(1, "#070c18");
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);

    // Subtle LED pixel matrix scanlines + vertical subpixel bars
    g.fillStyle = "rgba(255,255,255,0.035)";
    for (let y = 0; y < h; y += 8) g.fillRect(0, y, w, 2);
    g.fillStyle = "rgba(0,0,0,0.20)";
    for (let x = 0; x < w; x += 8) g.fillRect(x, 0, 2, h);

    // Top live broadcast header bar
    g.fillStyle = "rgba(15,23,42,0.88)";
    g.fillRect(0, 0, w, 58);
    g.fillStyle = "#ef4444";
    g.fillRect(0, 56, w, 4);
    g.beginPath();
    g.arc(46, 29, 10, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#f8fafc";
    g.font = "800 26px system-ui, sans-serif";
    g.textAlign = "left";
    g.textBaseline = "middle";
    g.fillText("LIVE · UFC 239", 70, 30);
    g.textAlign = "right";
    g.fillStyle = "#facc15";
    g.fillText("LAS VEGAS", w - 34, 30);

    // Bottom ticker strip
    g.fillStyle = "rgba(15,23,42,0.88)";
    g.fillRect(0, h - 50, w, 50);
    g.fillStyle = "#334155";
    g.fillRect(0, h - 52, w, 3);
    g.textAlign = "center";
    g.fillStyle = "#94a3b8";
    g.font = "700 22px system-ui, sans-serif";
    g.fillText("T-MOBILE ARENA   •   WELTERWEIGHT BOUT   •   PAY-PER-VIEW", w / 2, h - 24);

    // Main centerpiece readout with LED glow
    g.textAlign = "center";
    g.textBaseline = "middle";
    if (mode === "hook") {
      g.fillStyle = "#ef4444";
      g.font = "900 56px system-ui, sans-serif";
      g.fillText("UFC · LAS VEGAS", w / 2, 134);
      g.shadowColor = "rgba(255, 255, 255, 0.38)";
      g.shadowBlur = 18;
      g.fillStyle = "#f8fafc";
      g.font = "900 208px system-ui, sans-serif";
      g.fillText("00:05", w / 2, 306);
      g.shadowBlur = 0;
    } else if (mode === "vegas") {
      g.fillStyle = "#f59e0b";
      g.font = "900 58px system-ui, sans-serif";
      g.fillText("T-MOBILE ARENA", w / 2, 146);
      g.shadowColor = "rgba(255,255,255,0.25)";
      g.shadowBlur = 12;
      g.fillStyle = "#ffffff";
      g.font = "900 80px system-ui, sans-serif";
      g.fillText("JULY 6 · 2019", w / 2, 254);
      g.shadowBlur = 0;
      g.fillStyle = "#cbd5e1";
      g.font = "800 46px system-ui, sans-serif";
      g.fillText("ASKREN (19-0) vs MASVIDAL", w / 2, 362);
    } else if (mode === "timer15") {
      g.fillStyle = "#38bdf8";
      g.font = "900 54px system-ui, sans-serif";
      g.fillText("SCHEDULED 3 ROUNDS", w / 2, 136);
      g.shadowColor = "rgba(56, 189, 248, 0.30)";
      g.shadowBlur = 16;
      g.fillStyle = "#e2e8f0";
      g.font = "900 194px system-ui, sans-serif";
      g.fillText("15:00", w / 2, 304);
      g.shadowBlur = 0;
      g.strokeStyle = "#ef4444";
      g.lineWidth = 22;
      g.beginPath();
      g.moveTo(190, 392);
      g.lineTo(834, 210);
      g.stroke();
    } else {
      g.fillStyle = "#facc15";
      g.font = "900 54px system-ui, sans-serif";
      g.fillText("FASTEST UFC KO RECORD", w / 2, 134);
      g.shadowColor = "rgba(34, 197, 94, 0.45)";
      g.shadowBlur = 18;
      g.fillStyle = "#22c55e";
      g.font = "900 202px system-ui, sans-serif";
      g.fillText("00:05", w / 2, 306);
      g.shadowBlur = 0;
    }
  });

export const gymSignTex = () =>
  ctex("gymSign", 512, 192, (g, w, h) => {
    const r = rng(9911);
    g.fillStyle = "#1b202e";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "#dc2626";
    g.lineWidth = 10;
    g.strokeRect(10, 10, w - 20, h - 20);
    // Rain/sweat grime streaks + dust speckles
    for (let i = 0; i < 24; i++) {
      g.fillStyle = "rgba(10,12,20,0.22)";
      g.fillRect(20 + r() * (w - 40), 14, 3 + r() * 5, 22 + r() * 75);
    }
    g.fillStyle = "#f8fafc";
    g.font = "900 54px system-ui, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("ATT GYM · MIAMI", w / 2, 74);
    g.fillStyle = "#facc15";
    g.font = "800 28px system-ui, sans-serif";
    g.fillText("SECRET COUNTER DRILL", w / 2, 134);
  });

export const doorHazardTex = () =>
  ctex("doorHazard", 512, 512, (g, w, h) => {
    g.fillStyle = "#33394a";
    g.fillRect(0, 0, w, h);
    // Caution border stripes
    g.fillStyle = "#eab308";
    for (let x = -h; x < w + h; x += 48) {
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x + 24, 0);
      g.lineTo(x - 16, 40);
      g.lineTo(x - 40, 40);
      g.closePath();
      g.fill();
      g.beginPath();
      g.moveTo(x, h - 40);
      g.lineTo(x + 24, h - 40);
      g.lineTo(x - 16, h);
      g.lineTo(x - 40, h);
      g.closePath();
      g.fill();
    }
    g.fillStyle = "#38bdf8";
    g.font = "900 42px system-ui, sans-serif";
    g.textAlign = "center";
    g.fillText("RUN  >>>", 150, 180);
    g.fillStyle = "#ef4444";
    g.fillText("<<<  DOOR", 365, 180);
    g.fillStyle = "#facc15";
    g.font = "900 48px system-ui, sans-serif";
    g.fillText("2x IMPACT ZONE", w / 2, 340);
  });

export const crowdTierTex = () =>
  ctex("crowdTier", 1024, 512, (g, w, h) => {
    const r = rng(7741);
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, "#1c243a");
    bg.addColorStop(1, "#2a3552");
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);

    const shirts = [
      "#4e6288", "#8f3d4c", "#3e708e", "#a36a3c", "#64588a",
      "#3d7a64", "#c2414b", "#3b82b6", "#b88a3e", "#5b6478",
    ];
    const skins = ["#e8ccb4", "#d6ae8e", "#f1dcc8", "#a87958"];

    const rows = 10;
    const rowH = h / rows;
    for (let row = 0; row < rows; row++) {
      const y = 26 + row * rowH;
      // Stepped concrete riser + seat backs
      g.fillStyle = "rgba(12,16,28,0.62)";
      g.fillRect(0, y + 14, w, 16);
      g.fillStyle = "rgba(65,78,108,0.28)";
      g.fillRect(0, y + 12, w, 3);

      for (let x = 14; x < w; x += 24) {
        // Leave vertical stadium aisle stairways every 256px
        if (x % 256 < 28) continue;
        const jx = x + (r() - 0.5) * 6;
        const jy = y + (r() - 0.5) * 4;
        const shirt = shirts[Math.floor(r() * shirts.length)];
        const skin = skins[Math.floor(r() * skins.length)];

        // Torso / hoodie
        g.fillStyle = shirt;
        g.beginPath();
        g.roundRect(jx - 9, jy + 5, 18, 22, 6);
        g.fill();

        // Occasional raised cheering arms
        if (r() > 0.62) {
          g.strokeStyle = shirt;
          g.lineWidth = 4;
          g.beginPath();
          g.moveTo(jx - 7, jy + 8);
          g.lineTo(jx - 13, jy - 6);
          if (r() > 0.45) {
            g.moveTo(jx + 7, jy + 8);
            g.lineTo(jx + 13, jy - 7);
          }
          g.stroke();
        }

        // Head
        g.fillStyle = skin;
        g.beginPath();
        g.arc(jx, jy - 2, 7.5, 0, Math.PI * 2);
        g.fill();

        // Dark hair cap
        g.fillStyle = r() > 0.3 ? "#1e2230" : "#5b4132";
        g.beginPath();
        g.arc(jx, jy - 4, 7.5, Math.PI, Math.PI * 2);
        g.fill();

        // Tiny glowing phone screen held up by some spectators
        if (r() > 0.90) {
          g.fillStyle = "#bae6fd";
          g.fillRect(jx + 8, jy - 10, 4, 6);
        }
      }
    }

    // Lit aisle stair steps every 256px
    for (let ax = 0; ax < w; ax += 256) {
      g.fillStyle = "rgba(18,22,36,0.75)";
      g.fillRect(ax, 0, 26, h);
      g.fillStyle = "rgba(250,204,21,0.55)";
      for (let sy = 14; sy < h; sy += rowH * 0.5) {
        g.fillRect(ax + 2, sy, 22, 2);
      }
    }

    // Soft atmospheric arena haze so backdrop stays behind foreground action
    g.fillStyle = "rgba(195,210,235,0.12)";
    g.fillRect(0, 0, w, h);
  });

export const cloudHD = (key: string, c: { lit: string; mid: string; shade: string }) =>
  ctex(`cloud_${key}`, 256, 128, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.fillStyle = c.shade;
    g.beginPath();
    g.ellipse(128, 74, 86, 26, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = c.mid;
    g.beginPath();
    g.arc(88, 62, 30, 0, Math.PI * 2);
    g.arc(134, 52, 38, 0, Math.PI * 2);
    g.arc(174, 66, 24, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = c.lit;
    g.beginPath();
    g.arc(130, 48, 28, 0, Math.PI * 2);
    g.fill();
  });
