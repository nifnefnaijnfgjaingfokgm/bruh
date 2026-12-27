# Isomentor

A free organic chemistry study site. The name is isomer + mentor. It was called Hydride & Seek until December 2026; the repository, web address and storage keys (`hydride-seek-*`) keep the old name so nobody's saved progress is lost.

- **Topics:** 27 units from bonding to polymers (`guide/`), each with a goal, key points and practice questions.
- **Mixed practice:** sets of ten problems grouped by pattern. Miss one and you get a different problem on the same pattern.
- **Review cards (optional):** spaced-repetition cards built from the guide's flashcards and practice questions.
- **Molecules** links the atoms in a drawing to a rotatable model. Search the course collection or reopen a cached result locally. Choosing an online lookup sends the name or structure to PubChem and, when necessary, OPSIN or the NCI/CADD resolver.
- **Practice** includes six branched-alkane naming examples and an untimed reagent game with optional course maps, topic filters and reverse questions for missed changes.
- **Progress** stays in the browser (localStorage). No account. Section visit counts via GoatCounter are optional and off by default. See Settings and about. The learning summaries are computed locally.
- **Feedback:** a form for ideas, problems and mistakes (`#/feedback`), linked from the footer and from every flag. It needs no account.

The content has not yet been reviewed by a chemist. Flag buttons save suspected mistakes in the browser, and the learner can then send them from the Feedback page.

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
| `js/collection.js`, `js/molecule-view.js`, `js/mol.js` | Local index, linked views, saved and optional online lookups |
| `js/numbering.js`, `js/reagent-study.js` | Parent-chain comparison and untimed reagent practice |
| `js/trail.js` | In-tab return from a reference to a live drawing |
| `js/course.js` | Course maps, the study plan and mock exams |
| `js/groups.js` | SMILES reader: formulas, functional groups, text alternatives |
| `js/build.js` | Build a molecule |
| `js/measured.js`, `js/peak-plot.js`, `js/measured-page.js` | Mass spectrum model, plots, evidence and practice |
| `tools/massbank/` | Original experimental records and [attribution](tools/massbank/README.md) |
| `guide/` | The study guide: `index.json`, `flashcards.tsv`, chapters, glossary, quick reference |
| `vendor/3Dmol-min.js` | 3Dmol.js 3.0.0 (BSD-3-Clause, see `vendor/3Dmol-LICENSE.txt`) |
| `vendor/RDKit_minimal.js`, `.wasm` | RDKit.js 2026.9.3 (BSD-3-Clause, see `vendor/RDKit-LICENSE.txt`); loaded on demand for spectra and molecular diagrams |

## Paid tiers later

Everything here is free. Anything added later must keep data sources commercially usable (no NonCommercial licenses).

## Features added (v2)

- FSRS scheduling with Again/Hard/Good/Easy, undo, target recall and max-interval settings.
- Reagent deck (`data/reagents.json`) and a filterable reagent table; extra practice questions per topic (`data/practice.json`).
- Naming drill: structures from `data/names.json` (built by `tools/build_names.py`); typed names are checked against local InChIKeys first. Students can choose to ask OPSIN about other spellings.
- Stats (30-day history, 14-day forecast, retention, streak, per-topic mastery), search, own cards, progress import/export.
- Play: daily challenge (seeded by date), Reagent Rush, Reagent Match, badges. Drawing: structure sketcher (`js/sketch.js`) for the drawing drill and lookup by drawing; scratch pad (`js/pad.js`) on reviews and practice.
- **Offline study** uses `sw.js` and the file hashes in `offline-v2.json`. Regenerate this and the compatibility list `offline.json` after changing any shipped file with `python3 -I tools/offline.py`. A saved version stays active until the learner checks for updates under About and reloads. The current download stays available until all replacement files pass verification.

## Features added (v3)

