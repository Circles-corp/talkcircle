import { z } from "zod";

export const usernameParamSchema = z.object({
  username: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9_]{3,20}$/, "That username is not valid."),
});

export const updateProfileSchema = z
  .object({
    displayName: z
      .string()
      .trim()
      .min(1, "Display name can't be empty")
      .max(50, "Display name must be 50 characters or fewer")
      .optional(),
    bio: z
      .string()
      .trim()
      .max(160, "Bio must be 160 characters or fewer")
      .optional(),
    status: z
      .string()
      .trim()
      .max(60, "Status must be 60 characters or fewer")
      .optional(),
  })
  .strict();

export const FOLLOW_LIST_MAX = 50;
export const FOLLOW_LIST_DEFAULT = 20;

export const followListQuerySchema = z.object({
  limit: z.coerce
    .number()
    .int("Limit must be a whole number")
    .min(1, "Limit must be at least 1")
    .max(FOLLOW_LIST_MAX, `Limit must be ${FOLLOW_LIST_MAX} or fewer`)
    .default(FOLLOW_LIST_DEFAULT),
  cursor: z
    .string()
    .regex(/^[a-f0-9]{24}$/, "That cursor is not valid.")
    .optional(),
});

export type UsernameParams = z.infer<typeof usernameParamSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type FollowListQuery = z.infer<typeof followListQuerySchema>;
