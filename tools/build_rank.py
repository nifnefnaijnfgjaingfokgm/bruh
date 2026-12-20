"""Build data/rankings.json: original ranking drills.
Each set: id, cat, q (the question), items in the correct order (first = most), each [label, value note], why.
Each item carries its assumptions. Adjacent equivalent positions share a grade band.
Usage: python -I -X utf8 tools/build_rank.py data/rankings.json"""
import json, re, sys

R = []
def r(cat, q, items, why):
    R.append({'id': re.sub(r'[^a-z0-9]', '', cat.lower())[:8] + str(sum(1 for x in R if x['cat'] == cat) + 1), 'cat': cat, 'q': q, 'items': [list(i) for i in items], 'why': why})

# ---------- Acidity ----------
A = 'Acidity'
r(A, 'Most acidic first: what atom holds the negative charge, and how well?', [
  ('CH₃COOH', 'pKa ≈ 4.8'), ('PhOH (phenol)', 'pKa ≈ 10'), ('H₂O', 'pKa ≈ 15.7'), ('HC≡CH', 'pKa ≈ 25'), ('NH₃', 'pKa ≈ 38'), ('CH₄', 'pKa ≈ 50')],
  'Acetate distributes charge over two oxygens. Phenoxide distributes some into the ring. Hydroxide has no resonance stabilization. Among the remaining bases, an sp carbon holds charge closer to its nucleus than an sp³ carbon. Compare the approximate pKa values for the overall order.')
r(A, 'Most acidic first: halogens pulling electrons.', [
  ('CF₃COOH', 'pKa ≈ 0.5'), ('CCl₃COOH', 'pKa ≈ 0.7'), ('CHCl₂COOH', 'pKa ≈ 1.3'), ('ClCH₂COOH', 'pKa ≈ 2.9'), ('CH₃COOH', 'pKa ≈ 4.8')],
  'Each electronegative halogen pulls electron density away through the σ bonds, stabilizing the carboxylate. More halogens, and more electronegative ones, mean a stronger acid.')
r(A, 'Most acidic first: how far away is the chlorine?', [
  ('2-chlorobutanoic acid', 'pKa ≈ 2.9'), ('3-chlorobutanoic acid', 'pKa ≈ 4.0'), ('4-chlorobutanoic acid', 'pKa ≈ 4.5'), ('butanoic acid', 'pKa ≈ 4.8')],
  'Inductive effects fade quickly with distance: each extra bond between the chlorine and the carboxylate weakens its pull.')
r(A, 'Most acidic first: substituted phenols.', [
  ('4-nitrophenol', 'pKa ≈ 7.2'), ('3-nitrophenol', 'pKa ≈ 8.4'), ('4-chlorophenol', 'pKa ≈ 9.4'), ('phenol', 'pKa ≈ 10.0'), ('4-methylphenol', 'pKa ≈ 10.3')],
  'A para nitro group takes the phenoxide charge directly by resonance; a meta nitro can only pull inductively. Chlorine withdraws a little; methyl donates and destabilizes the anion.')
r(A, 'Most acidic first: going down the halogens.', [
  ('HI', 'pKa ≈ −10'), ('HBr', 'pKa ≈ −9'), ('HCl', 'pKa ≈ −7'), ('HF', 'pKa ≈ 3.2')],
  'Down a group, size wins over electronegativity: the bigger anion spreads its charge over more volume, and the H–X bond is weaker.')
r(A, 'Most acidic first: across the second row.', [
  ('HF', 'pKa ≈ 3.2'), ('H₂O', 'pKa ≈ 15.7'), ('NH₃', 'pKa ≈ 38'), ('CH₄', 'pKa ≈ 50')],
  'The conjugate bases carry charge on second-row atoms. The more electronegative atom generally stabilizes that charge better. These are formal comparisons because the strongest bases would immediately react with water.')
r(A, 'Most acidic C–H first: hybridization.', [
  ('HC≡CH (sp)', 'pKa ≈ 25'), ('H₂C=CH₂ (sp²)', 'pKa ≈ 44'), ('H₃C–CH₃ (sp³)', 'pKa ≈ 50')],
  'More s character holds the lone pair closer to the nucleus, which stabilizes the carbanion: sp (50% s) > sp² (33%) > sp³ (25%).')
r(A, 'Most acidic α-hydrogen first.', [
  ('pentane-2,4-dione', 'pKa ≈ 9'), ('ethyl acetoacetate', 'pKa ≈ 11'), ('diethyl malonate', 'pKa ≈ 13'), ('acetone', 'pKa ≈ 19'), ('ethyl acetate', 'pKa ≈ 25')],
  'Two carbonyls share the enolate charge better than one. Ketones beat esters because the ester oxygen already donates into its own carbonyl, so it accepts the charge less well.')
r(A, 'Most acidic first: alcohols.', [
  ('2,2,2-trifluoroethanol', 'pKa ≈ 12.4'), ('methanol', 'pKa ≈ 15.5'), ('ethanol', 'pKa ≈ 16'), ('tert-butanol', 'pKa ≈ 18')],
  'Fluorines stabilize the alkoxide inductively. Bulky alkoxides are harder for water to solvate, so tert-butanol is the weakest acid in solution.')
r(A, 'Rank these reference acids from lowest to highest pKa.', [
  ('HCl', 'pKa ≈ −7'), ('H₃O⁺', 'pKa ≈ −1.7'), ('CH₃COOH', 'pKa ≈ 4.8'), ('NH₄⁺', 'pKa ≈ 9.2'), ('H₂O', 'pKa ≈ 15.7')],
  'Lower pKa means a stronger acid on this scale. HCl transfers a proton to water almost completely, so dilute aqueous HCl supplies hydronium. The tabulated HCl value is an estimate beyond the leveling range of water. Proton transfer tends toward the side with the weaker acid.')
