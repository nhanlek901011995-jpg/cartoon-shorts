// Procedural Canvas2D textures for "NbaCupShort" (reactive hardwood/neon-red/toned courts, crowd bowl, 3D bezel scoreboards, ice-rink Monopoly board, Vegas $500K check).
import * as THREE from "three";

const cache = new Map<string, THREE.CanvasTexture>();
export const ctex = (
  key: string,
  w: number,
  h: number,
  draw: (g: CanvasRenderingContext2D, w: number, h: number) => void
) => {
  let t = cache.get(key);
  if (t) return t;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;
  draw(g, w, h);
  t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  cache.set(key, t);
  return t;
};

export const rep = (t: THREE.CanvasTexture, x: number, y: number) => {
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(x, y);
  return t;
};

const h2 = (x: number, y: number, s = 0) => {
  const n = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453;
  return n - Math.floor(n);
};

export const cloudHD = (k: number, p: { lit: string; mid: string; shade: string }) =>
  ctex(`nc_cloud_${k}_${p.lit}_${p.mid}_${p.shade}`, 512, 256, (g, w, h) => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const x = c.getContext("2d")!;
    const blobs: [number, number, number, number][] = [
      [0.34, 0.62, 0.24, 0.22],
      [0.5, 0.44, 0.28, 0.28],
      [0.68, 0.6, 0.22, 0.22],
      [0.2, 0.72, 0.16, 0.14],
      [0.82, 0.7, 0.15, 0.14],
    ];
    for (let i = 0; i < blobs.length; i++) {
      const [cx, cy, rx, ry] = blobs[i];
      const ox = (h2(i, k, 1) - 0.5) * 0.08;
      const oy = (h2(i, k, 2) - 0.5) * 0.06;
      const gr = x.createRadialGradient((cx + ox) * w, (cy + oy) * h, 0, (cx + ox) * w, (cy + oy) * h, Math.max(rx * w, ry * h));
      gr.addColorStop(0, "rgba(255,255,255,1)");
      gr.addColorStop(0.65, "rgba(255,255,255,0.85)");
      gr.addColorStop(1, "rgba(255,255,255,0)");
      x.fillStyle = gr;
      x.beginPath();
      x.ellipse((cx + ox) * w, (cy + oy) * h, rx * w, ry * h, 0, 0, Math.PI * 2);
      x.fill();
    }
    const gr2 = g.createLinearGradient(0, 0, 0, h);
    gr2.addColorStop(0, p.lit);
    gr2.addColorStop(0.55, p.mid);
    gr2.addColorStop(1, p.shade);
    g.fillStyle = gr2;
    g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = "destination-in";
    g.drawImage(c, 0, 0);
  });

