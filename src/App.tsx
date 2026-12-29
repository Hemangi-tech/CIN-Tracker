import { useMemo, useState, type FormEvent } from 'react'
import { downloadResultsCsv } from './exportCsv'
import { validateBatch, type IdentifierResult, type ResultStatus } from './validation'

type StatusFilter = 'All results' | ResultStatus

const EXAMPLE_INPUT = 'L17110MH1973PLC019786\nAAA-1234'
const EMPTY_VALUE = '—'

function BrandMark() {
  return (
    <span className="brand-mark" aria-hidden="true">
      <span /><span /><span />
    </span>
  )
}

function StatusIcon({ status }: { status: ResultStatus }) {
  if (status === 'Valid') return <span className="status-symbol" aria-hidden="true">✓</span>
  if (status === 'Valid with warning') return <span className="status-symbol" aria-hidden="true">!</span>
  return <span className="status-symbol" aria-hidden="true">×</span>
}

function getField(result: IdentifierResult, label: string) {
  return result.fields.find((field) => field.label === label)
}

function ResultCard({ result }: { result: IdentifierResult }) {
  const listing = getField(result, 'Listing status')
  const state = getField(result, 'State')
  const year = getField(result, 'Year of incorporation')
  const companyType = getField(result, 'Company type')
  const companyTypeValue = companyType?.meaning
    ? `${companyType.value} · ${companyType.meaning}`
    : companyType?.value ?? EMPTY_VALUE
  const resultType = result.type === 'CIN' ? 'Company' : result.type === 'LLPIN' ? 'LLP' : 'Unknown'
  const visibleDetailFields = result.fields.filter((field) =>
    field.label === 'Industry code' || field.label === 'Registration number',
  )

  return (
    <details className={`result-item status-${result.status.toLowerCase().replaceAll(' ', '-')}`}>
      <summary className="result-summary">
        <span className="result-summary-main">
          <span className="result-kind">{resultType}</span>
          <span className="result-line">Line {result.lineNumber}</span>
          <code className="result-input">{result.original}</code>
          <span className={`status-badge status-badge-${result.status.toLowerCase().replaceAll(' ', '-')}`}>
            <StatusIcon status={result.status} />{result.status}
          </span>
          {result.duplicateCount > 1 && (
            <span className="duplicate-badge">Duplicate · {result.duplicateCount}×</span>
          )}
        </span>
        <span className="result-facts">
          <span><b>Listing</b>{listing?.meaning ?? listing?.value ?? EMPTY_VALUE}</span>
          <span><b>State</b>{state?.value ?? EMPTY_VALUE}</span>
          <span><b>Year</b>{year?.value ?? EMPTY_VALUE}</span>
          <span><b>Company type</b>{companyTypeValue}</span>
        </span>
        <span className="result-toggle">
          <span className="show-info">Show info</span>
          <span className="hide-info">Hide info</span>
        </span>
      </summary>

      <div className="result-details">
        <div className="checked-number">
          <span className="detail-label">Number checked</span>
          <code className="checked-value">
            {Array.from(result.normalized).map((character, index) => (
              result.problemPositions.includes(index + 1)
                ? <mark key={index}>{character}</mark>
                : <span key={index}>{character}</span>
            ))}
          </code>
        </div>

        {visibleDetailFields.length > 0 && (
          <dl className="extra-fields">
            {visibleDetailFields.map((field) => (
              <div key={field.label}>
                <dt>{field.label}</dt>
                <dd><code>{field.value}</code></dd>
              </div>
            ))}
          </dl>
        )}

        {result.suggestedCorrection && (
          <p className="suggestion">Did you mean <code>{result.suggestedCorrection}</code>?</p>
        )}
        {result.messages.length > 0 && (
          <ul className="result-messages">
            {result.messages.map((message, index) => <li key={`${index}-${message}`}>{message}</li>)}
          </ul>
        )}
      </div>
    </details>
  )
}

