import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { createServer } from 'vite'

let server
let validateBatch
let downloadResultsCsv

before(async () => {
  server = await createServer({ server: { middlewareMode: true }, appType: 'custom' })
  ;({ validateBatch } = await server.ssrLoadModule('/src/validation.ts'))
  ;({ downloadResultsCsv } = await server.ssrLoadModule('/src/exportCsv.ts'))
})

after(async () => {
  await server?.close()
})

function firstResult(value) {
  return validateBatch(value).results[0]
}

function parseCsvRow(row) {
  const cells = []
  let value = ''
  let inQuotes = false

  for (let index = 0; index < row.length; index += 1) {
    const character = row[index]
    if (character === '"') {
      if (inQuotes && row[index + 1] === '"') {
        value += '"'
        index += 1
      } else {
        inQuotes = !inQuotes
      }
    } else if (character === ',' && !inQuotes) {
      cells.push(value)
      value = ''
    } else {
      value += character
    }
  }

  cells.push(value)
  return cells
}

function expectedSafeText(value) {
  const text = String(value)
  return /^[\s]*[=+\-@]/.test(text) ? `'${text}` : text
}

test('accepts a structurally valid CIN', () => {
  const result = firstResult('L17110MH1973PLC019786')
  assert.equal(result.type, 'CIN')
  assert.equal(result.status, 'Valid')
})

test('accepts a valid LLPIN pattern', () => {
  const result = firstResult('AAA-1234')
  assert.equal(result.type, 'LLPIN')
  assert.equal(result.status, 'Valid')
})

test('warns for a listed CIN with PTC company type', () => {
  const result = firstResult('L72900DL2018PTC334567')
  assert.equal(result.status, 'Valid with warning')
})

test('does not warn for an unfamiliar five-digit industry code', () => {
  const result = firstResult('L99999MH1973PLC019786')
  assert.equal(result.status, 'Valid')
  assert.deepEqual(result.messages, [])
})

test('warns for an older state code and removed internal spaces', () => {
  assert.equal(firstResult('L17110OR1973PLC019786').status, 'Valid with warning')
  assert.equal(firstResult('L17110 MH1973PLC019786').status, 'Valid with warning')
})

test('reports the exact CIN length', () => {
  const result = firstResult('L17110MH1973PLC01978')
  assert.equal(result.status, 'Invalid')
  assert.ok(result.messages.includes('This CIN has 20 characters; it needs 21.'))
})

test('rejects a state code outside the approved list', () => {
  const result = firstResult('L17110XX1973PLC019786')
  assert.equal(result.status, 'Invalid')
  assert.ok(result.messages.some((message) => message.includes('State code “XX”')))
  assert.deepEqual(result.problemPositions, [7, 8])
})

test('rejects a year later than the current year', () => {
  const currentYear = new Date().getFullYear()
  const futureYear = currentYear === 2026 ? '2027' : String(currentYear + 1)
  const result = firstResult(`L17110MH${futureYear}PLC019786`)
  assert.equal(result.status, 'Invalid')
  assert.ok(result.messages.some((message) => message.includes(`Year ${futureYear} is after the current year`)))
})

test('classifies a malformed LLPIN-like number as Invalid LLPIN', () => {
  const result = firstResult('AB1-2345')
  assert.equal(result.type, 'LLPIN')
  assert.equal(result.status, 'Invalid')
  assert.equal(result.messages[0], 'Invalid LLPIN')
})

test('classifies unrelated text as Unknown', () => {
  const result = firstResult('INVALID-CIN')
  assert.equal(result.type, 'Unknown')
  assert.equal(result.status, 'Invalid')
  assert.equal(result.messages[0], 'Not a valid CIN or LLPIN')
})

test('suggests the permitted correction only when it passes validation', () => {
  const result = firstResult('@AA-1234')
  assert.equal(result.status, 'Invalid')
  assert.equal(result.suggestedCorrection, 'AAA-1234')
})

test('duplicate marking does not change the result verdict', () => {
  const results = validateBatch('AAA-1234\nAAA-1234').results
  assert.deepEqual(results.map((result) => result.status), ['Valid', 'Valid'])
  assert.deepEqual(results.map((result) => result.duplicateCount), [2, 2])
})

