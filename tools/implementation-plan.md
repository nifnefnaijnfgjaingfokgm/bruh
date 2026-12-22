# Isomentor implementation plan

This implementation starts at `cb110887`. The original review covered 113 items across 13 areas and 27 topics. This checklist tracks implementation on the branch. It makes no claim about deployment or measured student outcomes.

**109 implemented · 4 partial · 0 open**. All eight P0 items have a first implementation. A completed item refers to its scoped behavior. Test in the target environment before merging.

## Release notes

### 22 December 2026 · Branch 11

- **Inspect atoms.** Open Practice → Arrow pushing → Robinson annulation. Select Inspect atoms, choose atom 11 and follow its bond to atom 10. The outline includes charge signs and lone pairs. Atom numbers correspond to Choose by name. Fit returns to the full structure. Each step keeps its drawing when you zoom or inspect.
- **Keyboard and spoken feedback.** Tab to Choose arrows by name to skip the SVG targets. Hints name the source, charge and atom number. The diagram follows focus at high zoom. A virtual click also activates an endpoint. After advancing, focus moves to the next instruction.
- **Correction.** Check an SN2 answer with the second arrow pointing to carbon. Edit that arrow and change the destination to bromine. Keep original or Escape cancels. A duplicate cannot replace another arrow. Changing a connection clears stale feedback, preserves the other arrows and retains the first outcome in the website log. Timed simulation does not reveal the answer during edits.
- **Offline practice file.** Run `node tools/build_arrow_practice.mjs ../Isomentor-arrow-practice.html` with a new output path. The standalone practice file uses the same renderer, data and checker, with no site profile. It covers 145 exercises and 47 product views across 47 mechanisms. Opening another reaction keeps drawn answers in the tab. Reloading clears that session.
- **Local verification.** At 320 CSS pixels and 135% text with charge circles on, headless Chromium rendered 192 views. Each of 1,447 atom selections and 175 charges was visible in inspection mode. The smallest measured charge font was approximately 18.36 CSS pixels there. In Fit, 130 of the 141 views with charges had signs below 12 CSS pixels in this stress test. The test checked 3,213 keyboard focus positions at maximum zoom, including source choices and destinations after selecting the first source for each exercise. The portable test completed all 145 worked paths offline. See [geometry and editing checks](../tests/inspect.mjs) and [portable practice checks](../tests/portable.mjs).
- **Remaining evidence.** H05 and H08 stay partial. Browser geometry cannot establish spoken output, physical-device usability or comprehension. Use [Field checks](field-checks.html) to record observations. A06 and M08 still require volunteer data.


### 21 December 2026 · Branch 10

- **Experimental mass spectra.** Open Practice → Spectra → Model vs. measured, or follow the Topic 14 link. Compare the model with eight Empa peak lists containing 191 observations. The rows share a mass axis and retain their individual intensity scales when zoomed. The buttons and numerical table provide a keyboard route to every peak.
- **Learning check.** Four examples show what the model leaves out. Four other compounds ask for a lower-mass signal, a measured M + 2 position and a reason for each. A point requires both the peak and the reason. The first submission counts. Returning to a draft or reviewing a recorded result uses the original compound. A retry leaves the original score and Insights log unchanged.
- **Source and scope.** The [records, license and processing notes](massbank/README.md) document the eight Empa HALOHUNTER spectra from MassBank 2026.11. These are measured peak lists. The plots, tentative fragment labels, model and exercises are additions. An instructor still needs to review the interpretations. C08 covers the comparison pilot. Whether students can explain both differences independently requires learner testing.
- **Verification.** The build checks the eight source records, acquisition settings, attribution and every peak. Browser checks exercise zoom and table navigation, an unfinished answer, two competing tabs, all four first scores, an unscored retry, profile validation, missing data recovery and the saved lesson without a network. The offline manifest contains 187 assets.
- **Field checks.** The [local worksheet](field-checks.html) includes tasks for A06, H05 and H08 and aggregate calculations for M08. It starts blank. No participants or measured learning outcomes are reported here.


### 20 December 2026 · Branch 09

- **Corrections.** Practice → Rank it → Answer key corrections lists 13 changes, including five grading changes. Filter by your own practice, open one correction and retry it without changing your score, review dates, history or streak. The previous result stays in saved reports. If an older report has no version for a corrected item, it labels the explanation as current.
- **Rankings.** All 77 sets now state what to compare, and all have a follow-up reason. Five pairs can be placed in either order under the stated assumptions. Grading, mismatch feedback, review and simulation use the same comparison. The link to another ranking requires a different set of compounds. Automated tests check all 5,466 answer orders. A correct order and the choice of explanation are separate observations.
- **Sources and review.** Expand Reasoning, sources and review after a ranking, in mixed practice or in the submitted exam key. The 807 mock-eligible items, 376 mixed entries and 42 shared rules carry separate version checks. Edits invalidate the affected checks. No instructor approval is implied. The four explicit questions concern the solvent model for halide attack, illustrative nitration yields, solvent-dependent substitution rates and a common reference scale for C–H acidities. Treat their quantitative details as provisional.
- **Diagrams.** The controls explain selection, assignment and answer states with shape and text in addition to color. In a mechanism, a numbered dashed arrow matches an entry in the repair list. On an energy plot, squares show selected points before checking and the key afterward. On the NMR plot, solid and dashed boxes distinguish selection and assignment. The molecular model links the selected atom to the drawing. Group Seek, pKa Duel and Reagent Match give feedback in words.
- **Startup.** Today, Learn and Exams use a 24,905-byte index of 882 course cards plus the learner’s personal cards. An unreadable index falls back to the course data. Standalone mechanisms, rankings, corrections and energy plots load their own data. A full search, review, or an eligible Insights analysis can still request the complete banks. The offline bundle contains 183 files, 12,172,751 bytes before compression.

#### Local timing comparison

Five runs per revision in headless Chromium, alternating order. Each run starts with a new browser context. The server uses uncompressed files and permits caching. The viewport is 375 × 812, CPU slowdown 4×, latency 60 ms, download 6 Mbit/s. Today is ready when the suggested actions enter the document. The first drill starts after the warm reload and ends when the SN2 diagram appears. These are local medians. Live hosting and physical phones can differ.

| Measure | Branch 08 | Branch 09 |
| --- | ---: | ---: |
| Today, empty cache | 2,191 ms | 1,666 ms |
| Today, warm reload | 335 ms | 324 ms |
| First visit to SN2 from the warm menu | 56 ms | 384 ms |
| Resource body bytes through the daily structure, excluding HTML | 1,254,530 | 820,333 |

The first mechanism visit waits for its bank. The initial implementation fetched every bank at this point and took 847 ms. Loading just the mechanism data and explanations reduced that wait. A browser check compares all 27 topic counts and saved due items before and after the full banks load. It also resumes a timed attempt and verifies that a missing daily drawing keeps its text alternative without requesting RDKit.


### 20 December 2026 · Branch 08

- **Molecules.** Select a non-hydrogen atom in a bond-line drawing, in the model or in the list. A ring, atom label and neighbor list identify the selected atom after rotation. Reset, view along an axis, zoom or switch styles. The model is a sampled conformation. For unspecified stereochemistry it illustrates one possible arrangement. The drawing remains available without WebGL. Atom IDs follow the file order.
- **Topic 4.** In Parent chain and numbering, predict parent length, branch positions and the systematic name for six open-chain alkanes. Compare both ends at the first difference. Example 5 also compares two equally long paths with different numbers of branches. Switch back to the unmarked drawing or inspect the same example in Molecules.
- **Offline.** Save the release from Settings and about. The 174 files total about 12.1 MB before compression. Pages request drawings and models in small groups. There are 550 drawings, 268 model records and 296 recognized names including aliases. All 48 naming targets work locally. Unknown names and missing files offer a separate online action. An unavailable checker uses no attempt. See the README for generation, source identifiers and scope.
- **Drawing.** On a standalone prediction, follow the reagent link. The reference shows the substrate and matching entries when available. Return to the drawing or use browser Back. The tab keeps up to three live editors, including the sketch, undo stack, scroll and focused link. A reference visit counts as assistance. A shared link or reload starts without the draft.
- **Readable chemistry.** Formulas in lesson prose, reference material and selected prompts have subscript and superscript markup with spoken labels. Test the sample in Settings and about. Search, Watch, Hint, Answer and Settings use labeled controls. At narrow widths, drawing actions keep the text and omit the extra icons so the controls fit above navigation.
- **Coaching.** An optional Izzy cue targets the first wrong electron source or destination and selected ranking errors. Silence it independently of the underlying chemistry feedback. Study preferences remember that choice.
- **Play.** Untimed reagent practice offers course and topic filters. Explain a choice privately, compare conditions and reverse the missed questions. The result keeps first tries separate from retries. A topic with one reaction uses self-check. Equivalent reaction descriptions are excluded from the same choice set in practice, Rush, Match and the daily challenge. The timed games and badges remain available.
- **Checks.** Run the commands below. Chromium covers an actual offline reload, 2D and 3D selections, alternative numbering, same-tab return, fresh shared URLs, text enlargement in all seven themes and reverse reagent practice. Screen-reader use, retention and full chemical correctness require human review.


