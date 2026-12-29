# CIN Track

CIN Track is a browser-based checker for Indian Corporate Identification Number (CIN) and Limited Liability Partnership Identification Number (LLPIN) formats. It is designed to help CAs, lawyers, business owners, and other non-technical users review one number or a mixed list.

> We check the format only, not MCA records.

## What it does

- Checks one number or a mixed CIN/LLPIN list, with up to 1,000 non-empty lines.
- Ignores blank lines and accepts lowercase input. The original entry is preserved while the checking value is uppercased and whitespace-free.
- Shows **Valid**, **Valid with warning**, or **Invalid**, with plain-language messages and incorrect-character highlighting.
- Decodes CIN fields that pass their individual checks. LLPINs are format-checked only; their characters are not semantically decoded.
- Marks every occurrence of a duplicate without changing its verdict.
- Offers a permitted correction suggestion only when a single-character lookalike fix passes all rules; it never changes input automatically.
- Provides expandable result details, result filters, duplicate filtering, and CSV export for batches.
- Works in a responsive layout on desktop and mobile.

## Validation at a glance

### CIN

A CIN must be 21 letters or digits, with these fields:

| Positions | Field | Check |
|---|---|---|
| 1 | Listing status | `L` or `U` |
| 2–6 | Industry code | Five digits; no NIC lookup is performed |
| 7–8 | State code | Must be in the accepted code list |
| 9–12 | Year of incorporation | 1850 through the current year |
| 13–15 | Company type | Must be in the accepted company-type list |
| 16–21 | Registration number | Six digits; cannot be all zeroes |

Warnings apply only when all checks pass and one or more of these conditions apply:

- Listing status is `L` and company type is `OPC` or `PTC`.
- State code is `OR`, `UR`, `CT`, or `UT`.
- Whitespace inside the number was removed for checking.

The accepted state and company-type codes, exact messages, type-detection rules, and field-level behavior are documented in [CIN-LLPIN-validation-rules.md](./CIN-LLPIN-validation-rules.md).

### LLPIN

An LLPIN must contain three letters, a hyphen, and four digits (`AAA-0000`). Its four digits cannot all be zero. CIN-only fields display **Not applicable** or **Not in LLPIN** as appropriate; industry code and registration number remain blank.

### Verdicts and corrections

- **Valid** — all applicable format rules pass.
- **Valid with warning** — the rules pass, but the user should recheck one of the warning cases above.
- **Invalid** — at least one rule fails.

A matching format does not establish that an identifier exists, is active, or belongs to a particular organization. Suggestions are limited to `O/0`, `I/1`, `S/5`, `B/8`, and `@/A` lookalikes, and appear only when the corrected value passes every applicable rule.

## Using the checker

1. Enter or paste one CIN or LLPIN per line. CINs and LLPINs can be mixed in one list.
2. Select **Check**. Empty lines are skipped; more than 1,000 non-empty lines produces a limit message and the batch is not partially checked.
3. Review the summary and result rows. Select **Show info** to view the normalized number, decoded fields, messages, and any allowed suggestion.
4. Use the result and duplicate filters as needed. Filtering does not change the checked batch.
5. Select **Download CSV** for a batch. Select **Clear** to remove the input and results.

Repeated normalized values are marked on every occurrence, including the first. Lowercase alone does not produce a warning; whitespace removed from inside a number does.

## CSV export

CSV export is available when at least two results are present. It includes all results in the current submission, regardless of active filters, using these columns in order:

`Line, Number entered, Number checked, Type, Result, Problem or warning, Suggested correction, Listing status, State, Year of incorporation, Company type, Industry code, Registration number, Times in list`

Multiple problems or warnings are separated by semicolons. Invalid CINs include only fields that pass their individual checks. Unknown input has no decoded fields. LLP rows use the placeholders described above. User-entered text is protected against spreadsheet formulas; digit-only industry and registration values are written as Excel text formulas to preserve leading zeroes.

## Privacy and limitations

All checking and CSV generation happen in the browser. The app has no backend, account system, database, MCA connection, or identifier persistence. Input is not sent to a server by this application.

The accepted codes and rules are local reference data, not a live registry. Always verify important legal, compliance, or business decisions with the appropriate official records and qualified professionals.

## Run locally

### Requirements

- Node.js `^20.19.0` or `>=22.12.0`
- npm

### Install and start

```sh
npm install
npm run dev
```

Open the local URL printed by Vite in your terminal.

### Available scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the local Vite development server |
| `npm test` | Run the automated validation and CSV tests with Node's test runner |
| `npm run build` | Type-check and create the production build in `dist/` |
| `npm run preview` | Preview the production build locally after building |

The app is a client-side static site and does not require environment variables or a backend. The `dist/` directory can be deployed to static hosting.

## Project structure

```text
src/
  App.tsx                 Main page, input flow, and results UI
  exportCsv.ts            Browser-based CSV generation and download
  main.tsx                React application entry point
  styles.css              Responsive visual styles
  validation.ts           CIN/LLPIN normalization, validation, and decoding
  vite-env.d.ts           Vite client type declarations
tests/
  validation.test.mjs     Validation and CSV tests
index.html                Page title and metadata
```

## Project documents

- [CIN-LLPIN-validation-rules.md](./CIN-LLPIN-validation-rules.md) — detailed validation rules and exact behavior.
- [architecture-user-flow.md](./architecture-user-flow.md) — application flow, architecture, and data handling.
- [design.md](./design.md) — brand, layout, and interaction direction.
- [progress.md](./progress.md) — project work log.
- [CIN-Track-chat.md](./CIN-Track-chat.md) — condensed product and implementation record.
