import { Router } from "express";
import { authRouter } from "../modules/auth/index.js";
import { circlesRouter } from "../modules/circles/index.js";
import { circlePostsRouter, postsRouter } from "../modules/posts/index.js";
import { profilesRouter } from "../modules/profiles/index.js";

export const v1Router: Router = Router();

v1Router.get("/", (_req, res) => {
  res.status(200).json({ version: "v1" });
});

v1Router.use("/auth", authRouter);
v1Router.use("/circles", circlesRouter);
v1Router.use("/circles", circlePostsRouter);
v1Router.use("/posts", postsRouter);
v1Router.use("/users", profilesRouter);
