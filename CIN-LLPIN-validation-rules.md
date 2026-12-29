# CIN and LLPIN validation rules

**Status:** Product rules agreed for the first implementation, with explicitly marked provisional rules where a complete authoritative code list is not yet established.

## 1. What a result means

The checker reports whether an identifier matches the structural and code rules implemented here. It does **not** confirm that an entity exists, is registered, is active, or that the entered identifier belongs to a particular entity. Those claims require an MCA or other authoritative record lookup and are outside this release.

Every non-empty input line receives exactly one primary status:

- **Valid format** — all applicable structural and recognized-code checks pass.
- **Invalid format** — at least one definite structural or confirmed-rule violation is found.
- **Needs review** — the structure can be parsed, but a code or combination cannot be confidently interpreted. This status is not used to reject unfamiliar or historically uncertain cases.

If a row has both a definite violation and an uncertain field, its primary status is **Invalid format**; all relevant issues can still be shown. Duplicate marking is independent of the primary status.

## 2. Input handling

1. Accept one or more identifiers, with a maximum of 1,000 non-empty entries per submission.
2. Split on line breaks. Ignore empty or whitespace-only lines.
3. Preserve the entered line exactly for display and CSV output.
4. For checking, trim leading and trailing whitespace and convert ASCII letters to uppercase. Do not silently remove internal spaces, punctuation, or a hyphen.
5. Process all entries when individual entries are invalid or need review.
6. Detect duplicates using the normalized checking value. Mark **every** occurrence, including the first. Do not make duplication change the primary validation status.
7. If more than 1,000 non-empty entries are supplied, do not partially check the first 1,000. Show the submission-level message: **“You can check up to 1,000 identifiers at a time. Remove some entries and try again.”**

### Type detection

- A normalized line with 21 characters is treated as a **CIN candidate**, even when one or more CIN fields are malformed. This lets the checker explain the field-level problem.
- A normalized line matching `^[A-Z]{3}-[0-9]{4}$` is an **LLPIN candidate**.
- A non-21-character line is also an LLPIN candidate when it contains a hyphen, or when it is exactly seven characters with three leading letters followed by four digits (the expected segments with a missing hyphen). These near-matches receive the specific LLPIN pattern error.
- A line that does not identify cleanly as either type is **Unknown** and receives Invalid format with the type-detection message below. Do not guess a type from arbitrary partial matches.
- CIN and LLPIN checks are independent; do not interpret an LLPIN as a CIN or vice versa.

## 3. CIN format and decoding

The agreed CIN layout is 21 characters:

| Positions (1-based) | Width | Field | Expected shape |
|---|---:|---|---|
| 1 | 1 | Listing status | `L` or `U` |
| 2–6 | 5 | NIC / industry code | Five digits |
| 7–8 | 2 | State code | Two letters |
| 9–12 | 4 | Incorporation year | Four digits |
| 13–15 | 3 | Company type / ownership code | Three letters |
| 16–21 | 6 | ROC registration number | Six digits |

Display all six fields for a 21-character CIN candidate, even if a field is malformed. Show the raw field value and a decoded label only when the value can be reliably interpreted.

### CIN validation rules

