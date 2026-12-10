# Cantillation

Cantillation is a modifier layer attached to Hebrew instructions. The Unicode parser names recognized marks, preserves them in source order, and exposes them in the AST, disassembly, and execution trace. The on-screen keyboard offers a common set directly and keeps the remaining recognized marks in an expandable list.

The keyboard's font selector changes display only. Program identity, normalization, and execution depend on Unicode code points and the versioned language rules, never on a font's glyph shapes.

In permissive mode, cantillation is retained as execution-neutral metadata. Strict mode reports it as unsupported because the full structural control model has not been implemented. The modifier registry contains draft analogies for grouping and continuation; these are proposals, not active runtime behavior or claims about the historical meaning of the marks.
