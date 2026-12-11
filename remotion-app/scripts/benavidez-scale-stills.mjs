// usage: node scripts/benavidez-scale-stills.mjs <outPrefix> <frame,frame,...> [scale] [subs:0|1]
import fs from "node:fs";
import path from "node:path";
if (process.env.REMOTION_TMP) {
  fs.mkdirSync(process.env.REMOTION_TMP, { recursive: true });
  process.env.TEMP = process.env.TMP = process.env.REMOTION_TMP;
}
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";

const [prefix, frames, scale = "0.5", subs = "0"] = process.argv.slice(2);
fs.mkdirSync(path.dirname(path.resolve(prefix + "0.jpg")), { recursive: true });

const isWin = process.platform === "win32";
const winChrome = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const browserExecutable = isWin && fs.existsSync(winChrome) ? winChrome : undefined;
const chromiumOptions = { gl: isWin ? "angle" : "swangle" };

const serveUrl = await bundle({
  entryPoint: path.resolve(process.env.BENAVIDEZ_SCALE_ENTRY ?? "src/entry_benavidez_scale.tsx"),
  publicDir: path.resolve("public"),
});
const inputProps = { subtitles: subs === "1" };
const composition = await selectComposition({
  serveUrl,
  id: "BenavidezScaleShort",
  inputProps,
  ...(browserExecutable ? { browserExecutable } : {}),
  chromiumOptions,
});
const onBrowserLog = (l) => {
  if (l.type === "error" || l.type === "warning") console.log(`[${l.type}]`, l.text.slice(0, 300));
};

for (const f of frames.split(",").map(Number)) {
  const t0 = Date.now();
  await renderStill({
    composition,
    serveUrl,
    frame: f,
    inputProps,
    output: `${prefix}${f}.jpg`,
    imageFormat: "jpeg",
    jpegQuality: 88,
    scale: Number(scale),
    ...(browserExecutable ? { browserExecutable } : {}),
    chromiumOptions,
    timeoutInMilliseconds: 180000,
    onBrowserLog,
  });
  console.log("still", f, ((Date.now() - t0) / 1000).toFixed(1) + "s");
}
