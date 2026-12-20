"""Precompute the offline molecule collection. Run with RDKit 2026.09.3.

The 2D diagram and the sampled conformer start from the *same* ordered
molecule. Coordinates in the diagram are pixels in a 340 x 340 viewBox.
Regeneration is optional. CI checks the shipped assets with RDKit.js.
"""
from pathlib import Path
import json
import re
import tempfile

from rdkit import Chem, rdBase
from rdkit.Chem import AllChem, rdDepictor, rdMolDescriptors
from rdkit.Chem.Draw import rdMolDraw2D

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'data/structures'
SIZE = 340
# Alternate names of the same compound. Do not collapse missing stereochemistry.
ALIASES = {
    'menthol': '(-)-menthol',
    '(R)-2-butanol': '(R)-butan-2-ol', '(R)-butanol-2': '(R)-butan-2-ol',
    '(S)-butan-2-yl chloride': '(S)-2-chlorobutane',
    'isopropanol': 'propan-2-ol', 'isopropyl alcohol': 'propan-2-ol',
    'cis-2-butene': '(Z)-but-2-ene', 'cis-but-2-ene': '(Z)-but-2-ene',
    'trans-but-2-ene': 'trans-2-butene', '(E)-but-2-ene': 'trans-2-butene',
    'trans-2-pentene': '(E)-pent-2-ene', 'trans-pent-2-ene': '(E)-pent-2-ene',
    'isooctane': '2,2,4-trimethylpentane', 'ethyl ethanoate': 'ethyl acetate',
    '2-methyl-2-butanol': '2-methylbutan-2-ol', 'cyclohexan-1-ol': 'cyclohexanol',
    '3-pentanone': 'pentan-3-one', 'allyl alcohol': 'prop-2-en-1-ol',
    'tert-butyl bromide': '2-bromo-2-methylpropane', 'acetic acid anhydride': 'acetic anhydride',
    'isobutyraldehyde': '2-methylpropanal', 'butyric acid': 'butanoic acid',
    'propylamine': 'propan-1-amine', 'ethyl ether': 'ethoxyethane',
    'N-methylethanamide': 'N-methylacetamide', 'o-chlorophenol': '2-chlorophenol',
    'p-nitrotoluene': '1-methyl-4-nitrobenzene', 'm-dibromobenzene': '1,3-dibromobenzene'
}


def read(name):
    return json.loads((ROOT / name).read_text(encoding='utf-8'))


def diagram(smi):
    m = Chem.MolFromSmiles(smi)
    rdDepictor.Compute2DCoords(m)
    d = rdMolDraw2D.MolDraw2DSVG(SIZE, SIZE)
    opt = d.drawOptions()
    opt.padding = .13
    opt.bondLineWidth = 3
    opt.maxFontSize = 35
    d.DrawMolecule(m)
    xy = [[round(d.GetDrawCoords(i).x, 1), round(d.GetDrawCoords(i).y, 1)] for i in range(m.GetNumAtoms())]
    d.FinishDrawing()
    svg = d.GetDrawingText()
    svg = svg[svg.index('<svg'):]
    svg = re.sub(r"<!--.*?-->| class='[^']*'", '', svg, flags=re.S)
    svg = re.sub(r'\s+', ' ', svg).replace('fill-rule:evenodd;', '').replace('stroke-opacity:1;', '')
    svg = svg.replace('stroke-linecap:butt;', '').replace('stroke-linejoin:miter;', '')
    return dict(svg=svg, xy=xy)


def conformer(x):
    m = Chem.MolFromSmiles(x['smiles'])
    assert Chem.MolToInchiKey(m) == x['key'], x['name']
    with_h = Chem.AddHs(m)
    opts = AllChem.ETKDGv3()
    opts.randomSeed = 4607
    ids = AllChem.EmbedMultipleConfs(with_h, numConfs=6, params=opts)
    assert len(ids), x['name']
    fits = AllChem.MMFFOptimizeMoleculeConfs(with_h, maxIters=1000)
    ranked = sorted((e, i) for i, (status, e) in enumerate(fits) if status == 0)
    assert ranked, x['name']
    _, best = ranked[0]
    sdf = Chem.MolToMolBlock(with_h, confId=best)
    check = Chem.MolFromMolBlock(sdf, removeHs=False)
    assert [a.GetSymbol() for a in check.GetAtoms()][:m.GetNumAtoms()] == [a.GetSymbol() for a in m.GetAtoms()]
    # Check the sampled geometry against every stereocenter or alkene
    # specified in the source, while allowing unspecified centers either way.
    Chem.RemoveStereochemistry(check)
    Chem.AssignStereochemistryFrom3D(check)
    assert check.HasSubstructMatch(m, useChirality=True), x['name']
    return dict(sdf=sdf, formula=rdMolDescriptors.CalcMolFormula(m),
                unspecified=any(str(i.specified) == 'Unspecified' for i in Chem.FindPotentialStereo(m)))


def main():
    names, models, figures = {}, [], {}
    def figure(smi):
        if smi not in figures:
            figures[smi] = len(figures)
    sources = (read('data/names.json') + read('data/spectra.json') +
               read('data/build.json')['mols'] + read('tools/model-sources.json'))
    for x in sources:
        name = x['name'].lower().replace('−', '-')
        if name in names:
            assert models[names[name]]['key'] == x['key'], name
        else:
            names[name] = len(models)
            models.append({k:x[k] for k in ['name', 'smiles', 'key', 'cid'] if k in x})
        figure(x['smiles'])
    for other, first in ALIASES.items():
        i = names[first.lower()]
        assert names.setdefault(other.lower(), i) == i
    rxn = read('data/reactions.json')
    for row in rxn['predict']:
        figure(row['start'])
        figure(row['product'])
        for alt in row['alts']:
            figure(alt)
    for row in rxn['synth']:
        figure(row['start'])
        figure(row['target'])
    for smi in (r'CC/C=C\CC', 'CC/C=C/CC'):
        figure(smi)
    for x in read('data/notes.json')['aromatic']:
        figure(x['smiles'])
    with tempfile.TemporaryDirectory() as temporary:
        folder = Path(temporary)
        def write(name, value):
            (folder / name).write_text(json.dumps(value, ensure_ascii=False, separators=(',',':'))+'\n', encoding='utf-8')
        def batches(key, values, fn):
            for start in range(0, len(values), 16):
                write(f'{key}-{start//16}.json',[fn(v) for v in values[start:start+16]])
        batches('model', models, conformer)
        batches('figure', list(figures), diagram)
        write('index.json',dict(source=rdBase.rdkitVersion, names=names, models=models, figures=figures))
        OUT.mkdir(exist_ok=True)
        for previous in OUT.glob('*.json'):
            if not (folder / previous.name).exists():
                previous.unlink()
        for file in folder.iterdir():
            (OUT / file.name).write_bytes(file.read_bytes())
    print(len(names), 'names,', len(models), 'models,', len(figures), 'precomputed drawings')


if __name__ == '__main__':
    main()
