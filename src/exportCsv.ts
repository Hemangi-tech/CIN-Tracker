import type { IdentifierResult } from './validation'

const safeCell = (value: string | number | boolean) => {
  let text = String(value)
  if (/^[\s]*[=+\-@]/.test(text)) text = `'${text}`
  return `"${text.replaceAll('"', '""')}"`
}

function digitsAsTextCell(value: string) {
  if (!/^\d+$/.test(value)) return safeCell(value)
  return `"=""${value}"""`
}

function getFieldValue(result: IdentifierResult, label: string, includeCode = false) {
  const field = result.fields.find((item) => item.label === label)
  if (!field) return ''
  if (includeCode && field.meaning) return `${field.value} · ${field.meaning}`
  return field.meaning ?? field.value
}

export function downloadResultsCsv(results: IdentifierResult[]) {
  if (results.length < 2) return

  const headers = [
    'Line',
    'Number entered',
    'Number checked',
    'Type',
    'Result',
    'Problem or warning',
    'Suggested correction',
    'Listing status',
    'State',
    'Year of incorporation',
    'Company type',
    'Industry code',
    'Registration number',
    'Times in list',
  ]
  const rows = results.map((result) => [
    result.lineNumber,
    result.original,
    result.normalized,
    result.type === 'CIN' ? 'Company' : result.type === 'LLPIN' ? 'LLP' : 'Unknown',
    result.status,
    result.messages.join('; '),
    result.suggestedCorrection ?? '',
    getFieldValue(result, 'Listing status'),
    getFieldValue(result, 'State'),
    getFieldValue(result, 'Year of incorporation'),
    getFieldValue(result, 'Company type', true),
    getFieldValue(result, 'Industry code'),
    getFieldValue(result, 'Registration number'),
    result.duplicateCount,
  ])
  const content = [headers, ...rows]
    .map((row) => row.map((cell, index) =>
      index === 11 || index === 12
        ? digitsAsTextCell(String(cell))
        : safeCell(cell),
    ).join(','))
    .join('\r\n')
  const blob = new Blob(['\uFEFF', content], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = 'cin-track-results.csv'
  anchor.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 0)
}
