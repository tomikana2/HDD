import { pgTable, text, serial, integer, timestamp, real } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { projectsTable } from "./projects";

export const hypothesesTable = pgTable("hypotheses", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").notNull().references(() => projectsTable.id, { onDelete: "cascade" }),
  code: text("code"),
  statement: text("statement").notNull(),
  rationale: text("rationale"),
  confidenceScore: real("confidence_score"),
  status: text("status").notNull().default("draft"),
  priority: text("priority").notNull().default("medium"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertHypothesisSchema = createInsertSchema(hypothesesTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertHypothesis = z.infer<typeof insertHypothesisSchema>;
export type Hypothesis = typeof hypothesesTable.$inferSelect;
