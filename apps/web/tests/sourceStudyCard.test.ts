import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { parseSourceStudyCard } from "../src/sourceStudyCard.js";

const load = (file: string) =>
  JSON.parse(
    readFileSync(new URL("fixtures/source-card/" + file + ".json", import.meta.url), "utf8"),
  );

describe("local public source study card reader", () => {
  it("accepts actual discovery and Word Lab exports", () => {
    for (const name of [
      "fire-attested-390",
      "fire-experimental-390",
      "hidden-thread-03-390",
      "hidden-thread-26-390",
    ]) {
      const card = parseSourceStudyCard(load(name));
      expect(card.catalog.sha256).toMatch(/^[a-f0-9]{64}$/u);
      expect(card.source.blocks.length).toBeGreaterThan(0);
    }
  });
  it("retains the experimental vowel and attested status separately from canonical letters", () => {
    const experimental = parseSourceStudyCard(load("fire-experimental-390"));
    const actual = parseSourceStudyCard(load("fire-attested-390"));
    expect(experimental.selected?.readingStatus).toBe("Experimental revocalization");
    expect(actual.selected?.readingStatus).toBe("Attested Hebrew word");
    expect(experimental.selected?.displayedReading.exactDisplay).toBe("אַשׁ");
    expect(actual.selected?.displayedReading.exactDisplay).toBe("אֵשׁ");
    expect(experimental.selected?.displayedReading.tokens[0]?.canonicalLetters).toBe("אש");
    expect(actual.selected?.displayedReading.tokens[0]?.canonicalLetters).toBe("אש");
  });
  it("preserves final forms and token boundaries before separate canonical letter folding", () => {
    const card = parseSourceStudyCard(load("hidden-thread-03-390"));
    const tokens = card.display.tokens;
    expect(tokens.length).toBeGreaterThanOrEqual(2);
    expect(tokens[0]?.normalizedConsonants).toBe("שם");
    expect(tokens[0]?.canonicalLetters).toBe("שמ");
    expect(tokens[1]?.normalizedConsonants).toBe("שם");
  });
  it("rejects altered offsets, token count, provenance and mismatched reading selection", () => {
    const corruptions = [
      (obj: ReturnType<typeof load>) => {
        obj.discovery.displayedWord.normalization.hebrewTokens[0].startUTF16++;
      },
      (obj: ReturnType<typeof load>) => {
        obj.discovery.displayedWord.normalization.hebrewTokens.pop();
      },
      (obj: ReturnType<typeof load>) => {
        obj.catalog.sha256 = "wrong";
      },
      (obj: ReturnType<typeof load>) => {
        obj.wordLab.selectedIndex = 0;
      },
      (obj: ReturnType<typeof load>) => {
        obj.wordLab.selectedReading.readingStatus = "historical proof";
      },
      (obj: ReturnType<typeof load>) => {
        obj.discovery.sourceWitnesses.blocks[1].links[0].url = "https://example.com";
      },
      (obj: ReturnType<typeof load>) => {
        obj.privateNotes = "do not include";
      },
      (obj: ReturnType<typeof load>) => {
        obj.discovery.evidenceClassification.label = "certainty";
      },
      (obj: ReturnType<typeof load>) => {
        obj.discovery.studyPath = "/login";
      },
    ];
    for (const corrupt of corruptions) {
      const input = load("fire-experimental-390");
      corrupt(input);
      expect(() => parseSourceStudyCard(input)).toThrow();
    }
  });
});
