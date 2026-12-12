"""Builds data/synth.json for the synthesis studio (js/synth.js) and open retrosynthesis (js/retro.js).

1. For every synthesis in data/reactions.json, each step gets:
   - its mechanism family (one of FAMS) and two clearly wrong families to choose from;
   - its stereochemical outcome (one of STEREO) and two clearly wrong outcomes;
   - why it works, why one of its wrong reagents fails, and the disconnection seen backward from its product.
2. Open retrosynthesis problems: a target, a constraint on the starting materials, the transformation cards on offer
   (names from data/reagents.json) and the accepted routes. Every intermediate's InChIKey is fetched from PubChem
   once, when this script runs, so the page can check a drawn intermediate against the key.

Run: python -I -X utf8 tools/build_synth.py   (needs data/reactions.json; fetches keys from PubChem)
All text is original writing for this site.
"""
import json, re, sys, time, urllib.parse, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PC = 'https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/smiles/property/InChIKey/JSON?smiles='

# Mechanism families: label, and a mechanism page that shows one (or '').
FAMS = {
  'EAS': ('Electrophilic aromatic substitution', 'eas'),
  'EADD': ('Addition to a C=C or C≡C', 'hbr'),
  'NADD': ('Nucleophilic addition to C=O or C≡N', 'grignard'),
  'NAS': ('Nucleophilic acyl substitution', 'acylsub'),
  'SN2': ('SN2 substitution', 'sn2'),
  'ELIM': ('Elimination (E1, E2 or Hofmann)', 'e2'),
  'ENOL': ('Enolate alkylation or condensation', 'alkylation'),
  'CONJ': ('Conjugate (1,4) addition', 'michael'),
  'OX': ('Oxidation', ''),
  'RED': ('Reduction (H₂, a metal or a hydride)', 'nabh4'),
  'PERI': ('Pericyclic (cycloaddition)', 'diels'),
  'DIAZ': ('Diazonium replacement (Sandmeyer)', ''),
  'HYD': ('Hydrolysis', 'nitrile'),
  'DECARB': ('Hydrolysis, then decarboxylation', 'decarboxylation'),
  'AB': ('Acid–base (deprotonation)', ''),
}
STEREO = {
  'N': 'No new stereocenter or C=C geometry',
  'RAC': 'A new stereocenter, formed as a racemic mixture',
  'SYN': 'Syn addition: both new groups on the same face',
  'ANTI': 'Anti addition: new groups on opposite faces',
  'CIS': 'A cis (Z) alkene',
  'TRANS': 'A trans (E) alkene',
  'INV': 'Inversion at an existing stereocenter',
}