r(A, 'Most acidic first: substituted benzoic acids.', [
  ('4-nitrobenzoic acid', 'pKa ≈ 3.4'), ('4-chlorobenzoic acid', 'pKa ≈ 4.0'), ('benzoic acid', 'pKa ≈ 4.2'), ('4-methoxybenzoic acid', 'pKa ≈ 4.5')],
  'Electron-withdrawing groups stabilize the carboxylate; the methoxy group donates by resonance and makes the acid weaker.')
r(A, 'Most acidic first: protons on positive atoms.', [
  ('protonated ketone (R₂C=OH⁺)', 'pKa ≈ −7'), ('protonated alcohol (ROH₂⁺)', 'pKa ≈ −2'), ('pyridinium', 'pKa ≈ 5.2'), ('trialkylammonium (R₃NH⁺)', 'pKa ≈ 10')],
  'The weaker the base it came from, the stronger the conjugate acid. A carbonyl oxygen is a very weak base; an amine nitrogen is a good one.')

# ---------- Basicity ----------
B = 'Basicity'
r(B, 'Strongest base first: anions across the second row.', [
  ('CH₃⁻', 'conj. acid pKa ≈ 50'), ('NH₂⁻', '≈ 38'), ('HO⁻', '≈ 15.7'), ('F⁻', '≈ 3.2')],
  'Strong bases are the conjugate bases of weak acids. The less electronegative the atom, the less it wants to hold the negative charge.')
r(B, 'Strongest base first: nitrogen lone pairs.', [
  ('cyclohexylamine', 'pKaH ≈ 10.6'), ('ammonia', 'pKaH ≈ 9.2'), ('pyridine', 'pKaH ≈ 5.2'), ('aniline', 'pKaH ≈ 4.6'), ('acetamide', 'pKaH ≈ −0.5')],
  'Cyclohexylamine has an available lone pair. Pyridine holds its pair in an sp² orbital. Aniline can delocalize its pair into the ring. In acetamide, donation into the carbonyl favors protonation at oxygen. Compare the conjugate acids of the whole molecules.')
r(B, 'Strongest base first: substituted anilines.', [
  ('4-methoxyaniline', 'pKaH ≈ 5.3'), ('4-methylaniline', 'pKaH ≈ 5.1'), ('aniline', 'pKaH ≈ 4.6'), ('4-chloroaniline', 'pKaH ≈ 4.0'), ('4-nitroaniline', 'pKaH ≈ 1.0')],
  'Donors push density onto nitrogen; withdrawing groups pull it away. A para nitro group delocalizes the lone pair all the way onto its oxygens.')
r(B, 'Strongest base first: nitrogen rings.', [
  ('piperidine', 'pKaH ≈ 11.1'), ('imidazole', 'pKaH ≈ 7.0'), ('pyridine', 'pKaH ≈ 5.2'), ('pyrrole', 'pKaH ≈ −3.8')],
  "Piperidine's sp³ lone pair is free. Imidazole's protonated form is stabilized by resonance between two nitrogens. Pyrrole's lone pair is part of its aromatic sextet, so protonating nitrogen destroys aromaticity.")
r(B, 'Strongest base first: oxygen and chlorine anions.', [
  ('CH₃O⁻ (methoxide)', 'conj. acid pKa ≈ 15.5'), ('PhO⁻ (phenoxide)', '≈ 10'), ('CH₃COO⁻ (acetate)', '≈ 4.8'), ('Cl⁻', '≈ −7')],
  'The more the negative charge is spread by resonance or electronegativity, the weaker the base.')

# ---------- Nucleophilicity ----------
N = 'Nucleophiles'
r(N, 'Best nucleophile first, in methanol (polar protic).', [
  ('I⁻', 'fastest'), ('Br⁻', ''), ('Cl⁻', ''), ('F⁻', 'slowest')],
  'Protic solvents hydrogen-bond tightly to small anions like fluoride, caging them. Big, polarizable iodide is barely held back.')
r(N, 'Predict halide attack using the idealized polar aprotic model.', [
  ('F⁻', 'fastest'), ('Cl⁻', ''), ('Br⁻', ''), ('I⁻', 'slowest')],
  'With little hydrogen bonding to anions, the simple model follows halide basicity. Ion pairing, residual water, the salt and the electrophile can change the order. Fluoride in particular is sensitive to these conditions.')
r(N, 'Rank the predicted nucleophiles using the same-row basicity model.', [
  ('H₂N⁻', 'strongest'), ('HO⁻', ''), ('F⁻', 'weakest')],
  'For this set of small second-row anions, compare attraction to a proton as a first approximation to attack on carbon. The model assumes that the nucleophile stays unprotonated and that solvation and ion pairing do not dominate.')
r(N, 'Best nucleophile first: sulfur versus oxygen, charged versus neutral.', [
  ('CH₃S⁻', 'strongest'), ('CH₃O⁻', ''), ('CH₃SH', ''), ('CH₃OH', 'weakest')],
  'Compare the anions and then the neutral molecules. Deprotonation usually increases electron availability. Under the stated conditions sulfur is less strongly solvated and more polarizable than oxygen. Changing the medium can change a cross-comparison.')
r(N, 'Best nucleophile first: getting bulkier.', [
  ('CH₃O⁻', 'strongest'), ('CH₃CH₂O⁻', ''), ('(CH₃)₂CHO⁻', ''), ('(CH₃)₃CO⁻', 'weakest')],
  'Increasing branching shields the approaching oxygen. A bulky alkoxide can still remove an accessible proton, even when attack at carbon is hindered.')
