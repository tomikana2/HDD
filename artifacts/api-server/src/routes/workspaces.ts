import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, workspacesTable, projectsTable } from "@workspace/db";
import {
  CreateWorkspaceBody,
  GetWorkspaceParams,
  ListWorkspacesResponse,
  GetWorkspaceResponse,
  ListWorkspaceProjectsParams,
  ListWorkspaceProjectsResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/workspaces", async (_req, res): Promise<void> => {
  const workspaces = await db.select().from(workspacesTable).orderBy(workspacesTable.createdAt);
  res.json(ListWorkspacesResponse.parse(workspaces));
});

router.post("/workspaces", async (req, res): Promise<void> => {
  const parsed = CreateWorkspaceBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [workspace] = await db.insert(workspacesTable).values(parsed.data).returning();
  res.status(201).json(GetWorkspaceResponse.parse(workspace));
});

router.get("/workspaces/:workspaceId", async (req, res): Promise<void> => {
  const params = GetWorkspaceParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [workspace] = await db.select().from(workspacesTable).where(eq(workspacesTable.id, params.data.workspaceId));
  if (!workspace) {
    res.status(404).json({ error: "Workspace not found" });
    return;
  }
  res.json(GetWorkspaceResponse.parse(workspace));
});

router.get("/workspaces/:workspaceId/projects", async (req, res): Promise<void> => {
  const params = ListWorkspaceProjectsParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const projects = await db.select().from(projectsTable)
    .where(eq(projectsTable.workspaceId, params.data.workspaceId))
    .orderBy(projectsTable.createdAt);
  res.json(ListWorkspaceProjectsResponse.parse(projects));
});

export default router;
