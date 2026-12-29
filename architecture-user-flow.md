# CIN Track: User Flow and Architecture

## 1. Product goal

Provide an easy-to-use, responsive browser application for checking CIN and LLPIN formats. Users can submit one number or a list of up to 1,000 non-empty lines, understand problems and warnings in plain language, and export batch results as CSV.

The first version performs all work in the browser. It does not connect to MCA and does not confirm that an entity exists or is active.

## 2. User flow

1. **Open the checker.** The initial page explains its purpose and how to enter one CIN or LLPIN per line, including mixed lists of both. It displays the scope note once: “We check the format only, not MCA records.”
2. **Enter numbers.** Users type one value or paste a multiline list. Empty lines are ignored. The entered value is preserved.
3. **Submit.** The browser validates the non-empty entry count. If there are more than 1,000, it shows a submission-level message and asks the user to reduce the list.
4. **Normalize and identify.** For each entry, the browser preserves the original and creates an uppercase checking value without whitespace. Internal spaces removed during checking produce a warning. CIN and LLPIN candidates are identified using the rules in `CIN-LLPIN-validation-rules.md`.
5. **Validate and decode.** The app applies the agreed CIN and LLPIN rules, returns Valid, Valid with warning, or Invalid, decodes only CIN fields that pass their checks, and does not assign LLPIN segments meanings.
6. **Mark duplicates.** Duplicate groups are found using normalized checking values. Every occurrence, including the first, gets a duplicate badge and count.
7. **Review results.** The result area shows summary counts, filters, and compact expandable rows that become cards on phones. Every row shows Company, LLP, or Unknown; listing; state; year; company type; result; and line number. Expanded details show the checked number with incorrect characters highlighted, industry code, registration number, problems or warnings, and any permitted suggestion.
8. **Download CSV.** Users can export the currently checked results from the browser. The CSV includes all entries, whether filtered on screen or not, so filtering does not silently omit rows from the downloaded full result set.
9. **Clear.** Clear removes input, results, filters, and summary counts and returns to the initial state.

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
    company-types.ts   Versioned CIN company-type reference data
  export/
    csv.ts             CSV serialization and download
```

The state-code and company-type lists must follow the exact accepted values in the validation rules. Industry codes are checked for five-digit shape only; there is no NIC lookup or Needs review result.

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
    CompanyData[(CIN company-type codes)] --> Rules

    Rules --> Dedupe[Group normalized duplicates]
    Dedupe --> Results[Typed result set in browser memory]
    Results --> Summary[Summary counts and filters]
    Results --> List[Responsive results list]
    Results --> CSV[CSV serializer and browser download]

    UI --> Reset[Clear]
    Reset --> Clear[Clear input, results, filters, and counts]
    Clear --> UI
```

All processing, accepted code lists, and result state stay in the browser. There is no application server or MCA request in this release.

## 5. Processing model

The submit action runs a deterministic pipeline:

```text
raw multiline input
  -> split into lines and preserve original values
  -> ignore blank lines
  -> enforce 1,000-entry limit
  -> remove whitespace and uppercase the checking value
  -> detect CIN / LLPIN / unknown candidate
  -> validate structure and known rules
  -> decode reliably supported fields
  -> assign Valid / Valid with warning / Invalid
  -> group duplicates and attach duplicate markers
  -> compute summary counts
  -> render results and enable CSV export
```

Use a typed result model with at least:

- input index / line number
- original input
- normalized input
- detected identifier type (`CIN`, `LLPIN`, or `Unknown`)
- result (`Valid`, `Valid with warning`, or `Invalid`)
- decoded fields that pass their individual checks
- problems, warnings, suggested correction, and character positions to highlight
- duplicate total occurrence count, independent of the result

Validation logic should not depend on React components or browser rendering, making it easier to review and reuse if a future server/API is introduced.

## 6. Result presentation

The results page/section should contain:

- A summary of total, Valid, Valid with warning, Invalid, and duplicate entry counts.
- Filters for result and duplicates. Counts describe the full submission; filtering changes visible rows only.
- Every submitted non-empty entry, in input order.
- Original input prominently visible. The normalized checking value appears in expanded details.
- Every row shows Company, LLP, or Unknown; listing status; state; year; and company type. LLP rows show “Not applicable” for listing and “Not in LLPIN” for state, year, and company type.
- Expanded CIN details show industry code and registration number when valid. Highlight invalid characters and show permitted corrections as suggestions only.
- Plain-language exact messages defined in `CIN-LLPIN-validation-rules.md`.
- A persistent format-only scope note.

Use compact expandable rows on desktop and cards on phones. Avoid horizontal scrolling at 360px.

## 7. CSV export

Generate CSV entirely in the browser. Export all entries in the current submission, not only rows visible after filtering. Use these columns in order: Line, Number entered, Number checked, Type, Result, Problem or warning, Suggested correction, Listing status, State, Year of incorporation, Company type, Industry code, Registration number, Times in list.

Separate multiple problems or warnings with semicolons. For LLP rows, use “Not applicable” for listing, “Not in LLPIN” for state/year/company type, and leave industry code and registration number blank. For invalid CINs, include only fields that pass their checks; leave decoded fields blank for Unknown. Preserve leading zeroes in digit-only industry and registration values using Excel text formulas. Escape quotes, commas, and line breaks, and protect all user-entered text against spreadsheet formulas. The file should not contain data from earlier submissions after Clear.

## 8. Privacy and persistence

No server receives the entered numbers in this version. Do not retain input or results after Clear or page closure. Do not add analytics that capture number content. CSV content is created locally by the browser.

## 9. Scope boundaries

Included:

- Single and batch entry, up to 1,000 non-empty lines.
- Whitespace removal and uppercase normalization for checking while preserving original input.
- CIN rules for the 21-character format, accepted state and company-type values, incorporation year, and numeric fields.
- LLPIN pattern validation with a non-zero numeric part.
- Valid, Valid with warning, and Invalid results with specified messages.
- Duplicate markers, filters, summary counts, browser CSV export, and Clear.
- Responsive desktop/mobile interface.

Not included in this version:

- MCA or third-party record lookup, company/LLP details, or existence/activity verification.
- Semantic LLPIN decoding.
- User accounts, backend, server-side storage, or saved history.
- Any claim that matching the pattern proves an identifier was issued by MCA.
