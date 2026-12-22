import { Router } from "express";
import { requireAuth } from "../auth/index.js";
import { circlePosts, create, getOne, remove } from "./posts.controller.js";

export const postsRouter: Router = Router();

postsRouter.post("/", requireAuth, create);
postsRouter.get("/:id", requireAuth, getOne);
postsRouter.delete("/:id", requireAuth, remove);

export const circlePostsRouter: Router = Router();

circlePostsRouter.get("/:slug/posts", requireAuth, circlePosts);
