import { describe, expect, it } from "vitest";
import {
  getCanonicalRegistry,
  findLetter,
  renderLetter,
  validateRegistry,
} from "../../../src/scriptRegistry.mjs";
import { inspectScriptContext, INSPECTION_PROFILE } from "../src/scriptContextInspection.js";
import { previewScriptInverse, INVERSE_PROFILE } from "../src/scriptInversePreview.js";
import { readFileSync } from "node:fs";
describe("Samaritan Unicode reference", () => {
  it("maps exactly 22 encoded consonants with correct canonical identity and noncommitting operation previews", () => {
    const registry = getCanonicalRegistry();
    for (const [i, l] of registry.letters.entries()) {
      const glyph = String.fromCodePoint(0x800 + i);
      expect(renderLetter(l, "SAMARITAN")).toBe(glyph);
      expect(findLetter(registry, glyph)?.id).toBe(l.id);
      expect(l.representations.SAMARITAN.reference_kind).toBe("UNICODE_REFERENCE");
      expect(renderLetter(l, "PALEO_HEBREW")).toBe("");
      const request = {
        profile: INSPECTION_PROFILE,
        intent: "inspect" as const,
        canonicalId: l.id,
      };
      const modern = inspectScriptContext({ ...request, script: "MODERN_HEBREW" });
      const sam = inspectScriptContext({ ...request, script: "SAMARITAN" });
      expect(sam.canonicalSource).toBe(modern.canonicalSource);
      expect(sam.hypotheticalAfter).toEqual(modern.hypotheticalAfter);
      expect(sam.changes).toEqual(modern.changes);
      expect(sam.committed).toBe(false);
    }
    expect(findLetter(registry, String.fromCodePoint(0x816))).toBeNull();
  });
  it("does not create a script-driven inverse or admit misplaced glyphs / provenance", () => {
    const req = {
      profile: INVERSE_PROFILE,
      intent: "inverse-preview" as const,
      canonicalId: "IVC:LETTER:BET",
    };
    expect(previewScriptInverse({ ...req, script: "SAMARITAN" }).restored).toEqual(
      previewScriptInverse({ ...req, script: "MODERN_HEBREW" }).restored,
    );
    expect(() => previewScriptInverse({ ...req, canonicalId: "ࠁ", script: "SAMARITAN" })).toThrow();
    const d = JSON.parse(
      readFileSync(new URL("../../../script-registry.json", import.meta.url), "utf8"),
    );
    d.scripts.SAMARITAN.reference.unicode_names.reverse();
    expect(() => validateRegistry(d)).toThrow(/Samaritan Unicode reference provenance/);
  });
});
