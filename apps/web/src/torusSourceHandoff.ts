export const TORUS_PROFILE = "ivrit-torus-photonic-0.2";
const TORUS_URL = "https://quantumetzchaim.com/ivrit-torus.html";
/** Transport only. No VM state, trace, passport, or token rewriting. */
export function createTorusSourceLink(source: string): string | undefined {
  if (source.length > 1024 || !/[א-ת]/u.test(source) || !/^[\u0590-\u05ff\s]+$/u.test(source))
    return undefined;
  if (Array.from(source).filter((c) => /[א-ת]/u.test(c)).length > 128) return undefined;
  const url = new URL(TORUS_URL);
  url.hash = new URLSearchParams({ "torus-profile": TORUS_PROFILE, source }).toString();
  return url.toString();
}
