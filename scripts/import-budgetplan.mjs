#!/usr/bin/env node
/**
 * Import one or more offline desktop `.budgetplan` files into PostgreSQL.
 *
 * Usage:
 *   DATABASE_URL="postgresql://..." pnpm import:budgetplan path/to/file.budgetplan
 *   pnpm import:budgetplan --dry-run path/to/file.budgetplan
 */
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { createDocumentStore } from "../artifacts/budget-desktop/src/document-store.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbRequire = createRequire(path.resolve(__dirname, "../lib/db/package.json"));
const { Client } = dbRequire("pg");

function parseArgs(argv) {
  let dryRun = false;
  const files = [];
  for (const arg of argv) {
    if (arg === "--dry-run") {
      dryRun = true;
    } else if (arg === "-h" || arg === "--help") {
      printUsage();
      process.exit(0);
    } else if (arg.startsWith("-")) {
      console.error(`Unknown option: ${arg}`);
      printUsage();
      process.exit(1);
    } else {
      files.push(path.resolve(arg));
    }
  }
  return { dryRun, files };
}

function printUsage() {
  console.log(`Usage:
  DATABASE_URL="postgresql://..." pnpm import:budgetplan <file.budgetplan> [more.budgetplan ...]
  pnpm import:budgetplan --dry-run <file.budgetplan>`);
}

async function readBudgetPlanFile(filePath) {
  if (!fs.existsSync(filePath)) {
    throw new Error(`File not found: ${filePath}`);
  }
  const store = await createDocumentStore();
  store.openFile(filePath);
  const projects = store.listProjects();
  const { plans, inclusion } = store.getPlans();
  return { filePath, projects, plans, inclusion };
}

async function main() {
  const { dryRun, files } = parseArgs(process.argv.slice(2));
  if (files.length === 0) {
    printUsage();
    process.exit(1);
  }

  const bundles = [];
  for (const file of files) {
    bundles.push(await readBudgetPlanFile(file));
  }

  if (dryRun) {
    for (const bundle of bundles) {
      console.log(`File: ${bundle.filePath}`);
      if (bundle.projects.length === 0) {
        console.log("  (no projects)");
        continue;
      }
      for (const p of bundle.projects) {
        const key = String(p.id);
        const hasPlan = bundle.plans[key] !== undefined;
        const included = bundle.inclusion[key] !== false;
        console.log(
          `  - [${p.id}] ${p.name} (${p.project_status}) | customer: ${p.contracted_customer} | plan: ${hasPlan ? "yes" : "no"} | in report: ${included ? "yes" : "no"}`,
        );
      }
    }
    return;
  }

  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    console.error("DATABASE_URL environment variable is required (or pass --dry-run to preview).");
    process.exit(1);
  }

  const client = new Client({ connectionString: databaseUrl });
  await client.connect();

  try {
    await client.query("BEGIN");
    let importedProjects = 0;
    let importedPlans = 0;

    for (const bundle of bundles) {
      console.log(`Importing ${bundle.filePath}...`);
      for (const p of bundle.projects) {
        const createdAt = p.created_at ? new Date(p.created_at) : new Date();
        const updatedAt = p.updated_at ? new Date(p.updated_at) : createdAt;

        const res = await client.query(
          `INSERT INTO projects (
            name, project_status, contracted_customer, end_customer,
            total_funding, cost_share_amount, project_duration, description,
            department_name, lead_researcher, notes, created_at, updated_at
          ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
          RETURNING id`,
          [
            p.name,
            p.project_status || "Active",
            p.contracted_customer,
            p.end_customer ?? null,
            p.total_funding ?? null,
            p.cost_share_amount ?? null,
            p.project_duration ?? null,
            p.description ?? null,
            p.department_name ?? null,
            p.lead_researcher ?? null,
            p.notes ?? null,
            createdAt,
            updatedAt,
          ],
        );

        const newId = res.rows[0].id;
        importedProjects += 1;

        const oldKey = String(p.id);
        const planObj = bundle.plans[oldKey];
        const included = bundle.inclusion[oldKey] !== false;

        if (planObj !== undefined || bundle.inclusion[oldKey] !== undefined) {
          await client.query(
            `INSERT INTO project_plans (project_id, plan, included_in_report, created_at, updated_at)
             VALUES ($1, $2::jsonb, $3, $4, $5)`,
            [newId, JSON.stringify(planObj ?? {}), included, createdAt, updatedAt],
          );
          importedPlans += 1;
        }

        console.log(`  + Imported "${p.name}" (old id ${p.id} -> new id ${newId})`);
      }
    }

    await client.query("COMMIT");
    console.log(`Done. Imported ${importedProjects} project(s) and ${importedPlans} plan(s).`);
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  console.error("Import failed:", err.message || err);
  process.exit(1);
});
