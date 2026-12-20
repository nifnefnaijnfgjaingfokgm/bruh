"""Pages that search engines can read: the app itself uses #/ links, which search engines don't index.

Writes p/ (an index, a page per topic, the glossary, quick reference and reagent table) and sitemap.xml.
Each page links into the app. Run after changing anything in guide/ or data/:
    python -I -X utf8 tools/build_static.py
"""
import html, json, re, shutil
from pathlib import Path

SITE = Path(__file__).resolve().parent.parent
OUT = SITE / 'p'
BASE = 'https://nifnefnaijnfgjaingfokgm.github.io/bruh/'
E = lambda s: html.escape(str(s), quote=True)

CSS = """body{font:16px/1.6 system-ui,sans-serif;max-width:48rem;margin:0 auto;padding:1rem;color:#1d2b3a;background:#f6f1e4}
a{color:#22614f}h1{font-size:1.7rem;line-height:1.3}h2{font-size:1.25rem;margin:.4rem 0}h3{font-size:1.05rem;margin:.6rem 0 0}
.box{background:#fffdf6;border:1px solid #d9d0bc;border-radius:10px;padding:.6rem 1rem;margin:.9rem 0;overflow-x:auto}.muted{color:#55616a;font-size:.9rem}
.cta{display:inline-block;background:#2f6f5e;color:#fff;padding:.45rem .9rem;border-radius:8px;text-decoration:none;font-weight:600;margin:0 .4rem .4rem 0}
li{margin:.35rem 0}table{border-collapse:collapse;width:100%}th{text-align:left}th,td{border-top:1px solid #d9d0bc;padding:.3rem .6rem .3rem 0;vertical-align:top}
summary{cursor:pointer;color:#22614f}.nav{display:flex;justify-content:space-between;gap:1rem}
@media(prefers-color-scheme:dark){body{background:#101b1e;color:#dfe9e6}.box{background:#17262a;border-color:#2d4046}a,summary{color:#7fdcbf}.cta{color:#fff}.muted{color:#a3b3b1}th,td{border-color:#2d4046}}
@media print{
  body{max-width:none;color:#000;background:#fff;padding:0;font-size:11pt}
  .box{background:none;border:0;margin:.5rem 0;padding:0}
  .nav,.cta,body>p:first-child{display:none}
  h1,h2,h3,summary{break-after:avoid}
  li,tr{break-inside:avoid}
  details::details-content{display:block;content-visibility:visible}
  details summary{display:none}
  a{color:inherit}
}
"""
# Counts the visit like the app does: the section only (/bruh/p/topic/), never which page in it.
COUNT = """// Expose solutions on paper and restore the reader's choices afterwards.
let openedForPrint = [];
addEventListener('beforeprint', () => {
  for (const e of document.querySelectorAll('details:not([open])')) {
    openedForPrint.push(e);
    e.open = true;
  }
});
addEventListener('afterprint', () => {
  for (const e of openedForPrint) e.open = false;
  openedForPrint = [];
});
// Match the app's local preference. Static pages all use the same category.
import('../js/visits.js').then(m => m.countVisit('#/learn')).catch(() => {});
"""
urls = []


def clip(s, n):
    return s if len(s) <= n else s[:n].rsplit(' ', 1)[0].rstrip(' ,;:.(') + '…'


def page(path, title, desc, body):
    up = '../' * path.count('/')
    url = re.sub(r'index\.html$', '', path)
    doc = f"""<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{E(title)}</title><meta name="description" content="{E(desc)}"><link rel="canonical" href="{BASE}{url}">
<link rel="icon" href="{up}icon.svg" type="image/svg+xml"><link rel="stylesheet" href="{up}p/p.css"><script src="{up}p/count.js" defer></script></head><body>
<p class="muted"><a href="{up}">Isomentor</a> · <a href="{up}p/">All topics</a> · <a href="{up}p/quick-reference.html">Quick reference</a> · <a href="{up}p/glossary.html">Glossary</a> · <a href="{up}p/reagents.html">Reagents</a></p>
{body}
<p class="muted">Free to study with. Written for this site and not yet reviewed by a chemist; <a href="{up}#/about/checks">what is checked, and how to flag a mistake</a>.<br>© 2026 Isomentor. All rights reserved.</p>
</body></html>
"""
    f = SITE / path
    f.parent.mkdir(parents=True, exist_ok=True)
    f.write_text(doc, 'utf-8', newline='\n')
    urls.append(url)


