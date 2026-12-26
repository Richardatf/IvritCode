import { describe, expect, it } from "vitest";
import { createTorusSourceLink, TORUS_PROFILE } from "../src/torusSourceHandoff.js";

describe("source-only Torus bridge", () => {
  it("retains the exact Hebrew sequence in a fragment, not a query", () => {
    const source = "אּ֑ בֶּ֖ ך";
    const link = new URL(createTorusSourceLink(source)!);
    expect(link.origin).toBe("https://quantumetzchaim.com");
    expect(link.pathname).toBe("/ivrit-torus.html");
    expect(link.search).toBe("");
    const payload = new URLSearchParams(link.hash.slice(1));
    expect(payload.get("source")).toBe(source);
    expect(payload.get("torus-profile")).toBe(TORUS_PROFILE);
    expect([...payload.keys()]).toEqual(["torus-profile", "source"]);
  });
  it("rejects empty, comment, mixed-script and overlong source", () => {
    for (const source of [
      "",
      "   ",
      "abc",
      "א#comment",
      "א1",
      "א".repeat(129),
      "א" + " ".repeat(1024),
    ])
      expect(createTorusSourceLink(source)).toBeUndefined();
  });
  it("does not silently change source or claim mark compatibility", () => {
    const source = "שׁ";
    expect(
      new URLSearchParams(new URL(createTorusSourceLink(source)!).hash.slice(1)).get("source"),
    ).toBe(source);
  });
});
