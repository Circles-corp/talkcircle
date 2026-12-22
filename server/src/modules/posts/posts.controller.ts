import type { RequestHandler } from "express";
import { AppError } from "../../shared/utils/AppError.js";
import { circleSlugParamsSchema } from "../circles/index.js";
import {
  createPostSchema,
  postIdParamsSchema,
  postPageQuerySchema,
} from "./posts.schemas.js";
import {
  createPost,
  deletePost,
  getPost,
  listCirclePosts,
} from "./posts.service.js";

export const create: RequestHandler = async (req, res, next) => {
  try {
    const viewer = res.locals.authUser;
    if (viewer === undefined) {
      next(AppError.unauthorized());
      return;
    }
    const input = createPostSchema.parse(req.body);
    const post = await createPost(viewer.id, input);
    res.status(201).json({ post });
  } catch (error) {
    next(error);
  }
};

export const getOne: RequestHandler = async (req, res, next) => {
  try {
    const viewer = res.locals.authUser;
    if (viewer === undefined) {
      next(AppError.unauthorized());
      return;
    }
    const params = postIdParamsSchema.parse(req.params);
    const post = await getPost(viewer.id, params.id);
    res.status(200).json({ post });
  } catch (error) {
    next(error);
  }
};

export const remove: RequestHandler = async (req, res, next) => {
  try {
    const viewer = res.locals.authUser;
    if (viewer === undefined) {
      next(AppError.unauthorized());
      return;
    }
    const params = postIdParamsSchema.parse(req.params);
    await deletePost(viewer.id, params.id);
    res.status(204).end();
  } catch (error) {
    next(error);
  }
};

export const circlePosts: RequestHandler = async (req, res, next) => {
  try {
    const viewer = res.locals.authUser;
    if (viewer === undefined) {
      next(AppError.unauthorized());
      return;
    }
    const params = circleSlugParamsSchema.parse(req.params);
    const query = postPageQuerySchema.parse(req.query);
    const page = await listCirclePosts(viewer.id, params.slug, query);
    res.status(200).json(page);
  } catch (error) {
    next(error);
  }
};
