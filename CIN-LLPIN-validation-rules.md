# CIN and LLPIN validation rules

**Status:** Product rules for the CIN Track format checker. A format result does not verify MCA records.

## 1. What a result means

The checker reports whether an identifier matches the structural and code rules below. It does **not** confirm that an entity exists, is registered, is active, or that the entered identifier belongs to a particular entity.

Every non-empty input line receives exactly one primary status:

- **Valid** — all applicable rules pass. Company existence is not checked.
- **Valid with warning** — all rules pass, but the user should recheck one of the specified warning cases.
- **Invalid** — at least one rule fails.

Warnings do not change a failed result from **Invalid**. Duplicate marking is independent of the result.

## 2. Input handling

1. Accept one or more identifiers, with a maximum of 1,000 non-empty entries per submission.
2. Split on line breaks. Ignore empty or whitespace-only lines.
3. Preserve the entered line exactly for display and CSV output.
4. For checking, remove whitespace and convert letters to uppercase. Preserve the original value. Removing whitespace inside a non-empty number adds a warning; lowercase alone does not.
5. Process all entries when individual entries are invalid or need review.
6. Detect duplicates using the normalized checking value. Mark **every** occurrence, including the first. Do not make duplication change the primary validation status.
7. If more than 1,000 non-empty entries are supplied, do not partially check the first 1,000. Show a clear message asking the user to reduce the number of lines.

### Type detection

- A normalized line starting with `L` or `U`, with no hyphen and 18–24 characters, is a **CIN candidate**, including malformed candidates. This lets the checker explain the field-level problem.
- A line matching or looking close to `AAA-1234` is an **LLPIN candidate**, including a missing hyphen or a wrong letter/digit in a field.
- A line that does not identify cleanly as either type is **Unknown** and receives an Invalid result with the type-detection message below. Do not guess a type from arbitrary partial matches.
- CIN and LLPIN checks are independent; do not interpret an LLPIN as a CIN or vice versa.

## 3. CIN format and decoding

The agreed CIN layout is 21 characters:

| Positions (1-based) | Width | Field | Expected shape |
|---|---:|---|---|
| 1 | 1 | Listing status | `L` or `U` |
| 2–6 | 5 | Industry code | Five digits |
| 7–8 | 2 | State code | Two letters |
| 9–12 | 4 | Incorporation year | Four digits |
| 13–15 | 3 | Company type / ownership code | Three letters |
| 16–21 | 6 | Registration number | Six digits; not all zeroes |

Display a CIN field only when that field passes its own check. Preserve leading zeroes in industry and registration numbers.

### CIN validation rules

| Check | Outcome | Rule |
|---|---|---|
| Total length is not 21 | Invalid | Show the actual and required character counts. |
| Character 1 is neither `L` nor `U` | Invalid | Identify character 1. |
| Characters 2–6 are not five digits | Invalid | Identify the characters that fail. |
| Characters 7–8 are not one of the listed codes | Invalid | Identify characters 7–8. |
| Characters 9–12 are not a four-digit year from 1850 through the current year | Invalid | Identify characters 9–12. |
| Characters 13–15 are not one of the listed company types | Invalid | Identify characters 13–15. |
| Characters 16–21 are not six digits or are all zeroes | Invalid | Identify the registration number characters that fail. |
| Industry code is five digits | Continue checking | No NIC reference lookup or “needs review” warning; five digits are sufficient. |
| All CIN rules pass and no warning applies | Valid | Does not assert MCA existence or current status. |

Recognized state codes: `AN AP AR AS BR CG CH CT DD DL DN GA GJ HP HR JH JK KA KL LA LD MH ML MN MP MZ NL OD OR PB PY RJ SK TG TN TR TS UK UP UR UT WB PN TZ DC ME MR UW WR`.

Recognized company types: `PLC PTC OPC NPL FTC FLC GOI SGC GAP GAT ULL ULT`.

Only these CIN cases add warnings when all rules pass:

- Listing status `L` with company type `OPC` or `PTC`.
- State code `OR`, `UR`, `CT`, or `UT`.
- Whitespace was removed from inside the entered number.

When multiple definite violations occur, show each applicable issue rather than stopping after the first. Likewise show all review items that can be identified.

## 4. LLPIN format and decoding

For this release, use the recognition pattern `AAA-0000`: exactly three letters, a hyphen, and four digits (8 characters including the hyphen). The four digits cannot all be zeroes.

For a matching LLPIN, display:

- Listing status: **Not applicable**
- State, year, and company type: **Not in LLPIN**
- Industry code and registration number: blank

Do not assign state, year, company type, or any other meaning to LLPIN characters. Decoding those segments is future scope pending reliable documentation.

| Check | Outcome | Rule |
|---|---|---|
| Exact pattern matches and numeric part is not all zeroes | Valid | This is a format-only result. |
| LLPIN-like candidate has wrong letter/digit/hyphen placement or length | Invalid | Explain the expected pattern and identify wrong characters. |
| A line cannot be identified as a CIN or LLPIN | Invalid | Use the unknown-type message below. |

The UI must not imply that a matching pattern proves MCA registration.

## 5. Exact interface text

Use these terms in the interface and CSV.

### Always-visible scope note

> We check the format only, not MCA records.

### Valid

Status label: **Valid**

### Invalid messages

| Situation | Exact message |
|---|---|
| Wrong-number category | Exact message |
|---|---|
| CIN candidate: starts with `L` or `U`, no hyphen, 18–24 characters | **“Invalid CIN”** |
| LLPIN-like candidate | **“Invalid LLPIN”** |
| Neither candidate | **“Not a valid CIN or LLPIN”** |
| CIN length | **“This CIN has {actual} characters; it needs 21.”** |
| Other failed rule | State the exact field and problem; mark the incorrect characters. |

Only suggest a correction for a one-character `O/0`, `I/1`, `S/5`, `B/8`, or `@/A` mix-up, and only when that corrected value passes every rule. Never change the entered value automatically.

Mark every repeated normalized value with a **Duplicate** badge and include the total count, including the current row. A duplicate never changes the verdict.

### Input and empty-state messages

- No non-empty entries: Show a clear message asking for a CIN or LLPIN.
- More than 1,000 non-empty entries: Show a clear message asking the user to reduce the number of lines.
- Clear action: **“Clear”**
- Clear confirmation is not required; Clear removes the input, results, filters, and summary counts.

## 6. Edge-case and precedence behaviour

- Empty lines do not create results and do not count toward the 1,000-entry limit.
- Lowercase letters are accepted; the checked value is uppercase and whitespace-free, while the original remains visible.
- Whitespace inside a number is removed for checking and adds a warning.
- A malformed CIN candidate is reported with field-specific findings, not as an unknown type.
- A value matching the LLPIN pattern is treated as LLPIN and is not tested as CIN.
- Several failures on one line yield one Invalid result and multiple issue messages.
- A duplicate can be Valid, Valid with warning, or Invalid; duplicate marking does not change the result.
- Preserve unrecognized raw values in results and CSV, including when no decoded label is available.
- The current year is evaluated at check time; do not hard-code the year into the rule.

## 7. Reference data and rule maintenance

Keep the recognized state and company-type values together with the validation rules so they can be corrected deliberately. Do not add a NIC reference lookup or an NIC warning.

## 8. Future scope

- MCA or other registry lookup to confirm existence and current entity details.
- LLPIN semantic decoding after reliable documentation is found.
- Additional historical code sets and newly confirmed combinations.
- Any database, accounts, server-side processing, or persistence.
