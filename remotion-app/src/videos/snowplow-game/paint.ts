// Procedural Canvas2D painted textures for "The Snowplow Game" (1982 Schaefer Stadium, Foxborough).
import * as THREE from "three";

const cache = new Map<string, THREE.CanvasTexture>();
export const ctex = (
  key: string,
  w: number,
  h: number,
  draw: (g: CanvasRenderingContext2D, w: number, h: number) => void
) => {
  let t = cache.get(key);
  if (!t) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    draw(c.getContext("2d")!, w, h);
    t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    cache.set(key, t);
  }
  return t;
};

export const rep = (t: THREE.CanvasTexture, x: number, y: number) => {
  const c = t.clone();
  c.wrapS = c.wrapT = THREE.RepeatWrapping;
  c.repeat.set(x, y);
  c.needsUpdate = true;
  return c;
};

const rng = (seed: number) => {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
};

// ---------------- Winter Blizzard Clouds ----------------
export const cloudHD = (
  k: number,
  col: string | { lit: string; mid: string; shade: string }
) => {
  const cLit = typeof col === "string" ? col : col.lit;
  const cMid = typeof col === "string" ? col : col.mid;
  return ctex(`sp_cloud_${k}_${cLit}`, 512, 256, (g, w, h) => {
    const r = rng(401 + k * 79);
    g.clearRect(0, 0, w, h);
    for (let i = 0; i < 16; i++) {
      g.fillStyle = i % 3 === 0 ? cMid : cLit;
      const cx = w * (0.2 + 0.6 * r());
      const cy = h * (0.38 + 0.28 * r());
      const rx = 46 + 44 * r();
      const ry = 28 + 26 * r();
      g.beginPath();
      g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      g.fill();
    }
  });
};

// ---------------- Snow-Covered AstroTurf (with faint buried yard lines & drifts) ----------------
export const snowTurfTex = () =>
  ctex("schaefer_snow_turf_v1", 1024, 1024, (g, w, h) => {
    const grad = g.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, "#eef3fa");
    grad.addColorStop(0.5, "#f5f8fd");
    grad.addColorStop(1, "#e5edf8");
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);

    // Subtle wind-blown snow drifts & cool-lavender shadow ripples
    const r = rng(1982);
    for (let i = 0; i < 240; i++) {
      const x = r() * w;
      const y = r() * h;
      const rx = 32 + r() * 90;
      const ry = 10 + r() * 24;
      g.fillStyle = r() > 0.45 ? "rgba(210, 224, 245, 0.36)" : "rgba(255, 255, 255, 0.55)";
      g.beginPath();
      g.ellipse(x, y, rx, ry, (r() - 0.5) * 0.25, 0, Math.PI * 2);
      g.fill();
    }

    // Faint snow-buried white yard lines & numbers peeking through
    g.strokeStyle = "rgba(228, 236, 246, 0.65)";
    g.lineWidth = 6;
    for (let i = 1; i <= 9; i++) {
      const y = (h * i) / 10;
      g.beginPath();
      g.moveTo(w * 0.08, y);
      g.lineTo(w * 0.92, y);
      g.stroke();
    }

    // Cleat scuffs & muddy churn around midfield & hash marks
    for (let i = 0; i < 520; i++) {
      const x = w * (0.24 + 0.52 * r());
      const y = h * (0.18 + 0.64 * r());
      g.fillStyle = r() > 0.35 ? "rgba(182, 196, 220, 0.35)" : "rgba(110, 128, 114, 0.16)";
      g.beginPath();
      g.ellipse(x, y, 4 + r() * 11, 2 + r() * 5, r() * Math.PI, 0, Math.PI * 2);
      g.fill();
    }
  });

// ---------------- Swept Clean Green AstroTurf Patch ----------------
export const clearedTurfTex = () =>
  ctex("schaefer_cleared_turf_v1", 512, 512, (g, w, h) => {
    const stripes = 8;
    const sw = w / stripes;
    for (let i = 0; i < stripes; i++) {
      g.fillStyle = i % 2 === 0 ? "#287c3e" : "#37964d";
      g.fillRect(sw * i, 0, sw + 1, h);
    }
    const r = rng(3312);
    for (let i = 0; i < 280; i++) {
      g.fillStyle = r() > 0.5 ? "rgba(30, 88, 44, 0.22)" : "rgba(110, 185, 115, 0.18)";
      g.fillRect(r() * w, r() * h, 3 + r() * 6, 2 + r() * 3);
    }
    // Crisp white hash marks across the cleared turf
    g.fillStyle = "rgba(255,255,255,0.88)";
    g.fillRect(0, h * 0.48, w, 10);
  });

