import { createTorusSourceLink } from "../torusSourceHandoff.js";

export function TorusSourceLink({ source }: { source: string }) {
  const link = createTorusSourceLink(source);
  return (
    <details className="advanced-qec" aria-label="Optional photonic loop experiment">
      <summary>Optional: explore this sequence as light</summary>
      <p>
        Open your current first-program text in the Ivrit Torus lab. The independent classical
        optical profile assigns different controls to the letters and supported marks. It does not
        export your VM state, Run Passport, or results, and the imported source will not execute
        until you choose to load and run it.
      </p>
      {link ? (
        <div className="hero-actions">
          <a className="button" href={link} target="_blank" rel="noopener noreferrer">
            Preview sequence in Ivrit Torus
          </a>
          <small>
            Only Hebrew source is included in the link; it may be retained in browser history.
          </small>
        </div>
      ) : (
        <p role="status">
          Use 1–128 square-Hebrew letters with optional marks and spaces. Comments, numerals, and
          other scripts are not transported. The Torus validates supported marks separately.
        </p>
      )}
    </details>
  );
}
