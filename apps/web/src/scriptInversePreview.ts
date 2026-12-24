import { executeProgram, type IvritState } from "@ivritcode/core";
import type { ScriptKey } from "../../../src/scriptRegistry.mjs";
import { inspectScriptContext, INSPECTION_PROFILE } from "./scriptContextInspection.js";

/** An experimental preview envelope, not a VM instruction or historical meaning. */
export const INVERSE_PROFILE = "ivc-script-context-inverse-preview-0.1" as const;
export type InverseRequest = Readonly<{
  profile: typeof INVERSE_PROFILE;
  intent: "inverse-preview";
  canonicalId: string;
  script: ScriptKey;
}>;

/** Exact inverse of the current unmarked Bet register transition on legal base-22 states. */
export function invertBetRegisters(after: readonly number[]): IvritState {
  if (
    after.length !== 23 ||
    !Array.from(after).every((value) => Number.isInteger(value) && value >= 0 && value < 22)
  ) {
    throw new Error("Bet inverse requires exactly 23 valid base-22 register digits.");
  }
  const restored = [...after];
  for (let i = 0; i < 11; i++) restored[i + 11] = (after[i + 11]! - after[i]! + 22) % 22;
  return Object.freeze(restored);
}

/** Recompute the bounded forward example, then invert its register transition.
 * No live state, history, timestamps or passport are reversible or accepted. */
export function previewScriptInverse(request: InverseRequest) {
  if (request.profile !== INVERSE_PROFILE || request.intent !== "inverse-preview") {
    throw new Error("Explicit versioned inverse preview intent is required.");
  }
  if (request.canonicalId !== "IVC:LETTER:BET") {
    throw new Error("Only the unmarked Bet transition has a verified inverse in this profile.");
  }
  const forward = inspectScriptContext({
    profile: INSPECTION_PROFILE,
    intent: "inspect",
    canonicalId: request.canonicalId,
    script: request.script,
  });
  const restored = invertBetRegisters(forward.hypotheticalAfter);
  if (!restored.every((value, i) => value === forward.before[i]))
    throw new Error("Round trip failed.");
  const replay = executeProgram("ב", {
    initialState: restored,
    deterministicSeed: forward.deterministicSeed,
    trace: "full",
    maxSteps: 1,
    strictModifiers: true,
  });
  if (!replay.finalState.every((value, i) => value === forward.hypotheticalAfter[i]))
    throw new Error("Forward replay failed.");
  return Object.freeze({
    profile: INVERSE_PROFILE,
    intent: "inverse-preview" as const,
    committed: false as const,
    forward,
    restored,
    roundTrip: true as const,
  });
}
