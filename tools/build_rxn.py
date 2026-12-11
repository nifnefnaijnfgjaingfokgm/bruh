"""Builds data/reactions.json: predict-the-product problems and multi-step synthesis problems.

Predict: the learner draws the major organic product; the page compares the InChIKey connectivity block
of the drawing with the keys stored here (the product and any accepted alternatives).
Synthesis: the learner picks the reagent for each step from four choices; each step shows the intermediate.

Keys are fetched from PubChem once, when this script runs (python -I tools/build_rxn.py).
All explanations are original writing.
"""
import json, sys, time, urllib.parse, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PC = 'https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/smiles/property/InChIKey/JSON?smiles='

# (id, topic, reaction type, start SMILES, start name, reagents, product SMILES, accepted alternatives, why, stereo note)
P = [
  # 7 substitution and elimination
  ('sn2cn', 7, 'SN2', 'CCCCBr', '1-bromobutane', 'NaCN, DMSO', 'CCCCC#N', [],
   'Cyanide is a strong nucleophile and the carbon bearing Br is primary, so SN2 replaces Br with CN and the chain grows by one carbon.', ''),
  ('sn1h2o', 7, 'SN1', 'CC(C)(C)Br', '2-bromo-2-methylpropane', 'H₂O, warm', 'CC(C)(C)O', [],
   'A tertiary halide in a polar protic solvent ionizes to a tertiary carbocation; water adds and loses a proton.', ''),
  ('e2zaitsev', 7, 'E2', 'CCC(C)(C)Br', '2-bromo-2-methylbutane', 'NaOEt, EtOH, heat', 'CC=C(C)C', [],
   'A small strong base removes a β-hydrogen from the inner CH₂, giving the more substituted (Zaitsev) alkene.', ''),
  ('e2hofmann', 7, 'E2', 'CCC(C)(C)Br', '2-bromo-2-methylbutane', 't-BuOK, t-BuOH, heat', 'C=C(C)CC', [],
   'The bulky base reaches the exposed methyl hydrogens more easily, so the less substituted (Hofmann) alkene wins.', ''),
  ('sn2sme', 7, 'SN2', 'CCCBr', '1-bromopropane', 'NaSCH₃, acetone', 'CCCSC', [],
   'Thiolates are excellent nucleophiles and weak bases, so a primary halide gives clean substitution: a sulfide.', ''),
  ('sn2bn', 7, 'SN2', 'BrCc1ccccc1', 'benzyl bromide', 'NaOCH₃, CH₃OH', 'COCc1ccccc1', [],
   'Benzylic halides are very reactive toward SN2 and there are no β-hydrogens to eliminate, so the ether forms.', ''),
  # 8 alkenes
  ('hbr', 8, 'Electrophilic addition', 'CC1=CCCCC1', '1-methylcyclohexene', 'HBr', 'CC1(Br)CCCCC1', [],
   'H⁺ adds to the less substituted carbon to make the tertiary carbocation; bromide adds there (Markovnikov).', ''),
  ('hbrroor', 8, 'Radical addition', 'CC1=CCCCC1', '1-methylcyclohexene', 'HBr, ROOR, heat', 'CC1CCCCC1Br', [],
   'With peroxides, a bromine radical adds first, to the less substituted carbon, so Br ends up anti-Markovnikov.', 'Stereochemistry is not checked.'),
  ('hydrobor', 8, 'Hydroboration–oxidation', 'CC1=CCCCC1', '1-methylcyclohexene', '1. BH₃·THF  2. H₂O₂, NaOH', 'CC1CCCCC1O', [],
   'Boron adds to the less substituted carbon and H to the other, on the same face; oxidation swaps B for OH. Net: anti-Markovnikov, syn, giving trans-2-methylcyclohexanol.', 'Stereochemistry (trans) is not checked.'),
  ('oxymerc', 8, 'Oxymercuration', 'CC1=CCCCC1', '1-methylcyclohexene', '1. Hg(OAc)₂, H₂O  2. NaBH₄', 'CC1(O)CCCCC1', [],
   'Water attacks the more substituted carbon of the mercurinium ion, and NaBH₄ replaces mercury with H: Markovnikov alcohol with no rearrangement.', ''),
  ('hydration', 8, 'Acid-catalyzed hydration', 'C=CC(C)(C)C', '3,3-dimethyl-1-butene', 'H₂O, H₂SO₄ (catalytic)', 'CC(C)C(C)(C)O', [],
   'Protonation gives a secondary cation next to a quaternary carbon. A methyl shift makes it tertiary before water adds.', ''),
  ('br2', 8, 'Halogenation', 'C1CCC=CC1', 'cyclohexene', 'Br₂, CH₂Cl₂', 'BrC1CCCCC1Br', [],
   'Br₂ forms a bromonium ion; bromide opens it from the back face, so the two bromines end up anti (trans).', 'Stereochemistry (trans) is not checked.'),
  ('halohyd', 8, 'Halohydrin formation', 'C1CCC=CC1', 'cyclohexene', 'Br₂, H₂O', 'OC1CCCCC1Br', [],
   'Water, present in large excess, opens the bromonium ion instead of bromide, giving a trans bromo alcohol.', 'Stereochemistry (trans) is not checked.'),
  ('oso4', 8, 'Dihydroxylation', 'C1CCC=CC1', 'cyclohexene', 'OsO₄ (catalytic), NMO', 'OC1CCCCC1O', [],
   'Osmium tetroxide adds both oxygens to the same face through a cyclic osmate ester: a cis diol.', 'Stereochemistry (cis) is not checked.'),
  ('ozonolysis', 8, 'Ozonolysis', 'CC1=CCCCC1', '1-methylcyclohexene', '1. O₃  2. (CH₃)₂S', 'CC(=O)CCCCC=O', [],
   'Ozone cuts the C=C. Opening the ring puts a ketone on the carbon that had the methyl and an aldehyde on the other: 6-oxoheptanal.', ''),
  ('epox', 8, 'Epoxidation', 'C1CCC=CC1', 'cyclohexene', 'mCPBA, CH₂Cl₂', 'C1CCC2OC2C1', [],
   'A peroxy acid delivers one oxygen to both alkene carbons at once, making an epoxide.', ''),
  ('h2pd', 8, 'Hydrogenation', 'CC=C(C)C', '2-methyl-2-butene', 'H₂, Pd/C', 'CCC(C)C', [],
   'Two hydrogens add across the double bond on the metal surface, giving the alkane.', ''),
  ('styrenehbr', 8, 'Electrophilic addition', 'C=Cc1ccccc1', 'styrene', 'HBr', 'CC(Br)c1ccccc1', [],
   'Protonating the terminal carbon gives a benzylic cation, stabilized by the ring; bromide adds there.', ''),
  # 9 alkynes
  ('alkhg', 9, 'Alkyne hydration', 'C#CCCCC', '1-hexyne', 'H₂O, H₂SO₄, HgSO₄', 'CC(=O)CCCC', [],
   'Markovnikov addition of water gives an enol that tautomerizes to the methyl ketone, 2-hexanone.', ''),
  ('alkbbn', 9, 'Hydroboration of an alkyne', 'C#CCCCC', '1-hexyne', '1. 9-BBN  2. H₂O₂, NaOH', 'O=CCCCCC', [],
   'Boron goes on the terminal carbon. Oxidation gives an enol on that carbon, which tautomerizes to the aldehyde, hexanal.', ''),
  ('lindlar', 9, 'Partial reduction', 'CCC#CCC', '3-hexyne', "H₂, Lindlar's catalyst", 'CCC=CCC', [],
   'The poisoned catalyst stops at the alkene and adds both hydrogens to the same face: cis-3-hexene.', 'Stereochemistry (cis) is not checked.'),
  ('nanh3', 9, 'Dissolving-metal reduction', 'CCC#CCC', '3-hexyne', 'Na, NH₃ (l)', 'CCC=CCC', [],
   'Electrons add one at a time through a radical anion that prefers the trans shape: trans-3-hexene.', 'Stereochemistry (trans) is not checked.'),
  ('acetylide', 9, 'Alkylation of an acetylide', 'CCC#C', '1-butyne', '1. NaNH₂  2. CH₃CH₂Br', 'CCC#CCC', [],
   'NaNH₂ removes the terminal alkyne H (pKa about 25); the acetylide does SN2 on the primary bromide.', ''),
  ('alkhbr2', 9, 'Double addition', 'C#CCCCC', '1-hexyne', 'HBr (2 equivalents)', 'CCCCC(C)(Br)Br', [],
   'Each HBr adds Markovnikov. The second Br goes on the carbon that already has one, because Br stabilizes that cation by resonance: a geminal dibromide.', ''),
  # 10 radicals
  ('nbsbenz', 10, 'Benzylic bromination', 'CCc1ccccc1', 'ethylbenzene', 'NBS, light', 'CC(Br)c1ccccc1', [],
   'The benzylic C–H is the weakest, because its radical is delocalized into the ring, so bromine goes there.', ''),
  ('br2hv', 10, 'Radical bromination', 'CC(C)C', '2-methylpropane', 'Br₂, light', 'CC(C)(C)Br', [],
   'Bromination is highly selective for the C–H that gives the most stable radical: the tertiary one.', ''),
  ('nbsallyl', 10, 'Allylic bromination', 'C1CCC=CC1', 'cyclohexene', 'NBS, light, CCl₄', 'BrC1CCCC=C1', [],
   'NBS keeps Br₂ low, so the alkene is not attacked; instead the allylic C–H is replaced, giving 3-bromocyclohexene.', ''),
  # 12 alcohols
  ('pcc', 12, 'Oxidation', 'OCCCCCC', '1-hexanol', 'PCC, CH₂Cl₂', 'O=CCCCCC', [],
   'PCC works without water, so a primary alcohol stops at the aldehyde.', ''),
  ('jones1', 12, 'Oxidation', 'OCCCCCC', '1-hexanol', 'CrO₃, H₂SO₄, H₂O (Jones)', 'OC(=O)CCCCC', [],
   'In water the aldehyde forms a hydrate, which oxidizes again: the primary alcohol goes all the way to the carboxylic acid.', ''),
  ('jones2', 12, 'Oxidation', 'OC1CCCCC1', 'cyclohexanol', 'Na₂Cr₂O₇, H₂SO₄', 'O=C1CCCCC1', [],
   'A secondary alcohol has only one C–H on the carbinol carbon, so it stops at the ketone.', ''),
  ('dehyd', 12, 'Dehydration', 'CCC(C)(C)O', '2-methyl-2-butanol', 'conc. H₂SO₄, heat', 'CC=C(C)C', [],
   'The OH is protonated and leaves as water (E1). The tertiary cation loses the proton that gives the most substituted alkene.', ''),
  ('pbr3', 12, 'Substitution', 'OCCCC', '1-butanol', 'PBr₃', 'BrCCCC', [],
   'PBr₃ turns OH into a good leaving group, and bromide displaces it by SN2.', ''),
  ('socl2', 12, 'Substitution', 'OC1CCCC1', 'cyclopentanol', 'SOCl₂, pyridine', 'ClC1CCCC1', [],
   'Thionyl chloride makes a chlorosulfite leaving group that chloride displaces; SO₂ and HCl leave as gases.', ''),
  # 13 ethers and epoxides
  ('epoxbase', 13, 'Epoxide opening (base)', 'CC1(C)CO1', '2,2-dimethyloxirane', 'NaOCH₃, CH₃OH', 'COCC(C)(C)O', [],
   'A strong nucleophile opens the epoxide by SN2 at the less hindered carbon, the CH₂.', ''),
  ('epoxacid', 13, 'Epoxide opening (acid)', 'CC1(C)CO1', '2,2-dimethyloxirane', 'CH₃OH, H₂SO₄ (catalytic)', 'COC(C)(C)CO', [],
   'Protonation weakens the C–O bond at the tertiary carbon most, where positive charge builds up, so methanol attacks there.', ''),
  ('williamson', 13, 'Williamson ether synthesis', 'OC1CCCCC1', 'cyclohexanol', '1. NaH  2. CH₃CH₂Br', 'CCOC1CCCCC1', [],
   'NaH makes the alkoxide, which does SN2 on the primary bromide. (Swapping roles, with ethoxide and bromocyclohexane, would mostly eliminate.)', ''),
  ('etherhbr', 13, 'Ether cleavage', 'COc1ccccc1', 'anisole', 'excess HBr, heat', 'Oc1ccccc1', ['CBr'],
   'Bromide attacks the methyl carbon by SN2; it can never substitute at the aromatic carbon. The products are phenol and CH₃Br. Draw the aromatic one.', ''),
  # 16 Diels–Alder
  ('da1', 16, 'Diels–Alder', 'C=CC=C', '1,3-butadiene', 'CH₂=CHCO₂CH₃ (methyl acrylate), heat', 'COC(=O)C1CCC=CC1', [],
   'The diene and the dienophile form two new σ bonds at once, making a cyclohexene. The ester ends up on the ring.', ''),
  ('da2', 16, 'Diels–Alder', 'C=CC(C)=C', 'isoprene (2-methyl-1,3-butadiene)', 'CH₂=CHCO₂CH₃, heat', 'COC(=O)C1CCC(C)=CC1', [],
   'A 2-substituted diene gives the "para" (1,4) product: the methyl and the ester end up across the ring from each other.', ''),
  # 18 aromatic substitution
  ('eabr', 18, 'Bromination', 'c1ccccc1', 'benzene', 'Br₂, FeBr₃', 'Brc1ccccc1', [],
   'FeBr₃ makes Br₂ electrophilic enough to attack the ring; loss of H⁺ restores aromaticity.', ''),
  ('fcacyl', 18, 'Friedel–Crafts acylation', 'Cc1ccccc1', 'toluene', 'CH₃COCl, AlCl₃', 'CC(=O)c1ccc(C)cc1', [],
   'Methyl directs ortho and para. The bulky acylium ion goes mostly para.', ''),
  ('anisbr', 18, 'Bromination', 'COc1ccccc1', 'anisole', 'Br₂, FeBr₃', 'COc1ccc(Br)cc1', ['COc1ccccc1Br'],
   'The methoxy group donates electrons by resonance, so it activates and directs ortho/para. Para is the major product.', ''),
  ('acetbr', 18, 'Bromination', 'CC(=O)c1ccccc1', 'acetophenone', 'Br₂, FeBr₃', 'CC(=O)c1cccc(Br)c1', [],
   'The acyl group withdraws electrons and puts positive charge at ortho and para in the intermediates, so attack goes meta.', ''),
  ('fcalk', 18, 'Friedel–Crafts alkylation', 'c1ccccc1', 'benzene', 'CH₃CH₂CH₂Cl, AlCl₃', 'CC(C)c1ccccc1', [],
   'The primary carbocation-like species shifts a hydride to become secondary first, so isopropylbenzene (cumene) forms, not propylbenzene.', ''),
  ('clem', 18, 'Clemmensen reduction', 'CC(=O)c1ccccc1', 'acetophenone', 'Zn(Hg), HCl', 'CCc1ccccc1', [],
   'The aryl ketone C=O is reduced all the way to CH₂.', ''),
  ('kmno4', 18, 'Side-chain oxidation', 'CCCc1ccccc1', 'propylbenzene', 'KMnO₄, heat, then H₃O⁺', 'OC(=O)c1ccccc1', [],
   'Any side chain with a benzylic hydrogen is cut back to a carboxylic acid on the ring, however long it is.', ''),
  # 19 aldehydes and ketones
  ('grig', 19, 'Grignard addition', 'O=C1CCCCC1', 'cyclohexanone', '1. CH₃MgBr  2. H₃O⁺', 'CC1(O)CCCCC1', [],
   'The methyl carbanion adds to the carbonyl carbon, and acid workup protonates the alkoxide: a tertiary alcohol.', ''),
  ('wittig', 19, 'Wittig reaction', 'O=C1CCCCC1', 'cyclohexanone', 'Ph₃P=CH₂', 'C=C1CCCCC1', [],
   'The ylide swaps the carbonyl O for CH₂, through an oxaphosphetane; Ph₃P=O is the by-product.', ''),
  ('nabh4', 19, 'Reduction', 'CC(=O)c1ccccc1', 'acetophenone', 'NaBH₄, CH₃OH', 'CC(O)c1ccccc1', [],
   'Hydride adds to the carbonyl carbon and the solvent protonates the oxygen: a secondary alcohol.', 'Stereochemistry is not checked (a racemic mixture forms).'),
  ('acetal', 19, 'Acetal formation', 'O=C1CCCCC1', 'cyclohexanone', 'HOCH₂CH₂OH, TsOH, remove water', 'C1CCC2(CC1)OCCO2', [],
   'Acid catalysis and water removal drive the carbonyl to a cyclic acetal, a common protecting group.', ''),
  ('imine', 19, 'Imine formation', 'O=C1CCCCC1', 'cyclohexanone', 'CH₃NH₂, mild acid, remove water', 'CN=C1CCCCC1', [],
   'The primary amine adds, then water is lost, giving a C=N bond (an imine).', ''),
  ('redam', 19, 'Reductive amination', 'O=C1CCCCC1', 'cyclohexanone', 'CH₃NH₂, NaBH₃CN', 'CNC1CCCCC1', [],
   'The imine (as its iminium ion) forms in place and NaBH₃CN reduces it faster than the ketone, giving an amine.', ''),
  ('wk', 19, 'Wolff–Kishner reduction', 'CCC(=O)c1ccccc1', 'propiophenone', 'H₂NNH₂, KOH, heat', 'CCCc1ccccc1', [],
   'The hydrazone loses N₂ under strong base and heat, turning C=O into CH₂.', ''),
  ('cyanohyd', 19, 'Cyanohydrin formation', 'O=Cc1ccccc1', 'benzaldehyde', 'NaCN, HCN', 'N#CC(O)c1ccccc1', [],
   'Cyanide adds to the carbonyl carbon and HCN protonates the oxygen: a cyanohydrin.', 'Stereochemistry is not checked.'),
  # 20 carboxylic acid derivatives
  ('lahester', 20, 'Ester reduction', 'CCOC(=O)c1ccccc1', 'ethyl benzoate', '1. LiAlH₄  2. H₃O⁺', 'OCc1ccccc1', ['CCO'],
   'LiAlH₄ adds hydride twice: the ester goes to an aldehyde, then to a primary alcohol. Ethanol is released too.', ''),
  ('grigester', 20, 'Grignard on an ester', 'CCOC(=O)c1ccccc1', 'ethyl benzoate', '1. CH₃MgBr (excess)  2. H₃O⁺', 'CC(C)(O)c1ccccc1', [],
   'The first Grignard makes a ketone, which is more reactive than the ester, so a second one adds: a tertiary alcohol with two identical methyls.', ''),
  ('amide', 20, 'Acyl substitution', 'O=C(Cl)c1ccccc1', 'benzoyl chloride', 'CH₃NH₂ (2 equivalents)', 'CNC(=O)c1ccccc1', [],
   'The amine adds to the C=O and chloride leaves. The second equivalent of amine soaks up the HCl.', ''),
  ('fischer', 20, 'Fischer esterification', 'OC(=O)c1ccccc1', 'benzoic acid', 'CH₃OH (excess), H₂SO₄', 'COC(=O)c1ccccc1', [],
   'Acid activates the carbonyl; methanol adds and water leaves. Excess methanol pushes the equilibrium toward the ester.', ''),
  ('dibal', 20, 'Partial reduction', 'CCCCCC(=O)OC', 'methyl hexanoate', '1. DIBAL-H, −78 °C  2. H₂O', 'CCCCCC=O', ['CO'],
   'At −78 °C the tetrahedral intermediate is stable until workup, so one hydride is delivered and the aldehyde is released.', ''),
  ('gilman', 20, 'Gilman reagent', 'O=C(Cl)c1ccccc1', 'benzoyl chloride', '(CH₃)₂CuLi', 'CC(=O)c1ccccc1', [],
   'Cuprates react with acid chlorides but not with the ketone they make, so the reaction stops at the ketone.', ''),
  ('hofmann', 20, 'Hofmann rearrangement', 'NC(=O)c1ccccc1', 'benzamide', 'Br₂, NaOH, H₂O', 'Nc1ccccc1', [],
   'The N-bromoamide rearranges to an isocyanate, which loses CO₂: the amine has one carbon fewer than the amide.', ''),
  # 21 enolates
  ('lda', 21, 'Enolate alkylation', 'O=C1CCCCC1', 'cyclohexanone', '1. LDA, −78 °C  2. CH₃I', 'CC1CCCCC1=O', [],
   'LDA makes the enolate completely and quickly; it attacks methyl iodide by SN2 at the α-carbon.', 'Stereochemistry is not checked.'),
  ('kinetic', 21, 'Kinetic enolate', 'CC1CCCCC1=O', '2-methylcyclohexanone', '1. LDA, −78 °C  2. CH₃I', 'CC1CCCC(C)C1=O', [],
   'The bulky base at low temperature removes the less hindered α-H (on the CH₂ side), so the new methyl goes there: 2,6-dimethylcyclohexanone.', 'Stereochemistry is not checked.'),
  ('aldol', 21, 'Aldol condensation', 'CCC=O', 'propanal', 'NaOH, heat', 'CCC=C(C)C=O', [],
   'The enolate of one propanal adds to another; heating dehydrates the β-hydroxy aldehyde to the conjugated enal.', 'Stereochemistry (E) is not checked.'),
  ('malonic', 21, 'Malonic ester synthesis', 'CCOC(=O)CC(=O)OCC', 'diethyl malonate', '1. NaOEt  2. PhCH₂Br  3. H₃O⁺, heat', 'OC(=O)CCc1ccccc1', [],
   'Alkylation adds the benzyl group; hydrolysis and decarboxylation remove one CO₂, leaving PhCH₂CH₂COOH.', ''),
  ('acetoacetic', 21, 'Acetoacetic ester synthesis', 'CCOC(=O)CC(C)=O', 'ethyl acetoacetate', '1. NaOEt  2. CH₃CH₂Br  3. H₃O⁺, heat', 'CCCC(C)=O', [],
   'The ethyl group goes on the acidic CH₂. Hydrolysis and decarboxylation leave a methyl ketone: 2-pentanone.', ''),
  ('haloform', 21, 'Haloform reaction', 'CC(=O)c1ccccc1', 'acetophenone', '1. Br₂ (excess), NaOH  2. H₃O⁺', 'OC(=O)c1ccccc1', ['BrC(Br)Br'],
   'The methyl group is brominated three times, then cut off as CHBr₃, leaving the carboxylate. Acid gives benzoic acid.', ''),
  # 22 amines
  ('gabriel', 22, 'Gabriel synthesis', 'BrCc1ccccc1', 'benzyl bromide', '1. potassium phthalimide  2. H₂NNH₂', 'NCc1ccccc1', [],
   'Phthalimide is alkylated just once, and hydrazine releases the primary amine with no over-alkylation.', ''),
  ('sandbr', 22, 'Sandmeyer reaction', 'Nc1ccccc1', 'aniline', '1. NaNO₂, HCl, 0 °C  2. CuBr', 'Brc1ccccc1', [],
   'Diazotization makes ArN₂⁺, and copper(I) bromide swaps the N₂ group for Br.', ''),
  ('sandcn', 22, 'Sandmeyer reaction', 'Nc1ccccc1', 'aniline', '1. NaNO₂, HCl, 0 °C  2. CuCN', 'N#Cc1ccccc1', [],
   'The diazonium group is replaced by CN, giving benzonitrile: a way to add a carbon to the ring.', ''),
  ('nitrored', 22, 'Nitro reduction', 'O=[N+]([O-])c1ccccc1', 'nitrobenzene', 'Fe, HCl, then NaOH', 'Nc1ccccc1', [],
   'The metal and acid reduce NO₂ to NH₂ (as the ammonium salt); base frees the amine.', ''),
  # 23 organometallics
  ('grigco2', 23, 'Grignard carboxylation', 'Brc1ccccc1', 'bromobenzene', '1. Mg, ether  2. CO₂  3. H₃O⁺', 'OC(=O)c1ccccc1', [],
   'Phenylmagnesium bromide attacks CO₂, giving a carboxylate; acid gives benzoic acid. The new carbon comes from CO₂.', ''),
  ('suzuki', 23, 'Suzuki coupling', 'Brc1ccccc1', 'bromobenzene', '4-methylphenylboronic acid, Pd(PPh₃)₄, Na₂CO₃', 'Cc1ccc(-c2ccccc2)cc1', [],
   'Palladium joins the two aryl carbons that carried Br and B(OH)₂, making a biaryl.', ''),
  # 16 conjugated dienes and Diels–Alder (sprint 3)
  ('conj12', 16, '1,2-addition (kinetic)', 'C=CC=C', '1,3-butadiene', 'HBr (1 equivalent), −80 °C', 'C=CC(C)Br', [],
   'Protonating C1 gives an allylic cation. Cold, bromide grabs the nearer cationic carbon, C2, fastest: the 1,2 product forms under kinetic control.', ''),
  ('conj14p', 16, '1,4-addition (thermodynamic)', 'C=CC=C', '1,3-butadiene', 'HBr (1 equivalent), 40 °C', 'CC=CCBr', [],
   'Warm, the addition is reversible, so the more stable product builds up: 1-bromo-2-butene, whose C=C is more substituted.', 'E/Z is not checked.'),
  ('br2diene', 16, 'Conjugate addition of Br₂', 'C=CC=C', '1,3-butadiene', 'Br₂ (1 equivalent), warm', 'BrCC=CCBr', [],
   'Bromine adds through an allylic cation too. With time and warmth, the 1,4 dibromide, with the internal C=C, wins.', 'E/Z is not checked.'),
  ('da_cp', 16, 'Diels–Alder', 'C1C=CC=C1', 'cyclopentadiene', 'maleic anhydride, room temperature', 'O=C1OC(=O)C2C1C1C=CC2C1', [],
   'Cyclopentadiene is locked s-cis, so it is a very fast diene. The two new σ bonds join its ends to the alkene of maleic anhydride, giving a bridged bicyclic product.', 'The endo adduct is the major product; stereochemistry is not checked.'),
  ('da_mvk', 16, 'Diels–Alder', 'C=C(C)C(C)=C', '2,3-dimethyl-1,3-butadiene', 'CH₂=CHCOCH₃ (methyl vinyl ketone), heat', 'CC(=O)C1CCC(C)=C(C)C1', [],
   'The diene ends bond to the two alkene carbons of the dienophile. The new C=C sits between the old middle carbons, which carry the two methyl groups.', ''),
  ('da_dmad', 16, 'Diels–Alder with an alkyne', 'C=CC=C', '1,3-butadiene', 'CH₃O₂C–C≡C–CO₂CH₃, heat', 'COC(=O)C1=C(C(=O)OC)CC=CC1', [],
   'An alkyne works as a dienophile too. One of its π bonds is used, so the ring keeps a C=C where the alkyne was: a 1,4-cyclohexadiene.', ''),
  # 17 aromatic compounds and aromatic redox
  ('birch1', 17, 'Birch reduction', 'c1ccccc1', 'benzene', 'Na, NH₃ (l), CH₃CH₂OH', 'C1=CCC=CC1', [],
   'Electrons from sodium and protons from ethanol add to opposite ends of the ring, twice. The two remaining C=C bonds are not conjugated: 1,4-cyclohexadiene.', ''),
  ('birch2', 17, 'Birch reduction', 'COc1ccccc1', 'anisole', 'Li, NH₃ (l), CH₃CH₂OH', 'COC1=CCC=CC1', [],
   'An electron-donating group stays on a C=C in the Birch product: 1-methoxy-1,4-cyclohexadiene.', ''),
  ('birch3', 17, 'Birch reduction', 'OC(=O)c1ccccc1', 'benzoic acid', 'Na, NH₃ (l), CH₃CH₂OH', 'OC(=O)C1C=CCC=C1', [],
   'An electron-withdrawing group ends up on an sp³ carbon in the Birch product: cyclohexa-2,5-diene-1-carboxylic acid.', ''),
  ('ringh2', 17, 'Hydrogenating a ring', 'c1ccccc1', 'benzene', 'H₂ (high pressure), Rh/C, heat', 'C1CCCCC1', [],
   'Aromatic rings resist hydrogenation, but forcing conditions reduce all three C=C bonds at once.', ''),
  ('styh2', 17, 'Selective hydrogenation', 'C=Cc1ccccc1', 'styrene', 'H₂ (1 atm), Pd/C', 'CCc1ccccc1', [],
   'An ordinary C=C hydrogenates easily at room pressure; the aromatic ring is far more stable and survives.', ''),
  # 18 aromatic substitution (sprint 3)
  ('nitrbz', 18, 'Nitration', 'c1ccccc1', 'benzene', 'HNO₃, H₂SO₄', 'O=[N+]([O-])c1ccccc1', [],
   'Sulfuric acid turns nitric acid into the nitronium ion, NO₂⁺, which the ring attacks.', ''),
  ('sulfon', 18, 'Sulfonation', 'c1ccccc1', 'benzene', 'SO₃, H₂SO₄ (fuming)', 'OS(=O)(=O)c1ccccc1', [],
   'SO₃ (or HSO₃⁺) is the electrophile; the product is benzenesulfonic acid. Unlike most EAS reactions, this one is reversible.', ''),
  ('desulfon', 18, 'Desulfonation', 'OS(=O)(=O)c1ccccc1', 'benzenesulfonic acid', 'H₂O, H₂SO₄ (dilute), heat', 'c1ccccc1', [],
   'In hot dilute acid, sulfonation runs backward: a proton replaces SO₃H. That makes SO₃H a removable blocking group.', ''),
  ('chlorbz', 18, 'Chlorination', 'c1ccccc1', 'benzene', 'Cl₂, FeCl₃', 'Clc1ccccc1', [],
   'FeCl₃ polarizes Cl₂ so the ring can attack it, just as FeBr₃ does for Br₂.', ''),
  ('tolnitr', 18, 'Nitration', 'Cc1ccccc1', 'toluene', 'HNO₃, H₂SO₄', 'Cc1ccc(cc1)[N+](=O)[O-]', ['Cc1ccccc1[N+](=O)[O-]'],
   'A methyl group activates the ring a little and directs ortho and para. Both form; the page shows para.', ''),
  ('nbbr', 18, 'Bromination', 'O=[N+]([O-])c1ccccc1', 'nitrobenzene', 'Br₂, FeBr₃, heat', 'O=[N+]([O-])c1cccc(Br)c1', [],
   'The nitro group pulls electrons out of the ring and directs meta; the reaction is also much slower than with benzene.', ''),
  ('clnitr', 18, 'Nitration', 'Clc1ccccc1', 'chlorobenzene', 'HNO₃, H₂SO₄', 'Clc1ccc(cc1)[N+](=O)[O-]', ['Clc1ccccc1[N+](=O)[O-]'],
   'Halogens are the odd case: they deactivate the ring (inductive pull) but direct ortho and para (lone-pair donation). Para is the major product.', ''),
  ('bznitr', 18, 'Nitration', 'OC(=O)c1ccccc1', 'benzoic acid', 'HNO₃, H₂SO₄, heat', 'OC(=O)c1cccc(c1)[N+](=O)[O-]', [],
   'COOH withdraws electrons and directs meta.', ''),
  ('tbubz', 18, 'Friedel–Crafts alkylation', 'c1ccccc1', 'benzene', '(CH₃)₃CCl, AlCl₃', 'CC(C)(C)c1ccccc1', [],
   'AlCl₃ pulls off chloride to make the tert-butyl cation, which is already tertiary and does not rearrange.', ''),
  ('fcbutyl', 18, 'Friedel–Crafts alkylation', 'c1ccccc1', 'benzene', 'CH₃CH₂CH₂CH₂Cl, AlCl₃', 'CCC(C)c1ccccc1', [],
   'The primary chloride–AlCl₃ complex rearranges by a hydride shift to a secondary cation before the ring attacks, so the ring ends up on C2 of the chain.', ''),
  ('phenbr', 18, 'Bromination of phenol', 'Oc1ccccc1', 'phenol', 'Br₂ (excess), H₂O', 'Oc1c(Br)cc(Br)cc1Br', [],
   'OH activates the ring so strongly that no Lewis acid is needed, and every open ortho and para position is brominated.', ''),
  ('anilbr', 18, 'Bromination of aniline', 'Nc1ccccc1', 'aniline', 'Br₂ (excess), H₂O', 'Nc1c(Br)cc(Br)cc1Br', [],
   'NH₂ is an even stronger activator than OH: 2,4,6-tribromoaniline forms at once.', ''),
  ('anisac', 18, 'Friedel–Crafts acylation', 'COc1ccccc1', 'anisole', 'CH₃COCl, AlCl₃', 'COc1ccc(cc1)C(C)=O', [],
   'Methoxy directs ortho/para, and the bulky acylium ion prefers para.', ''),
  ('snar1', 18, 'Nucleophilic aromatic substitution', 'Clc1ccc(cc1[N+](=O)[O-])[N+](=O)[O-]', '1-chloro-2,4-dinitrobenzene', 'NaOCH₃, CH₃OH', 'COc1ccc(cc1[N+](=O)[O-])[N+](=O)[O-]', [],
   'Two nitro groups, ortho and para to Cl, hold the negative charge of the Meisenheimer complex, so methoxide replaces chloride.', ''),
  ('snar2', 18, 'Nucleophilic aromatic substitution', 'Fc1ccc(cc1)[N+](=O)[O-]', '1-fluoro-4-nitrobenzene', 'CH₃NH₂ (excess), heat', 'CNc1ccc(cc1)[N+](=O)[O-]', [],
   'In SNAr, fluoride is the best leaving group: its strong pull speeds the slow addition step, and C–F bond breaking comes later.', ''),
  ('benzyne1', 18, 'Benzyne', 'Clc1ccccc1', 'chlorobenzene', 'NaNH₂, NH₃ (l)', 'Nc1ccccc1', [],
   'Amide removes the H next to Cl and chloride leaves, giving benzyne; amide adds and ammonia protonates the ring.', ''),
  ('benzyne2', 18, 'Benzyne', 'Cc1ccc(Cl)cc1', '4-chlorotoluene', 'NaNH₂, NH₃ (l)', 'Cc1ccc(N)cc1', ['Cc1cccc(N)c1'],
   'The benzyne has its triple bond between C3 and C4, and amide adds to either end: about half 4-methylaniline and half 3-methylaniline. Both count.', ''),
  # 19 aldehydes and ketones (sprint 4)
  ('chloralhyd', 19, 'Hydrate formation', 'ClC(Cl)(Cl)C=O', 'chloral (trichloroacetaldehyde)', 'H₂O', 'OC(O)C(Cl)(Cl)Cl', [],
   'Three chlorines pull electron density from the carbonyl carbon, so adding water is downhill: chloral is almost entirely hydrate in water.', ''),
  ('hemiacetal', 19, 'Cyclic hemiacetal', 'OCCCCC=O', '5-hydroxypentanal', 'trace acid, H₂O', 'OC1CCCCO1', [],
   'The OH at the other end of the chain adds to its own aldehyde. The six-membered ring makes the hemiacetal favored, the same way glucose closes into a ring.', 'Stereochemistry at the new stereocenter is not checked.'),
  ('acetalme', 19, 'Acetal formation', 'O=Cc1ccccc1', 'benzaldehyde', 'CH₃OH (excess), HCl (catalytic), remove water', 'COC(OC)c1ccccc1', [],
   'Two methanols add and one water is lost, through a hemiacetal and an oxocarbenium ion: a dimethyl acetal.', ''),
  ('deacetal', 19, 'Acetal hydrolysis', 'C1CCC2(CC1)OCCO2', 'cyclohexanone ethylene acetal', 'H₃O⁺ (excess water)', 'O=C1CCCCC1', ['OCCO'],
   'Excess water and acid run acetal formation backward and give back the ketone and ethylene glycol. This is how an acetal protecting group comes off.', ''),
  ('enaminepy', 19, 'Enamine formation', 'O=C1CCCCC1', 'cyclohexanone', 'pyrrolidine, TsOH (catalytic), remove water', 'C1CCN(C1)C1=CCCCC1', [],
   'A secondary amine adds and water leaves to give an iminium ion. With no N–H left, it loses an α-hydrogen instead, giving a C=C–N enamine.', ''),
  ('oxime', 19, 'Oxime formation', 'O=C1CCCCC1', 'cyclohexanone', 'NH₂OH, mild acid', 'ON=C1CCCCC1', [],
   'Hydroxylamine behaves like a primary amine: it adds and loses water to give C=N–OH, an oxime.', ''),
  ('grigald', 19, 'Grignard addition', 'O=Cc1ccccc1', 'benzaldehyde', '1. CH₃CH₂MgBr, ether  2. H₃O⁺', 'CCC(O)c1ccccc1', [],
   'The ethyl group adds to the aldehyde carbon and workup protonates the alkoxide: an aldehyde gives a secondary alcohol.', 'Stereochemistry is not checked (a racemic mixture forms).'),
  ('lahket', 19, 'Reduction', 'CCC(C)=O', 'butan-2-one', '1. LiAlH₄, ether  2. H₃O⁺', 'CCC(C)O', [],
   'Hydride adds to the carbonyl carbon and workup protonates the oxygen: a ketone gives a secondary alcohol. NaBH₄ would do the same here.', 'Stereochemistry is not checked (a racemic mixture forms).'),
  ('nabh4sel', 19, 'Selective reduction', 'COC(=O)c1ccc(cc1)C(C)=O', 'methyl 4-acetylbenzoate', 'NaBH₄, CH₃OH, 0 °C', 'COC(=O)c1ccc(cc1)C(C)O', [],
   'NaBH₄ reduces the ketone but is too mild to touch the ester, so only the C=O of the acetyl group becomes CH–OH.', 'Stereochemistry is not checked.'),
  ('wittig2', 19, 'Wittig reaction', 'O=Cc1ccccc1', 'benzaldehyde', 'Ph₃P=CHCH₃', 'CC=Cc1ccccc1', [],
   'The ylide carbon replaces the carbonyl oxygen, so the new C=C sits exactly where the C=O was: 1-phenylpropene.', 'E/Z is not checked.'),
  ('alkynylide', 19, 'Acetylide addition', 'O=C1CCCCC1', 'cyclohexanone', '1. HC≡CNa  2. H₃O⁺', 'OC1(CCCCC1)C#C', [],
   'The acetylide is a carbon nucleophile, like a Grignard reagent. It adds to the ketone, and workup gives a tertiary propargylic alcohol.', ''),
  ('tollens', 19, 'Oxidation', 'O=Cc1ccccc1', 'benzaldehyde', '1. Ag(NH₃)₂⁺ (Tollens)  2. H₃O⁺', 'OC(=O)c1ccccc1', [],
   'Aldehydes still have a C–H on the carbonyl carbon, so even a mild oxidant takes them to the carboxylic acid. Silver ions are reduced to a silver mirror.', ''),
  ('baeyer', 19, 'Baeyer–Villiger oxidation', 'O=C1CCCCC1', 'cyclohexanone', 'mCPBA, CH₂Cl₂', 'O=C1CCCCCO1', [],
   'The peroxy acid inserts an oxygen between the carbonyl carbon and a ring carbon, so the cyclic ketone becomes a seven-membered lactone (ε-caprolactone).', ''),
  # 20 carboxylic acid derivatives and nitriles (sprint 4)
  ('socl2acid', 20, 'Acid chloride formation', 'OC(=O)c1ccccc1', 'benzoic acid', 'SOCl₂, heat', 'O=C(Cl)c1ccccc1', [],
   'SOCl₂ turns the OH into a chlorosulfite, a good leaving group, which chloride replaces. SO₂ and HCl leave as gases.', ''),
  ('aclester', 20, 'Ester from an acid chloride', 'CC(Cl)=O', 'acetyl chloride', 'CH₃CH₂OH, pyridine', 'CCOC(C)=O', [],
   'Ethanol adds to the very reactive acid chloride and chloride leaves. Pyridine mops up the HCl.', ''),
  ('anhester', 20, 'Ester from an anhydride', 'CC(=O)OC(C)=O', 'acetic anhydride', 'benzyl alcohol, pyridine', 'CC(=O)OCc1ccccc1', ['CC(O)=O'],
   'The alcohol attacks one carbonyl, and acetate leaves: benzyl acetate plus acetic acid.', ''),
  ('esterhyd', 20, 'Acid-catalyzed ester hydrolysis', 'CCOC(=O)c1ccccc1', 'ethyl benzoate', 'H₃O⁺ (excess water), heat', 'OC(=O)c1ccccc1', ['CCO'],
   'Fischer esterification run backward: a large excess of water drives the equilibrium to benzoic acid and ethanol.', ''),
  ('transester', 20, 'Transesterification', 'COC(=O)c1ccccc1', 'methyl benzoate', 'CH₃CH₂OH (solvent), H₂SO₄ (catalytic)', 'CCOC(=O)c1ccccc1', ['CO'],
   'Ethanol, present in huge excess, swaps places with the methoxy group through the same tetrahedral intermediate as Fischer esterification.', ''),
  ('amidehyd', 20, 'Amide hydrolysis', 'CNC(=O)c1ccccc1', 'N-methylbenzamide', 'H₃O⁺, heat (long)', 'OC(=O)c1ccccc1', [],
   'Strong acid and long heating break the amide C–N bond. The amine leaves as its ammonium salt (CH₃NH₃⁺), which is why the reaction cannot reverse.', ''),
  ('dimeamide', 20, 'Amide formation', 'CC(Cl)=O', 'acetyl chloride', '(CH₃)₂NH (2 equivalents)', 'CC(=O)N(C)C', [],
   'The secondary amine adds and chloride leaves. The second equivalent takes up the HCl as an ammonium salt.', ''),
  ('lahamide', 20, 'Amide reduction', 'CN(C)C(=O)c1ccccc1', 'N,N-dimethylbenzamide', '1. LiAlH₄  2. H₂O', 'CN(C)Cc1ccccc1', [],
   'With an amide, LiAlH₄ removes the oxygen completely: the C=O becomes CH₂ and an amine forms, not an alcohol.', ''),
  ('lahacid', 20, 'Acid reduction', 'OC(=O)CCCCC', 'hexanoic acid', '1. LiAlH₄ (excess)  2. H₃O⁺', 'OCCCCCC', [],
   'LiAlH₄ first removes the acidic proton, then reduces the carboxylate all the way to the primary alcohol. NaBH₄ cannot do this.', ''),
  ('acltoald', 20, 'Partial reduction', 'O=C(Cl)c1ccccc1', 'benzoyl chloride', 'LiAlH(Ot-Bu)₃, −78 °C, then H₂O', 'O=Cc1ccccc1', [],
   'The bulky, weakened hydride reacts with the very reactive acid chloride but not with the aldehyde it makes, so the reduction stops at benzaldehyde.', ''),
  ('nitrhyd', 20, 'Nitrile hydrolysis', 'N#Cc1ccccc1', 'benzonitrile', 'H₃O⁺, heat', 'OC(=O)c1ccccc1', [],
   'Water adds to the protonated nitrile to give an amide, and hot acid hydrolyzes the amide on to the carboxylic acid (plus NH₄⁺).', ''),
  ('nitrlah', 20, 'Nitrile reduction', 'N#Cc1ccccc1', 'benzonitrile', '1. LiAlH₄  2. H₂O', 'NCc1ccccc1', [],
   'Two hydrides add to the C≡N carbon, and workup gives a primary amine, CH₂NH₂.', ''),
  ('nitrgrig', 20, 'Grignard + nitrile', 'N#Cc1ccccc1', 'benzonitrile', '1. CH₃MgBr, ether  2. H₃O⁺', 'CC(=O)c1ccccc1', [],
   'The Grignard adds once, giving an imine salt that cannot react again. Aqueous acid hydrolyzes the imine to a ketone: acetophenone.', ''),
  ('nitrdibal', 20, 'Partial reduction of a nitrile', 'N#Cc1ccccc1', 'benzonitrile', '1. DIBAL-H, −78 °C  2. H₂O', 'O=Cc1ccccc1', [],
   'One hydride adds, giving an imine–aluminum complex; water hydrolyzes the imine to the aldehyde.', ''),
  ('amidedehyd', 20, 'Amide dehydration', 'NC(=O)c1ccccc1', 'benzamide', 'SOCl₂, heat', 'N#Cc1ccccc1', [],
   'SOCl₂ activates the amide oxygen and both N–H hydrogens are lost with it: a primary amide loses water to become a nitrile.', ''),
  # 21 enolates (sprint 5)
  ('claisen1', 21, 'Claisen condensation', 'CCOC(C)=O', 'ethyl acetate', '1. NaOEt, EtOH  2. H₃O⁺', 'CCOC(=O)CC(C)=O', [],
   'The ester enolate attacks a second ester and ethoxide leaves, giving a β-keto ester: ethyl acetoacetate.', ''),
  ('claisen2', 21, 'Claisen condensation', 'CCC(=O)OCC', 'ethyl propanoate', '1. NaOEt, EtOH  2. H₃O⁺', 'CCC(=O)C(C)C(=O)OCC', [],
   'The enolate carbon (C2, carrying a methyl) bonds to the other ester’s carbonyl carbon: ethyl 2-methyl-3-oxopentanoate.', 'Stereochemistry is not checked.'),
  ('crossclaisen', 21, 'Crossed Claisen condensation', 'CCOC(C)=O', 'ethyl acetate', '1. ethyl benzoate, NaOEt  2. H₃O⁺', 'CCOC(=O)CC(=O)c1ccccc1', [],
   'Ethyl benzoate has no α-hydrogens, so it can only be attacked. The acetate enolate adds to it, giving ethyl benzoylacetate.', ''),
  ('dieckmann1', 21, 'Dieckmann condensation', 'CCOC(=O)CCCCC(=O)OCC', 'diethyl hexanedioate (diethyl adipate)', '1. NaOEt, EtOH  2. H₃O⁺', 'CCOC(=O)C1CCCC1=O', [],
   'An intramolecular Claisen: the enolate at C2 attacks the ester at C6, closing a five-membered ring: ethyl 2-oxocyclopentanecarboxylate.', 'Stereochemistry is not checked.'),
  ('dieckmann2', 21, 'Dieckmann condensation', 'CCOC(=O)CCCCCC(=O)OCC', 'diethyl heptanedioate', '1. NaOEt, EtOH  2. H₃O⁺', 'CCOC(=O)C1CCCCC1=O', [],
   'One carbon longer than adipate, so the ring closes to six members: ethyl 2-oxocyclohexanecarboxylate.', 'Stereochemistry is not checked.'),
  ('cuprate14', 21, 'Conjugate addition', 'O=C1CCCC=C1', 'cyclohex-2-en-1-one', '1. (CH₃)₂CuLi  2. H₃O⁺', 'CC1CCCC(=O)C1', [],
   'Cuprates add to the β-carbon of an enone (1,4 addition). The enolate is protonated at workup: 3-methylcyclohexanone.', 'Stereochemistry is not checked.'),
  ('michael1', 21, 'Michael addition', 'C=CC(C)=O', 'methyl vinyl ketone', 'diethyl malonate, NaOEt (catalytic)', 'CCOC(=O)C(CCC(C)=O)C(=O)OCC', [],
   'The malonate anion adds to the β-carbon (the CH₂ end) of the enone, giving a 1,5-dicarbonyl compound.', ''),
  ('robinson1', 21, 'Robinson annulation', 'O=C1CCCCC1', 'cyclohexanone', 'methyl vinyl ketone, NaOH, heat', 'O=C1CCC2CCCCC2=C1', [],
   'Michael addition joins the two, an intramolecular aldol closes a new six-membered ring, and dehydration gives the conjugated enone (an octalone).', 'Stereochemistry is not checked.'),
  ('claisenschmidt', 21, 'Crossed aldol (Claisen–Schmidt)', 'O=Cc1ccccc1', 'benzaldehyde', 'acetone, NaOH, heat', 'CC(=O)C=Cc1ccccc1', [],
   'Only acetone can form an enolate; it adds to the more electrophilic aldehyde, and the aldol dehydrates to the conjugated enone (benzalacetone).', 'E/Z is not checked (E is major).'),
  ('intraaldol', 21, 'Intramolecular aldol', 'CC(=O)CCC(C)=O', 'hexane-2,5-dione', 'NaOH, H₂O, heat', 'CC1=CC(=O)CC1', [],
   'The enolate of one methyl group attacks the other ketone, closing a five-membered ring; dehydration gives 3-methylcyclopent-2-enone.', ''),
  ('alphabr', 21, 'α-Halogenation in acid', 'O=C1CCCCC1', 'cyclohexanone', 'Br₂, CH₃COOH', 'O=C1CCCCC1Br', [],
   'In acid the enol reacts with Br₂ once. The product’s C=O is less basic, so a second bromination is slow: 2-bromocyclohexanone.', 'Stereochemistry is not checked.'),
  ('hvz', 21, 'Hell–Volhard–Zelinsky', 'CCCC(=O)O', 'butanoic acid', '1. Br₂, PBr₃  2. H₂O', 'CCC(Br)C(=O)O', [],
   'PBr₃ turns the acid into an acid bromide, which enolizes; Br₂ adds at the α-carbon, and water gives back the acid: 2-bromobutanoic acid.', 'Stereochemistry is not checked.'),
  ('stork', 21, 'Enamine alkylation (Stork)', 'O=C1CCCCC1', 'cyclohexanone', '1. pyrrolidine, TsOH (−H₂O)  2. CH₂=CHCH₂Br  3. H₃O⁺', 'C=CCC1CCCCC1=O', [],
   'The enamine is a neutral, mild carbon nucleophile. It alkylates once at the α-carbon, and hydrolysis gives back the ketone: 2-allylcyclohexanone.', 'Stereochemistry is not checked.'),
  # 22 amines (sprint 5)
  ('hofelim', 22, 'Hofmann elimination', 'CCC(C)N', 'butan-2-amine', '1. CH₃I (excess)  2. Ag₂O, H₂O, heat', 'C=CCC', [],
   'Exhaustive methylation makes the N(CH₃)₃⁺ leaving group, and E2 with hydroxide removes the most accessible hydrogen, giving the less substituted alkene: but-1-ene.', ''),
  ('redam1', 22, 'Reductive amination', 'O=C1CCCCC1', 'cyclohexanone', 'NH₃, NaBH₃CN, pH about 6', 'NC1CCCCC1', [],
   'Ammonia and the ketone form an imine, and cyanoborohydride reduces it as it forms: cyclohexylamine.', ''),
  ('redam2', 22, 'Reductive amination', 'O=Cc1ccccc1', 'benzaldehyde', 'CH₃NH₂, NaBH(OAc)₃', 'CNCc1ccccc1', [],
   'The aldehyde and methylamine give an iminium ion, which the mild borohydride reduces: N-methylbenzylamine.', ''),
  ('amidelah', 22, 'Amide reduction', 'CNC(C)=O', 'N-methylacetamide', '1. LiAlH₄, ether  2. H₂O', 'CCNC', [],
   'LiAlH₄ reduces an amide all the way to an amine: the C=O becomes CH₂. The product is N-methylethanamine.', ''),
  ('acetanil', 22, 'Amine acylation', 'Nc1ccccc1', 'aniline', 'CH₃COCl, pyridine', 'CC(=O)Nc1ccccc1', [],
   'The amine nitrogen attacks the acid chloride and chloride leaves; pyridine takes up the HCl. The amide (acetanilide) does not react again.', ''),
  ('nitrilelah', 22, 'Nitrile reduction', 'CCCC#N', 'butanenitrile', '1. LiAlH₄  2. H₂O', 'CCCCN', [],
   'Two hydrides add to the C≡N carbon, giving a primary amine with the same number of carbons: butan-1-amine.', ''),
  # 24 carbohydrates (sprint 5)
  ('glycoside1', 24, 'Glycoside formation', 'OCC1OC(O)C(O)C(O)C1O', 'D-glucose', 'CH₃OH, HCl (dry)', 'COC1OC(CO)C(O)C(O)C1O', [],
   'Only the anomeric (hemiacetal) OH is replaced. It leaves as water, the oxocarbenium ion takes methanol, and the acetal is methyl D-glucopyranoside.', 'α/β is not checked; both form, α is the major one.'),
  ('glucitol', 24, 'Reduction of a sugar', 'OCC1OC(O)C(O)C(O)C1O', 'D-glucose', 'NaBH₄, H₂O', 'OCC(O)C(O)C(O)C(O)CO', [],
   'NaBH₄ reduces the small amount of open-chain aldehyde; the ring–chain equilibrium keeps supplying more. The product is the sugar alcohol D-glucitol (sorbitol).', 'Stereochemistry is not checked.'),
  ('gluconic', 24, 'Mild oxidation of an aldose', 'OCC1OC(O)C(O)C(O)C1O', 'D-glucose', 'Br₂, H₂O', 'OCC(O)C(O)C(O)C(O)C(=O)O', [],
   'Bromine water oxidizes only the aldehyde carbon (C1) to COOH: D-gluconic acid (an aldonic acid). The primary alcohol at C6 is untouched.', 'Stereochemistry is not checked.'),
  ('glucaric', 24, 'Strong oxidation of an aldose', 'OCC1OC(O)C(O)C(O)C1O', 'D-glucose', 'HNO₃ (warm)', 'OC(=O)C(O)C(O)C(O)C(O)C(=O)O', [],
   'Nitric acid oxidizes both ends, the aldehyde and the CH₂OH, to COOH: D-glucaric acid (an aldaric acid).', 'Stereochemistry is not checked.'),
  # 25 amino acids and peptides (sprint 5)
  ('bocgly', 25, 'Amine protection', 'NCC(=O)O', 'glycine', 'Boc₂O, NaOH, H₂O', 'CC(C)(C)OC(=O)NCC(=O)O', [],
   'The amino group attacks Boc anhydride, giving a carbamate. Boc keeps the nitrogen from reacting while the carboxyl group is coupled, and comes off later with acid.', ''),
  ('dccglygly', 25, 'DCC peptide coupling', 'CC(C)(C)OC(=O)NCC(=O)O', 'Boc-glycine', 'glycine methyl ester, DCC', 'COC(=O)CNC(=O)CNC(=O)OC(C)(C)C', [],
   'DCC activates the free carboxyl group, and the free amine of glycine methyl ester attacks it, forming the amide (peptide) bond: Boc-Gly-Gly-OMe.', ''),
  ('bocoff', 25, 'Boc removal', 'COC(=O)CNC(=O)CNC(=O)OC(C)(C)C', 'Boc-Gly-Gly-OMe', 'CF₃COOH, CH₂Cl₂', 'COC(=O)CNC(=O)CN', [],
   'Acid cleaves the tert-butyl carbamate (giving the tert-butyl cation and CO₂), freeing the N-terminal amine. Drawn as the free amine; it is first obtained as its TFA salt. The methyl ester and the amide survive.', ''),
]

