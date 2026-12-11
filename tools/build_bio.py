"""Builds data/bio.json: data for the Sugars drill and the Amino acids and peptides drill.
Sugars: Fischer projections written as the side of each OH, top stereocenter first (R = right, L = left).
Amino acids: names, codes, side-chain class and pKa values. The pKa values are facts taken from the
Wikipedia article "Proteinogenic amino acid" (CC BY-SA 4.0, revision 1388547860), whose side-chain values
come from Thurlkill et al., Protein Science 15, 1214 (2006). Isoelectric points are calculated from these
values in js/bio.js, not copied. All question text is original.
Usage: python -I -X utf8 tools/build_bio.py"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

# (id, name, kind, carbons, OH sides from the top stereocenter down)
# Aldoses: stereocenters C2..C(n-1). Ketoses (C=O at C2): stereocenters C3..C(n-1).
SUGARS = [
  ('glyceraldehyde', 'D-glyceraldehyde', 'aldose', 3, 'R'),
  ('erythrose', 'D-erythrose', 'aldose', 4, 'RR'),
  ('threose', 'D-threose', 'aldose', 4, 'LR'),
  ('ribose', 'D-ribose', 'aldose', 5, 'RRR'),
  ('arabinose', 'D-arabinose', 'aldose', 5, 'LRR'),
  ('xylose', 'D-xylose', 'aldose', 5, 'RLR'),
  ('lyxose', 'D-lyxose', 'aldose', 5, 'LLR'),
  ('allose', 'D-allose', 'aldose', 6, 'RRRR'),
  ('altrose', 'D-altrose', 'aldose', 6, 'LRRR'),
  ('glucose', 'D-glucose', 'aldose', 6, 'RLRR'),
  ('mannose', 'D-mannose', 'aldose', 6, 'LLRR'),
  ('gulose', 'D-gulose', 'aldose', 6, 'RRLR'),
  ('idose', 'D-idose', 'aldose', 6, 'LRLR'),
  ('galactose', 'D-galactose', 'aldose', 6, 'RLLR'),
  ('talose', 'D-talose', 'aldose', 6, 'LLLR'),
  ('lglucose', 'L-glucose', 'aldose', 6, 'LRLL'),
  ('lgalactose', 'L-galactose', 'aldose', 6, 'LRRL'),
  ('larabinose', 'L-arabinose', 'aldose', 5, 'RLL'),
  ('lglyceraldehyde', 'L-glyceraldehyde', 'aldose', 3, 'L'),
  ('ribulose', 'D-ribulose', 'ketose', 5, 'RR'),
  ('xylulose', 'D-xylulose', 'ketose', 5, 'LR'),
  ('fructose', 'D-fructose', 'ketose', 6, 'LRR'),
  ('psicose', 'D-psicose', 'ketose', 6, 'RRR'),
  ('sorbose', 'D-sorbose', 'ketose', 6, 'RLR'),
  ('tagatose', 'D-tagatose', 'ketose', 6, 'LLR'),
  ('lfructose', 'L-fructose', 'ketose', 6, 'RLL'),
]

# (id, name, made of, link, reducing?, note)
DISACCHARIDES = [
  ('maltose', 'maltose', 'glucose + glucose', 'α(1→4)', True, 'The second glucose keeps a free hemiacetal at C1, so maltose is reducing and mutarotates.'),
  ('cellobiose', 'cellobiose', 'glucose + glucose', 'β(1→4)', True, 'The repeating unit of cellulose. The second glucose’s C1 is still a free hemiacetal.'),
  ('lactose', 'lactose', 'galactose + glucose', 'β(1→4)', True, 'Galactose’s C1 is tied up in the link; glucose’s C1 is free, so lactose is reducing.'),
  ('isomaltose', 'isomaltose', 'glucose + glucose', 'α(1→6)', True, 'The link found at the branch points of amylopectin and glycogen. Glucose’s C1 on the second unit is free.'),
  ('gentiobiose', 'gentiobiose', 'glucose + glucose', 'β(1→6)', True, 'Linked to the CH₂OH (C6) of the second glucose, whose C1 stays free.'),
  ('sucrose', 'sucrose', 'glucose + fructose', 'α1↔β2', False, 'Both anomeric carbons (C1 of glucose and C2 of fructose) form the link, so no hemiacetal is left: not reducing.'),
  ('trehalose', 'trehalose', 'glucose + glucose', 'α1↔α1', False, 'The two C1 carbons are joined to each other, so neither ring can open: not reducing.'),
]
LINKS = ['α(1→4)', 'β(1→4)', 'α(1→6)', 'β(1→6)', 'α1↔β2', 'α1↔α1']

# (name, three, one, class, pKa α-COOH, pKa α-NH3+, side-chain pKa or None, side chain is basic?)
AMINO = [
  ('glycine', 'Gly', 'G', 'nonpolar', 2.35, 9.78, None, False),
  ('alanine', 'Ala', 'A', 'nonpolar', 2.35, 9.87, None, False),
  ('valine', 'Val', 'V', 'nonpolar', 2.39, 9.74, None, False),
  ('leucine', 'Leu', 'L', 'nonpolar', 2.33, 9.74, None, False),
  ('isoleucine', 'Ile', 'I', 'nonpolar', 2.32, 9.76, None, False),
  ('methionine', 'Met', 'M', 'nonpolar', 2.13, 9.28, None, False),
  ('proline', 'Pro', 'P', 'nonpolar', 1.95, 10.64, None, False),
  ('phenylalanine', 'Phe', 'F', 'nonpolar', 2.20, 9.31, None, False),
  ('tryptophan', 'Trp', 'W', 'nonpolar', 2.46, 9.41, None, False),
  ('serine', 'Ser', 'S', 'polar', 2.19, 9.21, None, False),
  ('threonine', 'Thr', 'T', 'polar', 2.09, 9.10, None, False),
  ('cysteine', 'Cys', 'C', 'polar', 1.92, 10.70, 8.55, False),
  ('tyrosine', 'Tyr', 'Y', 'polar', 2.20, 9.21, 9.84, False),
  ('asparagine', 'Asn', 'N', 'polar', 2.14, 8.72, None, False),
  ('glutamine', 'Gln', 'Q', 'polar', 2.17, 9.13, None, False),
  ('aspartic acid', 'Asp', 'D', 'acidic', 1.99, 9.90, 3.67, False),
  ('glutamic acid', 'Glu', 'E', 'acidic', 2.10, 9.47, 4.25, False),
  ('lysine', 'Lys', 'K', 'basic', 2.16, 9.06, 10.40, True),
  ('arginine', 'Arg', 'R', 'basic', 1.82, 8.99, 12.3, True),
  ('histidine', 'His', 'H', 'basic', 1.80, 9.33, 6.54, True),
]
CLASSES = {'nonpolar': 'nonpolar (hydrophobic) side chain', 'polar': 'polar, uncharged side chain', 'acidic': 'acidic side chain (negative at pH 7)', 'basic': 'basic side chain (positive at or below pH 7)'}
CITE = ('pKa values: Wikipedia, "Proteinogenic amino acid" (CC BY-SA 4.0), revision 1388547860; its side-chain values are from '
        'Thurlkill et al., Protein Science 15, 1214 (2006). Isoelectric points here are calculated from these values, so they can '
        'differ by a few tenths from tables that use other measurements.')

if __name__ == '__main__':
    assert len({s[0] for s in SUGARS}) == len(SUGARS)
    for sid, name, kind, n, sides in SUGARS:
        assert len(sides) == n - (2 if kind == 'aldose' else 3), sid
        assert name[0] == ('D' if sides[-1] == 'R' else 'L'), sid
    assert len({a[2] for a in AMINO}) == 20 and len({a[1] for a in AMINO}) == 20
    out = {
      'sugars': [{'id': s, 'name': nm, 'kind': k, 'n': n, 'sides': sd} for s, nm, k, n, sd in SUGARS],
      'di': [{'id': i, 'name': nm, 'parts': p, 'link': l, 'reducing': r, 'why': w} for i, nm, p, l, r, w in DISACCHARIDES],
      'links': LINKS,
      'amino': [{'name': n, 'three': t, 'one': o, 'cls': c, 'pka1': a, 'pka2': b, 'pkaR': r, 'basicR': br} for n, t, o, c, a, b, r, br in AMINO],
      'classes': CLASSES, 'cite': CITE,
    }
    (ROOT / 'data/bio.json').write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    print(len(SUGARS), 'sugars,', len(DISACCHARIDES), 'disaccharides,', len(AMINO), 'amino acids')
