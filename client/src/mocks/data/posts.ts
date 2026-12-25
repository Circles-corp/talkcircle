import type { PostAuthor, PostCircle, PostView } from "../../types/post.ts";

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

const AUTHORS: readonly PostAuthor[] = [
  { id: "user-daffin", username: "daffin", displayName: "Daffin" },
  { id: "user-achadu", username: "achadu", displayName: "Achadu" },
  { id: "user-ebi", username: "ebi", displayName: "ebi" },
  { id: "user-kunle", username: "kunle", displayName: "Kunle" },
  { id: "user-tony", username: "tony", displayName: "Tony" },
  {
    id: "user-long-name",
    username: "the.longest.username.in.lagos",
    displayName: "John Udelle-Achadu of Ukelle",
  },
];

const PREMIER_LEAGUE: PostCircle = {
  id: "circle-premier-league",
  slug: "premier-league",
  name: "Premier League",
};

const NOLLYWOOD: PostCircle = {
  id: "circle-nollywood",
  slug: "nollywood",
  name: "Nollywood",
};

function authorAt(index: number): PostAuthor {
  const author = AUTHORS[index % AUTHORS.length];
  if (author === undefined) {
    throw new Error("Mock authos list is empty");
  }
  return author;
}

function base(
  id: string,
  circle: PostCircle,
  authorIndex: number,
  text: string,
  ageMs: number,
  now: Date,
): Omit<PostView, "type" | "details"> {
  return {
    id,
    text,
    author: authorAt(authorIndex),
    circle,
    likeCount: 0,
    commentCount: 0,
    createdAt: new Date(now.getTime() - ageMs).toISOString(),
    isMine: false,
  };
}

function olderTakes(now: Date): PostView[] {
  const takes: PostView[] = [];
  for (let index = 0; index < 18; index += 1) {
    takes.push({
      ...base(
        `post-pl-old-${String(index + 1).padStart(2, "0")}`,
        PREMIER_LEAGUE,
        index,
        `Matchday ${String(18 - index)} thoughts: what a week of football.`,
        2 * DAY_MS + index * 6 * HOUR_MS,
        now,
      ),
      type: "take",
      details: null,
    });
  }
  return takes;
}

export function createMockPosts(now: Date): PostView[] {
  const recent: PostView[] = [
    {
      ...base(
        "post-pl-live",
        PREMIER_LEAGUE,
        2,
        "Live from the Etihad",
        10 * MINUTE_MS,
        now,
      ),
      type: "live",
      details: { score: "1-0", updates: [{ minute: "12'", text: "Goal!" }] },
    },
    {
      ...base(
        "post-pl-take",
        PREMIER_LEAGUE,
        0,
        "Best signing of the season so far?",
        40 * MINUTE_MS,
        now,
      ),
      type: "take",
      details: null,
    },
    {
      ...base(
        "post-pl-match",
        PREMIER_LEAGUE,
        1,
        "My prediction for Sunday",
        HOUR_MS,
        now,
      ),
      type: "match",
      details: {
        home: "Man City",
        away: "Arsenal",
        homeGoals: 2,
        awayGoals: 1,
      },
    },
    {
      ...base(
        "post-pl-event",
        PREMIER_LEAGUE,
        2,
        "Big screen, small chops, loud fans. Come through.",
        2 * HOUR_MS,
        now,
      ),
      type: "event",
      details: {
        title: "Rooftop watch party",
        startsAt: new Date(now.getTime() + 3 * DAY_MS).toISOString(),
        place: "Yaba, Lagos",
      },
    },
    {
      ...base(
        "post-pl-diary",
        PREMIER_LEAGUE,
        3,
        "Every football fan should watch this once.",
        5 * HOUR_MS,
        now,
      ),
      type: "diary",
      details: {
        title: "Arsenal for life",
        creator: "Netflix",
        rating: 4.5,
        progress: null,
      },
    },
    {
      ...base(
        "post-pl-long",
        PREMIER_LEAGUE,
        5,
        "Who's watching the derby at a viewing centre in Surulere? I want somewhere with a big screen, working fans and people who actually shout when we score, not people who check their phones all match.Drop the names below and I'll make a list for everyone in this circle before Sunday.",
        8 * HOUR_MS,
        now,
      ),
      type: "take",
      details: null,
    },
    {
      ...base(
        "post-pl-moment",
        PREMIER_LEAGUE,
        4,
        "That last-minute winner. I can't sleep.",
        20 * HOUR_MS,
        now,
      ),
      type: "moment",
      details: null,
    },
  ];
  const nollywood: PostView[] = [
    {
      ...base(
        "post-nolly-diary",
        NOLLYWOOD,
        0,
        "Halfway through and I already have opinions.",
        3 * HOUR_MS,
        now,
      ),
      type: "diary",
      details: {
        title: "Anikulapo: Rise of the Spectre",
        creator: "Kunle Afolayan",
        rating: null,
        progress: 50,
      },
    },
  ];
  return [...recent, ...olderTakes(now), ...nollywood];
}
