import {
  ALEPH_OLAM_INDEX,
  HEBREW_LETTERS,
  executeProgram,
  getInstructionDefinition,
  makeAlphabetState,
  type HebrewLetter,
  type IvritState,
  type RegisterChange,
} from "@ivritcode/core";
import {
  findLetter,
  getCanonicalRegistry,
  renderLetter,
  type ScriptKey,
} from "../../../src/scriptRegistry.mjs";

/** The preview envelope is a UI profile, not a new VM instruction set or QASM profile. */
export const INSPECTION_PROFILE = "ivc-script-context-inspect-0.1" as const;
export const INSPECTION_SEED_SOURCE = "אב" as const;
const registry = getCanonicalRegistry();

export type InspectionRequest = Readonly<{
  profile: typeof INSPECTION_PROFILE;
  intent: "inspect";
  canonicalId: string;
  script: ScriptKey;
}>;

export type InspectionPreview = Readonly<{
  profile: typeof INSPECTION_PROFILE;
  intent: "inspect";
  committed: false;
  registryVersion: string;
  engineVersion: string;
  canonicalId: string;
  scriptId: string;
  displayGlyph: string;
  canonicalSource: HebrewLetter;
  operation: string;
  opcodeIndex: number;
  seedSource: typeof INSPECTION_SEED_SOURCE;
  deterministicSeed: number;
  before: IvritState;
  hypotheticalAfter: IvritState;
  changes: readonly RegisterChange[];
  steps: 1;
}>;

/**
 * Evaluate precisely one canonical letter against an independent fixed alphabet state.
 * No live VM state, source editor, active run result, or passport is accepted or returned.
 * Display script is recorded as context only, never parsed as executable source.
 */
export function inspectScriptContext(request: InspectionRequest): InspectionPreview {
  if (request.profile !== INSPECTION_PROFILE || request.intent !== "inspect") {
    throw new Error("A versioned, explicit inspection request is required.");
  }
  if (!Object.hasOwn(registry.scripts, request.script)) {
    throw new Error("Unknown script context.");
  }
  const letter = findLetter(registry, request.canonicalId);
  if (!letter || letter.id !== request.canonicalId) {
    throw new Error("Inspection requires an exact canonical letter ID.");
  }
  const displayGlyph = renderLetter(letter, request.script);
  if (!displayGlyph) {
    throw new Error("Inspection is unavailable for a source-required historical glyph.");
  }

  // A fixed seed makes the comparison reproducible regardless of the display script
  // or any existing Observatory program or settings.
  const before = makeAlphabetState(INSPECTION_SEED_SOURCE);
  const deterministicSeed = before[ALEPH_OLAM_INDEX]!;
  const canonicalSource = HEBREW_LETTERS[letter.index - 1]!;
  const result = executeProgram(canonicalSource, {
    initialState: before,
    deterministicSeed,
    trace: "full",
    maxSteps: 1,
    strictModifiers: true,
  });
  const step = result.trace[0]!;
  if (result.stepsExecuted !== 1 || !step.after || !step.before) {
    throw new Error("Inspection did not produce a complete single-operation preview.");
  }

  return Object.freeze({
    profile: INSPECTION_PROFILE,
    intent: "inspect",
    committed: false,
    registryVersion: registry.version,
    engineVersion: result.context.engineVersion,
    canonicalId: letter.id,
    scriptId: registry.scripts[request.script].id,
    displayGlyph,
    canonicalSource,
    operation: getInstructionDefinition(canonicalSource).summary,
    opcodeIndex: step.instruction.opcodeIndex,
    seedSource: INSPECTION_SEED_SOURCE,
    deterministicSeed,
    before,
    hypotheticalAfter: result.finalState,
    changes: Object.freeze(step.changedRegisters.map((change) => Object.freeze({ ...change }))),
    steps: 1,
  });
}
