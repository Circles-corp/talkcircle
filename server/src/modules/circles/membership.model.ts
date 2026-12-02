import { Schema, Types, model } from "mongoose";

export interface MembershipRecord {
  user: Types.ObjectId;
  circle: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const membershipSchema = new Schema<MembershipRecord>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    circle: {
      type: Schema.Types.ObjectId,
      ref: "Circle",
      required: true,
    },
  },
  { timestamps: true },
);

membershipSchema.index({ user: 1, circle: 1 }, { unique: true });
membershipSchema.index({ circle: 1 });

export const MembershipModel = model<MembershipRecord>(
  "Membership",
  membershipSchema,
);
