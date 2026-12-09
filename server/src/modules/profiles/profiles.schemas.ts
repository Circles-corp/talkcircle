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
  })
  .strict();

export type UsernameParams = z.infer<typeof usernameParamSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
