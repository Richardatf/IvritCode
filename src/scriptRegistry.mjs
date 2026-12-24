import rawRegistry from "../script-registry.json" with { type: "json" };

const TOKENS =
  "ALEPH BET GIMEL DALET HE VAV ZAYIN CHET TET YOD KAF LAMED MEM NUN SAMEKH AYIN PE TSADI QOF RESH SHIN TAV".split(
    " ",
  );
const MODERN = Array.from("אבגדהוזחטיכלמנסעפצקרשת");
const FIELDS = [
  "machine_token",
  "index",
  "name",
  "hebrew_name",
  "gematria",
  "transliteration",
  "modern_glyph",
  "modern_unicode",
  "phoenician_glyph",
  "phoenician_unicode",
  "phoenician_unicode_name",
];
const SCRIPTS = [
  "MODERN_HEBREW",
  "ARAMAIC",
  "IMPERIAL_ARAMAIC",
  "SAMARITAN",
  "PALEO_HEBREW",
  "PHOENICIAN",
  "PROTO_CANAANITE",
  "PROTO_SINAITIC",
];
const FINALS = { KAF: "ך", MEM: "ם", NUN: "ן", PE: "ף", TSADI: "ץ" };
const GLYPH_SCRIPTS = new Set(["MODERN_HEBREW", "PHOENICIAN", "IMPERIAL_ARAMAIC", "SAMARITAN"]);
const ALIASES = { MODERN: "MODERN_HEBREW", PALEO: "PALEO_HEBREW", PROTO: "PROTO_CANAANITE" };
const code = (glyph) => "U+" + glyph.codePointAt(0).toString(16).toUpperCase().padStart(4, "0");

export function validateRegistry(registry) {
  if (registry?.schema !== "ivritcode.script-registry" || !/^2\.0\./.test(registry.version ?? "")) {
    throw new Error("Unsupported IvritCode script registry schema/version.");
  }
  if (JSON.stringify(registry.letter_record_fields) !== JSON.stringify(FIELDS)) {
    throw new Error("Invalid IvritCode registry row fields.");
  }
  if (!Array.isArray(registry.letters) || registry.letters.length !== 22) {
    throw new Error("IvritCode registry must contain exactly 22 canonical Hebrew letters.");
  }
  for (const key of SCRIPTS) {
    const script = registry.scripts?.[key],
      defaults = registry.representation_defaults?.[key];
    if (
      script?.id !== "IVC:SCRIPT:" + key ||
      !script.name ||
      script.direction !== "RTL" ||
      !defaults?.status ||
      !defaults.confidence ||
      (!GLYPH_SCRIPTS.has(key) && defaults.requires_provenance !== true)
    ) {
      throw new Error("Invalid script provenance: " + key);
    }
  }
  const reference = registry.scripts.IMPERIAL_ARAMAIC.reference;
  const referenceNames =
    "ALEPH BETH GIMEL DALETH HE WAW ZAYIN HETH TETH YODH KAPH LAMEDH MEM NUN SAMEKH AYIN PE SADHE QOPH RESH SHIN TAW"
      .split(" ")
      .map((name) => "IMPERIAL ARAMAIC LETTER " + name);
  if (
    reference?.kind !== "UNICODE_REFERENCE" ||
    reference.unicode_start !== 0x10840 ||
    JSON.stringify(reference.unicode_names) !== JSON.stringify(referenceNames) ||
    reference.chart !== "https://www.unicode.org/charts/PDF/U10840.pdf" ||
    reference.evidence !== "https://www.unicode.org/wg2/docs/n3339.pdf"
  )
    throw new Error("Invalid Imperial Aramaic Unicode reference provenance.");
  const samaritan = registry.scripts.SAMARITAN.reference;
  const samaritanNames =
    "ALAF BIT GAMAN DALAT IY BAA ZEN IT TIT YUT KAAF LABAT MIM NUN SINGAAT IN FI TSAADIY QUF RISH SHAN TAAF"
      .split(" ")
      .map((name) => "SAMARITAN LETTER " + name);
  if (
    samaritan?.kind !== "UNICODE_REFERENCE" ||
    samaritan.unicode_start !== 0x800 ||
    JSON.stringify(samaritan.unicode_names) !== JSON.stringify(samaritanNames) ||
    samaritan.chart !== "https://www.unicode.org/charts/PDF/U0800.pdf" ||
    samaritan.context !== "https://www.unicode.org/versions/Unicode17.0.0/core-spec/chapter-9/" ||
    samaritan.evidence !== "https://www.unicode.org/wg2/docs/n3377.pdf" ||
    samaritan.font !== "Noto Sans Samaritan" ||
    samaritan.license !== "OFL-1.1"
  )
    throw new Error("Invalid Samaritan Unicode reference provenance.");
  for (const [index, row] of registry.letters.entries()) {
    const glyph = MODERN[index],
      phoenician = String.fromCodePoint(0x10900 + index);
    const gematria = index < 9 ? index + 1 : index < 18 ? (index - 8) * 10 : (index - 17) * 100;
    if (
      !Array.isArray(row) ||
      row.length !== FIELDS.length ||
      row[0] !== TOKENS[index] ||
      row[1] !== index + 1 ||
      row[4] !== gematria ||
      row[6] !== glyph ||
      row[7] !== code(glyph) ||
      row[8] !== phoenician ||
      row[9] !== code(phoenician) ||
      ![2, 3, 5, 10].every((i) => typeof row[i] === "string" && row[i].length > 0)
    ) {
      throw new Error("Invalid canonical letter row " + (index + 1));
    }
  }
  if (
    Object.keys(registry.modern_final_forms ?? {}).length !== 5 ||
    !Object.entries(FINALS).every(([key, glyph]) => registry.modern_final_forms[key] === glyph)
  ) {
    throw new Error("Invalid modern final forms.");
  }
  const meta = registry.meta_states?.ALEPH_OLAM;
  if (
    meta?.id !== "IVC:META:ALEPH_OLAM" ||
    meta.is_hebrew_letter !== false ||
    meta.historical_script_member !== false
  ) {
    throw new Error("Aleph Olam is a meta-state, not a historical letter.");
  }
  return true;
}

