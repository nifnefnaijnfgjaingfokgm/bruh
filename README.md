# Hydride & Seek

A free organic chemistry study site. In a reduction, NaBH₄ or LiAlH₄ delivers a hydride (H⁻) to a carbonyl carbon; studying here is hide and seek with electrons.

- **Topics:** 27 units from bonding to polymers (`guide/`), each with a goal, key points and practice questions.
- **Review:** spaced-repetition cards built from the guide's flashcards and practice questions.
- **Molecules:** type a name and turn the structure around in 3D. Lookup order:
  1. PubChem name match (common, trade and many systematic names).
  2. OPSIN reads the name as IUPAC and returns SMILES; PubChem is asked for that structure.
  3. For a structure PubChem doesn't have, the NCI/CADD resolver builds the 3D model.
- **Progress** stays in the browser (localStorage). No account, no tracking.

The content has not yet been reviewed by a chemist. The site has Flag buttons that collect suspected mistakes locally.

## Run it

Any static server works, for example:

```
python -m http.server 8330
```

Then open http://localhost:8330/.

## Files

| Path | What it is |
| --- | --- |
| `index.html`, `style.css`, `icon.svg` | Page shell |
| `js/app.js` | Routes and pages |
| `js/md.js` | Markdown renderer for the guide's files |
| `js/store.js` | Progress and the review schedule |
| `js/mol.js` | Name → structure → 3D lookups |
| `guide/` | The study guide: `index.json`, `flashcards.tsv`, chapters, glossary, quick reference |
| `vendor/3Dmol-min.js` | 3Dmol.js 3.0.0 (BSD-3-Clause, see `vendor/3Dmol-LICENSE.txt`) |

## Paid tiers later

Everything here is free. Anything added later must keep data sources commercially usable (no NonCommercial licenses).

## Features added (v2)

- FSRS scheduling with Again/Hard/Good/Easy, undo, target recall and max-interval settings.
- Reagent deck (`data/reagents.json`) and a filterable reagent table; extra practice questions per topic (`data/practice.json`).
- Naming drill: structures from `data/names.json` (built by `tools/build_names.py`); typed names are checked by comparing OPSIN InChIKeys.
- Stats (30-day history, 14-day forecast, retention, streak, per-topic mastery), search, own cards, progress import/export.
- Play: daily challenge (seeded by date), Reagent Rush, Reagent Match, badges. Drawing: structure sketcher (`js/sketch.js`) for the drawing drill and lookup by drawing; scratch pad (`js/pad.js`) on reviews and practice.
- Offline: `sw.js`, `manifest.webmanifest`, and `offline.json` (regenerate with `python tools/offline.py`).

## Features added (v3)

- **Arrow pushing** (`#/mech`, `js/mech.js`): drag electrons from lone pairs and bonds to atoms or bonds, then check. 21 mechanisms, 63 steps (SN1, SN2, E1, E2, HBr and Br₂ addition, hydroboration, NaBH₄, Grignard, cyanohydrin, acyl substitution, saponification, aldol, enolate alkylation, bromination of benzene, acylium ions, Diels–Alder, epoxide opening, Wittig, tautomerization, decarboxylation). Data in `data/mechanisms.json`, built by `tools/build_mech.py`, which also checks that every arrow points at a real atom, bond or lone pair.
- **Rank it** (`#/rank`): 61 ordering drills in 12 categories (acidity, basicity, nucleophiles, leaving groups, carbocations, radicals, stability, SN1/SN2/E1/E2, carbonyls, aromatic rings, physical properties, oxidation level), each with values and an explanation. Data in `data/rankings.json`, built by `tools/build_rank.py`.
- **Molecule games:** Isomer Hunt (draw every constitutional isomer of a formula), Group Seek (spot the functional groups), pKa Duel, Molecule Memory.
- **Look and feel:** four themes (Lab notebook, Fume hood, Litmus, Chalkboard), Hy the hydride mascot, molecule of the day, and badges as a periodic table. Tips and game data are in `data/fun.json`.

## Features added (v4)

- **Reactions** (`#/rxn`): 73 predict-the-product problems (draw the major product; it is checked by InChIKey) and 20 multi-step syntheses (43 steps, pick each reagent). Data in `data/reactions.json`, built by `tools/build_rxn.py`.
- **Interactive reviews:** mechanism steps, ranking sets and reaction problems join the review schedule once tried, and are solved interactively during review with a suggested grade.
- **Customize panel and phone header** (`js/prefs.js`): accent color, font, text size, spacing, top-bar behavior, animations, menu order, review keys, swipe grading, custom CSS and a settings file; three more themes.