// ---------------- Bundled-Up Winter Stadium Crowd ----------------
export const winterCrowdBowlTex = () =>
  ctex("schaefer_winter_crowd_v2", 1024, 512, (g, w, h) => {
    g.fillStyle = "#3c465a";
    g.fillRect(0, 0, w, h);
    const r = rng(8212);
    const coats = ["#8b2e34", "#244374", "#465a70", "#b48a42", "#5d6574", "#325648", "#8f98a8", "#6d2932"];
    const beanies = ["#c8383f", "#1d3868", "#e0ab38", "#e5eaf2", "#3a4354", "#d97706"];
    const rows = 10;
    const cols = 38;
    for (let row = 0; row < rows; row++) {
      const yBase = (row + 0.52) * (h / rows);
      // Bleacher riser shadow + snow-dusted step edge
      g.fillStyle = "rgba(18,22,32,0.42)";
      g.fillRect(0, yBase + 11, w, 5);
      g.fillStyle = "rgba(225,235,248,0.28)";
      g.fillRect(0, yBase + 9, w, 3);
      for (let col = 0; col < cols; col++) {
        if (col % 13 === 6) continue;
        const x = (col + 0.5 + (row % 2) * 0.35 + (r() - 0.5) * 0.25) * (w / cols);
        const y = yBase + (r() - 0.5) * 4;
        // Parka / winter coat
        g.fillStyle = coats[Math.floor(r() * coats.length)];
        g.beginPath();
        g.roundRect(x - 9, y - 4, 18, 18, 6);
        g.fill();
        // Snow dusting on shoulders
        g.fillStyle = "rgba(235,242,252,0.42)";
        g.fillRect(x - 7, y - 4, 14, 2.5);
        // Scarf
        g.fillStyle = beanies[Math.floor(r() * beanies.length)];
        g.fillRect(x - 5, y - 3, 10, 3);
        // Face
        g.fillStyle = "#e8e4ec";
        g.beginPath();
        g.arc(x, y - 8, 5.5, 0, Math.PI * 2);
        g.fill();
        // Knit winter beanie + pom
        const bCol = beanies[Math.floor(r() * beanies.length)];
        g.fillStyle = bCol;
        g.beginPath();
        g.arc(x, y - 10, 5.8, Math.PI, 0);
        g.fill();
        g.beginPath();
        g.arc(x, y - 16, 2.0, 0, Math.PI * 2);
        g.fill();
      }
    }
    // Atmospheric winter depth veil
    g.fillStyle = "rgba(208, 222, 240, 0.22)";
    g.fillRect(0, 0, w, h);
  });

// ---------------- 1982 Schaefer Stadium Scoreboard (0-0 or 3-0) ----------------
export const scoreboardTex = (patScore: 0 | 3) =>
  ctex(`schaefer_sb_${patScore}_v1`, 1024, 512, (g, w, h) => {
    g.fillStyle = "#101622";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "#f2c12e";
    g.lineWidth = 10;
    g.strokeRect(14, 14, w - 28, h - 28);

    // Header bar
    g.fillStyle = "#1b2844";
    g.fillRect(24, 24, w - 48, 76);
    g.fillStyle = "#f2c12e";
    g.font = "900 34px system-ui, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("SCHAEFER STADIUM · DEC 12, 1982", w / 2, 62);

    // Team boxes (clean, non-overlapping)
    const box = (x: number, team: string, score: string, col: string) => {
      g.fillStyle = "#161f32";
      g.strokeStyle = col;
      g.lineWidth = 6;
      g.beginPath();
      g.roundRect(x, 126, 360, 270, 18);
      g.fill();
      g.stroke();

      g.fillStyle = "#eef4ff";
      g.font = "900 44px system-ui, sans-serif";
      g.fillText(team, x + 180, 182);

      g.fillStyle = "#080c14";
      g.beginPath();
      g.roundRect(x + 90, 224, 180, 140, 14);
      g.fill();

      g.fillStyle = col;
      g.font = "900 112px system-ui, sans-serif";
      g.fillText(score, x + 180, 298);
    };

    box(64, "PATRIOTS", String(patScore), "#e63946");
    box(w - 64 - 360, "DOLPHINS", "0", "#2ec4b6");

    // Center QTR / Clock
    g.fillStyle = "#e6edf8";
    g.font = "900 32px system-ui, sans-serif";
    g.fillText("4TH QTR", w / 2, 232);
    g.fillStyle = "#ffd166";
    g.font = "900 54px system-ui, sans-serif";
    g.fillText(patScore === 0 ? "04:45" : "FINAL", w / 2, 296);

    g.fillStyle = "#9ab0d2";
    g.font = "800 26px system-ui, sans-serif";
    g.fillText("FOXBOROUGH BLIZZARD", w / 2, 444);
  });

