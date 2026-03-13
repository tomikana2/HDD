import { pgTable, text, serial, integer, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { projectsTable } from "./projects";

export const changeLogTable = pgTable("change_log", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").notNull().references(() => projectsTable.id, { onDelete: "cascade" }),
  objectType: text("object_type").notNull(),
  objectId: integer("object_id").notNull(),
  summary: text("summary").notNull(),
  reason: text("reason"),
  snapshot: jsonb("snapshot"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertChangeLogSchema = createInsertSchema(changeLogTable).omit({ id: true, createdAt: true });
export type InsertChangeLog = z.infer<typeof insertChangeLogSchema>;
export type ChangeLog = typeof changeLogTable.$inferSelect;
