import { pgTable, text, serial, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { projectsTable } from "./projects";

export const artifactLinksTable = pgTable("artifact_links", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").notNull().references(() => projectsTable.id, { onDelete: "cascade" }),
  fromObjectType: text("from_object_type").notNull(),
  fromObjectId: integer("from_object_id").notNull(),
  linkType: text("link_type").notNull(),
  toObjectType: text("to_object_type").notNull(),
  toObjectId: integer("to_object_id").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const syncIssuesTable = pgTable("sync_issues", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").notNull().references(() => projectsTable.id, { onDelete: "cascade" }),
  sourceObjectType: text("source_object_type").notNull(),
  sourceObjectId: integer("source_object_id").notNull(),
  affectedObjectType: text("affected_object_type").notNull(),
  affectedObjectId: integer("affected_object_id").notNull(),
  issueType: text("issue_type").notNull().default("drift"),
  status: text("status").notNull().default("open"),
  summary: text("summary").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  resolvedAt: timestamp("resolved_at", { withTimezone: true }),
});

export const insertArtifactLinkSchema = createInsertSchema(artifactLinksTable).omit({ id: true, createdAt: true });
export type InsertArtifactLink = z.infer<typeof insertArtifactLinkSchema>;
export type ArtifactLink = typeof artifactLinksTable.$inferSelect;

export const insertSyncIssueSchema = createInsertSchema(syncIssuesTable).omit({ id: true, createdAt: true });
export type InsertSyncIssue = z.infer<typeof insertSyncIssueSchema>;
export type SyncIssue = typeof syncIssuesTable.$inferSelect;
