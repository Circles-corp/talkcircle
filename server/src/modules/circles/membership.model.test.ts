import { describe, expect, it } from "vitest";
import { MembershipModel } from "./membership.model.js";
import {
  findUserCircleIds,
  isUserMember,
} from "./membership.repository.js";

describe("membership model & repository validation", () => {
  it("defines the unique compound index on user and circle", () => {
    const indexes = MembershipModel.schema.indexes();
    const compoundUniqueIndex = indexes.find(([fields, options]) => {
      return (
        fields.user === 1 &&
        fields.circle === 1 &&
        options?.unique === true
      );
    });

    expect(compoundUniqueIndex).toBeDefined();
  });

  it("defines an index on circle for fast member queries", () => {
    const indexes = MembershipModel.schema.indexes();
    const circleIndex = indexes.find(([fields]) => fields.circle === 1);

    expect(circleIndex).toBeDefined();
  });

  it("handles invalid user or circle object ids without throwing", async () => {
    const isMember = await isUserMember("invalid-user-id", "invalid-circle-id");
    expect(isMember).toBe(false);

    const circleIds = await findUserCircleIds("invalid-user-id");
    expect(circleIds.size).toBe(0);
  });
});