r(N, 'Best nucleophile first: where does the charge go?', [
  ('CH₃CH₂O⁻', 'strongest'), ('PhO⁻', ''), ('CH₃COO⁻', ''), ('CH₃SO₃⁻', 'weakest')],
  'Compare how available the oxygen electron density is for attack. Phenoxide distributes some charge into the ring. Carboxylate and sulfonate share charge among electronegative oxygens, making them relatively weak nucleophiles in this model.')
r(N, 'Best nucleophile first: nitrogen.', [
  ('H₂N⁻ (amide ion)', 'strongest'), ('CH₃NH₂', ''), ('NH₃', ''), ('PhNH₂ (aniline)', ''), ('CH₃CONH₂ (acetamide)', 'weakest')],
  "The anion is best. Alkyl groups push density onto nitrogen. Aniline's and especially acetamide's lone pairs are delocalized, so they attack sluggishly.")

# ---------- Leaving groups ----------
L = 'Leaving groups'
r(L, 'Best leaving group first: halides.', [
  ('I⁻', 'HI pKa ≈ −10'), ('Br⁻', 'HBr pKa ≈ −9'), ('Cl⁻', 'HCl pKa ≈ −7'), ('F⁻', 'HF pKa ≈ 3.2')],
  'Good leaving groups are weak bases. The weaker the C–X bond and the more stable the anion, the faster it leaves.')
r(L, 'Rank the groups by approximate leaving ability in alkyl substitution.', [
  ('TfO⁻ (triflate)', 'TfOH pKa ≈ −14'), ('TsO⁻ (tosylate)', 'TsOH pKa ≈ −2.8'), ('Cl⁻', 'HCl pKa ≈ −7'), ('CH₃COO⁻', 'pKa ≈ 4.8'), ('HO⁻', 'pKa ≈ 15.7'), ('H₂N⁻', 'pKa ≈ 38')],
  'Sulfonates spread charge over oxygen atoms. The fluorinated triflate is especially effective. Leaving ability also depends on the bond being broken, so the pKa of the conjugate acid alone cannot decide a sulfonate versus halide comparison. Both tosylate and chloride count as good leaving groups here.')
r(L, 'Which groups depart most readily from an alkyl carbon?', [
  ('–OH₂⁺ (leaves as H₂O)', 'H₃O⁺ pKa ≈ −1.7'), ('–OCOCH₃ (leaves as acetate)', 'pKa ≈ 4.8'), ('–OH (leaves as HO⁻)', 'pKa ≈ 15.7'), ('–OCH₃ (leaves as CH₃O⁻)', 'methanol pKa ≈ 15.5')],
  'Protonation allows an alcohol to lose neutral water. Acetate spreads charge over two oxygens. Hydroxide and methoxide are both strong bases and poor departing groups. The conjugate acids of those last two have close reference pKa values. Either order for that pair earns credit.')

# ---------- Carbocations ----------
C = 'Carbocations'
r(C, 'Most stable carbocation first.', [
  ('(CH₃)₃C⁺ (tertiary)', ''), ('(CH₃)₂CH⁺ (secondary)', ''), ('CH₃CH₂⁺ (primary)', ''), ('CH₃⁺ (methyl)', '')],
  'Each alkyl group donates electron density through hyperconjugation: its C–H and C–C σ bonds overlap with the empty p orbital.')
r(C, 'Most stable carbocation first: adding rings.', [
  ('Ph₃C⁺ (trityl)', ''), ('Ph₂CH⁺', ''), ('PhCH₂⁺ (benzyl)', ''), ('CH₃CH₂⁺', '')],
  'Each phenyl ring spreads the positive charge over three more carbons by resonance. The trityl cation is stable enough to sell as a salt.')
r(C, 'Most stable cation first: para-substituted benzyl cations.', [
  ('4-methoxybenzyl', ''), ('4-methylbenzyl', ''), ('benzyl', ''), ('4-nitrobenzyl', '')],
  "Methoxy's lone pair can push right onto the cationic carbon through the ring. Methyl helps a little through hyperconjugation. Nitro pulls density away and destabilizes it.")
r(C, 'Most stable first: cations next to heteroatoms.', [
  ('CH₃O–CH₂⁺ (oxocarbenium)', ''), ('H₂C=CH–CH₂⁺ (allyl)', ''), ('CH₃CH₂CH₂⁺ (primary)', ''), ('H₂C=CH⁺ (vinyl)', '')],
  'A neighboring oxygen can donate a lone pair to give an oxonium contributor with complete octets. Allylic resonance also distributes positive charge. A primary alkyl cation lacks that stabilization. A vinyl cation has a very electron-poor, high-s-character cationic center.')

# ---------- Radicals ----------
Rd = 'Radicals'
r(Rd, 'Most stable radical first.', [
  ('H₂C=CH–CH₂• (allyl)', 'C–H BDE ≈ 89'), ('(CH₃)₃C• (tertiary)', '≈ 96'), ('(CH₃)₂CH• (secondary)', '≈ 98'), ('CH₃CH₂• (primary)', '≈ 101'), ('CH₃• (methyl)', '≈ 105')],
  'Compare the energy needed for homolysis of the corresponding C–H bond. An allylic radical delocalizes the unpaired electron and alkyl substitution stabilizes the other carbon radicals. Bond energies also depend on the starting molecule.')
r(Rd, 'Strongest C–H bond first.', [
  ('HC≡C–H', 'BDE ≈ 133'), ('H₂C=CH–H', '≈ 111'), ('H₃C–H', '≈ 105'), ('(CH₃)₃C–H', '≈ 96'), ('PhCH₂–H', '≈ 90')],
  'More s character makes the C–H bond shorter and stronger. Tertiary and benzylic C–H bonds are weak because the radicals they form are stabilized, which is why radical bromination picks them.')

