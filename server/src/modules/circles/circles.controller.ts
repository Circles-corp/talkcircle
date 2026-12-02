import type { RequestHandler } from "express";
import { AppError } from "../../shared/utils/AppError.js";
import { circleSlugParamsSchema } from "./circles.schemas.js";
import {
  getCircleBySlug,
  joinCircle,
  leaveCircle,
  listCircles,
} from "./circles.service.js";

export const getCircles: RequestHandler = async (_req, res, next) => {
  try {
    const user = res.locals.authUser;
    const userId = user !== undefined ? user.id : undefined;
    const result = await listCircles(userId);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

export const getCircle: RequestHandler = async (req, res, next) => {
  try {
    const params = circleSlugParamsSchema.parse(req.params);
    const user = res.locals.authUser;
    const userId = user !== undefined ? user.id : undefined;
    const result = await getCircleBySlug(params.slug, userId);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

export const join: RequestHandler = async (req, res, next) => {
  try {
    const params = circleSlugParamsSchema.parse(req.params);
    const user = res.locals.authUser;
    if (user === undefined) {
      next(AppError.unauthorized());
      return;
    }
    const result = await joinCircle(params.slug, user.id);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

export const leave: RequestHandler = async (req, res, next) => {
  try {
    const params = circleSlugParamsSchema.parse(req.params);
    const user = res.locals.authUser;
    if (user === undefined) {
      next(AppError.unauthorized());
      return;
    }
    const result = await leaveCircle(params.slug, user.id);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};
