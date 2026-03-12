import { pgTable, text, serial, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { projectsTable } from "./projects";
import { tasksTable } from "./gaps";

export const interviewsTable = pgTable("interviews", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").notNull().references(() => projectsTable.id, { onDelete: "cascade" }),
  taskId: integer("task_id").references(() => tasksTable.id, { onDelete: "set null" }),
  title: text("title").notNull(),
  objective: text("objective"),
  intervieweeName: text("interviewee_name"),
  intervieweeRole: text("interviewee_role"),
  scheduledAt: timestamp("scheduled_at", { withTimezone: true }),
  conductedAt: timestamp("conducted_at", { withTimezone: true }),
  status: text("status").notNull().default("planned"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const interviewGuidesTable = pgTable("interview_guides", {
  id: serial("id").primaryKey(),
  interviewId: integer("interview_id").notNull().references(() => interviewsTable.id, { onDelete: "cascade" }),
  contentMd: text("content_md").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertInterviewSchema = createInsertSchema(interviewsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertInterview = z.infer<typeof insertInterviewSchema>;
export type Interview = typeof interviewsTable.$inferSelect;

export const insertInterviewGuideSchema = createInsertSchema(interviewGuidesTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertInterviewGuide = z.infer<typeof insertInterviewGuideSchema>;
export type InterviewGuide = typeof interviewGuidesTable.$inferSelect;
