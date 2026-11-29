// Procedural Canvas2D painted textures for "The Sunglasses Spy" (Michigan vs. Ohio State — "The Big House").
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

// ---------------- Clouds ----------------
export const cloudHD = (
  k: number,
  col: string | { lit: string; mid: string; shade: string }
) => {
  const cLit = typeof col === "string" ? col : col.lit;
  const cMid = typeof col === "string" ? col : col.mid;
  return ctex(`cloud_${k}_${cLit}`, 512, 256, (g, w, h) => {
    const r = rng(401 + k * 79);
    g.clearRect(0, 0, w, h);
    for (let i = 0; i < 16; i++) {
      g.fillStyle = i % 3 === 0 ? cMid : cLit;
      const cx = w * (0.2 + 0.6 * r());
      const cy = h * (0.38 + 0.28 * r());
      const rx = 44 + 42 * r();
      const ry = 28 + 26 * r();
      g.beginPath();
      g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      g.fill();
    }
  });
};

// ---------------- Football Turf ("The Big House") with Weathered Micro-Textures ----------------
export const turfTex = () =>
  ctex("bigHouseTurf_v3", 1024, 1024, (g, w, h) => {
    const stripes = 12;
    const sw = w / stripes;
    for (let i = 0; i < stripes; i++) {
      g.fillStyle = i % 2 === 0 ? "#2a753b" : "#3d914d";
      g.fillRect(sw * i, 0, sw + 1, h);
    }
    // Soft horizontal blending along mowed stripe edges
    for (let i = 1; i < stripes; i++) {
      const bx = sw * i;
      const grad = g.createLinearGradient(bx - 5, 0, bx + 5, 0);
      const left = i % 2 === 1 ? "rgba(42,117,59,0.5)" : "rgba(61,145,77,0.5)";
      const right = i % 2 === 1 ? "rgba(61,145,77,0.5)" : "rgba(42,117,59,0.5)";
      grad.addColorStop(0, left);
      grad.addColorStop(0.5, "rgba(51,131,68,0.35)");
      grad.addColorStop(1, right);
      g.fillStyle = grad;
      g.fillRect(bx - 5, 0, 10, h);
    }

    const r = rng(1897);
    // Worn midfield & hash-lane cleat-divot dirt/mud scuffs
    for (let i = 0; i < 620; i++) {
      const inHashLane = r() > 0.45;
      const mx = w * (0.25 + 0.5 * r());
      const my = inHashLane
        ? h * ((r() > 0.5 ? 0.36 : 0.64) + (r() - 0.5) * 0.14)
        : h * (0.18 + 0.64 * r());
      g.fillStyle = r() > 0.38 ? "rgba(88,72,38,0.16)" : "rgba(28,82,36,0.16)";
      g.beginPath();
      g.ellipse(mx, my, 3 + r() * 12, 1.5 + r() * 5, r() * Math.PI, 0, Math.PI * 2);
      g.fill();
    }

    // Layered fine vertical & slightly tilted grass blade micro-grain
    for (let i = 0; i < 6500; i++) {
      const gx = r() * w;
      const gy = r() * h;
      const tilt = (r() - 0.5) * 2.2;
      g.strokeStyle = r() > 0.46 ? "rgba(14,44,18,0.14)" : "rgba(235,248,185,0.09)";
      g.lineWidth = 1.1 + r() * 1.2;
      g.beginPath();
      g.moveTo(gx, gy);
      g.lineTo(gx + tilt, gy - (4 + r() * 6));
      g.stroke();
    }

    g.fillStyle = "#0b2c5e";
    g.fillRect(0, 0, w * 0.11, h);
    g.strokeStyle = "#f2c12e";
    g.lineWidth = 8;
    g.strokeRect(8, 8, w * 0.11 - 16, h - 16);
    g.save();
    g.translate(w * 0.055, h * 0.5);
    g.rotate(-Math.PI / 2);
    g.fillStyle = "#f2c12e";
    g.font = "900 76px system-ui, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("MICHIGAN", 0, 0);
    g.restore();

    g.fillStyle = "#a81822";
    g.fillRect(w * 0.89, 0, w * 0.11, h);
    g.strokeStyle = "#e6eaef";
    g.lineWidth = 8;
    g.strokeRect(w * 0.89 + 8, 8, w * 0.11 - 16, h - 16);
    g.save();
    g.translate(w * 0.945, h * 0.5);
    g.rotate(Math.PI / 2);
    g.fillStyle = "#f5f7fa";
    g.font = "900 70px system-ui, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("OHIO ST", 0, 0);
    g.restore();

    g.strokeStyle = "rgba(248, 250, 245, 0.88)";
    g.lineWidth = 6;
    const nums = ["10", "20", "30", "40", "50", "40", "30", "20", "10"];
    for (let i = 1; i <= 9; i++) {
      const x = w * (0.11 + (0.78 * i) / 10);
      g.beginPath();
      g.moveTo(x, 20);
      g.lineTo(x, h - 20);
      g.stroke();
      // Faint chalk-dust scatter along yard line
      for (let c = 0; c < 48; c++) {
        g.fillStyle = "rgba(248,250,245,0.22)";
        g.fillRect(x + (r() - 0.5) * 14, 20 + r() * (h - 40), 2, 2);
      }
      // Yard numbers
      g.fillStyle = "rgba(248,250,245,0.72)";
      g.font = "900 28px system-ui, sans-serif";
      g.textAlign = "center";
      g.fillText(nums[i - 1], x, 92);
      g.fillText(nums[i - 1], x, h - 72);
    }
    // Hash marks
    for (let x = w * 0.12; x < w * 0.88; x += 14) {
      g.fillStyle = "rgba(248,250,245,0.65)";
      g.fillRect(x, h * 0.36, 3, 10);
      g.fillRect(x, h * 0.64 - 10, 3, 10);
    }
    g.lineWidth = 14;
    g.strokeRect(w * 0.11, 20, w * 0.78, h - 40);

    // Faint chalk-dust scatter along sideline borders (y ~ 20 & y ~ h - 20)
    for (let i = 0; i < 420; i++) {
      const cx = w * (0.1 + 0.8 * r());
      const cy = (r() > 0.5 ? 20 : h - 20) + (r() - 0.5) * 20;
      g.fillStyle = "rgba(248,250,245,0.26)";
      g.fillRect(cx, cy, 2 + r() * 2, 2);
    }

    // Center "M" emblem
    g.fillStyle = "#0b2c5e";
    g.beginPath();
    g.arc(w * 0.5, h * 0.5, 86, 0, Math.PI * 2);
    g.fill();
    g.lineWidth = 8;
    g.strokeStyle = "#f2c12e";
    g.stroke();
    g.fillStyle = "#f2c12e";
    g.font = "900 94px system-ui, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("M", w * 0.5, h * 0.5 + 4);

    // Translucent grass-speckle pass over painted areas so paint reads like turf-sprayed chalk
    for (let i = 0; i < 3200; i++) {
      const gx = r() * w;
      const gy = r() * h;
      g.fillStyle = "rgba(42,117,59,0.28)";
      g.fillRect(gx, gy, 2.2, 3.2);
    }
  });

