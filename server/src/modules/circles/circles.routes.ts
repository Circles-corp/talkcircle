import { Router } from "express";
import { requireAuth } from "../auth/index.js";
import { getCircle, getCircles, join, leave } from "./circles.controller.js";

export const circlesRouter: Router = Router();

circlesRouter.get("/", requireAuth, getCircles);
circlesRouter.get("/:slug", requireAuth, getCircle);
circlesRouter.post("/:slug/join", requireAuth, join);
circlesRouter.delete("/:slug/join", requireAuth, leave);
