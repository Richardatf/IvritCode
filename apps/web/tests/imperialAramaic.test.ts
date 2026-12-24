import { describe, expect, it } from "vitest";
import {
  getCanonicalRegistry,
  findLetter,
  renderLetter,
  validateRegistry,
} from "../../../src/scriptRegistry.mjs";
import { inspectScriptContext, INSPECTION_PROFILE } from "../src/scriptContextInspection.js";
import { readFileSync } from "node:fs";
describe("Imperial Aramaic digital references", () => {
  it("maps all 22 chart characters to canonical identities, retaining source-specific Aramaic as unavailable", () => {
    const registry = getCanonicalRegistry();
    for (const [i, l] of registry.letters.entries()) {
      const glyph = String.fromCodePoint(0x10840 + i);
      expect(renderLetter(l, "IMPERIAL_ARAMAIC")).toBe(glyph);
      expect(findLetter(registry, glyph)?.id).toBe(l.id);
      expect(l.representations.IMPERIAL_ARAMAIC.reference_kind).toBe("UNICODE_REFERENCE");
      expect(renderLetter(l, "ARAMAIC")).toBe("");
      const request = {
        profile: INSPECTION_PROFILE,
        intent: "inspect" as const,
        canonicalId: l.id,
      };
      const modern = inspectScriptContext({ ...request, script: "MODERN_HEBREW" });
      const reference = inspectScriptContext({ ...request, script: "IMPERIAL_ARAMAIC" });
      expect(reference.canonicalSource).toBe(modern.canonicalSource);
      expect(reference.hypotheticalAfter).toEqual(modern.hypotheticalAfter);
      expect(reference.changes).toEqual(modern.changes);
      expect(reference.committed).toBe(false);
    }
  });
  it("rejects drift in the explicit reference mapping and provenance", () => {
    const d = JSON.parse(
      readFileSync(new URL("../../../script-registry.json", import.meta.url), "utf8"),
    );
    d.scripts.IMPERIAL_ARAMAIC.reference.unicode_names.reverse();
    expect(() => validateRegistry(d)).toThrow(/reference provenance/);
  });
});
