import { Router, type IRouter } from "express";
import { eq, and } from "drizzle-orm";
import { db, hypothesesTable } from "@workspace/db";
import {
  ListHypothesesParams,
  CreateHypothesisParams,
  CreateHypothesisBody,
  GetHypothesisParams,
  UpdateHypothesisParams,
  UpdateHypothesisBody,
  DeleteHypothesisParams,
  ListHypothesesResponse,
  GetHypothesisResponse,
  UpdateHypothesisResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/projects/:projectId/hypotheses", async (req, res): Promise<void> => {
  const params = ListHypothesesParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const items = await db.select().from(hypothesesTable)
    .where(eq(hypothesesTable.projectId, params.data.projectId))
    .orderBy(hypothesesTable.createdAt);
  res.json(ListHypothesesResponse.parse(items));
});

router.post("/projects/:projectId/hypotheses", async (req, res): Promise<void> => {
  const params = CreateHypothesisParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = CreateHypothesisBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [item] = await db.insert(hypothesesTable).values({
    ...parsed.data,
    projectId: params.data.projectId,
    status: parsed.data.status ?? "draft",
    priority: parsed.data.priority ?? "medium",
  }).returning();
  res.status(201).json(GetHypothesisResponse.parse(item));
});

router.get("/projects/:projectId/hypotheses/:hypothesisId", async (req, res): Promise<void> => {
  const params = GetHypothesisParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [item] = await db.select().from(hypothesesTable)
    .where(and(eq(hypothesesTable.id, params.data.hypothesisId), eq(hypothesesTable.projectId, params.data.projectId)));
  if (!item) {
    res.status(404).json({ error: "Hypothesis not found" });
    return;
  }
  res.json(GetHypothesisResponse.parse(item));
});

router.patch("/projects/:projectId/hypotheses/:hypothesisId", async (req, res): Promise<void> => {
  const params = UpdateHypothesisParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateHypothesisBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [item] = await db.update(hypothesesTable).set(parsed.data)
    .where(and(eq(hypothesesTable.id, params.data.hypothesisId), eq(hypothesesTable.projectId, params.data.projectId)))
    .returning();
  if (!item) {
    res.status(404).json({ error: "Hypothesis not found" });
    return;
  }
  res.json(UpdateHypothesisResponse.parse(item));
});

router.delete("/projects/:projectId/hypotheses/:hypothesisId", async (req, res): Promise<void> => {
  const params = DeleteHypothesisParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [item] = await db.delete(hypothesesTable)
    .where(and(eq(hypothesesTable.id, params.data.hypothesisId), eq(hypothesesTable.projectId, params.data.projectId)))
    .returning();
  if (!item) {
    res.status(404).json({ error: "Hypothesis not found" });
    return;
  }
  res.sendStatus(204);
});

export default router;
