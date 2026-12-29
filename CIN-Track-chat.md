# CIN Track — Chat Record

**Updated:** 2026-12-30
**Record type:** Condensed product and implementation record; not a verbatim transcript.

## Project purpose

CIN Track is a browser-based format checker for Corporate Identification Numbers (CINs) and Limited Liability Partnership Identification Numbers (LLPINs). It is designed for CAs, lawyers, business owners, and other non-technical users. It does not check MCA records or confirm that an entity exists.

## Current validation requirements

### Results and input

- Every non-empty line receives one result: **Valid**, **Valid with warning**, or **Invalid**.
- Valid means all applicable rules pass; company existence is not checked. Valid with warning means the rules pass, but the user should recheck a specified warning. Any failed rule means Invalid.
- Accept one number or a mixed CIN/LLPIN list of up to 1,000 non-empty lines. Ignore blank lines. If the limit is exceeded, check none of the batch and show a clear message.
- Preserve the entered value. For checking, remove whitespace and convert lowercase letters to uppercase. Removed whitespace produces a warning; lowercase alone does not.
- Mark all occurrences of normalized duplicates, including the first. A duplicate badge and count never change the result.

### CIN

A CIN has 21 letters or digits:

| Positions | Field | Rule |
|---|---|---|
| 1 | Listing | `L` or `U` |
| 2–6 | Industry code | Five digits; no NIC lookup or warning |
| 7–8 | State | `AN AP AR AS BR CG CH CT DD DL DN GA GJ HP HR JH JK KA KL LA LD MH ML MN MP MZ NL OD OR PB PY RJ SK TG TN TR TS UK UP UR UT WB PN TZ DC ME MR UW WR` |
| 9–12 | Year of incorporation | 1850 through the current year |
| 13–15 | Company type | `PLC PTC OPC NPL FTC FLC GOI SGC GAP GAT ULL ULT` |
| 16–21 | Registration number | Six digits, not all zero |

Show decoded fields only when each field passes its own check. Preserve leading zeroes. Warnings apply only to `L` with `OPC` or `PTC`, state `OR`, `UR`, `CT`, or `UT`, and whitespace removed from inside the number.

For length errors, report the actual and required character counts. Otherwise identify the exact failed field and highlight incorrect characters.

### LLPIN and type detection

- LLPIN format is exactly three letters, a hyphen, and four digits; the four digits cannot all be zero.
- For LLPINs, listing is **Not applicable**; state, year, and company type are **Not in LLPIN**; industry code and registration number are blank. Do not assign semantic meanings to LLPIN segments.
- A no-hyphen value beginning with `L` or `U` and having 18–24 characters is a CIN candidate. Its category message is **“Invalid CIN”**.
- A value that looks close to `AAA-1234` is an LLPIN candidate. Its category message is **“Invalid LLPIN”**.
- Other input is Unknown and receives **“Not a valid CIN or LLPIN”**.
- Suggest corrections only for one-character `O/0`, `I/1`, `S/5`, `B/8`, or `@/A` mix-ups, and only if the corrected value passes all rules. Never change input automatically.

## Interface and architecture

The app is React and TypeScript, client-side only, with no MCA lookup, backend, database, or accounts. Its scope note appears once: **“We check the format only, not MCA records.”**

The CIN Track experience uses a navy, blue, and off-white website design, professional typography, a compact header, purpose and instructions at the top, visible multiline input, two-example placeholder, **Try an example**, line count, **Check**, **Clear**, and text-based **Show info** / **Hide info**. Results are compact expandable rows and mobile cards without sideways scrolling. The site includes checkmark-led feature cards and a footer.

Every result shows the type, listing, state, year, company type, result, and line number. Expanded details include the checked value, highlighted problems, permitted suggestion, industry code, registration number, and warnings where applicable.

## CSV requirements

Columns, in order:

`Line, Number entered, Number checked, Type, Result, Problem or warning, Suggested correction, Listing status, State, Year of incorporation, Company type, Industry code, Registration number, Times in list`

Use one value per column and semicolons between multiple messages. Type is Company, LLP, or Unknown; result uses the exact on-screen verdict. For invalid CINs, include only fields that pass their checks; leave unknown decoded fields blank. LLP fields use the placeholders above. Protect all user-entered text against spreadsheet formulas. For digit-only industry and registration values, use Excel text formulas such as `="019786"` to preserve leading zeroes. Export all checked rows regardless of active filters.

## Implementation and verification history

The original prototype was committed locally as `57b9bb9` (`Build CIN Track validation prototype`). Its earlier Valid format / Invalid format / Needs review statuses and NIC review behavior were replaced by the current rules above; those are historical, not current requirements.

The implemented application includes client-side CIN validation and decoding, LLPIN format validation, batch results, duplicate badges, character highlighting, restricted correction suggestions, responsive CIN Track UI, and the specified CSV format.

`tests/validation.test.mjs` contains 13 automated Node tests, including the requested examples (`L17110MH1973PLC019786`, `AAA-1234`, `L72900DL2018PTC334567`, `L17110MH1973PLC01978`, `L17110XX1973PLC019786`, `L17110MH2027PLC019786`, `AB1-2345`, `INVALID-CIN`, and `@AA-1234`), warning cases, duplicate verdict independence, CSV/result-data consistency, leading zeroes, and formula protection. The last verified `npm.cmd test` and `npm.cmd run build` both passed. Browser checks confirmed the input and Check button fit at 1366×768 and no horizontal overflow at 360px.

## Project working agreements

- Keep changes within the approved request and update `progress.md` after completed work.
- Create local commits when requested; never push without explicit instruction.

## References consulted

- [MCA Corporate Data Management metadata](https://www.mcacdm.nic.in/docs/metadata.pdf)
- [MoSPI National Industrial Classification 2008](https://mospi.gov.in/sites/default/files/main_menu/national_industrial_classification/nic_2008_17apr09.pdf)
- [MoSPI NIC 2025 release](https://new.mospi.gov.in/uploads/latestReleases/latest_release_1763453965588_95ca7bee-f39a-4568-a061-bcfb9a35cdd6_Press_Note_NIC_2025.pdf)
