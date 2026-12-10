# Organic chemistry quick reference

[Study guide](README.md) · [Glossary](glossary.md)

## Decode a new problem

1. **Draw the whole structure.** Mark formal charges, the relevant hydrogens, likely π systems, and any stereocenters.
2. **Choose the reaction site.** Identify the electron source and sink. Ask whether proton transfer precedes the main reaction.
3. **Draw the mechanism.** Track atoms, charge, and electron pairs. If two pathways are plausible, compare substrate, reagent, solvent, and geometry.
4. **Check the product.** Confirm carbon count, connectivity, regiochemistry, stereochemistry, and the effect of workup.

## Electron count and acidity

| Check | How to use it | Review |
| --- | --- | --- |
| Formal charge | Valence electrons − nonbonding electrons − ½(bonding electrons) | [Ch. 1](chapters/01-electrons-and-bonds.md) |
| Degree of unsaturation | For a formula containing C, H, N and halogens X, calculate (2C + 2 + N − H − X)/2. Oxygen and sulfur are omitted in the usual formula calculation. | [Ch. 2](chapters/02-molecular-representations.md) |
| Proton-transfer direction | For HA + B⁻ ⇌ A⁻ + HB, estimate log₁₀ K as pKₐ(HB) − pKₐ(HA) using values from the same solvent. | [Ch. 3](chapters/03-acids-and-bases.md) |
| Resonance check | Keep total charge and atom connectivity fixed, then verify valence in each contributor. | [Ch. 2](chapters/02-molecular-representations.md) |

## Substitution and elimination

| Path | Clues favoring the path | Verification |
| --- | --- | --- |
| SN2 | Unhindered electrophile and effective nucleophile | Show backside attack and inversion at the reacting stereocenter. |
| SN1 | Substrate ionizes to a relatively stable carbocation | Check for rearrangement and attack on either carbocation face. |
| E2 | Strong base and an accessible β-H | Check anti-periplanar geometry, especially for a cyclohexane chair. |
| E1 | Substrate ionizes, often under conditions that also allow SN1 | Check rearrangement and compare the feasible alkene products. |

Secondary electrophiles often require comparing several pathways. Start with [Ch. 7](chapters/07-substitution-and-elimination.md).

## Predict the product of an alkene reaction

| Transformation | Useful prediction |
| --- | --- |
| Typical acid-catalyzed hydration | Markovnikov alcohol. Check for rearrangements. |
| Hydroboration–oxidation | Anti-Markovnikov alcohol with syn addition across the original π bond. |
| Bromination or halohydrin formation | Anti addition from opening a bridged intermediate. In a typical halohydrin, OH ends up on the more substituted carbon. |
| Catalytic hydrogenation | Reduction to an alkane, generally with syn delivery of hydrogen. |
| Ozonolysis with reductive workup | Cleave the alkene and draw a carbonyl at each former alkene carbon. |

Use [Ch. 8](chapters/08-alkene-reactions.md) for mechanisms and [Ch. 9](chapters/09-alkynes.md) for the corresponding alkyne chemistry.

## Find a functional group from spectra

| Evidence | Typical use |
| --- | --- |
| Formula or molecular-ion mass | Constrain molecular weight, elemental composition, and possible unsaturation. |
| IR near 1700 cm⁻¹ | Look for C=O. The type of carbonyl and conjugation affect the position. |
| Broad IR around 3200–3600 cm⁻¹ | Check for alcohol O–H. A carboxylic acid O–H is commonly very broad and extends lower. |
| M and M+2 close to 1:1 | Consider one bromine. Around 3:1 suggests one chlorine. |
| ¹H integration and splitting | Use the proton ratio and local coupling pattern to build fragments. |
| ¹³C signal count | Estimate the number of distinct carbon environments, accounting for symmetry. |

Read [Ch. 14](chapters/14-ir-and-mass-spectrometry.md) and [Ch. 15](chapters/15-nmr.md).

## Three places to attack a carbonyl system

| Site | Typical outcome | Review |
| --- | --- | --- |
| Aldehyde or ketone carbonyl carbon | Direct addition gives an alkoxide or corresponding protonated product. | [Ch. 19](chapters/19-aldehydes-and-ketones.md) |
| Acyl carbon of an acid derivative | Addition followed by elimination can replace a leaving group. | [Ch. 20](chapters/20-carboxylic-acid-derivatives.md) |
| β-Carbon of a conjugated carbonyl | Conjugate addition creates a new bond at β and typically restores the carbonyl after workup. | [Ch. 21](chapters/21-enols-and-enolates.md) |

The α-carbon is a separate site. It can become nucleophilic when the corresponding enolate forms.

## Mixed practice

1. A formula is C₄H₈O. IR has a strong absorption near 1715 cm⁻¹. The simplified proton spectrum has a 3H singlet, 2H quartet, and 3H triplet. Propose a structure.
2. You need an ethyl group on the carbon skeleton of a terminal alkyne. Which electrophile class is a good partner for the acetylide, and why?
3. A cyclohexyl leaving group is equatorial in the predominant chair. What must you check before drawing an E2 alkene?
4. An unknown aromatic substituent deactivates its ring but directs ortho/para. Name a class that fits and explain the two effects.
5. A proposed aldol product shows an OH group two carbons away from the carbonyl carbon and a new C–C bond. Which reactant supplied the carbon that now bears OH?

<details>
<summary>Show answers</summary>

1. **2-Butanone.** The formula allows one unsaturation. The strong IR absorption is consistent with a carbonyl. The acetyl methyl is the singlet and the ethyl group accounts for the quartet and triplet. [Spectral interpretation](chapters/15-nmr.md)
2. **An unhindered primary ethyl electrophile with a suitable leaving group.** Acetylide attacks by SN2. Hindered electrophiles are more likely to give elimination. [Alkynes](chapters/09-alkynes.md)
3. **The accessible axial-leaving-group conformer and an adjacent axial β-H pointing the other way.** This gives the anti-periplanar arrangement. If both adjacent sites are possible, compare the resulting alkenes. [Substitution and elimination](chapters/07-substitution-and-elimination.md)
4. **Halogens.** Inductive withdrawal deactivates the ring, while lone-pair donation stabilizes the ortho/para arenium ions relative to the meta alternative. [Aromatic substitution](chapters/18-aromatic-substitution.md)
5. **The attacked carbonyl partner.** Its former carbonyl carbon becomes the carbon carrying OH. The attacking enolate retains its carbonyl. [Enols and enolates](chapters/21-enols-and-enolates.md)

</details>
