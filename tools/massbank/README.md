# Experimental mass spectra

© Empa - Air Pollution / Environmental Technology. HALOHUNTER.

Begley Alina, Constantin Lionel, Myriam Guillevic, Schlauri Paul, Schneider Livia, Reimann Stefan.

[MassBank 2026.11](https://zenodo.org/records/24082491) · [Empa collection](https://github.com/MassBank/MassBank-data/tree/2026.11/Empa_Air_Pollution).

Each of these eight records specifies **CC BY**. See [MassBank record licenses, section 2.1.5](https://github.com/MassBank/MassBank-documentation/blob/dev/MassBankRecordFormat.md#215-license) and [Creative Commons Attribution](https://creativecommons.org/licenses/by/4.0/). The source records omit a version number. The site's copyright notice leaves these terms unchanged. Retain this attribution and indicate changes when redistributing the peak data.

| Sample | Formula | Peaks | Original file |
| --- | --- | ---: | --- |
| Chloromethane | CH3Cl | 12 | [MSBNK-Empa_Air_Pollution-EAP__CH3CL](https://github.com/MassBank/MassBank-data/blob/2026.11/Empa_Air_Pollution/MSBNK-Empa_Air_Pollution-EAP__CH3CL.txt) |
| Bromomethane | CH3Br | 10 | [MSBNK-Empa_Air_Pollution-EAP__CH3BR](https://github.com/MassBank/MassBank-data/blob/2026.11/Empa_Air_Pollution/MSBNK-Empa_Air_Pollution-EAP__CH3BR.txt) |
| Dichloromethane | CH2Cl2 | 23 | [MSBNK-Empa_Air_Pollution-EAP__CH2CL2](https://github.com/MassBank/MassBank-data/blob/2026.11/Empa_Air_Pollution/MSBNK-Empa_Air_Pollution-EAP__CH2CL2.txt) |
| Dibromomethane | CH2Br2 | 8 | [MSBNK-Empa_Air_Pollution-EAP__CH2BR2](https://github.com/MassBank/MassBank-data/blob/2026.11/Empa_Air_Pollution/MSBNK-Empa_Air_Pollution-EAP__CH2BR2.txt) |
| Chloroethane | C2H5Cl | 28 | [MSBNK-Empa_Air_Pollution-EAP__CHLOROETHANE](https://github.com/MassBank/MassBank-data/blob/2026.11/Empa_Air_Pollution/MSBNK-Empa_Air_Pollution-EAP__CHLOROETHANE.txt) |
| Bromoethane | C2H5Br | 31 | [MSBNK-Empa_Air_Pollution-EAP__BROMOETHANE](https://github.com/MassBank/MassBank-data/blob/2026.11/Empa_Air_Pollution/MSBNK-Empa_Air_Pollution-EAP__BROMOETHANE.txt) |
| Chlorobenzene | C6H5Cl | 43 | [MSBNK-Empa_Air_Pollution-EAP__CHLOROBENZENE](https://github.com/MassBank/MassBank-data/blob/2026.11/Empa_Air_Pollution/MSBNK-Empa_Air_Pollution-EAP__CHLOROBENZENE.txt) |
| 1,1-Dichloroethene | C2H2Cl2 | 36 | [MSBNK-Empa_Air_Pollution-EAP__1_1_DICHLOROETHENE](https://github.com/MassBank/MassBank-data/blob/2026.11/Empa_Air_Pollution/MSBNK-Empa_Air_Pollution-EAP__1_1_DICHLOROETHENE.txt) |

## What the lesson displays

These files retain the original bytes of the source records. The [builder](../build_measured.py) checks the git blob identifiers from the release, accessions, license, acquisition parameters, count, order and positive values. It copies selected metadata and all 191 m/z and intensity pairs to [measured.json](../../data/measured.json). The HTML lesson includes each accession, exact source link, record date, sample identifiers, instrument, ionization, chromatography, author and license details. The full records carry further method details.

The table preserves the published intensities. The plotted height is 100 times the intensity divided by the maximum intensity in that spectrum. The zoom maintains that denominator. The independent model uses nominal integer masses and the site's existing Cl and Br patterns. Only the molecular ion and its major halogen variants appear in that model. The measured range is cropped to show all listed peaks. These are processed peak lists. The instrument baseline, line shapes and unreported peaks cannot be reconstructed from them.

Isomentor added the plots, model, exercises and interpretations. For these samples the comparison uses the largest signal less than 0.3 m/z from each expected nominal position. The smaller-ion question considers peaks rounding to a mass below M. The possible fragment formulas illustrate interpretations. Mass alone cannot establish an ion's identity or fragmentation pathway. The exercise is specific to these eight lists and singly charged assignments.

## Teaching and review

1. Start at `#/spec/measured/dichloromethane`. Locate M, M + 2 and M + 4, then find a prominent signal below them. Switch views and describe which signals the model omits. Compare with dibromomethane, whose center peak is taller than M.
2. For a first check, choose a practice sample the learner has never seen. Before showing results ask the learner to identify a lower-mass signal and explain why it can appear, then locate the actual M + 2 and explain its difference from the nominal value. Each correct pair earns one point. Record any hints separately. A second attempt is for practice.
3. For 1,1-dichloroethene, verify that zoom preserves 100% at the full spectrum's base peak. The measured M and M + 2 heights are about 59.8% and 38.2%. Their ratio, using unrounded intensities, is about 63.8%. Check that the explanation distinguishes these denominators.
4. Before using this lesson for assessment, have an instructor review the source assignments and all distractors. An automated check of the answer key cannot establish whether students can explain a new spectrum without cues.

Further reading includes [OpenStax on interpreting mass spectra](https://openstax.org/books/organic-chemistry/pages/12-2-interpreting-mass-spectra) and [LibreTexts on halogen isotope patterns](https://chem.libretexts.org/Bookshelves/Analytical_Chemistry/Supplemental_Modules_%28Analytical_Chemistry%29/Instrumentation_and_Analysis/Mass_Spectrometry/Organic_Compounds_Containing_Halogen_Atoms).
