import { describe, expect, it } from "vitest";
import { deletePreviousGrapheme, insertHebrewInput } from "../src/hebrewInput.js";

describe("Hebrew input editing", () => {
  it("inserts letters at the selection", () => {
    expect(insertHebrewInput("אב", 1, 1, "ג").value).toBe("אגב");
  });
  it("attaches and canonically orders a mark on the preceding letter", () => {
    const edit = insertHebrewInput("י", 1, 1, "\u05B4");
    expect(edit.value.normalize("NFD")).toBe("י\u05B4");
  });
  it("rejects an unattached combining mark", () => {
    expect(insertHebrewInput("", 0, 0, "\u05B4").error).toMatch(/letter/i);
  });
  it("deletes an entire pointed grapheme", () => {
    expect(deletePreviousGrapheme("אָב", 2, 2)).toEqual({ value: "ב", caret: 0 });
  });
});

describe("grapheme-safe selection editing", () => {
  it("deletes an entire pointed shin even when the caret lies between base and marks", () => {
    const value = "שָׁב";
    for (const caret of [1, 2, 3]) {
      expect(deletePreviousGrapheme(value, caret, caret)).toEqual({ value: "ב", caret: 0 });
    }
  });
  it("expands a partial selection to enclosing grapheme boundaries", () => {
    expect(deletePreviousGrapheme("שָׁבֵת", 1, 4)).toEqual({ value: "ת", caret: 0 });
    expect(deletePreviousGrapheme("אָב", 0, 1)).toEqual({ value: "ב", caret: 0 });
  });
  it("does not cross Hebrew punctuation while attaching a vowel", () => {
    for (const separator of ["־", "׀", "׃", "׆"]) {
      const value = "א" + separator;
      expect(insertHebrewInput(value, value.length, value.length, "\u05B4")).toEqual({
        value,
        caret: value.length,
        error: "Choose a Hebrew letter before adding a mark.",
      });
    }
  });
});
