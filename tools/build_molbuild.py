"""Builds data/build.json for "Build a molecule" (#/build): a curated set of molecules, each described as a parent
chain or ring plus groups at numbered positions, with its IUPAC name.
Every name is read by OPSIN (EMBL-EBI), which gives the SMILES and the standard InChIKey stored here, so a name
that doesn't mean the structure it's filed under fails the build. tests/data.test.js then checks that each
molecule's groups show up in its structure.
Usage: python -I -X utf8 tools/build_molbuild.py"""
import json, sys, time, urllib.parse, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

# Group keys and what the builder calls them. "acid" and "oxo" change a chain carbon itself (C1 of butanoic acid is
# the COOH carbon); "COOH" and "CHO" are added to a ring.
GROUPS = {
    'methyl': 'methyl (CH₃)', 'ethyl': 'ethyl (CH₂CH₃)', 'Cl': 'chloro (Cl)', 'Br': 'bromo (Br)', 'OH': 'hydroxy (OH)',
    'oxo': 'C=O at this carbon', 'NH2': 'amino (NH₂)', 'acid': 'this carbon becomes COOH', 'ene': 'C=C starting here',
    'yne': 'C≡C starting here', 'NO2': 'nitro (NO₂)', 'OMe': 'methoxy (OCH₃)', 'CHO': 'formyl (CHO)', 'COOH': 'carboxy (COOH)',
    'CN': 'cyano (C≡N)', 'acetyl': 'acetyl (COCH₃)', 'vinyl': 'ethenyl (CH=CH₂)',
}
PARENTS = {'propane': 4, 'butane': 4, 'pentane': 4, 'hexane': 4, 'cyclopentane': 4, 'cyclohexane': 4, 'benzene': 17}
# (parent, groups as "locant:group" separated by spaces, IUPAC name)
MOLS = """
propane | | propane
propane | 1:Cl | 1-chloropropane
propane | 2:Cl | 2-chloropropane
propane | 1:Br | 1-bromopropane
propane | 2:Br | 2-bromopropane
propane | 1:OH | propan-1-ol
propane | 2:OH | propan-2-ol
propane | 1:oxo | propanal
propane | 2:oxo | propan-2-one
propane | 1:NH2 | propan-1-amine
propane | 2:NH2 | propan-2-amine
propane | 1:acid | propanoic acid
propane | 1:ene | prop-1-ene
propane | 1:yne | prop-1-yne
propane | 2:methyl | 2-methylpropane
propane | 2:methyl 1:OH | 2-methylpropan-1-ol
propane | 2:methyl 2:OH | 2-methylpropan-2-ol
propane | 2:methyl 2:Br | 2-bromo-2-methylpropane
propane | 2:methyl 1:oxo | 2-methylpropanal
propane | 2:methyl 1:acid | 2-methylpropanoic acid
propane | 2:methyl 1:ene | 2-methylprop-1-ene
butane | | butane
butane | 1:Cl | 1-chlorobutane
butane | 2:Cl | 2-chlorobutane
butane | 1:Br | 1-bromobutane
butane | 2:Br | 2-bromobutane
butane | 1:OH | butan-1-ol
butane | 2:OH | butan-2-ol
butane | 1:oxo | butanal
butane | 2:oxo | butan-2-one
butane | 1:NH2 | butan-1-amine
butane | 2:NH2 | butan-2-amine
butane | 1:acid | butanoic acid
butane | 1:ene | but-1-ene
butane | 2:ene | but-2-ene
butane | 1:yne | but-1-yne
butane | 2:yne | but-2-yne
butane | 1:ene 3:ene | buta-1,3-diene
butane | 2:methyl | 2-methylbutane
butane | 2:methyl 2:OH | 2-methylbutan-2-ol
butane | 3:methyl 2:oxo | 3-methylbutan-2-one
butane | 3:methyl 1:acid | 3-methylbutanoic acid
butane | 2:methyl 2:ene | 2-methylbut-2-ene
butane | 2:methyl 3:methyl | 2,3-dimethylbutane
butane | 2:methyl 2:methyl | 2,2-dimethylbutane
butane | 3:ene 2:oxo | but-3-en-2-one
pentane | | pentane
pentane | 1:Br | 1-bromopentane
pentane | 2:Br | 2-bromopentane
pentane | 3:Br | 3-bromopentane
pentane | 1:OH | pentan-1-ol
pentane | 2:OH | pentan-2-ol
pentane | 3:OH | pentan-3-ol
pentane | 1:oxo | pentanal
pentane | 2:oxo | pentan-2-one
pentane | 3:oxo | pentan-3-one
pentane | 1:NH2 | pentan-1-amine
pentane | 1:acid | pentanoic acid
pentane | 1:ene | pent-1-ene
pentane | 2:ene | pent-2-ene
pentane | 2:methyl | 2-methylpentane
pentane | 3:methyl | 3-methylpentane
pentane | 4:methyl 2:oxo | 4-methylpentan-2-one
pentane | 2:methyl 2:OH | 2-methylpentan-2-ol
pentane | 3:ethyl | 3-ethylpentane
hexane | | hexane
hexane | 1:Cl | 1-chlorohexane
hexane | 1:OH | hexan-1-ol
hexane | 2:OH | hexan-2-ol
hexane | 3:OH | hexan-3-ol
hexane | 1:oxo | hexanal
hexane | 2:oxo | hexan-2-one
hexane | 3:oxo | hexan-3-one
hexane | 1:acid | hexanoic acid
hexane | 1:ene | hex-1-ene
hexane | 2:ene | hex-2-ene
hexane | 3:ene | hex-3-ene
hexane | 2:methyl | 2-methylhexane
hexane | 3:methyl | 3-methylhexane
hexane | 1:NH2 | hexan-1-amine
cyclopentane | | cyclopentane
cyclopentane | 1:OH | cyclopentanol
cyclopentane | 1:oxo | cyclopentanone
cyclopentane | 1:methyl | methylcyclopentane
cyclopentane | 1:Br | bromocyclopentane
cyclopentane | 1:ene | cyclopentene
cyclohexane | | cyclohexane
cyclohexane | 1:OH | cyclohexanol
cyclohexane | 1:oxo | cyclohexanone
cyclohexane | 1:Cl | chlorocyclohexane
cyclohexane | 1:Br | bromocyclohexane
cyclohexane | 1:methyl | methylcyclohexane
cyclohexane | 1:NH2 | cyclohexanamine
cyclohexane | 1:ene | cyclohexene
cyclohexane | 1:COOH | cyclohexanecarboxylic acid
cyclohexane | 1:methyl 1:OH | 1-methylcyclohexan-1-ol
cyclohexane | 2:methyl 1:oxo | 2-methylcyclohexan-1-one
cyclohexane | 1:methyl 1:methyl | 1,1-dimethylcyclohexane
cyclohexane | 1:methyl 2:methyl | 1,2-dimethylcyclohexane
cyclohexane | 1:methyl 3:methyl | 1,3-dimethylcyclohexane
cyclohexane | 1:methyl 4:methyl | 1,4-dimethylcyclohexane
cyclohexane | 1:methyl 1:ene | 1-methylcyclohexene
cyclohexane | 2:ene 1:oxo | cyclohex-2-en-1-one
benzene | | benzene
benzene | 1:methyl | methylbenzene
benzene | 1:ethyl | ethylbenzene
benzene | 1:OH | phenol
benzene | 1:NH2 | aniline
benzene | 1:COOH | benzoic acid
benzene | 1:CHO | benzaldehyde
benzene | 1:Cl | chlorobenzene
benzene | 1:Br | bromobenzene
benzene | 1:NO2 | nitrobenzene
benzene | 1:OMe | methoxybenzene
benzene | 1:acetyl | 1-phenylethan-1-one
benzene | 1:CN | benzonitrile
benzene | 1:vinyl | ethenylbenzene
benzene | 1:methyl 2:methyl | 1,2-dimethylbenzene
benzene | 1:methyl 3:methyl | 1,3-dimethylbenzene
benzene | 1:methyl 4:methyl | 1,4-dimethylbenzene
benzene | 1:methyl 2:NO2 | 1-methyl-2-nitrobenzene
benzene | 1:methyl 3:NO2 | 1-methyl-3-nitrobenzene
benzene | 1:methyl 4:NO2 | 1-methyl-4-nitrobenzene
benzene | 1:OH 2:Cl | 2-chlorophenol
benzene | 1:OH 4:Br | 4-bromophenol
benzene | 1:OH 4:methyl | 4-methylphenol
benzene | 1:OH 4:NO2 | 4-nitrophenol
benzene | 1:NH2 4:NO2 | 4-nitroaniline
benzene | 1:COOH 3:NO2 | 3-nitrobenzoic acid
benzene | 1:COOH 4:OMe | 4-methoxybenzoic acid
benzene | 1:CHO 4:OMe | 4-methoxybenzaldehyde
benzene | 1:Br 3:Br | 1,3-dibromobenzene
"""

