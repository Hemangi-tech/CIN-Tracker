export type IdentifierType = 'CIN' | 'LLPIN' | 'Unknown'
export type ResultStatus = 'Valid' | 'Valid with warning' | 'Invalid'

export type DecodedField = {
  label: string
  value: string
  meaning?: string
}

export type IdentifierResult = {
  lineNumber: number
  original: string
  normalized: string
  type: IdentifierType
  status: ResultStatus
  fields: DecodedField[]
  messages: string[]
  problemPositions: number[]
  suggestedCorrection: string | null
  duplicateCount: number
}

export type ValidationBatch = {
  results: IdentifierResult[]
  error: string | null
}

type CheckResult = {
  fields: DecodedField[]
  problems: string[]
  problemPositions: number[]
  warnings: string[]
}

const STATE_CODES = new Set([
  'AN', 'AP', 'AR', 'AS', 'BR', 'CG', 'CH', 'CT', 'DD', 'DL', 'DN', 'GA',
  'GJ', 'HP', 'HR', 'JH', 'JK', 'KA', 'KL', 'LA', 'LD', 'MH', 'ML', 'MN',
  'MP', 'MR', 'MZ', 'NL', 'OD', 'OR', 'PB', 'PN', 'PY', 'RJ', 'SK', 'TG',
  'TN', 'TR', 'TS', 'TZ', 'UK', 'UP', 'UR', 'UT', 'UW', 'WB', 'WR', 'DC',
  'ME',
])

const LEGACY_STATE_CODES = new Set(['OR', 'UR', 'CT', 'UT'])

const COMPANY_TYPES: Record<string, string> = {
  PLC: 'Public limited company',
  PTC: 'Private limited company',
  OPC: 'One Person Company',
  NPL: 'Not-for-profit company',
  FTC: 'Foreign company (private)',
  FLC: 'Foreign company (public)',
  GOI: 'Union Government company',
  SGC: 'State Government company',
  GAP: 'Guarantee company (public)',
  GAT: 'Guarantee company (private)',
  ULL: 'Unlimited liability company (public)',
  ULT: 'Unlimited liability company (private)',
}

function normalize(value: string) {
  return value.replace(/\s/g, '').toUpperCase()
}

function detectType(normalized: string): IdentifierType {
  if (/^[LU]/.test(normalized) && !normalized.includes('-') && normalized.length >= 18 && normalized.length <= 24) return 'CIN'
  if (/^[A-Z0-9@]{2,4}-[A-Z0-9@]{3,5}$/.test(normalized)) return 'LLPIN'
  if (/^[A-Z0-9@]{3}\d{4}$/.test(normalized)) return 'LLPIN'
  return 'Unknown'
}

function addProblem(check: CheckResult, message: string, positions: number[]) {
  check.problems.push(message)
  check.problemPositions.push(...positions)
}

