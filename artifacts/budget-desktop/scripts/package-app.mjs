#!/usr/bin/env node
/**
 * Build a runnable Budget Planner app for macOS or Windows without an installer.
 *
 * Electron Forge requires pnpm's hoisted node-linker, which this workspace doesn't use,
 * so this bundles the main process with esbuild and calls @electron/packager directly.
 *
 * Usage:
 *   pnpm --filter @workspace/budget-desktop run package:mac   (macOS, current CPU arch)
 *   pnpm --filter @workspace/budget-desktop run package:win   (Windows x64, runs on any OS)
 *
 * Output:
 *   macOS:   artifacts/budget-desktop/out/Budget Planner-darwin-<arch>/Budget Planner.app
 *   Windows: artifacts/budget-desktop/out/Budget Planner-win32-x64/BudgetPlanner.exe
 */
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import { spawnSync } from "node:child_process";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const desktopDir = path.resolve(__dirname, "..");
const root = path.resolve(desktopDir, "../..");
const stageDir = path.join(desktopDir, "out", "app-stage");
const outDir = path.join(desktopDir, "out");
const uiDist = path.resolve(desktopDir, "..", "budget-planner", "dist", "public");
const isWindows = process.platform === "win32";

const platform = process.argv[2] || "darwin";
if (!["darwin", "win32"].includes(platform)) {
  throw new Error(`Unsupported platform "${platform}". Use darwin or win32.`);
}
const arch = platform === "win32" ? "x64" : process.arch;

const require = createRequire(import.meta.url);

function run(cmd, args, opts = {}) {
  // pnpm is pnpm.cmd on Windows, so it needs a shell there.
  // Run Node directly because its executable path may contain spaces.
  const res = spawnSync(cmd, args, {
    stdio: "inherit",
    shell: isWindows && cmd === "pnpm",
    ...opts,
  });
  if (res.status !== 0) throw new Error(`${cmd} ${args.join(" ")} failed`);
}

function packageJsonOf(pkg) {
  return require.resolve(`${pkg}/package.json`);
}

console.log(`1/4 Building the planner UI (${platform}-${arch})...`);
run("pnpm", ["--filter", "@workspace/budget-planner", "run", "build"], {
  cwd: root,
  env: { ...process.env, PORT: "5173", BASE_PATH: "/" },
});
if (!fs.existsSync(path.join(uiDist, "index.html"))) {
  throw new Error(`UI build missing at ${uiDist}`);
}

console.log("2/4 Building the sample .budgetplan...");
run(process.execPath, [path.join(__dirname, "make-sample.mjs")], { cwd: desktopDir });

console.log("3/4 Bundling the main process...");
fs.rmSync(stageDir, { recursive: true, force: true });
fs.mkdirSync(path.join(stageDir, "src"), { recursive: true });

const esbuild = createRequire(packageJsonOf("esbuild"))("esbuild");
await esbuild.build({
  entryPoints: [path.join(desktopDir, "src", "main.mjs")],
  outfile: path.join(stageDir, "src", "main.mjs"),
  bundle: true,
  platform: "node",
  format: "esm",
  target: "node22",
  external: ["electron"],
  banner: {
    js: [
      "import { createRequire as __cr } from 'node:module';",
      "import { fileURLToPath as __f2p } from 'node:url';",
      "import { dirname as __dn } from 'node:path';",
      "const require = __cr(import.meta.url);",
      "globalThis.__filename ??= __f2p(import.meta.url);",
      "globalThis.__dirname ??= __dn(globalThis.__filename);",
    ].join(" "),
  },
  logLevel: "warning",
});
fs.copyFileSync(path.join(desktopDir, "src", "preload.cjs"), path.join(stageDir, "src", "preload.cjs"));

const desktopPkg = JSON.parse(fs.readFileSync(path.join(desktopDir, "package.json"), "utf8"));
fs.writeFileSync(
  path.join(stageDir, "package.json"),
  JSON.stringify(
    {
      name: "budget-planner",
      productName: desktopPkg.productName,
      version: desktopPkg.version,
      description: desktopPkg.description,
      type: "module",
      main: "src/main.mjs",
    },
    null,
    2,
  ),
);

console.log(`4/4 Packaging for ${platform}-${arch}...`);
// sql.js doesn't export its package.json, so take the dist folder from its entry file.
const sqlWasmDir = path.dirname(require.resolve("sql.js"));
const electronVersion = JSON.parse(fs.readFileSync(packageJsonOf("electron"), "utf8")).version;
const packagerPkgPath = packageJsonOf("@electron/packager");
const packagerPkg = JSON.parse(fs.readFileSync(packagerPkgPath, "utf8"));
const { packager } = await import(
  pathToFileURL(path.join(path.dirname(packagerPkgPath), packagerPkg.main ?? "dist/index.js")).href
);

const appPaths = await packager({
  dir: stageDir,
  out: outDir,
  name: "Budget Planner",
  executableName: "BudgetPlanner",
  platform,
  arch,
  electronVersion,
  asar: true,
  overwrite: true,
  prune: false,
  extraResource: [path.join(desktopDir, "samples"), sqlWasmDir, uiDist],
  appBundleId: "com.nec-labs.budget-planner",
  appCopyright: "Research Budget Planner",
});

fs.rmSync(stageDir, { recursive: true, force: true });
if (platform === "darwin") {
  console.log(`\nBuilt: ${path.join(appPaths[0], "Budget Planner.app")}`);
} else {
  console.log(`\nBuilt: ${path.join(appPaths[0], "BudgetPlanner.exe")}`);
}