// ---------------- Open NFL Rulebook Spread ----------------
export const rulebookTex = () =>
  ctex("nfl_rulebook_spread_v1", 768, 512, (g, w, h) => {
    g.fillStyle = "#f4efe4";
    g.fillRect(0, 0, w, h);
    // Center spine crease
    const spine = g.createLinearGradient(w / 2 - 28, 0, w / 2 + 28, 0);
    spine.addColorStop(0, "rgba(0,0,0,0)");
    spine.addColorStop(0.5, "rgba(40,32,20,0.38)");
    spine.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = spine;
    g.fillRect(w / 2 - 28, 0, 56, h);

    g.strokeStyle = "#222938";
    g.lineWidth = 8;
    g.strokeRect(10, 10, w - 20, h - 20);

    // Left page: NFL RULEBOOK header + ruled lines
    g.fillStyle = "#162447";
    g.font = "900 40px system-ui, sans-serif";
    g.textAlign = "center";
    g.fillText("NFL RULEBOOK", w * 0.25, 76);
    g.fillStyle = "#5c6578";
    g.font = "800 24px system-ui, sans-serif";
    g.fillText("1982 EDITION", w * 0.25, 118);

    g.fillStyle = "rgba(80, 90, 110, 0.35)";
    for (let i = 0; i < 9; i++) {
      g.fillRect(46, 162 + i * 32, w * 0.5 - 92, 8);
    }

    // Right page: Big bold punchline stamp
    g.fillStyle = "#162447";
    g.font = "900 32px system-ui, sans-serif";
    g.fillText("SNOWPLOWS?", w * 0.75, 84);

    g.save();
    g.translate(w * 0.75, 290);
    g.rotate(-0.08);
    g.fillStyle = "rgba(214, 40, 40, 0.14)";
    g.strokeStyle = "#c81d25";
    g.lineWidth = 10;
    g.beginPath();
    g.roundRect(-150, -90, 300, 180, 18);
    g.fill();
    g.stroke();
    g.fillStyle = "#c81d25";
    g.font = "900 54px system-ui, sans-serif";
    g.fillText("0 LINES", 0, -24);
    g.font = "900 34px system-ui, sans-serif";
    g.fillText("NO RULE!", 0, 36);
    g.restore();
  });

// ---------------- 1983 Snowplow Rule Brass Plaque (with hammered/weathered detail) ----------------
export const snowplowRulePlaqueTex = () =>
  ctex("snowplow_rule_plaque_v1", 768, 512, (g, w, h) => {
    const bg = g.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, "#d8a838");
    bg.addColorStop(0.5, "#f0c752");
    bg.addColorStop(1, "#b88924");
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);

    // Hammered metal mottling + rain grime streaks
    const r = rng(1983);
    for (let i = 0; i < 160; i++) {
      g.fillStyle = r() > 0.5 ? "rgba(255,245,200,0.14)" : "rgba(70,48,10,0.12)";
      g.beginPath();
      g.arc(r() * w, r() * h, 6 + r() * 18, 0, Math.PI * 2);
      g.fill();
    }
    for (let i = 0; i < 18; i++) {
      g.fillStyle = "rgba(40,30,15,0.12)";
      g.fillRect(r() * w, 0, 3 + r() * 4, 40 + r() * 120);
    }

    g.strokeStyle = "#3b2a10";
    g.lineWidth = 16;
    g.strokeRect(18, 18, w - 36, h - 36);

    g.fillStyle = "#1c150a";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = "900 44px system-ui, sans-serif";
    g.fillText("1983 NFL RULEBOOK", w / 2, 108);

    g.fillStyle = "#8a1c1c";
    g.font = "900 66px system-ui, sans-serif";
    g.fillText("SNOWPLOW RULE", w / 2, 214);

    g.fillStyle = "#1c150a";
    g.font = "900 40px system-ui, sans-serif";
    g.fillText("NO MACHINES ON FIELD", w / 2, 326);

    g.fillStyle = "#4d3818";
    g.font = "800 28px system-ui, sans-serif";
    g.fillText("EFFECTIVE IMMEDIATELY", w / 2, 410);
  });

