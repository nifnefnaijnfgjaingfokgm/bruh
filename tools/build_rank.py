"""Build data/rankings.json: original ranking drills.
Each set: id, cat, q (the question), items in the correct order (first = most), each [label, value note], why.
Values are approximate textbook figures (pKa in water unless noted, boiling points in °C).
Usage: python -I -X utf8 tools/build_rank.py data/rankings.json"""
import json, re, sys

R = []
def r(cat, q, items, why):
    R.append({'id': re.sub(r'[^a-z0-9]', '', cat.lower())[:8] + str(sum(1 for x in R if x['cat'] == cat) + 1), 'cat': cat, 'q': q, 'items': [list(i) for i in items], 'why': why})

# ---------- Acidity ----------
A = 'Acidity'
r(A, 'Most acidic first: what atom holds the negative charge, and how well?', [
  ('CH₃COOH', 'pKa ≈ 4.8'), ('PhOH (phenol)', 'pKa ≈ 10'), ('H₂O', 'pKa ≈ 15.7'), ('HC≡CH', 'pKa ≈ 25'), ('NH₃', 'pKa ≈ 38'), ('CH₄', 'pKa ≈ 50')],
  'Acetate spreads its charge over two oxygens; phenoxide spreads it into the ring; hydroxide has none of that help. Among the rest, charge on an sp carbon beats nitrogen only because of the 50% s character, and an sp³ carbanion is the least stable of all.')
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
  'Across a row, size barely changes, so electronegativity decides: the more electronegative atom holds the negative charge better.')
r(A, 'Most acidic C–H first: hybridization.', [
  ('HC≡CH (sp)', 'pKa ≈ 25'), ('H₂C=CH₂ (sp²)', 'pKa ≈ 44'), ('H₃C–CH₃ (sp³)', 'pKa ≈ 50')],
  'More s character holds the lone pair closer to the nucleus, which stabilizes the carbanion: sp (50% s) > sp² (33%) > sp³ (25%).')
r(A, 'Most acidic α-hydrogen first.', [
  ('pentane-2,4-dione', 'pKa ≈ 9'), ('ethyl acetoacetate', 'pKa ≈ 11'), ('diethyl malonate', 'pKa ≈ 13'), ('acetone', 'pKa ≈ 19'), ('ethyl acetate', 'pKa ≈ 25')],
  'Two carbonyls share the enolate charge better than one. Ketones beat esters because the ester oxygen already donates into its own carbonyl, so it accepts the charge less well.')
r(A, 'Most acidic first: alcohols.', [
  ('2,2,2-trifluoroethanol', 'pKa ≈ 12.4'), ('methanol', 'pKa ≈ 15.5'), ('ethanol', 'pKa ≈ 16'), ('tert-butanol', 'pKa ≈ 18')],
  'Fluorines stabilize the alkoxide inductively. Bulky alkoxides are harder for water to solvate, so tert-butanol is the weakest acid in solution.')
r(A, 'Most acidic first: mixed acids you should know cold.', [
  ('HCl', 'pKa ≈ −7'), ('H₃O⁺', 'pKa ≈ −1.7'), ('CH₃COOH', 'pKa ≈ 4.8'), ('NH₄⁺', 'pKa ≈ 9.2'), ('H₂O', 'pKa ≈ 15.7')],
  'Knowing a handful of anchor pKa values lets you predict the direction of almost any proton transfer: equilibrium favors the weaker acid.')
r(A, 'Most acidic first: substituted benzoic acids.', [
  ('4-nitrobenzoic acid', 'pKa ≈ 3.4'), ('4-chlorobenzoic acid', 'pKa ≈ 4.0'), ('benzoic acid', 'pKa ≈ 4.2'), ('4-methoxybenzoic acid', 'pKa ≈ 4.5')],
  'Electron-withdrawing groups stabilize the carboxylate; the methoxy group donates by resonance and makes the acid weaker.')
r(A, 'Most acidic first: protons on positive atoms.', [
  ('protonated ketone (R₂C=OH⁺)', 'pKa ≈ −7'), ('protonated alcohol (ROH₂⁺)', 'pKa ≈ −2'), ('pyridinium', 'pKa ≈ 5.2'), ('ammonium (R₃NH⁺)', 'pKa ≈ 10')],
  'The weaker the base it came from, the stronger the conjugate acid. A carbonyl oxygen is a very weak base; an amine nitrogen is a good one.')