# ---------- Alkenes and stability ----------
S = 'Stability'
r(S, 'Most stable alkene first.', [
  ('2,3-dimethylbut-2-ene (tetrasubstituted)', ''), ('2-methylbut-2-ene (trisubstituted)', ''), ('trans-but-2-ene', ''), ('cis-but-2-ene', ''), ('but-1-ene (monosubstituted)', '')],
  'More alkyl groups on the double bond means more hyperconjugation. Cis isomers lose a little to steric clash between groups on the same side.')
r(S, 'Most stable diene first.', [
  ('penta-1,3-diene (conjugated)', ''), ('penta-1,4-diene (isolated)', ''), ('penta-1,2-diene (cumulated)', '')],
  'The conjugated diene has a continuous set of p orbitals. An isolated diene lacks that interaction. In the cumulated diene, the central carbon is linear and its two π systems are perpendicular. Its higher energy here cannot be assigned to angle strain at the central carbon.')
r(S, 'Largest heat of hydrogenation first (most heat released).', [
  ('but-1-ene', '≈ 30.3 kcal/mol'), ('cis-but-2-ene', '≈ 28.6'), ('trans-but-2-ene', '≈ 27.6')],
  'All three give the same product, butane, so the least stable alkene releases the most heat. That makes heat of hydrogenation a direct measure of alkene stability, but only for alkenes that give the same alkane.')
r(S, 'Most ring strain first.', [
  ('cyclopropane', '≈ 27.5 kcal/mol'), ('cyclobutane', '≈ 26.3'), ('cyclopentane', '≈ 6.2'), ('cyclohexane', '≈ 0')],
  'Cyclopropane has badly compressed 60° angles and eclipsed C–H bonds. Cyclobutane puckers to relieve some eclipsing. Cyclohexane can adopt a chair with ideal angles and no eclipsing.')
r(S, 'Strongest preference for the equatorial position first (A-value).', [
  ('tert-butyl', 'A ≈ 4.9 kcal/mol'), ('phenyl', '≈ 2.8'), ('methyl', '≈ 1.7'), ('hydroxyl', '≈ 0.9'), ('fluorine', '≈ 0.25')],
  'Bigger groups clash more with the axial hydrogens on the same side (1,3-diaxial interactions). A tert-butyl group essentially locks the ring.')
r(S, 'Lowest-energy butane conformation first (looking down C2–C3).', [
  ('anti (methyls 180°)', '0'), ('gauche (60°)', '≈ 0.9 kcal/mol'), ('eclipsed, CH₃ over H (120°)', '≈ 3.6'), ('fully eclipsed, CH₃ over CH₃ (0°)', '≈ 4.5–5')],
  'Staggered beats eclipsed (torsional strain); and among each, putting the methyls farther apart avoids steric strain.')
r(S, 'Rank by the typical fraction of enol in the pure liquid.', [
  ('pentane-2,4-dione', '≈ 80% enol (neat)'), ('ethyl acetoacetate', '≈ 8%'), ('cyclohexanone', 'trace enol'), ('acetone', 'trace enol')],
  'A 1,3-dicarbonyl can form a conjugated enol with an internal hydrogen bond. A β-keto ester generally has less enol than a β-diketone. Both simple ketones here are overwhelmingly keto. Trace enol fractions vary with the measurement conditions, so this exercise groups the simple ketones together.')

# ---------- Substitution and elimination ----------
X = 'SN1, SN2, E1, E2'
r(X, 'Fastest SN2 first (with iodide in acetone).', [
  ('CH₃Br', ''), ('CH₃CH₂Br', ''), ('(CH₃)₂CHBr', ''), ('(CH₃)₃CBr', 'essentially no SN2')],
  'SN2 needs a clear path to the back of the carbon. Each substituent on the reacting carbon blocks it further; tertiary substrates are completely blocked.')
r(X, 'Rank by accessibility to SN2 attack as β branching increases.', [
  ('CH₃CH₂Br', 'unbranched'), ('CH₃CH₂CH₂Br', 'unbranched'), ('(CH₃)₂CHCH₂Br', ''), ('(CH₃)₃CCH₂Br (neopentyl)', 'barely reacts')],
  'All four bromides are primary. Ethyl and straight-chain propyl have no branching at the β carbon and form one group here. Isobutyl has a branch nearby. Neopentyl substitution is particularly slow because three methyl groups crowd the approach.')
r(X, 'Fastest SN2 first: changing the leaving group.', [
  ('CH₃CH₂I', ''), ('CH₃CH₂Br', ''), ('CH₃CH₂Cl', ''), ('CH₃CH₂F', 'essentially inert')],
  'The C–X bond breaks in the rate-determining step, so the weakest bond and most stable halide win.')
r(X, 'Fastest SN1 first (solvolysis in aqueous ethanol).', [
  ('(CH₃)₃CBr', ''), ('(CH₃)₂CHBr', ''), ('CH₃CH₂Br', 'practically no SN1')],
  'The slow step makes the carbocation, so the rate follows carbocation stability, which is the reverse of the SN2 order.')
r(X, 'Fastest SN1 first: changing the solvent for tert-butyl chloride.', [
  ('water', ''), ('methanol', ''), ('ethanol', ''), ('acetone', '')],
  'Polar protic solvents stabilize both the carbocation and the leaving anion as the C–Cl bond ionizes. Water is the most polar and the best hydrogen-bond donor.')
r(X, 'Rank the expected share of E2 relative to SN2 with ethoxide.', [
  ('(CH₃)₃CBr', ''), ('(CH₃)₂CHBr', ''), ('CH₃CH₂Br', '')],
  'A tertiary carbon blocks backside attack, so E2 dominates when a suitable β hydrogen is present. Secondary bromide allows competition. Primary bromide makes SN2 much easier. A larger E2 product fraction does not establish a faster absolute E2 rate.')
