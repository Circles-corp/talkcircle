import { z } from "zod";
import {
  CIRCLE_CATEGORIES,
  CIRCLE_SLUG_MAX,
  CIRCLE_SLUG_PATTERN,
} from "./circle.types.js";

export const circleSlugParamsSchema = z.object({
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(2, "Circle link is too short")
    .max(CIRCLE_SLUG_MAX, "Circle link is too long")
    .regex(CIRCLE_SLUG_PATTERN, "That circle link is not valid."),
});

export const circleListQuerySchema = z.object({
  category: z.enum(CIRCLE_CATEGORIES).optional(),
});

export type CircleSlugParams = z.infer<typeof circleSlugParamsSchema>;
export type CircleListQuery = z.infer<typeof circleListQuerySchema>;
