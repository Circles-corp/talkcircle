import { Schema, Types, model } from "mongoose";
import { POST_TEXT_MAX, POST_TYPES, type PostType } from "./post.types.js";

export interface PostRecord {
  author: Types.ObjectId;
  circle: Types.ObjectId;
  type: PostType;
  text: string;
  details: unknown;
  likeCount: number;
  commentCount: number;
  createdAt: Date;
  updatedAt: Date;
}

const postSchema = new Schema<PostRecord>(
  {
    author: { type: Schema.Types.ObjectId, ref: "User", required: true },
    circle: { type: Schema.Types.ObjectId, ref: "Circle", required: true },
    type: { type: String, required: true, enum: [...POST_TYPES] },
    text: { type: String, default: "", maxlength: POST_TEXT_MAX },
    details: { type: Schema.Types.Mixed, default: null },
    likeCount: { type: Number, default: 0, min: 0 },
    commentCount: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true },
);

postSchema.index({ circle: 1, _id: -1 });
postSchema.index({ author: 1, _id: -1 });

export const PostModel = model<PostRecord>("Post", postSchema);
