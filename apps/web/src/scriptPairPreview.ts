import { executeProgram, type IvritState } from "@ivritcode/core";
import { type ScriptKey } from "../../../src/scriptRegistry.mjs";
import { INSPECTION_PROFILE, inspectScriptContext } from "./scriptContextInspection.js";

/** These are existing, unmarked v1 operations: the display layer never assigns their meaning. */
export const PAIR_PROFILE = "ivc-script-context-reversible-pair-0.1" as const;
const pairs = {
  "IVC:LETTER:ZAYIN": { letter: "ח", id: "IVC:LETTER:CHET" },
  "IVC:LETTER:CHET": { letter: "ז", id: "IVC:LETTER:ZAYIN" },
  "IVC:LETTER:NUN": { letter: "נ", id: "IVC:LETTER:NUN" },
} as const;
export function hasReversiblePair(id: string): boolean {
  return Object.hasOwn(pairs, id);
}
export type PairRequest = Readonly<{
  profile: typeof PAIR_PROFILE;
  intent: "reversible-pair";
  canonicalId: string;
  script: ScriptKey;
}>;

/** Compose two actual canonical, unmarked operations in a separate fixed example. */
export function previewReversiblePair(request: PairRequest) {
  if (request.profile !== PAIR_PROFILE || request.intent !== "reversible-pair")
    throw new Error("Explicit versioned reversible-pair intent required.");
  if (!hasReversiblePair(request.canonicalId))
    throw new Error("No verified reversible pair for this canonical instruction.");
  const inverse = pairs[request.canonicalId as keyof typeof pairs];
  const forward = inspectScriptContext({
    profile: INSPECTION_PROFILE,
    intent: "inspect",
    canonicalId: request.canonicalId,
    script: request.script,
  });
  // Resolve inverse display through the same provenance gate; it is not executable source.
  const inverseContext = inspectScriptContext({
    profile: INSPECTION_PROFILE,
    intent: "inspect",
    canonicalId: inverse.id,
    script: request.script,
  });
  const replay = executeProgram(inverse.letter, {
    initialState: forward.hypotheticalAfter,
    deterministicSeed: forward.deterministicSeed,
    trace: "full",
    maxSteps: 1,
    strictModifiers: true,
  });
  const restored: IvritState = replay.finalState;
  if (replay.stepsExecuted !== 1 || !restored.every((value, i) => value === forward.before[i]))
    throw new Error("Reversible pair did not restore the example.");
  return Object.freeze({
    profile: PAIR_PROFILE,
    intent: "reversible-pair" as const,
    committed: false as const,
    forward,
    inverseId: inverse.id,
    inverseGlyph: inverseContext.displayGlyph,
    inverseSource: inverse.letter,
    restored,
  });
}