/** Basketball court texture in 3 modes: 0=oak hardwood, 1=blinding neon red+cyan, 2=toned-down oak */
export const courtTex = (mode: 0 | 1 | 2) =>
  ctex(`nc_court_v2_${mode}`, 1024, 1024, (g, w, h) => {
    if (mode === 1) {
      // Blinding radioactive neon red with glossy specular streaks & cyan Cup runway
      const bg = g.createLinearGradient(0, 0, w, h);
      bg.addColorStop(0, "#ff1535");
      bg.addColorStop(0.5, "#ff264a");
      bg.addColorStop(1, "#e60c2d");
      g.fillStyle = bg;
      g.fillRect(0, 0, w, h);
      // Glossy slippery sheen streaks
      for (let i = 0; i < 42; i++) {
        g.fillStyle = i % 2 === 0 ? "rgba(255,170,190,0.10)" : "rgba(180,0,28,0.12)";
        g.fillRect((i / 42) * w, 0, w / 42 - 1, h);
      }
      // Diagonal glare reflections
      g.fillStyle = "rgba(255,235,240,0.16)";
      g.beginPath();
      g.moveTo(120, 0);
      g.lineTo(310, 0);
      g.lineTo(680, h);
      g.lineTo(490, h);
      g.closePath();
      g.fill();
      // Electric cyan NBA Cup center runway
      g.fillStyle = "#18d4ff";
      g.fillRect(w * 0.36, 0, w * 0.28, h);
      g.fillStyle = "rgba(255,255,255,0.18)";
      g.fillRect(w * 0.38, 0, w * 0.04, h);
    } else {
      // Classic oak parquet hardwood (mode 0) or toned-down Cup hardwood (mode 2)
      g.fillStyle = mode === 2 ? "#c48a4e" : "#cf9458";
      g.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 16) {
        for (let x = 0; x < w; x += 64) {
          const jitter = (h2(x, y, 5) - 0.5) * 18;
          g.fillStyle = `rgb(${Math.round(205 + jitter)},${Math.round(145 + jitter * 0.7)},${Math.round(86 + jitter * 0.5)})`;
          g.fillRect(x + ((y / 16) % 2) * 32, y, 63, 15);
          g.fillStyle = "rgba(75,45,18,0.22)";
          g.fillRect(x + ((y / 16) % 2) * 32, y + 15, 64, 1);
        }
      }
      if (mode === 2) {
        // Subtle toned-down blue/navy Cup key & center circle
        g.fillStyle = "rgba(28,68,128,0.28)";
        g.fillRect(w * 0.37, 0, w * 0.26, h * 0.22);
        g.fillRect(w * 0.37, h * 0.78, w * 0.26, h * 0.22);
      }
    }

    // Court lines (crisp white, dark border on neon)
    g.strokeStyle = mode === 1 ? "#ffffff" : "#f6f8fc";
    g.lineWidth = mode === 1 ? 10 : 8;
    g.strokeRect(24, 24, w - 48, h - 48);
    // Half-court line
    g.beginPath();
    g.moveTo(24, h / 2);
    g.lineTo(w - 24, h / 2);
    g.stroke();

    // Key paint boxes (north & south)
    g.fillStyle = mode === 1 ? "#111b36" : mode === 2 ? "#1e3a6e" : "#1f355e";
    g.fillRect(w * 0.38, 24, w * 0.24, h * 0.21);
    g.fillRect(w * 0.38, h - 24 - h * 0.21, w * 0.24, h * 0.21);
    g.strokeRect(w * 0.38, 24, w * 0.24, h * 0.21);
    g.strokeRect(w * 0.38, h - 24 - h * 0.21, w * 0.24, h * 0.21);

    // Three-point arcs
    g.beginPath();
    g.arc(w / 2, 72, w * 0.34, 0.14 * Math.PI, 0.86 * Math.PI);
    g.stroke();
    g.beginPath();
    g.arc(w / 2, h - 72, w * 0.34, 1.14 * Math.PI, 1.86 * Math.PI);
    g.stroke();

    // Center NBA Cup trophy emblem
    g.save();
    g.translate(w / 2, h / 2);
    g.fillStyle = mode === 1 ? "#0c1328" : "#182442";
    g.beginPath();
    g.arc(0, 0, 108, 0, Math.PI * 2);
    g.fill();
    g.lineWidth = 10;
    g.strokeStyle = mode === 1 ? "#ffe042" : "#f2c12e";
    g.stroke();
    g.fillStyle = "#f2c12e";
    g.font = "900 42px system-ui, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("NBA CUP", 0, -14);
    g.fillStyle = mode === 1 ? "#18d4ff" : "#ffffff";
    g.font = "800 22px system-ui, sans-serif";
    g.fillText(mode === 1 ? "NEON EDITION" : mode === 2 ? "TONED DOWN" : "NOV · REGULAR", 0, 26);
    g.restore();
  });

/** Desaturated arena crowd backdrop so bright hero bean-head actors pop cleanly */
export const crowdBowlTex = () =>
  ctex("nc_crowd_bowl_v1", 1024, 512, (g, w, h) => {
    g.fillStyle = "#20283d";
    g.fillRect(0, 0, w, h);
    const cols = ["#8e3846", "#3d5584", "#9e8546", "#4f627e", "#7c6c84", "#444e68"];
    for (let row = 0; row < 14; row++) {
      const y = row * (h / 14) + 12;
      g.fillStyle = row % 2 === 0 ? "#28324a" : "#222b40";
      g.fillRect(0, y + 10, w, h / 14 - 10);
      for (let x = 14; x < w; x += 26) {
        const jx = (h2(x, row, 3) - 0.5) * 6;
        const jy = (h2(x, row, 7) - 0.5) * 4;
        g.fillStyle = cols[(Math.floor(h2(x, row, 11) * 100)) % cols.length];
        g.beginPath();
        g.roundRect(x + jx - 7, y + jy + 4, 14, 14, 5);
        g.fill();
        g.fillStyle = "#d4d8e4";
        g.beginPath();
        g.arc(x + jx, y + jy - 2, 5.2, 0, Math.PI * 2);
        g.fill();
      }
    }
    // Atmospheric navy veil
    g.fillStyle = "rgba(36, 46, 74, 0.24)";
    g.fillRect(0, 0, w, h);
  });