# The topic each molecule is filed under: its most important group.
RANK = ['acid', 'COOH', 'CN', 'oxo', 'CHO', 'acetyl', 'OH', 'NH2', 'OMe', 'NO2', 'yne', 'ene', 'vinyl', 'Cl', 'Br']
CH = {'acid': 20, 'COOH': 20, 'CN': 20, 'oxo': 19, 'CHO': 19, 'acetyl': 19, 'OH': 12, 'NH2': 22, 'OMe': 13, 'NO2': 18, 'yne': 9, 'ene': 8, 'vinyl': 8, 'Cl': 7, 'Br': 7}


def opsin(name):
    url = 'https://www.ebi.ac.uk/opsin/ws/' + urllib.parse.quote(name) + '.json'
    with urllib.request.urlopen(url, timeout=30) as r:
        return json.load(r)


def main():
    out, names = [], set()
    for line in MOLS.strip().splitlines():
        parent, groups, name = [x.strip() for x in line.split('|')]
        if parent not in PARENTS: raise SystemExit(f'unknown parent {parent}')
        gs = [[int(g.split(':')[0]), g.split(':')[1]] for g in groups.split()]
        for _, g in gs:
            if g not in GROUPS: raise SystemExit(f'{name}: unknown group {g}')
        if name in names: raise SystemExit(f'{name} twice')
        names.add(name)
        d = opsin(name)
        if d.get('status') != 'SUCCESS': raise SystemExit(f'OPSIN could not read {name}: {d.get("message")}')
        main_g = next((g for g in RANK if any(x[1] == g for x in gs)), None)
        ch = CH[main_g] if main_g else PARENTS[parent]
        if parent == 'benzene' and ch in (7, 4): ch = 17
        out.append({'name': name, 'parent': parent, 'groups': gs, 'smiles': d['smiles'], 'key': d['stdinchikey'], 'ch': ch})
        time.sleep(0.15)
    keys = [m['key'] for m in out]
    dup = {k for k in keys if keys.count(k) > 1}
    if dup: raise SystemExit(f'two names for one structure: {[m["name"] for m in out if m["key"] in dup]}')
    data = {'groups': GROUPS, 'parents': list(PARENTS), 'mols': out}
    (ROOT / 'data/build.json').write_text(json.dumps(data, ensure_ascii=False, indent=0) + '\n', 'utf8')
    print(len(out), 'molecules')


main()
