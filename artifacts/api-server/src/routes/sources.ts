import { Router, type IRouter } from "express";
import { eq, and } from "drizzle-orm";
import { db, sourcesTable, extractsTable } from "@workspace/db";
import {
  ListSourcesParams,
  CreateSourceParams,
  CreateSourceBody,
  GetSourceParams,
  UpdateSourceParams,
  UpdateSourceBody,
  DeleteSourceParams,
  ListExtractsParams,
  CreateExtractParams,
  CreateExtractBody,
  UpdateExtractParams,
  UpdateExtractBody,
  DeleteExtractParams,
  ListSourcesResponse,
  GetSourceResponse,
  UpdateSourceResponse,
  ListExtractsResponse,
  UpdateExtractResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/projects/:projectId/sources", async (req, res): Promise<void> => {
  const params = ListSourcesParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const items = await db.select().from(sourcesTable)
    .where(eq(sourcesTable.projectId, params.data.projectId))
    .orderBy(sourcesTable.createdAt);
  res.json(ListSourcesResponse.parse(items));
});

router.post("/projects/:projectId/sources", async (req, res): Promise<void> => {
  const params = CreateSourceParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = CreateSourceBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [item] = await db.insert(sourcesTable).values({
    ...parsed.data,
    projectId: params.data.projectId,
    tags: parsed.data.tags ?? [],
  }).returning();
  res.status(201).json(GetSourceResponse.parse(item));
});

router.get("/projects/:projectId/sources/:sourceId", async (req, res): Promise<void> => {
  const params = GetSourceParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [item] = await db.select().from(sourcesTable)
    .where(and(eq(sourcesTable.id, params.data.sourceId), eq(sourcesTable.projectId, params.data.projectId)));
  if (!item) {
    res.status(404).json({ error: "Source not found" });
    return;
  }
  res.json(GetSourceResponse.parse(item));
});

router.patch("/projects/:projectId/sources/:sourceId", async (req, res): Promise<void> => {
  const params = UpdateSourceParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateSourceBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [item] = await db.update(sourcesTable).set(parsed.data)
    .where(and(eq(sourcesTable.id, params.data.sourceId), eq(sourcesTable.projectId, params.data.projectId)))
    .returning();
  if (!item) {
    res.status(404).json({ error: "Source not found" });
    return;
  }
  res.json(UpdateSourceResponse.parse(item));
});

router.delete("/projects/:projectId/sources/:sourceId", async (req, res): Promise<void> => {
  const params = DeleteSourceParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [item] = await db.delete(sourcesTable)
    .where(and(eq(sourcesTable.id, params.data.sourceId), eq(sourcesTable.projectId, params.data.projectId)))
    .returning();
  if (!item) {
    res.status(404).json({ error: "Source not found" });
    return;
  }
  res.sendStatus(204);
});

// Extracts
router.get("/projects/:projectId/extracts", async (req, res): Promise<void> => {
  const params = ListExtractsParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const items = await db.select().from(extractsTable)
    .where(eq(extractsTable.projectId, params.data.projectId))
    .orderBy(extractsTable.createdAt);
  res.json(ListExtractsResponse.parse(items));
});

router.post("/projects/:projectId/extracts", async (req, res): Promise<void> => {
  const params = CreateExtractParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = CreateExtractBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [item] = await db.insert(extractsTable).values({
    ...parsed.data,
    projectId: params.data.projectId,
  }).returning();
  res.status(201).json(UpdateExtractResponse.parse(item));
});

router.patch("/projects/:projectId/extracts/:extractId", async (req, res): Promise<void> => {
  const params = UpdateExtractParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateExtractBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [item] = await db.update(extractsTable).set(parsed.data)
    .where(and(eq(extractsTable.id, params.data.extractId), eq(extractsTable.projectId, params.data.projectId)))
    .returning();
  if (!item) {
    res.status(404).json({ error: "Extract not found" });
    return;
  }
  res.json(UpdateExtractResponse.parse(item));
});

router.delete("/projects/:projectId/extracts/:extractId", async (req, res): Promise<void> => {
  const params = DeleteExtractParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [item] = await db.delete(extractsTable)
    .where(and(eq(extractsTable.id, params.data.extractId), eq(extractsTable.projectId, params.data.projectId)))
    .returning();
  if (!item) {
    res.status(404).json({ error: "Extract not found" });
    return;
  }
  res.sendStatus(204);
});

export default router;
