import type { RequestHandler } from "express";
import { AppError } from "../../shared/utils/AppError.js";
import { updateProfile } from "../users/index.js";
import {
  followListQuerySchema,
  updateProfileSchema,
  usernameParamSchema,
} from "./profiles.schemas.js";
import {
  followUser,
  getProfileView,
  listFollows,
  unfollowUser,
} from "./profiles.service.js";
import type { FollowSide } from "./profiles.types.js";

export const getProfile: RequestHandler = async (req, res, next) => {
  try {
    const viewer = res.locals.authUser;
    if (viewer === undefined) {
      next(AppError.unauthorized());
      return;
    }
    const params = usernameParamSchema.parse(req.params);
    const profile = await getProfileView(viewer.id, params.username);
    res.status(200).json({ profile });
  } catch (error) {
    next(error);
  }
};

export const updateMyProfile: RequestHandler = async (req, res, next) => {
  try {
    const user = res.locals.authUser;
    if (user === undefined) {
      next(AppError.unauthorized());
      return;
    }
    const input = updateProfileSchema.parse(req.body);
    const updated = await updateProfile(user.id, input);
    res.status(200).json({ user: updated });
  } catch (error) {
    next(error);
  }
};

export const follow: RequestHandler = async (req, res, next) => {
  try {
    const viewer = res.locals.authUser;
    if (viewer === undefined) {
      next(AppError.unauthorized());
      return;
    }
    const params = usernameParamSchema.parse(req.params);
    const profile = await followUser(viewer.id, params.username);
    res.status(200).json({ profile });
  } catch (error) {
    next(error);
  }
};

export const unfollow: RequestHandler = async (req, res, next) => {
  try {
    const viewer = res.locals.authUser;
    if (viewer === undefined) {
      next(AppError.unauthorized());
      return;
    }
    const params = usernameParamSchema.parse(req.params);
    const profile = await unfollowUser(viewer.id, params.username);
    res.status(200).json({ profile });
  } catch (error) {
    next(error);
  }
};

function listHandler(side: FollowSide): RequestHandler {
  return async (req, res, next) => {
    try {
      const params = usernameParamSchema.parse(req.params);
      const query = followListQuerySchema.parse(req.query);
      const page = await listFollows(side, params.username, query);
      res.status(200).json(page);
    } catch (error) {
      next(error);
    }
  };
}

export const followers: RequestHandler = listHandler("followers");
export const following: RequestHandler = listHandler("following");
