import { describe, expect, it } from "vitest";
import { executeProgram, type IvritState } from "@ivritcode/core";
import {
  PAIR_PROFILE,
  previewReversiblePair,
  hasReversiblePair,
} from "../src/scriptPairPreview.js";

const cases = [
  { id: "IVC:LETTER:ZAYIN", code: "ז", inverse: "ח" },
  { id: "IVC:LETTER:CHET", code: "ח", inverse: "ז" },
  { id: "IVC:LETTER:NUN", code: "נ", inverse: "נ" },
] as const;
const run = (source: string, state: IvritState) =>
  executeProgram(source, {
    initialState: state,
    deterministicSeed: state[22]!,
    trace: "full",
    maxSteps: 1,
    strictModifiers: true,
  }).finalState;

describe("explicit actual-VM reversible pair", () => {
  it("proves each coordinate and all 22 digits including the hidden register", () => {
    for (const { code, inverse } of cases)
      for (let i = 0; i < 23; i++)
        for (let digit = 0; digit < 22; digit++) {
          const state = Array.from({ length: 23 }, (_, j) => (j === i ? digit : (j * 3 + 7) % 22));
          const first = run(code, state);
          const expected = state.map((x, j) =>
            code === "נ" ? (22 - x) % 22 : j === 22 ? x : (x + (code === "ז" ? 1 : 21)) % 22,
          );
          // JavaScript remainder can represent modular zero as -0; -0 and +0
          // are the same base-22 digit. Do not change the frozen VM.
          expect(first.every((digit, index) => digit === expected[index])).toBe(true);
          expect(run(inverse, first).every((digit, index) => digit === state[index])).toBe(true);
        }
  });
  it("same operations for all four available display scripts", () => {
    for (const { id, code, inverse } of cases) {
      const modern = previewReversiblePair({
        profile: PAIR_PROFILE,
        intent: "reversible-pair",
        canonicalId: id,
        script: "MODERN_HEBREW",
      });
      expect(modern.forward.canonicalSource).toBe(code);
      expect(modern.inverseSource).toBe(inverse);
      for (const script of ["PHOENICIAN", "IMPERIAL_ARAMAIC", "SAMARITAN"] as const) {
        const preview = previewReversiblePair({
          profile: PAIR_PROFILE,
          intent: "reversible-pair",
          canonicalId: id,
          script,
        });
        expect(preview.forward.hypotheticalAfter).toEqual(modern.forward.hypotheticalAfter);
        expect(preview.restored).toEqual(modern.forward.before);
        expect(preview.committed).toBe(false);
        expect(preview.forward.displayGlyph).not.toBe(modern.forward.displayGlyph);
      }
    }
  });
  it("fails closed for unsupported identity and source-required layer", () => {
    expect(hasReversiblePair("IVC:LETTER:VAV")).toBe(false);
    expect(() =>
      previewReversiblePair({
        profile: PAIR_PROFILE,
        intent: "reversible-pair",
        canonicalId: "IVC:LETTER:VAV",
        script: "MODERN_HEBREW",
      }),
    ).toThrow();
    expect(() =>
      previewReversiblePair({
        profile: PAIR_PROFILE,
        intent: "reversible-pair",
        canonicalId: "IVC:LETTER:ZAYIN",
        script: "ARAMAIC",
      }),
    ).toThrow();
  });
});
