import { Router } from "express";
import { eq } from "drizzle-orm";
import { db, projectPlansTable, projectsTable } from "@workspace/db";

const router: Router = Router();

function parseProjectId(raw: string | string[] | undefined): number | null {
  const value = Array.isArray(raw) ? raw[0] : raw;
  const id = parseInt(value ?? "", 10);
  return Number.isNaN(id) ? null : id;
}

/** All project plans + report-inclusion flags, keyed by project id string. */
router.get("/project-plans", async (_req, res): Promise<void> => {
  const rows = await db.select().from(projectPlansTable);
  const plans: Record<string, unknown> = {};
  const inclusion: Record<string, boolean> = {};
  for (const row of rows) {
    const key = String(row.projectId);
    plans[key] = row.plan;
    inclusion[key] = row.includedInReport;
  }
  res.json({ plans, inclusion });
});

router.get("/projects/:id/plan", async (req, res): Promise<void> => {
  const id = parseProjectId(req.params.id);
  if (id == null) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const [row] = await db
    .select()
    .from(projectPlansTable)
    .where(eq(projectPlansTable.projectId, id));
  if (!row) {
    res.status(404).json({ error: "Plan not found" });
    return;
  }
  res.json({ plan: row.plan, includedInReport: row.includedInReport });
});

/** Upsert the full plan (and optional report-inclusion flag) for a project. */
router.put("/projects/:id/plan", async (req, res): Promise<void> => {
  const id = parseProjectId(req.params.id);
  if (id == null) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  const plan = req.body?.plan;
  if (!plan || typeof plan !== "object" || Array.isArray(plan)) {
    res.status(400).json({ error: "Body must include a plan object" });
    return;
  }

  const [project] = await db.select({ id: projectsTable.id }).from(projectsTable).where(eq(projectsTable.id, id));
  if (!project) {
    res.status(404).json({ error: "Project not found" });
    return;
  }

  const includedInReport =
    typeof req.body.includedInReport === "boolean" ? req.body.includedInReport : undefined;

  const [row] = await db
    .insert(projectPlansTable)
    .values({
      projectId: id,
      plan,
      ...(includedInReport === undefined ? {} : { includedInReport }),
    })
    .onConflictDoUpdate({
      target: projectPlansTable.projectId,
      set: {
        plan,
        ...(includedInReport === undefined ? {} : { includedInReport }),
        updatedAt: new Date(),
      },
    })
    .returning();

  res.json({ plan: row.plan, includedInReport: row.includedInReport });
});

router.put("/projects/:id/report-inclusion", async (req, res): Promise<void> => {
  const id = parseProjectId(req.params.id);
  if (id == null) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  if (typeof req.body?.included !== "boolean") {
    res.status(400).json({ error: "Body must include included: boolean" });
    return;
  }

  const [project] = await db.select({ id: projectsTable.id }).from(projectsTable).where(eq(projectsTable.id, id));
  if (!project) {
    res.status(404).json({ error: "Project not found" });
    return;
  }

  const [existing] = await db
    .select()
    .from(projectPlansTable)
    .where(eq(projectPlansTable.projectId, id));

  if (!existing) {
    const [row] = await db
      .insert(projectPlansTable)
      .values({
        projectId: id,
        plan: {},
        includedInReport: req.body.included,
      })
      .returning();
    res.json({ includedInReport: row.includedInReport });
    return;
  }

  const [row] = await db
    .update(projectPlansTable)
    .set({ includedInReport: req.body.included, updatedAt: new Date() })
    .where(eq(projectPlansTable.projectId, id))
    .returning();

  res.json({ includedInReport: row.includedInReport });
});

export default router;
