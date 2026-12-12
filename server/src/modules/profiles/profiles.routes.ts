import { Router } from "express";
import { requireAuth } from "../auth/index.js";
import {
  follow,
  followers,
  following,
  getProfile,
  unfollow,
  updateMyProfile,
} from "./profiles.controller.js";

export const profilesRouter: Router = Router();

profilesRouter.patch("/me", requireAuth, updateMyProfile);
profilesRouter.get("/:username", requireAuth, getProfile);
profilesRouter.post("/:username/follow", requireAuth, follow);
profilesRouter.delete("/:username/follow", requireAuth, unfollow);
profilesRouter.get("/:username/followers", requireAuth, followers);
profilesRouter.get("/:username/following", requireAuth, following);
