import { Router, type IRouter } from "express";
import { eq, and } from "drizzle-orm";
import { db, interviewsTable, interviewGuidesTable } from "@workspace/db";
import {
  ListInterviewsParams,
  CreateInterviewParams,
  CreateInterviewBody,
  GetInterviewParams,
  UpdateInterviewParams,
  UpdateInterviewBody,
  UpsertInterviewGuideParams,
  UpsertInterviewGuideBody,
  ListInterviewsResponse,
  GetInterviewResponse,
  UpdateInterviewResponse,
  UpsertInterviewGuideResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/projects/:projectId/interviews", async (req, res): Promise<void> => {
  const params = ListInterviewsParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const items = await db.select().from(interviewsTable)
    .where(eq(interviewsTable.projectId, params.data.projectId))
    .orderBy(interviewsTable.createdAt);
  res.json(ListInterviewsResponse.parse(items));
});

router.post("/projects/:projectId/interviews", async (req, res): Promise<void> => {
  const params = CreateInterviewParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = CreateInterviewBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [item] = await db.insert(interviewsTable).values({
    ...parsed.data,
    projectId: params.data.projectId,
  }).returning();
  res.status(201).json(UpdateInterviewResponse.parse(item));
});

router.get("/projects/:projectId/interviews/:interviewId", async (req, res): Promise<void> => {
  const params = GetInterviewParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [interview] = await db.select().from(interviewsTable)
    .where(and(eq(interviewsTable.id, params.data.interviewId), eq(interviewsTable.projectId, params.data.projectId)));
  if (!interview) {
    res.status(404).json({ error: "Interview not found" });
    return;
  }
  const [guide] = await db.select().from(interviewGuidesTable)
    .where(eq(interviewGuidesTable.interviewId, interview.id));
  res.json(GetInterviewResponse.parse({ ...interview, guide: guide ?? null }));
});

router.patch("/projects/:projectId/interviews/:interviewId", async (req, res): Promise<void> => {
  const params = UpdateInterviewParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateInterviewBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [item] = await db.update(interviewsTable).set(parsed.data)
    .where(and(eq(interviewsTable.id, params.data.interviewId), eq(interviewsTable.projectId, params.data.projectId)))
    .returning();
  if (!item) {
    res.status(404).json({ error: "Interview not found" });
    return;
  }
  res.json(UpdateInterviewResponse.parse(item));
});

router.put("/projects/:projectId/interviews/:interviewId/guide", async (req, res): Promise<void> => {
  const params = UpsertInterviewGuideParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpsertInterviewGuideBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [existing] = await db.select().from(interviewGuidesTable)
    .where(eq(interviewGuidesTable.interviewId, params.data.interviewId));

  let guide;
  if (existing) {
    [guide] = await db.update(interviewGuidesTable).set(parsed.data)
      .where(eq(interviewGuidesTable.interviewId, params.data.interviewId))
      .returning();
  } else {
    [guide] = await db.insert(interviewGuidesTable).values({
      ...parsed.data,
      interviewId: params.data.interviewId,
    }).returning();
  }

  res.json(UpsertInterviewGuideResponse.parse(guide));
});

export default router;