// ---------------- NO TRACTORS Barricade Sign (with weathered streaks) ----------------
export const noTractorsSignTex = () =>
  ctex("no_tractors_sign_v1", 512, 384, (g, w, h) => {
    g.fillStyle = "#f4f6fa";
    g.fillRect(0, 0, w, h);
    const r = rng(774);
    for (let i = 0; i < 14; i++) {
      g.fillStyle = "rgba(40,30,15,0.10)";
      g.fillRect(r() * w, 0, 3 + r() * 4, 35 + r() * 90);
    }
    g.strokeStyle = "#d62828";
    g.lineWidth = 22;
    g.strokeRect(18, 18, w - 36, h - 36);

    g.fillStyle = "#d62828";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = "900 58px system-ui, sans-serif";
    g.fillText("NO PLOWS", w / 2, 130);
    g.fillStyle = "#161c28";
    g.font = "900 46px system-ui, sans-serif";
    g.fillText("NO TRACTORS", w / 2, 224);
    g.fillStyle = "#485264";
    g.font = "800 28px system-ui, sans-serif";
    g.fillText("OFFICIAL NFL BAN", w / 2, 304);
  });

// ---------------- Snowy Golf Fairway Texture ----------------
export const golfSnowTex = () =>
  ctex("golf_snow_fairway_v1", 512, 512, (g, w, h) => {
    g.fillStyle = "#eef4fc";
    g.fillRect(0, 0, w, h);
    const r = rng(904);
    for (let i = 0; i < 120; i++) {
      g.fillStyle = r() > 0.5 ? "rgba(205,220,242,0.42)" : "rgba(255,255,255,0.6)";
      g.beginPath();
      g.ellipse(r() * w, r() * h, 18 + r() * 50, 8 + r() * 18, 0, 0, Math.PI * 2);
      g.fill();
    }
  });

export const footballLeatherTex = () =>
  ctex("nfl_leather_football_v1", 1024, 512, (g, w, h) => {
    // Rich burnt-sienna cowhide base gradient
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, "#7c3b1c");
    gr.addColorStop(0.5, "#682e14");
    gr.addColorStop(1, "#4e210d");
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);

    // Deterministic pigskin pebble grain dots
    let seed = 198201;
    const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    for (let i = 0; i < 6500; i++) {
      const x = rand() * w, y = rand() * h;
      const r = 1.0 + rand() * 1.8;
      g.fillStyle = rand() > 0.5 ? "rgba(255,205,160,0.09)" : "rgba(24,8,2,0.16)";
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
    }

    // 4 longitudinal stitched panel seams
    g.strokeStyle = "rgba(32,12,4,0.65)";
    g.lineWidth = 4;
    for (let i = 0; i < 4; i++) {
      const sy = Math.round((i + 0.5) * (h / 4));
      g.beginPath(); g.moveTo(0, sy); g.lineTo(w, sy); g.stroke();
    }

    // Crisp white NFL tip stripes wrapping around both pointed ends (V near poles)
    g.fillStyle = "#f4f6fa";
    g.fillRect(0, Math.round(h * 0.21), w, Math.round(h * 0.055));
    g.fillRect(0, Math.round(h * 0.735), w, Math.round(h * 0.055));

    // Subtle vintage Wilson gold stamp on side panel
    g.fillStyle = "rgba(232,196,110,0.62)";
    g.font = "bold 28px Georgia, serif";
    g.textAlign = "center";
    g.fillText("NFL 1982", w * 0.5, h * 0.64);
  });
