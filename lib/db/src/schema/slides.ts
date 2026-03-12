import { pgTable, text, serial, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { projectsTable } from "./projects";

export const slideDecksTable = pgTable("slide_decks", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").notNull().references(() => projectsTable.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  description: text("description"),
  status: text("status").notNull().default("draft"),
  themeName: text("theme_name"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const slidesTable = pgTable("slides", {
  id: serial("id").primaryKey(),
  deckId: integer("deck_id").notNull().references(() => slideDecksTable.id, { onDelete: "cascade" }),
  slideNo: integer("slide_no").notNull(),
  title: text("title"),
  takeaway: text("takeaway"),
  layoutType: text("layout_type").notNull().default("one_column"),
  bodyContent: text("body_content"),
  speakerNotes: text("speaker_notes"),
  syncState: text("sync_state").notNull().default("synced"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertSlideDeckSchema = createInsertSchema(slideDecksTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertSlideDeck = z.infer<typeof insertSlideDeckSchema>;
export type SlideDeck = typeof slideDecksTable.$inferSelect;

export const insertSlideSchema = createInsertSchema(slidesTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertSlide = z.infer<typeof insertSlideSchema>;
export type Slide = typeof slidesTable.$inferSelect;
