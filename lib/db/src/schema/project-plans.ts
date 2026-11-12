import { pgTable, integer, boolean, timestamp, jsonb } from "drizzle-orm/pg-core";
import { projectsTable } from "./projects";

/** Full budget plan blob (equipment, travel, shipping, labour, invoice toggles). */
export const projectPlansTable = pgTable("project_plans", {
  projectId: integer("project_id")
    .primaryKey()
    .references(() => projectsTable.id, { onDelete: "cascade" }),
  plan: jsonb("plan").$type<Record<string, unknown>>().notNull(),
  includedInReport: boolean("included_in_report").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

export type ProjectPlanRow = typeof projectPlansTable.$inferSelect;
