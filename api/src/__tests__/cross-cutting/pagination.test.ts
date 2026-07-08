import { describe, expect, it } from "vitest";
import { decodeCursor, encodeCursor } from "../../common/pagination.js";

describe("Pagination robustness", () => {
  it("rejects a tampered/malformed cursor with a clear error rather than crashing", () => {
    expect(decodeCursor("not-valid-base64!!!")).toBeNull();
    expect(decodeCursor("")).toBeNull();
    expect(decodeCursor(Buffer.from(JSON.stringify({ foo: 1 })).toString("base64url"))).toBeNull();
  });

  it("round-trips a valid cursor", () => {
    const payload = { sortValue: "2024-01-01T00:00:00.000Z", id: "abc123" };
    const cursor = encodeCursor(payload);
    expect(decodeCursor(cursor)).toEqual(payload);
  });
});
