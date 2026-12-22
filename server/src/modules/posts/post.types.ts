import type { CircleRef } from "../circles/index.js";
import type { UserSummary } from "../users/index.js";

export const POST_TYPES = [
  "take",
  "match",
  "diary",
  "moment",
  "live",
  "event",
] as const;

export type PostType = (typeof POST_TYPES)[number];

export const POST_TEXT_MAX = 2000;
export const TEAM_NAME_MAX = 20;
export const GOALS_MAX = 99;
export const DIARY_TITLE_MAX = 80;
export const DIARY_CREATOR_MAX = 60;
export const LIVE_SCORE_MAX = 30;
export const LIVE_MINUTE_MAX = 4;
export const LIVE_UPDATE_TEXT_MAX = 200;
export const LIVE_UPDATES_MAX = 100;
export const EVENT_TITLE_MAX = 60;
export const EVENT_PLACE_MAX = 60;

export interface MatchDetails {
  home: string;
  away: string;
  homeGoals: number;
  awayGoals: number;
}

export interface DiaryDetails {
  title: string;
  creator: string;
  rating: number | null;
  progress: number | null;
}

export interface LiveUpdate {
  minute: string;
  text: string;
}

export interface LiveDetails {
  score: string;
  updates: LiveUpdate[];
}

export interface EventDetails {
  title: string;
  startsAt: string;
  place: string;
}

export type PostContent =
  | { type: "take"; details: null }
  | { type: "moment"; details: null }
  | { type: "match"; details: MatchDetails }
  | { type: "diary"; details: DiaryDetails }
  | { type: "live"; details: LiveDetails }
  | { type: "event"; details: EventDetails };

export type NewPost = PostContent & {
  authorId: string;
  circleId: string;
  text: string;
};

export type PostItem = PostContent & {
  id: string;
  authorId: string;
  circleId: string;
  text: string;
  likeCount: number;
  commentCount: number;
  createdAt: string;
};

export interface PostSlot {
  id: string;
  item: PostItem | null;
}

export type PostView = PostContent & {
  id: string;
  text: string;
  author: UserSummary;
  circle: CircleRef;
  likeCount: number;
  commentCount: number;
  createdAt: string;
  isMine: boolean;
};

export interface PostPage {
  items: PostView[];
  nextCursor: string | null;
}
