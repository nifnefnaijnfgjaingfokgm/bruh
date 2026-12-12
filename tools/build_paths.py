"""Writes data/paths.json: topic paths (Draw, Compare, Check, Come back) with their pairs, questions and drawings.
Usage (from the repo root): python -I -X utf8 tools/build_paths.py

PAIRS  two reactions that differ in one thing. diff: 'r' the reagent or conditions, 's' the structure.
       With q, the learner picks a side (a = 0 or 1); without it, a pathway for each side (a = [left, right]).
       The first reason in k is the right one. The site shuffles the reasons and the two sides, so no text may say
       "left", "right" or "now".
PICKS  one reaction, one pathway.
PATHS  a topic's parts. Items are review-card ids before hashing (see cardId in js/store.js): mech:<id>:<step>,
       pair:<id>, pick:<id>.
Ids are kept in learners' saved progress: never rename one.

The chemistry here was written for this site. The checks below and tests/paths.test.js catch impossible structures and
broken links, not wrong explanations.
"""
import json, math, re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

# ---- structures: points are (x, y, label shown, label shown with "carbons and hydrogens" on) ----
X, Y = 39, 22
v = lambda i, h: (i * X, 0 if i % 2 else Y, '', h)

def ring(subs, aromatic=False):
    th = lambda i: math.pi / 3 * i - math.pi / 2
    p = [[44 * math.cos(th(i)), 44 * math.sin(th(i)), '', 'CH' if aromatic else 'CH₂'] for i in range(6)]
    b = [[i, (i + 1) % 6, 2 if aromatic and i % 2 else 1] for i in range(6)]
    for i, label, o, h in subs:
        p[i][3] = h or 'CH'
        a = th(i) + {'up': -.55, 'dn': .55}.get(o, 0)
        p.append([p[i][0] + 42 * math.cos(a), p[i][1] + 42 * math.sin(a), '' if label == 'Me' else label, 'CH₃' if label == 'Me' else ''])
        b.append([i, len(p) - 1, o if o in ('w', 'h') else 1])
    return p, b

def butyl(x): return [v(0, 'CH₃'), v(1, 'CH₂'), v(2, 'CH₂'), v(3, 'CH₂'), (4 * X, Y, x)], [(0, 1), (1, 2), (2, 3), (3, 4)]
def isopropyl(x): return [v(0, 'CH₃'), v(1, 'CH'), v(2, 'CH₃'), (X, -44, x)], [(0, 1), (1, 2), (1, 3)]

benzyl = ring([(1, 'Me', '', 'C')], True)
benzyl[0][6][3] = 'CH₂'
benzyl[0].append([benzyl[0][6][0] + X, benzyl[0][6][1] + Y, 'Br'])
benzyl[1].append([6, 7])