### 20 December 2026 · Branch 07

- **Spectral evidence.** Open Practice → Rule out a structure. Four IR cases and four combined IR and proton NMR cases show two candidate structures, model spectra and numerical observations. Choose a structure, count unsaturation and support it with two observations. A missing band can rule out the alternative. The structure and evidence receive separate feedback. Full credit requires agreement on all four choices. The traces are idealized teaching data. Branch 10 adds measured mass spectra in a separate exercise.
- **Exams.** Topic 14 adds one IR question to each form. Topic 15, alone or with 14, adds one combined question. Form A and B draw distinct cases. Each replaces one four-point product question on a full form, preserving 23 questions and 100 points when every section is available. Short forms retain a spectrum. Read the preview for the actual total available. Timed drafts keep their choices, order and deadline. Simulation feedback appears only after finishing.
- **Structure puzzles.** All 25 drawing puzzles now require a formula calculation, a band assignment and a proton integral. A correct structure with a conflicting clue points back to that clue. An incomplete response is editable without penalty. Retrying a scored error keeps the first result.
- **Representations.** Practice → What changed? compares a fixed acetate hybrid with both Lewis contributors, a Newman projection with an angle control and a reversible proton transfer. Three new pairs test classification and reasoning separately. The curved arrows on acetate describe how to rewrite the electron assignment.
- **Rankings.** Rank it isolates the first reversed neighboring pair before giving away the full order. Students can describe the deciding feature privately or identify uncertainty, then check the factor for the set when one is available. The explanation is self-checked. Only the first order counts. All 77 ranking sets are covered by the adjacent-swap test.
- **Progress.** Correct first attempts, first misses, hints and reveals appear separately from scheduling ratings. Recent omissions use the latest three retained reports. Guided lessons track openings, completions, eligible returns and checks still outstanding. The [pilot design](learning-pilot.md) specifies the follow-up window, scoring, stopping rule and reporting of uncertainty. No participants have been tested.
- **Privacy.** Optional GoatCounter section counts are now off by default on the app and plain pages. Settings and about offers a browser-level choice. The study summaries stay local. The request test used a simulated deployment and a local stand-in for the counter. It did not inspect a live third-party service. Separate network-backed structure tools still need connectivity for some queries.
- **Finding lessons.** Each of the 27 plain pages links directly into its own untimed quiz and has a stable #example anchor. Metadata and a real launch from every topic page are checked. Search indexing remains unverified until publication. Section and title lookup now live in js/routes.js. Existing hashes, reports, card IDs and saved exam formats remain supported.
- **Checks.** Run the commands below. The browser suite covers the released study pack, both exam modes, the 25 puzzles, 230 prediction structures, 48 named drawings, 22 synthesis routes, 159 mechanism solutions and the new drills. Small-screen scans and automated accessibility rules do not establish screen-reader usability.


### 19 December 2026 · Branch 06

- **Guided lessons.** Open Practice → Guided lessons, or use the links from Topics 1, 3, 5 and 19. Work through a complete solution, compare a change and answer an independent problem. A second, different structure unlocks seven local calendar days later. Today lists due lessons. Progress separates opened examples from immediate and delayed first answers, including dates. A retry keeps the original score.
- **Stereochemistry.** Rotate a wedge and dash drawing, check priority order, locate the lowest group, trace 1 → 2 → 3, then choose R or S. The optional trace appears on worked examples and after submission. Reduced motion shows the finished path. Compare the two Fischer projections to test for a meso compound. Formal charge, acid–base and carbonyl exercises also give feedback on individual decisions.
- **Mixed practice.** Topics 2, 4, 5, 6 and 15 each have 12 new questions with explanations. There are now 376 questions in 42 patterns. Read topics determine the default set. Explicit selections take precedence. Topic 7 is a labeled sample when neither is available. A topic without a pattern offers its own quiz. A set with answers stays available when read topics change.
- **NMR.** Open Spectra → How many signals? → When can the count change? Compare acetone with 2-butanol. The ungraded exercise accepts the count appropriate to each stated model. The introductory counter identifies overlap, exchange and potentially nonequivalent hydrogens. These diagrams and shifts are teaching approximations.
- **Synthesis.** From Topic 11, plan the cis alkene backward and work out a second route to a trans alkene. In any of the 43 studio routes, open Inspect bond changes to compare two numbered structures. Each of the 97 transformations has a text description. Forward and backward choices and the selected step persist across direction changes. Numbers are assigned for tracking, with one consistent choice among symmetric alternatives. The drawings omit counterions and do not establish isotope provenance.
- **Notebook.** An unlisted proposal stays ungraded even if you open the key. Select a transformation, explain the uncertainty and compare the constraint with a reference route. Save the proposal to retain the explanation. In the notebook, choose a row and record a failed idea, a correction and the reason. A correction card hides the repair until reveal and links back to the notebook. The card captures a snapshot of the note at creation.
- **Paper.** Practice → Practice on paper has four questions on page one, solutions on page two and a return address for use once the branch is published. Chromium print checks used Letter and A4 at actual size with 12 mm margins and browser headers and footers off.
- **Scope of verification.** Tests cover the first attempts, a simulated return, backups, rotation, topic changes and rendering both drawings for each route step. Structural checks cannot establish reaction feasibility or measure learning. Instructors should review the authored distractors and maps. Physical-device testing, screen readers and observation of real seven-day returns remain open.


### 18 December 2026 · Branch 05

- **First arrows.** In Arrow pushing, open Show me one. Follow a hydroxide proton transfer, then complete the ammonia example and account for both charges. The guided exercise gives no review credit. Follow the link to the independent SN2 problem. The feedback uses the same arrow number on the diagram and in the list.
- **Competing reactions.** Compare iodide with a bulky base at the same secondary carbon. Keep the base and change the substrate to neopentyl bromide to see why elimination is blocked. In Watch, four mechanisms have explicit inventories of new bonds, broken bonds and charges. These are SN1, SN2, E2 and HBr addition. The other mechanisms retain their existing captions.
- **Energy diagrams.** All 13 profiles ask for each local forward barrier. One walks through 0, 50, 40 and 65 kJ/mol. Compare the 50 and 25 kJ/mol rises, then distinguish them from absolute levels. The numbers illustrate a model. They are not measured rate data. SN1, SN2 and HBr addition link a structure at each minimum and an explanation at each transition state.
- **Study surfaces.** Use the dotted terms inside lessons and arrow work for eight definitions with an example and a counterexample. Close a definition to return to the same input or drawing. The energy lesson uses two columns on wide screens. Large text, compact spacing, custom accents, forced colors and reduced motion are exercised together. Replace the fragment of a hidden page with #/reset-appearance to remove broken custom CSS after confirmation.
- **Progress.** Pattern results show the dates of their contributing answers. Expand daily numbers for 30 local dates of ratings and 14 local dates of scheduled cards. A card due later today belongs to today. Repeated ratings of Hard or higher are reported separately from initial work.
- **More than one tab.** Different card schedules and notebook entries merge. When the same schedule or open notebook entry differs, choose which version to keep. Answers remain in history. Undo removes the local rating without truncating another tab's work. These checks exercise two tabs of one browser profile. Storage events do not provide transactions across devices or guarantee recovery after a browser crash.
- **Privacy.** New flags no longer capture recent answers. Older flags can include the saved answer by an explicit action. Inspect and edit the report, copy it or open GitHub. Opening the link sends its fields to GitHub. About separates personal progress, notebook, lookups, appearance and downloaded site files. Test full removal with the site offline and after reconnecting.
- **Editions.** One build verifies all 27 topics, 42 detailed sections, 116 flashcards and 212 practice and flashcard answers on the printable pages. Printing opens solutions temporarily. The chapter links to orbital and energy activities now open the app. The checker removes a heading in memory to test that the diagnostic names the lesson and missing heading.

### Earlier changes


