"""Build data/names.json for the naming drill.

For each target name, OPSIN (EMBL-EBI) gives the structure as SMILES and a standard InChIKey.
At study time the learner's typed name is parsed by OPSIN too, and the two InChIKeys are compared,
so any correct name for the structure is accepted.

Usage: python -I -X utf8 tools/build_names.py data/names.json
"""
import json, sys, time, urllib.parse, urllib.request

# (IUPAC name, skill, guide chapter)
TARGETS = [
 ("2-methylpentane", "alkanes", 4), ("2,2-dimethylbutane", "alkanes", 4), ("3-ethyl-2-methylhexane", "alkanes", 4),
 ("methylcyclohexane", "rings", 4), ("1,1-dimethylcyclopropane", "rings", 4), ("ethylcyclopentane", "rings", 4),
 ("cis-1,2-dimethylcyclohexane", "ring stereo", 5), ("trans-1,3-dimethylcyclopentane", "ring stereo", 5),
 ("but-1-ene", "alkenes", 8), ("(E)-pent-2-ene", "alkenes", 8), ("(Z)-but-2-ene", "alkenes", 8),
 ("2-methylbut-2-ene", "alkenes", 8), ("cyclohexene", "alkenes", 8), ("buta-1,3-diene", "alkenes", 16),
 ("but-2-yne", "alkynes", 9), ("pent-1-yne", "alkynes", 9),
 ("propan-2-ol", "alcohols", 12), ("2-methylbutan-2-ol", "alcohols", 12), ("cyclohexanol", "alcohols", 12),
 ("(R)-butan-2-ol", "R/S", 5), ("(S)-2-chlorobutane", "R/S", 5), ("prop-2-en-1-ol", "alcohols", 12),
 ("2-bromo-2-methylpropane", "halides", 7), ("1-chloro-3-methylbutane", "halides", 7),
 ("ethoxyethane", "ethers", 13), ("methoxybenzene", "ethers", 13),
 ("butanal", "aldehydes", 19), ("2-methylpropanal", "aldehydes", 19), ("benzaldehyde", "aldehydes", 19),
 ("pentan-3-one", "ketones", 19), ("cyclohexanone", "ketones", 19), ("4-methylpentan-2-one", "ketones", 19), ("but-3-en-2-one", "ketones", 19),
 ("butanoic acid", "acids", 20), ("3-methylbutanoic acid", "acids", 20), ("benzoic acid", "acids", 20),
 ("ethyl acetate", "esters", 20), ("methyl propanoate", "esters", 20), ("propanoyl chloride", "acid chlorides", 20),
 ("N-methylacetamide", "amides", 20), ("butanenitrile", "nitriles", 20), ("acetic anhydride", "anhydrides", 20),
 ("propan-1-amine", "amines", 22), ("N,N-dimethylaniline", "amines", 22), ("aniline", "amines", 22),
 ("2-chlorophenol", "aromatics", 18), ("1-methyl-4-nitrobenzene", "aromatics", 18), ("1,3-dibromobenzene", "aromatics", 18),
]

def opsin(name):
    url = 'https://www.ebi.ac.uk/opsin/ws/' + urllib.parse.quote(name) + '.json'
    with urllib.request.urlopen(url, timeout=30) as r:
        return json.load(r)

out = []
for name, skill, ch in TARGETS:
    d = opsin(name)
    if d.get('status') != 'SUCCESS': raise SystemExit(f'OPSIN could not read {name}: {d.get("message")}')
    out.append({'name': name, 'skill': skill, 'ch': ch, 'smiles': d['smiles'], 'key': d['stdinchikey']})
    time.sleep(0.3)
json.dump(out, open(sys.argv[1], 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(len(out), 'names')
