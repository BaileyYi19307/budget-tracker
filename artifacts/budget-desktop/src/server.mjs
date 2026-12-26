import express from "express";
import cors from "cors";
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/**
 * Local Express API backed by the in-memory/sql.js document store.
 * Same routes as the web API so the existing React app works unchanged.
 */
export function createDesktopServer(store, { staticDir = null, onChange = null } = {}) {
  const app = express();
  app.use(cors());
  app.use(express.json({ limit: "20mb" }));

  function changed() {
    if (typeof onChange === "function") onChange(store.getState());
  }

  app.get("/api/healthz", (_req, res) => {
    res.json({ status: "ok", mode: "desktop" });
  });

  app.get("/api/desktop/state", (_req, res) => {
    res.json(store.getState());
  });

  app.get("/api/projects", (_req, res) => {
    res.json(store.listProjects());
  });

  app.get("/api/projects/:id", (req, res) => {
    const id = parseInt(req.params.id, 10);
    if (Number.isNaN(id)) return res.status(400).json({ error: "Invalid id" });
    const project = store.getProject(id);
    if (!project) return res.status(404).json({ error: "Project not found" });
    res.json(project);
  });

  app.post("/api/projects", (req, res) => {
    if (!req.body?.name || !req.body?.contracted_customer) {
      return res.status(400).json({ error: "name and contracted_customer are required" });
    }
    const project = store.createProject(req.body);
    changed();
    res.status(201).json(project);
  });

  app.get("/api/project-plans", (_req, res) => {
    res.json(store.getPlans());
  });

  app.get("/api/projects/:id/plan", (req, res) => {
    const id = parseInt(req.params.id, 10);
    if (Number.isNaN(id)) return res.status(400).json({ error: "Invalid id" });
    const { plans, inclusion } = store.getPlans();
    const key = String(id);
    if (!plans[key] && inclusion[key] === undefined) {
      return res.status(404).json({ error: "Plan not found" });
    }
    res.json({ plan: plans[key] ?? {}, includedInReport: inclusion[key] !== false });
  });

  app.put("/api/projects/:id/plan", (req, res) => {
    const id = parseInt(req.params.id, 10);
    if (Number.isNaN(id)) return res.status(400).json({ error: "Invalid id" });
    const plan = req.body?.plan;
    if (!plan || typeof plan !== "object" || Array.isArray(plan)) {
      return res.status(400).json({ error: "Body must include a plan object" });
    }
    const result = store.putPlan(id, plan, req.body.includedInReport);
    if (!result) return res.status(404).json({ error: "Project not found" });
    changed();
    res.json(result);
  });

  app.put("/api/projects/:id/report-inclusion", (req, res) => {
    const id = parseInt(req.params.id, 10);
    if (Number.isNaN(id)) return res.status(400).json({ error: "Invalid id" });
    if (typeof req.body?.included !== "boolean") {
      return res.status(400).json({ error: "Body must include included: boolean" });
    }
    const result = store.putInclusion(id, req.body.included);
    if (!result) return res.status(404).json({ error: "Project not found" });
    changed();
    res.json(result);
  });

  if (staticDir && fs.existsSync(staticDir)) {
    app.use(express.static(staticDir));
    app.get("/{*splat}", (req, res, next) => {
      if (req.path.startsWith("/api")) return next();
      res.sendFile(path.join(staticDir, "index.html"));
    });
  }

  return app;
}

export function defaultStaticDir() {
  const bundled = path.join(process.resourcesPath || "", "public");
  if (process.resourcesPath && fs.existsSync(path.join(bundled, "index.html"))) {
    return bundled;
  }
  return path.resolve(__dirname, "../../budget-planner/dist/public");
}
