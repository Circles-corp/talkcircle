import { z } from "zod";
import {
  DIARY_CREATOR_MAX,
  DIARY_TITLE_MAX,
  EVENT_PLACE_MAX,
  EVENT_TITLE_MAX,
  GOALS_MAX,
  LIVE_MINUTE_MAX,
  LIVE_SCORE_MAX,
  LIVE_UPDATE_TEXT_MAX,
  LIVE_UPDATES_MAX,
  POST_TEXT_MAX,
  TEAM_NAME_MAX,
} from "./post.types.js";

const OBJECT_ID = /^[a-f0-9]{24}$/;
const EVENT_PAST_GRACE_MS = 24 * 60 * 60 * 1000;

export const POST_PAGE_MAX = 50;
export const POST_PAGE_DEFAULT = 20;

const circleId = z.string().regex(OBJECT_ID, "That circle is not valid.");

const optionalText = z
  .string()
  .trim()
  .max(POST_TEXT_MAX, `Text must be ${POST_TEXT_MAX} characters or fewer`)
  .default("");

const teamName = z
  .string()
  .trim()
  .min(1, "Add both teams")
  .max(
    TEAM_NAME_MAX,
    `Team names must be ${TEAM_NAME_MAX} characters or fewer`,
  );

const goals = z
  .number()
  .int("Goals must be a whole number")
  .min(0, "Goals can't be negative")
  .max(GOALS_MAX, `Goals must be ${GOALS_MAX} or fewer`);

export const matchDetailsSchema = z
  .object({
    home: teamName,
    away: teamName,
    homeGoals: goals,
    awayGoals: goals,
  })
  .strict();

export const diaryDetailsSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "Add a title")
      .max(
        DIARY_TITLE_MAX,
        `Title must be ${DIARY_TITLE_MAX} characters or fewer`,
      ),
    creator: z
      .string()
      .trim()
      .max(
        DIARY_CREATOR_MAX,
        `Creator must be ${DIARY_CREATOR_MAX} characters or fewer`,
      )
      .default(""),
    rating: z
      .number()
      .min(0.5, "Rating must be at least half a star")
      .max(5, "Rating must be 5 stars or fewer")
      .multipleOf(0.5, "Rating goes up in half stars")
      .nullable()
      .default(null),
    progress: z
      .number()
      .int("Progress must be a whole number")
      .min(0, "Progress can't be below 0%")
      .max(100, "Progress can't be above 100%")
      .nullable()
      .default(null),
  })
  .strict()
  .refine(
    (details) => (details.rating === null) !== (details.progress === null),
    { message: "Add a rating or your progress, not both", path: ["rating"] },
  );

export const liveUpdateSchema = z
  .object({
    minute: z
      .string()
      .trim()
      .min(1, "Add the minute")
      .max(
        LIVE_MINUTE_MAX,
        `Minute must be ${LIVE_MINUTE_MAX} characters or fewer`,
      ),
    text: z
      .string()
      .trim()
      .min(1, "Add what happened")
      .max(
        LIVE_UPDATE_TEXT_MAX,
        `Updates must be ${LIVE_UPDATE_TEXT_MAX} characters or fewer`,
      ),
  })
  .strict();

export const liveDetailsSchema = z
  .object({
    score: z
      .string()
      .trim()
      .min(1, "Add the score")
      .max(
        LIVE_SCORE_MAX,
        `Score must be ${LIVE_SCORE_MAX} characters or fewer`,
      ),
    updates: z
      .array(liveUpdateSchema)
      .min(1, "Add the first update")
      .max(
        LIVE_UPDATES_MAX,
        `A live post can have ${LIVE_UPDATES_MAX} updates`,
      ),
  })
  .strict();

export const eventDetailsSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "Add a title")
      .max(
        EVENT_TITLE_MAX,
        `Title must be ${EVENT_TITLE_MAX} characters or fewer`,
      ),
    startsAt: z.iso.datetime({
      offset: true,
      message: "Add a valid start date and time",
    }),
    place: z
      .string()
      .trim()
      .max(
        EVENT_PLACE_MAX,
        `Place must be ${EVENT_PLACE_MAX} characters or fewer`,
      )
      .default(""),
  })
  .strict();

const takeInput = z
  .object({
    circleId,
    type: z.literal("take"),
    text: z
      .string()
      .trim()
      .min(1, "Write your take")
      .max(POST_TEXT_MAX, `Text must be ${POST_TEXT_MAX} characters or fewer`),
  })
  .strict();

const matchInput = z
  .object({
    circleId,
    type: z.literal("match"),
    text: optionalText,
    details: matchDetailsSchema,
  })
  .strict();

const diaryInput = z
  .object({
    circleId,
    type: z.literal("diary"),
    text: optionalText,
    details: diaryDetailsSchema,
  })
  .strict();

const liveInput = z
  .object({
    circleId,
    type: z.literal("live"),
    text: optionalText,
    details: z
      .object({
        score: liveDetailsSchema.shape.score,
        update: liveUpdateSchema,
      })
      .strict(),
  })
  .strict();

const eventInput = z
  .object({
    circleId,
    type: z.literal("event"),
    text: optionalText,
    details: eventDetailsSchema.refine(
      (details) =>
        new Date(details.startsAt).getTime() >=
        Date.now() - EVENT_PAST_GRACE_MS,
      { message: "The event can't start in the past", path: ["startsAt"] },
    ),
  })
  .strict();

export const createPostSchema = z.discriminatedUnion("type", [
  takeInput,
  matchInput,
  diaryInput,
  liveInput,
  eventInput,
]);

export const postIdParamsSchema = z.object({
  id: z.string().regex(OBJECT_ID, "That post link is not valid."),
});

export const postPageQuerySchema = z.object({
  limit: z.coerce
    .number()
    .int("Limit must be a whole number")
    .min(1, "Limit must be at least 1")
    .max(POST_PAGE_MAX, `Limit must be ${POST_PAGE_MAX} or fewer`)
    .default(POST_PAGE_DEFAULT),
  cursor: z.string().regex(OBJECT_ID, "That cursor is not valid.").optional(),
});

export type CreatePostInput = z.infer<typeof createPostSchema>;
export type PostIdParams = z.infer<typeof postIdParamsSchema>;
export type PostPageQuery = z.infer<typeof postPageQuerySchema>;