function App() {
  const [input, setInput] = useState('')
  const [results, setResults] = useState<IdentifierResult[]>([])
  const [submissionError, setSubmissionError] = useState<string | null>(null)
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All results')
  const [duplicatesOnly, setDuplicatesOnly] = useState(false)
  const [isInputFocused, setIsInputFocused] = useState(false)

  const lineCount = input.split(/\r\n|\n|\r/).filter((line) => line.trim().length > 0).length

  const visibleResults = useMemo(() => results.filter((result) => {
    const statusMatches = statusFilter === 'All results' || result.status === statusFilter
    const duplicateMatches = !duplicatesOnly || result.duplicateCount > 1
    return statusMatches && duplicateMatches
  }), [duplicatesOnly, results, statusFilter])

  const counts = useMemo(() => ({
    total: results.length,
    valid: results.filter((result) => result.status === 'Valid').length,
    invalid: results.filter((result) => result.status === 'Invalid').length,
    warning: results.filter((result) => result.status === 'Valid with warning').length,
    duplicateEntries: results.filter((result) => result.duplicateCount > 1).length,
  }), [results])

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const batch = validateBatch(input)
    setSubmissionError(batch.error)
    setResults(batch.results)
    setStatusFilter('All results')
    setDuplicatesOnly(false)
  }

  function handleInputChange(value: string) {
    setInput(value)
    setResults([])
    setSubmissionError(null)
  }

  function handleClear() {
    setInput('')
    setResults([])
    setSubmissionError(null)
    setStatusFilter('All results')
    setDuplicatesOnly(false)
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#top" aria-label="CIN Track home">
          <BrandMark />
          <span className="brand-name">CIN Track</span>
        </a>
        <nav className="site-nav" aria-label="Main navigation">
          <a href="#about">About</a>
          <a href="#checker">Check</a>
          <a href="#features">Features</a>
        </nav>
        <a className="nav-cta" href="#checker">Start checking</a>
      </header>

      <main id="top">
        <section id="about" className="hero-section" aria-labelledby="page-title">
          <div className="site-container hero-inner">
            <div className="hero-copy">
              <p className="hero-kicker">CIN &amp; LLPIN FORMAT CHECKER</p>
              <h1 id="page-title">CIN &amp; LLPIN, clear at a glance.</h1>
              <p className="hero-description">
                Check one or more company numbers in one place. CIN Track decodes supported CIN details and checks
                LLPIN formats so you can review each result with clarity.
              </p>
            </div>
            <div className="hero-panel" aria-label="Quick overview">
              <span className="hero-panel-label">One mixed list</span>
              <strong>CIN + LLPIN</strong>
              <span>Decode CIN fields. Check LLPIN format.</span>
            </div>
          </div>
        </section>

        <div className="page-wrap">
        <section id="checker" className="checker-card" aria-labelledby="input-title">
          <h2 id="input-title">Check one or more numbers</h2>
          <p className="scope-note">We check the format only, not MCA records.</p>

          <form onSubmit={handleSubmit}>
            <p id="input-instructions" className="input-instructions">
              Enter or paste one number per line. You can mix CINs and LLPINs in the same list.
            </p>
            <label className="input-label" htmlFor="numbers">
              CIN or LLPIN numbers
            </label>
            <textarea
              id="numbers"
              name="numbers"
              rows={4}
              value={input}
              onChange={(event) => handleInputChange(event.target.value)}
              onFocus={() => setIsInputFocused(true)}
              onBlur={() => setIsInputFocused(false)}
              placeholder={isInputFocused ? '' : 'Examples:\nL17110MH1973PLC019786\nAAA-1234'}
              aria-describedby="input-instructions line-count"
              aria-invalid={submissionError ? true : undefined}
            />
            <div className="input-support">
              <span id="line-count" className={lineCount > 1000 ? 'line-count over-limit' : 'line-count'} aria-live="polite">
                {lineCount} / 1,000 lines
              </span>
            </div>
            {submissionError && <p className="submission-error" role="alert">{submissionError}</p>}

            <div className="form-actions">
              <button
                className="text-button example-button"
                type="button"
                onClick={() => handleInputChange(EXAMPLE_INPUT)}
              >
                Try an example
              </button>
              <div className="primary-actions">
                <button className="clear-button" type="button" onClick={handleClear}>Clear</button>
                <button className="primary-button" type="submit">Check</button>
              </div>
            </div>
          </form>
        </section>

        <section className="results-card" aria-labelledby="results-title" aria-live="polite">
          <div className="results-heading">
            <div>
              <h2 id="results-title">Results</h2>
              {results.length > 0 && <p className="results-count">{results.length} {results.length === 1 ? 'number' : 'numbers'} checked</p>}
              {results.length > 0 && <p className="result-instruction">Select “Show info” on a row to view its details.</p>}
            </div>
            <div className="result-tools">
              {results.length > 1 && (
                <button className="download-button" type="button" onClick={() => downloadResultsCsv(results)}>
                  Download CSV
                </button>
              )}
            </div>
          </div>

          {results.length > 0 ? (
            <>
              <div className="summary-grid" aria-label="Result summary">
                <div className="summary-cell"><span>Total</span><strong>{counts.total}</strong></div>
                <div className="summary-cell"><span>Valid</span><strong>{counts.valid}</strong></div>
                <div className="summary-cell"><span>Valid with warning</span><strong>{counts.warning}</strong></div>
                <div className="summary-cell"><span>Invalid</span><strong>{counts.invalid}</strong></div>
                <div className="summary-cell"><span>Duplicates</span><strong>{counts.duplicateEntries}</strong></div>
              </div>

              <div className="filter-row">
                <label className="filter-select-label">
                  <span>Show</span>
                  <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as StatusFilter)}>
                    <option>All results</option>
                    <option>Valid</option>
                    <option>Valid with warning</option>
                    <option>Invalid</option>
                  </select>
                </label>
                <label className="duplicate-filter">
                  <input type="checkbox" checked={duplicatesOnly} onChange={(event) => setDuplicatesOnly(event.target.checked)} />
                  <span>Duplicates only</span>
                </label>
                <span className="visible-count">Showing {visibleResults.length} of {results.length}</span>
              </div>

              <div className="result-list">
                {visibleResults.length ? visibleResults.map((result) => (
                  <ResultCard key={`${result.lineNumber}-${result.normalized}`} result={result} />
                )) : <p className="filtered-empty">No results match these filters.</p>}
              </div>
            </>
          ) : (
            <div className="empty-state">
              <h3>Your results will appear here</h3>
              <p>Enter a CIN or LLPIN above, then select Check.</p>
            </div>
          )}
        </section>

        <section id="features" className="features-section" aria-labelledby="features-title">
          <h2 id="features-title">Helpful features</h2>
          <ul className="feature-list">
            <li>
              <span className="feature-icon" aria-hidden="true">✓</span>
              <span className="feature-copy"><strong>Check one or many</strong>Submit a single number or a mixed list of CINs and LLPINs.</span>
            </li>
            <li>
              <span className="feature-icon" aria-hidden="true">✓</span>
              <span className="feature-copy"><strong>Easy to follow</strong>Line numbers, clear result rows, and filters help you track each entry.</span>
            </li>
            <li>
              <span className="feature-icon" aria-hidden="true">✓</span>
              <span className="feature-copy"><strong>See more when needed</strong>Select “Show info” to view checked values, field details, and issues.</span>
            </li>
            <li>
              <span className="feature-icon" aria-hidden="true">✓</span>
              <span className="feature-copy"><strong>Quick start and export</strong>Try an example, then download batch results as a CSV file.</span>
            </li>
            <li>
              <span className="feature-icon" aria-hidden="true">✓</span>
              <span className="feature-copy"><strong>Ready for different screens</strong>Use it on a desktop or phone. Blank lines are skipped, and spaces inside numbers are cleaned with a warning.</span>
            </li>
          </ul>
        </section>
        </div>
      </main>
      <footer className="site-footer">
        <div className="site-container footer-inner">
          <span className="footer-brand">CIN Track</span>
          <span>Simple, clear CIN and LLPIN format checking.</span>
          <span>© 2026 CIN Track</span>
        </div>
      </footer>
    </div>
  )
}

export default App