// ---------------- Organic Red & Blue Crowd Stand Texture (Non-Grid + Aisle Stairs, Softened Backdrop) ----------------
export const crowdBowlTex = (theme: "blue" | "red" | "split") =>
  ctex(`crowd_v3_${theme}`, 512, 256, (g, w, h) => {
    g.fillStyle = "#191f2c";
    g.fillRect(0, 0, w, h);
    const r = rng(theme === "blue" ? 101 : theme === "red" ? 202 : 303);
    const rows = 12;
    const rh = h / rows;
    const bluePal = ["#294a7a", "#355d94", "#c9ab52", "#b89c4a", "#a9b4c7", "#2e3952"];
    const redPal = ["#94363d", "#a8444b", "#b8bec9", "#7d2d34", "#3a3238", "#9aa1ad"];

    // Vertical concrete aisle stairs at x = 0.24w and x = 0.76w
    const aisles = [w * 0.24, w * 0.76];
    for (const ax of aisles) {
      g.fillStyle = "#3a4254";
      g.fillRect(ax - 13, 0, 26, h);
    }

    for (let row = 0; row < rows; row++) {
      // Bleacher riser shadow
      g.fillStyle = "rgba(8,10,18,0.45)";
      g.fillRect(0, row * rh, w, rh * 0.3);
      for (const ax of aisles) {
        g.fillStyle = "#b89444";
        g.fillRect(ax - 12, row * rh + rh * 0.26, 24, 2.5);
      }

      // Organic jittered spectators across row
      let x = 8 + r() * 8;
      while (x < w - 6) {
        if (aisles.some((ax) => Math.abs(x - ax) < 16)) {
          x += 18;
          continue;
        }
        const useBlue =
          theme === "blue" ? true : theme === "red" ? false : x < w * 0.5;
        const pal = useBlue ? bluePal : redPal;
        const jitY = (r() - 0.5) * rh * 0.22;
        const y = row * rh + rh * 0.68 + jitY;
        const sc = 0.85 + r() * 0.34;
        const shirt = pal[Math.floor(r() * pal.length)];

        // Occasional raised cheering arms
        if (r() > 0.78) {
          g.strokeStyle = shirt;
          g.lineWidth = 2.4;
          g.beginPath();
          g.moveTo(x - 4 * sc, y);
          g.lineTo(x - 8 * sc, y - 9 * sc);
          g.moveTo(x + 4 * sc, y);
          g.lineTo(x + 8 * sc, y - 9 * sc);
          g.stroke();
        }
        // Occasional small waving team pennant
        if (r() > 0.94) {
          g.fillStyle = useBlue ? "#d4b65c" : "#cfd6e2";
          g.beginPath();
          g.moveTo(x + 7 * sc, y - 10 * sc);
          g.lineTo(x + 17 * sc, y - 7 * sc);
          g.lineTo(x + 7 * sc, y - 4 * sc);
          g.fill();
        }

        // Torso
        g.fillStyle = shirt;
        g.beginPath();
        g.ellipse(x, y + 3, 6.2 * sc, 5.8 * sc, 0, 0, Math.PI * 2);
        g.fill();
        // Clean cartoon head + cap/hair
        g.fillStyle = r() > 0.15 ? "#cbd2e0" : "#b89c86";
        g.beginPath();
        g.arc(x, y - 4.2 * sc, 3.6 * sc, 0, Math.PI * 2);
        g.fill();
        if (r() > 0.45) {
          g.fillStyle = useBlue ? (r() > 0.5 ? "#1b3c6e" : "#c9ab52") : "#8e2c34";
          g.beginPath();
          g.arc(x, y - 5.4 * sc, 3.5 * sc, Math.PI, 0);
          g.fill();
        }
        // Camera flash sparkle
        if (r() > 0.988) {
          g.fillStyle = "#e6ebf5";
          g.beginPath();
          g.arc(x, y - 3, 4.8, 0, Math.PI * 2);
          g.fill();
        }
        x += 11 + r() * 7;
      }
    }

    // Cool-navy atmospheric depth veil so crowd recedes cleanly behind hero characters
    g.fillStyle = "rgba(32, 44, 72, 0.22)";
    g.fillRect(0, 0, w, h);
  });

