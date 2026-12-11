import fs from "node:fs";
import path from "node:path";
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";

const outDir = path.resolve("../_tmp/ja-morant-qa/stills");
fs.mkdirSync(outDir, { recursive: true });

// 12 peak-action QA frames across all 10 beats + Frame 0
const frames = [0, 182, 425, 838, 905, 1085, 1142, 1245, 1340, 1448];
const chromiumOptions = { gl: "swangle" };

console.log("Bundling src/entry_ja_morant_snacks.tsx ...");
const serveUrl = await bundle({
  entryPoint: path.resolve("src/entry_ja_morant_snacks.tsx"),
  publicDir: path.resolve("public"),
});

const inputProps = { subtitles: false };
const composition = await selectComposition({
  serveUrl,
  id: "JaMorantSnacksShort",
  inputProps,
  chromiumOptions,
});

for (const f of frames) {
  const t0 = Date.now();
  await renderStill({
    composition,
    serveUrl,
    frame: f,
    inputProps,
    output: path.join(outDir, `f_${String(f).padStart(4, "0")}.jpg`),
    imageFormat: "jpeg",
    jpegQuality: 88,
    scale: 0.35,
    chromiumOptions,
    timeoutInMilliseconds: 180000,
    onBrowserLog: (l) => {
      if (l.type === "error") console.log(`[f${f} error]`, l.text.slice(0, 260));
    },
  });
  console.log(`captured f=${f} in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
}
