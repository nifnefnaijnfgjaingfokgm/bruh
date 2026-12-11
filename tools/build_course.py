"""Builds data/course-maps.json: the two sample course maps and the topic each ranking category belongs to.

The samples follow this site's own topic order (guide/index.json), one lesson per topic, with the mechanisms
and ranking categories of that topic. They are generic: no course's schedule, lessons or exams are copied.
A learner's own course map is a file they import in the browser; it never goes in this repository.
Usage: python -I -X utf8 tools/build_course.py"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

# Where each ranking category is taught. Used to decide which rankings an exam on a range of topics covers.
RANK_CH = {
    'Physical properties': 1, 'Acidity': 3, 'Basicity': 3, 'Stability': 8, 'Nucleophiles': 7, 'Leaving groups': 7,
    'Carbocations': 7, 'SN1, SN2, E1, E2': 7, 'Radicals': 10, 'Oxidation level': 12, 'Diels–Alder': 16,
    'Aromatic rings': 18, 'Carbonyls': 20, 'α-H acidity': 21, 'Amine basicity': 22,
}

# (map id, title, topics, exams: (title, last topic of each exam's block))
SAMPLES = [
    ('sample-org1', 'Sample: Organic chemistry I (this site’s order)', range(1, 16), [('Exam 1', 5), ('Exam 2', 10), ('Final', 15)]),
    ('sample-org2', 'Sample: Organic chemistry II (this site’s order)', range(16, 28), [('Exam 1', 18), ('Exam 2', 21), ('Final', 27)]),
]


def main():
    guide = json.loads((ROOT / 'guide/index.json').read_text('utf8'))
    mechs = json.loads((ROOT / 'data/mechanisms.json').read_text('utf8'))
    ranks = json.loads((ROOT / 'data/rankings.json').read_text('utf8'))
    cats = {r['cat'] for r in ranks}
    missing = cats - RANK_CH.keys()
    if missing: raise SystemExit(f'Ranking categories with no topic in RANK_CH: {sorted(missing)}')
    titles = {c['number']: c['title'] for c in guide['chapters']}
    maps = []
    for mid, title, topics, exams in SAMPLES:
        lessons = []
        for n in topics:
            lessons.append({
                'id': f't{n}', 'title': f'Topic {n}: {titles[n]}', 'chapters': [n],
                'mechanisms': [m['id'] for m in mechs if m.get('ch') == n],
                'rankings': sorted(c for c in cats if RANK_CH[c] == n),
            })
        out_exams, first = [], topics[0]
        for etitle, last in exams:
            # The final covers every topic of the map; the others cover their own block.
            lo = topics[0] if etitle == 'Final' else first
            out_exams.append({'title': f'{etitle} (topics {lo}–{last})', 'lessons': [f't{n}' for n in range(lo, last + 1)]})
            first = last + 1
        maps.append({'format': 'isomentor-course-map', 'version': 1, 'id': mid, 'title': title, 'sample': True,
                     'lessons': lessons, 'exams': out_exams})
    out = {'rankCh': RANK_CH, 'maps': maps}
    (ROOT / 'data/course-maps.json').write_text(json.dumps(out, ensure_ascii=False, indent=1) + '\n', 'utf8')
    print(len(maps), 'maps,', sum(len(m['lessons']) for m in maps), 'lessons')


main()
