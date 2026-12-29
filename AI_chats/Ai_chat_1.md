# CIN Track — AI Chat 1

**Project conversation record**
**Original discussion date:** 2026-12-29
**Added to this copy:** 2026-12-30
**Record type:** Condensed record of the project chat; not a verbatim transcript.

## Project discovery

The project owner described a web-based checker and decoder for Indian Corporate Identification Numbers (CINs) and Limited Liability Partnership Identification Numbers (LLPINs). It is intended for people who handle corporate records, contracts, invoices, and client information, including non-technical users.

The first release checks and explains identifier formats. It does not look up company or LLP records or claim that an entity exists. Registry lookup is future scope.

## Agreed product requirements

- Accept one identifier or a list of up to 1,000 entries, one per line.
- Ignore blank lines, trim surrounding whitespace, and normalize lowercase letters for checking while preserving the original input for display.
- Process all entries in a batch; keep duplicates visible and mark every occurrence, including the first.
- Let users review results on screen and download batch results as CSV.
- Reset clears the input, results, filters, and counts.
- Make the app responsive and easy to navigate for first-time, non-technical users.
- Use the brand name **CIN Track** and a navy-blue visual direction. No sign-in or sign-up.

### Result statuses

- **Valid format:** all applicable structural and recognized-code checks pass. This does not confirm an MCA record.
- **Invalid format:** a definite structural or confirmed rule is violated. Explain the issue and suggest what to recheck where possible.
- **Needs review:** the structure parses, but a code or combination cannot be confidently interpreted. Show reliably decoded fields, preserve the raw value, and explain what needs verification. Unfamiliar or historically uncertain cases should not be marked invalid by default.

## Identifier handling baseline

### CIN

The working CIN layout is 21 characters:

| Positions | Field |
|---|---|
| 1 | Listing status: `L` or `U` |
| 2–6 | Five-digit NIC / industry code |
| 7–8 | Two-letter state code |
| 9–12 | Four-digit incorporation year |
| 13–15 | Three-letter company type code |
| 16–21 | Six-digit ROC registration number |

Invalid examples include incorrect field shapes, unrecognized state codes, year `0000`, and future years. Unknown NIC or company-type codes receive Needs review unless a confirmed rule proves a definite violation. All reliably decodable segments remain visible.

### LLPIN

The provisional recognition format is `AAA-0000` (three letters, a hyphen, four digits). The app displays the letter and numeric segments but does not assign semantic meanings to them. LLPIN semantic decoding remains future scope.

## Architecture and user flow

The approved first version uses React and TypeScript in the browser. It has no application server, database, account system, or MCA lookup. Input, validation, result state, and CSV generation run client-side.

The user enters identifiers, submits, sees status and decoded fields, reviews summary counts and filters, downloads a CSV for a batch, and uses Reset to start over. The CSV contains the full result set regardless of active filters.

## Design direction

The first-time experience should make the main task clear, use plain-language labels and warnings, keep original inputs visible, and explain format-check limitations. Typography should be readable, contrast and keyboard focus should be clear, and the layout should adapt to mobile and desktop. Detailed color values and screen styling remain open for later review.

## Implementation milestones

1. Created the validation-rules document and architecture/user-flow document.
2. Added a Mermaid architecture flowchart.
3. Created `design.md` and `progress.md` to capture the visual direction and project history.
4. Built the responsive, static form UI preview with placeholder input and results.
5. Added browser-side batch submission, CIN/LLPIN detection, validation messages, decoding, duplicate marking, summaries, filters, CSV export, and Reset.
6. Made CSV export batch-only and guarded the exporter against single-result calls.
7. Ran in-memory validation and CSV checks. Validation cases covered CIN segments, statuses, LLPIN cases, normalization, duplicates, mixed batches, blank lines, and the 1,000-entry limit. CSV checks covered batch gating, full-row output, formula safety, quoting, and object-URL cleanup. TypeScript compilation passed. Browser pointer/keyboard automation was not available, so the UI was not manually clicked through by the assistant.
8. Created local Git commit `57b9bb9` (`Build CIN Track validation prototype`). The commit contains the 16 reviewed project files. `node_modules/` was excluded and remains untracked. No push was made.

## Working instructions from the project owner

- Create, edit, and delete files only with approval, except `progress.md`, which is approved for ongoing progress updates.
- The assistant may read `progress.md`, `design.md`, and `architecture-user-flow.md` without asking. Write access to those standing documents is limited to `progress.md`.
- Work on only the approved files for the current step. Ask before inspecting or changing other feature files when needed.
- Work on one feature at a time, finish it before moving on, and wait for the owner's instruction before starting the next step.
- Do not add scope or change the approved architecture without discussing it and receiving approval. Suggestions are welcome.
- Log each completed step, changed files, and reasoning in `progress.md`.
- Create Git commits when requested. Never push without explicit instruction.

## References consulted

- [MCA Corporate Data Management metadata](https://www.mcacdm.nic.in/docs/metadata.pdf)
- [MoSPI National Industrial Classification 2008](https://mospi.gov.in/sites/default/files/main_menu/national_industrial_classification/nic_2008_17apr09.pdf)
- [MoSPI NIC 2025 release](https://new.mospi.gov.in/uploads/latestReleases/latest_release_1763453965588_95ca7bee-f39a-4568-a061-bcfb9a35cdd6_Press_Note_NIC_2025.pdf)

## Chat continuation — 2026-12-30

The project owner requested a separate Markdown file of this chat, named `Ai_chat_1.md`. This file was created as a separate condensed record; the earlier `CIN-Track-chat.md` remains unchanged.
