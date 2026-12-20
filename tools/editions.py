"""Build with --date YYYY-MM-DD, or verify the checked-in course with --check."""
import argparse
import html
import json
import re
import subprocess
import sys
from pathlib import Path

SITE = Path(__file__).resolve().parents[1]


def read(path):
    return (SITE / path).read_text(encoding='utf-8')


def run(tool, *args):
    subprocess.run([sys.executable, '-I', 'tools/' + tool + '.py', *args], cwd=SITE, check=True)


def require(condition, message):
    if not condition:
        raise ValueError(message)


def headings(markdown):
    return [title.strip() for title in re.findall('^## (.+)$', markdown, re.M)
            if title.strip() not in ('What to learn', 'Practice')]


def check_lesson(source, page, sections, content):
    titles = [html.unescape(h) for h in re.findall(r'<h2[^>]*>(.*?)</h2>', content)]
    for title in sections:
        require(titles.count(title) == 1, f'{source} → {page} missing or repeated heading "{title}"')


def check():
    guide = json.loads(read('guide/index.json'))['chapters']
    lessons = {c['number']: c for c in guide}
    mechs = json.loads(read('data/mechanisms.json'))
    practice = json.loads(read('data/practice.json'))
    offline = {asset['path'] for asset in json.loads(read('offline-v2.json'))['assets']}
    for key in ('number', 'slug', 'markdown'):
        require(len({c[key] for c in guide}) == len(guide), f'guide/index.json repeats a {key}')
    require(set(lessons) == set(range(1, len(guide)+1)), 'Non-contiguous topic IDs')
    require(len({m['id'] for m in mechs}) == len(mechs), 'Repeated mechanism ID')
    require(all(m['ch'] in lessons for m in mechs), 'Unknown topic in data/mechanisms.json')
    require({c['markdown'] for c in guide} ==
            {p.relative_to(SITE / 'guide').as_posix() for p in (SITE / 'guide/chapters').glob('*.md')},
            'Guide chapters and guide/index.json disagree')
    for name in ('guide/index.json', 'guide/flashcards.tsv', 'data/practice.json',
                 'data/mechanisms.json', 'js/app.js', 'js/catalog.js'):
        require(name in offline, 'Missing offline asset ' + name)
    cards = [row.split('\t') for row in read('guide/flashcards.tsv').splitlines() if row]
    tags = {f'ch-{n:02d}' for n in lessons}
    for i, (_, _, labels) in enumerate(cards, 1):
        require(len(tags.intersection(labels.split())) == 1,
                f'guide/flashcards.tsv row {i} requires one topic ID')
    titles, descriptions = set(), set()
    total, questions, fault_tested = 0, 0, False
    for n, c in lessons.items():
        name, page = 'guide/' + c['markdown'], 'p/topic/' + c['slug'] + '.html'
        sections, content = headings(read(name)), read(page)
        require(name in offline, 'Missing offline lesson ' + name)
        check_lesson(name, page, sections, content)
        total += len(sections)
        if sections and not fault_tested:
            # Test the actual checker without ever modifying a checked-in lesson.
            heading = sections[0]
            broken = re.sub(r'<h2[^>]*>' + re.escape(html.escape(heading)) + r'</h2>', '', content, count=1)
            try:
                check_lesson(name, page, sections, broken)
            except ValueError as error:
                require(name in str(error) and heading in str(error), 'Unclear section diagnostic')
                fault_tested = True
        prompts = [q['prompt'] for q in c['questions']] + [p[1] for p in practice if p[0] == n]
        expected = len(prompts) + sum(f'ch-{n:02d}' in labels.split() and front not in prompts
                                      for front, _, labels in cards)
        require(content.count('<summary>Show answer</summary>') == expected,
                f'{page} should contain {expected} practice and flashcard answers')
        questions += expected
        require(f'href="../../#/ch/{n}"' in content, f'{page} missing topic link')
        require(f'href="../../#/ch/{n}/quiz">Try this lesson' in content, f'{page} missing quiz link')
        require(content.count('id="example"') == 1 and 'href="#example"' in content, f'{page} missing practice example')
        require(c['objective'].strip() and prompts, f'{page} needs an objective and an example')
        for values, pattern in [(titles, r'<title>([^<]+)</title>'), (descriptions, r'<meta name="description" content="([^"]+)"')]:
            match = re.search(pattern, content)
            require(match and match[1] not in values, f'{page} missing or duplicate metadata')
            values.add(match[1])
        require('href="#/' not in content, f'{page} has an app link pointing inside the static page')
        for m in (m for m in mechs if m['ch'] == n):
            require(f'href="../../#/mech/{m["id"]}"' in content, f'{page} missing {m["id"]}')
        for route in re.findall(r'\]\((#/[^)]+)\)', read(name)):
            require(f'href="../../{route}"' in content, f'{name} → {page} broken link {route}')
    require(fault_tested, 'Missing-heading test did not run')
    require('@media print' in read('p/p.css'), 'Missing print stylesheet')
    print(f'Editions verified · {len(lessons)} topics, {total} detailed sections, '
          f'{len(cards)} flashcards, {questions} printed answers. Missing-heading test passed.')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument('--check', action='store_true')
    mode.add_argument('--date')
    args = parser.parse_args()
    if args.date:
        run('build_static')
        run('study_pack', '--date', args.date)
        run('offline')
    try:
        check()
    except ValueError as problem:
        sys.exit(str(problem))
    run('study_pack', '--check')
    run('offline', '--check')
