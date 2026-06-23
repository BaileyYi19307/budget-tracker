import { pgTable, text, serial, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const projectsTable = pgTable("projects", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  project_status: text("project_status").notNull().default("Active"),
  contracted_customer: text("contracted_customer").notNull(),
  end_customer: text("end_customer"),
  total_funding: integer("total_funding"),
  cost_share_amount: integer("cost_share_amount"),
  project_duration: integer("project_duration"),
  description: text("description"),
  department_name: text("department_name"),
  lead_researcher: text("lead_researcher"),
  notes: text("notes"),
  created_at: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updated_at: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertProjectSchema = createInsertSchema(projectsTable).omit({
  id: true,
  created_at: true,
  updated_at: true,
});

export type InsertProject = z.infer<typeof insertProjectSchema>;
export type Project = typeof projectsTable.$inferSelect;
