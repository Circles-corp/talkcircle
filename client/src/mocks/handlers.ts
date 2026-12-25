import { delay, http, HttpResponse } from "msw";
import type { PublicCircle } from "../types/circle.ts";
import type { CircleEvent, HomeEvents } from "../types/event.ts";
import type { PostView } from "../types/post.ts";
import { createMockCircles } from "./data/circles.ts";
import { createMockEvents } from "./data/events.ts";
import { createMockPosts } from "./data/posts.ts";
import { authHandlers } from "./authHandlers.ts";
import { profileHandlers } from "./profileHandlers.ts";

const API = "/api/v1";
const DAY_MS = 86_400_000;
const CIRCLE_SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const events: CircleEvent[] = createMockEvents(new Date());
const circles: PublicCircle[] = createMockCircles();
const posts: PostView[] = createMockPosts(new Date());
const POST_PAGE_DEFAULT = 20;
const POST_PAGE_MAX = 50;

interface EventParams {
  id: string;
}

interface CircleParams {
  slug: string;
}

function errorResponse(
  status: number,
  code: string,
  message: string,
): Response {
  return HttpResponse.json({ error: { code, message } }, { status });
}

function sortCircles(list: readonly PublicCircle[]): PublicCircle[] {
  return [...list].sort((first, second) => {
    const byCategory = first.category.localeCompare(second.category);
    if (byCategory !== 0) {
      return byCategory;
    }
    return first.name.localeCompare(second.name);
  });
}

function findCircleIndex(slug: string): number {
  return circles.findIndex((circle) => circle.slug === slug);
}

async function getCircle(slug: string): Promise<Response> {
  await delay(300);
  if (!CIRCLE_SLUG_PATTERN.test(slug)) {
    return errorResponse(400, "BAD_REQUEST", "That circle link is not valid.");
  }
  const circle = circles[findCircleIndex(slug)];
  if (circle === undefined) {
    return errorResponse(404, "CIRCLE_NOT_FOUND", "Circle not found.");
  }
  return HttpResponse.json({ circle });
}

async function setMembership(slug: string, join: boolean): Promise<Response> {
  await delay(400);
  if (!CIRCLE_SLUG_PATTERN.test(slug)) {
    return errorResponse(400, "BAD_REQUEST", "That circle link is not valid.");
  }
  const index = findCircleIndex(slug);
  const current = circles[index];
  if (current === undefined) {
    return errorResponse(404, "CIRCLE_NOT_FOUND", "Circle not found.");
  }
  if (current.isMember !== join) {
    circles[index] = {
      ...current,
      isMember: join,
      memberCount: Math.max(0, current.memberCount + (join ? 1 : -1)),
    };
  }
  return HttpResponse.json({ circle: circles[index] });
}

function readLimit(value: string | null): number | null {
  if (value === null) {
    return POST_PAGE_DEFAULT;
  }
  const limit = Number(value);
  if (!Number.isInteger(limit) || limit < 1 || limit > POST_PAGE_MAX) {
    return null;
  }
  return limit;
}

async function getCirclePosts(slug: string, url: URL): Promise<Response> {
  await delay(500);
  if (!CIRCLE_SLUG_PATTERN.test(slug)) {
    return errorResponse(400, "BAD_REQUEST", "That circle link is not valid.");
  }
  if (findCircleIndex(slug) === -1) {
    return errorResponse(404, "CIRCLE_NOT_FOUND", "Circle not found.");
  }
  const limit = readLimit(url.searchParams.get("limit"));
  if (limit === null) {
    return errorResponse(400, "BAD_REQUEST", "That limit is not valid.");
  }
  const inCircle = posts
    .filter((post) => post.circle.slug === slug)
    .sort(
      (first, second) =>
        Date.parse(second.createdAt) - Date.parse(first.createdAt),
    );
  const cursor = url.searchParams.get("cursor");
  let start = 0;
  if (cursor !== null) {
    const cursorIndex = inCircle.findIndex((post) => post.id === cursor);
    if (cursorIndex === -1) {
      return errorResponse(400, "BAD_REQUEST", "That cursor is not valid.");
    }
    start = cursorIndex + 1;
  }
  const items = inCircle.slice(start, start + limit);
  const hasMore = start + limit < inCircle.length;
  const last = items.at(-1);
  return HttpResponse.json({
    items,
    nextCursor: hasMore && last !== undefined ? last.id : null,
  });
}

function isSameDay(first: Date, second: Date): boolean {
  return (
    first.getFullYear() === second.getFullYear() &&
    first.getMonth() === second.getMonth() &&
    first.getDate() === second.getDate()
  );
}

function groupForHome(
  allEvents: readonly CircleEvent[],
  now: Date,
): HomeEvents {
  const weekEnd = now.getTime() + 7 * DAY_MS;
  const upcoming = allEvents
    .filter((event) => event.status === "upcoming")
    .sort(
      (first, second) =>
        Date.parse(first.startsAt) - Date.parse(second.startsAt),
    );

  return {
    live: allEvents.filter((event) => event.status === "live"),
    today: upcoming.filter((event) => isSameDay(new Date(event.startsAt), now)),
    thisWeek: upcoming.filter((event) => {
      const startsAt = new Date(event.startsAt);
      return !isSameDay(startsAt, now) && startsAt.getTime() <= weekEnd;
    }),
  };
}

async function setGoing(id: string, going: boolean): Promise<Response> {
  await delay(300);
  const index = events.findIndex((event) => event.id === id);
  const current = events[index];

  if (current === undefined) {
    return HttpResponse.json(
      { error: { code: "NOT_FOUND", message: "That event doesn't exist." } },
      { status: 404 },
    );
  }

  if (current.isGoing !== going) {
    events[index] = {
      ...current,
      isGoing: going,
      goingCount: current.goingCount + (going ? 1 : -1),
    };
  }

  return HttpResponse.json({ event: events[index] });
}

export const handlers = [
  ...authHandlers,
  ...profileHandlers,
  http.get(`${API}/events/home`, async () => {
    await delay(400);
    return HttpResponse.json(groupForHome(events, new Date()));
  }),
  http.post<EventParams>(`${API}/events/:id/going`, ({ params }) =>
    setGoing(params.id, true),
  ),
  http.delete<EventParams>(`${API}/events/:id/going`, ({ params }) =>
    setGoing(params.id, false),
  ),
  http.get(`${API}/circles`, async () => {
    await delay(400);
    return HttpResponse.json({ items: sortCircles(circles) });
  }),
  http.get<CircleParams>(`${API}/circles/:slug`, ({ params }) =>
    getCircle(params.slug),
  ),
  http.get<CircleParams>(`${API}/circles/:slug/posts`, ({ params, request }) =>
    getCirclePosts(params.slug, new URL(request.url)),
  ),
  http.post<CircleParams>(`${API}/circles/:slug/join`, ({ params }) =>
    setMembership(params.slug, true),
  ),
  http.delete<CircleParams>(`${API}/circles/:slug/join`, ({ params }) =>
    setMembership(params.slug, false),
  ),
];