test('CSV follows the published columns and matches the result rows', async () => {
  const results = validateBatch([
    ' l17110mh1973plc019786 ',
    'U01234MH1973PLC019786',
    'AAA-1234',
    'L72900DL2018PTC334567',
    'L17110XX1973PLC019786',
    '@AA-1234',
    'INVALID-CIN',
    'AAA-1234',
    'L17110 MH1973PLC019786',
    '=1+1',
  ].join('\n')).results
  let capturedBlob
  let downloadAnchor
  let anchorClicked = false
  const previousCreate = Object.getOwnPropertyDescriptor(URL, 'createObjectURL')
  const previousRevoke = Object.getOwnPropertyDescriptor(URL, 'revokeObjectURL')
  const previousDocument = globalThis.document
  const previousWindow = globalThis.window

  Object.defineProperty(URL, 'createObjectURL', {
    configurable: true,
    value: (blob) => {
      capturedBlob = blob
      return 'blob:cinlens-test'
    },
  })
  Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, value: () => {} })
  globalThis.document = {
    createElement: (tagName) => {
      assert.equal(tagName, 'a')
      downloadAnchor = { click: () => { anchorClicked = true } }
      return downloadAnchor
    },
  }
  globalThis.window = { setTimeout: (callback) => { callback(); return 0 } }

  try {
    downloadResultsCsv(results)
    assert.equal(anchorClicked, true)
    assert.equal(downloadAnchor.download, 'cin-track-results.csv')
    const csv = (await capturedBlob.text()).replace(/^\uFEFF/, '')
    const rows = csv.split('\r\n').map(parseCsvRow)
    const headers = rows[0]
    assert.deepEqual(headers, [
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
    ])
    const dataRows = rows.slice(1)
    assert.equal(dataRows.length, results.length)
    assert.deepEqual(dataRows.map((row) => row[1]), results.map((result) => expectedSafeText(result.original)))
    assert.deepEqual(dataRows.map((row) => row[2]), results.map((result) => expectedSafeText(result.normalized)))
    assert.deepEqual(dataRows.map((row) => row[3]), results.map((result) =>
      result.type === 'CIN' ? 'Company' : result.type === 'LLPIN' ? 'LLP' : 'Unknown',
    ))
    assert.deepEqual(dataRows.map((row) => row[4]), results.map((result) => result.status))
    assert.deepEqual(dataRows.map((row) => row[5]), results.map((result) => result.messages.join('; ')))
    assert.deepEqual(dataRows.map((row) => row[6]), results.map((result) => result.suggestedCorrection ?? ''))
    assert.equal(dataRows[0][7], 'Listed')
    assert.equal(dataRows[0][8], 'MH')
    assert.equal(dataRows[0][9], '1973')
    assert.equal(dataRows[0][10], 'PLC · Public limited company')
    assert.equal(dataRows[0][11], '="17110"')
    assert.equal(dataRows[0][12], '="019786"')
    assert.equal(dataRows[1][11], '="01234"')
    assert.equal(dataRows[1][12], '="019786"')
    assert.deepEqual(dataRows[2].slice(7, 13), ['Not applicable', 'Not in LLPIN', 'Not in LLPIN', 'Not in LLPIN', '', ''])
    assert.equal(dataRows[4][8], '')
    assert.ok(dataRows[4][5].includes('; '))
    assert.equal(dataRows[4][11], '="17110"')
    assert.equal(dataRows[4][12], '="019786"')
    assert.equal(dataRows[5][6], 'AAA-1234')
    assert.deepEqual(dataRows[6].slice(7, 13), ['', '', '', '', '', ''])
    assert.deepEqual([dataRows[2][13], dataRows[7][13]], ['2', '2'])
    assert.equal(dataRows[8][2], 'L17110MH1973PLC019786')
    assert.equal(dataRows[9][1], "'=1+1")
    assert.equal(dataRows[9][2], "'=1+1")
  } finally {
    if (previousCreate) Object.defineProperty(URL, 'createObjectURL', previousCreate)
    else delete URL.createObjectURL
    if (previousRevoke) Object.defineProperty(URL, 'revokeObjectURL', previousRevoke)
    else delete URL.revokeObjectURL
    if (previousDocument === undefined) delete globalThis.document
    else globalThis.document = previousDocument
    if (previousWindow === undefined) delete globalThis.window
    else globalThis.window = previousWindow
  }
})
