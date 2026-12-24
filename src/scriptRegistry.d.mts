export type ScriptKey =
  | "MODERN_HEBREW"
  | "ARAMAIC"
  | "IMPERIAL_ARAMAIC"
  | "SAMARITAN"
  | "PALEO_HEBREW"
  | "PHOENICIAN"
  | "PROTO_CANAANITE"
  | "PROTO_SINAITIC";
export type Representation = {
  glyph?: string;
  final_glyph?: string;
  unicode?: string;
  unicode_name?: string;
  status: string;
  confidence: string;
  availability: "available" | "source-required";
  requires_provenance?: boolean;
  reference_kind?: "UNICODE_REFERENCE";
};
export type Letter = {
  id: string;
  index: number;
  name: string;
  hebrew_name: string;
  gematria: number;
  transliteration: string;
  machine_token: string;
  representations: Record<ScriptKey, Representation>;
};
export type Registry = {
  version: string;
  scripts: Record<
    ScriptKey,
    {
      id: string;
      name: string;
      note?: string;
      reference?: {
        chart: string;
        context: string;
        evidence: string;
        kind: string;
        font: string;
        license: string;
      };
    }
  >;
  letters: Letter[];
};
export function validateRegistry(registry: unknown): true;
export function normalizeRegistry(registry: unknown): Registry;
export function getCanonicalRegistry(): Registry;
export function loadScriptRegistry(url?: string): Promise<Registry>;
export function findLetter(registry: Registry | unknown, token: string): Letter | null;
export function renderLetter(
  letter: Letter | null | undefined,
  script?: ScriptKey | string,
  options?: { finalForm?: boolean },
): string;
export function availableScripts(
  letter: Letter | null | undefined,
): Array<Representation & { id: string }>;