# Per step: (family, two wrong families, stereo, two wrong stereo outcomes, why it works,
#            (index of a wrong reagent in the step's wrong list, why it fails), disconnection seen backward)
D = {
 's_pbracet': [
  ('EAS', 'SN2 NADD', 'N', 'RAC CIS', 'FeBr₃ turns Br₂ into a strong electrophile; the ring attacks it and one Br replaces one H.',
   (1, 'NBS and light brominate benzylic or allylic C–H by radicals. Benzene has neither, so nothing useful happens.'),
   'Disconnect the ring C–Br bond: bromination of benzene.'),
  ('EAS', 'NADD ENOL', 'N', 'RAC SYN', 'AlCl₃ pulls Cl off the acid chloride to make an acylium ion. Br directs it ortho/para, and para wins because it is less crowded.',
   (0, 'That is a Friedel–Crafts alkylation: it adds an ethyl group, not an acetyl group.'),
   'Disconnect the ring–C(=O) bond: a Friedel–Crafts acylation. The precursor must already carry Br, an ortho/para director, to put the acyl group para.')],
 's_mbracid': [
  ('OX', 'EAS SN2', 'N', 'RAC INV', 'Hot KMnO₄ oxidizes a benzylic carbon that carries an H all the way to COOH, a meta director.',
   (0, 'Brominating toluene first puts Br ortho or para to CH₃, and it stays there after oxidation: you would get the para acid.'),
   'Disconnect the COOH: it came from oxidizing a CH₃ on the ring, so the precursor is toluene.'),
  ('EAS', 'EADD SN2', 'N', 'RAC SYN', 'COOH withdraws electrons and directs the incoming bromine meta.',
   (0, 'NBS and light substitute a benzylic C–H by radicals. Benzoic acid has none, and NBS can’t put Br on the ring.'),
   'Disconnect the ring C–Br bond: EAS bromination. Br is meta to COOH, so the COOH was already there to direct it.')],
 's_pbracid': [
  ('EAS', 'OX NADD', 'N', 'RAC CIS', 'CH₃ activates the ring and directs ortho/para; the para isomer is separated from the ortho one.',
   (2, 'With light, Br₂ brominates the benzylic CH₃ by radicals instead of the ring.'),
   'Disconnect the ring C–Br bond: bromination of toluene, where CH₃ directs para.'),
  ('OX', 'EAS RED', 'N', 'RAC INV', 'Hot KMnO₄ turns the benzylic CH₃ into COOH; the ring and its Br are untouched.',
   (0, 'PCC oxidizes alcohols. It does not touch a CH₃ group.'),
   'Disconnect the COOH: it came from a CH₃ oxidized by KMnO₄, so the precursor is 4-bromotoluene.')],
 's_propyl': [
  ('EAS', 'SN2 NADD', 'N', 'RAC CIS', 'The acylium ion can’t rearrange, so the three-carbon chain goes on straight, as a ketone.',
   (0, 'The propyl cation rearranges to the isopropyl cation by a hydride shift, so alkylation gives mostly isopropylbenzene.'),
   'Disconnect the ring–C(=O) bond: Friedel–Crafts acylation of benzene with propanoyl chloride.'),
  ('RED', 'OX EAS', 'N', 'RAC SYN', 'Clemmensen conditions reduce an aryl ketone’s C=O all the way to CH₂.',
   (0, 'NaBH₄ stops at the alcohol, 1-phenylpropan-1-ol. It can’t remove the oxygen.'),
   'A CH₂ next to the ring can come from a C=O: reduce the aryl ketone propiophenone.')],
 's_dibromo': [
  ('EAS', 'SN2 RED', 'N', 'RAC CIS', 'Sulfuric acid makes the nitronium ion, NO₂⁺, which the ring attacks.',
   (0, 'Putting Br on first would direct the second Br ortho and para, never meta.'),
   'Disconnect the ring C–NO₂ bond: nitration of benzene.'),
  ('EAS', 'EADD NADD', 'N', 'RAC SYN', 'NO₂ is a strong meta director, so Br goes meta.',
   (1, 'Fe and HCl reduce NO₂ to NH₂. Doing that now would make an ortho/para director too early.'),
   'Disconnect the ring C–Br bond: bromination of nitrobenzene, which goes meta.'),
  ('RED', 'OX SN2', 'N', 'RAC INV', 'Iron in acid reduces the nitro group to an amine; NaOH frees the amine from its salt.',
   (2, 'Nitrous acid reacts with an amine to make a diazonium salt, and there is no amine yet.'),
   'An aryl NH₂ usually comes from reducing an NO₂: the precursor is 1-bromo-3-nitrobenzene.'),
  ('DIAZ', 'EAS SN2', 'N', 'RAC INV', 'NaNO₂ and HCl turn ArNH₂ into ArN₂⁺; CuBr replaces the N₂ with Br (Sandmeyer), keeping the meta pattern.',
   (0, 'NH₂ strongly activates the ring, so Br₂ would add several Br ortho and para to it instead of replacing it.'),
   'A Br in a position no director explains often comes from a diazonium salt: Sandmeyer on 3-bromoaniline.')],
 's_aniline': [
  ('EAS', 'SN2 NAS', 'N', 'RAC CIS', 'Nitration is the reliable way to put a nitrogen on a benzene ring.',
   (1, 'Benzene has no leaving group, so the amide ion has nothing to substitute.'),
   'Disconnect the ring C–N bond: an aryl nitrogen goes on as NO₂, by nitration.'),
  ('RED', 'OX NAS', 'N', 'RAC INV', 'Fe and HCl reduce NO₂ to NH₃⁺; the basic workup gives the free amine.',
   (0, 'NaBH₄ reduces aldehydes and ketones. It leaves a nitro group alone.'),
   'Aniline’s NH₂ comes from reducing nitrobenzene.')],
 's_cishex': [
  ('SN2', 'EAS NADD', 'N', 'CIS RAC', 'NaNH₂ removes the terminal alkyne H; the acetylide ion then does SN2 on the primary bromide.',
   (0, 'A neutral alkyne is a poor nucleophile. It must be deprotonated first.'),
   'Disconnect a C–C bond next to the triple bond: an acetylide ion plus an ethyl halide.'),
  ('RED', 'OX EAS', 'CIS', 'TRANS RAC', 'Lindlar’s catalyst adds both H atoms to one face of the alkyne and stops at the alkene: a cis alkene.',
   (0, 'A dissolving-metal reduction gives the trans alkene.'),
   'A cis alkene comes from an alkyne by Lindlar hydrogenation: the precursor is 3-hexyne.')],
 's_hexyne': [
  ('EADD', 'SN2 EAS', 'RAC', 'CIS INV', 'Br₂ adds across the C=C through a bromonium ion. C2 becomes a stereocenter, formed as both enantiomers.',
   (0, 'HBr adds only one Br (Markovnikov), giving 2-bromohexane, which can’t eliminate twice to an alkyne.'),
   'A triple bond can come from two eliminations of a vicinal dibromide, made by adding Br₂ to the alkene.'),
  ('ELIM', 'SN2 NAS', 'N', 'CIS RAC', 'Two E2 eliminations make the triple bond. The third equivalent of NH₂⁻ deprotonates the terminal alkyne, and water gives the H back.',
   (0, 'One equivalent of base removes only one HBr, stopping at a vinyl bromide.'),
   'Undo the double elimination: the precursor is the vicinal dibromide.')],
 's_mecyclohexanone': [
  ('EADD', 'SN2 NAS', 'SYN', 'ANTI N', 'BH₃ adds H and B to the same face, with B on the less substituted carbon; oxidation swaps B for OH. The product is trans-2-methylcyclohexanol, racemic.',
   (0, 'Acid-catalyzed hydration is Markovnikov: OH lands on the carbon bearing CH₃, a tertiary alcohol that can’t be oxidized to a ketone.'),
   'The OH sits on the less substituted carbon of the old C=C: anti-Markovnikov hydration (hydroboration) of 1-methylcyclohexene.'),
  ('OX', 'RED EADD', 'N', 'SYN CIS', 'PCC oxidizes a secondary alcohol to a ketone; the C–OH stereocenter becomes a flat C=O.',
   (1, 'Cold, dilute KMnO₄ makes diols from alkenes, and there is no alkene left.'),
   'A ketone comes from oxidizing the secondary alcohol at the same carbon.')],
 's_hexanal': [
  ('EADD', 'SN2 NAS', 'N', 'RAC INV', 'Hydroboration puts OH on the terminal carbon (anti-Markovnikov), giving a primary alcohol with no stereocenter.',
   (0, 'Acid-catalyzed hydration follows Markovnikov’s rule and gives 2-hexanol.'),
   'A primary alcohol at the end of a chain comes from anti-Markovnikov hydration of a terminal alkene.'),
  ('OX', 'RED NADD', 'N', 'RAC INV', 'PCC in dry CH₂Cl₂ oxidizes a primary alcohol only as far as the aldehyde.',
   (0, 'Chromic acid in water goes on to the carboxylic acid.'),
   'An aldehyde comes from a primary alcohol and a mild oxidant: 1-hexanol.')],
 's_hexanone': [
  ('EADD', 'SN2 NAS', 'RAC', 'N CIS', 'Oxymercuration puts OH on the more substituted carbon (Markovnikov) without rearrangement. C2 becomes a stereocenter, formed racemic.',
   (0, 'Hydroboration is anti-Markovnikov: it gives 1-hexanol, which oxidizes to an aldehyde, not a ketone.'),
   'A methyl ketone comes from a secondary alcohol at C2, which comes from Markovnikov hydration of 1-hexene.'),
  ('OX', 'RED ELIM', 'N', 'RAC SYN', 'Chromic acid oxidizes a secondary alcohol to a ketone, and a ketone goes no further.',
   (0, 'NaBH₄ reduces. This alcohol needs to be oxidized.'),
   'Oxidize the secondary alcohol at the same carbon: 2-hexanol.')],
 's_cyacid': [
  ('RED', 'EAS ELIM', 'N', 'RAC INV', 'NaBH₄ delivers hydride to the C=O. Cyclohexanol has no stereocenter.',
   (0, 'A Grignard would add a methyl group and give a tertiary alcohol.'),
   'An alkyl bromide comes from an alcohol, and this alcohol from reducing the ketone.'),
  ('SN2', 'EAS EADD', 'N', 'RAC CIS', 'PBr₃ turns OH into a good leaving group, and bromide displaces it by SN2.',
   (0, 'OH⁻ is a poor leaving group; bromide alone can’t displace it.'),
   'An alkyl bromide comes from the alcohol at the same carbon, with PBr₃.'),
  ('NADD', 'EAS SN2', 'N', 'RAC INV', 'Mg makes the Grignard reagent, whose carbon adds to CO₂; acid workup gives a carboxylic acid with one more carbon.',
   (1, 'KMnO₄ oxidizes. It can’t add a carbon.'),
   'Disconnect the ring–COOH bond: an acid with one more carbon comes from a Grignard reagent plus CO₂.')],
 's_phacetic': [
  ('SN2', 'EAS EADD', 'N', 'RAC INV', 'PBr₃ converts the primary benzylic OH into Br.',
   (0, 'Br₂ and FeBr₃ brominate the ring, not the CH₂OH.'),
   'The CH₂–Br comes from the CH₂–OH, with PBr₃.'),
  ('SN2', 'NAS EAS', 'N', 'RAC INV', 'Cyanide displaces bromide from the primary benzylic carbon by SN2, adding one carbon.',
   (1, 'Sandmeyer cyanation needs an aryl diazonium salt, and there isn’t one.'),
   'Disconnect the CH₂–CN bond: cyanide plus benzyl bromide, by SN2.'),
  ('HYD', 'EAS SN2', 'N', 'RAC INV', 'Hot aqueous acid hydrolyzes the nitrile, through the amide, to the carboxylic acid.',
   (2, 'LiAlH₄ reduces a nitrile to a primary amine.'),
   'A CH₂COOH can come from a CH₂C≡N by hydrolysis.')],
 's_methylstyrene': [
  ('NADD', 'RED EAS', 'N', 'RAC INV', 'The methyl carbanion adds to the C=O. The product has two methyls on the carbinol carbon, so no stereocenter.',
   (0, 'NaBH₄ adds H, not CH₃, giving 1-phenylethanol.'),
   'The C=C was a tertiary alcohol before; disconnect one CH₃ from it: a Grignard addition to acetophenone.'),
  ('ELIM', 'SN2 OX', 'N', 'CIS RAC', 'Acid protonates the OH, water leaves to give a tertiary benzylic carbocation, and E1 loses a proton.',
   (0, 'Hydroxide is a poor leaving group. Without acid, a base can’t dehydrate the alcohol.'),
   'An alkene comes from dehydrating an alcohol on one of its carbons: the tertiary alcohol.')],
 's_mecyclohexene': [
  ('NADD', 'RED EAS', 'N', 'RAC INV', 'CH₃MgBr adds to the ketone to make 1-methylcyclohexanol, which has no stereocenter.',
   (0, 'A Wittig reaction gives methylenecyclohexane, with the C=C outside the ring.'),
   'The ring alkene with a CH₃ comes from 1-methylcyclohexanol, made by adding CH₃MgBr to the ketone.'),
  ('ELIM', 'SN2 OX', 'N', 'RAC INV', 'E1 dehydration gives the more substituted (Zaitsev) alkene, inside the ring.',
   (0, 'A base can’t remove OH⁻. The alcohol must first be protonated by acid.'),
   'Dehydrate the tertiary alcohol: the more substituted alkene forms.')],
 's_hexanone2': [
  ('ENOL', 'NADD EAS', 'RAC', 'CIS SYN', 'Ethoxide removes the acidic H between the two C=O groups; the enolate does SN2 on the primary bromide. The α-carbon becomes a stereocenter, formed racemic.',
   (0, 'A Grignard is destroyed by the acidic α-H or attacks a C=O. It can’t alkylate the α-carbon.'),
   'Disconnect the α-carbon–propyl bond: the acetoacetic ester enolate plus 1-bromopropane.'),
  ('DECARB', 'EAS SN2', 'N', 'RAC INV', 'Acid hydrolyzes the ester to a β-keto acid, which loses CO₂ on heating through a cyclic transition state.',
   (1, 'Ethoxide only makes the enolate again. It doesn’t remove the ester.'),
   'A methyl ketone CH₃CO–CH₂R comes from an acetoacetic ester after hydrolysis and decarboxylation.')],
 's_phenylethanol': [
  ('EAS', 'NADD SN2', 'N', 'RAC CIS', 'Friedel–Crafts acylation puts CH₃CO on the ring and stops after one, because the ketone deactivates the ring.',
   (0, 'Alkylation adds an ethyl group, which has no C=O to reduce later.'),
   'Disconnect the ring–C bond: Friedel–Crafts acylation of benzene gives acetophenone.'),
  ('RED', 'EAS ELIM', 'RAC', 'N INV', 'Hydride adds to either face of the flat C=O, so the new stereocenter forms as a racemic mixture.',
   (0, 'Clemmensen reduction removes the oxygen entirely, giving ethylbenzene.'),
   'A secondary alcohol comes from reducing the ketone at the same carbon: acetophenone.')],
 's_diol': [
  ('ELIM', 'SN2 OX', 'N', 'RAC INV', 'Concentrated acid and heat dehydrate the alcohol (E1) to cyclohexene.',
   (1, 'PCC oxidizes the alcohol to cyclohexanone.'),
   'A 1,2-diol comes from an alkene, and this alkene from dehydrating the alcohol.'),
  ('OX', 'EAS SN2', 'SYN', 'ANTI INV', 'OsO₄ adds both oxygens to the same face through a cyclic osmate ester: syn addition gives the cis (meso) diol.',
   (0, 'Epoxidation and then ring opening add the two OH groups anti, giving the trans diol.'),
   'A cis 1,2-diol comes from syn dihydroxylation of cyclohexene.')],
 's_ether': [
  ('AB', 'NADD EAS', 'N', 'RAC INV', 'Hydride removes the O–H proton (H₂ bubbles off), giving tert-butoxide, a good nucleophile.',
   (0, 'The neutral alcohol is a poor nucleophile. Deprotonate it first.'),
   'The alkoxide nucleophile comes from deprotonating the alcohol with NaH.'),
  ('SN2', 'EAS NADD', 'N', 'RAC INV', 'The bulky alkoxide attacks unhindered CH₃I by SN2. CH₃I has no β-H, so elimination can’t compete.',
   (0, 'With a tertiary halide an alkoxide acts as a base: E2 gives 2-methylpropene.'),
   'Disconnect the O–CH₃ bond, not the O–tert-butyl bond: SN2 needs the unhindered methyl halide.')],
 's_amine': [
  ('NADD', 'EAS ELIM', 'RAC', 'N CIS', 'The amine and the ketone form an iminium ion, which NaBH₃CN reduces. The new stereocenter forms racemic.',
   (1, 'NaBH₄ first makes the alcohol, and an amine can’t displace an OH.'),
   'Disconnect the C–N bond: reductive amination of the ketone with methylamine.')],
 's_da': [
  ('PERI', 'EAS SN2', 'RAC', 'N INV', 'Butadiene and the electron-poor alkene form a six-membered ring in one concerted step. The ester carbon becomes a stereocenter, formed racemic.',
   (0, 'That is a Claisen setup for an ester; it doesn’t build a ring from a diene.'),
   'A cyclohexene is the signature of a Diels–Alder: split it into a diene and a dienophile (methyl acrylate).'),
  ('RED', 'OX EAS', 'N', 'CIS RAC', 'H₂ on palladium adds to the ring C=C. The ester is not touched.',
   (1, 'LiAlH₄ would reduce the ester to an alcohol and leave the C=C.'),
   'A cyclohexane ring comes from a cyclohexene by hydrogenation.')],
 's_mbrno2': [
  ('EAS', 'SN2 NADD', 'N', 'RAC CIS', 'Nitrate first, so a meta director is in place.',
   (0, 'Bromine first would direct the nitro group ortho and para.'),
   'Br is meta to NO₂, and only NO₂ directs meta, so it went on first: nitration of benzene.'),
  ('EAS', 'EADD SN2', 'N', 'RAC SYN', 'The nitro group deactivates the ring and directs Br meta; FeBr₃ and some heat are needed.',
   (0, 'Without a Lewis acid, Br₂ can’t attack an aromatic ring, least of all a deactivated one.'),
   'Disconnect the ring C–Br bond: bromination of nitrobenzene goes meta.')],
 's_pbrno2': [
  ('EAS', 'SN2 NADD', 'N', 'RAC CIS', 'Bromine first: it is an ortho/para director.',
   (0, 'Nitro first would direct Br meta.'),
   'Br and NO₂ are para. Br directs para and NO₂ doesn’t, so Br went on first.'),
  ('EAS', 'DIAZ SN2', 'N', 'RAC SYN', 'Br directs ortho/para; the para isomer is the major one and is separated from the ortho.',
   (0, 'Nitrous acid makes diazonium salts from aryl amines. It doesn’t nitrate a ring.'),
   'Disconnect the ring C–NO₂ bond: nitration of bromobenzene, para to Br.')],
 's_mnba': [
  ('OX', 'EAS RED', 'N', 'RAC INV', 'Oxidize first, so the ring carries COOH, a meta director.',
   (0, 'Nitrating toluene first puts NO₂ ortho or para to CH₃.'),
   'The COOH came from a CH₃: oxidation of toluene.'),
  ('EAS', 'DIAZ RED', 'N', 'RAC INV', 'COOH deactivates the ring and directs NO₂ meta; heat helps the slow reaction.',
   (0, 'NaNO₂ and HCl react with aryl amines, and there is none here.'),
   'NO₂ meta to COOH: nitration of benzoic acid.')],
 's_pnba': [
  ('EAS', 'OX SN2', 'N', 'RAC CIS', 'CH₃ directs ortho/para, so nitrating toluene first gives the para isomer (separated from the ortho).',
   (0, 'Oxidizing first makes COOH, which would direct NO₂ meta.'),
   'NO₂ para to the carbon means CH₃ was still there to direct it: nitration of toluene.'),
  ('OX', 'RED EAS', 'N', 'RAC INV', 'Hot KMnO₄ oxidizes the benzylic CH₃ to COOH; NO₂ is unchanged.',
   (2, 'Fe and HCl reduce NO₂ to NH₂ and leave the CH₃ alone.'),
   'COOH from CH₃, by KMnO₄: the precursor is 4-nitrotoluene.')],
 's_propylbz': [
  ('EAS', 'SN2 NADD', 'N', 'RAC CIS', 'The acylium ion can’t rearrange, so the three-carbon chain goes on straight, as a ketone.',
   (0, 'The propyl cation rearranges to the isopropyl cation by a hydride shift, so alkylation gives mostly isopropylbenzene.'),
   'Disconnect the ring–C(=O) bond: Friedel–Crafts acylation with propanoyl chloride.'),
  ('RED', 'OX EAS', 'N', 'RAC SYN', 'Zn(Hg) and HCl reduce the ketone C=O to CH₂.',
   (2, 'Hot KMnO₄ oxidizes the side chain back to benzoic acid.'),
   'A CH₂ next to the ring comes from a ketone C=O by Clemmensen reduction.')],
 's_protect': [
  ('NADD', 'EAS SN2', 'N', 'RAC INV', 'Ethylene glycol and acid turn the more reactive ketone into a cyclic acetal; removing water drives it to completion.',
   (2, 'Unprotected, the ketone would react with the Grignard reagent first.'),
   'A ketone survives a Grignard only if it was protected: the precursor of this acetal is the keto ester.'),
  ('NAS', 'EAS ELIM', 'N', 'RAC INV', 'Two CH₃MgBr add to the ester: substitution gives a ketone, which adds a second CH₃. The acetal doesn’t react with bases or nucleophiles.',
   (0, 'LiAlH₄ reduces the ester to a primary alcohol and adds no carbons.'),
   'A tertiary alcohol with two identical CH₃ groups comes from an ester plus two CH₃MgBr.'),
  ('HYD', 'SN2 EAS', 'N', 'RAC INV', 'Aqueous acid hydrolyzes the acetal back to the ketone.',
   (0, 'Acetals are stable to base; they come off only in aqueous acid.'),
   'Unmask the ketone from its acetal with aqueous acid.')],
 's_benzylamine': [
  ('NAS', 'EAS SN2', 'N', 'RAC INV', 'SOCl₂ turns the acid into the acid chloride, an activated acyl compound.',
   (0, 'An acid and NH₃ only make an ammonium carboxylate salt.'),
   'An amide is best made from an acid chloride, which comes from the acid and SOCl₂.'),
  ('NAS', 'SN2 EADD', 'N', 'RAC INV', 'NH₃ attacks the acid chloride and chloride leaves; the second NH₃ takes up the HCl.',
   (1, 'That is the Hofmann rearrangement, which works on amides and loses a carbon.'),
   'Disconnect the amide C–N bond: the acid chloride plus ammonia.'),
  ('RED', 'OX NAS', 'N', 'RAC INV', 'LiAlH₄ reduces an amide’s C=O all the way to CH₂, keeping the nitrogen.',
   (1, 'A Hofmann rearrangement loses the carbonyl carbon and gives aniline.'),
   'A CH₂–NH₂ next to the ring can come from reducing the amide benzamide.')],
 's_benzylketone': [
  ('SN2', 'EAS NAS', 'N', 'RAC INV', 'Cyanide displaces bromide from the benzylic CH₂ by SN2.',
   (2, 'The amide ion is a strong base, not a carbon nucleophile; it adds no carbon.'),
   'The ketone carbon came from a nitrile carbon, and the nitrile from benzyl bromide plus cyanide.'),
  ('NADD', 'SN2 EAS', 'N', 'RAC INV', 'The Grignard adds once to the C≡N to give an imine salt, which aqueous acid hydrolyzes to the ketone.',
   (2, 'Hydrolysis alone gives phenylacetic acid and adds no CH₃.'),
   'Disconnect the CH₃–C(=O) bond: a Grignard adds to a nitrile, and hydrolysis gives the ketone.')],
 's_hexanal2': [
  ('NAS', 'EAS SN2', 'N', 'RAC INV', 'SOCl₂ converts the acid to the acid chloride, which a mild hydride can reduce partway.',
   (0, 'NaBH₄ doesn’t reduce carboxylic acids.'),
   'An aldehyde can come from an acid chloride and a mild hydride, and the acid chloride from the acid.'),
  ('RED', 'OX EAS', 'N', 'RAC INV', 'The bulky, mild hydride reduces the acid chloride once and stops at the aldehyde at low temperature.',
   (0, 'LiAlH₄ reduces twice, all the way to 1-hexanol.'),
   'Reduce the acid chloride partway: hexanoyl chloride.')],
 's_cumyl': [
  ('NAS', 'EAS SN2', 'N', 'RAC INV', 'Fischer esterification: acid-catalyzed substitution of the acid’s OH by methanol.',
   (0, 'A Grignard just deprotonates a carboxylic acid, and the carboxylate doesn’t react further.'),
   'A tertiary alcohol with two identical groups comes from an ester, and the ester from the acid by Fischer esterification.'),
  ('NAS', 'EAS ELIM', 'N', 'RAC INV', 'The first CH₃ replaces OCH₃ to give acetophenone, which is more reactive than the ester and adds a second CH₃.',
   (1, 'The ketone made by the first addition reacts faster than the ester, so one equivalent gives a mixture, not a clean ketone.'),
   'Two identical CH₃ groups on the carbinol carbon: an ester plus two CH₃MgBr.')],
 's_hexanoic': [
  ('ENOL', 'NADD EAS', 'N', 'RAC INV', 'Ethoxide removes the acidic H between the two esters; the enolate does SN2 on 1-bromobutane. The two ester groups are the same, so no stereocenter forms.',
   (0, 'A Grignard can’t alkylate the α-carbon. It attacks the esters or is protonated.'),
   'Disconnect the α-carbon–butyl bond: the malonate enolate plus 1-bromobutane.'),
  ('DECARB', 'EAS SN2', 'N', 'RAC INV', 'Acid hydrolyzes both esters, and the substituted malonic acid loses CO₂ on heating.',
   (1, 'Ethoxide only makes the enolate. It doesn’t hydrolyze or decarboxylate.'),
   'An acid R–CH₂–COOH comes from a substituted malonic ester after hydrolysis and decarboxylation.')],
 's_methylcyclohexanone3': [
  ('CONJ', 'NADD EAS', 'RAC', 'N SYN', 'The cuprate adds CH₃ to the β-carbon (1,4), and the enolate is protonated on workup. C3 becomes a stereocenter, formed racemic.',
   (0, 'A Grignard adds mostly 1,2, to the C=O carbon, giving a tertiary allylic alcohol.'),
   'A group β to a ketone comes from conjugate addition to the enone.')],
 's_octalone': [
  ('CONJ', 'EAS NAS', 'RAC', 'N CIS', 'The ketone’s enolate adds to the β-carbon of methyl vinyl ketone (a Michael addition), making a 1,5-diketone. The ring α-carbon becomes a stereocenter, formed racemic.',
   (1, 'No enolate forms without a base, and an allyl group would give the wrong chain.'),
   'Undo the aldol ring closure to a 1,5-diketone, then disconnect the Michael bond: cyclohexanone plus methyl vinyl ketone.'),
  ('ENOL', 'SN2 EAS', 'N', 'SYN INV', 'Hydroxide forms the enolate of the methyl ketone, which attacks the ring C=O (an intramolecular aldol); dehydration gives the conjugated enone. The ring-fusion stereocenter was already there.',
   (0, 'NaBH₄ would reduce the ketones instead of closing the ring.'),
   'A cyclohexenone fused to a ring is a Robinson product: undo the aldol condensation to the 1,5-diketone.')],
 's_acetone': [
  ('ENOL', 'EAS SN2', 'N', 'RAC INV', 'Ethoxide forms the ester enolate, which attacks a second ester; loss of ethoxide gives the β-keto ester (a Claisen condensation).',
   (0, 'Hydroxide hydrolyzes the ester to acetate (saponification) instead.'),
   'A methyl ketone from an ester: undo the decarboxylation to a β-keto ester, then undo the Claisen.'),
  ('DECARB', 'EAS SN2', 'N', 'RAC INV', 'Hydrolysis gives acetoacetic acid, which loses CO₂ on heating to give acetone.',
   (1, 'That would alkylate the α-carbon and make a different ketone.'),
   'Acetone is ethyl acetoacetate after hydrolysis and decarboxylation.')],
 's_methylcyclopentanone': [
  ('ENOL', 'NADD EAS', 'RAC', 'SYN CIS', 'An intramolecular Claisen (Dieckmann): the enolate of one ester attacks the other, closing a five-membered ring. The ring α-carbon becomes a stereocenter, formed racemic.',
   (0, 'Hydroxide would saponify both esters.'),
   'A 2-substituted cyclopentanone is a Dieckmann product after alkylation and decarboxylation: undo to the cyclic β-keto ester, then to diethyl adipate.'),
  ('ENOL', 'NADD EAS', 'RAC', 'SYN CIS', 'Ethoxide removes the H between the two C=O groups, and the enolate does SN2 on CH₃I. The α-carbon becomes a quaternary stereocenter, formed racemic.',
   (2, 'A cuprate does conjugate addition to enones, and there is no enone here.'),
   'Disconnect the α-carbon–CH₃ bond: the β-keto ester enolate plus CH₃I.'),
  ('DECARB', 'EAS SN2', 'RAC', 'INV SYN', 'Acid hydrolyzes the ester; the β-keto acid loses CO₂, and the enol tautomerizes, so C2 ends up racemic.',
   (2, 'Clemmensen reduction would remove the ketone oxygen.'),
   'Undo the decarboxylation: the β-keto ester with the methyl already in place.')],
 's_butene': [
  ('SN2', 'EAS NADD', 'N', 'CIS SYN', 'The nitrogen does SN2 on CH₃I three times, giving the quaternary ammonium iodide, whose NMe₃ can leave.',
   (0, 'That makes an amide, whose nitrogen can’t leave.'),
   'A Hofmann alkene comes from a quaternary ammonium salt, made by exhaustive methylation of the amine.'),
  ('ELIM', 'SN2 EAS', 'N', 'CIS TRANS', 'Ag₂O swaps iodide for hydroxide. On heating, E2 removes an H from the least hindered β-carbon (Hofmann rule), giving the terminal alkene.',
   (1, 'H₂ and Pd reduce C=C bonds; there is none, and nothing would leave.'),
   'The less substituted alkene points to a Hofmann elimination from the ammonium salt.')],
 's_phenethylamine': [
  ('SN2', 'NAS EAS', 'N', 'RAC INV', 'Cyanide displaces bromide. The nitrile carbon will become the CH₂ next to NH₂.',
   (0, 'NH₃ gives benzylamine (and overalkylates), without the extra carbon.'),
   'The CH₂–NH₂ came from a nitrile, which came from benzyl bromide plus cyanide.'),
  ('RED', 'OX NAS', 'N', 'RAC INV', 'LiAlH₄ adds two hydrides to the C≡N, and water gives the primary amine CH₂NH₂.',
   (2, 'DIBAL-H stops at the imine, which hydrolyzes to an aldehyde.'),
   'A CH₂NH₂ comes from reducing a nitrile with LiAlH₄.')],
 's_methylbenzylamine': [
  ('NAS', 'EAS SN2', 'N', 'RAC INV', 'SOCl₂ converts the acid into benzoyl chloride.',
   (2, 'An acid plus an amine at room temperature only gives a salt.'),
   'The amide comes from an acid chloride, made from the acid with SOCl₂.'),
  ('NAS', 'SN2 EADD', 'N', 'RAC INV', 'Methylamine attacks the acid chloride; the second equivalent takes up the HCl.',
   (0, 'CH₃I and the acid chloride are both electrophiles, so nothing joins them.'),
   'Disconnect the amide C–N bond: benzoyl chloride plus methylamine.'),
  ('RED', 'OX NAS', 'N', 'RAC INV', 'LiAlH₄ reduces the amide C=O to CH₂, giving the secondary amine.',
   (2, 'The Hofmann rearrangement needs a primary amide (an NH₂ on the C=O).'),
   'A secondary amine CH₂–NHCH₃ can come from reducing an N-methyl amide.')],
 # Orgo 2 final routes (Dec 2026)
 's_mbromophenol': [
  ('EAS', 'SN2 NAS', 'N', 'RAC CIS', 'Sulfuric acid makes NO₂⁺ from nitric acid, and the ring attacks it.',
   (0, 'Br directs ortho and para, so the next group could not go meta to it.'),
   'Disconnect the ring C–N bond: nitration of benzene.'),
  ('EAS', 'EADD SN2', 'N', 'RAC SYN', 'NO₂ is a meta director, so Br goes meta.',
   (0, 'NBS with light reacts at benzylic C–H bonds, and nitrobenzene has none.'),
   'Disconnect the ring C–Br bond. The precursor needs a meta director, and NO₂ is one that can become OH later.'),
  ('RED', 'OX SN2', 'N', 'RAC INV', 'Iron in acid reduces NO₂ to NH₂ and leaves the C–Br bond alone. NaOH frees the amine from its salt.',
   (0, 'NaBH₄ on its own does not reduce a nitro group to an amine.'),
   'An aryl NH₂ comes from an NO₂: the precursor is 1-bromo-3-nitrobenzene.'),
  ('DIAZ', 'EAS ENOL', 'N', 'RAC INV', 'The diazonium salt loses N₂ in hot water, and water takes its place.',
   (1, 'H₃PO₂ replaces N₂ with H, and it needs the diazonium salt first. It would remove the group and not give OH.'),
   'A phenol OH meta to Br was probably an NH₂: diazotize 3-bromoaniline and heat it in water.')],
 's_tribromo': [
  ('EAS', 'SN2 EADD', 'N', 'RAC ANTI', 'NH₂ activates the ring so strongly that Br goes on at both ortho positions and at para, with no Lewis acid.',
   (0, 'NBS with light reacts at benzylic C–H bonds, and aniline has none.'),
   'Add NH₂ back to the ring: 2,4,6-tribromoaniline is easy to make, because NH₂ directs to all three positions.'),
  ('DIAZ', 'EAS NAS', 'N', 'RAC INV', 'Nitrous acid turns NH₂ into N₂⁺, the best leaving group there is.',
   (0, 'Nitration adds a new NO₂ group. It does not change the NH₂ into a leaving group.'),
   'The carbon that will end up with H once held N₂⁺.'),
  ('DIAZ', 'EAS RED', 'N', 'RAC INV', 'H₃PO₂ replaces N₂ with H.',
   (0, 'Hot water puts OH where N₂ was, and gives a phenol.'),
   'A pattern with no director to explain it suggests a group that was removed: NH₂, through the diazonium salt.')],
 's_alagly': [
  ('NAS', 'SN2 NADD', 'N', 'RAC INV', 'The amine attacks Boc₂O and becomes a carbamate, which is no longer nucleophilic.',
   (0, 'That makes the methyl ester of alanine. It blocks the acid, and the acid is the end that has to react next.'),
   'Alanine must react at its acid only, so block its amine: Boc-alanine comes from alanine.'),
  ('NAS', 'SN2 CONJ', 'N', 'RAC INV', 'DCC turns the free acid into an activated ester, and the free amine of glycine methyl ester attacks it.',
   (0, 'Free glycine still has its own acid. DCC would activate that one too and give a mixture.'),
   'Disconnect the amide C–N bond: the acid of Boc-alanine and the amine of glycine methyl ester.'),
  ('HYD', 'NADD RED', 'N', 'RAC INV', 'Hydroxide attacks the ester, the most reactive C=O in the molecule. The amide and the carbamate survive cold base.',
   (0, 'H₂ and Pd/C remove benzyl groups. A methyl ester has none.'),
   'Unmask the acid: it was a methyl ester during the coupling.'),
  ('HYD', 'NADD SN2', 'N', 'RAC INV', 'Strong acid cleaves the Boc group. The tert-butyl cation and CO₂ leave, and the amine is free.',
   (0, 'Piperidine removes Fmoc. Boc is stable to base.'),
   'Unmask the amine: it was a Boc carbamate during the coupling.')],
 's_phpentanone': [
  ('ENOL', 'CONJ SN2', 'TRANS', 'CIS SYN', 'Acetone forms the enolate and attacks benzaldehyde, which has no α-hydrogen. Loss of water gives a C=C conjugated with both the ring and the C=O.',
   (0, 'CH₃MgBr adds to the aldehyde and gives 1-phenylethanol, with no ketone in the chain.'),
   'A C=C next to a C=O is an aldol product. Cut the C=C: benzaldehyde and acetone.'),
  ('CONJ', 'NADD EADD', 'RAC', 'N CIS', 'The cuprate adds CH₃ to the β-carbon, and acid protonates the enolate.',
   (0, 'CH₃Li attacks the C=O carbon and gives a tertiary allylic alcohol.'),
   'A new group on the β-carbon of a ketone suggests conjugate addition: take off the CH₃ and put back the C=C.')],
}

