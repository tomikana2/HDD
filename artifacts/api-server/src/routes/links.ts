import { Router, type IRouter } from "express";
import { eq, and } from "drizzle-orm";
import { db, artifactLinksTable, syncIssuesTable } from "@workspace/db";
import {
  ListArtifactLinksParams,
  ListArtifactLinksQueryParams,
  CreateArtifactLinkParams,
  CreateArtifactLinkBody,
  DeleteArtifactLinkParams,
  ListSyncIssuesParams,
  UpdateSyncIssueParams,
  UpdateSyncIssueBody,
  ListArtifactLinksResponse,
  ListSyncIssuesResponse,
  UpdateSyncIssueResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/projects/:projectId/links", async (req, res): Promise<void> => {
  const params = ListArtifactLinksParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const query = ListArtifactLinksQueryParams.safeParse(req.query);
  
  let items = await db.select().from(artifactLinksTable)
    .where(eq(artifactLinksTable.projectId, params.data.projectId))
    .orderBy(artifactLinksTable.createdAt);

  if (query.success) {
    if (query.data.fromObjectType) {
      items = items.filter(l => l.fromObjectType === query.data.fromObjectType);
    }
    if (query.data.fromObjectId) {
      items = items.filter(l => l.fromObjectId === query.data.fromObjectId);
    }
    if (query.data.toObjectType) {
      items = items.filter(l => l.toObjectType === query.data.toObjectType);
    }
    if (query.data.toObjectId) {
      items = items.filter(l => l.toObjectId === query.data.toObjectId);
    }
  }

  res.json(ListArtifactLinksResponse.parse(items));
});

router.post("/projects/:projectId/links", async (req, res): Promise<void> => {
  const params = CreateArtifactLinkParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = CreateArtifactLinkBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [item] = await db.insert(artifactLinksTable).values({
    ...parsed.data,
    projectId: params.data.projectId,
  }).returning();
  res.status(201).json(item);
});

router.delete("/projects/:projectId/links/:linkId", async (req, res): Promise<void> => {
  const params = DeleteArtifactLinkParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [item] = await db.delete(artifactLinksTable)
    .where(and(eq(artifactLinksTable.id, params.data.linkId), eq(artifactLinksTable.projectId, params.data.projectId)))
    .returning();
  if (!item) {
    res.status(404).json({ error: "Link not found" });
    return;
  }
  res.sendStatus(204);
});

// Sync issues
router.get("/projects/:projectId/sync-issues", async (req, res): Promise<void> => {
  const params = ListSyncIssuesParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const items = await db.select().from(syncIssuesTable)
    .where(eq(syncIssuesTable.projectId, params.data.projectId))
    .orderBy(syncIssuesTable.createdAt);
  res.json(ListSyncIssuesResponse.parse(items));
});

router.patch("/projects/:projectId/sync-issues/:issueId", async (req, res): Promise<void> => {
  const params = UpdateSyncIssueParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateSyncIssueBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const updateData: Record<string, unknown> = { ...parsed.data };
  if (parsed.data.status === "resolved") {
    updateData.resolvedAt = new Date();
  }
  const [item] = await db.update(syncIssuesTable).set(updateData)
    .where(and(eq(syncIssuesTable.id, params.data.issueId), eq(syncIssuesTable.projectId, params.data.projectId)))
    .returning();
  if (!item) {
    res.status(404).json({ error: "Sync issue not found" });
    return;
  }
  res.json(UpdateSyncIssueResponse.parse(item));
});

export default router;