- **Arrow pushing** (`#/mech`, `js/mech.js`): drag electrons from lone pairs and bonds to atoms or bonds, then check. Each wrong arrow is numbered and explained (`js/why.js`: general rules for every mechanism, plus written reasons in `tools/build_notes.py`). 47 mechanisms, 192 steps (among them SN1, SN2, E1, E2, HBr and Br₂ addition, hydroboration, NaBH₄, Grignard, cyanohydrin, acyl substitution, saponification, aldol, enolate alkylation, bromination of benzene, acylium ions, Diels–Alder, epoxide opening, Wittig, tautomerization, decarboxylation). Data in `data/mechanisms.json`, built by `tools/build_mech.py`, which also checks that every arrow points at a real atom, bond or lone pair.
- **Topic paths** (`#/path/7`, `js/path.js`): draw, compare near-identical reactions, check, then come back 1, 4 and 10 days later. Each item uses the same code as its review card, so a part can hold any kind. Answers are logged but don't add review cards. Data in `data/paths.json`, built by `tools/build_paths.py`, which checks every structure's formula and bonds.
- **Topic checkboxes** (`js/topics.js`): practice sets, timed exams, mock exams, the study plan and mixed practice all let you pick topics one by one, such as 1, 3 and 7. Ranges saved earlier still load. Rankings count toward the topic their category is taught in.
- **Mixed practice** (`#/mix`) selects an initial set across patterns. After a miss it can offer a different question on the same pattern. Follow-up scores are reported separately.
- **Rank it** (`#/rank`): 61 ordering drills in 12 categories (acidity, basicity, nucleophiles, leaving groups, carbocations, radicals, stability, SN1/SN2/E1/E2, carbonyls, aromatic rings, physical properties, oxidation level), each with values and an explanation. Data in `data/rankings.json`, built by `tools/build_rank.py`.
- **Molecule games:** Isomer Hunt (draw every constitutional isomer of a formula), Group Seek (spot the functional groups), pKa Duel, Molecule Memory.
- **Look and feel:** four themes (Lab notebook, Fume hood, Litmus, Chalkboard), Izzy the isomer mentor (a carbon atom; the mascot was Hy the hydride before v7), molecule of the day, and badges as a periodic table. Tips and game data are in `data/fun.json`.

## Features added (v4)

- **Reactions** (`#/rxn`): 73 predict-the-product problems (draw the major product; it is checked by InChIKey) and 20 multi-step syntheses (43 steps, pick each reagent). Data in `data/reactions.json`, built by `tools/build_rxn.py`.
- **Interactive reviews:** mechanism steps, ranking sets and reaction problems join the review schedule once tried, and are solved interactively during review with a suggested grade.
- **Customize panel and phone header** (`js/prefs.js`): accent color, font, text size, spacing, top-bar behavior, animations, menu order, review keys, swipe grading, custom CSS and a settings file; three more themes.

## Features added (v5)

- **Insights** (`#/insights`): what your mistakes have in common, from an answer log kept in this browser (`js/log.js`, `js/insights.js`, `js/inspage.js`).
- **Watch mode** for every mechanism (`#/mech/<id>/watch`): the arrows are drawn one at a time with a caption each, with pause, step, speed, larger captions, a text transcript and reduced motion. It asks you to try the mechanism first. Captions come from the arrows; a step's optional `say` list in `tools/build_mech.py` overrides one where needed.
- **Today** on the home page: one suggested next step (a practice set, the top Insights weak spot, where you left off, the next topic, an untried mechanism).
- **How content is checked:** every Flag link sits next to a note on what a machine checked for that kind of item (About → Accuracy). Flags can be sent from the Feedback page or as a prefilled GitHub issue.

## Features added (v6)

- **New name:** Isomentor (isomer + mentor). Only the displayed name changed; the repository, web address and storage keys stay `hydride-seek-*`.
- **Conditions and "why not":** every mechanism shows its conditions and why a rival pathway loses; every predict-the-product answer names the most tempting wrong product and why it doesn't form (`data/notes.json`, built by `tools/build_notes.py`).
- **Hints in stages:** predict problems give what the reagents do, then the key idea; synthesis steps name the intermediate to aim for. Using hints suggests Hard instead of Good.
- **Practice and exams** (`#/practice`): pick topics, kinds and which items (unseen, missed, weak spots, flagged); add a time limit for a mock exam with a results breakdown. Each topic page has a practice row and a "Quiz me" button.
- **Rank and justify:** after a ranking, pick what mainly decides the order before the explanation shows.
- **Aromatic or not?** (`#/aromatic`): 22 rings to sort into aromatic, antiaromatic and nonaromatic.
- **Five-item menu and Ctrl+K:** Today, Learn, Practice, Exams and Progress, along the bottom on phones. `SECTION` in `js/app.js` says which item each page belongs to, and every older address still works; Ctrl+K, ⌘K or / opens a finder from any page.

## Features added (v7)

