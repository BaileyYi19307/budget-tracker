import { Router, type IRouter } from "express";
import healthRouter from "./health";
import projectsRouter from "./projects";
import projectPlansRouter from "./project-plans";

const router: IRouter = Router();

router.use(healthRouter);
router.use(projectsRouter);
router.use(projectPlansRouter);

export default router;
