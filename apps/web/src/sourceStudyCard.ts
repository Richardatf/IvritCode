/** Read-only interoperability for the public Lumina source-study envelope.
 * Never feeds imported text to an interpreter or trusts the claimed source. */
export const STUDY_CARD_SCHEMA = "lumina-hidden-threads-source-card-0.1";
export const MAX_STUDY_CARD_BYTES = 128 * 1024;
type RecordValue = Record<string, unknown>;
function object(value: unknown, keys: string[]): RecordValue {
  if (typeof value !== "object" || value === null || Array.isArray(value))
    throw new Error("Expected a source-study card object.");
  const record = value as RecordValue;
  if (
    Object.keys(record).length !== keys.length ||
    !keys.every((key) => Object.hasOwn(record, key))
  )
    throw new Error("Unexpected or missing source-study fields.");
  return record;
}
function str(value: unknown): string {
  if (typeof value !== "string" || !value.length || value.length > 24000)
    throw new Error("Invalid bounded source-study text.");
  return value;
}
function integer(value: unknown): number {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0)
    throw new Error("Invalid source-study integer.");
  return value;
}
function array(value: unknown, min = 0): unknown[] {
  if (!Array.isArray(value) || value.length < min || value.length > 200)
    throw new Error("Invalid source-study list.");
  return value;
}
function exact(value: unknown, expected: string) {
  if (value !== expected) throw new Error("Unexpected source-study identity.");
}
const tokenPattern = /(?:[א-ת][\u0591-\u05BD\u05BF\u05C1\u05C2\u05C4\u05C5\u05C7]*)+/gu;
const markPattern = /[\u0591-\u05BD\u05BF\u05C1\u05C2\u05C4\u05C5\u05C7]/gu;
const finalForms: Record<string, string> = { ך: "כ", ם: "מ", ן: "נ", ף: "פ", ץ: "צ" };
function display(value: unknown) {
  const d = object(value, ["exactDisplay", "normalization"]);
  const text = str(d.exactDisplay);
  const n = object(d.normalization, ["method", "hebrewTokens"]);
  str(n.method);
  // Recompute exact tokens and offsets, never trust a file-supplied executable form.
  const expected = Array.from(text.matchAll(tokenPattern), (match) => ({
    exact: match[0],
    normalizedConsonants: match[0].normalize("NFD").replace(markPattern, "").normalize("NFC"),
    startUTF16: match.index,
    endUTF16: match.index + match[0].length,
  }));
  const supplied = array(n.hebrewTokens);
  if (supplied.length !== expected.length) throw new Error("Hebrew token count mismatch.");
  for (const [i, entry] of supplied.entries()) {
    const s = object(entry, ["exact", "normalizedConsonants", "startUTF16", "endUTF16"]);
    const e = expected[i]!;
    if (
      s.exact !== e.exact ||
      s.normalizedConsonants !== e.normalizedConsonants ||
      s.startUTF16 !== e.startUTF16 ||
      s.endUTF16 !== e.endUTF16
    )
      throw new Error("Hebrew token text or offsets do not match the displayed text.");
  }
  return {
    exactDisplay: text,
    tokens: expected.map((token) => ({
      ...token,
      canonicalLetters: [...token.normalizedConsonants].map((c) => finalForms[c] ?? c).join(""),
    })),
  };
}
function witness(value: unknown) {
  const w = object(value, ["heading", "bodyMarkdown", "links"]);
  const bodyMarkdown = str(w.bodyMarkdown);
  const links = array(w.links).map((l) => {
    const link = object(l, ["label", "url"]);
    const label = str(link.label),
      url = str(link.url);
    // Reconstructed URL is not opened or rendered as an active hyperlink.
    if (!url.startsWith("https://")) throw new Error("Expected HTTPS reference text.");
    if (new URL(url).protocol !== "https:") throw new Error("Invalid HTTPS reference.");
    return { label, url };
  });
  const expectedLinks = Array.from(
    bodyMarkdown.matchAll(/\[([^\]]+)\]\((https:\/\/[^\s)]+)\)/gu),
  ).flatMap((match) => {
    try {
      const u = new URL(match[2]!);
      return u.protocol === "https:" ? [{ label: match[1]!, url: u.href }] : [];
    } catch {
      return [];
    }
  });
  if (JSON.stringify(expectedLinks) !== JSON.stringify(links))
    throw new Error("Declared reference links differ from the supplied research block.");
  return { heading: str(w.heading), bodyMarkdown, links };
}
function reading(value: unknown) {
  const r = object(value, ["index", "displayedReading", "label", "readingStatus", "note"]);
  return {
    index: integer(r.index),
    displayedReading: display(r.displayedReading),
    label: str(r.label),
    readingStatus: str(r.readingStatus),
    note: str(r.note),
  };
}

