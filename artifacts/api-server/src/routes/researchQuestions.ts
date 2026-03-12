import { Router, type IRouter } from "express";
import { eq, and } from "drizzle-orm";
import { db, researchQuestionsTable } from "@workspace/db";
import {
  ListResearchQuestionsParams,
  CreateResearchQuestionParams,
  CreateResearchQuestionBody,
  GetResearchQuestionParams,
  UpdateResearchQuestionParams,
  UpdateResearchQuestionBody,
  DeleteResearchQuestionParams,
  ListResearchQuestionsResponse,
  GetResearchQuestionResponse,
  UpdateResearchQuestionResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/projects/:projectId/research-questions", async (req, res): Promise<void> => {
  const params = ListResearchQuestionsParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const items = await db.select().from(researchQuestionsTable)
    .where(eq(researchQuestionsTable.projectId, params.data.projectId))
    .orderBy(researchQuestionsTable.createdAt);
  res.json(ListResearchQuestionsResponse.parse(items));
});

router.post("/projects/:projectId/research-questions", async (req, res): Promise<void> => {
  const params = CreateResearchQuestionParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = CreateResearchQuestionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [item] = await db.insert(researchQuestionsTable).values({
    ...parsed.data,
    projectId: params.data.projectId,
    priority: parsed.data.priority ?? "medium",
    status: "open",
  }).returning();
  res.status(201).json(GetResearchQuestionResponse.parse(item));
});

router.get("/projects/:projectId/research-questions/:rqId", async (req, res): Promise<void> => {
  const params = GetResearchQuestionParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [item] = await db.select().from(researchQuestionsTable)
    .where(and(eq(researchQuestionsTable.id, params.data.rqId), eq(researchQuestionsTable.projectId, params.data.projectId)));
  if (!item) {
    res.status(404).json({ error: "Research question not found" });
    return;
  }
  res.json(GetResearchQuestionResponse.parse(item));
});

router.patch("/projects/:projectId/research-questions/:rqId", async (req, res): Promise<void> => {
  const params = UpdateResearchQuestionParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateResearchQuestionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [item] = await db.update(researchQuestionsTable).set(parsed.data)
    .where(and(eq(researchQuestionsTable.id, params.data.rqId), eq(researchQuestionsTable.projectId, params.data.projectId)))
    .returning();
  if (!item) {
    res.status(404).json({ error: "Research question not found" });
    return;
  }
  res.json(UpdateResearchQuestionResponse.parse(item));
});

router.delete("/projects/:projectId/research-questions/:rqId", async (req, res): Promise<void> => {
  const params = DeleteResearchQuestionParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [item] = await db.delete(researchQuestionsTable)
    .where(and(eq(researchQuestionsTable.id, params.data.rqId), eq(researchQuestionsTable.projectId, params.data.projectId)))
    .returning();
  if (!item) {
    res.status(404).json({ error: "Research question not found" });
    return;
  }
  res.sendStatus(204);
});

export default router;