# id: (name, formula, (points, bonds)). The formula is written by hand and checked against the drawing.
MOLS = {
  'mebr': ('Bromomethane', 'CH3Br', ([(0, 0, 'H₃C'), (58, 0, 'Br')], [(0, 1)])),
  'bubr': ('1-Bromobutane', 'C4H9Br', butyl('Br')),
  'bucl': ('1-Chlorobutane', 'C4H9Cl', butyl('Cl')),
  'bui': ('1-Iodobutane', 'C4H9I', butyl('I')),
  'iprbr': ('2-Bromopropane', 'C3H7Br', isopropyl('Br')),
  'ipri': ('2-Iodopropane', 'C3H7I', isopropyl('I')),
  'tbubr': ('2-Bromo-2-methylpropane', 'C4H9Br', ([v(0, 'CH₃'), v(1, 'C'), v(2, 'CH₃'), (X - 24, -38, 'Br'), (X + 24, -38, '', 'CH₃')], [(0, 1), (1, 2), (1, 3), (1, 4)])),
  'secbu': ('2-Bromobutane', 'C4H9Br', ([v(0, 'CH₃'), v(1, 'CH'), v(2, 'CH₂'), v(3, 'CH₃'), (X, -44, 'Br')], [(0, 1), (1, 2), (2, 3), (1, 4)])),
  'amyl': ('2-Bromo-2-methylbutane', 'C5H11Br', ([v(0, 'CH₃'), v(1, 'C'), v(2, 'CH₂'), v(3, 'CH₃'), (X - 24, -38, 'Br'), (X + 24, -38, '', 'CH₃')], [(0, 1), (1, 2), (2, 3), (1, 4), (1, 5)])),
  'neo': ('1-Bromo-2,2-dimethylpropane', 'C5H11Br', ([v(0, 'CH₃'), v(1, 'C'), v(2, 'CH₂'), (3 * X, 0, 'Br'), (X - 24, -38, '', 'CH₃'), (X + 24, -38, '', 'CH₃')], [(0, 1), (1, 2), (2, 3), (1, 4), (1, 5)])),
  'allyl': ('3-Chloropropene', 'C3H5Cl', ([v(0, 'CH₂'), v(1, 'CH'), v(2, 'CH₂'), (3 * X, 0, 'Cl')], [(0, 1, 2), (1, 2), (2, 3)])),
  'prcl': ('1-Chloropropane', 'C3H7Cl', ([v(0, 'CH₃'), v(1, 'CH₂'), v(2, 'CH₂'), (3 * X, 0, 'Cl')], [(0, 1), (1, 2), (2, 3)])),
  'cis': ('cis-1-Bromo-2-methylcyclohexane', 'C7H13Br', ring([(1, 'Br', 'w', ''), (2, 'Me', 'w', '')])),
  'trans': ('trans-1-Bromo-2-methylcyclohexane', 'C7H13Br', ring([(1, 'Br', 'w', ''), (2, 'Me', 'h', '')])),
  'mecyoh': ('1-Methylcyclohexanol', 'C7H14O', ring([(1, 'OH', 'up', 'C'), (1, 'Me', 'dn', 'C')])),
  'bnbr': ('Benzyl bromide', 'C7H7Br', benzyl),
}