function validateCIN(normalized: string): CheckResult {
  const check: CheckResult = { fields: [], problems: [], problemPositions: [], warnings: [] }

  if (normalized.length !== 21) {
    check.problems.push(`This CIN has ${normalized.length} characters; it needs 21.`)
    if (normalized.length > 21) {
      check.problemPositions.push(...Array.from({ length: normalized.length - 21 }, (_, index) => index + 22))
    }
  }
  const invalidCharacters = [...normalized.matchAll(/[^A-Z0-9]/g)]
  if (invalidCharacters.length) {
    addProblem(check, 'A CIN can contain only letters and digits.', invalidCharacters.map((match) => (match.index ?? 0) + 1))
  }

  const listing = normalized.slice(0, 1)
  const industry = normalized.slice(1, 6)
  const state = normalized.slice(6, 8)
  const year = normalized.slice(8, 12)
  const companyType = normalized.slice(12, 15)
  const registration = normalized.slice(15, 21)

  if (listing === 'L' || listing === 'U') {
    check.fields.push({ label: 'Listing status', value: listing, meaning: listing === 'L' ? 'Listed' : 'Unlisted' })
  } else {
    addProblem(check, 'The first CIN character must be L or U.', normalized.length ? [1] : [])
  }

  if (/^\d{5}$/.test(industry)) {
    check.fields.push({ label: 'Industry code', value: industry })
  } else {
    addProblem(check, 'CIN characters 2–6 must be five digits.', Array.from({ length: Math.min(5, Math.max(0, normalized.length - 1)) }, (_, index) => index + 2))
  }

  if (/^[A-Z]{2}$/.test(state) && STATE_CODES.has(state)) {
    check.fields.push({ label: 'State', value: state })
  } else {
    addProblem(check, `State code “${state}” at characters 7–8 is not valid.`, [7, 8].filter((position) => position <= normalized.length))
  }

  if (/^\d{4}$/.test(year) && Number(year) >= 1850 && Number(year) <= new Date().getFullYear()) {
    check.fields.push({ label: 'Year of incorporation', value: year })
  } else if (!/^\d{4}$/.test(year)) {
    addProblem(check, 'CIN characters 9–12 must be a four-digit year.', [9, 10, 11, 12].filter((position) => position <= normalized.length))
  } else if (Number(year) < 1850) {
    addProblem(check, `Year ${year} is before 1850; check CIN characters 9–12.`, [9, 10, 11, 12])
  } else {
    addProblem(check, `Year ${year} is after the current year; check CIN characters 9–12.`, [9, 10, 11, 12])
  }

  if (COMPANY_TYPES[companyType]) {
    check.fields.push({ label: 'Company type', value: companyType, meaning: COMPANY_TYPES[companyType] })
  } else {
    addProblem(check, `Company type “${companyType}” at characters 13–15 is not recognized.`, [13, 14, 15].filter((position) => position <= normalized.length))
  }

  if (/^\d{6}$/.test(registration) && !/^0{6}$/.test(registration)) {
    check.fields.push({ label: 'Registration number', value: registration })
  } else if (!/^\d{6}$/.test(registration)) {
    addProblem(check, 'CIN characters 16–21 must be six digits.', [16, 17, 18, 19, 20, 21].filter((position) => position <= normalized.length))
  } else {
    addProblem(check, 'The registration number cannot be all zeros.', [16, 17, 18, 19, 20, 21])
  }

  if (check.problems.length === 0) {
    if (listing === 'L' && (companyType === 'OPC' || companyType === 'PTC')) {
      check.warnings.push(`Please recheck the listing status and company type: ${listing} and ${companyType}.`)
    }
    if (LEGACY_STATE_CODES.has(state)) {
      check.warnings.push(`Please recheck state code ${state}; it is an older code.`)
    }
  }

  return check
}

function validateLLPIN(normalized: string): CheckResult {
  const check: CheckResult = { fields: [], problems: [], problemPositions: [], warnings: [] }
  const letters = normalized.slice(0, 3)
  const digits = normalized.slice(4, 8)

  if (!/^[A-Z]{3}-\d{4}$/.test(normalized)) {
    check.problems.push('An LLPIN must have three letters, a hyphen, and four digits (AAA-0000).')
    if (!/^[A-Z]{3}$/.test(letters)) {
      for (let index = 0; index < Math.min(3, normalized.length); index += 1) {
        if (!/[A-Z]/.test(normalized[index])) check.problemPositions.push(index + 1)
      }
      if (normalized.length < 3) check.problemPositions.push(...Array.from({ length: 3 - normalized.length }, (_, index) => normalized.length + index + 1))
    }
    if (normalized[3] !== '-') check.problemPositions.push(4)
    if (!/^\d{4}$/.test(digits)) {
      for (let index = 4; index < Math.min(8, normalized.length); index += 1) {
        if (!/\d/.test(normalized[index])) check.problemPositions.push(index + 1)
      }
      if (normalized.length < 8) check.problemPositions.push(...Array.from({ length: 8 - normalized.length }, (_, index) => normalized.length + index + 1))
    }
  } else if (/^0{4}$/.test(digits)) {
    check.problems.push('The LLPIN number cannot be all zeros.')
    check.problemPositions.push(5, 6, 7, 8)
  }

  check.fields.push({ label: 'Listing status', value: 'Not applicable' })
  check.fields.push({ label: 'State', value: 'Not in LLPIN' })
  check.fields.push({ label: 'Year of incorporation', value: 'Not in LLPIN' })
  check.fields.push({ label: 'Company type', value: 'Not in LLPIN' })

  return check
}