# ---- the parts of js/md.js the guide uses, with links to these pages instead of the app's routes ----
def make_render(chapters, up):
    def route(h):
        if h.startswith('#/'): return up + '../' + h
        m = re.search(r'chapters/(\d+)-[\w-]+\.md', h)
        if m: return f'{up}topic/{chapters[int(m[1])]["slug"]}.html'
        for name in ('quick-reference', 'glossary'):
            if name + '.md' in h: return f'{up}{name}.html' + (h[h.index('#'):] if '#' in h else '')
        return up if 'README.md' in h else h

    def inline(s):
        s = re.sub(r'\*\*(.+?)\*\*', r'<b>\1</b>', E(s))
        s = re.sub(r'`([^`]+)`', r'<code>\1</code>', s)
        return re.sub(r'\[([^\]]+)\]\(([^)]+)\)', lambda m: f'<a href="{route(m[2])}">{m[1]}</a>', s)

    def render(md):
        lines, out, i = md.replace('\r', '').split('\n'), [], 0
        item = re.compile(r'(\d+\.|-)\s+')
        while i < len(lines):
            l = lines[i]
            if not l.strip() or l.startswith('[Study guide]'): i += 1
            elif re.match(r'</?details>$|<summary>.*</summary>$', l.strip()): out.append(l.strip()); i += 1
            elif m := re.match(r'(#{1,4})\s+(.*)', l):
                n = len(m[1]); slug = re.sub(r'[^\w]+', '-', m[2].lower(), flags=re.A).strip('-')
                out.append(f'<h{n} id="{slug}">{inline(m[2])}</h{n}>'); i += 1
            elif l.startswith('|'):
                rows = []
                while i < len(lines) and lines[i].startswith('|'):
                    rows.append([c.strip() for c in lines[i].strip().strip('|').split('|')]); i += 1
                cells = lambda r, t: '<tr>' + ''.join(f'<{t}>{inline(c)}</{t}>' for c in r) + '</tr>'
                out.append('<div class="box"><table>' + cells(rows[0], 'th') + ''.join(cells(r, 'td') for r in rows[2:]) + '</table></div>')
            elif item.match(l):
                tag, items = ('ul' if l[0] == '-' else 'ol'), []
                while i < len(lines) and item.match(lines[i]): items.append(item.sub('', lines[i], count=1)); i += 1
                out.append(f'<{tag}>' + ''.join(f'<li>{inline(t)}</li>' for t in items) + f'</{tag}>')
            else:
                para = []
                while i < len(lines) and lines[i].strip() and not re.match(r'(#|\||<|(\d+\.|-)\s)', lines[i]): para.append(lines[i]); i += 1
                if para: out.append(f'<p>{inline(" ".join(para))}</p>')
                else: raise SystemExit(f'Markdown this script cannot read: {l!r}')
        return '\n'.join(out)
    return inline, render


