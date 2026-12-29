# CIN Track — Design Baseline

**Status:** Working design direction approved by the project owner. This document records the current product and visual direction; it is not a finished screen specification.

## Product experience

CIN Track helps people who work with corporate records check and understand CINs and LLPINs without needing technical knowledge. The first-time experience should make it clear what to enter, what the result means, and what the checker cannot verify.

## Design principles

- Make the primary task—enter one or more identifiers and check them—obvious on first visit.
- Use plain language for instructions, statuses, decoded fields, and warnings.
- Keep the user's original input visible alongside the result.
- Show the limits of format checking clearly: a passing format check does not confirm an MCA record, company existence, or current status.
- Keep results easy to scan when there are many entries. Preserve each entry's relationship to its result.
- Support keyboard use and readable contrast, with clear focus states and labels.
- Use responsive layouts that work on desktop and mobile without hiding important result details.

## Branding and visual direction

- **Brand name:** CIN Track
- **Primary color direction:** Navy blue
- **Typography:** Clear, readable type with distinct hierarchy for page title, instructions, status, decoded field labels, and supporting text.
- **Status presentation:** Use visible text labels for Valid format, Invalid format, and Needs review. Color may reinforce status but must not be the only way to distinguish it.
- **Layout:** Simple navigation and a focused checker screen. Use a wide input area for batch entry and a result layout that can adapt from a desktop table-like view to mobile-friendly stacked entries.

Exact color values, typefaces, spacing, component styling, and detailed screen layouts remain open for the design step. No additional product features are implied by this baseline.

## Current screen flow

1. Initial checker screen with CIN Track branding, concise instructions, a multiline input, and the format-check scope note.
2. Results view with summary counts, filters, and one result per non-empty input line.
3. Browser-based CSV download for the checked submission.
4. Reset returns the checker to its initial state and clears input, results, filters, and counts.

## Result content

Each result should keep the original input visible and show its detected type, status, applicable messages, reliably decoded fields, and duplicate marker when applicable. Use the approved rules and exact messages in `CIN-LLPIN-validation-rules.md` as the source of truth for validation copy.

## Out of scope for this design baseline

- MCA/company/LLP record lookup or claims about entity existence and status.
- Semantic LLPIN decoding.
- Any feature not included in the approved project scope.
