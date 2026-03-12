import { Router, type IRouter } from "express";
import { eq, and } from "drizzle-orm";
import { db, reviewsTable, reviewCommentsTable, decisionsTable } from "@workspace/db";
import {
  ListReviewsParams,
  CreateReviewParams,
  CreateReviewBody,
  GetReviewParams,
  UpdateReviewParams,
  UpdateReviewBody,
  CreateReviewCommentParams,
  CreateReviewCommentBody,
  UpdateReviewCommentParams,
  UpdateReviewCommentBody,
  CreateDecisionParams,
  CreateDecisionBody,
  ListReviewsResponse,
  GetReviewResponse,
  UpdateReviewResponse,
  UpdateReviewCommentResponse,
  CreateDecisionResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/projects/:projectId/reviews", async (req, res): Promise<void> => {
  const params = ListReviewsParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const items = await db.select().from(reviewsTable)
    .where(eq(reviewsTable.projectId, params.data.projectId))
    .orderBy(reviewsTable.createdAt);
  res.json(ListReviewsResponse.parse(items));
});

router.post("/projects/:projectId/reviews", async (req, res): Promise<void> => {
  const params = CreateReviewParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = CreateReviewBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [item] = await db.insert(reviewsTable).values({
    ...parsed.data,
    projectId: params.data.projectId,
  }).returning();
  res.status(201).json(GetReviewResponse.parse({ ...item, comments: [] }));
});

router.get("/projects/:projectId/reviews/:reviewId", async (req, res): Promise<void> => {
  const params = GetReviewParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [review] = await db.select().from(reviewsTable)
    .where(and(eq(reviewsTable.id, params.data.reviewId), eq(reviewsTable.projectId, params.data.projectId)));
  if (!review) {
    res.status(404).json({ error: "Review not found" });
    return;
  }
  const comments = await db.select().from(reviewCommentsTable)
    .where(eq(reviewCommentsTable.reviewId, review.id))
    .orderBy(reviewCommentsTable.createdAt);
  
  const commentsWithDecisions = await Promise.all(comments.map(async (comment) => {
    const [decision] = await db.select().from(decisionsTable)
      .where(eq(decisionsTable.reviewCommentId, comment.id));
    return { ...comment, decision: decision ?? null };
  }));

  res.json(GetReviewResponse.parse({ ...review, comments: commentsWithDecisions }));
});

router.patch("/projects/:projectId/reviews/:reviewId", async (req, res): Promise<void> => {
  const params = UpdateReviewParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateReviewBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [item] = await db.update(reviewsTable).set(parsed.data)
    .where(and(eq(reviewsTable.id, params.data.reviewId), eq(reviewsTable.projectId, params.data.projectId)))
    .returning();
  if (!item) {
    res.status(404).json({ error: "Review not found" });
    return;
  }
  res.json(UpdateReviewResponse.parse(item));
});

router.post("/projects/:projectId/reviews/:reviewId/comments", async (req, res): Promise<void> => {
  const params = CreateReviewCommentParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = CreateReviewCommentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [item] = await db.insert(reviewCommentsTable).values({
    ...parsed.data,
    reviewId: params.data.reviewId,
  }).returning();
  res.status(201).json(UpdateReviewCommentResponse.parse({ ...item, decision: null }));
});

router.patch("/projects/:projectId/reviews/:reviewId/comments/:commentId", async (req, res): Promise<void> => {
  const params = UpdateReviewCommentParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateReviewCommentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [item] = await db.update(reviewCommentsTable).set(parsed.data)
    .where(eq(reviewCommentsTable.id, params.data.commentId))
    .returning();
  if (!item) {
    res.status(404).json({ error: "Comment not found" });
    return;
  }
  const [decision] = await db.select().from(decisionsTable)
    .where(eq(decisionsTable.reviewCommentId, item.id));
  res.json(UpdateReviewCommentResponse.parse({ ...item, decision: decision ?? null }));
});

router.post("/projects/:projectId/reviews/:reviewId/comments/:commentId/decision", async (req, res): Promise<void> => {
  const params = CreateDecisionParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = CreateDecisionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  // Upsert: delete existing decision if any, then insert
  await db.delete(decisionsTable).where(eq(decisionsTable.reviewCommentId, params.data.commentId));
  const [decision] = await db.insert(decisionsTable).values({
    ...parsed.data,
    reviewCommentId: params.data.commentId,
  }).returning();

  // Update comment status to 'decided'
  await db.update(reviewCommentsTable).set({ status: "decided" })
    .where(eq(reviewCommentsTable.id, params.data.commentId));

  res.json(CreateDecisionResponse.parse(decision));
});

export default router;