export function normalizeRegistry(registry) {
  validateRegistry(registry);
  const letters = registry.letters.map((row) => {
    const [
      machine_token,
      index,
      name,
      hebrew_name,
      gematria,
      transliteration,
      glyph,
      unicode,
      phoenicianGlyph,
      phoenicianCode,
      phoenicianName,
    ] = row;
    const representations = Object.fromEntries(
      SCRIPTS.map((key) => {
        const defaults = registry.representation_defaults[key];
        const form =
          key === "MODERN_HEBREW"
            ? {
                glyph,
                unicode,
                ...(FINALS[machine_token] ? { final_glyph: FINALS[machine_token] } : {}),
              }
            : key === "PHOENICIAN"
              ? { glyph: phoenicianGlyph, unicode: phoenicianCode, unicode_name: phoenicianName }
              : key === "IMPERIAL_ARAMAIC" || key === "SAMARITAN"
                ? {
                    glyph: String.fromCodePoint(
                      registry.scripts[key].reference.unicode_start + index - 1,
                    ),
                    unicode: code(
                      String.fromCodePoint(
                        registry.scripts[key].reference.unicode_start + index - 1,
                      ),
                    ),
                    unicode_name: registry.scripts[key].reference.unicode_names[index - 1],
                    reference_kind: "UNICODE_REFERENCE",
                  }
                : {};
        return [
          key,
          {
            ...defaults,
            ...form,
            availability: GLYPH_SCRIPTS.has(key) ? "available" : "source-required",
          },
        ];
      }),
    );
    return {
      id: "IVC:LETTER:" + machine_token,
      index,
      name,
      hebrew_name,
      gematria,
      transliteration,
      machine_token,
      representations,
    };
  });
  return { ...registry, letters };
}

// Bundled from the sole source JSON at build time, so no missing runtime asset or remote request.
export function getCanonicalRegistry() {
  return normalizeRegistry(rawRegistry);
}

const cache = new Map();
export async function loadScriptRegistry(url) {
  if (!url) return getCanonicalRegistry();
  if (cache.has(url)) return cache.get(url);
  const response = await fetch(url);
  if (!response.ok)
    throw new Error(`Unable to load IvritCode script registry (${response.status})`);
  const result = normalizeRegistry(await response.json());
  cache.set(url, result);
  return result;
}

export function findLetter(registry, token) {
  if (!registry || !token) return null;
  const normalized = String(token).toUpperCase();
  const letters = Array.isArray(registry.letters?.[0])
    ? normalizeRegistry(registry).letters
    : registry.letters;
  return (
    letters?.find(
      (letter) =>
        letter.machine_token === normalized ||
        letter.id === normalized ||
        letter.representations.MODERN_HEBREW.glyph === token ||
        letter.representations.MODERN_HEBREW.final_glyph === token ||
        letter.representations.PHOENICIAN.glyph === token ||
        letter.representations.IMPERIAL_ARAMAIC.glyph === token ||
        letter.representations.SAMARITAN.glyph === token,
    ) ?? null
  );
}

export function renderLetter(letter, script = "MODERN_HEBREW", { finalForm = false } = {}) {
  const key = String(script).toUpperCase();
  const form = letter?.representations?.[ALIASES[key] ?? key];
  if (form?.availability !== "available") return "";
  return finalForm && form.final_glyph ? form.final_glyph : (form.glyph ?? "");
}

export function availableScripts(letter) {
  return Object.entries(letter?.representations ?? {}).map(([id, form]) => ({ id, ...form }));
}
