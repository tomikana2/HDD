import { Router, type IRouter } from "express";
import { eq, and } from "drizzle-orm";
import { db, slideDecksTable, slidesTable } from "@workspace/db";
import {
  ListSlideDecksParams,
  CreateSlideDeckParams,
  CreateSlideDeckBody,
  GetSlideDeckParams,
  UpdateSlideDeckParams,
  UpdateSlideDeckBody,
  CreateSlideParams,
  CreateSlideBody,
  UpdateSlideParams,
  UpdateSlideBody,
  DeleteSlideParams,
  ListSlideDecksResponse,
  GetSlideDeckResponse,
  UpdateSlideDeckResponse,
  UpdateSlideResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/projects/:projectId/slide-decks", async (req, res): Promise<void> => {
  const params = ListSlideDecksParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const items = await db.select().from(slideDecksTable)
    .where(eq(slideDecksTable.projectId, params.data.projectId))
    .orderBy(slideDecksTable.createdAt);
  res.json(ListSlideDecksResponse.parse(items));
});

router.post("/projects/:projectId/slide-decks", async (req, res): Promise<void> => {
  const params = CreateSlideDeckParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = CreateSlideDeckBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [deck] = await db.insert(slideDecksTable).values({
    ...parsed.data,
    projectId: params.data.projectId,
  }).returning();
  res.status(201).json(GetSlideDeckResponse.parse({ ...deck, slides: [] }));
});

router.get("/projects/:projectId/slide-decks/:deckId", async (req, res): Promise<void> => {
  const params = GetSlideDeckParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [deck] = await db.select().from(slideDecksTable)
    .where(and(eq(slideDecksTable.id, params.data.deckId), eq(slideDecksTable.projectId, params.data.projectId)));
  if (!deck) {
    res.status(404).json({ error: "Slide deck not found" });
    return;
  }
  const slides = await db.select().from(slidesTable)
    .where(eq(slidesTable.deckId, deck.id))
    .orderBy(slidesTable.slideNo);
  res.json(GetSlideDeckResponse.parse({ ...deck, slides }));
});

router.patch("/projects/:projectId/slide-decks/:deckId", async (req, res): Promise<void> => {
  const params = UpdateSlideDeckParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateSlideDeckBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [deck] = await db.update(slideDecksTable).set(parsed.data)
    .where(and(eq(slideDecksTable.id, params.data.deckId), eq(slideDecksTable.projectId, params.data.projectId)))
    .returning();
  if (!deck) {
    res.status(404).json({ error: "Slide deck not found" });
    return;
  }
  res.json(UpdateSlideDeckResponse.parse(deck));
});

router.post("/projects/:projectId/slide-decks/:deckId/slides", async (req, res): Promise<void> => {
  const params = CreateSlideParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = CreateSlideBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [slide] = await db.insert(slidesTable).values({
    ...parsed.data,
    deckId: params.data.deckId,
  }).returning();
  res.status(201).json(UpdateSlideResponse.parse(slide));
});

router.patch("/projects/:projectId/slide-decks/:deckId/slides/:slideId", async (req, res): Promise<void> => {
  const params = UpdateSlideParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateSlideBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [slide] = await db.update(slidesTable).set(parsed.data)
    .where(eq(slidesTable.id, params.data.slideId))
    .returning();
  if (!slide) {
    res.status(404).json({ error: "Slide not found" });
    return;
  }
  res.json(UpdateSlideResponse.parse(slide));
});

router.delete("/projects/:projectId/slide-decks/:deckId/slides/:slideId", async (req, res): Promise<void> => {
  const params = DeleteSlideParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [slide] = await db.delete(slidesTable)
    .where(eq(slidesTable.id, params.data.slideId))
    .returning();
  if (!slide) {
    res.status(404).json({ error: "Slide not found" });
    return;
  }
  res.sendStatus(204);
});

export default router;