function checkCandidate(normalized: string, type: IdentifierType): CheckResult {
  return type === 'CIN' ? validateCIN(normalized) : validateLLPIN(normalized)
}

const AMBIGUOUS_CHARACTERS: Record<string, string> = {
  O: '0',
  '0': 'O',
  I: '1',
  '1': 'I',
  S: '5',
  '5': 'S',
  B: '8',
  '8': 'B',
  '@': 'A',
  A: '@',
}

function suggestCorrection(normalized: string, type: IdentifierType): string | null {
  if (type === 'Unknown') return null

  const suggestions = new Set<string>()
  for (let index = 0; index < normalized.length; index += 1) {
    const replacement = AMBIGUOUS_CHARACTERS[normalized[index]]
    if (!replacement) continue

    const candidate = `${normalized.slice(0, index)}${replacement}${normalized.slice(index + 1)}`
    const candidateType = detectType(candidate)
    if (candidateType !== 'Unknown' && checkCandidate(candidate, candidateType).problems.length === 0) {
      suggestions.add(candidate)
    }
  }

  return suggestions.size === 1 ? [...suggestions][0] : null
}

function validateOne(original: string, lineNumber: number): IdentifierResult {
  const normalized = normalize(original)
  const type = detectType(normalized)
  const common = {
    lineNumber,
    original,
    normalized,
    type,
    duplicateCount: 1,
    suggestedCorrection: null as string | null,
  }

  if (type === 'Unknown') {
    return {
      ...common,
      status: 'Invalid',
      fields: [],
      messages: ['Not a valid CIN or LLPIN'],
      problemPositions: [],
    }
  }

  const check = checkCandidate(normalized, type)
  const hasInternalSpaces = /\S\s+\S/.test(original.trim())
  if (hasInternalSpaces) {
    check.warnings.push('Spaces inside the number were removed. Please recheck the number.')
  }

  const messages = check.problems.length
    ? [type === 'CIN' ? 'Invalid CIN' : 'Invalid LLPIN', ...check.problems, ...check.warnings]
    : check.warnings

  return {
    ...common,
    status: check.problems.length ? 'Invalid' : check.warnings.length ? 'Valid with warning' : 'Valid',
    fields: check.fields,
    messages,
    problemPositions: [...new Set(check.problemPositions)].sort((left, right) => left - right),
    suggestedCorrection: check.problems.length ? suggestCorrection(normalized, type) : null,
  }
}

export function validateBatch(rawInput: string): ValidationBatch {
  const lines = rawInput.split(/\r\n|\n|\r/)
  const entries = lines
    .map((original, index) => ({ original, lineNumber: index + 1 }))
    .filter(({ original }) => original.trim().length > 0)

  if (entries.length > 1000) {
    return { results: [], error: 'There are more than 1,000 non-empty lines. Remove some lines, then check again.' }
  }
  if (entries.length === 0) {
    return { results: [], error: 'Enter at least one CIN or LLPIN to check.' }
  }

  const results = entries.map(({ original, lineNumber }) => validateOne(original, lineNumber))
  const counts = new Map<string, number>()
  for (const result of results) counts.set(result.normalized, (counts.get(result.normalized) ?? 0) + 1)

  return {
    error: null,
    results: results.map((result) => ({
      ...result,
      duplicateCount: counts.get(result.normalized) ?? 1,
    })),
  }
}