export function parseSourceStudyCard(input: unknown) {
  if (typeof input !== "object" || input === null || Array.isArray(input))
    throw new Error("Choose a Hidden Threads JSON source-study card.");
  const type = (input as RecordValue).cardType;
  if (type !== "discovery-source-study" && type !== "word-lab-source-study")
    throw new Error("Unsupported source-study card type.");
  const card = object(input, [
    "schema",
    "collection",
    "catalog",
    "discovery",
    "collectionBoundary",
    "cardType",
    ...(type === "word-lab-source-study" ? ["wordLab"] : []),
  ]);
  exact(card.schema, STUDY_CARD_SCHEMA);
  exact(card.collection, "The Hidden Threads of Torah");
  str(card.collectionBoundary);
  const catalog = object(card.catalog, [
    "relativePath",
    "byteLength",
    "sha256",
    "digestStatus",
    "method",
  ]);
  exact(catalog.relativePath, "/hidden-threads/gems.json");
  const bytes = integer(catalog.byteLength),
    method = str(catalog.method);
  if (
    !(
      catalog.digestStatus === "computed" &&
      typeof catalog.sha256 === "string" &&
      /^[a-f0-9]{64}$/u.test(catalog.sha256)
    ) &&
    !(catalog.digestStatus === "unavailable" && catalog.sha256 === null)
  )
    throw new Error("Invalid claimed catalog digest.");
  const sha256 = catalog.sha256 as string | null;
  const d = object(card.discovery, [
    "id",
    "title",
    "theme",
    "verseOrReferenceLabel",
    "displayedWord",
    "abstract",
    "evidenceClassification",
    "sourceWitnesses",
    "studyPath",
  ]);
  const id = str(d.id);
  if (!/^[0-9]{2,12}$/u.test(id)) throw new Error("Invalid discovery ID.");
  exact(d.studyPath, "/hidden-threads.html#gem-" + id);
  const classification = object(d.evidenceClassification, [
    "label",
    "description",
    "explicitClassificationNotes",
    "limitation",
  ]);
  const label = str(classification.label);
  if (!["Historical", "Traditional", "Documentary", "Hypothesis", "Coincidence"].includes(label))
    throw new Error("Unknown evidence classification.");
  const classificationNotes = array(classification.explicitClassificationNotes).map(str);
  const source = object(d.sourceWitnesses, ["method", "blocks"]);
  const blocks = array(source.blocks, 1).map(witness);
  if (
    JSON.stringify(classificationNotes) !==
    JSON.stringify(
      blocks.filter((b) => /^classification$/iu.test(b.heading.trim())).map((b) => b.bodyMarkdown),
    )
  )
    throw new Error("Classification notes differ from the supplied research blocks.");
  let selected: ReturnType<typeof reading> | undefined;
  let labLimitation: string | undefined;
  if (type === "word-lab-source-study") {
    const lab = object(card.wordLab, [
      "title",
      "label",
      "baseDisplay",
      "selectedIndex",
      "selectedReading",
      "comparisonReadings",
      "limitation",
      "studyPath",
    ]);
    str(lab.title);
    str(lab.label);
    display(lab.baseDisplay);
    exact(lab.studyPath, "/hidden-threads.html#lab");
    labLimitation = str(lab.limitation);
    const comparisons = array(lab.comparisonReadings, 2).map(reading);
    if (!comparisons.every((entry, i) => entry.index === i))
      throw new Error("Invalid reading order.");
    const index = integer(lab.selectedIndex);
    selected = reading(lab.selectedReading);
    if (index !== selected.index || JSON.stringify(comparisons[index]) !== JSON.stringify(selected))
      throw new Error("Selected reading differs from the comparison list.");
  }
  return {
    id,
    title: str(d.title),
    theme: str(d.theme),
    reference: str(d.verseOrReferenceLabel),
    display: display(d.displayedWord),
    abstract: str(d.abstract),
    classification: {
      label,
      description: str(classification.description),
      notes: classificationNotes,
      limitation: str(classification.limitation),
    },
    source: { method: str(source.method), blocks },
    catalog: { bytes, sha256, method },
    selected,
    labLimitation,
  };
}
