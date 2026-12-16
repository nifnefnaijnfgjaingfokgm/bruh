import { esc } from './md.js';

// NFKC folds sub/superscripts. Preserve every digit, sign and locant.
const greek = { alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', sigma: 'σ', pi: 'π' };
const token = /\b(?:alpha|beta|gamma|delta|sigma|pi)\b|./giu;
function fold(part) {
  const plain = part.normalize('NFKC').toLowerCase().replace(/[‐‑‒–—−]/g, '-');
  return greek[plain] || plain;
}
export const searchKey = value => String(value).replace(token, fold);
export function matcher(q) {
  const query = searchKey(q);
  return { test: s => searchKey(s).includes(query), highlight(s) {
    if (!query) return esc(s);
    const positions = [];
    let normalized = '';
    for (const m of s.matchAll(token)) {
      const term = fold(m[0]);
      normalized += term;
      for (let j = 0; j < term.length; j++) positions.push([m.index, m.index + m[0].length]);
    }
    let out = '', end = 0;
    for (let i = normalized.indexOf(query); i !== -1; i = normalized.indexOf(query, i + query.length)) {
      const start = positions[i][0];
      if (start < end) continue;
      out += esc(s.slice(end, start));
      end = positions[i + query.length - 1][1];
      out += '<mark>' + esc(s.slice(start, end)) + '</mark>';
    }
    return out + esc(s.slice(end));
  } };
}
