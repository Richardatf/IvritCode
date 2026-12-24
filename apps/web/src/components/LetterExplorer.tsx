import { useState } from "react";
import {
  getCanonicalRegistry,
  findLetter,
  renderLetter,
  type ScriptKey,
} from "../../../../src/scriptRegistry.mjs";
import { HEBREW_LETTERS, ALEPH_OLAM_INDEX } from "@ivritcode/core";
import {
  INSPECTION_PROFILE,
  INSPECTION_SEED_SOURCE,
  inspectScriptContext,
  type InspectionPreview,
} from "../scriptContextInspection.js";
import { INVERSE_PROFILE, previewScriptInverse } from "../scriptInversePreview.js";
import { hasReversiblePair, PAIR_PROFILE, previewReversiblePair } from "../scriptPairPreview.js";
import SourceStudyReader from "./SourceStudyReader.js";
import "./LetterExplorer.css";

const registry = getCanonicalRegistry();
const SCRIPT_LABELS: Record<ScriptKey, string> = {
  MODERN_HEBREW: "Square Hebrew",
  ARAMAIC: "Aramaic (source-specific)",
  IMPERIAL_ARAMAIC: "Imperial Aramaic (reference)",
  SAMARITAN: "Samaritan (reference)",
  PALEO_HEBREW: "Paleo-Hebrew",
  PHOENICIAN: "Phoenician",
  PROTO_CANAANITE: "Proto-Canaanite",
  PROTO_SINAITIC: "Proto-Sinaitic",
};

