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

export const octagonCanvasTex = () =>
  ctex("octagonCanvas", 1024, 1024, (g, w, h) => {
    const r = rng(23905);
    g.fillStyle = "#cfd5de";
    g.fillRect(0, 0, w, h);

    // Woven MMA vinyl grain + subtle panel seams
    for (let i = 0; i < 4000; i++) {
      g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.08)" : "rgba(40,48,66,0.05)";
      g.fillRect(r() * w, r() * h, 4 + r() * 14, 2 + r() * 4);
    }
    g.strokeStyle = "rgba(70,80,104,0.20)";
    g.lineWidth = 3;
    for (let x = 128; x < w; x += 128) {
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x, h);
      g.stroke();
    }

    // Center octagon graphic & fighter corner arcs
    g.strokeStyle = "#3a455d";
    g.lineWidth = 10;
    g.beginPath();
    g.arc(w / 2, h / 2, 165, 0, Math.PI * 2);
    g.stroke();

    g.strokeStyle = "#c93b3b";
    g.lineWidth = 14;
    g.beginPath();
    g.arc(w / 2, h / 2, 370, -0.55, 0.55);
    g.stroke();

    g.strokeStyle = "#2b63c9";
    g.lineWidth = 14;
    g.beginPath();
    g.arc(w / 2, h / 2, 370, Math.PI - 0.55, Math.PI + 0.55);
    g.stroke();

    // Subtle scuff marks near center
    for (let i = 0; i < 65; i++) {
      const a = r() * Math.PI * 2;
      const rad = 40 + r() * 260;
      g.strokeStyle = "rgba(35,40,56,0.12)";
      g.lineWidth = 2 + r() * 3;
      g.beginPath();
      g.moveTo(w / 2 + Math.cos(a) * rad, h / 2 + Math.sin(a) * rad);
      g.lineTo(w / 2 + Math.cos(a) * rad + (r() - 0.5) * 28, h / 2 + Math.sin(a) * rad + (r() - 0.5) * 18);
      g.stroke();
    }
  });

export const apronBannerTex = (label: string, accent = "#e11d48") =>
  ctex(`apron_${label}_${accent}`, 512, 128, (g, w, h) => {
    g.fillStyle = "#161b28";
    g.fillRect(0, 0, w, h);
    g.fillStyle = accent;
    g.fillRect(0, 0, w, 14);
    g.fillRect(0, h - 14, w, 14);
    g.fillStyle = "#f8fafc";
    g.font = "900 36px system-ui, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(label, w / 2, h / 2 + 2);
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
  ctex(`jumbo_${mode}`, 512, 256, (g, w, h) => {
    g.fillStyle = "#0e1526";
    g.fillRect(0, 0, w, h);

    // Subtle LED scanlines
    g.fillStyle = "rgba(255,255,255,0.04)";
    for (let y = 0; y < h; y += 8) g.fillRect(0, y, w, 2);

    g.textAlign = "center";
    g.textBaseline = "middle";
    if (mode === "hook") {
      g.fillStyle = "#ef4444";
      g.font = "900 34px system-ui, sans-serif";
      g.fillText("UFC · LAS VEGAS", w / 2, 54);
      g.fillStyle = "#f8fafc";
      g.font = "900 112px system-ui, sans-serif";
      g.fillText("00:05", w / 2, 152);
    } else if (mode === "vegas") {
      g.fillStyle = "#f59e0b";
      g.font = "900 34px system-ui, sans-serif";
      g.fillText("T-MOBILE ARENA", w / 2, 72);
      g.fillStyle = "#ffffff";
      g.font = "900 44px system-ui, sans-serif";
      g.fillText("JULY 6 · 2019", w / 2, 134);
      g.fillStyle = "#94a3b8";
      g.font = "800 28px system-ui, sans-serif";
      g.fillText("ASKREN (19-0) vs MASVIDAL", w / 2, 198);
    } else if (mode === "timer15") {
      g.fillStyle = "#38bdf8";
      g.font = "900 34px system-ui, sans-serif";
      g.fillText("SCHEDULED 3 ROUNDS", w / 2, 58);
      g.fillStyle = "#e2e8f0";
      g.font = "900 104px system-ui, sans-serif";
      g.fillText("15:00", w / 2, 154);
      // Red diagonal strike-through
      g.strokeStyle = "#ef4444";
      g.lineWidth = 14;
      g.beginPath();
      g.moveTo(96, 198);
      g.lineTo(416, 108);
      g.stroke();
    } else {
      g.fillStyle = "#facc15";
      g.font = "900 34px system-ui, sans-serif";
      g.fillText("FASTEST UFC KO RECORD", w / 2, 54);
      g.fillStyle = "#22c55e";
      g.font = "900 108px system-ui, sans-serif";
      g.fillText("00:05", w / 2, 154);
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
  ctex("crowdTier", 512, 256, (g, w, h) => {
    const r = rng(7741);
    g.fillStyle = "#2b3652";
    g.fillRect(0, 0, w, h);
    const cols = ["#5c6986", "#6d7b9b", "#4b5773", "#856774", "#637994"];
    for (let row = 0; row < 6; row++) {
      const y = 32 + row * 38;
      g.fillStyle = "rgba(18,24,42,0.50)";
      g.fillRect(0, y + 16, w, 12);
      for (let x = 14; x < w; x += 26) {
        const col = cols[Math.floor(r() * cols.length)];
        g.fillStyle = col;
        g.beginPath();
        g.arc(x + (r() - 0.5) * 6, y, 9, 0, Math.PI * 2);
        g.fill();
        g.fillRect(x - 9, y + 7, 18, 18);
      }
    }
    g.fillStyle = "rgba(212,220,235,0.16)";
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