# Synthesis: (id, topic, title, start SMILES, start name, target SMILES, target name, steps, why)
# step: (correct reagent, [three wrong choices], SMILES after the step or '', name after the step)
S = [
  ('s_pbracet', 18, 'Order matters: para', 'c1ccccc1', 'benzene', 'CC(=O)c1ccc(Br)cc1', '4-bromoacetophenone', [
     ('Br₂, FeBr₃', ['CH₃COCl, AlCl₃', 'NBS, light', 'Br₂, H₂O'], 'Brc1ccccc1', 'bromobenzene'),
     ('CH₃COCl, AlCl₃', ['CH₃CH₂Cl, AlCl₃', '(CH₃)₂CuLi', 'CH₃MgBr, then H₃O⁺'], 'CC(=O)c1ccc(Br)cc1', '4-bromoacetophenone')],
   'Bromine directs ortho/para, so it must go on first. Acylating first would put the bromine meta.'),
  ('s_mbracid', 18, 'Order matters: meta', 'Cc1ccccc1', 'toluene', 'OC(=O)c1cccc(Br)c1', '3-bromobenzoic acid', [
     ('KMnO₄, heat, then H₃O⁺', ['Br₂, FeBr₃', 'PCC', 'NBS, light'], 'OC(=O)c1ccccc1', 'benzoic acid'),
     ('Br₂, FeBr₃', ['NBS, light', 'Br₂, H₂O', 'HBr, ROOR'], 'OC(=O)c1cccc(Br)c1', '3-bromobenzoic acid')],
   'Oxidize first so the COOH (a meta director) controls where Br goes. Brominating toluene first would give para.'),
  ('s_pbracid', 18, 'Same pieces, para', 'Cc1ccccc1', 'toluene', 'OC(=O)c1ccc(Br)cc1', '4-bromobenzoic acid', [
     ('Br₂, FeBr₃', ['KMnO₄, heat, then H₃O⁺', 'NBS, light', 'Br₂, light'], 'Cc1ccc(Br)cc1', '4-bromotoluene'),
     ('KMnO₄, heat, then H₃O⁺', ['PCC', 'O₃, then (CH₃)₂S', 'NaBH₄'], 'OC(=O)c1ccc(Br)cc1', '4-bromobenzoic acid')],
   'Here the methyl must direct (ortho/para) before it is oxidized. NBS or Br₂ with light would brominate the methyl instead of the ring.'),
  ('s_propyl', 18, 'Avoiding a rearrangement', 'c1ccccc1', 'benzene', 'CCCc1ccccc1', 'propylbenzene', [
     ('CH₃CH₂COCl, AlCl₃', ['CH₃CH₂CH₂Cl, AlCl₃', 'CH₃CH₂CH₂MgBr', 'CH₃CH₂CH₂Br, NaOH'], 'CCC(=O)c1ccccc1', 'propiophenone'),
     ('Zn(Hg), HCl', ['NaBH₄', 'H₂, Lindlar', 'LiAlH₄, then H₃O⁺'], 'CCCc1ccccc1', 'propylbenzene')],
   'Friedel–Crafts alkylation with 1-chloropropane rearranges to isopropyl. Acylation does not rearrange, and reducing the C=O gives the straight chain.'),
  ('s_dibromo', 22, 'Getting two meta bromines', 'c1ccccc1', 'benzene', 'Brc1cccc(Br)c1', '1,3-dibromobenzene', [
     ('HNO₃, H₂SO₄', ['Br₂, FeBr₃', 'SO₃, H₂SO₄', 'CH₃COCl, AlCl₃'], 'O=[N+]([O-])c1ccccc1', 'nitrobenzene'),
     ('Br₂, FeBr₃', ['NBS, light', 'Fe, HCl', 'Br₂, H₂O'], 'O=[N+]([O-])c1cccc(Br)c1', '1-bromo-3-nitrobenzene'),
     ('Fe, HCl, then NaOH', ['NaBH₄', 'H₂, Lindlar', 'NaNO₂, HCl'], 'Nc1cccc(Br)c1', '3-bromoaniline'),
     ('NaNO₂, HCl, 0 °C, then CuBr', ['Br₂, FeBr₃', 'HBr, ROOR', 'PBr₃'], 'Brc1cccc(Br)c1', '1,3-dibromobenzene')],
   'Bromine directs ortho/para, so two bromines will not end up meta on their own. A nitro group places the first Br meta, then becomes NH₂ and is swapped for Br by a Sandmeyer reaction.'),
  ('s_aniline', 22, 'Making an aryl amine', 'c1ccccc1', 'benzene', 'Nc1ccccc1', 'aniline', [
     ('HNO₃, H₂SO₄', ['NH₃, AlCl₃', 'NaNH₂', 'CH₃NH₂, heat'], 'O=[N+]([O-])c1ccccc1', 'nitrobenzene'),
     ('Fe, HCl, then NaOH', ['NaBH₄', 'LiAlH₄ with DIBAL-H', 'O₃, then (CH₃)₂S'], 'Nc1ccccc1', 'aniline')],
   'Nitrogen cannot be put on the ring directly as an amine. Nitration, then reduction, is the standard route.'),
  ('s_cishex', 9, 'Building a cis alkene', 'CCC#C', '1-butyne', 'CCC=CCC', 'cis-3-hexene', [
     ('NaNH₂, then CH₃CH₂Br', ['CH₃CH₂Br alone', 'NaOH, then CH₃CH₂Br', 'CH₃CH₂MgBr, then H₃O⁺'], 'CCC#CCC', '3-hexyne'),
     ("H₂, Lindlar's catalyst", ['Na, NH₃ (l)', 'H₂, Pd/C', 'BH₃, then H₂O₂, NaOH'], 'CCC=CCC', 'cis-3-hexene')],
   'NaOH is too weak to deprotonate an alkyne (pKa 25). Lindlar gives cis; Na/NH₃ would give trans and Pd/C goes all the way to hexane.'),
  ('s_hexyne', 9, 'Alkene to alkyne', 'C=CCCCC', '1-hexene', 'C#CCCCC', '1-hexyne', [
     ('Br₂, CH₂Cl₂', ['HBr', 'NBS, light', 'Br₂, H₂O'], 'BrCC(Br)CCCC', '1,2-dibromohexane'),
     ('NaNH₂ (3 equivalents), then H₂O', ['t-BuOK (1 equivalent)', 'NaOH, H₂O', 'NaBH₄'], 'C#CCCCC', '1-hexyne')],
   'Two E2 eliminations remove both HBr. The third equivalent of NaNH₂ deprotonates the terminal alkyne, and water gives it back its H.'),
  ('s_mecyclohexanone', 12, 'Alkene to ketone', 'CC1=CCCCC1', '1-methylcyclohexene', 'CC1CCCCC1=O', '2-methylcyclohexanone', [
     ('BH₃·THF, then H₂O₂, NaOH', ['H₂O, H₂SO₄', 'Hg(OAc)₂, H₂O, then NaBH₄', 'mCPBA'], 'CC1CCCCC1O', '2-methylcyclohexanol'),
     ('PCC, CH₂Cl₂', ['NaBH₄', 'KMnO₄, cold, dilute', 'H₂, Pd/C'], 'CC1CCCCC1=O', '2-methylcyclohexanone')],
   'The C=O must land on the less substituted ring carbon, so the OH has to go anti-Markovnikov first. Acid hydration would give a tertiary alcohol that cannot be oxidized.'),
  ('s_hexanal', 12, 'Alkene to aldehyde', 'C=CCCCC', '1-hexene', 'O=CCCCCC', 'hexanal', [
     ('BH₃·THF, then H₂O₂, NaOH', ['H₂O, H₂SO₄', 'HBr', 'OsO₄, NMO'], 'OCCCCCC', '1-hexanol'),
     ('PCC, CH₂Cl₂', ['Na₂Cr₂O₇, H₂SO₄, H₂O', 'NaBH₄', 'O₃, then H₂O₂'], 'O=CCCCCC', 'hexanal')],
   'Anti-Markovnikov hydration gives the primary alcohol. Chromic acid in water would carry on to hexanoic acid; PCC stops at the aldehyde.'),
  ('s_hexanone', 12, 'Alkene to methyl ketone', 'C=CCCCC', '1-hexene', 'CC(=O)CCCC', '2-hexanone', [
     ('Hg(OAc)₂, H₂O, then NaBH₄', ['BH₃·THF, then H₂O₂, NaOH', 'HBr, ROOR', 'O₃, then (CH₃)₂S'], 'CC(O)CCCC', '2-hexanol'),
     ('Na₂Cr₂O₇, H₂SO₄', ['NaBH₄', 'LiAlH₄, then H₃O⁺', 'H₂, Pd/C'], 'CC(=O)CCCC', '2-hexanone')],
   'Markovnikov hydration (no rearrangement with oxymercuration) puts OH on C2; oxidizing a secondary alcohol gives the ketone.'),
  ('s_cyacid', 23, 'Adding a carbon as COOH', 'O=C1CCCCC1', 'cyclohexanone', 'OC(=O)C1CCCCC1', 'cyclohexanecarboxylic acid', [
     ('NaBH₄, CH₃OH', ['CH₃MgBr, then H₃O⁺', 'PCC', 'Ph₃P=CH₂'], 'OC1CCCCC1', 'cyclohexanol'),
     ('PBr₃', ['NaBr', 'Br₂, FeBr₃', 'NBS, light'], 'BrC1CCCCC1', 'bromocyclohexane'),
     ('Mg, ether, then CO₂, then H₃O⁺', ['NaOH, then CO₂', 'KMnO₄, heat', 'CH₃COCl, AlCl₃'], 'OC(=O)C1CCCCC1', 'cyclohexanecarboxylic acid')],
   'OH is a poor leaving group and bromide cannot replace it without help, so PBr₃ is needed. The Grignard reagent then grabs CO₂ to add the carboxyl carbon.'),
  ('s_phacetic', 20, 'Benzyl alcohol to phenylacetic acid', 'OCc1ccccc1', 'benzyl alcohol', 'OC(=O)Cc1ccccc1', 'phenylacetic acid', [
     ('PBr₃', ['Br₂, FeBr₃', 'HBr, ROOR', 'NaBr, H₂O'], 'BrCc1ccccc1', 'benzyl bromide'),
     ('NaCN, DMSO', ['HCN alone', 'CuCN with ArN₂⁺', 'NaNH₂'], 'N#CCc1ccccc1', 'phenylacetonitrile'),
     ('H₃O⁺, heat', ['NaBH₄', 'DIBAL-H, then H₂O', 'LiAlH₄, then H₃O⁺'], 'OC(=O)Cc1ccccc1', 'phenylacetic acid')],
   'Cyanide adds the new carbon by SN2, and hot aqueous acid hydrolyzes the nitrile to a carboxylic acid. DIBAL or LiAlH₄ would reduce it instead.'),
  ('s_methylstyrene', 19, 'Ketone to alkene', 'CC(=O)c1ccccc1', 'acetophenone', 'C=C(C)c1ccccc1', '2-phenylpropene', [
     ('CH₃MgBr, then H₃O⁺ (cold)', ['NaBH₄', 'CH₃Li with CuI', 'Zn(Hg), HCl'], 'CC(C)(O)c1ccccc1', '2-phenyl-2-propanol'),
     ('conc. H₂SO₄, heat', ['NaOH, H₂O', 'PCC', 'H₂, Pd/C'], 'C=C(C)c1ccccc1', '2-phenylpropene')],
   'The Grignard adds the second methyl, and acid dehydration removes water to form the alkene conjugated with the ring. (A Wittig with Ph₃P=CH₂ would do it in one step.)'),
  ('s_mecyclohexene', 19, 'Ketone to alkene with a new carbon', 'O=C1CCCCC1', 'cyclohexanone', 'CC1=CCCCC1', '1-methylcyclohexene', [
     ('CH₃MgBr, then H₃O⁺ (cold)', ['Ph₃P=CH₂', 'NaBH₄', 'LDA, then CH₃I'], 'CC1(O)CCCCC1', '1-methylcyclohexanol'),
     ('conc. H₂SO₄, heat', ['t-BuOK', 'PBr₃', 'NaOH'], 'CC1=CCCCC1', '1-methylcyclohexene')],
   'E1 dehydration gives the more substituted, endocyclic alkene. A Wittig reaction would give methylenecyclohexane, with the double bond outside the ring.'),
  ('s_hexanone2', 21, 'Acetoacetic ester to a ketone', 'CCOC(=O)CC(C)=O', 'ethyl acetoacetate', 'CCCCC(C)=O', '2-hexanone', [
     ('NaOEt, then CH₃CH₂CH₂Br', ['CH₃CH₂CH₂MgBr', 'NaOH, H₂O, heat', 'LiAlH₄'], 'CCCC(C(C)=O)C(=O)OCC', 'ethyl 2-propylacetoacetate'),
     ('H₃O⁺, heat', ['NaBH₄', 'NaOEt', 'PCC'], 'CCCCC(C)=O', '2-hexanone')],
   'The doubly activated CH₂ is easy to deprotonate and alkylate. Hydrolysis and loss of CO₂ leave a methyl ketone with the new chain.'),
  ('s_phenylethanol', 19, 'Benzene to a secondary alcohol', 'c1ccccc1', 'benzene', 'CC(O)c1ccccc1', '1-phenylethanol', [
     ('CH₃COCl, AlCl₃', ['CH₃CH₂Cl, AlCl₃', 'CH₃CHO, NaOH', 'HNO₃, H₂SO₄'], 'CC(=O)c1ccccc1', 'acetophenone'),
     ('NaBH₄, CH₃OH', ['Zn(Hg), HCl', 'H₂NNH₂, KOH, heat', 'CH₃MgBr, then H₃O⁺'], 'CC(O)c1ccccc1', '1-phenylethanol')],
   'Acylation installs the two-carbon chain with its C=O; a mild hydride reduction gives the alcohol. Clemmensen or Wolff–Kishner would remove the oxygen entirely.'),
  ('s_diol', 12, 'Alcohol to a cis diol', 'OC1CCCCC1', 'cyclohexanol', 'OC1CCCCC1O', 'cis-1,2-cyclohexanediol', [
     ('conc. H₂SO₄, heat', ['NaOH, heat', 'PCC', 'SOCl₂, pyridine'], 'C1CCC=CC1', 'cyclohexene'),
     ('OsO₄ (catalytic), NMO', ['mCPBA, then H₃O⁺', 'Br₂, H₂O', 'H₂O, H₂SO₄'], 'OC1CCCCC1O', 'cis-1,2-cyclohexanediol')],
   'Dehydration gives the alkene; OsO₄ adds two OH groups to the same face. Epoxidation and acid opening would give the trans diol.'),
  ('s_ether', 13, 'Choosing the Williamson partners', 'CC(C)(C)O', 'tert-butyl alcohol', 'COC(C)(C)C', 'tert-butyl methyl ether', [
     ('NaH', ['CH₃I', 'HBr', 'PBr₃'], '', 'sodium tert-butoxide'),
     ('CH₃I', ['(CH₃)₃CBr', 'CH₃OH, H⁺', 'CH₃MgBr'], 'COC(C)(C)C', 'tert-butyl methyl ether')],
   'The tertiary piece must be the alkoxide and the methyl piece the halide. Methoxide with tert-butyl bromide would just eliminate to isobutylene.'),
  ('s_amine', 22, 'Ketone to an amine', 'CC(=O)c1ccccc1', 'acetophenone', 'CNC(C)c1ccccc1', 'N-methyl-1-phenylethylamine', [
     ('CH₃NH₂, NaBH₃CN', ['CH₃NH₂ then H₂O', 'NaBH₄ then CH₃NH₂', 'CH₃Br, NaOH'], 'CNC(C)c1ccccc1', 'N-methyl-1-phenylethylamine')],
   'Reductive amination forms the imine and reduces it in the same pot. NaBH₃CN is chosen because it reduces the iminium ion but not the ketone.'),
  ('s_da', 16, 'Building a ring', 'C=CC=C', '1,3-butadiene', 'COC(=O)C1CCCCC1', 'methyl cyclohexanecarboxylate', [
     ('CH₂=CHCO₂CH₃, heat', ['CH₃CO₂CH₃, NaOEt', 'HBr, then CH₃CO₂Na', 'O₃, then (CH₃)₂S'], 'COC(=O)C1CCC=CC1', 'methyl cyclohex-3-enecarboxylate'),
     ('H₂, Pd/C', ['NaBH₄', 'LiAlH₄, then H₃O⁺', 'Na, NH₃ (l)'], 'COC(=O)C1CCCCC1', 'methyl cyclohexanecarboxylate')],
   'A Diels–Alder reaction builds the six-membered ring in one step. Hydrogenation removes the leftover C=C; LiAlH₄ would reduce the ester instead.'),
  ('s_mbrno2', 18, 'Order of steps: meta', 'c1ccccc1', 'benzene', 'O=[N+]([O-])c1cccc(Br)c1', '1-bromo-3-nitrobenzene', [
     ('HNO₃, H₂SO₄', ['Br₂, FeBr₃', 'NBS, light', 'HNO₃ alone'], 'O=[N+]([O-])c1ccccc1', 'nitrobenzene'),
     ('Br₂, FeBr₃', ['Br₂, CH₂Cl₂', 'NBS, light', 'HBr'], 'O=[N+]([O-])c1cccc(Br)c1', '1-bromo-3-nitrobenzene')],
   'The group already on the ring decides where the next one goes. Nitro directs meta, so nitrate first. Brominating first would put the nitro group ortho or para.'),
  ('s_pbrno2', 18, 'Order of steps: para', 'c1ccccc1', 'benzene', 'O=[N+]([O-])c1ccc(Br)cc1', '1-bromo-4-nitrobenzene', [
     ('Br₂, FeBr₃', ['HNO₃, H₂SO₄', 'NBS, light', 'HBr, ROOR'], 'Brc1ccccc1', 'bromobenzene'),
     ('HNO₃, H₂SO₄', ['NaNO₂, HCl', 'HNO₃ alone, cold', 'NO₂, light'], 'O=[N+]([O-])c1ccc(Br)cc1', '1-bromo-4-nitrobenzene')],
   'Bromine directs ortho/para, so brominate first; nitration then goes mainly para.'),
  ('s_mnba', 18, 'Order of steps: oxidize first', 'Cc1ccccc1', 'toluene', 'OC(=O)c1cccc(c1)[N+](=O)[O-]', '3-nitrobenzoic acid', [
     ('KMnO₄, heat, then H₃O⁺', ['HNO₃, H₂SO₄', 'PCC', 'CrO₃, pyridine'], 'OC(=O)c1ccccc1', 'benzoic acid'),
     ('HNO₃, H₂SO₄, heat', ['NaNO₂, HCl', 'HNO₃, then Fe, HCl', 'NO₂BF₄, then H₃O⁺, heat'], 'OC(=O)c1cccc(c1)[N+](=O)[O-]', '3-nitrobenzoic acid')],
   'Turning the methyl (ortho/para director) into COOH (meta director) first makes the nitro group go meta.'),
  ('s_pnba', 18, 'Order of steps: nitrate first', 'Cc1ccccc1', 'toluene', 'OC(=O)c1ccc(cc1)[N+](=O)[O-]', '4-nitrobenzoic acid', [
     ('HNO₃, H₂SO₄', ['KMnO₄, heat, then H₃O⁺', 'NaNH₂, NH₃', 'NBS, light'], 'Cc1ccc(cc1)[N+](=O)[O-]', '4-nitrotoluene'),
     ('KMnO₄, heat, then H₃O⁺', ['NaBH₄', 'PCC', 'Fe, HCl'], 'OC(=O)c1ccc(cc1)[N+](=O)[O-]', '4-nitrobenzoic acid')],
   'While the methyl group is still there it directs para. Oxidizing it afterward gives the para acid.'),
  ('s_propylbz', 18, 'A straight chain on the ring', 'c1ccccc1', 'benzene', 'CCCc1ccccc1', 'propylbenzene', [
     ('CH₃CH₂COCl, AlCl₃', ['CH₃CH₂CH₂Cl, AlCl₃', 'CH₃CH₂CH₂MgBr', 'CH₂=CHCH₃, light'], 'CCC(=O)c1ccccc1', 'propiophenone'),
     ('Zn(Hg), HCl', ['NaBH₄', 'H₂, Lindlar', 'KMnO₄, heat'], 'CCCc1ccccc1', 'propylbenzene')],
   'Alkylating with 1-chloropropane would rearrange to isopropylbenzene. The acylium ion does not rearrange, and Clemmensen reduction then removes the oxygen.'),
  # Sprint 4: carbonyl interconversions
  ('s_protect', 19, 'Protect the ketone first', 'CCOC(=O)CCC(C)=O', 'ethyl 4-oxopentanoate', 'CC(=O)CCC(C)(C)O', '5-hydroxy-5-methylhexan-2-one', [
     ('HOCH₂CH₂OH, TsOH, remove water', ['NaBH₄, CH₃OH', 'H₃O⁺, heat', 'CH₃MgBr, then H₃O⁺'], 'CCOC(=O)CCC1(C)OCCO1', 'the ethylene acetal of the ketone'),
     ('CH₃MgBr (excess), then NH₄Cl, H₂O', ['LiAlH₄, then H₃O⁺', 'NaOH, H₂O', 'DIBAL-H, −78 °C'], 'CC(C)(O)CCC1(C)OCCO1', 'the tertiary alcohol, ketone still protected'),
     ('H₃O⁺ (excess water)', ['NaOH, heat', 'PCC', 'H₂, Pd/C'], 'CC(=O)CCC(C)(C)O', '5-hydroxy-5-methylhexan-2-one')],
   'A Grignard reagent would attack the ketone before the ester, so the ketone is hidden as an acetal, which bases and nucleophiles leave alone. Aqueous acid removes it at the end.'),
  ('s_benzylamine', 20, 'Acid to amine, keeping every carbon', 'OC(=O)c1ccccc1', 'benzoic acid', 'NCc1ccccc1', 'benzylamine', [
     ('SOCl₂, heat', ['NH₃, room temperature', 'NaBH₄', 'PBr₃ (to make an alkyl bromide)'], 'O=C(Cl)c1ccccc1', 'benzoyl chloride'),
     ('NH₃ (2 equivalents)', ['NaNH₂, then H₂O', 'Br₂, NaOH', 'NH₂OH, mild acid'], 'NC(=O)c1ccccc1', 'benzamide'),
     ('LiAlH₄, then H₂O', ['NaBH₄, CH₃OH', 'Br₂, NaOH, H₂O', 'H₃O⁺, heat'], 'NCc1ccccc1', 'benzylamine')],
   'Mixing an acid with ammonia just makes a salt, so the acid is activated as the acid chloride first. LiAlH₄ then turns the amide C=O into CH₂. A Hofmann rearrangement (Br₂, NaOH) would lose the carbonyl carbon and give aniline instead.'),
  ('s_benzylketone', 20, 'A ketone from a nitrile', 'BrCc1ccccc1', 'benzyl bromide', 'CC(=O)Cc1ccccc1', '1-phenylpropan-2-one', [
     ('NaCN, DMSO', ['HCN alone', 'CH₃CN, heat', 'NaNH₂, NH₃'], 'N#CCc1ccccc1', 'phenylacetonitrile'),
     ('CH₃MgBr, then H₃O⁺', ['CH₃OH, H₂SO₄', 'LiAlH₄, then H₂O', 'H₃O⁺, heat'], 'CC(=O)Cc1ccccc1', '1-phenylpropan-2-one')],
   'Cyanide adds one carbon by SN2. The Grignard adds only once to a nitrile, and the imine salt it forms hydrolyzes to the ketone in aqueous acid. Hot aqueous acid alone would give the carboxylic acid, and LiAlH₄ the amine.'),
  ('s_hexanal2', 20, 'Acid down to an aldehyde', 'OC(=O)CCCCC', 'hexanoic acid', 'O=CCCCCC', 'hexanal', [
     ('SOCl₂, heat', ['NaBH₄', 'H₃O⁺, heat', 'NaOH, H₂O'], 'O=C(Cl)CCCCC', 'hexanoyl chloride'),
     ('LiAlH(Ot-Bu)₃, −78 °C, then H₂O', ['LiAlH₄, then H₃O⁺', 'NaBH₄, CH₃OH', 'H₂, Pd/C'], 'O=CCCCCC', 'hexanal')],
   'Hydride reagents strong enough to reduce an acid go past the aldehyde. Turning the acid into the far more reactive acid chloride lets a weak, bulky hydride stop at the aldehyde. (LiAlH₄ to hexan-1-ol, then PCC, also works.)'),
  ('s_cumyl', 20, 'Two identical groups from an ester', 'OC(=O)c1ccccc1', 'benzoic acid', 'CC(C)(O)c1ccccc1', '2-phenylpropan-2-ol', [
     ('CH₃OH, H₂SO₄ (catalytic)', ['CH₃MgBr, then H₃O⁺', 'NaOH, H₂O', 'NaBH₄'], 'COC(=O)c1ccccc1', 'methyl benzoate'),
     ('CH₃MgBr (2 equivalents or more), then H₃O⁺', ['(CH₃)₂CuLi', 'CH₃MgBr (1 equivalent), then H₃O⁺', 'CH₃I, K₂CO₃'], 'CC(C)(O)c1ccccc1', '2-phenylpropan-2-ol')],
   'A Grignard reagent would only deprotonate the acid, so the acid is made into an ester first. The ester takes two methyls: the ketone formed after the first is more reactive than the ester, so it cannot be stopped there.'),
  # sprint 5: enolates and amines
  ('s_hexanoic', 21, 'Malonic ester to an acid', 'CCOC(=O)CC(=O)OCC', 'diethyl malonate', 'CCCCCC(=O)O', 'hexanoic acid', [
     ('NaOEt, then CH₃CH₂CH₂CH₂Br', ['CH₃CH₂CH₂CH₂MgBr', 'NaOH, H₂O, heat', 'LiAlH₄, then H₂O'], 'CCCCC(C(=O)OCC)C(=O)OCC', 'diethyl butylmalonate'),
     ('H₃O⁺, heat', ['NaBH₄', 'NaOEt', 'PCC'], 'CCCCCC(=O)O', 'hexanoic acid')],
   'The malonate CH₂ is easy to deprotonate and alkylate. Hydrolysis and decarboxylation leave CH₂COOH attached to the new group, so the acid gains two carbons from malonate.'),
  ('s_methylcyclohexanone3', 21, 'Adding a group at the β-carbon', 'O=C1CCCC=C1', 'cyclohex-2-en-1-one', 'CC1CCCC(=O)C1', '3-methylcyclohexanone', [
     ('(CH₃)₂CuLi, then H₃O⁺', ['CH₃MgBr, then H₃O⁺', 'CH₃Li, then H₃O⁺', 'LDA, then CH₃I'], 'CC1CCCC(=O)C1', '3-methylcyclohexanone')],
   'A cuprate adds 1,4 (to the β-carbon). Grignard and organolithium reagents add 1,2, to the carbonyl carbon, and LDA with CH₃I would methylate the α-carbon.'),
  ('s_octalone', 21, 'Robinson annulation in two steps', 'O=C1CCCCC1', 'cyclohexanone', 'O=C1CCC2CCCCC2=C1', 'Δ¹⁽⁹⁾-octalin-2-one', [
     ('CH₂=CHCOCH₃, NaOEt (catalytic)', ['CH₃COCH₃, NaOEt', 'CH₂=CHCH₂Br, then H₃O⁺', 'CH₃CH₂COCl, AlCl₃'], 'CC(=O)CCC1CCCCC1=O', '2-(3-oxobutyl)cyclohexanone'),
     ('NaOH, heat', ['NaBH₄', 'H₃O⁺, heat, then CO₂ loss', 'LDA, −78 °C, then CH₃I'], 'O=C1CCC2CCCCC2=C1', 'Δ¹⁽⁹⁾-octalin-2-one')],
   'The Michael addition attaches the four-carbon chain at the α-carbon; heating with base then runs the intramolecular aldol and the dehydration that close the ring.'),
  ('s_acetone', 21, 'Claisen, then decarboxylation', 'CCOC(C)=O', 'ethyl acetate', 'CC(C)=O', 'acetone', [
     ('NaOEt, then H₃O⁺', ['NaOH, H₂O', 'LiAlH₄, then H₂O', 'CH₃MgBr (2 equivalents)'], 'CCOC(=O)CC(C)=O', 'ethyl acetoacetate'),
     ('H₃O⁺, heat', ['NaBH₄', 'NaOEt, then CH₃I', 'PCC'], 'CC(C)=O', 'acetone')],
   'The Claisen condensation joins two acetyl units into a β-keto ester. Hydrolysis gives a β-keto acid, which loses CO₂ on heating, leaving acetone.'),
  ('s_methylcyclopentanone', 21, 'Dieckmann, alkylate, decarboxylate', 'CCOC(=O)CCCCC(=O)OCC', 'diethyl adipate', 'CC1CCCC1=O', '2-methylcyclopentanone', [
     ('NaOEt, then H₃O⁺', ['NaOH, H₂O, heat', 'LiAlH₄', 'H₃O⁺, heat'], 'CCOC(=O)C1CCCC1=O', 'ethyl 2-oxocyclopentanecarboxylate'),
     ('NaOEt, then CH₃I', ['CH₃MgBr, then H₃O⁺', 'CH₃I alone', '(CH₃)₂CuLi'], 'CCOC(=O)C1(C)CCCC1=O', 'ethyl 1-methyl-2-oxocyclopentanecarboxylate'),
     ('H₃O⁺, heat', ['NaBH₄', 'NaOEt', 'Zn(Hg), HCl'], 'CC1CCCC1=O', '2-methylcyclopentanone')],
   'The Dieckmann condensation closes the ring, the doubly activated carbon takes the methyl group, and hydrolysis with decarboxylation removes the ester.'),
  ('s_butene', 22, 'Amine to the less substituted alkene', 'CCC(C)N', 'butan-2-amine', 'C=CCC', 'but-1-ene', [
     ('CH₃I (excess)', ['CH₃COCl, pyridine', 'NaNO₂, HCl', 'H₂SO₄, heat'], '', 'N,N,N-trimethylbutan-2-aminium iodide'),
     ('Ag₂O, H₂O, heat', ['NaBH₄', 'H₂, Pd/C', 'HBr, heat'], 'C=CCC', 'but-1-ene')],
   'NH₂ is a terrible leaving group, so methylate it until it becomes N(CH₃)₃⁺. Silver oxide swaps iodide for hydroxide, and heating gives the Hofmann (less substituted) alkene.'),
  ('s_phenethylamine', 22, 'Adding a CH₂NH₂ group', 'BrCc1ccccc1', 'benzyl bromide', 'NCCc1ccccc1', '2-phenylethan-1-amine', [
     ('NaCN, DMSO', ['NH₃', 'NaN₃, then H₂O', 'Mg, then CO₂'], 'N#CCc1ccccc1', 'phenylacetonitrile'),
     ('LiAlH₄, then H₂O', ['NaBH₄', 'H₃O⁺, heat', 'DIBAL-H, then H₂O'], 'NCCc1ccccc1', '2-phenylethan-1-amine')],
   'Cyanide adds one carbon by SN2, and LiAlH₄ reduces the nitrile to CH₂NH₂. Aqueous acid would hydrolyze it to the carboxylic acid instead, and DIBAL-H stops at the aldehyde.'),
  ('s_methylbenzylamine', 22, 'Acid to a secondary amine', 'OC(=O)c1ccccc1', 'benzoic acid', 'CNCc1ccccc1', 'N-methylbenzylamine', [
     ('SOCl₂', ['NaOH', 'PBr₃, then H₂O', 'CH₃NH₂ alone, room temperature'], 'O=C(Cl)c1ccccc1', 'benzoyl chloride'),
     ('CH₃NH₂ (2 equivalents)', ['CH₃I', 'CH₃OH, H⁺', 'NaNH₂'], 'CNC(=O)c1ccccc1', 'N-methylbenzamide'),
     ('LiAlH₄, then H₂O', ['NaBH₄', 'H₃O⁺, heat', 'Br₂, NaOH'], 'CNCc1ccccc1', 'N-methylbenzylamine')],
   'Make the amide (through the acid chloride; mixing an acid with an amine only makes a salt), then reduce its C=O to CH₂ with LiAlH₄. Br₂ and NaOH would do a Hofmann rearrangement instead.'),
]


