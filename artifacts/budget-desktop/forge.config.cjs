const path = require("node:path");
const fs = require("node:fs");

const sqlWasm = path.join(__dirname, "node_modules", "sql.js", "dist", "sql-wasm.wasm");
const sqlWasmFallback = path.join(
  __dirname,
  "..",
  "..",
  "node_modules",
  ".pnpm",
  "node_modules",
  "sql.js",
  "dist",
  "sql-wasm.wasm"
);
const uiDist = path.resolve(__dirname, "..", "budget-planner", "dist", "public");

module.exports = {
  packagerConfig: {
    name: "Budget Planner",
    executableName: "BudgetPlanner",
    asar: true,
    extraResource: [
      path.join(__dirname, "samples"),
      fs.existsSync(sqlWasm) ? path.dirname(sqlWasm) : path.dirname(sqlWasmFallback),
      uiDist,
    ].filter((p) => fs.existsSync(p)),
    ignore: [
      /^\/out($|\/)/,
      /^\/\.git($|\/)/,
    ],
  },
  rebuildConfig: {},
  makers: [
    {
      name: "@electron-forge/maker-squirrel",
      platforms: ["win32"],
      config: {
        name: "BudgetPlanner",
        authors: "Research Budget Planner",
        description: "Offline budget planner — open .budgetplan files like workbooks.",
        exe: "BudgetPlanner.exe",
        setupExe: "Budget Planner Setup.exe",
      },
    },
    {
      name: "@electron-forge/maker-zip",
      platforms: ["darwin", "win32"],
    },
  ],
  hooks: {
    async generateAssets() {
      const { spawnSync } = require("node:child_process");
      const root = path.resolve(__dirname, "../..");
      const sample = spawnSync(process.execPath, [path.join(__dirname, "scripts/make-sample.mjs")], {
        cwd: __dirname,
        stdio: "inherit",
      });
      if (sample.status !== 0) throw new Error("Failed to build sample .budgetplan");

      const build = spawnSync(
        "pnpm",
        ["--filter", "@workspace/budget-planner", "run", "build"],
        {
          cwd: root,
          stdio: "inherit",
          env: { ...process.env, PORT: "5173", BASE_PATH: "/" },
        }
      );
      if (build.status !== 0) throw new Error("Failed to build budget-planner UI");
    },
  },
};