# ---------- Basicity ----------
B = 'Basicity'
r(B, 'Strongest base first: anions across the second row.', [
  ('CH₃⁻', 'conj. acid pKa ≈ 50'), ('NH₂⁻', '≈ 38'), ('HO⁻', '≈ 15.7'), ('F⁻', '≈ 3.2')],
  'Strong bases are the conjugate bases of weak acids. The less electronegative the atom, the less it wants to hold the negative charge.')
r(B, 'Strongest base first: nitrogen lone pairs.', [
  ('cyclohexylamine', 'pKaH ≈ 10.6'), ('ammonia', 'pKaH ≈ 9.2'), ('pyridine', 'pKaH ≈ 5.2'), ('aniline', 'pKaH ≈ 4.6'), ('acetamide', 'pKaH ≈ −0.5')],
  "Alkyl amines are the strongest. Pyridine's lone pair is in an sp² orbital, held tighter. Aniline's lone pair is shared with the ring, and an amide's is tied up with the carbonyl.")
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
r(N, 'Best nucleophile first, in DMSO (polar aprotic).', [
  ('F⁻', 'fastest'), ('Cl⁻', ''), ('Br⁻', ''), ('I⁻', 'slowest')],
  'Without hydrogen bonding, the halides are "naked," and nucleophilicity follows basicity: fluoride is the strongest base, so it attacks fastest.')
r(N, 'Best nucleophile first: same row.', [
  ('H₂N⁻', 'strongest'), ('HO⁻', ''), ('F⁻', 'weakest')],
  'Across a row, nucleophilicity tracks basicity: the less electronegative atom shares its electrons more readily.')
r(N, 'Best nucleophile first: sulfur versus oxygen, charged versus neutral.', [
  ('CH₃S⁻', 'strongest'), ('CH₃O⁻', ''), ('CH₃SH', ''), ('CH₃OH', 'weakest')],
  'A negative charge makes any nucleophile much stronger than its neutral form. Sulfur is bigger and more polarizable than oxygen, so it wins in each pair.')
r(N, 'Best nucleophile first: getting bulkier.', [
  ('CH₃O⁻', 'strongest'), ('CH₃CH₂O⁻', ''), ('(CH₃)₂CHO⁻', ''), ('(CH₃)₃CO⁻', 'weakest')],
  "Basicity barely changes, but bulk makes backside attack hard. tert-Butoxide is a strong base and a poor nucleophile, which is why it's used to favor E2.")
r(N, 'Best nucleophile first: where does the charge go?', [
  ('CH₃CH₂O⁻', 'strongest'), ('PhO⁻', ''), ('CH₃COO⁻', ''), ('CH₃SO₃⁻', 'weakest')],
  'Every bit of resonance that spreads the charge makes the anion more stable, so less eager to attack. Sulfonates are so stable they are leaving groups, not nucleophiles.')
r(N, 'Best nucleophile first: nitrogen.', [
  ('H₂N⁻ (amide ion)', 'strongest'), ('CH₃NH₂', ''), ('NH₃', ''), ('PhNH₂ (aniline)', ''), ('CH₃CONH₂ (acetamide)', 'weakest')],
  "The anion is best. Alkyl groups push density onto nitrogen. Aniline's and especially acetamide's lone pairs are delocalized, so they attack sluggishly.")

# ---------- Leaving groups ----------
L = 'Leaving groups'
r(L, 'Best leaving group first: halides.', [
  ('I⁻', 'HI pKa ≈ −10'), ('Br⁻', 'HBr pKa ≈ −9'), ('Cl⁻', 'HCl pKa ≈ −7'), ('F⁻', 'HF pKa ≈ 3.2')],
  'Good leaving groups are weak bases. The weaker the C–X bond and the more stable the anion, the faster it leaves.')
r(L, 'Best leaving group first: a wide range.', [
  ('TfO⁻ (triflate)', 'TfOH pKa ≈ −14'), ('TsO⁻ (tosylate)', 'TsOH pKa ≈ −2.8'), ('Cl⁻', 'HCl pKa ≈ −7'), ('CH₃COO⁻', 'pKa ≈ 4.8'), ('HO⁻', 'pKa ≈ 15.7'), ('H₂N⁻', 'pKa ≈ 38')],
  'Sulfonates spread their charge over three oxygens; triflate adds three fluorines on top. In substitution reactions tosylate leaves faster than chloride, even though HCl is the stronger acid: the big, delocalized anion is easier to pull away. Hydroxide and amide almost never leave unless protonated first.')
