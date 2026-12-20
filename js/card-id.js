// Stable course identifiers and revision labels. Preserve existing progress keys.
export function cardId(text) {
  let h = 2166136261;
  for (const c of text) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(36);
}
