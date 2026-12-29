export type IdentifierType = 'CIN' | 'LLPIN' | 'Unknown'
export type ResultStatus = 'Valid format' | 'Invalid format' | 'Needs review'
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
  duplicateCount: number
}

export type ValidationBatch = {
  results: IdentifierResult[]
  error: string | null
}

const STATE_CODES: Record<string, string> = {
  AN: 'Andaman and Nicobar Islands',
  AP: 'Andhra Pradesh',
  AR: 'Arunachal Pradesh',
  AS: 'Assam',
  BR: 'Bihar',
  CH: 'Chandigarh',
  CG: 'Chhattisgarh',
  CT: 'Chhattisgarh (legacy code)',
  DD: 'Daman and Diu (legacy code)',
  DN: 'Dadra and Nagar Haveli (legacy code)',
  DL: 'Delhi',
  GA: 'Goa',
  GJ: 'Gujarat',
  HR: 'Haryana',
  HP: 'Himachal Pradesh',
  JK: 'Jammu and Kashmir',
  JH: 'Jharkhand',
  KA: 'Karnataka',
  KL: 'Kerala',
  LA: 'Ladakh',
  LD: 'Lakshadweep',
  MP: 'Madhya Pradesh',
  MH: 'Maharashtra',
  MN: 'Manipur',
  ML: 'Meghalaya',
  MZ: 'Mizoram',
  NL: 'Nagaland',
  OD: 'Odisha',
  OR: 'Odisha (legacy code)',
  PY: 'Puducherry',
  PB: 'Punjab',
  RJ: 'Rajasthan',
  SK: 'Sikkim',
  TN: 'Tamil Nadu',
  TG: 'Telangana',
  TS: 'Telangana (alternate code)',
  TR: 'Tripura',
  UP: 'Uttar Pradesh',
  UK: 'Uttarakhand',
  UR: 'Uttarakhand (legacy code)',
  WB: 'West Bengal',
}

const COMPANY_TYPES: Record<string, string> = {
  FLC: 'Public limited foreign company incorporated in India',
  FTC: 'Private limited foreign company incorporated in India',
  GAP: 'Guarantee and association company (public)',
  GAT: 'Guarantee and association company (private)',
  GOI: 'Union Government company',
  NPL: 'Section 8 / not-for-profit company',
  OPC: 'One Person Company',
  PLC: 'Public limited Indian non-government company',
  PTC: 'Private limited Indian non-government company',
  SGC: 'State Government company',
  ULL: 'Unlimited liability public company',
  ULT: 'Unlimited liability private company',
}

// Verified against the MoSPI NIC-2008 publication. This initial local set is
// intentionally small; codes outside it are Needs review, not Invalid.
const NIC_2008_CODES: Record<string, string> = {
  '62011': 'Writing, modifying, and testing computer programs for clients',
  '62012': 'Web-page designing',
  '62013': 'Software support and maintenance',
  '62020': 'Computer consultancy and computer facilities management',
}
// Source: MoSPI, National Industrial Classification 2008 (official publication).
// Only these entries have been verified for the prototype. Other five-digit
// values remain Needs review until the complete reference has been loaded.
export const nicReference = {
  standard: 'NIC-2008',
  sourceUrl: 'https://mospi.gov.in/sites/default/files/main_menu/national_industrial_classification/nic_2008_17apr09.pdf',
  retrievedOn: '2026-12-29',
  coverage: 'partial',
} as const

const trimAndNormalize = (value: string) => value.trim().toUpperCase()

function detectType(normalized: string): IdentifierType {
  if (normalized.length === 21 || /^[LU]\d{5}[A-Z]{2}\d{4}[A-Z]{3}/.test(normalized)) return 'CIN'
  if (/^[A-Z]{3}-\d{4}$/.test(normalized)) return 'LLPIN'
  if (normalized.includes('-') || /^[A-Z]{3}\d{4}$/.test(normalized)) return 'LLPIN'
  return 'Unknown'
}

