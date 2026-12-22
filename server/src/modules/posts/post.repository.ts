import { Types } from "mongoose";
import { PostModel, type PostRecord } from "./post.model.js";
import {
  diaryDetailsSchema,
  eventDetailsSchema,
  liveDetailsSchema,
  matchDetailsSchema,
} from "./posts.schemas.js";
import type {
  NewPost,
  PostContent,
  PostItem,
  PostSlot,
  PostType,
} from "./post.types.js";

type LeanPost = PostRecord & { _id: Types.ObjectId };

function toContent(type: PostType, details: unknown): PostContent | null {
  if (type === "take" || type === "moment") {
    return { type, details: null };
  }
  if (type === "match") {
    const parsed = matchDetailsSchema.safeParse(details);
    return parsed.success ? { type, details: parsed.data } : null;
  }
  if (type === "diary") {
    const parsed = diaryDetailsSchema.safeParse(details);
    return parsed.success ? { type, details: parsed.data } : null;
  }
  if (type === "live") {
    const parsed = liveDetailsSchema.safeParse(details);
    return parsed.success ? { type, details: parsed.data } : null;
  }
  const parsed = eventDetailsSchema.safeParse(details);
  return parsed.success ? { type, details: parsed.data } : null;
}

function toPostItem(post: LeanPost): PostItem | null {
  const content = toContent(post.type, post.details);
  if (content === null) {
    return null;
  }
  return {
    ...content,
    id: post._id.toString(),
    authorId: post.author.toString(),
    circleId: post.circle.toString(),
    text: post.text,
    likeCount: Math.max(0, post.likeCount),
    commentCount: Math.max(0, post.commentCount),
    createdAt: post.createdAt.toISOString(),
  };
}

export async function ensurePostIndexes(): Promise<void> {
  await PostModel.createIndexes();
}

export async function insertPost(input: NewPost): Promise<PostItem> {
  const created = await PostModel.create({
    author: new Types.ObjectId(input.authorId),
    circle: new Types.ObjectId(input.circleId),
    type: input.type,
    text: input.text,
    details: input.details,
  });
  const item = toPostItem(created.toObject<LeanPost>());
  if (item === null) {
    throw new Error("A new post could not be read back.");
  }
  return item;
}

export async function findPostById(id: string): Promise<PostItem | null> {
  if (!Types.ObjectId.isValid(id)) {
    return null;
  }
  const post = await PostModel.findById(id).lean<LeanPost>().exec();
  return post === null ? null : toPostItem(post);
}

export async function deletePostById(id: string): Promise<boolean> {
  if (!Types.ObjectId.isValid(id)) {
    return false;
  }
  const result = await PostModel.deleteOne({
    _id: new Types.ObjectId(id),
  }).exec();
  return result.deletedCount === 1;
}

export async function findCirclePostPage(
  circleId: string,
  limit: number,
  cursor?: string,
): Promise<PostSlot[]> {
  if (!Types.ObjectId.isValid(circleId)) {
    return [];
  }
  const filter: Record<string, unknown> = {
    circle: new Types.ObjectId(circleId),
  };
  if (cursor !== undefined) {
    if (!Types.ObjectId.isValid(cursor)) {
      return [];
    }
    filter._id = { $lt: new Types.ObjectId(cursor) };
  }
  const posts = await PostModel.find(filter)
    .sort({ _id: -1 })
    .limit(limit)
    .lean<LeanPost[]>()
    .exec();
  return posts.map((post) => ({
    id: post._id.toString(),
    item: toPostItem(post),
  }));
}
