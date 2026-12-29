# CIN Track — Design Baseline

**Status:** Working design direction approved by the project owner. This document records the current product and visual direction; it is not a finished screen specification.

## Product experience

CIN Track helps CAs, lawyers, business owners, and other people without a technical background check CIN and LLPIN formats. The first-time experience explains the purpose of the checker and how to enter one number or a mixed list.

## Design principles

- Make the primary task—enter one or more numbers and check them—obvious on first visit.
- Use plain language for instructions, statuses, decoded fields, and warnings.
- Keep the number entered visible alongside the checked value.
- Show the scope note once: “We check the format only, not MCA records.”
- Keep results as compact, expandable rows on larger screens and readable cards on phones. Show Company or LLP, listing status, state, year, company type, result, and line number on each row.
- Support keyboard use and readable contrast, with clear focus states and visible labels. Status must include a word and an icon, not color alone.
- Use responsive layouts that work on desktop and mobile without sideways scrolling or hiding the main result details.

## Branding and visual direction

- **Brand name:** CIN Track
- **Primary color direction:** Navy blue
- **Typography:** A professional system sans-serif stack with body text at least 14px and a clear hierarchy for titles, instructions, statuses, and field labels.
- **Status presentation:** Use the labels Valid, Valid with warning, and Invalid. Color may reinforce status but must not be the only way to distinguish it.
- **Layout:** A website-style shell with a spaced navigation header, full-width navy purpose section, input-first checker, helpful feature cards, and branded footer. At 1366×768, show the input and Check button without scrolling. Results expand for details and adapt to mobile cards.
- **Purpose copy:** State clearly that CIN Track decodes supported CIN fields and checks LLPIN formats, including mixed lists.
- **Feature cards:** Use consistent checkmark icons to make the practical benefits easy to scan.

Use navy, blue, and off-white with strong contrast. The placeholder shows two examples and hides while the input has focus.

### Current copy and interaction

- The hero headline is **“CIN & LLPIN, clear at a glance.”** Explain that users can decode CIN fields and check LLPIN format, including both in one list.
- Put the purpose and first-time instructions above the checker. Tell users to enter one or more numbers, one per line.
- Keep the visible input label, two-example placeholder, **Try an example**, live line count, **Check**, and **Clear** controls.
- Use **Show info** / **Hide info** text for the expandable explanation instead of an icon-only control.
- Include a short checkmark-led features section and a branded footer. Avoid repeated claims and technical wording.

## Current screen flow

1. Initial checker screen with CIN Track branding, a visible label, two placeholder examples, live line count, concise instructions, and the single format-check scope note.
2. Results view with summary counts, filters, and one expandable row per non-empty input line.
3. Browser-based CSV download for the checked submission.
4. Clear returns the checker to its initial state and clears input, results, filters, and counts.
5. A helpful-features section summarizes mixed CIN/LLPIN batches, line tracking, space handling, examples, CSV export, and responsive use.

## Result content

Each result should show Company, LLP, or Unknown; line number; entered number; status; listing, state, year, and company type; applicable problems or warnings; and a duplicate badge when applicable. Expanded details show the checked number with incorrect characters highlighted and the industry code or registration number when available. For an LLP, show “Not applicable” for listing and “Not in LLPIN” for state, year, and company type. Use `CIN-LLPIN-validation-rules.md` as the source of truth for validation copy.

## Out of scope for this design baseline

- MCA/company/LLP record lookup or claims about entity existence and status.
- Semantic LLPIN decoding.
- Any feature not included in the approved project scope.