r(X, 'Which conditions give 2-bromopropane the strongest preference for SN2 over E2?', [
  ('CH₃S⁻ in DMSO', 'mostly SN2'), ('CH₃CH₂O⁻ in ethanol', 'E2 favored'), ('(CH₃)₃CO⁻ in tert-butanol', 'E2 favored, bulky base')],
  'Methanethiolate attacks carbon readily and is a weaker base than the alkoxides. Ethoxide can remove a β hydrogen. With bulky tert-butoxide, crowding inhibits attack at the secondary carbon more than removal of an exposed proton. The two strong bases are grouped as E2-favoring here.')

# ---------- Carbonyls ----------
K = 'Carbonyls'
r(K, 'Most reactive toward a nucleophile first.', [
  ('H₂C=O (formaldehyde)', ''), ('CH₃CHO (acetaldehyde)', ''), ('(CH₃)₂C=O (acetone)', ''), ('Ph₂C=O (benzophenone)', '')],
  'Alkyl groups donate density and add bulk; phenyl rings donate by resonance and are bulky too. Aldehydes beat ketones on both counts.')
r(K, 'Most reactive acyl derivative first.', [
  ('CH₃COCl (acid chloride)', ''), ('(CH₃CO)₂O (anhydride)', ''), ('CH₃COOCH₃ (ester)', ''), ('CH₃CONH₂ (amide)', ''), ('CH₃COO⁻ (carboxylate)', '')],
  'Compare electrophilicity and leaving ability at the acyl carbon. Amide nitrogen donates strongly, and carboxylate already carries negative charge. Conversion to a less reactive derivative is often direct. Going in the opposite direction generally requires activation or a different pathway.')
r(K, 'Which carbonyl has the largest equilibrium fraction of hydrate?', [
  ('Cl₃CCHO (chloral)', 'hydrate strongly favored'), ('H₂C=O', 'mostly hydrate'), ('CH₃CHO', 'about half'), ('(CH₃)₂C=O', 'almost none')],
  'Electron withdrawal increases electrophilicity and favors hydration in this series. Alkyl groups donate electron density and crowd the tetrahedral product. An equilibrium fraction measures the balance of products and reactants after equilibration. It does not measure how fast equilibrium is reached.')
r(K, 'Strongest hydride reducing agent first.', [
  ('LiAlH₄', 'reduces esters, amides, acids'), ('NaBH₄', 'aldehydes and ketones'), ('NaBH₃CN', 'iminium ions, not ketones at pH 6–7')],
  'Al–H bonds are more polar than B–H bonds. Each electron-withdrawing cyano group makes the remaining B–H less hydridic, which is why NaBH₃CN is selective enough for reductive amination.')

# ---------- Aromatic ----------
Ar = 'Aromatic rings'
r(Ar, 'Fastest electrophilic aromatic substitution first.', [
  ('anisole (PhOCH₃)', 'activating'), ('toluene', 'weakly activating'), ('benzene', 'reference'), ('chlorobenzene', 'weakly deactivating'), ('benzaldehyde', 'deactivating'), ('nitrobenzene', 'strongly deactivating')],
  'Donors push electron density into the ring and stabilize the arenium ion. Halogens withdraw inductively more than they donate by resonance. Carbonyl and nitro groups pull density out.')
r(Ar, 'Most electron-rich ring first.', [
  ('phenoxide ion', ''), ('phenol', ''), ('acetanilide (PhNHCOCH₃)', ''), ('benzene', ''), ('anilinium ion (PhNH₃⁺)', '')],
  "Phenoxide's negative oxygen pours density into the ring. In acetanilide the nitrogen lone pair is shared with the carbonyl, which tames it. Anilinium has no lone pair at all, and its positive charge pulls density out.")
r(Ar, 'Best Diels–Alder dienophile first.', [
  ('tetracyanoethylene', ''), ('maleic anhydride', ''), ('methyl acrylate', ''), ('ethene', '')],
  'In a normal electron-demand cycloaddition, electron-withdrawing groups lower the energy of the dienophile’s accepting orbital. This narrows its energy gap with the occupied orbital of the electron-rich diene.')

# ---------- Physical properties ----------
P = 'Physical properties'
r(P, 'Highest boiling point first (similar molar mass).', [
  ('propanoic acid', '141 °C'), ('butan-1-ol', '117 °C'), ('butanal', '75 °C'), ('pentane', '36 °C')],
  'All four experience dispersion. The acid can form hydrogen-bonded pairs. The alcohol also hydrogen bonds, while butanal has a permanent dipole but cannot donate a conventional hydrogen bond. Pentane relies mainly on dispersion.')
r(P, 'Highest boiling point first: branching.', [
  ('pentane', '36 °C'), ('2-methylbutane', '28 °C'), ('2,2-dimethylpropane', '9.5 °C')],
  'Same formula, but branched molecules are more compact and touch each other over less surface, so dispersion forces are weaker.')
r(P, 'Highest boiling point first: methyl halides.', [
  ('CH₃I', '42 °C'), ('CH₃Br', '4 °C'), ('CH₃Cl', '−24 °C'), ('CH₃F', '−78 °C')],
  'Bigger, more polarizable halogens give much stronger dispersion forces, and that outweighs the bigger dipole of the C–F bond.')
r(P, 'Highest boiling point first: amines.', [
  ('propan-1-amine (1°)', '48 °C'), ('N-methylethanamine (2°)', '37 °C'), ('trimethylamine (3°)', '3 °C')],
  'Same formula, C₃H₉N. Primary amines have two N–H bonds for hydrogen bonding, secondary have one, tertiary have none.')
