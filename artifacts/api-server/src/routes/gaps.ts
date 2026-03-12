import { Router, type IRouter } from "express";
import { eq, and } from "drizzle-orm";
import { db, gapsTable, tasksTable } from "@workspace/db";
import {
  ListGapsParams,
  CreateGapParams,
  CreateGapBody,
  UpdateGapParams,
  UpdateGapBody,
  DeleteGapParams,
  ListTasksParams,
  CreateTaskParams,
  CreateTaskBody,
  UpdateTaskParams,
  UpdateTaskBody,
  DeleteTaskParams,
  ListGapsResponse,
  UpdateGapResponse,
  ListTasksResponse,
  UpdateTaskResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/projects/:projectId/gaps", async (req, res): Promise<void> => {
  const params = ListGapsParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const items = await db.select().from(gapsTable)
    .where(eq(gapsTable.projectId, params.data.projectId))
    .orderBy(gapsTable.createdAt);
  res.json(ListGapsResponse.parse(items));
});

router.post("/projects/:projectId/gaps", async (req, res): Promise<void> => {
  const params = CreateGapParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = CreateGapBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [item] = await db.insert(gapsTable).values({
    ...parsed.data,
    projectId: params.data.projectId,
  }).returning();
  res.status(201).json(UpdateGapResponse.parse(item));
});

router.patch("/projects/:projectId/gaps/:gapId", async (req, res): Promise<void> => {
  const params = UpdateGapParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateGapBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [item] = await db.update(gapsTable).set(parsed.data)
    .where(and(eq(gapsTable.id, params.data.gapId), eq(gapsTable.projectId, params.data.projectId)))
    .returning();
  if (!item) {
    res.status(404).json({ error: "Gap not found" });
    return;
  }
  res.json(UpdateGapResponse.parse(item));
});

router.delete("/projects/:projectId/gaps/:gapId", async (req, res): Promise<void> => {
  const params = DeleteGapParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [item] = await db.delete(gapsTable)
    .where(and(eq(gapsTable.id, params.data.gapId), eq(gapsTable.projectId, params.data.projectId)))
    .returning();
  if (!item) {
    res.status(404).json({ error: "Gap not found" });
    return;
  }
  res.sendStatus(204);
});

// Tasks
router.get("/projects/:projectId/tasks", async (req, res): Promise<void> => {
  const params = ListTasksParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const items = await db.select().from(tasksTable)
    .where(eq(tasksTable.projectId, params.data.projectId))
    .orderBy(tasksTable.createdAt);
  res.json(ListTasksResponse.parse(items));
});

router.post("/projects/:projectId/tasks", async (req, res): Promise<void> => {
  const params = CreateTaskParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = CreateTaskBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [item] = await db.insert(tasksTable).values({
    ...parsed.data,
    projectId: params.data.projectId,
    priority: parsed.data.priority ?? "medium",
  }).returning();
  res.status(201).json(UpdateTaskResponse.parse(item));
});

router.patch("/projects/:projectId/tasks/:taskId", async (req, res): Promise<void> => {
  const params = UpdateTaskParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateTaskBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [item] = await db.update(tasksTable).set(parsed.data)
    .where(and(eq(tasksTable.id, params.data.taskId), eq(tasksTable.projectId, params.data.projectId)))
    .returning();
  if (!item) {
    res.status(404).json({ error: "Task not found" });
    return;
  }
  res.json(UpdateTaskResponse.parse(item));
});

router.delete("/projects/:projectId/tasks/:taskId", async (req, res): Promise<void> => {
  const params = DeleteTaskParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [item] = await db.delete(tasksTable)
    .where(and(eq(tasksTable.id, params.data.taskId), eq(tasksTable.projectId, params.data.projectId)))
    .returning();
  if (!item) {
    res.status(404).json({ error: "Task not found" });
    return;
  }
  res.sendStatus(204);
});

export default router;
