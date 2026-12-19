"""Writes data/trends.json: the patterns that mixed practice (js/mix.js) is built from.
Usage (from the repo root): python -I -X utf8 tools/build_trends.py   (after build_paths.py)

Each pattern has a question, a rule shown only after an answer, and the problems that test it. Problems are card ids
before hashing: mech:<id>:<step>, pair:<id>, pick:<id>, rxn:<id>, rank:<id>, concept:<id>. A problem belongs to one pattern.
Pattern ids are used in saved practice sets: never rename one.

Leave out problems that only test a memorized value. The rules were written for this site and haven't been reviewed
by a chemist.
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ids = lambda kind, text: [f'{kind}:{x}' for x in text.split()]

# id, topic, the question to ask yourself, the rule, problems
TRENDS = [
  ('base', 7, 'Strong base, or just a strong nucleophile?',
   'On a secondary substrate, a good nucleophile that is a weak base often favors SN2. A strong base favors E2 when a β-hydrogen can line up anti-periplanar to the leaving group. Check sterics, solvent and temperature too.',
   ids('pair', 'thiolate-ethoxide azide-ethoxide cyanide-ethoxide') + ids('pick', 'cyanide-ipr acetate-ipr thiolate-secbu ethoxide-cyclohexyl') + ids('rank', 'sn1sn2e17')),
  ('carbon', 7, 'How open is the carbon?',
   'SN2 needs a clear path to the back of the carbon: methyl is best, then primary, then secondary. Tertiary carbons and sp² ring carbons don’t do it. An accessible allylic or benzylic site can react faster because the adjacent π system stabilizes the transition state. A saturated ring alone provides no such effect.',
   ids('pair', 'primary-tertiary neopentyl allylic ethyl-isobutyl butyl-isopropyl primary-secondary') + ids('pick', 'azide-benzyl ethoxide-tertiary aryl-cyanide') + ids('rank', 'sn1sn2e11 sn1sn2e12 sn1sn2e16')),
  ('bulk', 7, 'Is the base small or bulky?',
   'A bulky base has trouble reaching the carbon, so it takes a hydrogen instead, usually the easiest one to reach. That favors the less substituted alkene.',
   ids('pair', 'small-bulky zaitsev-hofmann methyl-butyl secbu-share ring-share') + ids('pick', 'tbuo-secbu tbuo-isobutyl') + ids('rxn', 'e2zaitsev e2hofmann')),
  ('cation', 7, 'Can a carbocation form?',
   'With no strong base or nucleophile, the carbon has to form a carbocation first. Tertiary, allylic and benzylic carbons can, which gives SN1 and E1. Methyl and simple primary carbons can’t. Heat raises the share of alkene.',
   ids('pair', 'solvolysis heat ethanol-ethoxide') + ids('pick', 'methanol-tertiary acid-heat water-primary methanol-phenylethyl shift-methanol') + ids('rank', 'sn1sn2e14 carbocat1') + ids('rxn', 'sn1h2o')),
  ('leaving', 7, 'How good is the leaving group?',
   'The weaker the base, the better it leaves: iodide, then bromide, then chloride, with fluoride far behind. HO⁻ has to become water or a tosylate first.',
   ids('pair', 'chloride-iodide fluoride-bromide alcohol-tosylate bromide-acid sn1-leaving') + ids('rank', 'leavingg1 leavingg2 leavingg3 sn1sn2e13')),
  ('solvent', 7, 'What does the solvent hold on to?',
   'Solvents with O–H hydrogen-bond to small nucleophiles and slow SN2 down. SN1 is different: it needs a polar solvent to stabilize the ions it makes.',
   ids('pair', 'methanol-dmf ethanol-dmso water-ethanol fluoride-iodide') + ids('pick', 'sn2-solvent sn1-solvent') + ids('rank', 'nucleoph1 nucleoph2 sn1sn2e15')),
  ('shape', 7, 'What happens to the shape?',
   'SN2 flips the stereocenter. SN1 gives a mixture. E2 needs the hydrogen and the leaving group pointing opposite ways, so on a six-membered ring both have to be axial.',
   ids('pair', 'cis-trans tbu-ring') + ids('pick', 'invert racemize lose tosylate-flip trans-product ring-invert')),

  ('attraction', 1, 'What holds the molecules together?',
   'More hydrogen bonding means a higher boiling point. Without it, compare dispersion forces: larger, less branched molecules attract each other more. Water dissolves small molecules that can hydrogen-bond with it.',
   ids('rank', 'physical1 physical2 physical3 physical4 physical5')),
  ('charge', 3, 'What stabilizes the negative charge?',
   'The more stable the base that’s left behind, the stronger the acid. Check the atom holding the charge, then resonance, then nearby electron-pulling groups, then hybridization.',
   ids('rank', 'acidity1 acidity2 acidity3 acidity4 acidity5 acidity6 acidity7 acidity9 acidity11 acidity13')),
  ('lonepair', 22, 'How available is the lone pair?',
   'A lone pair that is free to share is more basic. Resonance, electron-pulling groups and more s character all tie it up.',
   ids('rank', 'basicity2 basicity3 basicity4 aminebas1 aminebas3 aminebas4 carbonyl5 nucleoph7')),
  ('markovnikov', 8, 'Which carbon gets the hydrogen?',
   'Acid adds H so that the more stable carbocation forms. Hydroboration, and HBr with peroxides, put H on the other carbon.',
   ids('rxn', 'hbr styrenehbr oxymerc hydration hbrroor hydrobor alkhg alkbbn') + ids('mech', 'hbr:0')),
  ('sameside', 8, 'Same side, or opposite sides?',
   'When both new bonds form on one surface or in one ring, they end up on the same side. When a three-membered ring opens, the second group comes in from the opposite side.',
   ids('rxn', 'br2 halohyd oso4 epox h2pd lindlar') + ids('mech', 'br2:0 br2:1')),
  ('oxidation', 12, 'How many C–H bonds are left to lose?',
   'Each oxidation step trades a C–H bond for a bond to oxygen. An alcohol carbon with no C–H stops there, and an aldehyde goes on to an acid unless water is kept out.',
   ids('rxn', 'pcc jones1 jones2 tollens') + ids('rank', 'oxidatio1 oxidatio2')),
  ('diene', 16, 'Where do the two new bonds form?',
   'In a Diels–Alder reaction, the ends of the diene bond to the two alkene carbons, and a new C=C appears in the middle. It is fastest with an electron-rich diene and an electron-poor partner.',
   ids('rxn', 'da1 da2 da_cp da_mvk da_dmad da_cpester da_anh') + ids('rank', 'aromatic3 dielsald1')),
  ('directing', 18, 'Where does the ring send the next group?',
   'Groups that give electrons speed the ring up and send the new group ortho or para. Groups that pull electrons slow it down and send it meta. Halogens are the exception: slower, but ortho and para.',
   ids('rxn', 'anisbr acetbr tolnitr nbbr clnitr bznitr anisac fcacyl') + ids('rank', 'aromatic1 aromatic4')),
  ('carbonyl', 19, 'What adds to the C=O carbon?',
   'A strong nucleophile adds to the C=O carbon, and the oxygen picks up H. Less crowding and more electron-pulling groups make the carbon more reactive.',
   ids('rxn', 'grig grigald nabh4 lahket alkynylide cyanohyd') + ids('rank', 'carbonyl1 carbonyl3 carbonyl9')),
  ('replaceo', 19, 'Does the C=O oxygen leave as water?',
   'Under acid, amines and alcohols add to C=O and the oxygen can leave as water. A primary amine gives C=N, a secondary amine gives an enamine, and two alcohols give an acetal. Extra water reverses it.',
   ids('rxn', 'imine oxime enaminepy acetal acetalme deacetal hemiacetal redam')),
  ('acylswap', 20, 'Which group leaves the acyl carbon?',
   'A nucleophile adds, then the better leaving group goes. Acid chlorides and anhydrides react easily, esters need help, and amides are the slowest.',
   ids('rxn', 'amide aclester anhester dimeamide fischer transester esterhyd') + ids('rank', 'carbonyl2 carbonyl8')),
  ('howfar', 20, 'Does it stop early or keep going?',
   'LiAlH₄ and Grignard reagents keep going past the aldehyde or ketone when they start from an ester. DIBAL-H when cold, cuprates and bulky hydrides can stop early.',
   ids('rxn', 'lahester grigester dibal gilman acltoald nitrdibal nitrgrig lahacid')),
  ('alpha', 21, 'Which α-hydrogen comes off?',
   'An α-hydrogen is more acidic when more carbonyls can share the negative charge. LDA in the cold takes the easiest one to reach.',
   ids('rank', 'hacidity1 hacidity2 hacidity3 stabilit7') + ids('rxn', 'lda kinetic malonic acetoacetic')),
  ('condense', 21, 'Where is the new C–C bond?',
   'The α-carbon of one carbonyl attacks the C=O carbon of another. Aldehydes and ketones then often lose water. Esters lose an alcohol instead and give a β-keto ester.',
   ids('rxn', 'aldol claisenschmidt intraaldol robinson1 claisen1 claisen2 crossclaisen dieckmann1 dieckmann2')),
  # Orgo 2 gaps (Dec 2026)
  ('ether', 13, 'Which carbon does the oxygen side break or form at?',
   'A strong nucleophile opens an epoxide at the less crowded carbon. In acid, the carbon that carries more positive charge is attacked. To make an ether by SN2, the halide should be methyl or primary.',
   ids('rxn', 'epoxbase epoxacid epoxgrig halohydclose williamson phenetole alkoxymerc etherhbr') + ids('mech', 'epoxide:0')),
  ('allylcat', 16, 'Which two carbons share the charge?',
   'H⁺ adds to the end of a diene and gives an allylic cation. The nucleophile can add at either end of it. Cold gives the product that forms faster, and warm gives the more stable alkene.',
   ids('rxn', 'conj12 conj14p br2diene pentadienehbr chdhbr isoprenecold isoprenewarm') + ids('mech', 'conj14:0 conj14:1 conj14:2')),
  ('birch', 17, 'Where do the two C=C bonds end up?',
   'Birch reduction adds H at two opposite carbons. A group that gives electrons ends up on a C=C, and a group that pulls electrons ends up on an sp³ carbon.',
   ids('rxn', 'birch1 birch2 birch3 birchtol birchtbu')),
  ('eplus', 18, 'What is the electrophile?',
   'The ring attacks a strong electrophile, then loses H⁺ to become aromatic again. Alkyl cations can rearrange on the way. Acylium ions don’t.',
   ids('rxn', 'eabr chlorbz nitrbz sulfon desulfon fcalk fcbutyl tbubz') + ids('mech', 'eas:0 eas:1 nitration:0 acylium:0')),
  ('sidechain', 18, 'Does the ring react, or the carbon next to it?',
   'Light, NBS, KMnO₄ and MnO₂ act on the benzylic carbon and leave the ring alone. Zn(Hg) with HCl, and Wolff–Kishner, turn a benzylic C=O into CH₂.',
   ids('rxn', 'nbsbenz tolnbs kmno4 tbutoluox benzmno2 clem wk styh2')),
  ('nucaro', 18, 'Can the ring hold a negative charge?',
   'In the activated examples, an electron-withdrawing group such as nitro ortho or para to the leaving group stabilizes the intermediate in addition–elimination. A missing nitro group alone cannot identify a benzyne pathway. Look for an available ortho H and suitably forcing conditions.',
   ids('rxn', 'snar1 snar2 snarortho benzyne1 benzyne2 dowphenol') + ids('mech', 'snar:1 benzyne:0')),
  ('wittig', 19, 'Which carbons make the new C=C?',
   'In a Wittig reaction, the C=O carbon and the ylide carbon become the two alkene carbons. The double bond never moves.',
   ids('rxn', 'wittig wittig2 wittigester wittigphch dmpwittig')),
  ('selective', 19, 'Which group does this reagent leave alone?',
   'NaBH₄ reduces aldehydes and ketones but not esters. LiAlH₄ reduces both. To change the less reactive group first, hide the ketone as an acetal.',
   ids('rxn', 'nabh4sel kenabh4 ketolah protlah enoneh2')),
  ('conjugate', 21, 'C=O carbon or β-carbon?',
   'Cuprates, stabilized enolates, amines and thiols add to the β-carbon of an enone. Organolithium reagents attack the C=O carbon.',
   ids('rxn', 'cuprate14 cupmvk cupcinn enonemeli azamich thiamich michael1 michaae') + ids('mech', 'michael:0 michael:1')),
  ('losesco2', 21, 'Is there a C=O β to the acid?',
   'An acid with a C=O two carbons away loses CO₂ when heated. Malonic ester becomes a substituted acetic acid, and acetoacetic ester becomes a methyl ketone.',
   ids('rxn', 'malonictwo malonicring aaebenzyl ketoacidheat cyclopentdecarb') + ids('mech', 'decarboxylation:0')),
  ('alphax', 21, 'One halogen, or all of them?',
   'In acid, the α-carbon takes one halogen and stops. In base, each halogen speeds up the next one, so a CH₃ next to C=O is fully replaced and then leaves.',
   ids('rxn', 'alphabr phenacylbr hvz haloform iodoform') + ids('mech', 'haloform:1 haloform:2')),
  ('makeamine', 22, 'How does the nitrogen get in, and do carbons come with it?',
   'Gabriel and azide add nitrogen alone. Cyanide and then reduction adds a carbon too. Reductive amination joins an amine to a C=O carbon. The Hofmann rearrangement loses a carbon.',
   ids('rxn', 'gabriel azidered cyanidelah nitrilelah nitrlah redam1 redam2 amidelah lahamide hofmann nitrored')),
  ('diazo', 22, 'What takes the place of N₂?',
   'Copper salts add Cl, Br or CN. KI adds I, HBF₄ adds F, hot water adds OH, and H₃PO₂ adds H. An electron-rich ring keeps both nitrogens.',
   ids('rxn', 'sandbr sandcl sandcn diazoh diazof diazoi diazoh3po2 azo')),
  ('sugarend', 24, 'Which carbon of the sugar reacts?',
   'Find the former carbonyl carbon. It becomes the anomeric center on ring closure. In glucose the hemiacetal at C1 can reopen to an aldehyde. In fructose the hemiketal at C2 can reopen to a ketone. A glycosidic bond locks the corresponding center until hydrolysis.',
   ids('rxn', 'glycoside1 glycosidehyd glumethyl permethhyd glucitol frucred gluconic glutollens glucaric') + ids('mech', 'glycoside:0 glycoside:1 mutarot:1 enediol:0 enediol:3')),
  ('makeaa', 25, 'Where does the side chain come from?',
   'Find the α-carbon, then ask what brings N and what brings the side chain. In Strecker it is the aldehyde, in the malonate routes it is the alkyl halide, and in reductive amination it is the α-keto acid.',
   ids('rxn', 'aaredam aastrecker aahvz aaacetamido aaphthal')),
  ('protect', 25, 'Which end is blocked, and which is free?',
   'A peptide bond forms between the one free acid and the one free amine. Boc comes off with acid, Fmoc with base, Cbz with H₂ and Pd, and a methyl ester with hydroxide.',
   ids('rxn', 'bocgly cbzala bocoff cbzoff fmocoff pheester dccglygly bocaladcc dipepester') + ids('mech', 'dcc:0 dcc:2')),
]

def main():
    rd = lambda f: json.loads((ROOT / 'data' / f).read_text(encoding='utf-8'))
    paths, rx = rd('paths.json'), rd('reactions.json')
    known = {f"mech:{m['id']}:{i}" for m in rd('mechanisms.json') for i, s in enumerate(m['steps']) if s['arrows']}
    for kind, xs in (('pair', paths['pairs']), ('pick', paths['picks']), ('rxn', rx['predict']), ('rank', rd('rankings.json'))):
        known |= {f"{kind}:{x['id']}" for x in xs}
    seen = {}
    for t in TRENDS:
        for x in t[4]:
            assert x in known, (t[0], x)
            assert x not in seen, (x, seen[x], t[0])
            seen[x] = t[0]
    loose = [f"{k}:{x['id']}" for k in ('pair', 'pick') for x in paths[k + 's'] if f"{k}:{x['id']}" not in seen]
    assert not loose, ('in no pattern', loose)
    out = [dict(zip(('id', 'ch', 'q', 'rule', 'items'), t)) for t in TRENDS]
    # Short conceptual checks are used in mixed practice only. Stable question
    # names survive wording edits and leave existing review queues untouched.
    for pattern in json.loads((ROOT / 'tools/mix_questions.json').read_text('utf-8')):
        questions = pattern.pop('questions')
        items = {}
        for key, problem in questions.items():
            item = f"concept:{pattern['id']}-{key}"
            assert item not in seen and len(set(problem['options'])) == 3
            items[item] = problem
            seen[item] = pattern['id']
        out.append(dict(pattern, items=list(items), questions=items))
    (ROOT / 'data/trends.json').write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    print(len(out), 'patterns,', len(seen), 'problems; topic 7:', {t[0]: len(t[4]) for t in TRENDS if t[1] == 7})

if __name__ == '__main__':
    main()