- **Izzy the isomer mentor** replaces Hy the hydride as the mascot.
- **π MO builder** (`#/mo`): fill the π molecular orbitals of allyl ions, butadiene, hexatriene and cyclic systems (Frost circles), then mark the HOMO and LUMO. The energies are generated from the Hückel formulas, not stored.
- **Energy diagrams** (`#/energy`): tap the rate-determining step, the intermediates and the kinetic or thermodynamic product, and answer Hammond questions. Profiles are in `data/notes.json`.
- **Foundations and aromatic content:** 1,2 versus 1,4 addition, nitration, SNAr and benzyne mechanisms; Diels–Alder, Birch reduction and electrophilic substitution problems; new rankings and guide sections for topics 16 to 18.

## Features added (v8)

- **Carbonyl block (topics 19 and 20, nitriles):** 10 new mechanisms (hydrate, acetal in seven steps, imine, enamine, LiAlH₄ reduction of an ester, Fischer esterification, amide hydrolysis in acid and in base, nitrile hydrolysis, Grignard plus nitrile), each with its conditions and "why not"; 28 new predict-the-product problems and 5 new syntheses (protecting a ketone, acid to amine, nitrile to ketone, acid to aldehyde, ester to a tertiary alcohol); 5 new carbonyl rankings with reasons; new guide sections and flashcards, including nitriles.
- **Reagent roles** (`#/roles`): name a reagent's role, choose the reagent for a change, or predict what a reagent does. Every reagent in `data/reagents.json` now has a `role` (one of 13) and its usual `conditions`; 29 Org II reagents were added (106 in all).
- **Coverage checks:** the tests count the carbonyl block against its targets (15 mechanisms, 39 problems, 9 syntheses), check that "Step k of n" labels match the steps, and that every carbonyl product is neutral and drawable with the sketcher.

## Features added (v9)

- **Enolates (topic 21):** Claisen, Dieckmann, Michael, Robinson annulation, E1cB dehydration and haloform mechanisms, each with its conditions and "why not"; 13 new predict-the-product problems (Claisen, crossed Claisen, Dieckmann, cuprate and Michael additions, Robinson, Claisen–Schmidt, intramolecular aldol, α-bromination, HVZ, Stork enamine) and 5 syntheses, among them the malonic and acetoacetic ester syntheses, a Robinson annulation and a Dieckmann ring closure.
- **Amines and biomolecules (topics 22, 24, 25):** Hofmann elimination, reductive amination, glycoside formation through an oxocarbenium ion, mutarotation and DCC peptide coupling mechanisms; 13 new problems and 3 amine syntheses; guide sections on Michael and Robinson, Hofmann elimination, mutarotation, peptide synthesis (DCC, Boc and Fmoc) and Edman degradation; 22 flashcards.
- **Sugars** (`#/sugars`) and **Amino acids and peptides** (`#/amino`) drills: Fischer and Haworth projections, D and L, anomers, epimers, reducing sugars and glycosidic links; amino acid codes and classes, charge at a pH, isoelectric points (within ±0.1), peptide ends, trypsin and chymotrypsin cuts and Edman degradation. Data in `data/bio.json`, built by `tools/build_bio.py`; pKa values from Wikipedia's "Proteinogenic amino acid" table (CC BY-SA 4.0), and every pI is computed from them.
- **Rankings:** 3 α-H acidity and 4 amine basicity sets with reasons, appended so earlier ids stay the same.

## Features added (v10)

