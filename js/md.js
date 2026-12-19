// A small Markdown renderer for the study guide's own files:
// headings, paragraphs, lists, tables, bold, links and <details> blocks.
export const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// Links inside the guide point at .md files; turn them into site routes.
export function route(href) {
  const m = href.match(/chapters\/(\d+)-[\w-]+\.md/);
  if (m) return '#/ch/' + Number(m[1]);
  if (/quick-reference\.md/.test(href)) return '#/ref';
  if (/glossary\.md/.test(href)) return '#/glossary';
  if (/README\.md/.test(href)) return '#/';
  return href;
}

export function inline(s) {
  return esc(s)
    .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, t, h) => {
      const r = route(h.replace(/&amp;/g, '&'));
      const ext = /^https?:/i.test(r);
      // Imported notes and cards share this renderer with the course.
      if (!ext && /^[a-z][a-z0-9+.-]*:/i.test(r.replace(/[\x00-\x20]/g,''))) return t;
      return `<a href="${esc(r)}"${ext ? ' target="_blank" rel="noopener"' : ''}>${t}</a>`;
    });
}

export function render(md, { skipTitle = false } = {}) {
  const lines = md.replace(/\r/g, '').split('\n');
  const out = [];
  let i = 0;
  while (i < lines.length) {
    const l = lines[i];
    if (!l.trim()) { i++; continue; }
    if (/^\[Study guide\]/.test(l)) { i++; continue; }  // the guide's own top nav
    if (/^<\/?details>$|^<summary>.*<\/summary>$/.test(l.trim())) { out.push(l.trim()); i++; continue; }
    const h = l.match(/^(#{1,4})\s+(.*)/);
    if (h) {
      if (!(skipTitle && h[1].length === 1)) {
        const id = h[2].toLowerCase().replace(/[^\w]+/g, '-').replace(/^-|-$/g, '');
        out.push(`<h${h[1].length} id="${id}">${inline(h[2])}</h${h[1].length}>`);
      }
      i++; continue;
    }
    if (/^\|/.test(l)) {
      const rows = [];
      while (i < lines.length && /^\|/.test(lines[i])) rows.push(lines[i++]);
      const cells = r => r.replace(/^\||\|$/g, '').split('|').map(c => c.trim());
      const head = cells(rows[0]);
      const body = rows.slice(2).map(cells);
      out.push('<div class="tablewrap"><table><thead><tr>' + head.map(c => `<th>${inline(c)}</th>`).join('') +
        '</tr></thead><tbody>' + body.map(r => '<tr>' + r.map(c => `<td>${inline(c)}</td>`).join('') + '</tr>').join('') +
        '</tbody></table></div>');
      continue;
    }
    if (/^(\d+\.|-)\s/.test(l)) {
      const ordered = /^\d+\./.test(l);
      const items = [];
      while (i < lines.length && /^(\d+\.|-)\s/.test(lines[i])) items.push(lines[i++].replace(/^(\d+\.|-)\s+/, ''));
      const tag = ordered ? 'ol' : 'ul';
      out.push(`<${tag}>` + items.map(t => `<li>${inline(t)}</li>`).join('') + `</${tag}>`);
      continue;
    }
    const para = [];
    while (i < lines.length && lines[i].trim() && !/^(#|\||<|(\d+\.|-)\s)/.test(lines[i])) para.push(lines[i++]);
    if (para.length) out.push(`<p>${inline(para.join(' '))}</p>`);
    else i++;
  }
  return out.join('\n');
}
