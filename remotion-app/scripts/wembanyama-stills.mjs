import fs from "node:fs";
import path from "node:path";
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";

const outDir = path.resolve("../_tmp/wembanyama-qa/stills");
fs.mkdirSync(outDir, { recursive: true });

const frames = [0, 188, 350, 480, 560, 712, 855, 1008, 1085, 1195, 1318, 1445];
const chromiumOptions = { gl: "swangle" };

console.log("Bundling src/entry_wembanyama_toes.tsx ...");
const serveUrl = await bundle({
  entryPoint: path.resolve("src/entry_wembanyama_toes.tsx"),
  publicDir: path.resolve("public"),
});

const inputProps = { subtitles: false };
const composition = await selectComposition({
  serveUrl,
  id: "WembanyamaToesShort",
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
