# CIN and LLPIN Checker: User Flow and Architecture

## 1. Product goal

Provide an easy-to-use, responsive browser application for checking and decoding CINs and recognizing LLPINs. Users can submit one identifier or a list of up to 1,000 entries, understand format problems in plain language, review uncertain cases, and export batch results as CSV.

The first version performs all work in the browser. It does not connect to MCA and does not confirm that an entity exists or is active.

## 2. User flow

1. **Open the checker.** The initial page explains that users can enter one identifier per line, with up to 1,000 entries. A scope note says the tool checks format and does not confirm MCA registration.
2. **Enter identifiers.** Users type one value or paste a multiline list. Empty lines are ignored. Input is not modified in place.
3. **Submit.** The browser validates the non-empty entry count. If there are more than 1,000, it shows a submission-level message and asks the user to reduce the list.
4. **Normalize and identify.** For each entry, the browser keeps the original string and creates a trimmed, uppercase checking value. It detects CIN candidates by 21-character length and LLPIN candidates by the agreed `AAA-0000` pattern.
5. **Validate and decode.** The app applies the rules in `CIN-LLPIN-validation-rules.md`, decodes supported CIN fields, and reports LLPIN letter/numeric segments without assigning meanings to them.
6. **Mark duplicates.** Duplicate groups are found using normalized checking values. Every occurrence, including the first, gets a duplicate badge and count.
7. **Review results.** The result area shows summary counts, filter controls, and a row/card for each non-empty input. Each item shows original input, detected type, primary status, all issues/review notes, decoded fields where reliable, and duplicate information.
8. **Download CSV.** Users can export the currently checked results from the browser. The CSV includes all entries, whether filtered on screen or not, so filtering does not silently omit rows from the downloaded full result set.
9. **Reset.** Reset clears input, results, filters, and summary counts and returns to the initial state.

## 3. Technology decisions

- **Framework:** React
- **Language:** TypeScript
- **Runtime model:** Client-side only; no application server or API required for the initial release.
- **CSV:** Generated and downloaded in the browser.
- **State:** In-memory UI state only. Do not persist identifiers in local storage, cookies, or a database.
- **Responsive UI:** Use accessible form controls, clear type hierarchy, keyboard support, and mobile-friendly result cards/table layout.

Build tooling, package versions, hosting, and component/styling libraries can be selected during implementation planning. They do not change the functional rules in this document.

## 4. Application structure

Keep the interface separate from deterministic domain logic. A suggested source layout is:

```text
src/
  app/                 Application shell and page composition
  components/          Input, summary, result list, filters, CSV/reset controls
  domain/
    normalize.ts       Original and normalized input handling
    identify.ts        CIN/LLPIN candidate detection
    cin.ts             CIN field validation and decoding
    llpin.ts           Provisional LLPIN pattern recognition and segments
    duplicates.ts      Duplicate grouping by normalized value
    result.ts          Shared result/status/issue types
  data/
    state-codes.ts     Versioned state/UT reference data
    nic-codes.ts       Versioned NIC reference data
    company-types.ts   Versioned CIN company-type reference data
  export/
    csv.ts             CSV serialization and download
```

The code lists above must carry source/version metadata. If authoritative coverage is not settled for a particular code family, the validator should use Needs review for uncertain interpretations, subject to the explicit state-code rule in the validation document.

### Architecture flowchart

```mermaid
flowchart TD
    User[User] --> UI[React user interface]
    UI --> Input[Input and submit controls]
    Input --> Guard{1 to 1,000 non-empty entries?}
    Guard -- No --> LimitMessage[Show input or entry-limit message]
    Guard -- Yes --> Preserve[Preserve original lines]
    Preserve --> Normalize[Normalize checking copies]
    Normalize --> Detect[Identify CIN, LLPIN, or unknown]
    Detect --> Rules[TypeScript validation and decoding]

    StateData[(State and UT codes)] --> Rules
    NICData[(NIC code reference)] --> Rules
    CompanyData[(CIN company-type codes)] --> Rules

    Rules --> Dedupe[Group normalized duplicates]
    Dedupe --> Results[Typed result set in browser memory]
    Results --> Summary[Summary counts and filters]
    Results --> List[Responsive results list]
    Results --> CSV[CSV serializer and browser download]

    UI --> Reset[Reset]
    Reset --> Clear[Clear input, results, filters, and counts]
    Clear --> UI
```

All processing, code references, and result state stay in the browser. There is no application server or MCA request in this release. The data nodes represent local, versioned reference data bundled with the application.

## 5. Processing model

The submit action runs a deterministic pipeline:

```text
raw multiline input
  -> split into lines and preserve original values
  -> ignore blank lines
  -> enforce 1,000-entry limit
  -> normalize each value for checking
  -> detect CIN / LLPIN / unknown candidate
  -> validate structure and known rules
  -> decode reliably supported fields
  -> assign Valid format / Invalid format / Needs review
  -> group duplicates and attach duplicate markers
  -> compute summary counts
  -> render results and enable CSV export
```

Use a typed result model with at least:

- input index / line number
- original input
- normalized input
- detected identifier type (`CIN`, `LLPIN`, or `Unknown`)
- primary status (`Valid format`, `Invalid format`, or `Needs review`)
- decoded fields (raw value, label if reliable, and confidence/source where useful)
- issue and review messages
- duplicate flag and total occurrence count

Validation logic should not depend on React components or browser rendering, making it easier to review and reuse if a future server/API is introduced.

## 6. Result presentation

The results page/section should contain:

- A summary of total, Valid format, Invalid format, Needs review, and duplicate entry counts.
- Filters for primary status and duplicates. Counts should describe the full submission; filtering changes visible rows only.
- Every submitted non-empty entry, in input order.
- Original input prominently visible. Normalized input may be shown as secondary detail for troubleshooting.
- CIN fields displayed in the defined six-part order, with raw segments retained even when the label is unavailable.
- LLPIN letter and numeric segments, plus the explicit note that semantic decoding is not included.
- Plain-language exact messages defined in `CIN-LLPIN-validation-rules.md`.
- A persistent format-only scope note.

Desktop may use a table-like layout. Mobile should use stacked result cards or another layout that avoids requiring horizontal scrolling for the essential status and issue text.

## 7. CSV export

Generate CSV entirely in the browser. Export all entries in the current submission, not only rows visible after filtering. Include columns for line number, original input, normalized input, detected type, status, duplicate flag, duplicate count, decoded fields, and issue/review messages.

Escape quotes, commas, and line breaks correctly. Treat user-controlled cell values safely so spreadsheet applications do not execute values as formulas. The file should not contain data from earlier submissions after Reset.

## 8. Privacy and persistence

No server receives the entered identifiers in this version. Do not retain input or results after Reset or page closure. Do not add analytics that capture identifier content. CSV content is created locally by the browser.

## 9. Scope boundaries

Included:

- Single and batch entry, up to 1,000 non-empty lines.
- Normalization for checking while preserving original input.
- CIN structural checks, supported decoding, and recognized-code checks.
- Provisional LLPIN pattern recognition and letter/numeric segment display.
- Valid format, Invalid format, and Needs review results with specified messages.
- Duplicate markers, filters, summary counts, browser CSV export, and Reset.
- Responsive desktop/mobile interface.

Not included in this version:

- MCA or third-party record lookup, company/LLP details, or existence/activity verification.
- Semantic LLPIN decoding.
- User accounts, backend, server-side storage, or saved history.
- Any claim that matching the pattern proves an identifier was issued by MCA.