| Check | Outcome | Rule |
|---|---|---|
| Total length is not 21 | Invalid format | Definite length violation. This applies to any entry routed as a CIN candidate. |
| Character 1 is neither `L` nor `U` | Invalid format | Definite violation of the agreed listing-status alphabet. |
| Characters 2–6 are not all digits | Invalid format | Definite field-shape violation. |
| Characters 7–8 are not both letters | Invalid format | Definite field-shape violation. |
| State code has the right shape but is not in the agreed recognized state/UT code list | Invalid format | The user has explicitly chosen an unrecognized state code as a definite violation. The shipped list must be sourced and documented. |
| A state code is a known historical/legacy value whose current interpretation is uncertain | Needs review | Do not call a known historical value invalid solely because it is not current. |
| Characters 9–12 are not all digits | Invalid format | Definite field-shape violation. |
| Year is `0000` | Invalid format | A zero year is not a usable incorporation year. |
| Year is later than the current calendar year | Invalid format | Compare the four-digit year with the browser's current calendar year at check time. |
| Year equals the current calendar year | Continue checking | It is not future-dated. Do not infer that incorporation has happened. |
| Year is earlier than the current year | Continue checking | Do not impose a lower year bound without an authoritative rule. |
| Characters 13–15 are not all letters | Invalid format | Definite field-shape violation. |
| Company type code is recognized in the maintained code list | Continue checking | Decode to the verified label. |
| Company type code has the right shape but is unknown or historically uncertain | Needs review | Preserve and display the raw code; do not invent a label. |
| Characters 16–21 are not all digits | Invalid format | Definite field-shape violation. |
| A five-digit NIC code is not found in the maintained NIC reference | Needs review | Unless an authoritative, complete, time-appropriate rule proves it invalid, avoid rejecting a potentially historical code. |
| Every applicable check passes and all codes are confidently interpreted | Valid format | Does not assert MCA existence or current status. |

When multiple definite violations occur, show each applicable issue rather than stopping after the first. Likewise show all review items that can be identified.

## 4. LLPIN format and decoding

For this release, use the provisional recognition pattern `AAA-0000`: exactly three ASCII letters, a hyphen, and four digits (8 characters including the hyphen). This is a format-recognition rule agreed for the current scope, not a claim that the segments have verified semantic meanings.

For a matching LLPIN, display:

- Identifier type: **LLPIN**
- Letter segment: the first three letters
- Numeric segment: the final four digits
- Message that LLPIN segment meanings are not decoded in this release

Do not assign state, year, company type, or any other meaning to LLPIN characters. Decoding those segments is future scope pending reliable documentation.

| Check | Outcome | Rule |
|---|---|---|
| Exact pattern `^[A-Z]{3}-[0-9]{4}$` matches | Valid format | This is a pattern-only result under the current LLPIN scope. It does not confirm entity existence. |
| LLPIN-like candidate has wrong letter/digit/hyphen placement or length | Invalid format | Explain the expected pattern. Do not silently insert or remove punctuation. |
| A line cannot be identified as a CIN or LLPIN | Invalid format | Use the unknown-type message below. |

**Important scope label:** Because the official LLPIN format and decoding references have not yet been established in the project, the UI must not imply that this pattern-only check is full MCA validation. The status may remain **Valid format** per the agreed initial rule, accompanied by the LLPIN scope note below.

## 5. Exact interface text

Use these texts as the initial copy. They can be refined during UI review without changing the rule outcomes.

### Always-visible scope note

> **Format check only.** A valid format does not confirm that the company or LLP exists, is active, or matches an MCA record.

### Valid format

Status label: **Valid format**

Status explanation: **“All checks available for this identifier passed. This does not confirm an MCA record.”**

For an LLPIN that matches the provisional pattern, additionally show:

> **“LLPIN pattern recognized. Segment meanings are not decoded in this version.”**

### Invalid format messages

| Situation | Exact message |
|---|---|
| Unknown type / no supported pattern | **“We couldn't identify this as a CIN or LLPIN. Check the characters and expected format.”** |
| CIN length | **“CIN must contain exactly 21 characters. We found {actual}.”** |
| CIN listing status | **“CIN character 1 must be L or U. We found “{value}”.”** |
| CIN NIC characters | **“CIN characters 2–6 must be five digits. Check the industry code: “{value}”.”** |
| CIN state field shape | **“CIN characters 7–8 must be a two-letter state code. Check “{value}”.”** |
| CIN unrecognized state code | **“State code “{value}” is not in the recognized state/UT code list. Check CIN characters 7–8.”** |
| CIN year field shape | **“CIN characters 9–12 must be a four-digit incorporation year. Check “{value}”.”** |
| CIN year `0000` | **“CIN incorporation year cannot be 0000. Check characters 9–12.”** |
| CIN future year | **“Incorporation year {value} is in the future. Check CIN characters 9–12.”** |
| CIN company-type field shape | **“CIN characters 13–15 must be a three-letter company type code. Check “{value}”.”** |
| CIN registration-number field shape | **“CIN characters 16–21 must be six digits. Check “{value}”.”** |
| LLPIN pattern | **“LLPIN must follow the pattern AAA-0000: three letters, a hyphen, and four digits.”** |

