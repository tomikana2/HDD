import { pgTable, text, serial, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { projectsTable } from "./projects";

export const researchQuestionsTable = pgTable("research_questions", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").notNull().references(() => projectsTable.id, { onDelete: "cascade" }),
  parentRqId: integer("parent_rq_id"),
  code: text("code"),
  title: text("title").notNull(),
  description: text("description"),
  priority: text("priority").notNull().default("medium"),
  status: text("status").notNull().default("open"),
  answerSummary: text("answer_summary"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertResearchQuestionSchema = createInsertSchema(researchQuestionsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertResearchQuestion = z.infer<typeof insertResearchQuestionSchema>;
export type ResearchQuestion = typeof researchQuestionsTable.$inferSelect;
