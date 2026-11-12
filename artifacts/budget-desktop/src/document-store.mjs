import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import initSqlJs from "sql.js";

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));

function locateWasm(file) {
  const candidates = [
    path.join(process.resourcesPath || "", "sqljs", file),
    path.join(process.resourcesPath || "", "dist", file),
    path.join(__dirname, "..", "node_modules", "sql.js", "dist", file),
    path.join(__dirname, "..", "..", "..", "node_modules", "sql.js", "dist", file),
  ];
  try {
    candidates.push(path.join(path.dirname(require.resolve("sql.js/package.json")), "dist", file));
  } catch {
    // ignore
  }
  for (const candidate of candidates) {
    if (candidate && fs.existsSync(candidate)) return candidate;
  }
  return file;
}

const SCHEMA = `
CREATE TABLE IF NOT EXISTS meta (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS projects (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  project_status TEXT NOT NULL DEFAULT 'Active',
  contracted_customer TEXT NOT NULL,
  end_customer TEXT,
  total_funding INTEGER,
  cost_share_amount INTEGER,
  project_duration INTEGER,
  description TEXT,
  department_name TEXT,
  lead_researcher TEXT,
  notes TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS project_plans (
  project_id INTEGER PRIMARY KEY,
  plan TEXT NOT NULL,
  included_in_report INTEGER NOT NULL DEFAULT 1,
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
);
`;

function nowIso() {
  return new Date().toISOString();
}