### Needs review messages

Status label: **Needs review**

| Situation | Exact message |
|---|---|
| NIC code is structurally valid but not in the current reference list | **“NIC code “{value}” has the expected five-digit shape, but we couldn't confirm its meaning. Check the code against an authoritative reference.”** |
| CIN company-type code is unfamiliar or uncertain | **“Company type code “{value}” has the expected three-letter shape, but we couldn't confidently identify it. Check the code against an authoritative reference.”** |
| State code is known but historical/legacy interpretation is uncertain | **“State code “{value}” is recognized as a historical or uncertain code. Its meaning needs verification.”** |
| Any other structurally plausible combination is not covered by a confirmed rule | **“This identifier follows the expected structure, but one or more code combinations need verification.”** |

For Needs review, show all reliably decoded fields and the raw value of each uncertain field. Do not replace an uncertain field with a guessed label.

### Duplicate marker

Mark every occurrence with a **Duplicate** badge and show:

> **“This identifier appears {count} times in this list.”**

`{count}` is the total number of matching normalized entries, including the current entry. Duplicate text is additional to the primary status explanation.

### Input and empty-state messages

- Input helper: **“Enter one CIN or LLPIN per line. You can check up to 1,000 identifiers at a time.”**
- No non-empty entries: **“Enter at least one CIN or LLPIN to check.”**
- Reset action: **“Reset”**
- Reset confirmation is not required; reset clears the input, results, filters, and summary counts.

## 6. Edge-case and precedence behaviour

- Empty lines do not create results and do not count toward the 1,000-entry limit.
- Lowercase letters are accepted by normalization; original casing remains visible.
- Leading and trailing whitespace is ignored for checking; original whitespace remains visible in the original-input field.
- Internal whitespace is not removed. It causes the relevant structural check to fail.
- Punctuation is not repaired automatically. For example, an LLPIN without its hyphen is not silently corrected.
- A 21-character malformed entry is reported as a CIN candidate with field-specific findings, not as an unknown type.
- A value matching the LLPIN pattern is treated as LLPIN and is not tested as CIN.
- Several failures on one line yield one Invalid format status and multiple issue messages.
- If there are no definite failures but at least one uncertain interpretation, use Needs review.
- A duplicate can be Valid format, Invalid format, or Needs review; duplicate status is orthogonal.
- Preserve unrecognized raw values in results and CSV, including when no decoded label is available.
- The current year is evaluated at check time; do not hard-code the year into the rule.

## 7. Reference data and rule maintenance

Before implementation, store the source, retrieval date, coverage, and version for each recognized-code list used by the validator. At minimum, this applies to state/UT codes, NIC codes, and CIN company-type codes. Keep rule data separate from the validation algorithm so future corrections or historical additions do not require rewriting parsing logic.

If a list cannot distinguish an invalid code from a historical or uncertain one, classify it as **Needs review** unless the product owner confirms a stronger rule based on an authoritative source. The explicit current decision that an unrecognized state code is Invalid must be supported by the chosen state-code reference and an exception policy for known historical codes.

## 8. Future scope

- MCA or other registry lookup to confirm existence and current entity details.
- LLPIN semantic decoding after reliable documentation is found.
- Additional historical code sets and newly confirmed combinations.
- Any database, accounts, server-side processing, or persistence.
