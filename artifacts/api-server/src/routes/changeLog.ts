import { Router, type IRouter } from "express";
import { eq, and, desc } from "drizzle-orm";
import { db, changeLogTable } from "@workspace/db";
import {
  ListChangeLogParams,
  ListChangeLogQueryParams,
  CreateChangeLogEntryParams,
  CreateChangeLogEntryBody,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/projects/:projectId/change-log", async (req, res): Promise<void> => {
  const params = ListChangeLogParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }

  const query = ListChangeLogQueryParams.safeParse(req.query);
  if (!query.success) { res.status(400).json({ error: query.error.message }); return; }

  const items = await db.select().from(changeLogTable)
    .where(and(
      eq(changeLogTable.projectId, params.data.projectId),
      eq(changeLogTable.objectType, query.data.objectType),
      eq(changeLogTable.objectId, query.data.objectId),
    ))
    .orderBy(desc(changeLogTable.createdAt));

  res.json(items);
});

router.post("/projects/:projectId/change-log", async (req, res): Promise<void> => {
  const params = CreateChangeLogEntryParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }

  const body = CreateChangeLogEntryBody.safeParse(req.body);
  if (!body.success) { res.status(400).json({ error: body.error.message }); return; }

  const [item] = await db.insert(changeLogTable).values({
    projectId: params.data.projectId,
    objectType: body.data.objectType,
    objectId: body.data.objectId,
    summary: body.data.summary,
    reason: body.data.reason ?? null,
    snapshot: body.data.snapshot ?? null,
  }).returning();

  res.status(201).json(item);
});

export default router;