- **Course map** (`#/course`) lets you build a syllabus from topics or edit a copy of a sample. Assign any lessons to each exam, preview the result and download a reusable map file.
- **Study plan** (`#/plan`) uses weekday and weekend budgets, days off, a buffer and review history. It flags excess work and can spread reviews forward. Calendar snapshots include links to each study day in the same browser profile. Reimport behavior depends on your calendar.
- **Mock exams** (`#/mock`) offer two distinct forms. The full blueprint has 23 items worth up to 100 points. Below 75 minutes a short form uses a proportional subset. Review the available questions and separate independent and self-assessed totals before starting.
- **What can I do with this?** On the Molecules page: the formula, the functional groups found in the structure (`js/groups.js`, a small SMILES reader with its own rules, tested against hand-written answers), stated stereocenters, and links to the topics and drills for each group.
- **Build a molecule** (`#/build`): pick a parent chain or ring, then add groups at numbered positions; the structure and IUPAC name update as you build. A curated set of 132 molecules (`data/build.json`, built by `tools/build_molbuild.py`; every name is read by OPSIN, and the tests check each molecule's groups appear in its structure).
- **Chemistry display** (About): hide lone pairs, circle formal charges, color-blind-safe arrow and answer colors (blue and orange, wrong arrows dashed), hide the 3D model.
- **Accessibility:** arrow pushing from the keyboard (Tab to a lone pair or bond, Enter, Tab to the target, Enter; each spot is named and each arrow read out), text alternatives for every structure picture (name, formula in words and SMILES), right-or-wrong messages announced to screen readers, focus colors fixed in three themes, and an accessibility statement on About. The tests check WCAG AA contrast in all seven themes, keyboard arrow pushing, a 375 px screen on 21 pages, and every theme.
- Not done yet: signal counts and R/S checks on the Molecules page (they need RDKit, planned with spectroscopy), and implicit hydrogens on skeletal structures.

## Features added (v11, sprint 7)

- **Synthesis studio** (`#/studio`, `js/synth.js`, loaded on first use): every synthesis has a route view with three tabs.
  - **Forward:** at each step, pick the reagent, name the mechanism family (one of 15) and give the stereochemistry (one of 7 outcomes, such as "syn addition" or "a new stereocenter, formed as a racemic mixture"). The quiz and review cards for syntheses now ask all three.
  - **Backward:** start at the target and choose what each step was made from; then the disconnection is shown.
  - **Why:** each step's reason and why a tempting wrong reagent fails, shown once the step has been tried. You then write your own reason and tick it off against the key's points (self-graded).
- **Open retrosynthesis** (`#/retro`): 8 targets under a constraint (for example "starting materials of 4 carbons or fewer" or "start from toluene"). Pick a start, then add transformation cards from the reagent catalog and draw each intermediate. Each drawing is checked by InChIKey against the accepted routes (12 in all; several per target where they exist). A route that is not in the key is "not in our key", never wrong, and can be flagged.
- **Synthesis notebook** (`#/notebook`, `js/notebook.js`): save a target, its disconnections, the route (reagent, product, mechanism family and mechanism per step) and a strategy note. Entries link to the matching mechanisms and reagents, download as Markdown, print, and can become review cards. They are stored in this browser under `hydride-seek-notebook` and travel in the progress file.
- Data: `data/synth.json`, built by `tools/build_synth.py` (families, stereochemistry, reasons and disconnections for all 84 steps; the open retrosynthesis key with InChIKeys from PubChem). The tests check every step's choices, that backward decoys are never a real precursor, and that every open route ends at its target, uses offered cards and meets its constraint.

## Features added (v12, sprint 6)

- **Spectra** (`#/spec`, `js/specpage.js`, `js/spec.js`): ¹H NMR assignment (40 structures: tap a peak, then the letter of the H that cause it, with a close-up of each multiplet and feedback that names the rule: integration, n+1 or shift region); **How many signals?** (¹H and ¹³C by symmetry for 95 structures, or any structure you draw); **IR: find the band** (tap the telling band, then name the group); **Mass spec** (nitrogen rule, Cl and Br isotope patterns, degrees of unsaturation, common losses; generated, so there is no end to them); **Structure ID puzzles** (25: formula, IR, ¹H and ¹³C; draw the structure, checked by InChI in the browser; hints go unsaturation → IR groups → NMR pieces → answer). Tried puzzles join your reviews.
- **Model spectra.** The existing NMR, IR, mass spectrometry and structure exercises use first-order splitting, shift increments, group bands, nominal masses and approximate isotope ratios.
- **Experimental comparison.** Open Spectra → Model vs. measured (`#/spec/measured`) or use the Topic 14 link. Four worked examples and four different practice compounds compare the halogen model with all 191 listed peaks from eight Empa spectra. Select a sample, compare the rows, zoom to M or inspect the numerical table. In practice each point requires a peak and an explanation. Drafts and first scores stay in the profile. Unscored retries leave the log unchanged. The lesson opens offline after saving the site and works independently of the structure toolkit.
- **Rebuild.** Run `python3 -I tools/build_measured.py --check` to verify the committed JSON against the archived records. Omit `--check` to regenerate it and then run `python3 -I tools/offline.py`. See the [records and method](tools/massbank/README.md) for source links, license, normalization, limitations and the instructor checklist.
- **RDKit.js** reads structures, finds symmetry classes and functional groups, draws the molecules and gives InChI, all offline once it has loaded. It loads on demand for spectra, local structure rendering and product checking. The home page does not request it.
- **Data:** `data/spectra.json`, built by `tools/build_spectra.py`: names only; OPSIN (EMBL-EBI) gives each structure, and the tests check with RDKit that the SMILES gives the same InChIKey. Topics 14 and 15 gained guide sections (IR regions and carbonyl types, four mass-spec checks, counting signals, shift and ¹³C tables, splitting, a structure-solving routine), 31 cards and 16 practice questions.
- **Insights** sees each spectroscopy skill separately (for example "IR: carbonyl type" or "MS: Cl and Br patterns").

## Tests and publishing

`tests/` runs on GitHub on every upload (`.github/workflows/check.yml`), and the site is published only if they pass. Open `tests/index.html` on a local server to run the same tests in a browser. Besides the code, they check the data: arrows land on real atoms and bonds, each step's arrows make the bonds the next picture shows, ranking values run in the answer's order, syntheses end at their target.

Review history is keyed by card id, and most ids are hashes of a card's text. After rewording or removing a card, add its old id to `data/aliases.json` (new id, or `null` if retired) and run `python -I tools/snapshot_ids.py`; `tests/ids.test.js` fails until you do.

## Pages for search engines

Search engines don't index the app's `#/` addresses, so `p/` holds plain copies of the content and `sitemap.xml` lists them. After changing anything in `guide/` or `data/`, run `python -I -X utf8 tools/build_static.py` and commit the result; the automated check fails if they are out of date.

## Planner implementation

See [the implementation checklist](tools/implementation-plan.md) for task status, acceptance checks and known limits. To verify the latest changes locally, run the Node and Chromium suites in that guide.

For the four partial items, open [field checks](tools/field-checks.html) in a browser. It includes the device and screen-reader tasks, the mock form comparison and a calculator for aggregate counts from the [seven-day protocol](tools/learning-pilot.md). The calculator runs locally and starts empty.

- **Today and Practice** remember the study goal and the most recent exercise. Search for inversion, chair flip or signal count, or open Help me choose for a concept, example and drill.
- **Review and Insights** separate due, new and untried interactive questions. Recent mistakes offer direct repairs before the sample is large enough to identify patterns.

- **Topic 4 → Rotate butane and Flip a chair** connects numbered structures to relative energy and ring positions. Try the prediction first, then use the slider, reference buttons or still diagrams. Between the six reference angles the energy plot is an interpolation.
- **Arrow pushing** accepts taps, dragging and a list of named sources and destinations. Watch mode has step replay, transcript jumps, prediction and background pause. The bromination exercise requires the complete three-arrow bridge formation.
- **Drawing** supports formal charges, nitro groups, keyboard editing, SMILES import, placement and undo/redo. After saving the site for offline use, a learner can check drawings without remote lookups. Most exercises grade connectivity only. Alkene questions with separate E/Z controls also grade geometry. The 48 target names work offline. Use the reference link on an unfinished product prediction to check a reagent, then go Back in the same tab. Reloads discard this temporary draft.
- **Exams → Mock exams** contains coached practice and a simulation with locked submissions, saved drafts and delayed feedback. A simulation leaves review scheduling unchanged. Section weights reflect the available questions. Matching formats do not establish equal difficulty.
- **Practice → Build a practice set** keeps detailed keys for the latest three sets on this device. Keys include written submissions and travel with the progress export. Exact-item retries leave the completed score untouched.
- **About → Your data** previews imports and can restore the profile from before the last replacement. Imports replace the whole study profile. Finish an active exam first. Failed progress, log and notebook writes trigger a retry and export notice. Keep that tab open until recovery.

## Inspecting a mechanism

Open Arrow pushing, then choose Robinson annulation. Use **Inspect atoms** to read a label and charge, count the marked lone pairs and follow any bond to a neighbor. The overlay follows the actual label bounds. Fit restores the whole structure. Keyboard focus pans the diagram at high zoom. Tab to **Choose arrows by name** to bypass the individual drawing targets.

After Check, **Edit arrow** opens the original endpoints for that arrow. Change either endpoint and choose Replace. Keep original or Escape cancels the change. The original response still counts for review. In a simulation, finish or cancel the edit before submitting. Inspecting an atom adds no answer.

### Standalone practice

Run `node tools/build_arrow_practice.mjs ../Isomentor-arrow-practice.html` from the project root with a new output filename. Open the resulting file in a browser with JavaScript enabled. It includes 47 mechanisms, 145 arrow exercises and 47 product views. The file uses the site renderer, answer sets and explanations. It works without a network and keeps drawings in memory only. Switching reactions restores the session draft. Closing or reloading clears the session. Nothing is added to a website account or review queue.

The browser suite includes [geometry and keyboard checks](tests/inspect.mjs) and [an offline run of every practice step](tests/portable.mjs). For testing on phones and with screen readers, see [field checks](tools/field-checks.html).

## Answer keys and corrections

Open **Practice → Rank it → Answer key corrections** (`#/corrections`). The personal filter uses attempts saved on this device. A retry on that page is unscored. In an answer key, the regular review link still schedules cards. The original result is preserved in both cases.

- All 77 rankings state their assumptions. Five questions intentionally accept either order within a specified pair. Edit `tools/build_rank.py` and `tools/build_notes.py` together when a comparison or its deciding factor changes. The scoring, first mismatch and pair feedback use `js/rank-policy.js`.
- Each submitted mock key and mixed question has a source and explanation. The review record checks the version of the question, accepted answers, conditions and supporting material. Structural checks cannot establish chemical accuracy. Read the unresolved questions in `js/review-ledger.js` before using these keys to assess students.
- Run `node tools/check_keys.mjs` after changes. Use `node tools/check_keys.mjs --list` to inspect computed versions. Review the affected entries individually before updating their records. Record relevant changes in `js/corrections.js` and retain the original card IDs so that existing schedules still work.

## Menu performance

Today, Learn and Exams read `data/today.json` to recover topic totals, due items and saved attempt headers. Mechanisms, rankings, corrections and energy drills can request only their associated files. Finder, review, detailed analysis and other activities load the rest of the course when needed. The daily structure keeps its text alternative if the drawing cannot load.

After changing the course data, rebuild the compact index before rebuilding the offline release. The unit suite verifies the index against the complete roster.

```sh
node tools/build_today.mjs
node tools/check_keys.mjs
python3 -I tools/offline.py
node tests/run.mjs
node tests/browser.mjs
```

With Playwright Chromium installed, `node tools/measure_today.mjs ../previous .` compares two local site directories. Each run measures an empty cache, a warm reload and the first SN2 diagram from that warm menu. The [implementation checklist](tools/implementation-plan.md) records the conditions and results.

## Offline structure collection

The saved release is about 12.1 MB before compression. Pages fetch drawings and models in groups of up to 16 records. The viewer loads 3Dmol on demand. The collection contains 550 SVGs, 296 names and aliases and 268 model records. Some names describe the same compound. Atom IDs follow the file order and do not imply IUPAC numbering.

To rebuild after a source change, use Python with `rdkit==2026.9.3`. The generated JSON files are checked in. Students need only the static site.

```sh
python3 tools/build_models.py
python3 -I tools/offline.py
node tests/run.mjs
node tests/browser.mjs
```

The generator combines the naming, spectra and builder data with `tools/model-sources.json`. Additional names and identifiers use the PubChem records listed by CID, cross-referenced with the [chemicals](https://github.com/CalebBell/chemicals) 1.5.2 identifier tables. The stereospecific entries for [sucrose](https://www.ebi.ac.uk/chebi/CHEBI%3A17992) and [(−)-menthol](https://www.ebi.ac.uk/chebi/CHEBI%3A15409) follow ChEBI. Five supplemental structures were entered from their formulas or names. The generator verifies identifiers against SMILES, keeps the heavy atom order, and checks specified stereochemistry after embedding. Each model is the lowest-energy converged MMFF94 result among up to six ETKDGv3 samples. This does not establish a global energy minimum. For unspecified stereochemistry, one possible arrangement is shown.

## Feedback inbox

`js/feedback.js` sends messages to the `feedback` collection in Firestore (Firebase project `fude-kanji`, shared with Zakodou). The owner reads them in the Firebase console; nobody can read them from a site. Each message holds the type, the text, the page, the version, the time and, if given, an email address. The page and version start with `isomentor`, which tells the sites apart; the version is the date this copy of the site was published. Firebase loads from Google only when someone presses Send. The Firestore rules allow only these fields, so don't add another without changing the rules first. A prefilled GitHub issue stays available as a second option.

## Copyright

© 2026 Isomentor. All rights reserved. The libraries in `vendor/` belong to their authors and keep their own licenses (`vendor/3Dmol-LICENSE.txt`, `vendor/RDKit-LICENSE.txt`). Structures and properties come from PubChem and the other sources credited on the About page.

The Empa HALOHUNTER records and measured peak data retain their original CC BY terms. See [attribution and individual records](tools/massbank/README.md).