# ---- topic 7: substitution and elimination ----
NONE = 'Almost nothing'
FOUR, WEAK = ['SN2', 'E2', 'SN1', 'E1'], ['SN2', 'E2', 'SN1', NONE]
ETO, TBUO = 'NaOCH₂CH₃', 'KOC(CH₃)₃'
# id, diff, molecules, reagents, conditions, question or choices, answer, what happens on each side, reasons
PAIRS = [
  ('thiolate-ethoxide', 'r', ('iprbr', 'iprbr'), ('NaSCH₃', ETO), 'in ethanol', FOUR, ['SN2', 'E2'],
   ('CH₃S⁻ is a strong nucleophile but a weak base, so it attacks carbon.',
    'Ethoxide is a strong base. On a secondary carbon, taking a β-hydrogen is easier than reaching the carbon.'),
   ('Base strength', 'Leaving group', 'Solvent')),
  ('primary-tertiary', 's', ('bubr', 'tbubr'), (ETO, ETO), 'in ethanol', FOUR, ['SN2', 'E2'],
   ('The primary carbon is open, so ethoxide attacks it directly.',
    'Three methyl groups block the carbon, but their hydrogens are easy to reach.'),
   ('Crowding at the carbon', 'Base strength', 'Leaving group')),
  ('small-bulky', 'r', ('bubr', 'bubr'), (ETO, TBUO), 'in the matching alcohol', FOUR, ['SN2', 'E2'],
   ('Ethoxide is small enough to reach the carbon.',
    'tert-Butoxide is too bulky to reach the carbon easily, so it takes a hydrogen from the edge.'),
   ('Size of the base', 'Number of β-hydrogens', 'Leaving group')),
  ('methyl-butyl', 's', ('mebr', 'bubr'), (TBUO, TBUO), 'in tert-butanol', FOUR, ['SN2', 'E2'],
   ('There is no β-carbon, so elimination can’t happen. Even a bulky base attacks a methyl carbon.',
    '1-Bromobutane does have β-hydrogens, and the bulky base takes one.'),
   ('Whether β-hydrogens exist', 'Solvent', 'Leaving group')),
  ('solvolysis', 's', ('bubr', 'tbubr'), ('CH₃OH only', 'CH₃OH only'), '25 °C', WEAK, [NONE, 'SN1'],
   ('Methanol is a weak nucleophile, and a primary carbocation won’t form. Nothing useful happens.',
    'The tertiary carbocation forms on its own, and then methanol adds to it. Some E1 product forms too.'),
   ('Carbocation stability', 'Strength of the nucleophile', 'Leaving group')),
  ('zaitsev-hofmann', 'r', ('amyl', 'amyl'), (ETO, TBUO), 'both go by E2', 'Which side mainly gives the less substituted alkene?', 1,
   ('Ethoxide reaches the inner hydrogen and gives mostly 2-methyl-2-butene, the Zaitsev product.',
    'tert-Butoxide reaches the outer CH₃ hydrogens more easily, so it gives mostly 2-methyl-1-butene, the Hofmann product.'),
   ('Size of the base', 'Temperature', 'Carbocation stability')),
  ('heat', 'r', ('tbubr', 'tbubr'), ('25 °C', '55 °C'), 'in ethanol, no added base', 'Which side makes a larger share of alkene?', 1,
   ('At the lower temperature, more of the carbocation is captured by ethanol, which is SN1.',
    'Elimination makes more particles, so heat raises its share. Both flasks still give a mixture of SN1 and E1.'),
   ('Temperature', 'Strength of the base', 'Crowding at the carbon')),
  ('neopentyl', 's', ('neo', 'bubr'), ('NaI', 'NaI'), 'in acetone', 'Which side reacts faster?', 1,
   ('This carbon is primary, but the bulky group next door blocks the back of it. SN2 is extremely slow.',
    'With only a CH₂ next door, iodide can reach the back of the carbon.'),
   ('Crowding on the next carbon', 'Leaving group', 'Solvent')),
  ('chloride-iodide', 's', ('bucl', 'bui'), ('NaCN', 'NaCN'), 'in DMSO', 'Which side reacts faster?', 1,
   ('Chloride is a poorer leaving group, so this SN2 is slower.',
    'Iodide leaves more easily because the C–I bond is weaker and I⁻ is more stable.'),
   ('Leaving group', 'Crowding at the carbon', 'Strength of the nucleophile')),
  ('methanol-dmf', 'r', ('bubr', 'bubr'), ('CH₃OH', 'DMF'), 'with NaN₃ dissolved in it', 'Which solvent gives the faster reaction?', 1,
   ('Methanol hydrogen-bonds to azide and holds it back.',
    'DMF has no O–H to hydrogen-bond with, so azide stays free to attack.'),
   ('Solvent', 'Leaving group', 'Carbocation stability')),
  ('cis-trans', 's', ('cis', 'trans'), (ETO, ETO), 'both go by E2', 'Which side can give the more substituted alkene?', 0,
   ('When Br is axial, the hydrogen on the CH₃-bearing carbon points the opposite way. E2 gives mostly 1-methylcyclohexene.',
    'When Br is axial, the CH₃ sits where that hydrogen would need to be. E2 can only go the other way, giving 3-methylcyclohexene.'),
   ('Which hydrogens are anti to Br', 'Size of the base', 'Leaving group')),
  ('allylic', 's', ('prcl', 'allyl'), ('NaI', 'NaI'), 'in acetone', 'Which side reacts faster?', 1,
   ('This is an ordinary primary SN2.',
    'The C=C next door stabilizes the SN2 transition state, so this one is much faster.'),
   ('The neighboring double bond', 'Strength of the nucleophile', 'Solvent')),
]
PICKS = [
  ('cyanide-ipr', 'ipri', 'NaCN in DMSO', FOUR, 'SN2', 'Cyanide is a strong nucleophile and only a moderate base, and DMSO keeps it free. A secondary iodide is still open enough for backside attack.'),
  ('tbuo-secbu', 'secbu', 'KOC(CH₃)₃ in tert-butanol, heat', FOUR, 'E2', 'A strong, bulky base with a secondary halide takes a β-hydrogen. It can’t easily reach the carbon.'),
  ('methanol-tertiary', 'amyl', 'CH₃OH only, 25 °C', FOUR, 'SN1', 'There’s no strong base or nucleophile, and the carbocation is tertiary. It forms first, then methanol adds. Some E1 product forms too.'),
  ('acid-heat', 'mecyoh', 'H₂SO₄, heat', FOUR, 'E1', 'Acid turns OH into water, which leaves to give a tertiary carbocation. With heat and no good nucleophile, it loses a β-proton.'),
  ('azide-benzyl', 'bnbr', 'NaN₃ in DMF', FOUR, 'SN2', 'The carbon is primary and next to a ring that stabilizes the transition state. It has no β-hydrogen, so elimination isn’t possible.'),
  ('water-primary', 'bubr', 'H₂O only, 25 °C', WEAK, NONE, 'Water is a weak nucleophile, and a primary carbocation won’t form. Not every mixture on an exam reacts.'),
]
PATHS = [{
  'ch': 7, 'title': 'Substitution and elimination', 'also': [12],
  'parts': [
    {'id': 'draw', 'name': 'Draw', 'about': 'moving electrons', 'mechs': ['sn2', 'e2', 'sn1', 'e1']},
    {'id': 'compare', 'name': 'Compare', 'about': 'comparing similar reactions', 'items': ['pair:' + p[0] for p in PAIRS]},
    {'id': 'check', 'name': 'Check', 'about': 'choosing a pathway', 'items': ['pick:' + p[0] for p in PICKS]},
  ],
  'table': {
    'part': 'compare', 'title': 'Decision table',
    'head': ['Carbon', 'Good nucleophile, weak base', 'Strong base', 'Both weak'],
    'rows': [['Methyl', 'SN2', 'SN2', NONE], ['Primary', 'SN2', 'SN2, or E2 if bulky', NONE],
             ['Secondary', 'SN2', 'E2', 'SN1 and E1, slowly'], ['Tertiary', 'SN1, with some E1', 'E2', 'SN1 and E1']],
    'note': 'These are starting points. Solvent, heat and geometry can change the result.'},
  'paper': {'text': 'Draw the E2 reaction of 2-bromopropane with ethoxide from memory, then compare.', 'href': '#/mech/e2/watch', 'label': 'Open E2 to compare'},
}]

