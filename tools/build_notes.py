"""Builds data/notes.json: the conditions and the "why not" for each mechanism, and the "why not" for each
predict-the-product problem. "Why not" names the most tempting wrong answer and why it doesn't happen.
Original writing. Kept apart from build_rxn.py, which refetches InChIKeys from PubChem.
Usage: python -I -X utf8 tools/build_notes.py"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

MECH = {
  'sn2': ('Strong nucleophile, methyl substrate; a polar aprotic solvent speeds it up.',
          'Not SN1: a methyl cation is far too unstable to form. Not E2: there is no β-hydrogen to remove.'),
  'sn1': ('Tertiary substrate, weak nucleophile (water), polar protic solvent.',
          'Not SN2: three methyl groups block the back of the carbon.'),
  'e2': ('Strong base, secondary halide, heat.',
         'Not SN2: ethoxide is a strong base and the carbon is secondary, so removing a β-hydrogen wins.'),
  'e1': ('Tertiary alcohol, strong acid (H₂SO₄ or H₃PO₄), heat.',
         'Not E2: there is no strong base, and OH must first be protonated to leave as water.'),
  'hbr': ('HBr with no peroxides.',
          'Not anti-Markovnikov: the proton goes where it leaves the more stable (secondary) carbocation.'),
  'br2': ('Br₂ in an inert solvent such as CH₂Cl₂.',
          'Not a free carbocation: the bromonium ion bridges both carbons, which is why the two bromines end up anti.'),
  'hydroboration': ('BH₃·THF, then H₂O₂ and NaOH.',
                    'Not Markovnikov: H and B add in one step with no carbocation, and boron goes to the less hindered carbon.'),
  'nabh4': ('NaBH₄ in methanol or ethanol.',
            'NaBH₄ is mild enough to use in alcohol solvents; unlike LiAlH₄ it leaves esters alone.'),
  'grignard': ('Dry ether, then aqueous acid in a separate workup step.',
               'Water is kept out until the end: a Grignard reagent is a strong base and would simply be protonated.'),
  'cyanohydrin': ('NaCN with some HCN, slightly basic.',
                  'Not substitution: an aldehyde or ketone has no leaving group, so the alkoxide is protonated instead of collapsing back.'),
  'acylsub': ('Acid chloride with excess ammonia.',
              'Not addition as with a ketone: chloride is a good leaving group, so the tetrahedral intermediate collapses and expels it.'),
  'saponification': ('NaOH in water, then acid workup to get the free acid.',
                     'Not reversible like Fischer esterification: the last step makes a carboxylate, which no longer reacts with the alcohol.'),
  'aldol': ('Catalytic NaOH, kept cool (heating would dehydrate the product).',
            'Not a Cannizzaro reaction: acetaldehyde has α-hydrogens, so the enolate forms and adds instead.'),
  'alkylation': ('LDA at −78 °C, then a methyl or primary halide.',
                 'Not with NaOH: a weaker base leaves ketone alongside enolate, which invites aldol side reactions. Enolates react with alkyl halides mostly at carbon.'),
  'eas': ('Br₂ with FeBr₃, a Lewis acid that makes bromine more electrophilic.',
          'Not addition as with an alkene: losing the proton restores the aromatic ring, which is far more stable.'),
  'diels': ('Heat; the diene must be able to sit s-cis.',
            'Not stepwise: both new bonds form in one concerted step, so the dienophile keeps its stereochemistry.'),
  'epoxide': ('Methoxide in methanol, basic.',
              'Under basic conditions the nucleophile attacks the less hindered carbon by SN2. Under acid it would favor the more substituted carbon.'),
  'wittig': ('Phosphonium ylide, aprotic solvent.',
             'Not an alcohol as with a Grignard: the oxygen ends up on phosphorus, and the strong P=O bond of Ph₃P=O drives the reaction to an alkene.'),
  'tautomer': ('Trace acid (base works too, through the enolate).',
               'The enol does not last: the keto form is usually far more stable because C=O is a stronger bond than C=C.'),
  'acylium': ('Acid chloride with AlCl₃.',
              'Not rearranged, unlike Friedel–Crafts alkylation: resonance with oxygen (C≡O⁺) keeps the acylium ion intact.'),
  'conj14': ('One equivalent of HBr. Cold (about −80 °C) favors the 1,2 product; warm (about 40 °C) favors the 1,4 product.',
             'Not protonation at C2: that would give a primary carbocation with no resonance. Protonating C1 gives the allylic cation.'),
  'nitration': ('Concentrated HNO₃ with concentrated H₂SO₄.',
                'Not with HNO₃ alone: nitric acid is too weak an electrophile. Sulfuric acid protonates it so it loses water and gives NO₂⁺.'),
  'snar': ('A strong nucleophile, and an electron-withdrawing group (here NO₂) ortho or para to the leaving group.',
           'Not SN2: backside attack is impossible through the ring. Not SN1: an aryl cation is far too unstable. Not benzyne: there is no strong enough base.'),
  'benzyne': ('NaNH₂ in liquid NH₃ (a very strong base), with no activating group needed.',
              'Not SNAr: there is no electron-withdrawing group to hold the negative charge. Not SN2: backside attack through a ring is impossible.'),
  'decarboxylation': ('Gentle heat; a carbonyl β to the COOH.',
                      'Ordinary carboxylic acids don\'t do this: without the β-carbonyl there is no six-membered cyclic path.'),
}

PREDICT = {
  'sn2cn': 'Not E2: cyanide is a weak base and the carbon is primary, so elimination is minor.',
  'sn1h2o': 'Not SN2: a tertiary carbon is too crowded for backside attack. Some E1 alkene forms too, but water is a weak base.',
  'e2zaitsev': 'Not SN2: the carbon is tertiary. Not the less substituted alkene: ethoxide is small enough to reach the inner hydrogen.',
  'e2hofmann': 'Not the more substituted alkene: bulky tert-butoxide can’t easily reach the hydrogen on the inner carbon.',
  'sn2sme': 'Not E2: thiolates are strong nucleophiles but weak bases, and the halide is primary.',
  'sn2bn': 'No elimination is possible: the carbon next to the benzylic carbon is in the ring and carries no hydrogen.',
  'hbr': 'Not the anti-Markovnikov bromide: without peroxides the proton adds first, giving the tertiary carbocation, so Br ends up on the more substituted carbon.',
  'hbrroor': 'Not the Markovnikov bromide: with peroxides a bromine radical adds first, to the less substituted carbon, leaving the more stable tertiary radical.',
  'hydrobor': 'Not the tertiary alcohol: no carbocation forms, and boron goes to the less hindered carbon.',
  'oxymerc': 'Not the anti-Markovnikov alcohol (that is hydroboration): water attacks the more substituted carbon of the mercurinium ion, and nothing rearranges.',
  'hydration': 'Not 3,3-dimethyl-2-butanol: the secondary carbocation rearranges by a methyl shift to a tertiary one before water adds.',
  'br2': 'Not the cis dibromide: bromide opens the bromonium ion from the opposite face.',
  'halohyd': 'Not the dibromide: water far outnumbers bromide, so water opens the bromonium ion.',
  'oso4': 'Not the trans diol: both oxygens arrive together from one osmate ester on the same face. Trans diols come from opening an epoxide.',
  'ozonolysis': 'Not a carboxylic acid: dimethyl sulfide is a reducing workup, so the aldehyde end stays an aldehyde. An H₂O₂ workup would give the acid.',
  'epox': 'Not a diol: with no water or acid present, the epoxide survives.',
  'h2pd': 'Nothing more happens: H₂ adds across the C=C, and the catalyst does not touch C–C single bonds.',
  'styrenehbr': 'Not the primary bromide: H adds to the end carbon, leaving a benzylic cation stabilized by the ring.',
  'alkhg': 'Not an aldehyde: OH adds to the inner carbon (Markovnikov), and that enol becomes a methyl ketone.',
  'alkbbn': 'Not the methyl ketone: boron adds to the end carbon, so the enol becomes an aldehyde. Bulky 9-BBN adds only once.',
  'lindlar': 'Not the trans alkene or the alkane: the poisoned catalyst adds H₂ to one face and stops at the alkene.',
  'nanh3': 'Not the cis alkene: the electrons arrive one at a time, and the intermediate settles into the trans shape.',
  'acetylide': 'Not elimination: ethyl bromide is primary, so the acetylide substitutes by SN2.',
  'alkhbr2': 'Not the 1,2-dibromide: both bromines go to the inner carbon (Markovnikov twice), giving a geminal dibromide.',
  'nbsbenz': 'Not ring bromination: light and NBS make bromine radicals, which take the weak benzylic C–H.',
  'br2hv': 'Not 1-bromo-2-methylpropane: bromine radicals strongly prefer the weaker tertiary C–H.',
  'nbsallyl': 'Not 1,2-dibromocyclohexane: NBS keeps Br₂ so scarce that radical substitution at the allylic C–H beats addition.',
  'pcc': 'Not the carboxylic acid: PCC works without water, so the aldehyde can’t form a hydrate and stops there.',
  'jones1': 'Not the aldehyde: in water the aldehyde forms a hydrate, which is oxidized again to the acid.',
  'jones2': 'Nothing further: a ketone has no hydrogen on the carbonyl carbon left to remove.',
  'dehyd': 'Not 2-methyl-1-butene: E1 gives mostly the more substituted alkene.',
  'pbr3': 'Not an alkene, and no rearrangement: PBr₃ turns OH into a good leaving group that bromide displaces by SN2.',
  'socl2': 'Not an alkene: pyridine only mops up HCl while chloride replaces the chlorosulfite group.',
  'epoxbase': 'Not OCH₃ on the tertiary carbon: a strong nucleophile opens the epoxide by SN2 at the less hindered carbon.',
  'epoxacid': 'Not OCH₃ on the CH₂: the protonated epoxide carries most of its positive charge on the tertiary carbon, so methanol attacks there.',
  'williamson': 'Not cyclohexene: the halide partner is primary (ethyl bromide), so SN2 wins. Cyclohexyl bromide with ethoxide would mostly eliminate.',
  'etherhbr': 'Not bromobenzene: bromide can’t substitute at an sp² ring carbon, so it attacks the methyl and phenol is left.',
  'da1': 'Not a four-membered ring: a diene and a dienophile join in one step to make a six-membered ring.',
  'da2': 'Not the "meta" (1,3) isomer: the methyl-bearing diene is most nucleophilic at the end that pairs with the ester’s β-carbon, giving the 1,4 ("para") product.',
  'eabr': 'Not an addition product: losing a proton restores the aromatic ring.',
  'fcacyl': 'Not ortho: methyl directs ortho and para, and the bulky acylium ion goes para.',
  'anisbr': 'Not meta: OCH₃ donates electrons by resonance and directs ortho/para; para is less crowded.',
  'acetbr': 'Not ortho or para: the acyl group withdraws electrons and directs meta.',
  'fcalk': 'Not propylbenzene: the primary species rearranges by a hydride shift to the secondary isopropyl cation first.',
  'clem': 'Not the alcohol: zinc amalgam in acid removes the oxygen completely, turning C=O into CH₂.',
  'kmno4': 'Not 3-phenylpropanoic acid: the cut happens at the benzylic carbon, so the rest of the chain is lost.',
  'grig': 'Not an alkene: the acid workup only protonates the alkoxide; dehydration would need strong acid and heat.',
  'wittig': 'Not 1-methylcyclohexene: the Wittig reaction puts the C=C exactly where the C=O was.',
  'nabh4': 'Not ethylbenzene: NaBH₄ reduces the C=O only as far as the alcohol, and leaves the ring alone.',
  'acetal': 'Not the hemiacetal: removing water drives the reaction on to the cyclic acetal.',
  'imine': 'Not an enamine: methylamine is a primary amine, so it can lose its N–H to make C=N. Secondary amines give enamines.',
  'redam': 'Not cyclohexanol: NaBH₃CN is too mild to reduce the ketone quickly, but it reduces the iminium ion as soon as it forms.',
  'wk': 'Not an alcohol: hydrazine makes a hydrazone, and base with heat drives off N₂, leaving CH₂.',
  'cyanohyd': 'Not substitution: an aldehyde has no leaving group, so cyanide adds and the oxygen is protonated.',
  'lahester': 'Not benzaldehyde: the aldehyde formed partway is reduced faster than the ester, so LiAlH₄ goes on to the primary alcohol.',
  'grigester': 'Not the ketone: the ketone formed after the first addition reacts faster than the ester, so a second CH₃MgBr adds.',
  'amide': 'Not an addition product as with a ketone: chloride is a good leaving group, so the tetrahedral intermediate collapses back to C=O.',
  'fischer': 'It is an equilibrium: excess methanol (and removing water) pushes it toward the ester.',
  'dibal': 'Not 1-hexanol: at −78 °C the tetrahedral intermediate holds together until workup, so only one hydride is delivered.',
  'gilman': 'Not the tertiary alcohol: Gilman reagents react with acid chlorides but are too mild to add to the ketone they make.',
  'hofmann': 'Not benzylamine: the carbonyl carbon leaves as CO₂, so the amine has one carbon fewer than the amide.',
  'lda': 'Not a mixture with ketone left over: LDA turns all the ketone into enolate first, which then takes one methyl on carbon.',
  'kinetic': 'Not 2,2-dimethylcyclohexanone: bulky LDA at −78 °C removes the less hindered α-hydrogen fastest (the kinetic enolate).',
  'aldol': 'Not the β-hydroxy aldehyde: heating dehydrates it to the conjugated enal.',
  'malonic': 'Not the diester: acid and heat hydrolyze both esters, and the diacid loses one CO₂.',
  'acetoacetic': 'Not a keto ester: hydrolysis and heat remove the ester carbon as CO₂, leaving a methyl ketone.',
  'haloform': 'Not α-bromoacetophenone: in base each bromine makes the next α-H more acidic, so the methyl is brominated completely and then cleaved off as CHBr₃.',
  'gabriel': 'Not dibenzylamine: phthalimide’s nitrogen can be alkylated only once, so the route gives a clean primary amine.',
  'sandbr': 'Not phenol: CuBr swaps the diazonium group for bromine. Warming the diazonium salt in water would give phenol.',
  'sandcn': 'Not phenol: CuCN swaps the diazonium group for CN. Warming the diazonium salt in water would give phenol.',
  'nitrored': 'Not the anilinium salt: the final NaOH frees the amine from its HCl salt.',
  'grigco2': 'Not benzene: kept dry, the Grignard reagent attacks CO₂ instead of picking up a proton.',
  'conj12': 'Not the 1,4 product: cold, the reaction can’t reverse, so the faster-forming product (attack at the nearer carbon) is what you get.',
  'conj14p': 'Not the 1,2 product: warm, 3-bromo-1-butene re-ionizes and re-forms the allylic cation, so the more stable 1,4 product accumulates.',
  'br2diene': 'Not the 1,2 dibromide: under warm conditions the more stable product, with the internal C=C, builds up.',
  'da_cp': 'Not polymer or a simple addition: a diene locked s-cis reacts with an electron-poor alkene in one concerted [4+2] step.',
  'da_mvk': 'Not a Michael addition: no base or nucleophile is present, and heat drives the concerted cycloaddition.',
  'da_dmad': 'Not a benzene ring: only one alkyne π bond reacts, and the CH₂ groups of the new ring are sp³.',
  'birch1': 'Not cyclohexane, and not the conjugated 1,3-diene: the Birch reduction stops at the 1,4-diene, with the two C=C bonds apart.',
  'birch2': 'Not 3-methoxy-1,4-cyclohexadiene: the donor ends up on a C=C, not on the sp³ carbon.',
  'birch3': 'Not 1-carboxy-1,4-cyclohexadiene: a withdrawing group ends up on an sp³ carbon in the Birch product.',
  'ringh2': 'Not cyclohexene or a cyclohexadiene: the partly reduced rings hydrogenate faster than benzene, so they never build up.',
  'styh2': 'Not ethylcyclohexane: the ring needs far harsher conditions than a single alkene.',
  'nitrbz': 'Not phenol or aniline: the electrophile is NO₂⁺, so a nitro group goes on.',
  'sulfon': 'Not a sulfone or a sulfide: SO₃ adds as the sulfonic acid group, SO₃H.',
  'desulfon': 'Not phenol: in hot dilute acid the reverse of sulfonation simply puts H back.',
  'chlorbz': 'Not hexachlorocyclohexane: the Lewis acid makes substitution happen, which keeps the ring aromatic, instead of addition.',
  'tolnitr': 'Not meta: methyl stabilizes the arenium ions from ortho and para attack, whose positive charge lands next to it.',
  'nbbr': 'Not ortho or para: those arenium ions put positive charge right next to the positive nitrogen.',
  'clnitr': 'Not meta: chlorine’s lone pairs stabilize the ortho and para arenium ions, even though chlorine slows the reaction overall.',
  'bznitr': 'Not ortho or para: those put positive charge next to the electron-poor carboxyl carbon.',
  'tbubz': 'Not di- or tri-tert-butylbenzene in large amounts: one bulky group already crowds the ring. (Alkylation can over-alkylate, which is a known limit.)',
  'fcbutyl': 'Not butylbenzene: the primary species rearranges by a hydride shift to the secondary cation first.',
  'phenbr': 'Not 4-bromophenol: without control (in water, excess Br₂) every activated position reacts.',
  'anilbr': 'Not 4-bromoaniline: to stop at one bromine you would first turn NH₂ into the less activating acetamide.',
  'anisac': 'Not meta: OCH₃ donates electrons by resonance and directs ortho/para.',
  'snar1': 'Not ring addition or an SN2 at the ring carbon: methoxide adds and chloride leaves through the Meisenheimer complex.',
  'snar2': 'Not substitution of the nitro group: fluorine, para to the nitro group, is the leaving group.',
  'benzyne1': 'Not SNAr: there is no electron-withdrawing group. The very strong base goes through benzyne instead.',
  'benzyne2': 'Not only 4-methylaniline: through benzyne, amide adds to either end of the triple bond.',
  'suzuki': 'Not homocoupling or addition: palladium joins the two different aryl carbons; the bromine and the boron both leave.',
}


# Rank-and-justify: what mainly decides each ranking. The first factor is the main one; any listed factor counts
# as right. Sets left out (acidity10, sn1sn2e17) mix several ideas and get no justify step.
FACTORS = {
  'resonance': 'Resonance: the charge or electrons are spread over several atoms',
  'inductive': 'Inductive effect: electronegative atoms pull density through σ bonds',
  'electroneg': 'Electronegativity of the atom holding the charge or lone pair',
  'size': 'Atom size and polarizability',
  'hybrid': 'Hybridization: more s character holds electrons closer',
  'steric': 'Steric hindrance: bulk gets in the way',
  'hyper': 'Alkyl groups donating (hyperconjugation)',
  'solvent': 'Solvent: hydrogen bonding or stabilizing ions',
  'imf': 'Intermolecular forces: hydrogen bonding and dispersion',
  'strain': 'Angle or torsional strain',
  'oxcount': 'Counting bonds to oxygen versus bonds to hydrogen',
  'conj': 'Conjugate pairs: a weaker base gives a stronger acid',
  'aromatic': 'Aromaticity: 4n + 2 π electrons around a flat ring (or 4n, antiaromatic)',
}
RANKWHY = {
  'acidity1': ['resonance', 'electroneg'], 'acidity2': ['inductive'], 'acidity3': ['inductive'], 'acidity4': ['resonance', 'inductive'],
  'acidity5': ['size'], 'acidity6': ['electroneg'], 'acidity7': ['hybrid'], 'acidity8': ['resonance'], 'acidity9': ['inductive', 'solvent'],
  'acidity11': ['resonance', 'inductive'], 'acidity12': ['conj'],
  'basicity1': ['electroneg', 'conj'], 'basicity2': ['resonance', 'hybrid'], 'basicity3': ['resonance', 'inductive'], 'basicity4': ['hybrid', 'resonance'],
  'basicity5': ['resonance', 'electroneg'],
  'nucleoph1': ['solvent', 'size'], 'nucleoph2': ['solvent'], 'nucleoph3': ['electroneg'], 'nucleoph4': ['size'], 'nucleoph5': ['steric'],
  'nucleoph6': ['resonance'], 'nucleoph7': ['resonance', 'hyper'],
  'leavingg1': ['size', 'conj'], 'leavingg2': ['resonance', 'conj'], 'leavingg3': ['conj'],
  'carbocat1': ['hyper'], 'carbocat2': ['resonance'], 'carbocat3': ['resonance'], 'carbocat4': ['resonance', 'hybrid'],
  'radicals1': ['resonance', 'hyper'], 'radicals2': ['hybrid', 'resonance', 'hyper'],
  'stabilit1': ['hyper', 'steric'], 'stabilit2': ['resonance'], 'stabilit3': ['hyper', 'steric'], 'stabilit4': ['strain'], 'stabilit5': ['steric'],
  'stabilit6': ['strain', 'steric'], 'stabilit7': ['resonance', 'imf'],
  'sn1sn2e11': ['steric'], 'sn1sn2e12': ['steric'], 'sn1sn2e13': ['size', 'conj'], 'sn1sn2e14': ['hyper'], 'sn1sn2e15': ['solvent'], 'sn1sn2e16': ['hyper'],
  'carbonyl1': ['steric', 'hyper', 'resonance'], 'carbonyl2': ['resonance'], 'carbonyl3': ['inductive'], 'carbonyl4': ['electroneg', 'inductive'],
  'aromatic1': ['resonance', 'inductive'], 'aromatic2': ['resonance'], 'aromatic3': ['resonance', 'inductive'],
  'physical1': ['imf'], 'physical2': ['imf'], 'physical3': ['size', 'imf'], 'physical4': ['imf'], 'physical5': ['imf'],
  'oxidatio1': ['oxcount'], 'oxidatio2': ['oxcount'],
  'acidity13': ['aromatic', 'resonance'], 'carbocat5': ['aromatic', 'resonance'], 'aromatic4': ['inductive', 'resonance'], 'dielsald1': ['steric', 'hyper'],
}

# Aromatic or not? (id, name, SMILES, answer, reason). Answers: aromatic, antiaromatic, nonaromatic.
AROMATIC = [
  ('benzene', 'benzene', 'c1ccccc1', 'aromatic', 'Cyclic, planar, fully conjugated, with 6 π electrons (4n + 2, n = 1).'),
  ('cbd', 'cyclobutadiene', 'C1=CC=C1', 'antiaromatic', 'Cyclic, planar and conjugated, but with 4 π electrons (4n). That makes it very unstable.'),
  ('cot', 'cyclooctatetraene', 'C1=CC=CC=CC=C1', 'nonaromatic', 'It would have 8 π electrons, but the ring folds into a tub, so the π bonds don’t overlap all the way around. Not being flat lets it avoid antiaromaticity.'),
  ('cpanion', 'cyclopentadienyl anion', '[CH-]1C=CC=C1', 'aromatic', 'The lone pair on the negative carbon sits in a p orbital, giving 6 π electrons around a flat ring.'),
  ('cpcation', 'cyclopentadienyl cation', '[CH+]1C=CC=C1', 'antiaromatic', 'The positive carbon has an empty p orbital, so the ring is fully conjugated with 4 π electrons.'),
  ('tropylium', 'tropylium (cycloheptatrienyl) cation', '[CH+]1C=CC=CC=C1', 'aromatic', 'The empty p orbital completes the conjugation: 7 p orbitals sharing 6 π electrons.'),
  ('cht', 'cycloheptatriene', 'C1C=CC=CC=C1', 'nonaromatic', 'The CH₂ carbon is sp³ and has no p orbital, so conjugation is broken.'),
  ('cpd', 'cyclopentadiene', 'C1C=CC=C1', 'nonaromatic', 'The CH₂ carbon is sp³, so the ring isn’t conjugated all the way around. Remove a proton and it becomes the aromatic anion.'),
  ('pyridine', 'pyridine', 'c1ccncc1', 'aromatic', '6 π electrons from three C=C/C=N bonds. The nitrogen lone pair lies in the plane of the ring and is not part of the π system.'),
  ('pyrrole', 'pyrrole', 'c1cc[nH]c1', 'aromatic', 'The N–H nitrogen’s lone pair is in a p orbital and joins the two C=C bonds: 6 π electrons.'),
  ('furan', 'furan', 'c1ccoc1', 'aromatic', 'One oxygen lone pair joins the π system (6 π electrons); the other lies in the ring plane.'),
  ('thiophene', 'thiophene', 'c1ccsc1', 'aromatic', 'Like furan: one sulfur lone pair completes 6 π electrons.'),
  ('naphthalene', 'naphthalene', 'c1ccc2ccccc2c1', 'aromatic', 'Flat and fully conjugated with 10 π electrons (4n + 2, n = 2).'),
  ('chd', '1,3-cyclohexadiene', 'C1=CC=CCC1', 'nonaromatic', 'Two sp³ CH₂ carbons break the ring of p orbitals.'),
  ('cpropcation', 'cyclopropenyl cation', '[CH+]1C=C1', 'aromatic', 'Three p orbitals share 2 π electrons (4n + 2 with n = 0). It is the smallest aromatic ion.'),
  ('cpropanion', 'cyclopropenyl anion', '[CH-]1C=C1', 'antiaromatic', 'If it stayed flat and conjugated it would have 4 π electrons, so by the rules it is antiaromatic and very unstable.'),
  ('imidazole', 'imidazole', 'c1cnc[nH]1', 'aromatic', 'The N–H nitrogen gives its lone pair to the π system; the other nitrogen’s lone pair stays in the plane, which is why that nitrogen is the basic one.'),
  ('indole', 'indole', 'c1ccc2[nH]ccc2c1', 'aromatic', 'A benzene ring fused to a pyrrole ring: 10 π electrons, including the nitrogen lone pair.'),
  ('annulene10', '[10]annulene (cyclodecapentaene)', 'C1=CC=CC=CC=CC=C1', 'nonaromatic', '10 π electrons would fit 4n + 2, but hydrogens inside the ring bump into each other, so it can’t lie flat.'),
  ('azulene', 'azulene', 'c1ccc2cccc2cc1', 'aromatic', 'A five-membered ring fused to a seven-membered ring: flat, fully conjugated, with 10 π electrons.'),
  ('pyran4h', '4H-pyran', 'C1C=COC=C1', 'nonaromatic', 'The CH₂ carbon is sp³, so the ring of p orbitals is broken even though oxygen has lone pairs.'),
  ('cyclohexene', 'cyclohexene', 'C1=CCCCC1', 'nonaromatic', 'Only one π bond and four sp³ carbons: no ring of conjugation.'),
]

# Energy diagrams (illustrative energies, not measured). Each path is a list of stationary points:
# (kind, energy, label), kind R (reactants), TS, I (intermediate) or P (products). With two paths, the first
# `shared` points are common, and the paths split after them (kinetic versus thermodynamic control).
# Questions: rds (tap the slowest step's transition state), int (tap every intermediate), steps (how many
# steps), sign (exothermic or endothermic), hammond:N (is transition state N early or late), kin and thermo
# (tap the kinetic or the thermodynamic product).
ENERGY = [
  ('sn2', 'SN2: hydroxide + bromomethane', [[('R', 0, 'CH₃Br + HO⁻'), ('TS', 95, ''), ('P', -70, 'CH₃OH + Br⁻')]], 0, ['steps', 'sign', 'hammond:1']),
  ('sn1', 'SN1: tert-butyl bromide in water', [[('R', 0, '(CH₃)₃CBr + H₂O'), ('TS', 100, ''), ('I', 70, 'carbocation'), ('TS', 78, ''), ('I', 25, 'oxonium ion'), ('TS', 35, ''), ('P', -15, '(CH₃)₃COH + H₃O⁺')]], 0, ['rds', 'int', 'steps', 'hammond:1']),
  ('eas', 'Brominating benzene', [[('R', 0, 'benzene + Br₂/FeBr₃'), ('TS', 105, ''), ('I', 80, 'arenium ion'), ('TS', 88, ''), ('P', -45, 'bromobenzene + HBr')]], 0, ['rds', 'int', 'sign', 'hammond:1']),
  ('hbr', 'HBr adds to propene', [[('R', 0, 'propene + HBr'), ('TS', 75, ''), ('I', 50, 'carbocation'), ('TS', 56, ''), ('P', -65, '2-bromopropane')]], 0, ['rds', 'int', 'steps', 'hammond:2']),
  ('hydration', 'Acid-catalyzed hydration of an alkene', [[('R', 0, 'alkene + H₃O⁺'), ('TS', 80, ''), ('I', 55, 'carbocation'), ('TS', 62, ''), ('I', 15, 'oxonium ion'), ('TS', 25, ''), ('P', -10, 'alcohol + H₃O⁺')]], 0, ['rds', 'int', 'steps', 'sign']),
  ('imine', 'Imine formation near neutral pH (simplified)', [[('R', 0, 'ketone + amine'), ('TS', 45, ''), ('I', 10, 'carbinolamine'), ('TS', 75, ''), ('P', 30, 'imine + water')]], 0, ['rds', 'int', 'sign', 'hammond:2']),
  ('brabs', 'A bromine atom takes H from propane', [[('R', 0, 'Br• + propane'), ('TS', 62, ''), ('P', 45, 'HBr + propyl radical')]], 0, ['sign', 'hammond:1']),
  ('clabs', 'A chlorine atom takes H from propane', [[('R', 0, 'Cl• + propane'), ('TS', 10, ''), ('P', -20, 'HCl + propyl radical')]], 0, ['sign', 'hammond:1']),
  ('ionize', 'Ionizing tert-butyl chloride', [[('R', 0, '(CH₃)₃CCl'), ('TS', 95, ''), ('P', 85, '(CH₃)₃C⁺ + Cl⁻')]], 0, ['sign', 'hammond:1', 'steps']),
  ('conj', 'HBr + 1,3-butadiene: 1,2 versus 1,4', [
     [('R', 0, 'butadiene + HBr'), ('TS', 60, ''), ('I', 30, 'allylic cation'), ('TS', 40, ''), ('P', -50, '1,2 product')],
     [('R', 0, ''), ('TS', 60, ''), ('I', 30, ''), ('TS', 50, ''), ('P', -65, '1,4 product')]], 3, ['kin', 'thermo', 'int']),
  ('endo', 'Diels–Alder: endo versus exo', [
     [('R', 0, 'cyclopentadiene + maleic anhydride'), ('TS', 70, ''), ('P', -105, 'endo adduct')],
     [('R', 0, ''), ('TS', 78, ''), ('P', -115, 'exo adduct')]], 1, ['kin', 'thermo', 'steps']),
  ('enolate', 'Enolates of 2-methylcyclohexanone', [
     [('R', 0, 'ketone + base'), ('TS', 40, ''), ('P', 12, 'less substituted enolate')],
     [('R', 0, ''), ('TS', 55, ''), ('P', 2, 'more substituted enolate')]], 1, ['kin', 'thermo']),
]

# π electrons in the ring's continuous p system (only for rings that have one, flat or not).
PI = {'benzene': 6, 'cbd': 4, 'cot': 8, 'cpanion': 6, 'cpcation': 4, 'tropylium': 6, 'pyridine': 6, 'pyrrole': 6, 'furan': 6,
      'thiophene': 6, 'naphthalene': 10, 'cpropcation': 2, 'cpropanion': 4, 'imidazole': 6, 'indole': 10, 'annulene10': 10, 'azulene': 10}

if __name__ == '__main__':
    rd = lambda p: json.loads((ROOT / p).read_text(encoding='utf-8'))
    mech_ids = {m['id'] for m in rd('data/mechanisms.json')}
    pred_ids = {x['id'] for x in rd('data/reactions.json')['predict']}
    assert set(MECH) == mech_ids, (mech_ids ^ set(MECH))
    assert set(PREDICT) == pred_ids, (pred_ids ^ set(PREDICT))
    rank_ids = {r['id'] for r in rd('data/rankings.json')}
    assert set(RANKWHY) <= rank_ids, set(RANKWHY) - rank_ids
    assert all(f in FACTORS for fs in RANKWHY.values() for f in fs)
    assert len({a[0] for a in AROMATIC}) == len(AROMATIC) and all(a[3] in ('aromatic', 'antiaromatic', 'nonaromatic') for a in AROMATIC)
    out = {'mech': {k: {'conditions': c, 'whynot': w} for k, (c, w) in MECH.items()}, 'predict': PREDICT, 'factors': FACTORS, 'rankwhy': RANKWHY,
           'energy': [{'id': i, 'title': t, 'paths': [[list(pt) for pt in path] for path in ps], 'shared': sh, 'qs': qs} for i, t, ps, sh, qs in ENERGY],
           'aromatic': [{**dict(zip(('id', 'name', 'smiles', 'answer', 'why'), a)), **({'pi': PI[a[0]]} if a[0] in PI else {})} for a in AROMATIC]}
    (ROOT / 'data/notes.json').write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    print(len(MECH), 'mechanisms,', len(PREDICT), 'problems,', len(RANKWHY), 'rank reasons,', len(AROMATIC), 'aromatic items')
