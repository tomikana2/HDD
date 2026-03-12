import { Router, type IRouter } from "express";
import { eq, and } from "drizzle-orm";
import { db, outlinesTable, outlineBlocksTable } from "@workspace/db";
import {
  ListOutlinesParams,
  CreateOutlineParams,
  CreateOutlineBody,
  GetOutlineParams,
  UpdateOutlineParams,
  UpdateOutlineBody,
  CreateOutlineBlockParams,
  CreateOutlineBlockBody,
  UpdateOutlineBlockParams,
  UpdateOutlineBlockBody,
  DeleteOutlineBlockParams,
  ListOutlinesResponse,
  GetOutlineResponse,
  UpdateOutlineResponse,
  UpdateOutlineBlockResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/projects/:projectId/outlines", async (req, res): Promise<void> => {
  const params = ListOutlinesParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const items = await db.select().from(outlinesTable)
    .where(eq(outlinesTable.projectId, params.data.projectId))
    .orderBy(outlinesTable.createdAt);
  res.json(ListOutlinesResponse.parse(items));
});

router.post("/projects/:projectId/outlines", async (req, res): Promise<void> => {
  const params = CreateOutlineParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = CreateOutlineBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [item] = await db.insert(outlinesTable).values({
    ...parsed.data,
    projectId: params.data.projectId,
  }).returning();
  res.status(201).json(GetOutlineResponse.parse({ ...item, blocks: [] }));
});

router.get("/projects/:projectId/outlines/:outlineId", async (req, res): Promise<void> => {
  const params = GetOutlineParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [outline] = await db.select().from(outlinesTable)
    .where(and(eq(outlinesTable.id, params.data.outlineId), eq(outlinesTable.projectId, params.data.projectId)));
  if (!outline) {
    res.status(404).json({ error: "Outline not found" });
    return;
  }
  const blocks = await db.select().from(outlineBlocksTable)
    .where(eq(outlineBlocksTable.outlineId, outline.id))
    .orderBy(outlineBlocksTable.sortOrder);
  res.json(GetOutlineResponse.parse({ ...outline, blocks }));
});

router.patch("/projects/:projectId/outlines/:outlineId", async (req, res): Promise<void> => {
  const params = UpdateOutlineParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateOutlineBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [item] = await db.update(outlinesTable).set(parsed.data)
    .where(and(eq(outlinesTable.id, params.data.outlineId), eq(outlinesTable.projectId, params.data.projectId)))
    .returning();
  if (!item) {
    res.status(404).json({ error: "Outline not found" });
    return;
  }
  res.json(UpdateOutlineResponse.parse(item));
});

router.post("/projects/:projectId/outlines/:outlineId/blocks", async (req, res): Promise<void> => {
  const params = CreateOutlineBlockParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = CreateOutlineBlockBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [item] = await db.insert(outlineBlocksTable).values({
    ...parsed.data,
    outlineId: params.data.outlineId,
  }).returning();
  res.status(201).json(UpdateOutlineBlockResponse.parse(item));
});

router.patch("/projects/:projectId/outlines/:outlineId/blocks/:blockId", async (req, res): Promise<void> => {
  const params = UpdateOutlineBlockParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateOutlineBlockBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [item] = await db.update(outlineBlocksTable).set(parsed.data)
    .where(eq(outlineBlocksTable.id, params.data.blockId))
    .returning();
  if (!item) {
    res.status(404).json({ error: "Block not found" });
    return;
  }
  res.json(UpdateOutlineBlockResponse.parse(item));
});

router.delete("/projects/:projectId/outlines/:outlineId/blocks/:blockId", async (req, res): Promise<void> => {
  const params = DeleteOutlineBlockParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [item] = await db.delete(outlineBlocksTable)
    .where(eq(outlineBlocksTable.id, params.data.blockId))
    .returning();
  if (!item) {
    res.status(404).json({ error: "Block not found" });
    return;
  }
  res.sendStatus(204);
});

export default router;