# Open retrosynthesis. Each route: start SMILES, then steps (accepted cards, intermediate SMILES, its name, partner note).
# Cards are reagent names exactly as in data/reagents.json. A constraint is either a carbon limit or a fixed start.
GRIG, PCC, JONES = 'RMgBr (Grignard), then H₃O⁺', 'PCC in CH₂Cl₂', 'Na₂Cr₂O₇ or CrO₃ in H₂SO₄ (Jones)'
ACYL, NITR, BROM = 'RCOCl, AlCl₃ (Friedel–Crafts acylation)', 'HNO₃, H₂SO₄', 'Br₂, FeBr₃ with benzene'
OXAR = 'KMnO₄, hot (or H₂CrO₄) on an alkylbenzene'
ALK, HYDR = 'NaNH₂, then a methyl or 1° alkyl halide', 'H₂O, H₂SO₄, HgSO₄ with an alkyne'
R = [
 dict(id='ro_hexanone3', ch=19, target='CCCC(=O)CC', tname='hexan-3-one', maxC=4,
      constraint='Every starting material has 4 carbons or fewer.',
      starts=[('C#CCC', 'but-1-yne'), ('CCCC=O', 'butanal'), ('CCC=O', 'propanal'), ('CCCCO', 'butan-1-ol')],
      cards=[ALK, HYDR, GRIG, PCC, JONES, 'BH₃·THF, then H₂O₂, NaOH', "H₂, Lindlar's catalyst", 'NaBH₄ (in MeOH or EtOH)', 'Disiamylborane or 9-BBN, then H₂O₂, NaOH with a terminal alkyne'],
      routes=[('C#CCC', [([ALK], 'CCC#CCC', 'hex-3-yne', 'the halide is bromoethane'), ([HYDR], 'CCCC(=O)CC', 'hexan-3-one', 'the alkyne is symmetric, so only one ketone forms')]),
              ('CCCC=O', [([GRIG], 'CCCC(O)CC', 'hexan-3-ol', 'R is ethyl'), ([PCC, JONES], 'CCCC(=O)CC', 'hexan-3-one', '')]),
              ('CCC=O', [([GRIG], 'CCCC(O)CC', 'hexan-3-ol', 'R is propyl'), ([PCC, JONES], 'CCCC(=O)CC', 'hexan-3-one', '')])],
      why='Six carbons from pieces of four or fewer means making a C–C bond: either alkylate an acetylide and hydrate the alkyne, or add a Grignard to an aldehyde and oxidize the alcohol.'),
 dict(id='ro_butanone', ch=19, target='CCC(C)=O', tname='butan-2-one', maxC=2,
      constraint='Every starting material has 2 carbons or fewer.',
      starts=[('C#C', 'ethyne'), ('CC=O', 'acetaldehyde'), ('CCO', 'ethanol')],
      cards=[ALK, HYDR, GRIG, PCC, JONES, 'NaBH₄ (in MeOH or EtOH)', 'Concentrated H₂SO₄ or H₃PO₄, heat, with an alcohol', 'Disiamylborane or 9-BBN, then H₂O₂, NaOH with a terminal alkyne'],
      routes=[('C#C', [([ALK], 'C#CCC', 'but-1-yne', 'the halide is bromoethane'), ([HYDR], 'CCC(C)=O', 'butan-2-one', 'Markovnikov: the O goes to the inner carbon')]),
              ('CC=O', [([GRIG], 'CCC(C)O', 'butan-2-ol', 'R is ethyl'), ([PCC, JONES], 'CCC(C)=O', 'butan-2-one', '')])],
      why='Join two 2-carbon pieces. Markovnikov hydration of a terminal alkyne gives a methyl ketone; so does oxidizing the secondary alcohol from ethylmagnesium bromide and acetaldehyde.'),
 dict(id='ro_methylbutanol', ch=19, target='CCC(C)(C)O', tname='2-methylbutan-2-ol', maxC=4,
      constraint='Every starting material has 4 carbons or fewer.',
      starts=[('CC(C)=O', 'acetone'), ('CCC(C)=O', 'butan-2-one'), ('CCC=O', 'propanal'), ('CC(=O)OCC', 'ethyl acetate')],
      cards=[GRIG, 'NaBH₄ (in MeOH or EtOH)', 'LiAlH₄, then H₃O⁺ workup', 'H₂O, H₂SO₄ (catalytic) with an alkene', PCC, 'HC≡CNa (sodium acetylide), then H₃O⁺'],
      routes=[('CC(C)=O', [([GRIG], 'CCC(C)(C)O', '2-methylbutan-2-ol', 'R is ethyl')]),
              ('CCC(C)=O', [([GRIG], 'CCC(C)(C)O', '2-methylbutan-2-ol', 'R is methyl')])],
      why='A tertiary alcohol: disconnect any one of the three C–C bonds at the carbinol carbon, leaving a ketone and a Grignard reagent.'),
 dict(id='ro_mbracid', ch=18, target='OC(=O)c1cccc(Br)c1', tname='3-bromobenzoic acid', start='toluene',
      constraint='Start from toluene.',
      starts=[('Cc1ccccc1', 'toluene')],
      cards=[BROM, OXAR, NITR, 'NBS, light or heat (radical initiator)', PCC, 'Mg in dry ether with an alkyl or aryl halide'],
      routes=[('Cc1ccccc1', [([OXAR], 'OC(=O)c1ccccc1', 'benzoic acid', ''), ([BROM], 'OC(=O)c1cccc(Br)c1', '3-bromobenzoic acid', 'COOH directs meta')])],
      why='Br and COOH are meta, and only COOH directs meta: oxidize the CH₃ first, then brominate.'),
 dict(id='ro_pbracid', ch=18, target='OC(=O)c1ccc(Br)cc1', tname='4-bromobenzoic acid', start='toluene',
      constraint='Start from toluene.',
      starts=[('Cc1ccccc1', 'toluene')],
      cards=[BROM, OXAR, NITR, 'NBS, light or heat (radical initiator)', PCC, 'Mg in dry ether with an alkyl or aryl halide'],
      routes=[('Cc1ccccc1', [([BROM], 'Cc1ccc(Br)cc1', '4-bromotoluene', 'CH₃ directs ortho/para; take the para isomer'), ([OXAR], 'OC(=O)c1ccc(Br)cc1', '4-bromobenzoic acid', '')])],
      why='Br and COOH are para, so Br went on while the ortho/para-directing CH₃ was still there; oxidize afterward.'),
 dict(id='ro_propylbenzene', ch=18, target='CCCc1ccccc1', tname='propylbenzene', start='benzene',
      constraint='Start from benzene. Any reagent with 3 carbons or fewer may be added.',
      starts=[('c1ccccc1', 'benzene')],
      cards=[ACYL, 'R–Cl, AlCl₃ (Friedel–Crafts alkylation)', 'Zn(Hg), HCl (Clemmensen reduction)', 'H₂NNH₂, KOH, heat (Wolff–Kishner reduction)', 'NaBH₄ (in MeOH or EtOH)', BROM],
      routes=[('c1ccccc1', [([ACYL], 'CCC(=O)c1ccccc1', 'propiophenone', 'RCOCl is propanoyl chloride'),
                             (['Zn(Hg), HCl (Clemmensen reduction)', 'H₂NNH₂, KOH, heat (Wolff–Kishner reduction)'], 'CCCc1ccccc1', 'propylbenzene', '')])],
      why='Alkylating with a propyl chloride rearranges to isopropyl; acylation can’t rearrange, and the C=O is then reduced to CH₂.'),
 dict(id='ro_phenylethanol', ch=19, target='CC(O)c1ccccc1', tname='1-phenylethanol', start='benzene',
      constraint='Start from benzene. Any reagent with 2 carbons or fewer may be added.',
      starts=[('c1ccccc1', 'benzene')],
      cards=[ACYL, 'NaBH₄ (in MeOH or EtOH)', 'LiAlH₄, then H₃O⁺ workup', 'Zn(Hg), HCl (Clemmensen reduction)', 'R–Cl, AlCl₃ (Friedel–Crafts alkylation)', 'H₂O, H₂SO₄ (catalytic) with an alkene'],
      routes=[('c1ccccc1', [([ACYL], 'CC(=O)c1ccccc1', 'acetophenone', 'RCOCl is acetyl chloride'),
                             (['NaBH₄ (in MeOH or EtOH)', 'LiAlH₄, then H₃O⁺ workup'], 'CC(O)c1ccccc1', '1-phenylethanol', 'racemic')])],
      why='Put the two-carbon piece on as a ketone (acylation stops after one), then reduce the ketone to the secondary alcohol.'),
 dict(id='ro_butylamine', ch=22, target='CCCCN', tname='butan-1-amine', maxC=3,
      constraint='Every starting material has 3 carbons or fewer (cyanide counts as a reagent).',
      starts=[('CCCBr', '1-bromopropane'), ('CCC=O', 'propanal'), ('CCCN', 'propan-1-amine')],
      cards=['NaCN in DMSO with an alkyl halide', 'LiAlH₄ with a nitrile or amide, then H₂O', 'H₃O⁺, heat, with a nitrile', 'Potassium phthalimide, R–X, then H₂NNH₂ (Gabriel synthesis)', 'NaBH₃CN (or NaBH(OAc)₃) with an amine and a carbonyl', 'PBr₃'],
      routes=[('CCCBr', [(['NaCN in DMSO with an alkyl halide'], 'CCCC#N', 'butanenitrile', ''), (['LiAlH₄ with a nitrile or amide, then H₂O'], 'CCCCN', 'butan-1-amine', '')])],
      why='The amine has four carbons and the pieces only three, so a carbon must be added: cyanide adds it to the halide, and reducing the nitrile gives CH₂NH₂.'),
]