r(L, 'Best leaving group first: what happens with acid?', [
  ('–OH₂⁺ (leaves as H₂O)', 'H₃O⁺ pKa ≈ −1.7'), ('–OCOCH₃ (leaves as acetate)', 'pKa ≈ 4.8'), ('–OH (leaves as HO⁻)', 'pKa ≈ 15.7'), ('–OCH₃ (leaves as CH₃O⁻)', 'pKa ≈ 15.5–16')],
  "Protonating an alcohol turns a terrible leaving group (hydroxide) into an excellent one (water). That's why alcohols need acid, or conversion to a tosylate, before substitution. Methoxide and hydroxide are about equally bad.")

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
  "An oxygen lone pair forms a full π bond to the cation (C=O⁺), which is better than allyl resonance. A vinyl cation's empty orbital is an sp orbital on a carbon that badly wants its electrons, so it's very unstable.")

# ---------- Radicals ----------
Rd = 'Radicals'
r(Rd, 'Most stable radical first.', [
  ('H₂C=CH–CH₂• (allyl)', 'C–H BDE ≈ 89'), ('(CH₃)₃C• (tertiary)', '≈ 96'), ('(CH₃)₂CH• (secondary)', '≈ 98'), ('CH₃CH₂• (primary)', '≈ 101'), ('CH₃• (methyl)', '≈ 105')],
  'A weaker C–H bond (lower bond dissociation energy, kcal/mol) means a more stable radical. Resonance beats hyperconjugation.')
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
  'Conjugated π bonds overlap and delocalize. Isolated ones are ordinary. In an allene the two π bonds are perpendicular and the central sp carbon is strained, so it is least stable.')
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
r(S, 'Highest enol content first.', [
  ('pentane-2,4-dione', '≈ 80% enol (neat)'), ('ethyl acetoacetate', '≈ 8%'), ('cyclohexanone', '≈ 10⁻⁵ %'), ('acetone', '≈ 10⁻⁶ %')],
  "A 1,3-dicarbonyl's enol is conjugated and held by an internal hydrogen bond. Simple ketones are almost entirely keto. Cyclohexanone's enol is a bit more favored than acetone's because its C=C is more substituted.")

# ---------- Substitution and elimination ----------
X = 'SN1, SN2, E1, E2'
r(X, 'Fastest SN2 first (with iodide in acetone).', [
  ('CH₃Br', ''), ('CH₃CH₂Br', ''), ('(CH₃)₂CHBr', ''), ('(CH₃)₃CBr', 'essentially no SN2')],
  'SN2 needs a clear path to the back of the carbon. Each substituent on the reacting carbon blocks it further; tertiary substrates are completely blocked.')
r(X, 'Fastest SN2 first: crowding one carbon away.', [
  ('CH₃CH₂Br', ''), ('CH₃CH₂CH₂Br', ''), ('(CH₃)₂CHCH₂Br', ''), ('(CH₃)₃CCH₂Br (neopentyl)', 'barely reacts')],
  'All four are primary, but branches on the β-carbon still crowd the path of the nucleophile. Neopentyl bromide is primary yet nearly unreactive by SN2.')
r(X, 'Fastest SN2 first: changing the leaving group.', [
  ('CH₃CH₂I', ''), ('CH₃CH₂Br', ''), ('CH₃CH₂Cl', ''), ('CH₃CH₂F', 'essentially inert')],
  'The C–X bond breaks in the rate-determining step, so the weakest bond and most stable halide win.')
r(X, 'Fastest SN1 first (solvolysis in aqueous ethanol).', [
  ('(CH₃)₃CBr', ''), ('(CH₃)₂CHBr', ''), ('CH₃CH₂Br', 'practically no SN1')],
  'The slow step makes the carbocation, so the rate follows carbocation stability, which is the reverse of the SN2 order.')
r(X, 'Fastest SN1 first: changing the solvent for tert-butyl chloride.', [
  ('water', ''), ('methanol', ''), ('ethanol', ''), ('acetone', '')],
  'Polar protic solvents stabilize both the carbocation and the leaving anion as the C–Cl bond ionizes. Water is the most polar and the best hydrogen-bond donor.')
r(X, 'Fastest E2 first (with ethoxide).', [
  ('(CH₃)₃CBr', ''), ('(CH₃)₂CHBr', ''), ('CH₃CH₂Br', '')],
  'E2 forms an alkene in the transition state; more substituted substrates give more substituted (more stable) alkenes and have more β-hydrogens. Unlike SN2, crowding around the carbon does not block a base reaching the edge hydrogens.')
