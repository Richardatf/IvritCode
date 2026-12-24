import { useRef, useState } from "react";
import { MAX_STUDY_CARD_BYTES, parseSourceStudyCard } from "../sourceStudyCard.js";

type Study = ReturnType<typeof parseSourceStudyCard>;
export default function SourceStudyReader() {
  const [study, setStudy] = useState<Study>();
  const [status, setStatus] = useState("No study card selected.");
  const generation = useRef(0);
  const input = useRef<HTMLInputElement>(null);
  return (
    <details className="ivc-inspection" id="source-study-reader">
      <summary>Optional: read a Hidden Threads source card</summary>
      <p>
        Open a public source-study JSON from LuminaNexus for reference only. Nothing is uploaded,
        executed, added to your source editor, or attached to a Run Passport.
      </p>
      <p>
        This checks format and internal consistency, not historical authenticity or the claimed
        catalog hash. Imported material is shown as supplied, with references as plain text.
      </p>
      <label htmlFor="source-study-file">Choose a source-study JSON file (up to 128 KiB)</label>
      <input
        id="source-study-file"
        type="file"
        accept=".json,application/json"
        ref={input}
        onChange={async (event) => {
          const file = event.currentTarget.files?.[0];
          const ticket = ++generation.current;
          setStudy(undefined);
          setStatus(file ? "Reading source card…" : "No study card selected.");
          if (!file) return;
          try {
            if (file.size > MAX_STUDY_CARD_BYTES) throw new Error("Source card exceeds 128 KiB.");
            const parsed = parseSourceStudyCard(JSON.parse(await file.text()));
            if (ticket !== generation.current) return;
            setStudy(parsed);
            setStatus(
              "Source-card format and internal consistency passed. Historical claims not independently verified.",
            );
          } catch (error) {
            if (ticket !== generation.current) return;
            setStatus(
              "Source card rejected: " + (error instanceof Error ? error.message : "Invalid file."),
            );
          }
        }}
      />
      <button
        type="button"
        onClick={() => {
          generation.current++;
          setStudy(undefined);
          setStatus("No study card selected.");
          if (input.current) input.current.value = "";
        }}
      >
        Clear source card
      </button>
      <p role="status">{status}</p>
      {study &&
        (() => {
          const selected = study.selected?.displayedReading ?? study.display;
          return (
            <section aria-label="Imported source study" className="ivc-inspection-result">
              <h3>{study.title}</h3>
              <p>
                Discovery {study.id} · {study.theme} · Reference: {study.reference}
              </p>
              <p>
                <strong>Supplied classification: {study.classification.label}</strong> ·{" "}
                {study.classification.description}
              </p>
              <p>{study.classification.limitation}</p>
              {study.classification.notes.map((note, i) => (
                <p key={i}>{note}</p>
              ))}
              <p>{study.abstract}</p>
              <p>
                <strong>
                  {study.selected ? "Exact selected Word Lab reading" : "Exact displayed text"}:
                </strong>{" "}
                <bdi lang="he">{selected.exactDisplay}</bdi>
              </p>
              {study.selected && (
                <p>
                  <strong>Supplied reading status: {study.selected.readingStatus}</strong> ·{" "}
                  {study.selected.label}. {study.selected.note} {study.labLimitation}
                </p>
              )}
              <p>
                Each token remains separate. The final column folds final forms to canonical letter
                identities; it is not executable source.
              </p>
              {selected.tokens.length > 0 ? (
                <table className="ivc-inspection-table">
                  <caption>Read-only Hebrew comparison</caption>
                  <thead>
                    <tr>
                      <th scope="col">Exact token</th>
                      <th scope="col">Consonants</th>
                      <th scope="col">Canonical letters</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selected.tokens.map((token) => (
                      <tr key={token.startUTF16}>
                        <td>
                          <bdi lang="he">{token.exact}</bdi>
                        </td>
                        <td>
                          <bdi lang="he">{token.normalizedConsonants}</bdi>
                        </td>
                        <td>
                          <bdi lang="he">{token.canonicalLetters}</bdi>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <p>No square Hebrew token found in the selected display.</p>
              )}
              <details className="ivc-full-example">
                <summary>Read supplied source witnesses</summary>
                <p>{study.source.method}</p>
                {study.source.blocks.map((block, i) => (
                  <div key={i}>
                    <h4>{block.heading}</h4>
                    <p>{block.bodyMarkdown}</p>
                    {block.links.map((link, j) => (
                      <p key={j}>
                        {link.label}: {link.url}
                      </p>
                    ))}
                  </div>
                ))}
              </details>
              <p style={{ overflowWrap: "anywhere" }}>
                Claimed catalog SHA-256: {study.catalog.sha256 ?? "Unavailable"} ·{" "}
                {study.catalog.bytes} bytes. {study.catalog.method} Not verified against catalog
                bytes.
              </p>
              <a
                href={"https://luminanexus.org/hidden-threads.html#gem-" + study.id}
                rel="noopener noreferrer"
              >
                Open discovery on LuminaNexus
              </a>
            </section>
          );
        })()}
    </details>
  );
}