export default function LetterExplorer() {
  const [token, setToken] = useState("ALEPH");
  const [script, setScript] = useState<ScriptKey>("MODERN_HEBREW");
  const [preview, setPreview] = useState<InspectionPreview>();
  const [inspectionError, setInspectionError] = useState("");
  const [inverse, setInverse] = useState<ReturnType<typeof previewScriptInverse>>();
  const [pair, setPair] = useState<ReturnType<typeof previewReversiblePair>>();
  const discardPreview = () => {
    setPair(undefined);
    setPreview(undefined);
    setInverse(undefined);
    setInspectionError("");
  };
  const letter = findLetter(registry, token);
  if (!letter) return null;
  const rep = letter.representations[script];
  const unavailable = rep.availability === "source-required";

  return (
    <section className="ivc-letter-explorer" aria-labelledby="letter-explorer-title">
      <header>
        <p className="ivc-kicker">IvritCode Script Registry · {registry.version}</p>
        <h2 id="letter-explorer-title">Letter Explorer</h2>
        <p>
          One canonical letter identity, rendered through different scripts. Changing the display
          never changes the program.
        </p>
      </header>
      <div className="ivc-letter-controls">
        <label>
          Letter
          <select
            value={token}
            onChange={(event) => {
              setToken(event.target.value);
              discardPreview();
            }}
          >
            {registry.letters.map((item) => (
              <option key={item.id} value={item.machine_token}>
                {item.name} · {item.hebrew_name}
              </option>
            ))}
          </select>
        </label>
        <div className="ivc-script-switcher" role="group" aria-label="Script layer">
          {(Object.keys(SCRIPT_LABELS) as ScriptKey[]).map((key) => (
            <button
              key={key}
              type="button"
              aria-pressed={script === key}
              onClick={() => {
                setScript(key);
                discardPreview();
              }}
            >
              {SCRIPT_LABELS[key]}
            </button>
          ))}
        </div>
      </div>
      <div className="ivc-letter-stage" aria-live="polite">
        <div
          className={"ivc-glyph" + (unavailable ? " ivc-glyph-unavailable" : "")}
          dir={unavailable ? "ltr" : "rtl"}
        >
          {unavailable ? "Source-specific glyph required" : renderLetter(letter, script)}
        </div>
        <div className="ivc-letter-identity">
          <strong>{letter.name}</strong>
          <span>{letter.id}</span>
          <span>Machine token: {letter.machine_token}</span>
        </div>
      </div>
      <dl className="ivc-letter-metadata">
        <div>
          <dt>Hebrew</dt>
          <dd dir="rtl">{letter.hebrew_name}</dd>
        </div>
        <div>
          <dt>Transliteration</dt>
          <dd>{letter.transliteration}</dd>
        </div>
        <div>
          <dt>Gematria</dt>
          <dd>{letter.gematria}</dd>
        </div>
        <div>
          <dt>Layer</dt>
          <dd>{SCRIPT_LABELS[script]}</dd>
        </div>
        <div>
          <dt>Status</dt>
          <dd>{unavailable ? "Source required" : rep.status}</dd>
        </div>
        <div>
          <dt>Confidence</dt>
          <dd>{rep.confidence}</dd>
        </div>
        <div>
          <dt>Unicode</dt>
          <dd>{rep.unicode ?? "Not assigned here"}</dd>
        </div>
        {rep.unicode_name && (
          <div>
            <dt>Unicode character name</dt>
            <dd>{rep.unicode_name}</dd>
          </div>
        )}
        {rep.final_glyph && (
          <div>
            <dt>Final form</dt>
            <dd lang="he" dir="rtl">
              {rep.final_glyph}
            </dd>
          </div>
        )}
      </dl>
      {script === "SAMARITAN" && (
        <div className="ivc-reconstruction-note">
          <strong>Living script · Unicode reference only.</strong>
          <p>
            {registry.scripts[script].note} This reference compares the 22 consonant identities, not
            language, pronunciation, vowel systems or historical spelling. It does not reconstruct
            Paleo-Hebrew.
          </p>
          <p>
            <a href="https://www.unicode.org/charts/PDF/U0800.pdf">Samaritan Unicode chart</a> ·{" "}
            <a href="https://www.unicode.org/wg2/docs/n3377.pdf">Samaritan encoding proposal</a> ·{" "}
            <a href="https://www.unicode.org/versions/Unicode17.0.0/core-spec/chapter-9/">
              Standard §9.4
            </a>
          </p>
          <p>Font: Noto Sans Samaritan · OFL 1.1.</p>
        </div>
      )}
      {script === "IMPERIAL_ARAMAIC" && (
        <div className="ivc-reconstruction-note">
          <strong>Unicode reference only, not a manuscript facsimile.</strong>
          <p>
            {registry.scripts[script].note} These characters are a modern digital representation of
            a historical alphabet. The linked proposal includes a 440 BCE Elephantine quitclaim as
            evidence, but the displayed font is not that papyrus.
          </p>
          <p>
            <a href="https://www.unicode.org/charts/PDF/U10840.pdf">Unicode chart</a> ·{" "}
            <a href="https://www.unicode.org/wg2/docs/n3339.pdf">Historical encoding proposal</a> ·{" "}
            <a href="https://www.unicode.org/versions/Unicode17.0.0/core-spec/chapter-10/">
              Standard §10.4
            </a>
          </p>
          <p>Font: Noto Sans Imperial Aramaic · OFL 1.1.</p>
        </div>
      )}
      {unavailable && (
        <p className="ivc-reconstruction-note">
          {registry.scripts[script].note} No substitute glyph is presented as historical evidence.
        </p>
      )}
      <details className="ivc-inspection" id="script-context-inspect">
        <summary>Experimental: inspect this letter as an operation</summary>
        <p>
          Choose a script for display, then explicitly inspect one operation in the letter-only
          symbolic VM. This is distinct from the typed IvritCode 0.1 compiler and QASM projection.
          The fixed example will not alter your program, registers, trace, or Run Passport.
        </p>
        <p>
          Neither the ancient glyph nor its typography gives the instruction a historical or
          religious computational meaning.
        </p>
        <button
          className="primary"
          type="button"
          disabled={unavailable}
          onClick={() => {
            try {
              setPair(undefined);
              setInverse(undefined);
              setPreview(
                inspectScriptContext({
                  profile: INSPECTION_PROFILE,
                  intent: "inspect",
                  canonicalId: letter.id,
                  script,
                }),
              );
              setInspectionError("");
            } catch (reason) {
              setPreview(undefined);
              setInspectionError(reason instanceof Error ? reason.message : String(reason));
            }
          }}
        >
          Preview one operation
        </button>
        {unavailable && (
          <p>
            Choose an available encoded script representation for this preview. This historical
            layer needs a source-specific glyph first.
          </p>
        )}
        {letter.machine_token === "BET" && (
          <div className="ivc-inverse-preview">
            <p>
              <strong>Experimental inverse:</strong> unmarked Bet adds paired registers modulo 22.
              Subtracting the unchanged first-half digit from the corresponding second-half digit
              exactly restores that pair. This does not reverse a VM run or its history.
            </p>
            <button
              type="button"
              disabled={unavailable}
              onClick={() => {
                discardPreview();
                try {
                  setInverse(
                    previewScriptInverse({
                      profile: INVERSE_PROFILE,
                      intent: "inverse-preview",
                      canonicalId: letter.id,
                      script,
                    }),
                  );
                } catch (reason) {
                  setInspectionError(reason instanceof Error ? reason.message : String(reason));
                }
              }}
            >
              Preview Bet inverse
            </button>
            {inverse && (
              <section aria-label="Inverse inspection result" className="ivc-inspection-result">
                <p role="status">
                  <strong>
                    All 23 example registers restored exactly. No live state committed.
                  </strong>
                </p>
                <p>
                  {inverse.profile} · explicit {inverse.intent}. Display: {SCRIPT_LABELS[script]}{" "}
                  <span className="ivc-small-glyph" dir="rtl">
                    {inverse.forward.displayGlyph}
                  </span>
                  . Canonical instruction:{" "}
                  <span lang="he" dir="rtl">
                    ב
                  </span>
                  .
                </p>
                <p>
                  Example forward addition → independent inverse subtraction → checked forward
                  replay. Aleph Olam stays {inverse.forward.deterministicSeed}.
                </p>
                <details className="ivc-full-example">
                  <summary>Show verified round trip (23 positions)</summary>
                  <p>
                    <strong>Before:</strong>{" "}
                    <span dir="ltr">{inverse.forward.before.join(", ")}</span>
                  </p>
                  <p>
                    <strong>After Bet:</strong>{" "}
                    <span dir="ltr">{inverse.forward.hypotheticalAfter.join(", ")}</span>
                  </p>
                  <p>
                    <strong>Restored:</strong> <span dir="ltr">{inverse.restored.join(", ")}</span>
                  </p>
                </details>
                <button type="button" onClick={discardPreview}>
                  Discard inverse preview
                </button>
              </section>
            )}
          </div>
        )}
        {hasReversiblePair(letter.id) && (
          <div className="ivc-inverse-preview">
            <p>
              <strong>Reversible pair:</strong> unmarked Zayin and Chet add and subtract one
              modulo 22 on the visible digits; unmarked Nun negates all 23 digits and is its own
              inverse. These are existing VM operations, independent of script.
            </p>
            <button
              type="button"
              disabled={unavailable}
              onClick={() => {
                discardPreview();
                try {
                  setPair(previewReversiblePair({
                    profile: PAIR_PROFILE, intent: "reversible-pair", canonicalId: letter.id, script,
                  }));
                } catch (reason) {
                  setInspectionError(reason instanceof Error ? reason.message : String(reason));
                }
              }}
            >
              Preview reversible pair
            </button>
            {pair && (
              <section aria-label="Reversible pair result" className="ivc-inspection-result">
                <p role="status"><strong>Both canonical operations restored all 23 example registers. No live state committed.</strong></p>
                <p>{pair.profile} · separate display context: {SCRIPT_LABELS[script]}.</p>
                <p>Display: <bdi className="ivc-small-glyph">{pair.forward.displayGlyph}</bdi> → <bdi className="ivc-small-glyph">{pair.inverseGlyph}</bdi>. Canonical source: <bdi lang="he">{pair.forward.canonicalSource}</bdi> → <bdi lang="he">{pair.inverseSource}</bdi>.</p>
                <details className="ivc-full-example">
                  <summary>Show verified pair round trip (23 positions)</summary>
                  <p><strong>Before:</strong> <span dir="ltr">{pair.forward.before.join(", ")}</span></p>
                  <p><strong>After first:</strong> <span dir="ltr">{pair.forward.hypotheticalAfter.join(", ")}</span></p>
                  <p><strong>Restored:</strong> <span dir="ltr">{pair.restored.join(", ")}</span></p>
                </details>
                <button type="button" onClick={discardPreview}>Discard pair preview</button>
              </section>
            )}
          </div>
        )}
        {inspectionError && <p role="alert">{inspectionError}</p>}
        {!preview && !inverse && !pair && !inspectionError && (
          <p className="ivc-inspect-pending" role="status">
            No inspection performed.
          </p>
        )}
        {preview && (
          <section aria-label="Inspection result" className="ivc-inspection-result">
            <p className="ivc-inspect-status" role="status">
              <strong>Preview only: 1 sandbox operation; no state committed.</strong>
            </p>
            <dl className="ivc-letter-metadata ivc-inspection-metadata">
              <div>
                <dt>Display context</dt>
                <dd>
                  {SCRIPT_LABELS[script]} ·{" "}
                  <span dir="rtl" className="ivc-small-glyph">
                    {preview.displayGlyph}
                  </span>
                </dd>
              </div>
              <div>
                <dt>Canonical instruction executed in sandbox</dt>
                <dd>
                  <span dir="rtl" lang="he">
                    {preview.canonicalSource}
                  </span>{" "}
                  · {preview.operation}
                </dd>
              </div>
              <div>
                <dt>Invocation</dt>
                <dd>
                  {preview.profile} / {preview.intent} · VM {preview.engineVersion}
                </dd>
              </div>
              <div>
                <dt>Example seed source</dt>
                <dd>
                  <span dir="rtl" lang="he">
                    {INSPECTION_SEED_SOURCE}
                  </span>{" "}
                  · deterministic seed {preview.deterministicSeed}
                </dd>
              </div>
            </dl>
            <p>
              {preview.changes.length
                ? `${preview.changes.length} of 23 positions would change in this example.`
                : "No positions would change in this example."}
            </p>
            {preview.changes.length > 0 && (
              <table className="ivc-inspection-table">
                <caption>Changed positions: what would happen in the separate example</caption>
                <thead>
                  <tr>
                    <th scope="col">Position</th>
                    <th scope="col">Before</th>
                    <th scope="col">Hypothetical after</th>
                  </tr>
                </thead>
                <tbody>
                  {preview.changes.map((change) => (
                    <tr key={change.index}>
                      <th scope="row">
                        {change.index === ALEPH_OLAM_INDEX
                          ? "Aleph Olam"
                          : HEBREW_LETTERS[change.index]}
                      </th>
                      <td>{change.before}</td>
                      <td>{change.after}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            <details className="ivc-full-example">
              <summary>Show complete example vectors (23 positions)</summary>
              <p>
                Alphabet positions Aleph–Tav, then Aleph Olam. Values are base-22 digits shown as
                decimal integers.
              </p>
              <p>
                <strong>Before:</strong> <span dir="ltr">{preview.before.join(", ")}</span>
              </p>
              <p>
                <strong>Hypothetical after:</strong>{" "}
                <span dir="ltr">{preview.hypotheticalAfter.join(", ")}</span>
              </p>
            </details>
            <button type="button" onClick={discardPreview}>
              Discard inspection
            </button>
          </section>
        )}
      </details>
      <SourceStudyReader />
      <p>
        Explore the historical evidence and script comparisons in the{" "}
        <a href="https://luminanexus.org/script-museum.html#compare" rel="noopener noreferrer">
          LuminaNexus Script Museum
        </a>
        .
      </p>
    </section>
  );
}