def main():
    load = lambda p: json.loads((SITE / p).read_text('utf-8'))
    guide, practice, reagents, mechs = load('guide/index.json'), load('data/practice.json'), load('data/reagents.json'), load('data/mechanisms.json')
    notes = load('data/notes.json').get('mech', {})
    flash = [l.split('\t') for l in (SITE / 'guide/flashcards.tsv').read_text('utf-8').replace('\r', '').split('\n') if l]
    chapters = {c['number']: c for c in guide['chapters']}
    shutil.rmtree(OUT, ignore_errors=True); OUT.mkdir()
    (OUT / 'p.css').write_text(CSS, 'utf-8', newline='\n'); (OUT / 'count.js').write_text(COUNT, 'utf-8', newline='\n')
    urls.append('')
    qa = lambda qs, rich: ''.join(f'<li>{rich(q)}<details><summary>Show answer</summary><p>{rich(a)}</p></details></li>' for q, a in qs)
    inline, render_lesson = make_render(chapters, '../')
    to = lambda c: f'<a href="{c["slug"]}.html">{c["number"]}. {E(c["title"])}</a>'

    for n, c in chapters.items():
        qs = [(q['prompt'], q['answer']) for q in c['questions']] + [(p[1], p[2]) for p in practice if p[0] == n]
        asked = {q for q, _ in qs}
        cards = [(f[0], f[1]) for f in flash if f'ch-{n:02d}' in f[2].split() and f[0] not in asked]
        ms, rs = [m for m in mechs if m['ch'] == n], [r for r in reagents if r['ch'] == n]
        action = {
            1: ('workshop/charge', 'Work through formal charge'),
            2: ('changes', 'Compare drawings of one molecule'), 3: ('workshop/acid', 'Predict a proton transfer'),
            4: ('butane', 'Rotate butane'), 5: ('workshop/stereo', 'Assign R and S'),
            6: ('mech/intro', 'Draw your first curved arrows'), 11: ('studio', 'Work backwards from a target'),
            14: ('spec/evidence', 'Compare infrared spectra'), 15: ('spec/evidence', 'Interpret proton NMR'),
            17: ('aromatic', 'Decide whether a ring is aromatic'), 19: ('workshop/carbonyl', 'Compare two carbonyls')
        }.get(n)
        lab = f' · <a href="../../#/{action[0]}">{action[1]}</a>' if action else ''
        body = f"""<p class="muted">{E(c['module'])} · topic {n} of {len(chapters)}</p><h1>{E(c['title'])}</h1><p><b>Goal:</b> {inline(c['objective'])}</p>"""
        if c['prerequisites']: body += '<p class="muted">Review first if needed: ' + ' · '.join(to(chapters[p]) for p in c['prerequisites']) + '</p>'
        body += f"""<div class="box"><h2>What to learn</h2><ul>{''.join(f'<li>{inline(t)}</li>' for t in c['takeaways'])}</ul></div>
<p><a class="cta" href="../../#/ch/{n}/quiz">Try this lesson</a> <a href="#example">Preview a question</a>{lab}</p>
<p class="muted">Free, untimed practice for this topic. <a href="../../#/ch/{n}">Open the lesson in Isomentor</a></p>"""
        # The introduction, overview and practice section already have structured templates.
        md = (SITE / 'guide' / c['markdown']).read_text('utf-8')
        for section in re.split(r'(?m)^## ', md)[1:]:
            title, _, content = section.partition('\n')
            if title.strip() in ('What to learn', 'Practice'): continue
            body += '<div class="box">' + render_lesson('## ' + section) + '</div>'
        if ms:
            body += '<div class="box" id="mechanisms"><h2>Mechanisms</h2><p>Draw curved arrows to track electrons from one step to the next. Check each source and destination before continuing.</p>'
            for m in ms:
                x = notes.get(m['id'], {})
                body += f'<h3>{E(m["title"])}</h3><p>{inline(m["summary"])}</p>'
                body += ''.join(f'<p><b>{label}:</b> {inline(x[k])}</p>' for k, label in (('conditions', 'Conditions'), ('whynot', 'Why not another path')) if x.get(k))
                body += f'<p><a href="../../#/mech/{m["id"]}">Draw the arrows yourself</a></p>'
            body += '</div>'
        if rs: body += '<div class="box"><h2>Reagents</h2><table><tr><th>Reagent</th><th>What it does</th></tr>' + ''.join(f'<tr><td><b>{E(r["r"])}</b></td><td>{inline(r["does"])}</td></tr>' for r in rs) + '</table></div>'
        body += f'<div class="box" id="example"><h2>Practice questions</h2><p class="muted">Answer from memory before you look.</p><ol>{qa(qs, inline)}</ol></div>'
        if cards: body += f'<div class="box"><h2>More quick questions</h2><ul>{qa(cards, inline)}</ul></div>'
        prev, nxt = chapters.get(n - 1), chapters.get(n + 1)
        body += f'<p class="nav"><span>{"← " + to(prev) if prev else ""}</span><span>{to(nxt) + " →" if nxt else ""}</span></p>'
        page(f'p/topic/{c["slug"]}.html', f'{c["title"]}: organic chemistry notes and practice | Isomentor', clip(c['objective'], 99) + (' Try curved arrows with step-by-step feedback.' if ms else ' Try a free quiz and check your answers.'), body)

    inline, render = make_render(chapters, '')
    ref = render((SITE / 'guide/quick-reference.md').read_text('utf-8'))
    page('p/quick-reference.html', 'Organic chemistry quick reference and mixed practice | Isomentor', 'Organic chemistry at a glance: electron counting, acidity, SN1, SN2, E1 and E2, alkene reactions and more, with mixed practice.',
         ref + '<p><a class="cta" href="../#/ref">Open it in Isomentor</a></p>')
    gl = render((SITE / 'guide/glossary.md').read_text('utf-8'))
    page('p/glossary.html', 'Organic chemistry glossary | Isomentor', 'Short definitions of organic chemistry terms, from acyl group and aldol reaction on, each linked to its topic.',
         gl + '<p><a class="cta" href="../#/glossary">Open it in Isomentor</a></p>')
    body = f'<h1>Organic chemistry reagents and what they do</h1><p>{len(reagents)} reagents, by topic.</p><p><a class="cta" href="../#/reagents">Search them in Isomentor</a></p>'
    for n, c in chapters.items():
        rs = [r for r in reagents if r['ch'] == n]
        if rs: body += f'<div class="box"><h2><a href="topic/{c["slug"]}.html">{E(c["title"])}</a></h2><table><tr><th>Reagent</th><th>What it does</th><th>Conditions</th></tr>' + ''.join(f'<tr><td><b>{E(r["r"])}</b></td><td>{inline(r["does"])}</td><td>{inline(r.get("conditions", ""))}</td></tr>' for r in rs) + '</table></div>'
    page('p/reagents.html', f'{len(reagents)} organic chemistry reagents and what they do | Isomentor', f'A table of {len(reagents)} common organic chemistry reagents: what each one does and its usual conditions, grouped by topic.', body)

    body = f'<h1>Organic chemistry study guide: {len(chapters)} topics</h1><p>Key ideas, mechanisms, reagents and practice questions with answers.</p><p><a class="cta" href="../">Open Isomentor</a></p>'
    for mod in guide['modules']:
        body += f'<div class="box"><h2>{E(mod)}</h2><ul>' + ''.join(f'<li><a href="topic/{c["slug"]}.html">{c["number"]}. {E(c["title"])}</a><br><span class="muted">{inline(c["objective"])}</span></li>' for c in chapters.values() if c['module'] == mod) + '</ul></div>'
    page('p/index.html', f'Organic chemistry study guide: {len(chapters)} topics with practice | Isomentor', f'A free organic chemistry study guide: {len(chapters)} topics with key ideas, mechanisms, reagents and practice questions with answers.', body)

    (SITE / 'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        + ''.join(f'<url><loc>{BASE}{u}</loc></url>\n' for u in urls) + '</urlset>\n', 'utf-8', newline='\n')
    print(f'{len(chapters)} topics; {len(urls)} addresses in sitemap.xml')


if __name__ == '__main__': main()