r(P, 'Most soluble in water first.', [
  ('ethanol', 'miscible'), ('butan-1-ol', '≈ 7 g/100 mL'), ('hexan-1-ol', '≈ 0.6 g/100 mL'), ('hexane', '≈ 0.001 g/100 mL')],
  'One OH can drag a short carbon chain into water, but each extra CH₂ adds more nonpolar surface that water has to work around.')

# ---------- Redox ----------
O = 'Oxidation level'
r(O, 'Most oxidized carbon first.', [
  ('CO₂', 'C: +4'), ('HCOOH', '+2'), ('H₂C=O', '0'), ('CH₃OH', '−2'), ('CH₄', '−4')],
  'Count bonds to oxygen as +1 each and bonds to hydrogen as −1 each. Moving down the list means reduction; up the list means oxidation.')
r(O, 'Highest oxidation level first: same carbon skeleton.', [
  ('CH₃COOH (acid)', 'C1: +3'), ('CH₃CHO (aldehyde)', '+1'), ('CH₃CH₂OH (alcohol)', '−1'), ('CH₃CH₃ (alkane)', '−3')],
  'This is the ladder that PCC, Jones reagent, NaBH₄ and LiAlH₄ move you up and down. PCC stops at the aldehyde; Jones goes to the acid.')

ids = [x['id'] for x in R]
assert len(ids) == len(set(ids))
# ---------- Sprint 3: aromaticity and Diels–Alder (appended so earlier ids stay the same) ----------
r('Acidity', 'Most acidic C–H first: what does losing H⁺ make?', [
  ('cyclopentadiene', 'pKa ≈ 16'), ('indene', 'pKa ≈ 20'), ('fluorene', 'pKa ≈ 23'), ('cycloheptatriene', 'pKa ≈ 36'), ('propene', 'pKa ≈ 43')],
  'Removing a proton from cyclopentadiene gives a cyclic, conjugated anion with six π electrons. The fused systems also benefit from delocalization, but deprotonation changes the stabilization of the fused rings. An eight-electron cycloheptatrienyl anion has no comparable aromatic advantage. Propene forms an acyclic allyl anion.')
r('Carbocations', 'Most stable cation first: rings and aromaticity.', [
  ('tropylium (C₇H₇⁺)', 'aromatic, 6 π'), ('benzyl cation', 'resonance into a ring'), ('allyl cation', 'two resonance forms'), ('cyclopentadienyl cation', 'antiaromatic, 4 π')],
  'The tropylium ion is aromatic, so stable that its salts can be stored on a shelf. The cyclopentadienyl cation is antiaromatic and worse than an ordinary cation, even though it looks like it should have resonance.')
r('Aromatic rings', 'Most meta product first, when each is nitrated.', [
  ('nitrobenzene', '≈ 93% meta'), ('ethyl benzoate', '≈ 68% meta'), ('toluene', '≈ 4% meta'), ('anisole', 'under 2% meta')],
  'The nitro and ester groups withdraw electron density by resonance and favor meta substitution. Methyl and methoxy groups favor ortho and para attack. The exact fractions depend on the nitrating medium and temperature.')
r('Diels–Alder', 'Fastest diene first (same dienophile).', [
  ('cyclopentadiene', 'locked s-cis'), ('2,3-dimethyl-1,3-butadiene', 'donors, mostly s-cis'), ('1,3-butadiene', 's-cis part of the time'), ('(Z)-1,3-pentadiene', 's-cis is crowded')],
  'The diene must be s-cis to react. A ring that holds it s-cis is fastest, and electron-donating groups on C2 and C3 help further. In (Z)-1,3-pentadiene, the methyl bumps into the hydrogen at C1 in the s-cis shape, so it reacts slowly.')

# ---------- Sprint 4: carbonyls (appended so earlier ids stay the same) ----------
r('Carbonyls', 'Rank the molecules by basicity at their preferred protonation sites.', [
  ('CH₃CH₂NH₂ (ethylamine)', 'pKaH ≈ 10.7'), ('pyridine', 'pKaH ≈ 5.2'), ('CH₃CONH₂ (acetamide)', 'pKaH ≈ −0.5'), ('CH₃C≡N (acetonitrile)', 'pKaH ≈ −10')],
  'Compare the pKa values of the conjugate acids. The ethylamine pair is more available than the sp² lone pair in pyridine. In acetamide, nitrogen donates into the carbonyl and protonation occurs preferentially at oxygen. The nitrile lone pair is held closely in an sp orbital.')
r('Carbonyls', 'Highest C=O stretching frequency first (IR).', [
  ('CH₃COCl (acid chloride)', '≈ 1800 cm⁻¹'), ('CH₃COOCH₃ (ester)', '≈ 1740 cm⁻¹'), ('(CH₃)₂C=O (ketone)', '≈ 1715 cm⁻¹'), ('CH₃CONH₂ (amide)', '≈ 1660 cm⁻¹')],
  'The more a neighboring atom donates into the carbonyl by resonance, the more single-bond character the C=O has, and the lower it stretches. Chlorine donates least and withdraws inductively, so the acid chloride C=O is the stiffest; nitrogen donates most.')
r('Carbonyls', 'Most acidic first: substituted benzoic acids.', [
  ('4-nitrobenzoic acid', 'pKa ≈ 3.4'), ('4-chlorobenzoic acid', 'pKa ≈ 4.0'), ('benzoic acid', 'pKa ≈ 4.2'), ('4-methoxybenzoic acid', 'pKa ≈ 4.5')],
  'Electron-withdrawing groups pull density away from the carboxylate and stabilize it, so the acid is stronger. A para methoxy group donates by resonance and makes the acid slightly weaker than benzoic acid.')