- **Build a syllabus.** Start a course or customize a copy of either sample. Select topics, reorder the lessons and assign any combination to an exam. Preview the course and download the JSON for reuse. Draft changes stay separate until saved. The editor retains existing mechanism and ranking links.
- **Budget study time.** Set weekday and weekend minutes separately, keep a daily buffer and block individual dates. The forecast uses known due cards and adjusts its estimates by exercise type. Eight usable review timings are required before using the 75th percentile with four seconds for grading. The app ignores hidden tabs and long gaps. Reading, new activities and follow-up work use estimates. There is a two-year planning horizon.
- **Resolve overload.** Compare minutes by category with the available time. Unschedulable work stays visible. Spread excess reviews into later study days without changing card due dates. Remaining work updates each day. A postponed review can still appear in the regular review queue.
- **Scheduled mocks.** The exam scope, form and time travel together. Below 75 minutes, a proportional subset of the same questions is selected. A 30-minute block allows up to nine questions. The blueprint and scores reflect the actual subset. The two forms may differ in difficulty.
- **Calendar.** Each scheduled day has a stable identifier and a link back to that plan in the original browser profile. The file is a snapshot. Repeated and edited imports into a local khal calendar kept ten unique events in the ten-event test. Other calendar applications may require replacing a previous import.
- **Practice and search.** Save a study goal. Resume a reaction by compound, return to a proton spectrum, or filter tools by task. Finder and Search share their results and offer spelling suggestions for unmatched words. Help me choose connects a question with a topic, example and drill. Unknown structure puzzles keep the answer out of the page title.
- **Feedback.** Initial scores stay separate from follow-ups. Topic review counts use the same queue rules as the review screen. Recent mistakes show the last 20 eligible answers and up to five distinct items to revisit. Pattern estimates still require 150 answers on at least three days.
- **Offline releases.** The offline download checks every file against the manifest before switching. A cancelled or damaged update keeps the previous download. Open tabs retain their edition until reload. Use About to check for updates or remove the saved assets. Removal keeps study progress. Offline updates require a secure context, service workers, Cache Storage, Web Locks and enough room to stage a second copy. The original offline.json list remains available for older tabs.


- **Topic 4.** Rotate butane links a numbered Newman projection to a relative energy curve. Compare the two staggered forms on still diagrams, make a prediction and try a different viewing axis. The curve interpolates between six textbook positions. Flip a chair follows numbered carbons and methyl groups across a ring flip, then tests cis and trans substitution.
- **Arrow pushing.** Tap a source and a destination, drag, or choose both by name. Check the ordered arrow list, cancel a selection or remove an individual arrow. Fit, zoom or pan a crowded diagram. The bromination exercise requires both carbon–bromine bonds in the bridged ion. Both complete three-arrow representations are accepted. Watch mode supports transcript jumps, single-step replay and predicting the electron source. It pauses when hidden and defaults to pausing between steps.
- **Structure editor.** The palette supports formal charges and a nitro group. The keyboard editor can add atoms, close rings, change bonds and arrange the drawing. Text import checks SMILES and rejects unsupported features. Undo and redo cover placement, moving and clearing. Expansion preserves the draft. The local checker distinguishes invalid input, an unavailable toolkit, a changed draft and a valid wrong answer.
- **Scope.** Browser tests exercise 230 accepted prediction structures (216 primary and 14 alternatives), 48 named drawing targets, 25 spectrum puzzles and 22 retrosynthesis steps. Separate tests cover 159 accepted arrow sets across 145 interactive steps. These checks establish that a learner can enter the supplied answers. Independent chemistry review and real assistive-technology testing remain open.

- **Study data and recovery.** Startup resources can fail separately. Reopen the plain guide when the index is unavailable. Retry a failed section without downloading the whole catalog. A failed study, log or notebook write leaves an exportable copy in the tab. Keep it open until saving succeeds or you export.
- **Restore.** About → Import progress previews changes. Versioned files and compatible older exports replace the entire study profile, including history and notebook. Absent records are removed. The browser keeps one previous copy. A second replacement overwrites that copy. Reset clears it. Finish or discard a running exam before restoring. Display preferences stay on the device.
- **Mock mode.** Coached remains the default. Simulation locks submitted and skipped questions, defers solutions until the end and leaves scheduling alone. Mark written responses against the key after completion. The blueprint shows both forms, actual weights, incomplete sections and format mismatches. Format matching is a proxy. No claim of equal difficulty is warranted.
- **Answer keys.** The latest three sets retain first answers locally and in progress exports. A retry opens that specific question separately from the scored attempt. A different same-category ranking is offered when the pool contains one. Earlier scores stay in history even after their detailed keys expire.

- Each topic launches a quiz with its actual item count. Timed and mock attempts save a stable ID, ordered cards, first outcomes, a draft, the rating step and an absolute deadline. A second exam needs an explicit decision about the current one. One in-progress exam per browser profile is supported. Freehand scratch-pad ink is separate from the answer draft.
- A first independent answer earns credit. A hint, a reveal or a first miss prevents independent credit. Written answers have their own rubric and points. Difficulty ratings in coached mode schedule review. A full form can carry 76 independent and 24 self-assessed points. A shortened form uses the available totals. Old history stays labeled as legacy.
- The local product checker uses the InChIKey connectivity block. Only questions with an explicit geometry field require E/Z. Do not infer stereochemical correctness from a connectivity match. Current examples cover the two 3-hexyne reductions.
- Proton spectra are approximations. Signal rows, overlapping-peak choices and a vinyl detail make the assignments usable by keyboard and touch. Each peak logs its first outcome once.
- The app and plain pages use the chapter Markdown. Rebuild the study pack after guide edits. Its edition records a digest of the guide files. The bundled toolkit is fetched on first use for structure rendering and checking, and can be cached with the offline site.

## Verification

Run from the repository root with a current Node runtime, Python 3 and Playwright Chromium.

```sh
python3 -I tools/build_measured.py --check
node tools/check_keys.mjs
node tests/run.mjs
python3 -I tools/editions.py --check
python3 -I tools/build_static.py
python3 -I tools/build_trends.py
node tools/build_today.mjs
python3 -I tools/offline.py
git diff --exit-code -- p sitemap.xml data/trends.json data/today.json offline.json offline-v2.json
node tests/browser.mjs
```

Use `python3 -I tools/editions.py --date YYYY-MM-DD` with the publication date when updating the guide. The reaction generator normally fetches keys over the network. This change reuses existing keys for unchanged structures and verifies each accepted connectivity with RDKit.

## Next work

1. Verify exam recovery on mobile Safari and Chrome. Include a storage-full browser, a network outage, a second tab, an expired deadline and an answer waiting for a difficulty rating. Exercise simulation and coached mode separately. Gather consented response data before calibrating A06.
2. Test simultaneous offline edits under memory pressure on physical devices. Recheck offline updates on phones under storage pressure. Keep the guide readable when interactive data is unavailable. Keep SRS card IDs, existing storage keys, backups and hash links compatible.
3. Test the new tap, named and keyboard controls with VoiceOver and NVDA. Review the chemistry of alternative answers with an instructor, especially resonance representations.
4. Pilot the four guided lessons and seven-day problems with students. Compare results on first attempts and ask which prompts revealed an answer too soon. Review the [seven-day protocol](learning-pilot.md) and preflight the Lewis structures. Verify the spectroscopy items independently, especially the idealized signals and the spectra required for excluding each candidate.
5. Open [Field checks](field-checks.html) in a browser. Use the device tasks, mock comparison and calculator with the protocols above. Verify each tentative fragment explanation with a chemistry instructor. Check whether a learner can identify two differences on a fresh trace before seeing the answer choices.

## Reference material

