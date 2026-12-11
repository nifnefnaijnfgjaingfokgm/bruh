# 14. Infrared spectroscopy and mass spectrometry

[Study guide](../README.md) · [Quick reference](../quick-reference.md) · [Glossary](../glossary.md)

Combine a molecular mass or formula with IR signals to narrow the functional groups in a structure.

Review first if needed [Ch. 1](../chapters/01-electrons-and-bonds.md) · [Ch. 2](../chapters/02-molecular-representations.md) · [Ch. 12](../chapters/12-alcohols-and-phenols.md)

## What to learn

- IR absorption depends on a change in dipole during a vibration. Use approximate diagnostic regions and peak shape together. A common carbonyl is near 1700 cm⁻¹ and an alcohol O–H is often broad around 3200–3600 cm⁻¹.
- The molecular ion in electron-ionization mass spectrometry gives the molecular mass if visible. The base peak is the most intense ion and can be a fragment.
- Check isotope patterns. A single chlorine gives an M to M+2 intensity ratio near 3:1, and a single bromine gives a ratio near 1:1.
- Combine molecular formula, unsaturation, IR, and credible fragment ions. Use NMR to discriminate among structures compatible with the same functional groups.

## Reading an IR spectrum

An IR spectrum plots how much light gets through (% transmittance) against wavenumber, from 4000 cm⁻¹ on the left to about 500 cm⁻¹ on the right. Absorptions point down. Stiffer bonds and lighter atoms vibrate at higher wavenumbers, so bonds to H sit at the left, triple bonds in the middle, double bonds next, and single bonds between heavy atoms in the crowded fingerprint region below 1500 cm⁻¹.

| Region (cm⁻¹) | Bond | What it looks like |
| --- | --- | --- |
| 3200–3550 | O–H of an alcohol or phenol | strong, broad and rounded (hydrogen bonding) |
| 2500–3300 | O–H of a carboxylic acid | very broad; it runs under the C–H bands |
| 3300–3500 | N–H of an amine or amide | narrower than O–H; NH₂ gives two bands, N–H one |
| about 3300 | ≡C–H of a terminal alkyne | strong and sharp |
| 3000–3100 | =C–H of an alkene or benzene ring | weak, just above 3000 |
| 2850–2960 | C–H on sp³ carbon | in almost every organic compound, so it rarely helps |
| about 2720 and 2820 | C–H of an aldehyde | a weak pair; with a C=O band it points to an aldehyde |
| 2210–2260 | C≡N | medium and sharp |
| 2100–2260 | C≡C | weak, and often missing when the alkyne is internal |
| 1650–1820 | C=O | strong; where it falls tells the type |
| 1600–1680 | C=C | medium to weak; a benzene ring adds bands near 1600 and 1500 |
| 1000–1300 | C–O | strong, but inside the fingerprint region |

A band's strength depends on how much the dipole changes during the vibration. That is why C=O is always strong, while the C≡C of a symmetric internal alkyne may not show at all.

### Telling carbonyl compounds apart

| Compound | C=O (cm⁻¹) | Other clues |
| --- | --- | --- |
| Acid chloride | about 1800 | no O–H, no C–H pair |
| Anhydride | two bands, about 1820 and 1760 | C–O near 1050–1300 |
| Ester | about 1740 | strong C–O near 1200 |
| Aldehyde | about 1725 | weak C–H pair at 2720 and 2820 |
| Ketone | about 1715 | nothing else special |
| Carboxylic acid | about 1710 | very broad O–H from 2500 to 3300 |
| Amide | 1650–1690 | N–H bands if the N carries H |

The order follows the C=O bond strength. An amide's nitrogen donates its lone pair into the C=O, which gives the C–O bond some single-bond character and lowers the frequency. Chlorine pulls electron density away by induction and donates poorly, so an acid chloride's C=O stays stiff. Conjugation with a C=C or a benzene ring lowers any C=O band by about 20–30 cm⁻¹ (acetophenone absorbs near 1685).

### A routine for IR

1. Look at 1650–1820 first. A strong band there means C=O; its position and the other clues give the type.
2. Look above 3000. A broad band means O–H (very broad and reaching 2500 for an acid); sharper bands mean N–H or ≡C–H.
3. Check 2100–2260 for a triple bond.
4. Use the fingerprint region only to confirm, for example a strong C–O band for an ester or ether.

## Mass spectrometry: four quick checks

In electron-ionization mass spectrometry the molecule loses one electron to give the molecular ion, M⁺·, which can break into fragments. Only the ions are detected. The tallest peak is the base peak; the molecular ion is the peak of highest m/z (apart from isotope peaks), and it can be small.

**1. The nitrogen rule.** With the common masses (C 12, H 1, N 14, O 16), a molecule with an odd molecular mass has an odd number of nitrogen atoms. An even mass means zero or an even number of N.

**2. Isotope patterns.** Chlorine is about three parts ³⁵Cl to one part ³⁷Cl, so one Cl gives an M+2 peak about a third the height of M. Bromine is about half ⁷⁹Br and half ⁸¹Br, so one Br gives M and M+2 of nearly equal height. Two Cl give M : M+2 : M+4 of about 9 : 6 : 1; two Br give about 1 : 2 : 1.

**3. Degrees of unsaturation.** For a formula with C carbons, H hydrogens, N nitrogens and X halogens, the number of rings plus π bonds is (2C + 2 + N − H − X) / 2. Oxygen and sulfur don't change it. Four or more usually means a benzene ring. Example: C₈H₈O has (16 + 2 − 8) / 2 = 5, which fits a benzene ring plus one C=O.

**4. Common losses.** The difference between M and a large fragment often names the piece that left:

| Loss | Piece lost | Typical source |
| --- | --- | --- |
| 15 | ·CH₃ | methyl next to a branch or a C=O |
| 17 | ·OH | carboxylic acids |
| 18 | H₂O | alcohols |
| 28 | CO or C₂H₄ | ketones, McLafferty rearrangement |
| 29 | ·C₂H₅ or ·CHO | ethyl ketones and esters; aldehydes |
| 31 | ·OCH₃ | methyl esters and ethers |
| 43 | ·C₃H₇ or CH₃CO· | propyl groups; methyl ketones |
| 45 | ·OCH₂CH₃ or ·COOH | ethyl esters; carboxylic acids |

Cleavage next to a C=O (α-cleavage) gives a resonance-stabilized acylium ion, R–C≡O⁺, so ketones and esters show strong peaks for those ions (CH₃CO⁺ at 43, C₆H₅CO⁺ at 105). A benzene ring often shows C₆H₅⁺ at 77, and a benzyl group shows m/z 91.

## Practice

Try these before opening the answers.

1. A molecular-ion cluster has M and M+2 peaks of nearly equal height. Which common halogen does that suggest?

<details>
<summary>Show answers</summary>

1. One bromine atom. Its two abundant isotopes have similar natural abundances.

</details>


← [13. Ethers, epoxides, thiols and sulfides](../chapters/13-ethers-epoxides-and-sulfur.md) · [15. Nuclear magnetic resonance spectroscopy](../chapters/15-nmr.md) →
