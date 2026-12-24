import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  findLetter,
  getCanonicalRegistry,
  normalizeRegistry,
  renderLetter,
  validateRegistry,
} from "../../../src/scriptRegistry.mjs";
const raw = () =>
  JSON.parse(readFileSync(new URL("../../../script-registry.json", import.meta.url), "utf8"));

describe("v2 script registry", () => {
  it("adapts all 22 letters with unique canonical IDs and accurate codepoints", () => {
    const registry = getCanonicalRegistry();
    expect(new Set(registry.letters.map((letter) => letter.id)).size).toBe(22);
    for (const [i, letter] of registry.letters.entries()) {
      expect(letter.index).toBe(i + 1);
      expect(renderLetter(letter, "PHOENICIAN")).toBe(String.fromCodePoint(0x10900 + i));
      expect(findLetter(registry, letter.id)).toEqual(letter);
      expect(findLetter(registry, renderLetter(letter, "MODERN_HEBREW"))).toEqual(letter);
    }
  });
  it("preserves identity for a final form, but never substitutes a historical glyph", () => {
    const registry = getCanonicalRegistry(),
      kaf = findLetter(registry, "ך");
    expect(kaf?.id).toBe("IVC:LETTER:KAF");
    expect(renderLetter(kaf, "MODERN", { finalForm: true })).toBe("ך");
    expect(renderLetter(kaf, "PALEO_HEBREW")).toBe("");
    expect(renderLetter(kaf, "PROTO")).toBe("");
    expect(renderLetter(kaf, "RECOVERED")).toBe("");
    expect(kaf?.representations.ARAMAIC.availability).toBe("source-required");
  });
  it("rejects duplicate identities, reordered fields, and wrong codepoints", () => {
    const duplicate = raw();
    duplicate.letters[1] = duplicate.letters[0];
    expect(() => validateRegistry(duplicate)).toThrow(/row 2/);
    const fields = raw();
    fields.letter_record_fields.reverse();
    expect(() => normalizeRegistry(fields)).toThrow(/fields/);
    const codepoint = raw();
    codepoint.letters[0][9] = "U+10901";
    expect(() => validateRegistry(codepoint)).toThrow(/row 1/);
  });
  it("refuses a missing provenance requirement and a twenty-third letter claim", () => {
    const provenance = raw();
    provenance.representation_defaults.ARAMAIC.requires_provenance = false;
    expect(() => validateRegistry(provenance)).toThrow(/provenance/);
    const meta = raw();
    meta.meta_states.ALEPH_OLAM.is_hebrew_letter = true;
    expect(() => validateRegistry(meta)).toThrow(/meta-state/);
  });
});
