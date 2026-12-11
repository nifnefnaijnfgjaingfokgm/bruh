"""Build data/spectra.json: the molecules for the spectroscopy drills (#/spec).

Only names and uses are written here. OPSIN (EMBL-EBI) turns each name into SMILES and a standard InChIKey, so a
name can't drift from its structure; tests/data.test.js then checks with RDKit.js that each SMILES gives that same
InChIKey. The spectra themselves are not stored: js/spec.js works them out from the structure with shift and band
tables when the page opens (teaching spectra, first-order and approximate, never copied from a database).

Uses: "nmr" (¹H assignment, structure shown), "puzzle" (structure ID: formula, IR, ¹H and ¹³C; draw the answer),
"count" (extra structures for the signal-count drill). Every molecule also feeds the IR and MS drills.

Usage (from the repo root): python -I -X utf8 tools/build_spectra.py data/spectra.json
"""
import json, sys, time, urllib.parse, urllib.request

# (id, name, use) — ids are fixed once published: review history is keyed by them.
MOLS = [
 # ¹H NMR assignment (40)
 ("ethanol", "ethanol", "nmr"), ("bromoethane", "bromoethane", "nmr"), ("1-bromopropane", "1-bromopropane", "nmr"),
 ("2-bromopropane", "2-bromopropane", "nmr"), ("1-chloro-2-methylpropane", "1-chloro-2-methylpropane", "nmr"),
 ("tert-butanol", "2-methylpropan-2-ol", "nmr"), ("ethyl-acetate", "ethyl acetate", "nmr"), ("methyl-acetate", "methyl acetate", "nmr"),
 ("butanone", "butan-2-one", "nmr"), ("propanal", "propanal", "nmr"), ("acetaldehyde", "acetaldehyde", "nmr"),
 ("propanoic-acid", "propanoic acid", "nmr"), ("diethyl-ether", "ethoxyethane", "nmr"), ("anisole", "methoxybenzene", "nmr"),
 ("toluene", "toluene", "nmr"), ("ethylbenzene", "ethylbenzene", "nmr"), ("cumene", "(propan-2-yl)benzene", "nmr"),
 ("p-cresol", "4-methylphenol", "nmr"), ("4-chlorotoluene", "1-chloro-4-methylbenzene", "nmr"), ("acetophenone", "1-phenylethan-1-one", "nmr"),
 ("benzaldehyde", "benzaldehyde", "nmr"), ("methyl-benzoate", "methyl benzoate", "nmr"), ("ethyl-benzoate", "ethyl benzoate", "nmr"),
 ("benzoic-acid", "benzoic acid", "nmr"), ("styrene", "ethenylbenzene", "nmr"), ("ethyl-crotonate", "ethyl (E)-but-2-enoate", "nmr"),
 ("propanenitrile", "propanenitrile", "nmr"), ("1-nitropropane", "1-nitropropane", "nmr"), ("triethylamine", "N,N-diethylethanamine", "nmr"),
 ("propylamine", "propan-1-amine", "nmr"), ("n-ethylacetamide", "N-ethylacetamide", "nmr"), ("1,1-dichloroethane", "1,1-dichloroethane", "nmr"),
 ("pentan-3-one", "pentan-3-one", "nmr"), ("4-methylpentan-2-one", "4-methylpentan-2-one", "nmr"), ("isobutyraldehyde", "2-methylpropanal", "nmr"),
 ("mtbe", "2-methoxy-2-methylpropane", "nmr"), ("1,4-dimethoxybenzene", "1,4-dimethoxybenzene", "nmr"), ("4-nitrotoluene", "1-methyl-4-nitrobenzene", "nmr"),
 ("benzyl-alcohol", "phenylmethanol", "nmr"), ("methyl-propanoate", "methyl propanoate", "nmr"),
 # Structure-ID puzzles (25)
 ("propan-1-ol", "propan-1-ol", "puzzle"), ("butanal", "butanal", "puzzle"), ("3-methylbutan-2-one", "3-methylbutan-2-one", "puzzle"),
 ("isopropyl-acetate", "propan-2-yl acetate", "puzzle"), ("ethyl-propanoate", "ethyl propanoate", "puzzle"), ("isobutyric-acid", "2-methylpropanoic acid", "puzzle"),
 ("1-chlorobutane", "1-chlorobutane", "puzzle"), ("tert-butyl-bromide", "2-bromo-2-methylpropane", "puzzle"), ("butanenitrile", "butanenitrile", "puzzle"),
 ("diisopropyl-ether", "2-(propan-2-yloxy)propane", "puzzle"), ("propylbenzene", "propylbenzene", "puzzle"), ("propiophenone", "1-phenylpropan-1-one", "puzzle"),
 ("4-methylbenzaldehyde", "4-methylbenzaldehyde", "puzzle"), ("4-methoxyacetophenone", "1-(4-methoxyphenyl)ethan-1-one", "puzzle"),
 ("phenyl-acetate", "phenyl acetate", "puzzle"), ("phenylacetic-acid", "2-phenylacetic acid", "puzzle"), ("but-1-yne", "but-1-yne", "puzzle"),
 ("propanamide", "propanamide", "puzzle"), ("butylamine", "butan-1-amine", "puzzle"), ("pentan-2-one", "pentan-2-one", "puzzle"),
 ("4-bromoethylbenzene", "1-bromo-4-ethylbenzene", "puzzle"), ("3-chloropropanoic-acid", "3-chloropropanoic acid", "puzzle"),
 ("1,3-dichloropropane", "1,3-dichloropropane", "puzzle"), ("isobutanol", "2-methylpropan-1-ol", "puzzle"), ("tert-butylbenzene", "tert-butylbenzene", "puzzle"),
 # Extra structures for counting signals (symmetry practice)
 ("p-xylene", "1,4-dimethylbenzene", "count"), ("o-xylene", "1,2-dimethylbenzene", "count"), ("m-xylene", "1,3-dimethylbenzene", "count"),
 ("mesitylene", "1,3,5-trimethylbenzene", "count"), ("neopentane", "2,2-dimethylpropane", "count"), ("2,3-dimethylbutane", "2,3-dimethylbutane", "count"),
 ("2,2-dimethylbutane", "2,2-dimethylbutane", "count"), ("cyclohexane", "cyclohexane", "count"), ("1,4-dioxane", "1,4-dioxane", "count"),
 ("naphthalene", "naphthalene", "count"), ("cis-2-butene", "(Z)-but-2-ene", "count"), ("isobutylene", "2-methylprop-1-ene", "count"),
 ("but-1-ene", "but-1-ene", "count"), ("vinyl-chloride", "chloroethene", "count"), ("o-dichlorobenzene", "1,2-dichlorobenzene", "count"),
 ("m-dichlorobenzene", "1,3-dichlorobenzene", "count"), ("p-dichlorobenzene", "1,4-dichlorobenzene", "count"), ("pentane", "pentane", "count"),
 ("isopentane", "2-methylbutane", "count"), ("3-methylpentane", "3-methylpentane", "count"), ("cyclopentanone", "cyclopentanone", "count"),
 ("acetone", "propan-2-one", "count"), ("1,2-dichloroethane", "1,2-dichloroethane", "count"), ("methylcyclohexane", "methylcyclohexane", "count"),
 ("2-butanol", "butan-2-ol", "count"), ("heptan-4-one", "heptan-4-one", "count"), ("benzene", "benzene", "count"),
 ("1,2,4-trichlorobenzene", "1,2,4-trichlorobenzene", "count"), ("dimethyl-terephthalate", "dimethyl benzene-1,4-dicarboxylate", "count"),
 ("cyclohexanone", "cyclohexanone", "count"),
]

def opsin(name):
    url = 'https://www.ebi.ac.uk/opsin/ws/' + urllib.parse.quote(name) + '.json'
    with urllib.request.urlopen(url, timeout=30) as r:
        return json.load(r)

ids = [m[0] for m in MOLS]
if len(ids) != len(set(ids)): raise SystemExit('duplicate id')
out = []
for mid, name, use in MOLS:
    d = opsin(name)
    if d.get('status') != 'SUCCESS': raise SystemExit(f'OPSIN could not read {name}: {d.get("message")}')
    out.append({'id': mid, 'name': name, 'use': use, 'ch': 14 if use == 'ir' else 15, 'smiles': d['smiles'], 'key': d['stdinchikey']})
    time.sleep(0.3)
json.dump(out, open(sys.argv[1], 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(len(out), 'molecules:', {u: sum(m['use'] == u for m in out) for u in ('nmr', 'puzzle', 'count')})
