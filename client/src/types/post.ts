export type PostType = "take" | "match" | "diary" | "moment" | "live" | "event";

export const CIRCLE_POSTS_PAGE_SIZE = 20;

export interface PostAuthor {
  id: string;
  username: string;
  displayName: string;
}

export interface PostCircle {
  id: string;
  slug: string;
  name: string;
}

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

export type PostView = PostContent & {
  id: string;
  text: string;
  author: PostAuthor;
  circle: PostCircle;
  likeCount: number;
  commentCount: number;
  createdAt: string;
  isMine: boolean;
};

export interface PostPage {
  items: PostView[];
  nextCursor: string | null;
}