// ---------------- Giant Overhead Scoreboard (Broadcast LED Jumbotron) ----------------
export const scoreboardTex = () =>
  ctex("bigHouseScoreboard_v2", 1024, 384, (g, w, h) => {
    // Deep navy-black LED cabinet gradient
    const bgGrad = g.createLinearGradient(0, 0, 0, h);
    bgGrad.addColorStop(0, "#070c18");
    bgGrad.addColorStop(1, "#101b33");
    g.fillStyle = bgGrad;
    g.fillRect(0, 0, w, h);

    // Outer metallic bezel & corner rivets
    g.strokeStyle = "#3a4866";
    g.lineWidth = 10;
    g.strokeRect(5, 5, w - 10, h - 10);
    g.strokeStyle = "#f2c12e";
    g.lineWidth = 4;
    g.strokeRect(14, 14, w - 28, h - 28);
    g.fillStyle = "#8a99b8";
    for (const [rx, ry] of [
      [24, 24],
      [w - 24, 24],
      [24, h - 24],
      [w - 24, h - 24],
    ]) {
      g.beginPath();
      g.arc(rx, ry, 4.5, 0, Math.PI * 2);
      g.fill();
    }

    // Header bar (y = 22..78)
    g.fillStyle = "#060a14";
    g.fillRect(28, 22, w - 56, 56);
    g.strokeStyle = "rgba(242,193,46,0.4)";
    g.lineWidth = 2;
    g.strokeRect(28, 22, w - 56, 56);

    // Left: Q4 02:14 digital clock
    g.fillStyle = "#ffb82e";
    g.font = "900 30px system-ui, sans-serif";
    g.textAlign = "left";
    g.textBaseline = "middle";
    g.fillText("Q4  02:14", 46, 51);

    // Center: THE BIG HOUSE · 110,000
    g.fillStyle = "#f2c12e";
    g.font = "900 36px system-ui, sans-serif";
    g.textAlign = "center";
    g.fillText("THE BIG HOUSE  ·  110,000", w * 0.5, 51);

    // Right: LIVE pill
    g.fillStyle = "#16a34a";
    g.beginPath();
    g.roundRect(w - 156, 33, 114, 34, 17);
    g.fill();
    g.fillStyle = "#dcfce7";
    g.beginPath();
    g.arc(w - 134, 50, 5.5, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#ffffff";
    g.font = "900 22px system-ui, sans-serif";
    g.textAlign = "left";
    g.fillText("LIVE", w - 120, 51);

    // Left Team Card: MICHIGAN (x = 34..438, y = 92..272)
    const michGrad = g.createLinearGradient(34, 92, 438, 272);
    michGrad.addColorStop(0, "#0b2654");
    michGrad.addColorStop(1, "#164794");
    g.fillStyle = michGrad;
    g.fillRect(34, 92, 404, 180);
    g.fillStyle = "#f2c12e";
    g.fillRect(34, 92, 12, 180);

    // Circular M emblem
    g.fillStyle = "#081c3f";
    g.beginPath();
    g.arc(82, 182, 28, 0, Math.PI * 2);
    g.fill();
    g.lineWidth = 4;
    g.strokeStyle = "#f2c12e";
    g.stroke();
    g.fillStyle = "#f2c12e";
    g.font = "900 34px system-ui, sans-serif";
    g.textAlign = "center";
    g.fillText("M", 82, 184);

    // MICHIGAN name & #2 rank (clear of score box at x=332)
    g.fillStyle = "#ffcf33";
    g.font = "900 31px system-ui, sans-serif";
    g.textAlign = "left";
    g.fillText("MICHIGAN", 120, 166);
    g.fillStyle = "#cfe2ff";
    g.font = "800 20px system-ui, sans-serif";
    g.fillText("#2 WOLVERINES", 120, 200);

    // Recessed score box (24)
    g.fillStyle = "#060b16";
    g.fillRect(332, 108, 92, 148);
    g.strokeStyle = "#f2c12e";
    g.lineWidth = 3;
    g.strokeRect(332, 108, 92, 148);
    g.fillStyle = "#ffb82e";
    g.font = "900 64px system-ui, sans-serif";
    g.textAlign = "center";
    g.fillText("24", 378, 186);

    // Center Matchup Box (x = 448..576, y = 92..272)
    g.fillStyle = "#090f1d";
    g.fillRect(448, 92, 128, 180);
    g.strokeStyle = "#33415c";
    g.lineWidth = 3;
    g.strokeRect(448, 92, 128, 180);
    g.fillStyle = "#ffffff";
    g.font = "900 38px system-ui, sans-serif";
    g.textAlign = "center";
    g.fillText("VS", 512, 136);
    g.fillStyle = "#ffb82e";
    g.font = "900 22px system-ui, sans-serif";
    g.fillText("3RD & 4", 512, 188);
    g.fillStyle = "#cbd5e1";
    g.font = "800 18px system-ui, sans-serif";
    g.fillText("BALL ON 42", 512, 224);

    // Right Team Card: OHIO STATE (x = 586..990, y = 92..272)
    const osuGrad = g.createLinearGradient(586, 92, 990, 272);
    osuGrad.addColorStop(0, "#cc1f2a");
    osuGrad.addColorStop(1, "#8a1119");
    g.fillStyle = osuGrad;
    g.fillRect(586, 92, 404, 180);
    g.fillStyle = "#e2e8f0";
    g.fillRect(978, 92, 12, 180);

    // Recessed score box (24) on left side of right card (x=600..692)
    g.fillStyle = "#060b16";
    g.fillRect(600, 108, 92, 148);
    g.strokeStyle = "#e2e8f0";
    g.lineWidth = 3;
    g.strokeRect(600, 108, 92, 148);
    g.fillStyle = "#ffb82e";
    g.font = "900 64px system-ui, sans-serif";
    g.textAlign = "center";
    g.fillText("24", 646, 186);

    // OHIO STATE name & #3 rank (clear of score box x=692 and O emblem x=914)
    g.fillStyle = "#ffffff";
    g.font = "900 28px system-ui, sans-serif";
    g.textAlign = "right";
    g.fillText("OHIO STATE", 904, 166);
    g.fillStyle = "#fee2e2";
    g.font = "800 20px system-ui, sans-serif";
    g.fillText("#3 BUCKEYES", 904, 200);

    // Circular O emblem
    g.fillStyle = "#6e0d14";
    g.beginPath();
    g.arc(942, 182, 28, 0, Math.PI * 2);
    g.fill();
    g.lineWidth = 4;
    g.strokeStyle = "#f8fafc";
    g.stroke();
    g.fillStyle = "#ffffff";
    g.font = "900 34px system-ui, sans-serif";
    g.textAlign = "center";
    g.fillText("O", 942, 184);

    // Bottom Ticker Bar (y = 286..358)
    g.fillStyle = "#060a14";
    g.fillRect(28, 286, w - 56, 72);
    g.fillStyle = "#f2c12e";
    g.fillRect(28, 286, w - 56, 3);
    g.fillRect(28, 355, w - 56, 3);
    g.fillStyle = "#e2ecff";
    g.font = "900 32px system-ui, sans-serif";
    g.textAlign = "center";
    g.fillText("★  THE GAME  ·  120+ YRS  ·  12-TEAM PLAYOFF  ★", w * 0.5, 323);

    // Subtle LED dot-matrix scanlines
    g.fillStyle = "rgba(0,0,0,0.18)";
    for (let y = 16; y < h - 16; y += 4) {
      g.fillRect(16, y, w - 32, 1.5);
    }
  });

// ---------------- 600-Page Manifesto Binder Cover ----------------
export const manifestoTex = () =>
  ctex("manifestoCover", 512, 640, (g, w, h) => {
    g.fillStyle = "#0f2c5c";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "#f2c12e";
    g.lineWidth = 16;
    g.strokeRect(18, 18, w - 36, h - 36);

    g.fillStyle = "#091b3a";
    g.fillRect(0, 0, 44, h);

    g.fillStyle = "#f2c12e";
    g.font = "900 66px system-ui, sans-serif";
    g.textAlign = "center";
    g.fillText("600-PAGE", w * 0.53, 185);
    g.fillStyle = "#ffffff";
    g.font = "900 62px system-ui, sans-serif";
    g.fillText("MICHIGAN", w * 0.53, 280);
    g.fillText("MANIFESTO", w * 0.53, 355);

    g.save();
    g.translate(w * 0.53, 495);
    g.rotate(-0.14);
    g.strokeStyle = "#e83838";
    g.lineWidth = 8;
    g.strokeRect(-155, -42, 310, 84);
    g.fillStyle = "#e83838";
    g.font = "900 42px system-ui, sans-serif";
    g.fillText("TOP SECRET", 0, 14);
    g.restore();
  });

// ---------------- 30+ Stadium Ticket Stack Texture ----------------
export const ticketTex = () =>
  ctex("stadiumTicket", 256, 128, (g, w, h) => {
    g.fillStyle = "#f7e6b5";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "#b81b24";
    g.lineWidth = 8;
    g.strokeRect(6, 6, w - 12, h - 12);
    g.fillStyle = "#b81b24";
    g.fillRect(6, 6, w - 12, 34);
    g.fillStyle = "#ffffff";
    g.font = "900 22px system-ui, sans-serif";
    g.textAlign = "center";
    g.fillText("RIVAL TICKET", w * 0.5, 30);
    g.fillStyle = "#1e2230";
    g.font = "900 32px system-ui, sans-serif";
    g.fillText("SEC 12 · ROW A", w * 0.5, 86);
  });

// ---------------- Absurd Cue-Card Poster Boards ----------------
export const pizzaBoardTex = () =>
  ctex("cueBoardPizza", 512, 512, (g, w, h) => {
    g.fillStyle = "#fff8e8";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "#1b1c24";
    g.lineWidth = 18;
    g.strokeRect(10, 10, w - 20, h - 20);

    g.beginPath();
    g.moveTo(w * 0.5, 68);
    g.lineTo(w * 0.84, 370);
    g.lineTo(w * 0.16, 370);
    g.closePath();
    g.fillStyle = "#f7c948";
    g.fill();
    g.lineWidth = 12;
    g.strokeStyle = "#241726";
    g.stroke();

    g.fillStyle = "#c97a34";
    g.beginPath();
    g.roundRect(w * 0.14, 355, w * 0.72, 46, 20);
    g.fill();
    g.stroke();

    for (const [px, py] of [
      [w * 0.5, 175],
      [w * 0.4, 265],
      [w * 0.6, 265],
      [w * 0.5, 315],
      [w * 0.34, 325],
      [w * 0.66, 325],
    ]) {
      g.fillStyle = "#cc2929";
      g.beginPath();
      g.arc(px, py, 26, 0, Math.PI * 2);
      g.fill();
      g.lineWidth = 6;
      g.stroke();
    }

    g.fillStyle = "#b81b24";
    g.font = "900 62px system-ui, sans-serif";
    g.textAlign = "center";
    g.fillText("PIZZA!", w * 0.5, 470);
  });

export const pikaBoardTex = () =>
  ctex("cueBoardPika", 512, 512, (g, w, h) => {
    g.fillStyle = "#e8f4ff";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "#1b1c24";
    g.lineWidth = 18;
    g.strokeRect(10, 10, w - 20, h - 20);

    g.fillStyle = "#ffd633";
    g.strokeStyle = "#241726";
    g.lineWidth = 12;
    for (const dir of [-1, 1]) {
      g.beginPath();
      g.moveTo(w * 0.5 + dir * 65, 175);
      g.lineTo(w * 0.5 + dir * 145, 58);
      g.lineTo(w * 0.5 + dir * 115, 195);
      g.closePath();
      g.fill();
      g.stroke();
      g.fillStyle = "#241726";
      g.beginPath();
      g.moveTo(w * 0.5 + dir * 118, 95);
      g.lineTo(w * 0.5 + dir * 145, 58);
      g.lineTo(w * 0.5 + dir * 134, 118);
      g.closePath();
      g.fill();
      g.fillStyle = "#ffd633";
    }
    g.beginPath();
    g.arc(w * 0.5, 255, 128, 0, Math.PI * 2);
    g.fill();
    g.stroke();

    g.fillStyle = "#241726";
    g.beginPath();
    g.arc(w * 0.39, 232, 20, 0, Math.PI * 2);
    g.arc(w * 0.61, 232, 20, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#ffffff";
    g.beginPath();
    g.arc(w * 0.38, 226, 7, 0, Math.PI * 2);
    g.arc(w * 0.6, 226, 7, 0, Math.PI * 2);
    g.fill();

    g.fillStyle = "#e63946";
    g.beginPath();
    g.arc(w * 0.32, 285, 28, 0, Math.PI * 2);
    g.arc(w * 0.68, 285, 28, 0, Math.PI * 2);
    g.fill();
    g.lineWidth = 6;
    g.stroke();

    g.fillStyle = "#a82432";
    g.beginPath();
    g.ellipse(w * 0.5, 295, 22, 28, 0, 0, Math.PI * 2);
    g.fill();
    g.stroke();

    g.fillStyle = "#0f3c7e";
    g.font = "900 56px system-ui, sans-serif";
    g.textAlign = "center";
    g.fillText("PIIKAA?!", w * 0.5, 466);
  });

export const memeBoardTex = () =>
  ctex("cueBoardMeme", 512, 512, (g, w, h) => {
    g.fillStyle = "#fff2b2";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "#1b1c24";
    g.lineWidth = 18;
    g.strokeRect(10, 10, w - 20, h - 20);

    g.fillStyle = "#ffda6b";
    g.strokeStyle = "#241726";
    g.lineWidth = 12;
    g.beginPath();
    g.arc(w * 0.5, 235, 128, 0, Math.PI * 2);
    g.fill();
    g.stroke();

    g.fillStyle = "#14161e";
    g.fillRect(w * 0.24, 192, w * 0.52, 46);
    g.fillStyle = "#ffffff";
    g.fillRect(w * 0.29, 202, 24, 10);
    g.fillRect(w * 0.56, 202, 24, 10);

    g.beginPath();
    g.arc(w * 0.5, 255, 64, 0.15 * Math.PI, 0.85 * Math.PI);
    g.lineWidth = 14;
    g.stroke();

    g.fillStyle = "#1b1c24";
    g.font = "900 62px system-ui, sans-serif";
    g.textAlign = "center";
    g.fillText("DECOY!", w * 0.5, 464);
  });

// ---------------- Gym Hardwood Floor Texture ----------------
export const gymFloorTex = () =>
  ctex("gymHardwood", 512, 512, (g, w, h) => {
    g.fillStyle = "#d9a25f";
    g.fillRect(0, 0, w, h);
    const r = rng(777);
    for (let y = 0; y < h; y += 16) {
      g.fillStyle = r() > 0.5 ? "rgba(165,105,42,0.16)" : "rgba(255,228,175,0.16)";
      g.fillRect(0, y, w, 15);
      g.fillStyle = "rgba(85,50,20,0.22)";
      g.fillRect(0, y + 15, w, 1);
    }
    g.strokeStyle = "#ffffff";
    g.lineWidth = 8;
    g.strokeRect(24, 24, w - 48, h - 48);
    g.beginPath();
    g.moveTo(w * 0.5, 24);
    g.lineTo(w * 0.5, h - 24);
    g.stroke();
    g.beginPath();
    g.arc(w * 0.5, h * 0.5, 66, 0, Math.PI * 2);
    g.stroke();
  });

// ---------------- Wood Table Texture (Plank Seams + Nails) ----------------
export const woodTableTex = () =>
  ctex("warWoodTable_v2", 256, 256, (g, w, h) => {
    g.fillStyle = "#8a5a36";
    g.fillRect(0, 0, w, h);
    const r = rng(909);
    for (let y = 0; y < h; y += 32) {
      g.fillStyle = r() > 0.5 ? "rgba(55,30,12,0.12)" : "rgba(225,175,120,0.1)";
      g.fillRect(0, y, w, 30);
      g.fillStyle = "#4d2e16";
      g.fillRect(0, y + 30, w, 2);
      for (let x = 24; x < w; x += 96) {
        g.fillStyle = "#362010";
        g.beginPath();
        g.arc(x, y + 8, 2.2, 0, Math.PI * 2);
        g.arc(x, y + 22, 2.2, 0, Math.PI * 2);
        g.fill();
      }
    }
  });