/** Overhead Jumbotron scoreboard (unlit sharp text, clean separated number boxes) */
export const scoreboardTex = (mode: "nov" | "cup" | "up30" | "vegas") =>
  ctex(`nc_board_${mode}`, 768, 384, (g, w, h) => {
    g.fillStyle = "#0b1020";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = mode === "up30" ? "#ff2c4c" : mode === "vegas" ? "#f2c12e" : "#18d4ff";
    g.lineWidth = 14;
    g.strokeRect(10, 10, w - 20, h - 20);

    g.textAlign = "center";
    g.textBaseline = "middle";
    if (mode === "nov") {
      g.fillStyle = "#9fb2d8";
      g.font = "800 34px system-ui, sans-serif";
      g.fillText("NOVEMBER · TUESDAY NIGHT", w / 2, 74);
      g.fillStyle = "#f2c12e";
      g.font = "900 74px system-ui, sans-serif";
      g.fillText("WAITING FOR APRIL", w / 2, 198);
      g.fillStyle = "#69799c";
      g.font = "700 28px system-ui, sans-serif";
      g.fillText("STAR REST MODE: ON", w / 2, 304);
    } else if (mode === "cup") {
      g.fillStyle = "#18d4ff";
      g.font = "900 36px system-ui, sans-serif";
      g.fillText("2023 · 30 ARENAS", w / 2, 74);
      g.fillStyle = "#ffffff";
      g.font = "900 84px system-ui, sans-serif";
      g.fillText("NBA CUP", w / 2, 186);
      g.fillStyle = "#f2c12e";
      g.font = "900 44px system-ui, sans-serif";
      g.fillText("$500,000 PER WINNER", w / 2, 298);
    } else if (mode === "up30") {
      g.fillStyle = "#ff4564";
      g.font = "900 34px system-ui, sans-serif";
      g.fillText("POINT DIFFERENTIAL TIEBREAKER", w / 2, 62);
      // Separated score boxes
      g.fillStyle = "#162242";
      g.fillRect(62, 108, 250, 146);
      g.fillRect(456, 108, 250, 146);
      g.strokeStyle = "#3a4f86";
      g.lineWidth = 4;
      g.strokeRect(62, 108, 250, 146);
      g.strokeRect(456, 108, 250, 146);
      g.fillStyle = "#a5b8e2";
      g.font = "800 24px system-ui, sans-serif";
      g.fillText("HOME", 187, 134);
      g.fillText("AWAY", 581, 134);
      g.fillStyle = "#ffffff";
      g.font = "900 76px system-ui, sans-serif";
      g.fillText("128", 187, 202);
      g.fillText("98", 581, 202);
      g.fillStyle = "#ffe042";
      g.font = "900 44px system-ui, sans-serif";
      g.fillText("00:10", w / 2, 182);
      g.fillStyle = "#18d4ff";
      g.font = "900 38px system-ui, sans-serif";
      g.fillText("UP +30 · KEEP DUNKING!", w / 2, 316);
    } else {
      g.fillStyle = "#f2c12e";
      g.font = "900 40px system-ui, sans-serif";
      g.fillText("DECEMBER · LAS VEGAS", w / 2, 80);
      g.fillStyle = "#ffffff";
      g.font = "900 80px system-ui, sans-serif";
      g.fillText("NBA CUP FINALS", w / 2, 192);
      g.fillStyle = "#2ee59d";
      g.font = "900 44px system-ui, sans-serif";
      g.fillText("$500,000 BONUS", w / 2, 300);
    }
  });

/** April Playoffs wall calendar beside the sleepy bench */
export const calendarTex = () =>
  ctex("nc_april_cal", 512, 512, (g, w, h) => {
    g.fillStyle = "#f6f8fc";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#d92b3a";
    g.fillRect(0, 0, w, 130);
    g.fillStyle = "#ffffff";
    g.font = "900 58px system-ui, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("APRIL", w / 2, 68);
    g.fillStyle = "#16203a";
    g.font = "900 66px system-ui, sans-serif";
    g.fillText("PLAYOFFS", w / 2, 260);
    g.fillStyle = "#5c6c94";
    g.font = "800 34px system-ui, sans-serif";
    g.fillText("WAKE ME UP THEN", w / 2, 370);
    g.strokeStyle = "#16203a";
    g.lineWidth = 14;
    g.strokeRect(7, 7, w - 14, h - 14);
  });

