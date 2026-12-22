import { AppError } from "../../shared/utils/AppError.js";
import {
  getCircleRefById,
  getCircleRefBySlug,
  requireCircleMember,
  type CircleRef,
} from "../circles/index.js";
import { getUserSummaries, type UserSummary } from "../users/index.js";
import {
  deletePostById,
  findCirclePostPage,
  findPostById,
  insertPost,
} from "./post.repository.js";
import type {
  NewPost,
  PostContent,
  PostItem,
  PostPage,
  PostView,
} from "./post.types.js";
import type { CreatePostInput, PostPageQuery } from "./posts.schemas.js";

function postNotFound(): AppError {
  return new AppError(
    404,
    "POST_NOT_FOUND",
    "This post was deleted or never existed.",
  );
}

function missingAuthor(id: string): UserSummary {
  return { id, username: "deleted", displayName: "Deleted user" };
}

function missingCircle(id: string): CircleRef {
  return { id, slug: "", name: "Deleted circle" };
}

function toNewPost(authorId: string, input: CreatePostInput): NewPost {
  const base = { authorId, circleId: input.circleId, text: input.text };
  if (input.type === "take") {
    return { ...base, type: "take", details: null };
  }
  if (input.type === "match") {
    return { ...base, type: "match", details: input.details };
  }
  if (input.type === "diary") {
    return { ...base, type: "diary", details: input.details };
  }
  if (input.type === "live") {
    return {
      ...base,
      type: "live",
      details: { score: input.details.score, updates: [input.details.update] },
    };
  }
  return {
    ...base,
    type: "event",
    details: {
      ...input.details,
      startsAt: new Date(input.details.startsAt).toISOString(),
    },
  };
}

function contentOf(post: PostItem): PostContent {
  if (post.type === "take" || post.type === "moment") {
    return { type: post.type, details: null };
  }
  if (post.type === "match") {
    return { type: post.type, details: post.details };
  }
  if (post.type === "diary") {
    return { type: post.type, details: post.details };
  }
  if (post.type === "live") {
    return { type: post.type, details: post.details };
  }
  return { type: post.type, details: post.details };
}

function toView(
  post: PostItem,
  author: UserSummary,
  circle: CircleRef,
  viewerId: string,
): PostView {
  return {
    ...contentOf(post),
    id: post.id,
    text: post.text,
    author,
    circle,
    likeCount: post.likeCount,
    commentCount: post.commentCount,
    createdAt: post.createdAt,
    isMine: post.authorId === viewerId,
  };
}

async function authorFor(authorId: string): Promise<UserSummary> {
  const [author] = await getUserSummaries([authorId]);
  return author ?? missingAuthor(authorId);
}

export async function createPost(
  viewerId: string,
  input: CreatePostInput,
): Promise<PostView> {
  const circle = await requireCircleMember(input.circleId, viewerId);
  const post = await insertPost(toNewPost(viewerId, input));
  const author = await authorFor(viewerId);
  return toView(post, author, circle, viewerId);
}

export async function getPost(viewerId: string, id: string): Promise<PostView> {
  const post = await findPostById(id);
  if (post === null) {
    throw postNotFound();
  }
  const circle = await getCircleRefById(post.circleId);
  const author = await authorFor(post.authorId);
  return toView(post, author, circle ?? missingCircle(post.circleId), viewerId);
}

export async function deletePost(viewerId: string, id: string): Promise<void> {
  const post = await findPostById(id);
  if (post === null) {
    throw postNotFound();
  }
  if (post.authorId !== viewerId) {
    throw new AppError(
      403,
      "NOT_YOUR_POST",
      "You can only delete your own posts.",
    );
  }
  await deletePostById(id);
}

export async function listCirclePosts(
  viewerId: string,
  slug: string,
  query: PostPageQuery,
): Promise<PostPage> {
  const circle = await getCircleRefBySlug(slug);
  const slots = await findCirclePostPage(
    circle.id,
    query.limit + 1,
    query.cursor,
  );
  const hasMore = slots.length > query.limit;
  const page = hasMore ? slots.slice(0, query.limit) : slots;
  const posts: PostItem[] = [];
  for (const slot of page) {
    if (slot.item !== null) {
      posts.push(slot.item);
    }
  }
  const authorIds = [...new Set(posts.map((post) => post.authorId))];
  const authors = new Map(
    (await getUserSummaries(authorIds)).map((author) => [author.id, author]),
  );
  const items = posts.map((post) =>
    toView(
      post,
      authors.get(post.authorId) ?? missingAuthor(post.authorId),
      circle,
      viewerId,
    ),
  );
  const last = page.at(-1);
  return {
    items,
    nextCursor: hasMore && last !== undefined ? last.id : null,
  };
}
