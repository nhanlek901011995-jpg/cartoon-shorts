import * as esbuild from "esbuild";

const ctx = await esbuild.context({
  entryPoints: ["src/playground/light_playground_entry.tsx"],
  bundle: true,
  format: "esm",
  outfile: "src/playground/bundle.js",
  sourcemap: true,
  jsx: "automatic",
  define: {
    "process.env.NODE_ENV": '"development"',
  },
  loader: {
    ".ts": "ts",
    ".tsx": "tsx",
  },
});

const { hosts, port } = await ctx.serve({
  servedir: "src/playground",
  port: 3011,
  host: "127.0.0.1",
});

console.log(`Light Playground ready at http://${hosts[0] ?? "localhost"}:${port}`);