function validateCIN(normalized: string): Pick<IdentifierResult, 'status' | 'fields' | 'messages'> {
  const fields: DecodedField[] = []
  const messages: string[] = []
  let needsReview = false

  if (normalized.length !== 21) {
    return {
      status: 'Invalid format',
      fields,
      messages: [`CIN must contain exactly 21 characters. We found ${normalized.length}.`],
    }
  }

  const listing = normalized.slice(0, 1)
  const nic = normalized.slice(1, 6)
  const state = normalized.slice(6, 8)
  const year = normalized.slice(8, 12)
  const companyType = normalized.slice(12, 15)
  const registration = normalized.slice(15, 21)

  fields.push({ label: 'Listing status', value: listing, meaning: listing === 'L' ? 'Listed' : listing === 'U' ? 'Unlisted' : undefined })
  fields.push({ label: 'NIC / industry code', value: nic, meaning: NIC_2008_CODES[nic] })
  fields.push({ label: 'State code', value: state, meaning: STATE_CODES[state] })
  fields.push({ label: 'Incorporation year', value: year, meaning: /^\d{4}$/.test(year) ? year : undefined })
  fields.push({ label: 'Company type', value: companyType, meaning: COMPANY_TYPES[companyType] })
  fields.push({ label: 'ROC registration number', value: registration, meaning: /^\d{6}$/.test(registration) ? 'Six-digit registration number' : undefined })

  if (listing !== 'L' && listing !== 'U') {
    messages.push(`CIN character 1 must be L or U. We found “${listing}”.`)
  }
  if (!/^\d{5}$/.test(nic)) {
    messages.push(`CIN characters 2–6 must be five digits. Check the industry code: “${nic}”.`)
  } else if (!NIC_2008_CODES[nic]) {
    needsReview = true
    messages.push(`NIC code “${nic}” has the expected five-digit shape, but we couldn't confirm its meaning. Check the code against an authoritative reference.`)
  }
  if (!/^[A-Z]{2}$/.test(state)) {
    messages.push(`CIN characters 7–8 must be a two-letter state code. Check “${state}”.`)
  } else if (!STATE_CODES[state]) {
    messages.push(`State code “${state}” is not in the recognized state/UT code list. Check CIN characters 7–8.`)
  }
  if (!/^\d{4}$/.test(year)) {
    messages.push(`CIN characters 9–12 must be a four-digit incorporation year. Check “${year}”.`)
  } else if (year === '0000') {
    messages.push('CIN incorporation year cannot be 0000. Check characters 9–12.')
  } else if (Number(year) > new Date().getFullYear()) {
    messages.push(`Incorporation year ${year} is in the future. Check CIN characters 9–12.`)
  }
  if (!/^[A-Z]{3}$/.test(companyType)) {
    messages.push(`CIN characters 13–15 must be a three-letter company type code. Check “${companyType}”.`)
  } else if (!COMPANY_TYPES[companyType]) {
    needsReview = true
    messages.push(`Company type code “${companyType}” has the expected three-letter shape, but we couldn't confidently identify it. Check the code against an authoritative reference.`)
  }
  if (!/^\d{6}$/.test(registration)) {
    messages.push(`CIN characters 16–21 must be six digits. Check “${registration}”.`)
  }

  const invalid = messages.some((message) =>
    message.startsWith('CIN character 1') ||
    message.startsWith('CIN characters 2–6') ||
    message.startsWith('CIN characters 7–8') ||
    message.startsWith('State code') ||
    message.startsWith('CIN characters 9–12') ||
    message.startsWith('CIN incorporation year') ||
    message.startsWith('Incorporation year') ||
    message.startsWith('CIN characters 13–15') ||
    message.startsWith('CIN characters 16–21'),
  )

  return {
    status: invalid ? 'Invalid format' : needsReview ? 'Needs review' : 'Valid format',
    fields,
    messages: messages.length ? messages : ['All checks available for this identifier passed. This does not confirm an MCA record.'],
  }
}

function validateLLPIN(normalized: string): Pick<IdentifierResult, 'status' | 'fields' | 'messages'> {
  if (!/^[A-Z]{3}-\d{4}$/.test(normalized)) {
    return {
      status: 'Invalid format',
      fields: [],
      messages: ['LLPIN must follow the pattern AAA-0000: three letters, a hyphen, and four digits.'],
    }
  }

  return {
    status: 'Valid format',
    fields: [
      { label: 'Letter segment', value: normalized.slice(0, 3) },
      { label: 'Numeric segment', value: normalized.slice(4, 8) },
    ],
    messages: [
      'All checks available for this identifier passed. This does not confirm an MCA record.',
      'LLPIN pattern recognized. Segment meanings are not decoded in this version.',
    ],
  }
}

function validateOne(original: string, lineNumber: number): IdentifierResult {
  const normalized = trimAndNormalize(original)
  const type = detectType(normalized)
  const common = { lineNumber, original, normalized, type, duplicateCount: 1 }

  if (type === 'CIN') return { ...common, ...validateCIN(normalized) }
  if (type === 'LLPIN') return { ...common, ...validateLLPIN(normalized) }
  return {
    ...common,
    status: 'Invalid format',
    fields: [],
    messages: ["We couldn't identify this as a CIN or LLPIN. Check the characters and expected format."],
  }
}

export function validateBatch(rawInput: string): ValidationBatch {
  const lines = rawInput.split(/\r\n|\n|\r/)
  const entries = lines
    .map((original, index) => ({ original, lineNumber: index + 1 }))
    .filter(({ original }) => original.trim().length > 0)

  if (entries.length > 1000) {
    return {
      results: [],
      error: 'You can check up to 1,000 identifiers at a time. Remove some entries and try again.',
    }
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
      messages: counts.get(result.normalized)! > 1
        ? [...result.messages, `This identifier appears ${counts.get(result.normalized)} times in this list.`]
        : result.messages,
    })),
  }
}
