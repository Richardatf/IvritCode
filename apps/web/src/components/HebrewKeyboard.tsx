import { useEffect, useState } from "react";
import { CANTILLATION_NAMES, HEBREW_LETTERS, LETTER_NAMES } from "@ivritcode/core";

const NIQQUD = [
  ["\u05B0", "Sheva"],
  ["\u05B4", "Hiriq"],
  ["\u05B5", "Tsere"],
  ["\u05B6", "Segol"],
  ["\u05B7", "Patah"],
  ["\u05B8", "Qamats"],
  ["\u05B9", "Holam"],
  ["\u05BB", "Qubuts"],
  ["\u05BC", "Dagesh / shuruk"],
] as const;

const COMMON_CANTILLATION_NAMES = new Set([
  "Sof pasuq",
  "Etnahta",
  "Munah",
  "Merkha",
  "Tipeha",
  "Tevir",
  "Pazer",
]);
const ALL_CANTILLATION = Object.entries(CANTILLATION_NAMES).sort(
  ([left], [right]) => left.codePointAt(0)! - right.codePointAt(0)!,
);
const COMMON_CANTILLATION = ALL_CANTILLATION.filter(([, name]) =>
  COMMON_CANTILLATION_NAMES.has(name),
);
const ADDITIONAL_CANTILLATION = ALL_CANTILLATION.filter(
  ([, name]) => !COMMON_CANTILLATION_NAMES.has(name),
);

interface HebrewKeyboardProps {
  readonly onInsert: (text: string) => void;
  readonly onDelete: () => void;
  readonly onClear: () => void;
  readonly error?: string;
}

const MarkKeys = ({
  marks,
  onInsert,
}: {
  marks: readonly (readonly [string, string])[];
  onInsert: (text: string) => void;
}) => (
  <div className="keyboard-keys marks">
    {marks.map(([mark, name]) => (
      <button
        type="button"
        className="hebrew-key mark-key"
        key={name}
        aria-label={`Add ${name}`}
        title={`${name} · U+${mark.codePointAt(0)!.toString(16).toUpperCase()}`}
        onClick={() => onInsert(mark)}
      >
        <span lang="he" dir="rtl" aria-hidden="true">
          {mark === "׃" ? `א${mark}` : `◌${mark}`}
        </span>
        <small>{name}</small>
      </button>
    ))}
  </div>
);

export function HebrewKeyboard({ onInsert, onDelete, onClear, error }: HebrewKeyboardProps) {
  const [hebrewFont, setHebrewFont] = useState<"sans" | "serif">(() =>
    localStorage.getItem("ivritcode-hebrew-font") === "serif" ? "serif" : "sans",
  );

  useEffect(() => {
    document.documentElement.dataset.hebrewFont = hebrewFont;
    localStorage.setItem("ivritcode-hebrew-font", hebrewFont);
  }, [hebrewFont]);

  return (
    <section
      className="hebrew-keyboard"
      aria-label="On-screen Hebrew keyboard"
      data-hebrew-font={hebrewFont}
    >
      <div className="keyboard-heading">
        <div>
          <p className="eyebrow">Hebrew input</p>
          <h3>Letters, niqqud, and cantillation</h3>
        </div>
        <div className="keyboard-heading-tools">
          <p>
            Select a letter, then add its marks. Cantillation is retained as a modifier; its
            computational control meanings are still experimental.
          </p>
          <label className="keyboard-font-control">
            Hebrew display font
            <select
              value={hebrewFont}
              onChange={(event) => setHebrewFont(event.target.value as "sans" | "serif")}
            >
              <option value="sans">Clear sans</option>
              <option value="serif">Scribal serif</option>
            </select>
          </label>
        </div>
      </div>
      {error && (
        <p className="keyboard-error" role="alert">
          {error}
        </p>
      )}
      <div className="keyboard-group">
        <h4>Letters</h4>
        <div className="keyboard-keys letters" dir="rtl">
          {HEBREW_LETTERS.map((letter, index) => (
            <button
              type="button"
              className="hebrew-key"
              key={letter}
              aria-label={`${LETTER_NAMES[index]} (${letter})`}
              title={LETTER_NAMES[index]}
              onClick={() => onInsert(letter)}
            >
              {letter}
            </button>
          ))}
        </div>
      </div>
      <div className="keyboard-lower">
        <div className="keyboard-group">
          <h4>Niqqud · vowel and mode marks</h4>
          <MarkKeys marks={NIQQUD} onInsert={onInsert} />
        </div>
        <div className="keyboard-group">
          <h4>Cantillation · parsed modifiers</h4>
          <MarkKeys marks={COMMON_CANTILLATION} onInsert={onInsert} />
          <details className="additional-cantillation">
            <summary>More marks ({ADDITIONAL_CANTILLATION.length})</summary>
            <p>Recognized marks are preserved in source order.</p>
            <MarkKeys marks={ADDITIONAL_CANTILLATION} onInsert={onInsert} />
          </details>
        </div>
      </div>
      <div className="keyboard-actions">
        <button type="button" onClick={() => onInsert(" ")}>
          Space
        </button>
        <button type="button" onClick={() => onInsert("\n")}>
          New line
        </button>
        <button type="button" onClick={onDelete}>
          Delete grapheme
        </button>
        <button type="button" onClick={onClear}>
          Clear
        </button>
      </div>
    </section>
  );
}
