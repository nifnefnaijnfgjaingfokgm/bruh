# 15. Nuclear magnetic resonance spectroscopy

[Study guide](../README.md) · [Quick reference](../quick-reference.md) · [Glossary](../glossary.md)

Use NMR signal count, shifts, integration, splitting and connectivity to build and test a structure.

Review first if needed [Ch. 2](../chapters/02-molecular-representations.md) · [Ch. 4](../chapters/04-alkanes-and-cycloalkanes.md) · [Ch. 5](../chapters/05-stereoisomerism.md) · [Ch. 14](../chapters/14-ir-and-mass-spectrometry.md)

## What to learn

- Start with symmetry and count distinct proton or carbon environments. Compare chemical shifts with the expected electronic surroundings.
- In a typical proton spectrum, integration gives relative proton counts. For simple first-order coupling to n equivalent neighboring protons, expect n+1 lines. Overlap, exchange and nonequivalent neighbors can complicate that pattern.
- Use coupling constants to pair coupled signals and compare the measured splitting pattern with the proposed neighbors. Routine proton-decoupled ¹³C spectra are useful for counting environments and assigning carbon types by shift.
- Test the whole spectrum against the formula, unsaturation and IR. Each assigned signal should have a plausible shift, integral and connectivity.

## Counting signals

Two H (or two C) give one signal when some symmetry of the molecule swaps them: a mirror plane, a rotation axis, or fast rotation about a single bond (the three H of a CH₃ are always equivalent). To test a pair, imagine replacing each in turn with a different atom, say Z. If the two new structures are identical or mirror images, the pair is equivalent. If they are diastereomers, the pair is diastereotopic and can give two signals.

- p-Xylene: 2 ¹H signals (the CH₃ groups and the four ring H) and 3 ¹³C signals.
- Ethyl acetate: 3 ¹H signals and 4 ¹³C signals.
- Propene: 4 ¹H signals, because the two =CH₂ hydrogens differ: one is cis to the CH₃, the other trans.
- A CH₂ next to a stereocenter, as in 2-butanol, holds two diastereotopic H. Introductory counts usually treat them as one signal; a real spectrum may split them.

## Where ¹H signals fall

| δ (ppm) | Kind of H |
| --- | --- |
| 0.9–1.8 | on sp³ carbon with only carbon and H nearby (CH₃ < CH₂ < CH) |
| 2.0–2.7 | next to C=O, C=C, a benzene ring or C≡N |
| 2.2–3.0 | next to an amine N |
| 3.3–4.5 | on carbon bonded to O or a halogen (an ester's O–CH₂ is near 4.1) |
| 4.5–6.5 | on an alkene carbon |
| 6.5–8.5 | on a benzene ring |
| 9–10 | aldehyde H |
| 10–13 | carboxylic acid O–H |
| 1–5 (variable) | alcohol O–H and amine N–H, often broad |

Shifts add up roughly. Each electronegative atom or π group nearby pulls electron density from the H and moves its signal downfield (to higher δ): CH₃Cl is near 3.1, CH₂Cl₂ near 5.3. A benzene ring's circulating π electrons add a field that deshields the H on its edge, which is why ring H sit so far downfield. Electron-donating groups on the ring (OH, OCH₃, NH₂) move ring H back upfield; C=O and NO₂ move them further downfield.

## Integration

The area under each signal is proportional to the number of H it represents. Integrals give a ratio, not absolute numbers: divide by the smallest, then scale so the total matches the H count of the formula. A 2 : 3 ratio in a compound with 10 H means 4H and 6H.

## Splitting

A signal is split by the H on neighboring atoms (usually three bonds away). With n equivalent neighbors, a first-order signal shows n+1 lines, with heights from Pascal's triangle: a doublet 1 : 1, a triplet 1 : 2 : 1, a quartet 1 : 3 : 3 : 1. The spacing is the coupling constant J, in Hz, and two signals that split each other share the same J.

Equivalent H don't split each other, and O–H and N–H usually neither split nor get split, because they exchange between molecules too fast.

Patterns worth knowing by sight:

| Pattern | Group |
| --- | --- |
| 2H quartet + 3H triplet | ethyl, –CH₂CH₃ |
| 1H septet + 6H doublet | isopropyl, –CH(CH₃)₂ |
| 9H singlet near 1 ppm | tert-butyl |
| 3H singlet near 2.1 | CH₃ on a C=O |
| 3H singlet near 3.7–3.9 | OCH₃ (an ester or an aryl ether) |
| two 2H doublets, 6.5–8 ppm | a para-disubstituted benzene ring |

When a proton has neighbors that couple with different J values, each set splits it separately: a doublet of doublets (dd), a doublet of quartets (dq), and so on. Typical values: neighbors on sp³ carbons about 7 Hz; across a double bond, trans 12–18 Hz and cis 6–12 Hz; ortho ring H 7–9 Hz. When several neighbors with similar J overlap, the result is simply called a multiplet.

## ¹³C NMR

Routine ¹³C spectra are proton-decoupled, so every carbon environment appears as a single line, and peak heights don't count carbons reliably. Use the ¹³C spectrum to count carbon environments and to sort carbons by type.

| δ (ppm) | Kind of carbon |
| --- | --- |
| 0–50 | sp³ carbon with only carbon and H nearby |
| 40–90 | sp³ carbon bonded to O, N or a halogen |
| 65–90 | alkyne carbon |
| 110–125 | nitrile carbon |
| 100–160 | alkene and aromatic carbon |
| 160–185 | C=O of acids, esters and amides |
| 190–220 | C=O of aldehydes and ketones |

## Solving a structure: a routine

1. From the formula, work out the degrees of unsaturation.
2. From the IR, name the groups: C=O and its type, O–H, N–H, C≡N.
3. Count the ¹H signals and scale the integrals to the formula's H.
4. Read each signal's shift and splitting, and name the pieces: ethyl, isopropyl, OCH₃, a monosubstituted ring.
5. Join the pieces so that every atom of the formula is used, then check the structure against every signal, the ¹³C count and the unsaturation. If one signal doesn't fit, the structure is wrong.

## Practice

Try these before opening the answers.

1. What simple ¹H NMR pattern is expected for the ethyl fragment –CH₂CH₃ when it is isolated from additional couplings?

<details>
<summary>Show answers</summary>

1. A 2H quartet for CH₂ and a 3H triplet for CH₃. They share the same coupling constant.

</details>


← [14. Infrared spectroscopy and mass spectrometry](../chapters/14-ir-and-mass-spectrometry.md) · [16. Conjugated π systems and pericyclic reactions](../chapters/16-conjugation-and-pericyclic-reactions.md) →