function rowToProject(row) {
  return {
    id: row.id,
    name: row.name,
    project_status: row.project_status,
    contracted_customer: row.contracted_customer,
    end_customer: row.end_customer,
    total_funding: row.total_funding,
    cost_share_amount: row.cost_share_amount,
    project_duration: row.project_duration,
    description: row.description,
    department_name: row.department_name,
    lead_researcher: row.lead_researcher,
    notes: row.notes,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export class DocumentStore {
  constructor() {
    this.SQL = null;
    this.db = null;
    this.filePath = null;
    this.dirty = false;
    this.untitled = true;
  }

  async init() {
    this.SQL = await initSqlJs({ locateFile: locateWasm });
    this.newDocument();
  }

  markDirty() {
    this.dirty = true;
  }

  clearDirty() {
    this.dirty = false;
  }

  getState() {
    return {
      filePath: this.filePath,
      dirty: this.dirty,
      untitled: this.untitled,
      title: this.untitled
        ? "Untitled"
        : path.basename(this.filePath || "Untitled", ".budgetplan"),
    };
  }

  _exec(sql) {
    this.db.run(sql);
  }

  _prepare(sql) {
    return this.db.prepare(sql);
  }

  _all(sql, params = []) {
    const stmt = this.db.prepare(sql);
    stmt.bind(params);
    const rows = [];
    while (stmt.step()) rows.push(stmt.getAsObject());
    stmt.free();
    return rows;
  }

  _get(sql, params = []) {
    return this._all(sql, params)[0] ?? null;
  }

  _bootstrap() {
    this._exec(SCHEMA);
    this._exec(`INSERT OR REPLACE INTO meta (key, value) VALUES ('format', 'budgetplan')`);
    this._exec(`INSERT OR REPLACE INTO meta (key, value) VALUES ('version', '1')`);
  }

  newDocument() {
    if (this.db) this.db.close();
    this.db = new this.SQL.Database();
    this._bootstrap();
    this.filePath = null;
    this.untitled = true;
    this.dirty = false;
  }

  openFile(filePath) {
    const bytes = fs.readFileSync(filePath);
    if (this.db) this.db.close();
    this.db = new this.SQL.Database(new Uint8Array(bytes));
    this._bootstrap();
    this.filePath = filePath;
    this.untitled = false;
    this.dirty = false;
  }

  saveTo(filePath) {
    const data = this.db.export();
    fs.writeFileSync(filePath, Buffer.from(data));
    this.filePath = filePath;
    this.untitled = false;
    this.dirty = false;
  }

  save() {
    if (!this.filePath) throw new Error("No file path; use Save As");
    this.saveTo(this.filePath);
  }

  listProjects() {
    return this._all(`SELECT * FROM projects ORDER BY created_at ASC`).map(rowToProject);
  }

  getProject(id) {
    const row = this._get(`SELECT * FROM projects WHERE id = ?`, [id]);
    return row ? rowToProject(row) : null;
  }

  createProject(body) {
    const created = nowIso();
    this._exec(`
      INSERT INTO projects (
        name, project_status, contracted_customer, end_customer,
        total_funding, cost_share_amount, project_duration, description,
        department_name, lead_researcher, notes, created_at, updated_at
      ) VALUES (
        '${esc(body.name)}',
        '${esc(body.project_status || "Active")}',
        '${esc(body.contracted_customer)}',
        ${body.end_customer == null ? "NULL" : `'${esc(body.end_customer)}'`},
        ${numOrNull(body.total_funding)},
        ${numOrNull(body.cost_share_amount)},
        ${numOrNull(body.project_duration)},
        ${body.description == null ? "NULL" : `'${esc(body.description)}'`},
        ${body.department_name == null ? "NULL" : `'${esc(body.department_name)}'`},
        ${body.lead_researcher == null ? "NULL" : `'${esc(body.lead_researcher)}'`},
        ${body.notes == null ? "NULL" : `'${esc(body.notes)}'`},
        '${created}',
        '${created}'
      )
    `);
    const id = this.db.exec("SELECT last_insert_rowid() as id")[0].values[0][0];
    this.markDirty();
    return this.getProject(id);
  }

  getPlans() {
    const rows = this._all(`SELECT project_id, plan, included_in_report FROM project_plans`);
    const plans = {};
    const inclusion = {};
    for (const row of rows) {
      const key = String(row.project_id);
      try {
        plans[key] = JSON.parse(row.plan);
      } catch {
        plans[key] = {};
      }
      inclusion[key] = row.included_in_report !== 0;
    }
    return { plans, inclusion };
  }

  putPlan(projectId, plan, includedInReport) {
    const project = this.getProject(projectId);
    if (!project) return null;
    const existing = this._get(`SELECT included_in_report FROM project_plans WHERE project_id = ?`, [projectId]);
    const included =
      typeof includedInReport === "boolean"
        ? includedInReport
          ? 1
          : 0
        : existing
          ? existing.included_in_report
          : 1;
    const planJson = esc(JSON.stringify(plan));
    this._exec(`
      INSERT INTO project_plans (project_id, plan, included_in_report)
      VALUES (${projectId}, '${planJson}', ${included})
      ON CONFLICT(project_id) DO UPDATE SET
        plan = excluded.plan,
        included_in_report = excluded.included_in_report
    `);
    this.markDirty();
    return {
      plan,
      includedInReport: included === 1,
    };
  }

  putInclusion(projectId, included) {
    const project = this.getProject(projectId);
    if (!project) return null;
    const existing = this._get(`SELECT plan FROM project_plans WHERE project_id = ?`, [projectId]);
    if (!existing) {
      this._exec(`
        INSERT INTO project_plans (project_id, plan, included_in_report)
        VALUES (${projectId}, '{}', ${included ? 1 : 0})
      `);
    } else {
      this._exec(`
        UPDATE project_plans SET included_in_report = ${included ? 1 : 0}
        WHERE project_id = ${projectId}
      `);
    }
    this.markDirty();
    return { includedInReport: included };
  }
}

function esc(value) {
  return String(value ?? "").replace(/'/g, "''");
}

function numOrNull(value) {
  if (value === null || value === undefined || value === "") return "NULL";
  const n = Number(value);
  return Number.isFinite(n) ? String(n) : "NULL";
}

export async function createDocumentStore() {
  const store = new DocumentStore();
  await store.init();
  return store;
}
