"""Writes tests/ids-snapshot.json: the review-card id of every built-in item.

Card ids are hashes of a card's text (topic questions, flashcards, reagents) or of an item id
(mechanism steps, reactions, rankings), so rewording a question gives it a new id and would
orphan everyone's review history for it. tests/ids.test.js fails when an id in this snapshot
disappears, unless data/aliases.json maps it to its new id (the site then moves the history over)
or to null (the card was retired on purpose). Run this after such an edit:
    python -I tools/snapshot_ids.py
The hash must match cardId() in js/store.js (32-bit FNV-1a over code points, base 36); the test
checks that too.
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

def card_id(text):
    h = 2166136261
    for ch in text:
        h ^= ord(ch)
        h = (h * 16777619) & 0xFFFFFFFF
    digits, out = '0123456789abcdefghijklmnopqrstuvwxyz', ''
    while True:
        h, r = divmod(h, 36)
        out = digits[r] + out
        if not h:
            return out

def all_ids():
    rd = lambda p: json.loads((ROOT / p).read_text(encoding='utf-8'))
    guide = rd('guide/index.json')
    fronts = []
    for line in (ROOT / 'guide/flashcards.tsv').read_text(encoding='utf-8').replace('\r', '').split('\n'):
        if line:
            fronts.append(line.split('\t')[0])
    for c in guide['chapters']:
        fronts += [q['prompt'] for q in c.get('questions') or []]
    fronts += [q for _, q, _ in rd('data/practice.json')]
    fronts += ['What does this reagent do? ' + r['r'] for r in rd('data/reagents.json')]
    ids = {card_id(f) for f in fronts}
    for m in rd('data/mechanisms.json'):
        ids |= {card_id(f"mech:{m['id']}:{i}") for i, s in enumerate(m['steps']) if s['arrows']}
    rx = rd('data/reactions.json')
    ids |= {card_id('rxn:' + x['id']) for x in rx['predict'] + rx['synth']}
    ids |= {card_id('rank:' + x['id']) for x in rd('data/rankings.json')}
    ids |= {card_id('sid:' + x['id']) for x in rd('data/spectra.json') if x['use'] == 'puzzle'}
    paths = rd('data/paths.json')
    ids |= {card_id(f'{kind}:' + x['id']) for kind, xs in (('pair', paths['pairs']), ('pick', paths['picks'])) for x in xs}
    return sorted(ids)

if __name__ == '__main__':
    old = set(json.loads((ROOT / 'tests/ids-snapshot.json').read_text())) if (ROOT / 'tests/ids-snapshot.json').exists() else set()
    new = all_ids()
    aliases = json.loads((ROOT / 'data/aliases.json').read_text()) if (ROOT / 'data/aliases.json').exists() else {}
    lost = sorted(old - set(new) - set(aliases))
    if lost:
        raise SystemExit(f'{len(lost)} card ids would disappear; add them to data/aliases.json first: {lost[:10]}')
    # Keep retired and aliased ids in the snapshot so the test keeps checking their aliases.
    (ROOT / 'tests/ids-snapshot.json').write_text(json.dumps(sorted(set(new) | (old & set(aliases)))), encoding='utf-8')
    print(len(new), 'ids')