r('Carbonyls', 'Best leaving group from a tetrahedral intermediate first.', [
  ('Cl⁻ (from an acid chloride)', 'HCl pKa ≈ −7'), ('CH₃COO⁻ (from an anhydride)', 'CH₃COOH pKa ≈ 4.8'), ('CH₃O⁻ (from an ester)', 'CH₃OH pKa ≈ 15.5'), ('NH₂⁻ (from an amide)', 'NH₃ pKa ≈ 38')],
  'For similar tetrahedral intermediates, a weaker base usually departs more readily. Chloride is the best leaving group here. To convert a less reactive derivative into a more reactive one, chemists can first activate the acyl group.')
r('Carbonyls', 'Most reactive toward a nucleophile first: substituted benzaldehydes.', [
  ('4-nitrobenzaldehyde', 'strong withdrawing group'), ('4-chlorobenzaldehyde', 'weak withdrawing group'), ('benzaldehyde', 'reference'), ('4-methoxybenzaldehyde', 'donating group')],
  'A para nitro group pulls density out of the ring and away from the carbonyl carbon, making it more electrophilic. A para methoxy group donates into the ring and on to the C=O by resonance, so its carbonyl is the least electrophilic.')

# ---------- Sprint 5: α-H acidity and amine basicity (appended so earlier ids stay the same) ----------
r('α-H acidity', 'Most acidic α-hydrogen first: how many carbonyls share the charge?', [
  ('pentane-2,4-dione (CH₂ between two ketones)', 'pKa ≈ 9'), ('ethyl acetoacetate (CH₂ between ketone and ester)', 'pKa ≈ 11'), ('diethyl malonate (CH₂ between two esters)', 'pKa ≈ 13'), ('acetone', 'pKa ≈ 19'), ('ethyl acetate', 'pKa ≈ 25')],
  'A CH₂ between two carbonyls gives an enolate whose charge spreads over both oxygens, so it is far more acidic than a CH next to one carbonyl. Within each group, ketones beat esters: the ester oxygen already donates into its own C=O, so that C=O has less room for the extra charge.')
r('α-H acidity', 'Most acidic α-hydrogen first: what is the carbonyl attached to?', [
  ('acetaldehyde', 'pKa ≈ 17'), ('acetone', 'pKa ≈ 19'), ('ethyl acetate', 'pKa ≈ 25'), ('N,N-dimethylacetamide', 'pKa ≈ 30')],
  'The more a group donates electrons into the C=O by resonance (H < CH₃ < OEt < NR₂), the less that carbonyl can take on the enolate’s charge. Amides, with the strongest donor, have the least acidic α-hydrogens.')
r('α-H acidity', 'Most acidic C–H first: which group best holds the negative charge?', [
  ('CH₃NO₂ (nitromethane)', 'pKa ≈ 10'), ('CH₃COCH₃ (acetone)', 'pKa ≈ 19'), ('CH₃CN (acetonitrile)', 'pKa ≈ 25'), ('CH₃CH₃ (ethane)', 'pKa ≈ 50')],
  'The nitro group spreads the charge onto two electronegative oxygens; a ketone puts it on one oxygen; a nitrile puts it on nitrogen, which holds it less well. Ethane has nothing to delocalize the charge into.')
r('Amine basicity', 'Most basic first (pKa of the conjugate acid, in water).', [
  ('CH₃CH₂NH₂ (ethylamine)', 'pKaH ≈ 10.7'), ('NH₃', 'pKaH ≈ 9.2'), ('pyridine', 'pKaH ≈ 5.2'), ('aniline', 'pKaH ≈ 4.6'), ('acetamide', 'pKaH ≈ −0.5')],
  'The ethyl group helps make the nitrogen lone pair available. In pyridine the lone pair occupies an sp² orbital, while in aniline it can delocalize into the ring. Amide nitrogen donates into the carbonyl. The acetamide value describes protonation at oxygen.')
r('Amine basicity', 'Most basic first: para-substituted anilines.', [
  ('4-methoxyaniline', 'pKaH ≈ 5.3'), ('4-methylaniline', 'pKaH ≈ 5.1'), ('aniline', 'pKaH ≈ 4.6'), ('4-chloroaniline', 'pKaH ≈ 4.0'), ('4-nitroaniline', 'pKaH ≈ 1.0')],
  'Donating groups push electron density toward nitrogen and make its lone pair more available. A para nitro group pulls the lone pair into itself by resonance, so 4-nitroaniline is a very weak base.')
r('Amine basicity', 'Most basic first: the hybridization of nitrogen.', [
  ('piperidine (sp³ N)', 'pKaH ≈ 11.1'), ('pyridine (sp² N)', 'pKaH ≈ 5.2'), ('acetonitrile (sp N)', 'pKaH ≈ −10')],
  'More s character holds the lone pair closer to the nucleus and makes it less available for a proton: sp³ > sp² > sp.')
r('Amine basicity', 'Most basic first: is the lone pair part of an aromatic ring?', [
  ('pyrrolidine', 'pKaH ≈ 11.3'), ('imidazole', 'pKaH ≈ 7.0'), ('pyridine', 'pKaH ≈ 5.2'), ('pyrrole', 'pKaH ≈ −3.8')],
  'Pyrrolidine is an ordinary sp³ amine. Imidazole’s basic nitrogen is sp², and its protonated form is stabilized by resonance between the two nitrogens. Pyrrole’s lone pair is one of its six aromatic π electrons; protonating it would destroy aromaticity, so pyrrole is not basic.')

