import { describe, expect, it } from "vitest";
import { executeProgram, HEBREW_LETTERS, makeAlphabetState } from "@ivritcode/core";
import { getCanonicalRegistry } from "../../../src/scriptRegistry.mjs";
import {
  INSPECTION_PROFILE,
  INSPECTION_SEED_SOURCE,
  inspectScriptContext,
  type InspectionRequest,
} from "../src/scriptContextInspection.js";

const request: InspectionRequest = {
  profile: INSPECTION_PROFILE,
  intent: "inspect",
  canonicalId: "IVC:LETTER:BET",
  script: "MODERN_HEBREW",
};

describe("explicit script-context inspection", () => {
  it("previews exactly one canonical operation on a known independent state", () => {
    const result = inspectScriptContext(request);
    expect(result.committed).toBe(false);
    expect(result.intent).toBe("inspect");
    expect(result.steps).toBe(1);
    expect(result.canonicalSource).toBe("ב");
    expect(result.opcodeIndex).toBe(1);
    expect(result.operation).toBe("Pairwise addition");
    expect(result.before).toEqual([...Array.from({ length: 22 }, (_, index) => index), 3]);
    expect(result.hypotheticalAfter[12]).toBe(13);
    expect(result.changes.find((item) => item.index === 12)).toEqual({
      index: 12,
      before: 12,
      after: 13,
    });
  });
  it("preserves the canonical operation and deterministic result in both populated script layers", () => {
    for (const letter of getCanonicalRegistry().letters) {
      const a = inspectScriptContext({ ...request, canonicalId: letter.id });
      const b = inspectScriptContext({ ...request, canonicalId: letter.id, script: "PHOENICIAN" });
      expect(a.displayGlyph).not.toBe(b.displayGlyph);
      expect(a.scriptId).not.toBe(b.scriptId);
      expect(a.canonicalSource).toBe(HEBREW_LETTERS[letter.index - 1]);
      expect(b.canonicalSource).toBe(a.canonicalSource);
      expect(b.before).toEqual(a.before);
      expect(b.hypotheticalAfter).toEqual(a.hypotheticalAfter);
      expect(b.changes).toEqual(a.changes);
      expect(a.hypotheticalAfter).toEqual(
        executeProgram(a.canonicalSource, {
          initialState: makeAlphabetState(INSPECTION_SEED_SOURCE),
          deterministicSeed: 3,
          maxSteps: 1,
        }).finalState,
      );
    }
  });
  it("returns a reproducible preview and never accesses a live program or its state", () => {
    const live = executeProgram("בראשית");
    const snapshot = [...live.finalState];
    expect(inspectScriptContext(request)).toEqual(inspectScriptContext(request));
    expect(live.finalState).toEqual(snapshot);
    const result = inspectScriptContext({ ...request, canonicalId: "IVC:LETTER:ALEPH" });
    expect(result.changes).toHaveLength(0);
    expect(result.before).toEqual(result.hypotheticalAfter);
  });
  it("rejects missing opt-in, profiles, glyph substitutes, and source-required historical layers", () => {
    for (const bad of [
      { ...request, profile: "unregistered" },
      { ...request, intent: "execute" },
      { ...request, canonicalId: "ב" },
      { ...request, canonicalId: "𐤁" },
      { ...request, canonicalId: "IVC:META:ALEPH_OLAM" },
      { ...request, script: "PALEO_HEBREW" },
      { ...request, script: "ARAMAIC" },
      { ...request, script: "PROTO_CANAANITE" },
      { ...request, script: "PROTO_SINAITIC" },
      { ...request, script: "MISSING" },
      { ...request, script: "__proto__" },
    ])
      expect(() => inspectScriptContext(bad as InspectionRequest)).toThrow();
  });
});