/** VIP Lounge glowing red TV broadcast screen */
export const tvScreenTex = (bright: boolean) =>
  ctex(`nc_tv_${bright ? "bright" : "dim"}`, 512, 320, (g, w, h) => {
    g.fillStyle = bright ? "#ff1f42" : "#182440";
    g.fillRect(0, 0, w, h);
    if (bright) {
      const gr = g.createRadialGradient(w / 2, h / 2, 20, w / 2, h / 2, 260);
      gr.addColorStop(0, "#ffffff");
      gr.addColorStop(0.35, "#ff758c");
      gr.addColorStop(1, "#e60c2d");
      g.fillStyle = gr;
      g.fillRect(0, 0, w, h);
      g.fillStyle = "#111828";
      g.font = "900 42px system-ui, sans-serif";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText("LIVE: NBA CUP", w / 2, 118);
      g.fillStyle = "#ffffff";
      g.font = "900 32px system-ui, sans-serif";
      g.fillText("WEAR SUNGLASSES!", w / 2, 204);
    } else {
      g.fillStyle = "#8aa0cc";
      g.font = "800 34px system-ui, sans-serif";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText("NOVEMBER GAME", w / 2, 160);
    }
  });

/** Cutaway Ice-Rink Monopoly Board texture */
export const monopolyIceTex = () =>
  ctex("nc_monopoly_ice", 1024, 1024, (g, w, h) => {
    // Frozen glossy ice center
    const ice = g.createRadialGradient(w / 2, h / 2, 40, w / 2, h / 2, w * 0.5);
    ice.addColorStop(0, "#eefaff");
    ice.addColorStop(0.65, "#bfe8ff");
    ice.addColorStop(1, "#85c7f2");
    g.fillStyle = ice;
    g.fillRect(0, 0, w, h);

    // Ice skate scratch marks
    g.strokeStyle = "rgba(255,255,255,0.65)";
    g.lineWidth = 4;
    for (let i = 0; i < 16; i++) {
      g.beginPath();
      g.arc(220 + (i % 4) * 180, 260 + Math.floor(i / 4) * 140, 65, 0.2, 2.2);
      g.stroke();
    }

    // Monopoly board perimeter tiles
    const band = 128;
    g.strokeStyle = "#1a2234";
    g.lineWidth = 8;
    g.strokeRect(band, band, w - band * 2, h - band * 2);
    const tileCols = ["#e84343", "#f7b731", "#20bf6b", "#3867d6", "#a55eea", "#fa8231"];
    for (let i = 0; i < 6; i++) {
      const tx = band + i * ((w - band * 2) / 6);
      const tw = (w - band * 2) / 6;
      g.fillStyle = "#f4f7fb";
      g.fillRect(tx, 0, tw, band);
      g.fillRect(tx, h - band, tw, band);
      g.fillStyle = tileCols[i % tileCols.length];
      g.fillRect(tx, band - 34, tw, 34);
      g.fillRect(tx, h - band, tw, 34);
      g.strokeRect(tx, 0, tw, band);
      g.strokeRect(tx, h - band, tw, band);
    }

    // Center title
    g.fillStyle = "#112240";
    g.font = "900 72px system-ui, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("ICE MONOPOLY", w / 2, h / 2 - 22);
    g.fillStyle = "#148f55";
    g.font = "900 44px system-ui, sans-serif";
    g.fillText("INTERN RENT: $500K", w / 2, h / 2 + 44);
  });

/** Giant Vegas $500,000 Bonus Check texture */
export const bonusCheckTex = () =>
  ctex("nc_bonus_check", 1024, 512, (g, w, h) => {
    g.fillStyle = "#f9fbf5";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "#148f55";
    g.lineWidth = 18;
    g.strokeRect(14, 14, w - 28, h - 28);
    g.fillStyle = "#0e2246";
    g.fillRect(36, 36, w - 72, 92);
    g.fillStyle = "#f2c12e";
    g.font = "900 44px system-ui, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("EMIRATES NBA CUP · LAS VEGAS", w / 2, 82);

    g.fillStyle = "#1b2842";
    g.font = "800 34px system-ui, sans-serif";
    g.textAlign = "left";
    g.fillText("PAY TO: BENCH ROOKIE", 56, 200);

    g.fillStyle = "#e8f7ee";
    g.fillRect(590, 152, 376, 102);
    g.strokeStyle = "#148f55";
    g.lineWidth = 6;
    g.strokeRect(590, 152, 376, 102);
    g.fillStyle = "#0d6b3d";
    g.font = "900 66px system-ui, sans-serif";
    g.textAlign = "center";
    g.fillText("$500,000", 778, 205);

    g.fillStyle = "#263654";
    g.font = "800 32px system-ui, sans-serif";
    g.textAlign = "left";
    g.fillText("MEMO: WORTH DIVING ON NEON", 56, 342);
    g.fillStyle = "#627394";
    g.font = "700 26px system-ui, sans-serif";
    g.fillText("DECEMBER CHAMPIONSHIP BONUS", 56, 422);
  });
