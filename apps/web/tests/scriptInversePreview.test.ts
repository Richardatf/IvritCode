import { describe, expect, it } from "vitest";
import { executeProgram } from "@ivritcode/core";
import {
  invertBetRegisters,
  previewScriptInverse,
  INVERSE_PROFILE,
  type InverseRequest,
} from "../src/scriptInversePreview.js";
const request: InverseRequest = {
  profile: INVERSE_PROFILE,
  intent: "inverse-preview",
  canonicalId: "IVC:LETTER:BET",
  script: "MODERN_HEBREW",
};
describe("explicit Bet inverse preview", () => {
  it("exhaustively round trips each of the 11 independent coordinate pairs across all 484 digit combinations", () => {
    // Each pair is independent; vary the untouched Aleph Olam seed across all 22 values.
    for (let pair = 0; pair < 11; pair++)
      for (let a = 0; a < 22; a++)
        for (let b = 0; b < 22; b++) {
          const before = Array.from({ length: 23 }, (_, i) => (i * 7 + a + b) % 22);
          before[pair] = a;
          before[pair + 11] = b;
          const forward = executeProgram("ב", {
            initialState: before,
            maxSteps: 1,
            trace: "none",
            strictModifiers: true,
          });
          const restored = invertBetRegisters(forward.finalState);
          if (restored.some((v, i) => v !== before[i]))
            throw new Error(`Roundtrip failed pair ${pair} digits ${a},${b}`);
          const arbitrary = before;
          const inverseFirst = invertBetRegisters(arbitrary);
          const replay = executeProgram("ב", {
            initialState: inverseFirst,
            maxSteps: 1,
            trace: "none",
            strictModifiers: true,
          });
          if (replay.finalState.some((v, i) => v !== arbitrary[i]))
            throw new Error("Inverse-first roundtrip failed.");
        }
    expect(true).toBe(true);
  });
  it("same operation, both passes identical across all four available display contexts", () => {
    const baseline = previewScriptInverse(request);
    for (const script of [
      "MODERN_HEBREW",
      "PHOENICIAN",
      "IMPERIAL_ARAMAIC",
      "SAMARITAN",
    ] as const) {
      const x = previewScriptInverse({ ...request, script });
      expect(x.roundTrip).toBe(true);
      expect(x.committed).toBe(false);
      expect(x.restored).toEqual(x.forward.before);
      expect(x.restored).toEqual(baseline.restored);
      expect(x.forward.hypotheticalAfter).toEqual(baseline.forward.hypotheticalAfter);
      expect(x.restored[22]).toBe(x.forward.deterministicSeed);
    }
  });
  it("fails closed for unsupported ops, marks/glyphs, unknown profile/intent, missing representation, and invalid register digits", () => {
    for (const bad of [
      { ...request, canonicalId: "IVC:LETTER:VAV" },
      { ...request, canonicalId: "בּ" },
      { ...request, canonicalId: "𐤁" },
      { ...request, profile: "unknown" },
      { ...request, intent: "execute" },
      { ...request, script: "ARAMAIC" },
      { ...request, script: "PALEO_HEBREW" },
    ])
      expect(() => previewScriptInverse(bad as InverseRequest)).toThrow();
    for (const bad of [
      [],
      new Array(23),
      Array(23).fill(22),
      Array(23).fill(-1),
      Array(23).fill(0.5),
      Array(23).fill(NaN),
    ])
      expect(() => invertBetRegisters(bad)).toThrow();
  });
});