# Conditions belong to the prompt in every mode, including a closed-book mock.
acid = 'Use the course pKa scale with water at 15.7. Values outside the aqueous window are estimates. Compare reference values, not the pH of solutions.'
base = 'Compare approximate conjugate-acid pKa values on the course aqueous scale. Use the preferred protonation site of each molecule.'
diene = 'Use the normal electron-demand model with the same reaction partner, temperature and solvent. Compare qualitative reactivity.'
category = {
 'Acidity':acid, 'α-H acidity':acid, 'Basicity':base, 'Amine basicity':base,
 'Nucleophiles':'Assume the same unhindered primary substrate in a dry polar aprotic solvent. Use the qualitative SN2 model with freely available nucleophiles.',
 'Leaving groups':'Compare departure from the same alkyl skeleton under comparable polar substitution conditions. Keep the protonation states shown.',
 'Carbocations':'Compare the formal cations as drawn in the same ionizing medium, before rearrangement or trapping. Use the course stabilization model.',
 'Radicals':'Compare approximate gas-phase C–H bond dissociation enthalpies in kcal/mol. Use the indicated hydrogen.',
 'Stability':'Use the textbook trend at room temperature. Compare stabilization of the indicated structures, keeping the phase fixed.',
 'SN1, SN2, E1, E2':'Assume the same small nucleophile in a polar aprotic medium, with concentrations and temperature fixed. Compare the SN2 pathway.',
 'Carbonyls':'Compare the same incoming nucleophile in the same medium, without extra activation. Keep the protonation states shown.',
 'Aromatic rings':'Compare electrophilic aromatic substitution with the same electrophile. Hold protonation states fixed as drawn in the qualitative model.',
 'Diels–Alder':diene, 'Physical properties':'Use normal boiling points of pure substances at one atmosphere.',
 'Oxidation level':'Use formal oxidation numbers for the indicated carbon. Count each bond in a multiple bond separately.',
}
specific = {
 'acidity5':'Use the estimated reference acid strengths. Water levels HCl, HBr and HI to hydronium, so equal dilute concentrations cannot resolve their order by pH.',
 'acidity9':'Use the quoted aqueous scale near 25 °C. Keep the distinction between pKa 15.5 and 16.0. Solvent changes can affect this close pair.',
 'acidity13':'Use approximate organic pKa trends for the most acidic C–H site. These values span several reference systems and are unsuitable for calculating a precise equilibrium constant.',
 'basicity1':'Use formal conjugate-acid trends, ignoring leveling. The strongest bases shown would react with water.',
 'nucleoph1':'Compare freely dissolved halides attacking one unhindered alkyl substrate in methanol at the same concentration and temperature.',
 'nucleoph2':'Use dry DMSO and one unhindered electrophile. Ignore ion pairing and differences in salt solubility. This is a limiting model.',
 'nucleoph4':'Use a polar protic medium and an unhindered alkyl substrate. Compare the species as drawn at equal effective concentration.',
 'stabilit1':'Compare the qualitative effects of substitution and crowding on an isolated C=C bond. Do not compare total energies of molecules with different formulas.',
 'stabilit2':'Compare the three acyclic dienes of the same formula in the gas phase. Use the more stable geometry when available.',
 'stabilit3':'Compare magnitudes of hydrogenation enthalpies to the same alkane under the same conditions.',
 'stabilit4':'Use total gas-phase ring strain per mole of rings. Use the course values to resolve the close pair of small rings.',
 'stabilit5':'Use approximate room-temperature A-values for monosubstituted cyclohexanes in a nonpolar solvent.',
 'stabilit6':'Use the gas-phase torsional profile, with the anti conformer as the energy reference.',
 'stabilit7':'Use the room-temperature pure-liquid model. Trace enol populations are below the precision used here.',
 'sn1sn2e14':'Compare ionization in the same aqueous ethanol mixture at a fixed temperature. Ignore competing pathways.',
 'sn1sn2e15':'Compare initial ionization in each neat solvent using the course ionizing-power model at fixed temperature.',
 'sn1sn2e16':'Use sodium ethoxide in ethanol at comparable concentrations and temperature. Assume an accessible anti β hydrogen. Rank selectivity, not absolute rates.',
 'sn1sn2e17':'Use the stated solvents, comparable concentrations and temperature, and an accessible anti β hydrogen. Compare pathway preference without inferring precise product ratios.',
 'carbonyl3':'Compare equilibrium in dilute water near room temperature. Ignore polymerization and further reactions.',
 'carbonyl4':'Compare the usual synthetic scope of each hydride in a compatible medium. This is a qualitative reducing-power series.',
 'carbonyl5':base, 'carbonyl6':'Compare representative carbonyl bands of the unconjugated examples in comparable condensed phases. Individual bands vary with environment.',
 'carbonyl7':acid, 'aromatic3':diene,
 'aromatic4':'Use approximate course fractions of meta product for mononitration under conventional acidic conditions. Resolve the close low percentages using the reference data.',
 'physical5':'Compare mass solubilities of the neutral compounds in water near room temperature.',
}
# Each pair shares a performance band. Keeping item order preserves saved indices.
equivalent = {
 'leavingg3':(2,'Both unactivated groups would leave as strong bases. Their conjugate acids differ by only about 0.2 pKa unit on this scale.'),
 'leavingg2':(1,'The course groups tosylate and chloride as good leaving groups. A precise rate comparison needs a particular substrate and medium.'),
 'sn1sn2e12':(0,'Neither straight-chain substrate has a branch at the β carbon. The exercise distinguishes branching classes, not small rate differences.'),
 'sn1sn2e17':(1,'Both alkoxides favor elimination under these assumptions. Their exact substitution yields need experimental conditions.'),
 'stabilit7':(2,'The reference distinguishes appreciable enol content from traces. It cannot resolve the two trace values.'),
}
for row in R:
    rid=row['id']
    row['scope']=specific.get(rid,category[row['cat']])
    if rid in equivalent:
        pos,reason=equivalent[rid]
        row['tie']={'start':pos, 'reason':reason}


json.dump(R, open(sys.argv[1], 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
from collections import Counter
print(len(R), 'sets', dict(Counter(x['cat'] for x in R)))