# ---- checks and output ----
SUBS = str.maketrans('₀₁₂₃₄₅₆₇₈₉', '0123456789')

def check_mol(k, name, formula, points, bonds):
    """Every carbon has four bonds, and the drawing adds up to the formula."""
    count, val = {}, [0] * len(points)
    for b in bonds:
        o = b[2] if len(b) > 2 and isinstance(b[2], int) else 1
        val[b[0]] += o; val[b[1]] += o
    for i, p in enumerate(points):
        label = (p[2] or p[3]).translate(SUBS)
        atoms = {}
        for el, n in re.findall(r'(Br|Cl|[CHOI])(\d*)', label): atoms[el] = atoms.get(el, 0) + int(n or 1)
        want = 4 if 'C' in atoms else 2 if 'O' in atoms else 1
        assert val[i] + atoms.get('H', 0) == want, (k, i, label, val[i])
        for el, n in atoms.items(): count[el] = count.get(el, 0) + n
    got = ''.join(el + (str(count[el]) if count[el] > 1 else '') for el in sorted(count, key=lambda e: (e != 'C', e != 'H', e)))
    assert got == formula, (k, got, formula)

def main():
    mechs = {m['id']: m for m in json.loads((ROOT / 'data/mechanisms.json').read_text(encoding='utf-8'))}
    mols = {}
    for k, (name, formula, (pts, bonds)) in MOLS.items():
        check_mol(k, name, formula, pts, bonds)
        mols[k] = {'n': name, 'f': formula, 'p': [[round(p[0], 1), round(p[1], 1), *p[2:]] for p in pts], 'b': [list(b) for b in bonds]}
    pairs = []
    for i, diff, m, r, cond, q, a, w, k in PAIRS:
        pairs.append({'id': i, 'ch': 7, 'diff': diff, 'm': m, 'r': r, 'cond': cond, **({'o': q} if isinstance(q, list) else {'q': q}), 'a': a, 'w': w, 'k': k})
    picks = [{'id': i, 'ch': 7, 'm': m, 'r': r, 'o': o, 'a': a, 'w': w} for i, m, r, o, a, w in PICKS]
    paths = []
    for p in PATHS:
        parts = []
        for part in p['parts']:
            items = part.get('items') or [f'mech:{m}:{i}' for m in part['mechs'] for i, s in enumerate(mechs[m]['steps']) if s['arrows']]
            parts.append({k: part[k] for k in ('id', 'name', 'about')} | {'items': items})
        paths.append({**p, 'parts': parts})
    (ROOT / 'data/paths.json').write_text(json.dumps({'mols': mols, 'pairs': pairs, 'picks': picks, 'paths': paths}, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    print(len(mols), 'structures,', len(pairs), 'pairs,', len(picks), 'questions,', len(paths), 'path:', [len(x['items']) for x in paths[0]['parts']])

if __name__ == '__main__':
    main()