- [Original Empa records, terms and method](massbank/README.md)
- [OpenStax on interpreting mass spectra](https://openstax.org/books/organic-chemistry/pages/12-2-interpreting-mass-spectra)
- [NIST on Wilson intervals](https://itl.nist.gov/div898/handbook/prc/section2/prc241.htm)


- [OpenStax on alcohol and water acidity](https://openstax.org/books/organic-chemistry/pages/17-2-properties-of-alcohols-and-phenols)
- [OpenStax on leaving groups and SN2](https://openstax.org/books/organic-chemistry/pages/11-3-characteristics-of-the-sn2-reaction)
- [OpenStax on acyl substitution](https://openstax.org/books/organic-chemistry/pages/21-2-nucleophilic-acyl-substitution-reactions)
- [OpenStax on conjugated dienes](https://openstax.org/books/organic-chemistry/pages/14-1-stability-of-conjugated-dienes-molecular-orbital-theory)
- [LibreTexts on the preferred protonation site of an amide](https://chem.libretexts.org/Courses/Sonoma_State_University/SSU_Chem_335B/Material_for_Exam_2/Chapter_25%3A_Amines/25.10_Relative_Basicity_of_Amines_and_Other_Compounds)


- [OpenStax on alkane naming](https://openstax.org/books/organic-chemistry/pages/3-4-naming-alkanes)
- [RDKit on structure generation and conformations](https://www.rdkit.org/docs/GettingStartedInPython.html)
- [3Dmol viewer controls](https://3dmol.csb.pitt.edu/doc/GLViewer.html)
- [ChEBI sucrose](https://www.ebi.ac.uk/chebi/CHEBI%3A17992) and [ChEBI (−)-menthol](https://www.ebi.ac.uk/chebi/CHEBI%3A15409)

- [OpenStax on interpreting IR spectra](https://openstax.org/books/organic-chemistry/pages/12-7-interpreting-infrared-spectra)
- [OpenStax on common IR bands](https://openstax.org/books/organic-chemistry/pages/12-8-infrared-spectra-of-some-common-functional-groups)
- [OpenStax on the acetate hybrid](https://openstax.org/books/organic-chemistry/pages/2-4-resonance)
- [OpenStax on drawing resonance forms](https://openstax.org/books/organic-chemistry/pages/2-5-rules-for-resonance-forms)
- [OpenStax on proton transfer](https://openstax.org/books/chemistry-2e/pages/14-1-bronsted-lowry-acids-and-bases)

- [OpenStax on R/S sequence rules](https://openstax.org/books/organic-chemistry/pages/5-5-sequence-rules-for-specifying-configuration)
- [OpenStax on acid and base strength](https://openstax.org/books/organic-chemistry/pages/2-8-acid-and-base-strength)
- [OpenStax on nucleophilic addition](https://openstax.org/books/organic-chemistry/pages/19-4-nucleophilic-addition-reactions-of-aldehydes-and-ketones)
- [OpenStax on alkyne reduction](https://openstax.org/books/organic-chemistry/pages/9-5-reduction-of-alkynes)
- [OpenStax on proton equivalence](https://openstax.org/books/organic-chemistry/pages/13-7-1h-nmr-spectroscopy-and-proton-equivalence)
- [OpenStax on spin–spin splitting](https://openstax.org/books/organic-chemistry/pages/13-6-spin-spin-splitting-in-1h-nmr-spectra)

- [IUPAC definition of a rate-controlling step](https://goldbook.iupac.org/terms/view/R05139)
- [OpenStax on energy profiles and intermediates](https://openstax.org/books/organic-chemistry/pages/6-10-describing-a-reaction-intermediates)
- [OpenStax on curved arrows](https://openstax.org/books/organic-chemistry/pages/6-5-using-curved-arrows-in-polar-reaction-mechanisms)
- [OpenStax on E2 geometry](https://openstax.org/books/organic-chemistry/pages/11-8-the-e2-reaction-and-the-deuterium-isotope-effect)
- [OpenStax on meso compounds](https://openstax.org/books/organic-chemistry/pages/5-7-meso-compounds)
- [OpenStax on enolate formation](https://openstax.org/books/organic-chemistry/pages/22-5-acidity-of-alpha-hydrogen-atoms-enolate-ion-formation)

- [OpenStax on formal charges](https://openstax.org/books/organic-chemistry/pages/2-3-formal-charges)
- [OpenStax on butane conformations](https://openstax.org/books/organic-chemistry/pages/3-7-conformations-of-other-alkanes)
- [OpenStax on disubstituted chairs](https://openstax.org/books/organic-chemistry/pages/4-8-conformations-of-disubstituted-cyclohexanes)
- [OpenStax on alkene halogenation](https://openstax.org/books/organic-chemistry/pages/8-2-halogenation-of-alkenes-addition-of-x2)

- [OpenStax on reducing alkynes](https://openstax.org/books/organic-chemistry/pages/9-5-reduction-of-alkynes)
- [OpenStax on anomers](https://openstax.org/books/organic-chemistry/pages/25-5-cyclic-structures-of-monosaccharides-anomers)
- [NMR coupling estimates](https://scholar.ulethbridge.ca/sites/default/files/susanfindlay/files/data_sheet_for_nmr.pdf)
- [WCAG 2.2](https://www.w3.org/TR/WCAG22/)

## Checklist

P0 covers access and correctness. P1 addresses consequential interactions. P2 covers refinements and experiments. The actions and checks describe the original targets, including those already implemented. Links refer to the original source.

### A · Quizzes and exam validity

- [x] **A01 · P0 · Restore every topic quiz** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/js/app.js#L314)
  - Send topics: [n]. Normalize old ranges in the shared entry point, handle empty pools and add a real click test for each chapter.
  - Verify — Each quiz opens its selected topic. A four-item pool reports four, never ten.
- [x] **A02 · P0 · Separate exam points from review ratings** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/js/app.js#L603)
  - Save the first submission, assistance and machine result before asking how hard it felt. Use that record in practiceResults and mockScore.
  - Verify — Reveal every ranking and tap Easy. Independent score must be zero. Change only the rating and points must stay fixed.
- [x] **A03 · P0 · Resume an interrupted exam** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/js/app.js#L476)
  - Save an attempt ID, ordered items, current draft, committed answers, scoring version and absolute deadline. Offer resume or explicit abandon.
  - Verify — Reload, leave and return, then close and reopen. Restore the same items and remaining time. An expired attempt finalizes once.
- [x] **A04 · P1 · Contain the exam timer** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/js/app.js#L585)
  - Dispose timers on route exit. Derive remaining time from the attempt deadline. Guard late callbacks by attempt ID.
  - Verify — Leave with seconds remaining. The destination stays usable and no later review is cleared.
- [x] **A05 · P1 · Distinguish assisted practice from simulation** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/js/course.js#L128)
  - Offer a coached mode and an exam mode that locks submissions, defers solutions and separates self-marked concepts with a rubric.
  - Verify — The result shows independent points, self-assessed points, helped items and omissions with their denominators.
- [ ] **A06 · P1 · Make retakes comparable** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/js/course.js#L144)
  - Preflight both blueprints, show actual points and domain weights, pair difficulty bands and flag incomplete sections.
  - Verify — A shortened form displays its real maximum before Start. Compare matched sections only.
  - **Partial.** Both forms show point weights and short sections. They pair similar formats and flag differences. Difficulty calibration still requires student response data.
- [x] **A07 · P1 · Give spectroscopy its own exam tasks** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/js/course.js#L359)
  - Add topic-sensitive modules. Use one spectrum task per form for a 14–15 assessment before expanding to other drills.
  - Verify — A spectroscopy-only exam requires interpreting evidence and labels any unavailable question type.
- [x] **A08 · P1 · Make the answer key useful after a timeout** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/js/app.js#L460)
  - Link by exact question ID and saved state. Include skipped problems, the submitted answer and the first violated rule.
  - Verify — A timed-out learner can reopen exactly the omitted ranking and practice a new counterpart.
- [x] **A09 · P1 · Scope undo to the right attempt** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/js/app.js#L598)
  - Store session and item IDs with history. Restrict undo to the active set and define whether an exam answer can be changed before submission.
  - Verify — Start a different set and press U. Its roster, score and timer stay unchanged.

### B · Chemical correctness and grading

- [x] **B01 · P0 · Separate the two 3-hexyne outcomes** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/tools/build_rxn.py#L61)
  - Keep a connectivity score and add a required E or Z selection for these examples. Show both configurations after commitment.
  - Verify — The same skeleton plus Z passes Lindlar and fails the E criterion for the other problem. Reversing the view changes neither result.
- [x] **B02 · P0 · Let students draw iodine** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/js/sketch.js#L5)
  - Add I to element options, styling and valence. Apply the same capability checks to the formula helper.
  - Verify — The submitted drawing yields C6H5I and the target InChIKey. Check the palette on a narrow phone.
- [x] **B03 · P0 · Correct the sugar rule at its source** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/tools/build_trends.py#L123)
  - Name the former carbonyl carbon. Contrast C1 of glucose with C2 of fructose and specify what group each opens to.
  - Verify — A glucose and fructose pair asks for the carbon before and after ring closure. Each explanation agrees with the general rule.
- [x] **B04 · P1 · Test nitro-group representation** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/js/sketch.js#L133)
  - Offer a nitro template and formal charge tools. Round-trip each representation through the actual checker before calling an item answerable.
  - Verify — Draw all eight targets through the UI. Confirm the accepted structure and charge model. There is no assumption that every resolver fails today.
- [x] **B05 · P1 · State which fragment earns credit** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/js/app.js#L1891)
  - Separate co-products, regioisomers and equivalent representations. Specify the fragment to track or ask for both products with partial credit.
  - Verify — A methanol-only answer no longer demonstrates ester-to-aldehyde understanding. A valid alternate form remains accepted.
- [x] **B06 · P1 · Declare the assessed skill before drawing** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/js/app.js#L1845)
  - Label whether the item checks connectivity, relative stereochemistry or mechanism selection. Hide the family cue in independent mode.
  - Verify — A learner sees the rubric before starting. A correct skeleton earns no untested stereochemistry credit.
- [x] **B07 · P1 · Turn categorical shortcuts into scoped rules** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/tools/build_trends.py#L19)
  - Use favors, require a feasible beta hydrogen and geometry for E2, and distinguish allylic or benzylic activation from an arbitrary ring.
  - Verify — Compare a secondary pair and a blocked elimination. The feedback states exactly which condition changes the prediction.
- [x] **B08 · P1 · Qualify aromatic substitution rules** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/tools/build_trends.py#L100)
  - Limit the claim to the illustrated substrates. Explain stabilization by suitable electron-withdrawing groups and the separate requirements for benzyne.
  - Verify — Reviewers can classify an activated non-nitro example without being forced into the benzyne explanation.
- [x] **B09 · P1 · Make review status specific to each item** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/js/app.js#L836)
  - Track source, assumptions, reviewed version, reviewer scope and open disputes. Start with rules repeated in mixed practice, then mock keys.
  - Verify — Editing an answer resets its review status. Every released mock item links to its rationale and source.
- [x] **B10 · P1 · Check rankings for conditions and ties** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/tools/build_notes.py)
  - Check acidity10 and sn1sn2e17 for a missing deciding-factor prompt. State medium, reference convention and whether ties are defensible.
  - Verify — A close pair either names the conditions that resolve it or accepts a justified tie. Every rationale is reviewed.

### C · Spectra and data interpretation

- [x] **C01 · P0 · Restore the missing styrene labels** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/js/specpage.js#L41)
  - Use a safe separator for the RDKit annotation and add a check for fallback drawings. Then distinguish the two hydrogens spatially.
  - Verify — All 40 assignments render notes. An independent learner can tell which vinyl H corresponds to each resonance.
- [x] **C02 · P0 · Resolve overlapping peak controls** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/js/specpage.js#L79)
  - Provide an explicit signal list and a chooser for overlapping hit areas. For coincident shifts describe the ambiguity in this model.
  - Verify — Every signal is selectable by tap and keyboard. The two 1.40 ppm entries can be chosen separately and described by multiplicity.
- [x] **C03 · P1 · Record one first attempt per signal** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/js/specpage.js#L185)
  - Record first accuracy once and store correction as a separate event if useful. Include peak identity in future logs.
  - Verify — Wrong then correct yields one miss and one resolution, with no extra miss. Correct immediately yields one success.
- [x] **C04 · P1 · Make narrow spectra readable** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/js/specpage.js#L66)
  - Add a synchronized peak table before answering, a focusable zoom window, readable axes and prev/next controls that do not reveal assignments.
  - Verify — All 40 examples remain solvable on a narrow screen with the graph concealed and only equivalent structured data available.
- [x] **C05 · P1 · Preserve focus during assignment** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/js/specpage.js#L181)
  - Move focus to the answer group with a concise signal summary. After a correct answer focus the next unassigned peak.
  - Verify — Complete ethanol from start to finish without a pointer or having to tab through global navigation again.
- [x] **C06 · P1 · Teach what an NMR signal count assumes** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/js/spec.js#L442)
  - Distinguish predicted environments, unresolved overlap and the introductory approximation. Explain stereochemical uncertainty alongside the result.
  - Verify — A simple symmetric molecule and 2-butanol receive different caveats. Advanced answers can explain a justified alternate count.
- [x] **C07 · P2 · Ask for evidence before accepting a structure** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/js/specpage.js#L419)
  - Let students pin formula, degree of unsaturation, IR and proton evidence to a candidate. Ask which clue eliminates an isomer.
  - Verify — A correct guess with incompatible evidence gets feedback about the unsupported clue separately from the structure score.
- [x] **C08 · P2 · Bridge idealized and measured spectra** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/js/specpage.js#L136)
  - Pilot a small measured set with verified reuse rights, sample metadata and a switch between simplified and observed views.
  - Verify — Students explain two differences on an unseen spectrum. Every measured trace carries its source and conditions.
- [x] **C09 · P2 · Teach exclusion as well as identification** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/js/specpage.js#L97)
  - Pair an alcohol and a carbonyl example. Ask which expected band is absent and which hypothesis it rules out.
  - Verify — A student cannot pass by recognizing a single intense line while ignoring a contradictory region.

### D · Course architecture and teaching

- [x] **D01 · P1 · Publish the full lessons already written** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/js/app.js#L287)
  - Build one structured lesson source. Keep the short summary and expose longer explanations, tables, anchors and examples inline.
  - Verify — The six deeper NMR headings appear in the app and plain page, including the structure-solving routine. No duplicate practice section.
- [x] **D02 · P1 · Update the downloadable study pack** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/organic-chemistry-study-pack.zip)
  - Regenerate the pack from the current guide and publish the revision and creation date. Compare decompressed content in CI.
  - Verify — All 27 chapter files and the 116 current TSV lines agree with the selected source revision.
- [x] **D03 · P1 · Connect the synthesis lesson to the studio** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/js/app.js#L268)
  - Link a short existing route such as s_cishex, offer Backward first and follow it with an independent variant using earlier prerequisites.
  - Verify — A student can go from Topic 11 to a suitable backward route, save a note and return without browsing Practice.
- [x] **D04 · P1 · Expand the most useful learning sequence** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/js/path.js#L7)
  - Build shorter versions for acid–base reasoning, stereochemistry and carbonyl addition. Reuse the same return engine.
  - Verify — Each pilot includes a worked example, a one-variable comparison, an independent variant and a delayed new example.
- [x] **D05 · P1 · Show mixed-practice coverage honestly** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/js/mix.js#L76)
  - Show availability when a topic is marked read. Route unsupported topics to a targeted set, then build patterns for 2, 4, 5, 6 and 15.
  - Verify — A student who marks only Topic 5 as read sees appropriate practice or an explicit alternative instead of a silent topic mismatch.
- [x] **D06 · P1 · Teach spatial ideas with spatial tasks** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/js/app.js#L287)
  - Add a butane rotation task and a two-chair mapping with numbered atoms. Prompt for a prediction before revealing the comparison.
  - Verify — A new viewing axis and a substituted chair test transfer. The student explains what changed and what stayed fixed.
- [x] **D07 · P1 · Make stereochemical reasoning observable** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/js/app.js#L287)
  - Ask for priorities, viewing direction and handedness separately. Include identical rotations and a meso counterexample.
  - Verify — A correct final letter with an incorrect priority order triggers targeted feedback. Rotating a structure preserves the answer.
- [x] **D08 · P1 · Introduce the arrow tool before full mechanisms** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/js/app.js#L268)
  - Provide a guided source and destination tutorial with proton transfer, bond cleavage, charge accounting and one invalid move.
  - Verify — A novice can explain why each arrow begins at electrons and complete the first Topic 7 card unaided.
- [x] **D09 · P2 · Add first-principles worked solutions** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/js/app.js#L287)
  - Use one fully annotated example, one partially completed example and one independent prompt. Fade help when learners succeed.
  - Verify — On the formal-charge exercise the learner can count lone pairs and bonds and locate the source of a wrong total.
- [x] **D10 · P2 · Make prerequisites useful at the moment of need** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/js/md.js#L1)
  - Create an inline definition with one example, one counterexample and a short return link for terms like nucleophile, meso and enolate.
  - Verify — Looking up a term does not lose a draft. Closing the explanation restores focus to the original term.

### E · Visual design and hierarchy

- [x] **E01 · P1 · Give explanations a quiet surface** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/style.css#L12)
  - Keep the grid in the margins and drawing surfaces. Put lesson prose on a warm solid sheet with a single accent per hierarchy level.
  - Verify — A screenshot at phone size shows no grid intersections through letters, charges or superscripts in lesson prose.
- [x] **E02 · P1 · Use separate reading and working widths** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/style.css#L23)
  - Set prose around 60–72 characters per line. Let diagrams and side-by-side reasoning use a wider desk on large screens.
  - Verify — Compare 1366 and 768 px. Explanations remain readable while the diagram gains space without line lengths expanding.
- [x] **E03 · P1 · Reduce the initial 20-way choice** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/js/app.js#L384)
  - Put Resume, Fix a mistake and Choose a topic first. Keep a searchable all-tools view grouped by the question a student needs to solve.
  - Verify — A new learner can find product prediction or exam practice in two intentional choices from Practice.
- [x] **E04 · P1 · Group long practice menus** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/js/app.js#L268)
  - Lead with one recommended problem. Group the nine mechanisms, predictions and synthesis in counted disclosures. Keep the quiz near the objective.
  - Verify — The goal and a meaningful action are visible together. No tool is lost in the grouped version.
- [x] **E05 · P1 · Standardize chemistry typography** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/js/md.js#L1)
  - Use structured notation with semantic sub/sup, readable minus signs, unbroken formula units and pronounceable labels. Keep plain text on copy when appropriate.
  - Verify — Test NH₄⁺, sp², pKₐ, ¹³C, β, SN2 notation and a long reagent line in all seven themes and at 135% size.
- [x] **E06 · P2 · Give Izzy a teaching role** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/js/app.js#L76)
  - Keep Izzy as an optional coach. Use a misconception-specific cue after an error, and hide decoration while drawing or taking an exam.
  - Verify — A first-time student gets one relevant cue. A returning learner can silence it without losing chemistry feedback.
- [x] **E07 · P2 · Clarify the icon language** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/index.html#L1)
  - Replace ambiguous glyphs with consistent icons and visible tool names where room permits. Keep accessible names and shortcut hints.
  - Verify — Search, watch, hint, answer and settings are identifiable in a monochrome printout and by accessible name.
- [x] **E08 · P2 · Create a consistent diagram legend** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/style.css#L187)
  - Use line style, shape and text for state. Separate atom colors from selection and answer status. Extend the existing color-safe arrows.
  - Verify — Every feedback state remains distinguishable in grayscale, both light and dark, without relying on red or green.

### F · Discovery and navigation

- [x] **F01 · P1 · Match the first action to student intent** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/js/app.js#L173)
  - Offer Foundations, Pick my current topic and Prepare for an exam. Keep Topic 7 as a named demo. Remember the choice locally.
  - Verify — A first-week student starts with bonds. A returning Organic II student resumes the chosen unit without a forced onboarding form.
- [x] **F02 · P1 · Move reference tools within reach** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/js/app.js#L240)
  - Place a compact lookup row over the module list and expose a searchable reference command from each exercise.
  - Verify — Molecules, Reagents and Quick Reference are reachable without scrolling through the course.
- [x] **F03 · P1 · Normalize chemistry queries** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/js/app.js#L253)
  - Use a shared Unicode-normalized search key, map dash variants and common Greek names, and retain chemical charges and locants. Highlight original text.
  - Verify — Test NaBH4/NaBH₄, pKa/pKₐ, SN2/SN₂, beta/β and Diels-Alder/Diels–Alder. Preserve Fe²⁺ versus Fe³⁺.
- [x] **F04 · P1 · Unify the finder and full search** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/js/app.js#L2179)
  - Use a single index for chapters, definitions, routes, examples and drills. Include a visible Search all results option and a touch Close button.
  - Verify — Finder and full search agree on relevant destinations. A typo offers a correction and a valid empty search never traps the user.
- [x] **F05 · P1 · Preserve the trail back to an exercise** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/js/app.js#L2213)
  - Record origin, scroll position, focused control and a resumable draft for internal jumps. Keep the standard browser Back path.
  - Verify — Open a reagent mid-problem and return to the exact drawing and position. A shared URL opens a clean exercise.
- [x] **F06 · P2 · Give deep links human-readable titles** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/js/app.js#L2213)
  - Resolve item metadata in one route registry. Include compound and exercise type in titles, bookmarks, Continue and breadcrumbs.
  - Verify — The HBr example resumes with the molecule name. Two spectrum tabs have distinguishable titles.
- [x] **F07 · P2 · Offer a task-based study index** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/js/app.js#L240)
  - Index decision questions and common alternate course names. Let Help me choose return a concept, a worked example and a drill.
  - Verify — A student searching for inversion, chair flip or signal count reaches a matching interactive task directly.

### G · Mechanisms and purposeful animation

- [x] **G01 · P1 · Separate drawing order from reaction timing** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/js/app.js#L1313)
  - Label the group as one elementary step. Keep sequential narration, then replay grouped arrows together with one before/after state change.
  - Verify — SN2 shows one step, two arrows and no intermediate. SN1 shows separate steps and an intermediate state.
- [x] **G02 · P1 · Make bond and charge changes inspectable** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/js/mech.js#L11)
  - Preserve atom positions where meaningful. Show a change list with formed, broken and charge changes. Allow before/after toggling without motion.
  - Verify — The SN2 card identifies O–C formed, C–Br broken, oxygen neutral and bromide negative. Net charge remains −1.
- [x] **G03 · P1 · Improve long mechanism playback** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/js/app.js#L1338)
  - Add named steps, replay current step and jump from a transcript line. Give Predict next before the next arrow group.
  - Verify — The learner can revisit the relevant proton transfer without replaying the mechanism or losing the paused step.
- [x] **G04 · P1 · Offer a worked example to beginners** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/js/app.js#L1321)
  - Offer Show me one and Let me try, with a partially completed task after watching. Keep independent attempts for returning learners.
  - Verify — A first-time learner can watch without a warning and then completes a different item without auto-reveal.
- [x] **G05 · P1 · Explain the misconception, then require a repair** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/js/why.js#L18)
  - Identify the precise source or destination problem. Show what the proposed arrow would imply, then ask for the smallest correction.
  - Verify — Test wrong source, wrong destination, an omitted arrow and an accepted alternate. No feedback invents an intermediate.
- [x] **G06 · P1 · Distinguish local barriers from peak heights** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/js/app.js#L1784)
  - Ask for each local barrier explicitly, label the plotted quantity and assumptions, and reserve a rate-control claim for a specified kinetic model.
  - Verify — Use 0 → 50 → 40 → 65. Students identify 50 and 25 as local rises and 65 as the higher peak without converting that into a universal rate law.
- [x] **G07 · P2 · Link mechanism and energy views** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/js/app.js#L1797)
  - For the matching examples select an intermediate to show its structure and select a transition state to describe bond changes. Distinguish reaction coordinate from elapsed time.
  - Verify — The bromomethane example has one barrier. A stepwise example lets the learner match an intermediate to its valley.
- [x] **G08 · P2 · Distinguish resonance, rotation and reaction visually** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/js/app.js#L287)
  - Use a static resonance hybrid with contributor overlays, curved arrows for electron bookkeeping and angle controls for rotation.
  - Verify — A learner classifies resonance, equilibrium and rotation examples and explains whether any atom changed position or connectivity.
- [x] **G09 · P2 · Design an accessible conformation scrubber** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/style.css#L254)
  - Lock the C2–C3 viewing axis, synchronize dihedral angle and relative energy, and offer six named stops plus a still comparison.
  - Verify — At 60° and 180° students can compare gauche and anti without animation. Keep the same atom numbers and energy reference.
- [x] **G10 · P2 · Offer full control of time and motion** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/js/app.js#L1350)
  - Offer manual advance, pause on hidden tabs and pause after each step. Do not hijack Space when a button has focus.
  - Verify — An entire mechanism is understandable as static frames. Returning to a backgrounded tab never skips a critical explanation.

### H · Phone, touch and accessibility

- [x] **H01 · P1 · Fix the mock blueprint overflow** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/js/course.js#L384)
  - Use stacked section rows or a clearly bounded, labeled table scroller with compact headings and points.
  - Verify — No document overflow at 320, 375, 390 or 768 px with default, 125% and 135% size. Labels and totals remain visible.
- [x] **H02 · P1 · Contain course editor and preference controls** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/style.css)
  - Give grid children min-width zero, bound selects and inputs, and stack labels when needed. Check lesson title and Top bar options.
  - Verify — Each control, date and action is reachable without horizontal page scrolling or clipped focus outlines.
- [x] **H03 · P1 · Support tap-to-connect arrows** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/js/mech.js#L135)
  - Allow tap source then tap destination, show a source halo, enlarge separated hit areas and offer Cancel alongside keyboard and drag.
  - Verify — Finish SN2 and a crowded Robinson step using taps only. Test accidental scroll, pointer cancellation and removal.
- [x] **H04 · P1 · Keep the prompt and action visible while drawing** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/style.css#L23)
  - Provide a compact reaction strip, expandable editor and action bar above the bottom navigation. Respect safe areas and on-screen keyboards.
  - Verify — At 375 × 812 the active canvas, current substrate and Check are usable together. Focused controls never sit behind fixed bars.
- [ ] **H05 · P1 · Expose interactive diagrams as controls** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/js/mech.js#L79)
  - Use a named group for interactive SVGs, image semantics for static ones and an ordered source/target alternative. Test with actual assistive technology.
  - Verify — NVDA and VoiceOver users can identify the selected source, destination, error and recovery without relying on visual coordinates.
  - **Partial.** Named controls, single-arrow edits and virtual activation passed in Chromium. Verify spoken output, cancellation, repair and focus order with VoiceOver and NVDA users.
- [x] **H06 · P1 · Fix the review shortcut contrast** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/style.css)
  - Remove opacity from that label or choose a verified foreground. Extend theme checks from color tokens to final composited states.
  - Verify — Normal-size key text reaches at least 4.5:1 in every shipped theme, including hover and focus.
- [x] **H07 · P1 · Provide a non-pointer drawing route** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/js/sketch.js#L13)
  - Add an atom and bond list editor with keyboard Add, Connect, Change order and Undo. Offer editable text notation as an expert shortcut.
  - Verify — Keyboard-only learners build a branched structure, close a ring and correct a bond without needing to know SMILES.
- [ ] **H08 · P1 · Scale diagrams independently from text** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/style.css#L187)
  - Fit the actual molecule bounds. Put zoom, fit and pan controls outside the drag surface and use a larger lower bound for label size.
  - Verify — A dense diagram and long charges are readable at an enlarged text setting with no loss of reachable targets.
  - **Partial.** Inspect atoms enlarges labels and follows bonds, and zoom follows keyboard focus. Fit can still make small charges hard to read. Verify inspection, rotation and reachability on physical phones.
- [x] **H09 · P2 · Expose progress visually and in words** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/js/app.js#L789)
  - Label each skill with a numerator, denominator and date range. Add expandable text tables and readable names for charts.
  - Verify — Touch and keyboard users retrieve the same numbers as a mouse user without long-pressing or guessing bar lengths.
- [x] **H10 · P2 · Test settings in combination** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/js/prefs.js#L131)
  - Use a small pairwise matrix including forced colors, large text, reduced motion, compact density and custom accents. Offer Reset appearance.
  - Verify — A bad custom setting always has a reachable recovery path. Key actions retain visible focus in every test state.

### I · Drawing, structures and synthesis

- [x] **I01 · P1 · Separate unavailable, invalid and incorrect** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/js/app.js#L924)
  - Use typed outcomes for unavailable service, malformed graph, unsupported notation and mismatch. Preserve the draft and avoid a penalty on service errors.
  - Verify — Simulate a timeout, a server error, excessive valence and a valid wrong molecule. Each yields a distinct recovery action.
- [x] **I02 · P1 · Explain a structural mismatch** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/js/sketch.js#L133)
  - Compare carbon count, functional group, unsaturation and changed site. Give one clue without showing the target skeleton.
  - Verify — Wrong regioisomer, unchanged reactant and wrong chain length produce different clues. The next attempt remains editable.
- [x] **I03 · P1 · Offer an editor that can recover mistakes** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/js/sketch.js#L10)
  - Add redo, atom move, bond-order preview, fit to drawing and a reversible Clear. Keep carbon and common heteroatoms visible.
  - Verify — Construct a substituted ring, move a branch, fix a bond and undo Clear without changing unrelated atoms.
- [x] **I04 · P1 · Link two-dimensional and three-dimensional thinking** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/js/app.js#L710)
  - Synchronize atom highlighting, add reset and axis-align presets, and distinguish a model conformer from a guaranteed lowest-energy structure.
  - Verify — Select a carbon in the drawing and locate it in the model after rotation. A 2D fallback never claims to show 3D.
- [x] **I05 · P2 · Show how the name was chosen** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/js/build.js#L24)
  - Highlight parent, competing direction and first differing locant. Add Predict the name before revealing it.
  - Verify — A student explains the parent and numbering for a new branched example and can switch between marked and unmarked views.
- [x] **I06 · P1 · Keep synthesis intermediates aligned** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/js/synth.js#L130)
  - Use a persistent route strip, number conserved atoms and highlight the bond changed at the selected step. Collapse steps on phones.
  - Verify — Select any intermediate and switch direction. The same bond and atoms remain highlighted and previous work survives.
- [x] **I07 · P2 · Support defensible alternative routes** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/js/synth.js#L277)
  - Let learners save an unlisted proposal, mark the unclear transformation and compare constraints or changed bonds with an accepted route.
  - Verify — An unknown route never earns a false failure or automatic success. A saved proposal reopens with its reasoning.
- [x] **I08 · P2 · Turn the notebook into a revision tool** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/js/notebook.js#L6)
  - Save a failed branch, the corrected step and a short reason. Generate a review prompt from that exact contrast.
  - Verify — A saved mistake becomes a card hiding the repair and linking back to the source step.

### J · Practice, feedback and retention

- [x] **J01 · P1 · Separate retries from the core score** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/js/mix.js#L61)
  - Keep the initial ten and follow-ups visibly distinct. Score independent attempts separately and explain why a new item appeared.
  - Verify — After two misses and two successful repairs show 8/10 initial and 2/2 repairs. Progress never appears to move backward.
- [x] **J02 · P1 · Make the meaning of Hard consistent** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/js/log.js#L64)
  - Define independent, assisted, revealed and skipped as outcome fields. Keep FSRS ratings as scheduling inputs and label both reports.
  - Verify — The same assisted solve is classified the same way across practice surfaces even when review intervals differ.
- [x] **J03 · P1 · Explain why a topic review may be empty** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/js/app.js#L343)
  - Show due, new eligible and unlocked-by-practice counts. Link to an untried interactive example from the empty state.
  - Verify — For a new Topic 7 profile the advertised review size matches the queue. Any excluded activities are named.
- [x] **J04 · P1 · Offer useful feedback before statistical thresholds** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/js/insights.js#L20)
  - Give a descriptive recent-mistakes view with sample sizes and immediate repairs. Retain the higher threshold for pattern claims.
  - Verify — After five eligible answers the student can revisit a miss without seeing an unsupported diagnosis.
- [x] **J05 · P1 · Define progress by demonstrated skill** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/js/app.js#L787)
  - Display exposure, independent accuracy and delayed recall separately with examples and dates. Label a card streak as such.
  - Verify — Reading alone cannot fill a proficiency measure. A delayed unseen example can improve evidence of transfer.
- [x] **J06 · P2 · Measure retention with unfamiliar items** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/js/mix.js#L29)
  - Tag near and far variants. Reserve a structurally different example for a later session and keep it out of early hints.
  - Verify — Compare unaided scores on immediate variants and held-out 7-day variants with separate denominators.
- [x] **J07 · P2 · Reward understanding in games** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/js/app.js#L1046)
  - Offer an untimed version with an explanation prompt, a repair round and an optional course filter.
  - Verify — The same educational goal can be met with timing disabled. No penalty for taking longer to read a diagram.
- [x] **J08 · P2 · Ask why the disputed pair was reversed** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/js/app.js#L1527)
  - Highlight just the first inversion and ask for the structural difference. Restore the full ordering after the repair.
  - Verify — Students see which two items changed and which factor settled it. Tied or uncertain pairs are handled explicitly.

### K · Planning and course fit

- [x] **K01 · P1 · Open the exact mock the plan schedules** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/js/course.js#L73)
  - Pass exam scope, planned form and time as a single saved selection. Offer a labeled short form when the budget is smaller.
  - Verify — A 30-minute Form B block opens B for the same topics and explains any changed length. Returning does not reset the selected form.
- [x] **K02 · P1 · Show realistic plan capacity** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/js/course.js#L70)
  - Compute total minutes including existing reviews and mocks. Surface overfull days, offer a reschedule and keep a visible buffer.
  - Verify — Create a short plan with a large due queue. No over-budget day is silently labeled as fitting.
- [x] **K03 · P1 · Make a syllabus editable without JSON** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/js/course.js#L208)
  - Add a course wizard with topic chips, add/remove lesson, reorder, exam boundaries, dates and a preview. Retain file export.
  - Verify — A student can build two non-contiguous exam scopes from a blank start and export the result without a text editor.
- [x] **K04 · P2 · Make calendar entries actionable** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/js/course.js#L113)
  - Include a direct link, estimated time and a stable plan-specific event ID. Explain that exports are snapshots.
  - Verify — An imported entry opens the intended day. Re-exporting the same plan does not duplicate events in a tested calendar.
- [x] **K05 · P2 · Respect unavailable days and real pacing** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/js/course.js#L62)
  - Permit blocked days, weekday/weekend budgets and a conservative pace estimate by task type. Exclude idle gaps.
  - Verify — A student with no weekend availability receives no weekend blocks and sees any resulting shortfall.

### L · Resilience, data and performance

- [x] **L01 · P1 · Allow partial startup and a retry** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/js/app.js#L130)
  - Keep a small lesson shell available, distinguish missing optional data from empty results and add retry per section.
  - Verify — Break one dataset at a time. Unaffected topics remain readable. An unavailable drill never claims completion.
- [x] **L02 · P1 · Warn when progress cannot be saved** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/js/store.js#L12)
  - Return a save status, show a persistent temporary-session notice and offer immediate export. Keep the notebook and log consistent.
  - Verify — A simulated storage quota failure triggers a visible warning and export. Recovery clears it only after a successful write.
- [x] **L03 · P1 · Make restore predictable and reversible** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/js/app.js#L897)
  - Validate a versioned backup, preview counts and conflicts, take an automatic snapshot and allow rollback. Explain merge semantics.
  - Verify — Restore a populated profile into another profile, import twice and test a malformed file. No silent loss, duplicates or partial replacement.
- [x] **L04 · P1 · Prevent conflicting tabs from losing progress** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/js/log.js#L20)
  - Detect stale revisions, merge disjoint updates and prompt when the same item or notebook entry changed in two tabs.
  - Verify — Record different answers in two tabs, refresh both and verify the same history, due dates and notebook state.
- [x] **L05 · P1 · Keep offline content consistent across releases** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/sw.js#L4)
  - Use revisioned asset manifests and activate a complete compatible set. Await cache writes. Keep the previous working set until verification.
  - Verify — Interrupt an update halfway, go offline and reopen. Either release works as a unit, with a visible version and retry option.
- [x] **L06 · P1 · Make core drawing tasks independent of third parties** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/js/mol.js#L1)
  - Prebuild curated SVGs and use the local checker when loaded. Show a per-tool offline capability list and an explicit network fallback.
  - Verify — Airplane mode after saving supports core diagrams and chosen prediction tasks. New name lookups clearly state network requirements.
- [x] **L07 · P2 · Defer nonessential startup work** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/js/app.js#L130)
  - Create a lightweight manifest for counts, topic links and due items. Load heavy question content when needed. Preserve fast resume.
  - Verify — Compare cold and warm route timings under the same throttle. No RDKit or 3Dmol download on Today. Saved due counts still agree.
- [x] **L08 · P2 · Explain optional downloads and recovery** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/js/spec.js#L9)
  - Show what will be stored, progress, retry and remove-download actions. Separate essentials from optional molecular tools if useful.
  - Verify — A failed or cancelled download can be retried. Removing assets does not erase study history. Display sizes are labeled estimates.
- [x] **L09 · P2 · Make error reports safe to share** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/js/app.js#L2161)
  - Show the exact draft, allow answer redaction, explain that a submitted issue can be public and keep a copy-only option.
  - Verify — Nothing is sent automatically. A learner can submit only an item identifier and a correction without sharing an answer.
- [x] **L10 · P2 · Explain what “erase” covers** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/js/app.js#L908)
  - List categories and allow selective removal. Keep an easy backup option and separate downloaded content from personal work.
  - Verify — After a full reset, reopen offline and online. No old lookup or progress reappears. A preferences-only reset preserves answers.

### M · Publishing, trust and measurement

- [x] **M01 · P1 · Make the publication pipeline check every edition** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/tools/build_static.py#L104)
  - Generate app, static, print, offline and ZIP editions from the same manifest. Check headings, card counts, IDs and deep links.
  - Verify — Intentionally remove one lesson section from an output. The build fails with its source path and missing heading.
- [x] **M02 · P1 · Test outcomes as well as page loads** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/tests/site.mjs#L59)
  - Complete representative flows through scoring, reload, recovery, review and delayed return. Include generated keyboard and pointer tests.
  - Verify — Continuous integration catches a broken launch, an invalid perfect score, a duplicate log, missing diagram labels and a lost exam.
- [x] **M03 · P1 · Check every answer against the available tools** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/tests/data.test.js#L230)
  - Maintain an editor capability manifest for atoms, charge, bond order, ring closures and stereo. Verify accepted paths through each actual UI.
  - Verify — A new item requiring an unsupported tool is blocked or routed to another response format before publishing.
- [x] **M04 · P2 · Help students find the right lesson from search** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/index.html#L5)
  - Describe distinctive mechanism feedback, worked examples and free scope accurately. Add stable example anchors and a direct Try this lesson action.
  - Verify — Each topic has a distinct title, objective, useful excerpt and functioning link to the matching exercise. Verify actual indexing separately.
- [x] **M05 · P2 · Create practice sheets students can use on paper** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/tools/build_static.py#L122)
  - Print high-contrast structures, generous drawing space and a separate answer section, including revision and short return URL.
  - Verify — A four-question worksheet prints on US Letter and A4 with no clipped structures or answers on the question page.
- [x] **M06 · P2 · Keep the codebase easy to validate** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/js/app.js#L110)
  - Extract pure attempt scoring and routing metadata first. Reuse existing module boundaries and keep legacy hashes intact. Avoid a rewrite without performance evidence.
  - Verify — A scoring change can be verified headlessly. Old URLs, card identifiers and backups still work.
- [x] **M07 · P2 · Measure learning without collecting student answers** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/index.html#L1)
  - Prefer local summaries or opt-in studies. Define start, independent success, help, abandon and return events without raw answers or molecule text.
  - Verify — Audit one study session. Only approved categorical measures leave the device. Report numerator, denominator and follow-up attrition.
- [ ] **M08 · P2 · Check whether improvements teach transferable skills** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/js/insights.js#L51)
  - Compare a revised worked example against the current flow on unfamiliar matched items at 7 days. Report uncertainty and baseline experience.
  - Verify — Write the scoring rubric and stopping rule first. Keep descriptive pilot findings separate from claims of learning gains.
  - **Partial.** A matched seven-day pilot protocol defines scoring, stopping rules and missing follow-ups. An instructor must review the materials and volunteers must complete the study before results can be reported.
- [x] **M09 · P2 · Close the loop on corrected content** · [Source](https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/cb110887de72be6fedacb8b5f94192c138f48ffc/js/app.js#L2139)
  - Publish concise errata with item, revision, correction and reason. Offer a fresh retry when a graded rule changes.
  - Verify — A prior learner can identify that an answer changed and retry without losing unrelated progress.

## Topic follow-up

1. **Bonds and properties** — Build methoxide by counting electrons. Mark the oxygen charge, then explain why two polar C=O bonds cancel in linear CO₂.

2. **Representations** — Show acetate as Lewis and skeletal structures. Select the two equivalent contributors, then reveal the hybrid with unchanged nuclei.

3. **Acids and bases** — Identify both conjugate pairs before revealing pKₐ. Predict which side wins, compute the approximate equilibrium factor and reverse the equation.

4. **Alkanes and chairs** — Rotate butane about a labeled bond and match the Newman view to the energy trace. Flip a methyl chair while keeping its up/down label fixed.

5. **Stereoisomerism** — Rank substituents at one center, choose a viewpoint and assign R/S. Rotate the scene and ask whether the configuration changed. Add a meso pair.

6. **Arrows and energy** — Pick an electron source before its target. Repair one invalid arrow, redraw the resulting charges and match the move to a barrier.

7. **Substitution and elimination** — Keep the existing comparison path. Add a secondary substrate with a blocked anti geometry, then ask which pathway is still feasible.

8. **Alkene reactions** — Use one alkene with two conditions. Ask where the new group goes and which face it approaches as separate questions.

9. **Alkynes** — Switch the two 3-hexyne reduction conditions. Reuse the same skeleton and independently grade whether the ethyl groups finish together or apart.

10. **Radicals** — Add single-barbed arrow support. Identify initiation, propagation and termination, then track which step regenerates the radical.

11. **Multistep synthesis** — Open an existing two-step route backward. Mark the key bond, verify carbon accounting and test the route in the forward direction.

12. **Alcohols and phenols** — Compare three alcohol classes under the same oxidation model. Identify whether the relevant carbon has a hydrogen and explain the limit.

13. **Ethers and epoxides** — Open the same unsymmetrical epoxide under two specified conditions. Mark attack site and inversion before seeing either product.

14. **IR and mass spectra** — Show an IR trace and a formula. Rule out one functional group with missing evidence, then check a mass or isotope clue.

15. **NMR spectroscopy** — Publish the six hidden lesson sections. Start with ethanol integration, move to a coupled pair and finish with a structure puzzle and explicit uncertainty.

16. **Conjugation** — Tie diene geometry, the orbital picture and Diels–Alder bond changes together. Contrast the kinetic and thermodynamic products on one shared diagram.

17. **Aromaticity** — Have learners mark the continuous p-orbital loop before counting electrons. Compare pyrrole and pyridine lone pairs and include a nonplanar decoy.

18. **Aromatic substitution** — Choose an activating or deactivating substituent, predict direction, then order two transformations. Add a case where the first group blocks the plan.

19. **Aldehydes and ketones** — Contrast nucleophilic addition with substitution by asking whether a group can leave. Follow the carbonyl carbon and the oxygen through the steps.

20. **Acid derivatives** — Use the same acyl group in four derivatives. Rank leaving-group ability, predict a feasible conversion and track the acyl-derived product.

21. **Enols and enolates** — Mark all alpha sites on an unsymmetrical ketone. Compare kinetic and equilibrium selection, then identify the new carbon–carbon bond in an aldol.

22. **Amines** — Contrast aniline and an alkylamine with lone-pair overlays. Translate the explanation into a basicity ranking and follow up with a route choice.

23. **Organometallics** — Use a carbon-count challenge to choose the carbon partner. Include a competing protic group and ask why the original plan fails.

24. **Carbohydrates** — Link Fischer and Haworth drawings by carbon number. Compare C1 in glucose with C2 in fructose and test which anomeric carbon remains available.

25. **Amino acids and peptides** — Give one peptide, vary pH across one pKₐ at a time and ask which group changes. Mark the cleavage site and identify the new termini.

26. **Lipids** — Compare cis and trans chain packing using the same chain length. Identify ester bonds, then map fragments after hydrolysis.

27. **Polymers** — Switch between monomer and bracketed repeat unit. Identify new bonds and decide whether a small molecule was lost in each example.