r(X, 'Most SN2 product (vs E2) first, reacting 2-bromopropane with each.', [
  ('CH₃S⁻ in DMSO', 'mostly SN2'), ('CH₃CH₂O⁻ in ethanol', 'mostly E2'), ('(CH₃)₃CO⁻ in tert-butanol', 'almost all E2')],
  'Weakly basic, strongly nucleophilic anions such as thiolates substitute. Strong bases eliminate on secondary carbons, and a bulky base gives almost nothing but alkene.')

# ---------- Carbonyls ----------
K = 'Carbonyls'
r(K, 'Most reactive toward a nucleophile first.', [
  ('H₂C=O (formaldehyde)', ''), ('CH₃CHO (acetaldehyde)', ''), ('(CH₃)₂C=O (acetone)', ''), ('Ph₂C=O (benzophenone)', '')],
  'Alkyl groups donate density and add bulk; phenyl rings donate by resonance and are bulky too. Aldehydes beat ketones on both counts.')
r(K, 'Most reactive acyl derivative first.', [
  ('CH₃COCl (acid chloride)', ''), ('(CH₃CO)₂O (anhydride)', ''), ('CH₃COOCH₃ (ester)', ''), ('CH₃CONH₂ (amide)', ''), ('CH₃COO⁻ (carboxylate)', '')],
  'The better the group on the carbonyl donates into it (Cl barely, N strongly, O⁻ very strongly), the less electrophilic the carbonyl. A derivative can be made from anything above it, never from below.')
r(K, 'Most reactive toward hydration first.', [
  ('Cl₃CCHO (chloral)', 'hydrate strongly favored'), ('H₂C=O', 'mostly hydrate'), ('CH₃CHO', 'about half'), ('(CH₃)₂C=O', 'almost none')],
  'Electron-withdrawing groups make the carbonyl carbon more electrophilic and destabilize the C=O, so the hydrate wins. Donating alkyl groups do the reverse.')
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
  "Normal Diels–Alder reactions pair an electron-rich diene with an electron-poor dienophile. Each withdrawing group lowers the dienophile's LUMO, so the orbitals overlap better.")

# ---------- Physical properties ----------
P = 'Physical properties'
r(P, 'Highest boiling point first (similar molar mass).', [
  ('propanoic acid', '141 °C'), ('butan-1-ol', '117 °C'), ('butanal', '75 °C'), ('pentane', '36 °C')],
  'Carboxylic acids form hydrogen-bonded pairs; alcohols hydrogen-bond; aldehydes only have dipoles; alkanes only have dispersion forces.')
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
  'Removing H⁺ from cyclopentadiene gives an aromatic anion (6 π electrons), so it is about as acidic as an alcohol. Fusing benzene rings on (indene, fluorene) spreads things out but adds less. The cycloheptatrienyl anion would have 8 π electrons, so aromaticity doesn’t help, and propene’s allyl anion has only ordinary resonance.')
r('Carbocations', 'Most stable cation first: rings and aromaticity.', [
  ('tropylium (C₇H₇⁺)', 'aromatic, 6 π'), ('benzyl cation', 'resonance into a ring'), ('allyl cation', 'two resonance forms'), ('cyclopentadienyl cation', 'antiaromatic, 4 π')],
  'The tropylium ion is aromatic, so stable that its salts can be stored on a shelf. The cyclopentadienyl cation is antiaromatic and worse than an ordinary cation, even though it looks like it should have resonance.')
r('Aromatic rings', 'Most meta product first, when each is nitrated.', [
  ('nitrobenzene', '≈ 93% meta'), ('ethyl benzoate', '≈ 68% meta'), ('toluene', '≈ 4% meta'), ('anisole', 'under 2% meta')],
  'Electron-withdrawing groups direct meta, and the stronger the pull, the cleaner the meta selectivity. Donors such as methyl and methoxy send almost everything ortho and para.')
r('Diels–Alder', 'Fastest diene first (same dienophile).', [
  ('cyclopentadiene', 'locked s-cis'), ('2,3-dimethyl-1,3-butadiene', 'donors, mostly s-cis'), ('1,3-butadiene', 's-cis part of the time'), ('(Z)-1,3-pentadiene', 's-cis is crowded')],
  'The diene must be s-cis to react. A ring that holds it s-cis is fastest, and electron-donating groups on C2 and C3 help further. In (Z)-1,3-pentadiene, the methyl bumps into the hydrogen at C1 in the s-cis shape, so it reacts slowly.')

