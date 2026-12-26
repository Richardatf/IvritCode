import {
  createHebrewSeed,
  createNumericSeed,
  makeZeroState,
  type IvritState,
  type ExecutionResult,
} from "@ivritcode/core";
export type InitialMode = "zero" | "numeric" | "hebrew";
export function initialState(mode: InitialMode, seed: string): IvritState {
  if (mode === "numeric") return createNumericSeed(Number(seed || 0));
  if (mode === "hebrew") return createHebrewSeed(seed);
  return makeZeroState();
}
export function downloadProgram(source: string): Blob {
  return new Blob([source], { type: "text/plain;charset=utf-8" });
}

/** Invalid drafts never supply register values or execute. */
export function inspectInitialState(
  mode: InitialMode,
  seed: string,
): {
  state?: IvritState;
  error?: string;
} {
  try {
    return { state: initialState(mode, seed) };
  } catch (reason) {
    return { error: reason instanceof Error ? reason.message : String(reason) };
  }
}

/** Only full snapshots permit checkpoint navigation. Summary/no trace displays the final state. */
export function legacyRegisterView(
  result: ExecutionResult | undefined,
  selectedStep: number,
  initial: IvritState | undefined,
) {
  const full = Boolean(
    result?.trace.length && result.trace.every((row) => row.before && row.after),
  );
  if (!result) return { state: initial, step: 0, full, previous: undefined };
  if (!full)
    return { state: result.finalState, step: result.stepsExecuted, full, previous: undefined };
  const index = Math.max(-1, Math.min(selectedStep, result.trace.length - 1));
  return {
    state: index < 0 ? result.trace[0]?.before : result.trace[index]?.after,
    step: index + 1,
    full,
    previous: index < 0 ? undefined : result.trace[index]?.before,
  };
}

/** The integer-mode playground accepts explicit signed decimal safe integers. */
export function parseSandboxRegister(text: string): number {
  const trimmed = text.trim();
  if (!/^[+-]?\d+$/u.test(trimmed))
    throw new Error("Enter a whole decimal integer for r1 (such as 0, 42, or -7).");
  const value = Number(trimmed);
  if (!Number.isSafeInteger(value))
    throw new Error(
      "Initial r1 must be a safe integer between -9007199254740991 and 9007199254740991.",
    );
  return value === 0 ? 0 : value;
}
