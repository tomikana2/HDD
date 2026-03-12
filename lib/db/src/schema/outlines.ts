import { pgTable, text, serial, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { projectsTable } from "./projects";

export const outlinesTable = pgTable("outlines", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").notNull().references(() => projectsTable.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  description: text("description"),
  status: text("status").notNull().default("draft"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const outlineBlocksTable = pgTable("outline_blocks", {
  id: serial("id").primaryKey(),
  outlineId: integer("outline_id").notNull().references(() => outlinesTable.id, { onDelete: "cascade" }),
  parentBlockId: integer("parent_block_id"),
  blockType: text("block_type").notNull().default("section"),
  heading: text("heading"),
  keyMessage: text("key_message"),
  bodyMd: text("body_md"),
  sortOrder: integer("sort_order").notNull().default(0),
  evidenceStrength: text("evidence_strength").notNull().default("missing"),
  syncState: text("sync_state").notNull().default("synced"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertOutlineSchema = createInsertSchema(outlinesTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertOutline = z.infer<typeof insertOutlineSchema>;
export type Outline = typeof outlinesTable.$inferSelect;

export const insertOutlineBlockSchema = createInsertSchema(outlineBlocksTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertOutlineBlock = z.infer<typeof insertOutlineBlockSchema>;
export type OutlineBlock = typeof outlineBlocksTable.$inferSelect;
