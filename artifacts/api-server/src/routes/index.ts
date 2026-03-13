import { Router, type IRouter } from "express";
import healthRouter from "./health";
import workspacesRouter from "./workspaces";
import projectsRouter from "./projects";
import researchQuestionsRouter from "./researchQuestions";
import sourcesRouter from "./sources";
import hypothesesRouter from "./hypotheses";
import outlinesRouter from "./outlines";
import slidesRouter from "./slides";
import reviewsRouter from "./reviews";
import gapsRouter from "./gaps";
import interviewsRouter from "./interviews";
import linksRouter from "./links";
import changeLogRouter from "./changeLog";

const router: IRouter = Router();

router.use(healthRouter);
router.use(workspacesRouter);
router.use(projectsRouter);
router.use(researchQuestionsRouter);
router.use(sourcesRouter);
router.use(hypothesesRouter);
router.use(outlinesRouter);
router.use(slidesRouter);
router.use(reviewsRouter);
router.use(gapsRouter);
router.use(interviewsRouter);
router.use(linksRouter);
router.use(changeLogRouter);

export default router;