def key(smiles, cache={}):
    if smiles in cache: return cache[smiles]
    for attempt in range(4):
        try:
            req = urllib.request.Request(PC + urllib.parse.quote(smiles), headers={'User-Agent': 'study-site-build/1.0'})
            with urllib.request.urlopen(req, timeout=30) as r:
                k = json.load(r)['PropertyTable']['Properties'][0]['InChIKey']
                cache[smiles] = k; time.sleep(0.25); return k
        except Exception as e:
            err = e; time.sleep(1.5 * (attempt + 1))
    sys.exit(f'No InChIKey for {smiles}: {err}')


def main():
    ids = set()
    predict = []
    for (pid, ch, typ, start, sname, reag, prod, alts, why, stereo) in P:
        assert pid not in ids, pid; ids.add(pid)
        keys = [key(prod)] + [key(a) for a in alts]
        assert key(start)[:14] != keys[0][:14], f'{pid}: product equals start'
        predict.append({'id': pid, 'ch': ch, 'type': typ, 'start': start, 'startKey': key(start)[:14], 'sname': sname, 'reagents': reag,
                        'product': prod, 'keys': keys, 'alts': alts, 'why': why, 'stereo': stereo})
    synth = []
    for (sid, ch, title, start, sname, target, tname, steps, why) in S:
        assert sid not in ids, sid; ids.add(sid)
        assert steps[-1][2] == target, f'{sid}: last step is not the target'
        out = []
        for (right, wrong, mid, mname) in steps:
            assert len(wrong) == 3 and right not in wrong and len(set(wrong)) == 3, sid
            out.append({'r': right, 'wrong': wrong, 'mid': mid, 'mname': mname})
        synth.append({'id': sid, 'ch': ch, 'title': title, 'start': start, 'sname': sname, 'target': target, 'tname': tname, 'steps': out, 'why': why})
    data = {'predict': predict, 'synth': synth}
    (ROOT / 'data' / 'reactions.json').write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    print(f'{len(predict)} predict-the-product problems, {len(synth)} syntheses ({sum(len(s["steps"]) for s in synth)} steps)')


if __name__ == '__main__':
    main()
