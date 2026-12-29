import type { IdentifierResult } from './validation'

const safeCell = (value: string | number | boolean) => {
  let text = String(value)
  if (/^[\s]*[=+\-@]/.test(text)) text = `'${text}`
  return `"${text.replaceAll('"', '""')}"`
}

export function downloadResultsCsv(results: IdentifierResult[]) {
  // CSV export is a batch action; a single result stays available on screen.
  if (results.length < 2) return

  const headers = [
    'Line',
    'Original input',
    'Normalized input',
    'Identifier type',
    'Status',
    'Duplicate',
    'Duplicate count',
    'Decoded fields',
    'Messages',
  ]
  const rows = results.map((result) => [
    result.lineNumber,
    result.original,
    result.normalized,
    result.type,
    result.status,
    result.duplicateCount > 1,
    result.duplicateCount,
    result.fields.map((field) => `${field.label}: ${field.value}${field.meaning ? ` (${field.meaning})` : ''}`).join('; '),
    result.messages.join('; '),
  ])
  const content = [headers, ...rows]
    .map((row) => row.map((cell) => safeCell(cell)).join(','))
    .join('\r\n')
  const blob = new Blob(['\uFEFF', content], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = 'cin-track-results.csv'
  anchor.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 0)
}