def key(smiles, cache={}):
    if smiles in cache: return cache[smiles]
    err = None
    for attempt in range(4):
        try:
            req = urllib.request.Request(PC + urllib.parse.quote(smiles), headers={'User-Agent': 'study-site-build/1.0'})
            with urllib.request.urlopen(req, timeout=30) as r:
                k = json.load(r)['PropertyTable']['Properties'][0]['InChIKey']
                cache[smiles] = k; time.sleep(0.25); return k
        except Exception as e:
            err = e; time.sleep(1.5 * (attempt + 1))
    sys.exit(f'No InChIKey for {smiles}: {err}')


def carbons(smiles):
    return len(re.findall(r'C(?!l)|c', smiles))


def main():
    rx = json.loads((ROOT / 'data' / 'reactions.json').read_text(encoding='utf-8'))
    cards = {r['r'] for r in json.loads((ROOT / 'data' / 'reagents.json').read_text(encoding='utf-8'))}
    steps = {}
    for s in rx['synth']:
        rows = D.get(s['id'])
        assert rows and len(rows) == len(s['steps']), f'{s["id"]}: needs one row per step'
        out = []
        for st, (f, fd, so, sd, why, (fi, fr), disc) in zip(s['steps'], rows):
            fd, sd = fd.split(), sd.split()
            assert f in FAMS and len(fd) == 2 and f not in fd and all(x in FAMS for x in fd), (s['id'], f, fd)
            assert so in STEREO and len(sd) == 2 and so not in sd and all(x in STEREO for x in sd), (s['id'], so, sd)
            out.append({'f': f, 'fd': fd, 's': so, 'sd': sd, 'why': why, 'fail': [st['wrong'][fi], fr], 'disc': disc})
        steps[s['id']] = out
    extra = set(D) - {s['id'] for s in rx['synth']}
    assert not extra, f'rows for unknown syntheses: {extra}'
    retro = []
    for p in R:
        assert all(c in cards for c in p['cards']), (p['id'], [c for c in p['cards'] if c not in cards])
        tk = key(p['target'])
        routes = []
        for start, sts in p['routes']:
            assert start in [s for s, _ in p['starts']], (p['id'], start)
            assert sts[-1][1] == p['target'], (p['id'], 'route does not end at the target')
            rs = []
            for cs, mid, mname, note in sts:
                assert all(c in p['cards'] for c in cs), (p['id'], cs)
                rs.append({'cards': cs, 'mid': mid, 'mname': mname, 'key': key(mid)[:14], **({'note': note} if note else {})})
            routes.append({'start': start, 'steps': rs})
        starts = [{'smi': s, 'name': n, 'key': key(s)[:14], 'c': carbons(s)} for s, n in p['starts']]
        if 'maxC' in p: assert all(s['c'] <= p['maxC'] for s in starts), p['id']
        retro.append({'id': p['id'], 'ch': p['ch'], 'target': p['target'], 'tname': p['tname'], 'tkey': tk[:14], 'constraint': p['constraint'],
                      **({'maxC': p['maxC']} if 'maxC' in p else {'from': p['start']}), 'starts': starts, 'cards': p['cards'], 'routes': routes, 'why': p['why']})
    data = {'fams': {k: {'label': v[0], 'mech': v[1]} for k, v in FAMS.items()}, 'stereo': STEREO, 'steps': steps, 'retro': retro}
    (ROOT / 'data' / 'synth.json').write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    print(f'{len(steps)} syntheses ({sum(len(v) for v in steps.values())} steps) annotated; {len(retro)} open retrosynthesis problems '
          f'({sum(len(p["routes"]) for p in retro)} routes)')


if __name__ == '__main__':
    main()
