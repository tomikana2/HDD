import { pgTable, text, serial, integer, timestamp, real } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { projectsTable } from "./projects";
import { sourcesTable } from "./sources";

export const extractsTable = pgTable("extracts", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").notNull().references(() => projectsTable.id, { onDelete: "cascade" }),
  sourceId: integer("source_id").references(() => sourcesTable.id, { onDelete: "set null" }),
  extractType: text("extract_type").notNull().default("fact"),
  title: text("title"),
  content: text("content").notNull(),
  locationRef: text("location_ref"),
  confidence: real("confidence"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertExtractSchema = createInsertSchema(extractsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertExtract = z.infer<typeof insertExtractSchema>;
export type Extract = typeof extractsTable.$inferSelect;