# ---------- Sprint 4: carbonyls (appended so earlier ids stay the same) ----------
r('Carbonyls', 'Most basic nitrogen first: amine, aromatic amine, amide, nitrile.', [
  ('CH₃CH₂NH₂ (ethylamine)', 'pKaH ≈ 10.7'), ('pyridine', 'pKaH ≈ 5.2'), ('CH₃CONH₂ (acetamide)', 'pKaH ≈ −0.5'), ('CH₃C≡N (acetonitrile)', 'pKaH ≈ −10')],
  'An sp³ amine nitrogen holds its lone pair loosely. In pyridine the lone pair sits in an sp² orbital, held closer. An amide nitrogen shares its lone pair with the C=O (and amides protonate on oxygen). A nitrile lone pair is in an sp orbital, 50% s, and is barely basic at all.')
r('Carbonyls', 'Highest C=O stretching frequency first (IR).', [
  ('CH₃COCl (acid chloride)', '≈ 1800 cm⁻¹'), ('CH₃COOCH₃ (ester)', '≈ 1740 cm⁻¹'), ('(CH₃)₂C=O (ketone)', '≈ 1715 cm⁻¹'), ('CH₃CONH₂ (amide)', '≈ 1660 cm⁻¹')],
  'The more a neighboring atom donates into the carbonyl by resonance, the more single-bond character the C=O has, and the lower it stretches. Chlorine donates least and withdraws inductively, so the acid chloride C=O is the stiffest; nitrogen donates most.')
r('Carbonyls', 'Most acidic first: substituted benzoic acids.', [
  ('4-nitrobenzoic acid', 'pKa ≈ 3.4'), ('4-chlorobenzoic acid', 'pKa ≈ 4.0'), ('benzoic acid', 'pKa ≈ 4.2'), ('4-methoxybenzoic acid', 'pKa ≈ 4.5')],
  'Electron-withdrawing groups pull density away from the carboxylate and stabilize it, so the acid is stronger. A para methoxy group donates by resonance and makes the acid slightly weaker than benzoic acid.')
r('Carbonyls', 'Best leaving group from a tetrahedral intermediate first.', [
  ('Cl⁻ (from an acid chloride)', 'HCl pKa ≈ −7'), ('CH₃COO⁻ (from an anhydride)', 'CH₃COOH pKa ≈ 4.8'), ('CH₃O⁻ (from an ester)', 'CH₃OH pKa ≈ 15.5'), ('NH₂⁻ (from an amide)', 'NH₃ pKa ≈ 38')],
  'A good leaving group is a weak base, so look at the pKa of its conjugate acid. This order is also why acid chlorides make anhydrides, esters and amides, and never the reverse.')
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
  'An alkyl group donates electrons and makes the lone pair more available than in ammonia. Pyridine’s lone pair is in an sp² orbital, held closer to N. Aniline’s lone pair is shared with the ring, and an amide’s is shared with the C=O, so amides are barely basic at all.')
r('Amine basicity', 'Most basic first: para-substituted anilines.', [
  ('4-methoxyaniline', 'pKaH ≈ 5.3'), ('4-methylaniline', 'pKaH ≈ 5.1'), ('aniline', 'pKaH ≈ 4.6'), ('4-chloroaniline', 'pKaH ≈ 4.0'), ('4-nitroaniline', 'pKaH ≈ 1.0')],
  'Donating groups push electron density toward nitrogen and make its lone pair more available. A para nitro group pulls the lone pair into itself by resonance, so 4-nitroaniline is a very weak base.')
r('Amine basicity', 'Most basic first: the hybridization of nitrogen.', [
  ('piperidine (sp³ N)', 'pKaH ≈ 11.1'), ('pyridine (sp² N)', 'pKaH ≈ 5.2'), ('acetonitrile (sp N)', 'pKaH ≈ −10')],
  'More s character holds the lone pair closer to the nucleus and makes it less available for a proton: sp³ > sp² > sp.')
r('Amine basicity', 'Most basic first: is the lone pair part of an aromatic ring?', [
  ('pyrrolidine', 'pKaH ≈ 11.3'), ('imidazole', 'pKaH ≈ 7.0'), ('pyridine', 'pKaH ≈ 5.2'), ('pyrrole', 'pKaH ≈ −3.8')],
  'Pyrrolidine is an ordinary sp³ amine. Imidazole’s basic nitrogen is sp², and its protonated form is stabilized by resonance between the two nitrogens. Pyrrole’s lone pair is one of its six aromatic π electrons; protonating it would destroy aromaticity, so pyrrole is not basic.')

json.dump(R, open(sys.argv[1], 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
from collections import Counter
print(len(R), 'sets', dict(Counter(x['cat'] for x in R)))
