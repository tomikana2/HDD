import { pgTable, text, serial, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { projectsTable } from "./projects";

export const reviewsTable = pgTable("reviews", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").notNull().references(() => projectsTable.id, { onDelete: "cascade" }),
  reviewType: text("review_type").notNull().default("general"),
  title: text("title").notNull(),
  description: text("description"),
  status: text("status").notNull().default("open"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const reviewCommentsTable = pgTable("review_comments", {
  id: serial("id").primaryKey(),
  reviewId: integer("review_id").notNull().references(() => reviewsTable.id, { onDelete: "cascade" }),
  targetObjectType: text("target_object_type"),
  targetObjectId: integer("target_object_id"),
  category: text("category").notNull(),
  severity: text("severity").notNull().default("medium"),
  commentText: text("comment_text").notNull(),
  status: text("status").notNull().default("open"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const decisionsTable = pgTable("decisions", {
  id: serial("id").primaryKey(),
  reviewCommentId: integer("review_comment_id").notNull().references(() => reviewCommentsTable.id, { onDelete: "cascade" }),
  decisionType: text("decision_type").notNull(),
  rationale: text("rationale"),
  applyScope: text("apply_scope"),
  impactSummary: text("impact_summary"),
  decidedAt: timestamp("decided_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertReviewSchema = createInsertSchema(reviewsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertReview = z.infer<typeof insertReviewSchema>;
export type Review = typeof reviewsTable.$inferSelect;

export const insertReviewCommentSchema = createInsertSchema(reviewCommentsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertReviewComment = z.infer<typeof insertReviewCommentSchema>;
export type ReviewComment = typeof reviewCommentsTable.$inferSelect;

export const insertDecisionSchema = createInsertSchema(decisionsTable).omit({ id: true, decidedAt: true });
export type InsertDecision = z.infer<typeof insertDecisionSchema>;
export type Decision = typeof decisionsTable.$inferSelect;
