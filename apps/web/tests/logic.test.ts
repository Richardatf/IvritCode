import { describe, expect, it } from "vitest";
import { downloadProgram, initialState } from "../src/logic.js";
describe("Observatory logic", () => {
  it("changes initial state deterministically", () => {
    expect(initialState("zero", "").every((x) => x === 0)).toBe(true);
    expect(initialState("numeric", "42")).toEqual(initialState("numeric", "42"));
    expect(initialState("hebrew", "בראשית")).toEqual(initialState("hebrew", "בראשית"));
  });
  it("creates UTF-8 program downloads", async () => {
    const blob = downloadProgram("בראשית");
    expect(await blob.text()).toBe("בראשית");
    expect(blob.type).toContain("utf-8");
  });
});

import { executeProgram } from "@ivritcode/core";
import { inspectInitialState, legacyRegisterView } from "../src/logic.js";

it("withholds invalid numeric seed state instead of throwing during rendering", () => {
  expect(inspectInitialState("numeric", "oops").error).toMatch(/safe integer/);
  expect(inspectInitialState("numeric", "oops").state).toBeUndefined();
});

it("shows completed state for summary and no trace, not misleading checkpoints", () => {
  const initial = inspectInitialState("zero", "").state!;
  for (const mode of ["summary", "none"] as const) {
    const result = executeProgram("זזז", { initialState: initial, trace: mode });
    const view = legacyRegisterView(result, -1, initial);
    expect(view.state).toEqual(result.finalState);
    expect(view.step).toBe(result.stepsExecuted);
    expect(view.full).toBe(false);
    expect(view.previous).toBeUndefined();
  }
  const full = executeProgram("זזז", { initialState: initial, trace: "full" });
  expect(legacyRegisterView(full, -1, initial).state).toEqual(initial);
  expect(legacyRegisterView(full, 1, initial).state).toEqual(full.trace[1]?.after);
  expect(legacyRegisterView(full, 1, initial).previous).toEqual(full.trace[1]?.before);
});

import { parseSandboxRegister } from "../src/logic.js";

describe("integer playground input", () => {
  it.each([
    ["0", 0],
    ["+42", 42],
    [" -7 ", -7],
    ["9007199254740991", Number.MAX_SAFE_INTEGER],
    ["-9007199254740991", Number.MIN_SAFE_INTEGER],
  ])("accepts exact signed decimal %s", (text, expected) => {
    expect(parseSandboxRegister(text)).toBe(expected);
  });
  it.each([
    "",
    " ",
    "oops",
    "1.9",
    "1e3",
    "0x10",
    "Infinity",
    "NaN",
    "9007199254740992",
    "-9007199254740992",
    "+",
    "-",
  ])("rejects %s rather than coercing or truncating", (text) => {
    expect(() => parseSandboxRegister(text)).toThrow();
  });
});
