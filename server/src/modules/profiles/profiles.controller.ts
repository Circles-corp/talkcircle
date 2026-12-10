import type { RequestHandler } from "express";
import { AppError } from "../../shared/utils/AppError.js";
import { getProfileByUsername, updateProfile } from "../users/index.js";
import {
  updateProfileSchema,
  usernameParamSchema,
} from "./profiles.schemas.js";

export const getProfile: RequestHandler = async (req, res, next) => {
  try {
    const params = usernameParamSchema.parse(req.params);
    const profile = await getProfileByUsername(params.username);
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
