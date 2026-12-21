# Seven-day formal charge pilot

Protocol revision 1 · 20 December 2026 · proposed, no participants or outcomes

## Question

Does working through the ammonium example and then changing one feature help a learner assign formal charge to a new nitrogen or oxygen center a week later? Freeze the two lessons, prompts and scoring below before inviting volunteers. An instructor should confirm the drawings, equivalent difficulty and scoring in advance.

## Design

Use a voluntary, supervised study with adults who are beginning organic chemistry. Give everyone the same instructions and access to accommodations. Explain that participation is optional, scores do not affect grades, and anyone may withdraw. Arrange the return session before assignment. Do not collect contact information in the app.

1. Ask whether the learner has practiced formal charge before. Record only yes or no. Give a neutral warm-up on a Lewis structure of water with two explicit lone pairs. Record whether the learner identified two pairs, two lines and zero charge on the first unaided response.
2. Within each experience group, shuffle balanced blocks of four assignments to the two lesson versions and the two test orders. Conceal assignment until after the warm-up. One participant completes one version. Use a fresh study profile and leave optional visit counts off.
3. In the reference lesson, use the Topic 1 guide and its formal charge explanation. In the revised lesson, use the guided worked example on ammonium followed by the ammonia comparison. Use the same six-minute study allowance and the same formal charge formula in both conditions. Stop before either group sees a test form. Allow extra reading time for accommodations in both groups.
4. Immediately administer one form below. Seven days later administer the other form, accepting days 6–8 for the primary summary. Keep the new form sealed until the return visit. Do not use the built-in delayed question as either test form. Ask about intervening formal charge practice with a single yes or no question. Count late checks separately.
5. Ask all three fields on each structure before opening any key. Offer a neutral prompt to finish omitted fields, with no chemical hints. Give explanations only after both items on that form are locked. If help is requested, log that category before giving it. Give both groups access to both lessons when the study ends.

## Matched forms and answer key for the facilitator

Show Lewis structures, with explicit lone pairs and no displayed formal charge. Point to the bold atom in the table. For the oxygen in each alkoxide, show three lone pairs. The highlighted nitrogen has no lone pairs. Supply N = 5 and O = 6 valence electrons. Ask for lone pairs, total bond lines and signed formal charge at the highlighted atom. Never display the key during testing.

| Form | Structure | Lone pairs | Bond lines | Formal charge |
| --- | --- | ---: | ---: | ---: |
| A | CH₃–CH₂–**O** | 3 | 1 | −1 |
| A | CH₂=**N**(H)–CH₃ | 0 | 4 | +1 |
| B | CH₃–CH=**N**(H)–CH₃ | 0 | 4 | +1 |
| B | CH₃–CH₂–CH₂–**O** | 3 | 1 | −1 |

Each pair changes the carbon skeleton while holding the local bonding pattern constant. Check that students recognize a double bond as two lines. A correct sign with wrong bookkeeping earns no item credit. Report individual field errors separately as diagnostic counts.

## Before opening results

- Stop after 40 assignments or six weeks of recruitment, whichever comes first. Finish the return window for everyone already assigned. Do not replace absent learners or stop for apparent improvement. Stop for a faulty key or unintended data disclosure, document it and start a new revision before collecting more data.
- The primary result is the proportion of on-time returners who answer **both** delayed structures correctly, unaided, on their first attempt. A returner who skips an item, requests help or opens the key before submission remains in the denominator. Record immediate scores the same way. Keep item-level diagnostics separate from the participant-level result.
- Keep only aggregate counts by version, experience and test order. Use a random session code on a participant-held card to pair visits. No names, typed answers, drawing strings, network logs or progress exports are required. Do not publish small subgroup tables that could identify individuals.
- Report assigned, started, submitted, independent success, help first, reveal first, unfinished at the end of the session, on-time return and late return. For each denominator, include the numerator. Report missing follow-up as (assigned − on-time returns) / assigned. A person absent on day 7 can still attend on day 8.
- For each arm report the immediate and delayed proportions with 95% Wilson intervals, the difference in percentage points and the number of missing checks. For sensitivity, bound the delayed proportion between successes / assigned and (successes + missing) / assigned. Show the baseline warm-up and experience balance. If a denominator is zero, show “No observations”. Do not pool the two item responses as independent people.
- Treat this as a descriptive feasibility pilot. Report recruitment, item ambiguity and differential return first. Revise the design before using a larger, separately planned evaluation to make claims about learning gains.

## Local summaries and request audit

Progress counts one opening per guided skill. A submitted independent problem has a locked first answer. The return denominator includes every skill whose seven-day wait has elapsed, including already completed checks. Unfinished work can be resumed. The app does not label an absent student as having abandoned a lesson. In a supervised session, “unfinished” means opened with no independent submission by the end of the session.

The 30-day practice summary reads only dates, exercise types and outcome fields. A hint or reveal before submission counts as help or reveal. A later retry leaves the first result intact. Saved exam omissions use a separate denominator from the latest three retained reports. Local summaries cannot replace random assignment or the matched test forms above.

The browser test in [discovery.mjs](../tests/discovery.mjs) routes a simulated deployment to local fixtures. It checks a spectrum response, scheduling and Progress with visit counts off. Enabling counts loads a local substitute for the counter and checks the category, generic title and empty referrer. Disabling counts and reloading removes it. This tests the site's configuration and outgoing requests in that session. It does not audit a third-party service or the separate network-based molecule lookup tools.

## Compute a descriptive summary

Open [Field checks](field-checks.html) in a browser and expand M08. The calculator uses aggregate counts only. It divides immediate success by starts and on-time success by on-time returns. It reports the guided version minus the reference version in percentage points, [Wilson intervals](https://itl.nist.gov/div898/handbook/prc/section2/prc241.htm) for each proportion and the missing-visit bounds above. Zero denominators remain undefined. Keep the experience, order, warm-up, help and late-return counts alongside the output. The tool performs no significance test and saves no participant data.
