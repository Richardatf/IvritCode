# Cantillation

Cantillation is a modifier layer attached to Hebrew instructions. The Unicode parser names recognized marks, preserves them in source order, and exposes them in the AST, disassembly, and execution trace. The on-screen keyboard offers a common set directly and keeps the remaining recognized marks in an expandable list.

The keyboard's font selector changes display only. Program identity, normalization, and execution depend on Unicode code points and the versioned language rules, never on a font's glyph shapes.

By default, cantillation remains execution-neutral metadata. Strict mode reports it as unsupported unless a profile that recognizes the mark is explicitly selected.

The Observatory offers the opt-in `prose-experimental-0.1` profile. It exposes a limited project-defined mapping for common prose accents. Each recognized mapping is recorded as a typed `teamimEffects` entry and a trace note. Grouping, separation, and binding effects are currently descriptive metadata: they do not yet build a phrase tree or change letter-register operations. The Sof pasuq mapping ends execution after its host instruction. This experimental behavior is a computational analogy, not a traditional interpretation, and must not be represented as the historical meaning of the marks.

The profile is versioned and disabled by default. Marks outside its mapping remain neutral in permissive mode and are rejected in strict mode. The Psalms/Proverbs/Job accentual system and context-sensitive Masoretic hierarchy are not implemented by this profile.
