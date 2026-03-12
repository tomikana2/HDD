import { Router, type IRouter } from "express";
import { eq, count } from "drizzle-orm";
import { db, projectsTable, researchQuestionsTable, hypothesesTable, gapsTable, tasksTable, sourcesTable, reviewsTable, syncIssuesTable } from "@workspace/db";
import {
  CreateProjectBody,
  GetProjectParams,
  UpdateProjectParams,
  UpdateProjectBody,
  DeleteProjectParams,
  GetProjectDashboardParams,
  ListProjectsResponse,
  GetProjectResponse,
  UpdateProjectResponse,
  GetProjectDashboardResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/projects", async (_req, res): Promise<void> => {
  const projects = await db.select().from(projectsTable).orderBy(projectsTable.createdAt);
  res.json(ListProjectsResponse.parse(projects));
});

router.post("/projects", async (req, res): Promise<void> => {
  const parsed = CreateProjectBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [project] = await db.insert(projectsTable).values({
    ...parsed.data,
    phase: parsed.data.phase ?? "research",
    status: "active",
  }).returning();
  res.status(201).json(GetProjectResponse.parse(project));
});

router.get("/projects/:projectId", async (req, res): Promise<void> => {
  const params = GetProjectParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [project] = await db.select().from(projectsTable).where(eq(projectsTable.id, params.data.projectId));
  if (!project) {
    res.status(404).json({ error: "Project not found" });
    return;
  }
  res.json(GetProjectResponse.parse(project));
});

router.patch("/projects/:projectId", async (req, res): Promise<void> => {
  const params = UpdateProjectParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateProjectBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [project] = await db.update(projectsTable).set(parsed.data).where(eq(projectsTable.id, params.data.projectId)).returning();
  if (!project) {
    res.status(404).json({ error: "Project not found" });
    return;
  }
  res.json(UpdateProjectResponse.parse(project));
});

router.delete("/projects/:projectId", async (req, res): Promise<void> => {
  const params = DeleteProjectParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [project] = await db.delete(projectsTable).where(eq(projectsTable.id, params.data.projectId)).returning();
  if (!project) {
    res.status(404).json({ error: "Project not found" });
    return;
  }
  res.sendStatus(204);
});

router.get("/projects/:projectId/dashboard", async (req, res): Promise<void> => {
  const params = GetProjectDashboardParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const { projectId } = params.data;

  const [project] = await db.select().from(projectsTable).where(eq(projectsTable.id, projectId));
  if (!project) {
    res.status(404).json({ error: "Project not found" });
    return;
  }

  const [rqCount] = await db.select({ count: count() }).from(researchQuestionsTable)
    .where(eq(researchQuestionsTable.projectId, projectId));
  const [openRqCount] = await db.select({ count: count() }).from(researchQuestionsTable)
    .where(eq(researchQuestionsTable.projectId, projectId));

  const hypotheses = await db.select().from(hypothesesTable).where(eq(hypothesesTable.projectId, projectId));
  const validatedHypotheses = hypotheses.filter(h => h.status === "validated");

  const [gapCount] = await db.select({ count: count() }).from(gapsTable)
    .where(eq(gapsTable.projectId, projectId));
  const openGaps = await db.select().from(gapsTable).where(eq(gapsTable.projectId, projectId));

  const [taskCount] = await db.select({ count: count() }).from(tasksTable)
    .where(eq(tasksTable.projectId, projectId));

  const [sourceCount] = await db.select({ count: count() }).from(sourcesTable)
    .where(eq(sourcesTable.projectId, projectId));

  const [reviewCount] = await db.select({ count: count() }).from(reviewsTable)
    .where(eq(reviewsTable.projectId, projectId));

  const syncIssues = await db.select().from(syncIssuesTable)
    .where(eq(syncIssuesTable.projectId, projectId))
    .limit(10);

  const openSyncIssues = syncIssues.filter(s => s.status === "open");

  const dashboard = {
    project,
    counts: {
      openRq: rqCount?.count ?? 0,
      hypotheses: hypotheses.length,
      validatedHypotheses: validatedHypotheses.length,
      openGaps: openGaps.filter(g => g.status === "open").length,
      openTasks: taskCount?.count ?? 0,
      driftAlerts: openSyncIssues.length,
      sources: sourceCount?.count ?? 0,
      reviews: reviewCount?.count ?? 0,
    },
    driftAlerts: openSyncIssues.slice(0, 5),
    recentActivity: [] as { id: number; type: string; description: string; createdAt: Date }[],
  };

  res.json(GetProjectDashboardResponse.parse(dashboard));
});

export default router;
