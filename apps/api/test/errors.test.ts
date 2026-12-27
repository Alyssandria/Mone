import { describe, expect, it } from "vitest";
import { rootCause } from "../src/errors";

describe("rootCause: the first thing that went wrong", () => {
  it("is the error itself when nothing caused it", () => {
    const error = new Error("The passwords don't match.");

    expect(rootCause(error)).toBe(error);
  });

  it("is found under every error that wraps it", () => {
    const refused = new Error("connection refused");
    const query = new Error("Failed query", { cause: new Error("driver", { cause: refused }) });

    expect(rootCause(query)).toBe(refused);
  });

  it("is the first failure when several addresses were tried", () => {
    const first = new Error("connect ECONNREFUSED ::1:5432");
    const all = new AggregateError([first, new Error("connect ECONNREFUSED 127.0.0.1:5432")]);

    expect(rootCause(new Error("Failed query", { cause: all }))).toBe(first);
  });
});
