import { Router } from "express";
import { requireAuth } from "../auth/index.js";
import { getProfile, updateMyProfile } from "./profiles.controller.js";

export const profilesRouter: Router = Router();

profilesRouter.patch("/me", requireAuth, updateMyProfile);
profilesRouter.get("/:username", requireAuth, getProfile);
