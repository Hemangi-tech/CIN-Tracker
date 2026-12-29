import { useMemo, useState, type FormEvent } from 'react'
import { downloadResultsCsv } from './exportCsv'
import { validateBatch, type IdentifierResult, type ResultStatus } from './validation'

type StatusFilter = 'All results' | ResultStatus

function BrandMark() {
  return (
    <span className="brand-mark" aria-hidden="true">
      <span /><span /><span />
    </span>
  )
}

function ShieldIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="inline-icon">
      <path d="M12 3.5 19 6v5.7c0 4.4-2.8 7.4-7 9.3-4.2-1.9-7-4.9-7-9.3V6l7-2.5Z" />
      <path d="m9 12.2 2 2 4-4.2" />
    </svg>
  )
}

function DocumentIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="empty-icon">
      <path d="M7 3.75h7l4 4v12.5H7z" />
      <path d="M14 3.75v4h4M10 12h5M10 15.5h5" />
    </svg>
  )
}

function StatusIcon({ status }: { status: ResultStatus }) {
  if (status === 'Valid format') return <span className="status-symbol" aria-hidden="true">✓</span>
  if (status === 'Needs review') return <span className="status-symbol" aria-hidden="true">!</span>
  return <span className="status-symbol" aria-hidden="true">×</span>
}

function ResultCard({ result }: { result: IdentifierResult }) {
  return (
    <article className={`result-item status-${result.status.toLowerCase().replaceAll(' ', '-')}`}>
      <div className="result-topline">
        <div className="result-identity">
          <span className="result-type">{result.type}</span>
          <span className="line-number">Line {result.lineNumber}</span>
        </div>
        <div className="result-badges">
          {result.duplicateCount > 1 && (
            <span className="duplicate-badge">Duplicate · {result.duplicateCount}×</span>
          )}
          <span className={`status-badge status-badge-${result.status.toLowerCase().replaceAll(' ', '-')}`}>
            <StatusIcon status={result.status} />{result.status}
          </span>
        </div>
      </div>

      <div className="result-input-label">Original input</div>
      <code className="result-input">{result.original}</code>

      {result.fields.length > 0 && (
        <dl className="decoded-fields">
          {result.fields.map((field) => (
            <div className="decoded-field" key={field.label}>
              <dt>{field.label}</dt>
              <dd>
                <code>{field.value || '—'}</code>
                {field.meaning && <span className="field-meaning">{field.meaning}</span>}
              </dd>
            </div>
          ))}
        </dl>
      )}

      {result.duplicateCount > 1 && (
        <p className="duplicate-message">
          This identifier appears {result.duplicateCount} times in this list.
        </p>
      )}
      <ul className="result-messages">
        {result.messages
          .filter((message) => !(result.duplicateCount > 1 && message.startsWith('This identifier appears ')))
          .map((message, index) => <li key={`${index}-${message}`}>{message}</li>)}
      </ul>
    </article>
  )
}

function App() {
  const [input, setInput] = useState('')
  const [results, setResults] = useState<IdentifierResult[]>([])
  const [submissionError, setSubmissionError] = useState<string | null>(null)
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All results')
  const [duplicatesOnly, setDuplicatesOnly] = useState(false)
  const [hasSubmitted, setHasSubmitted] = useState(false)

  const visibleResults = useMemo(() => results.filter((result) => {
    const statusMatches = statusFilter === 'All results' || result.status === statusFilter
    const duplicateMatches = !duplicatesOnly || result.duplicateCount > 1
    return statusMatches && duplicateMatches
  }), [duplicatesOnly, results, statusFilter])

  const counts = useMemo(() => ({
    total: results.length,
    valid: results.filter((result) => result.status === 'Valid format').length,
    invalid: results.filter((result) => result.status === 'Invalid format').length,
    review: results.filter((result) => result.status === 'Needs review').length,
    duplicateEntries: results.filter((result) => result.duplicateCount > 1).length,
  }), [results])

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const batch = validateBatch(input)
    setSubmissionError(batch.error)
    setResults(batch.results)
    setHasSubmitted(!batch.error)
    setStatusFilter('All results')
    setDuplicatesOnly(false)
  }

  function handleInputChange(value: string) {
    setInput(value)
    setResults([])
    setSubmissionError(null)
    setHasSubmitted(false)
  }

  function handleReset() {
    setInput('')
    setResults([])
    setSubmissionError(null)
    setStatusFilter('All results')
    setDuplicatesOnly(false)
    setHasSubmitted(false)
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#top" aria-label="CIN Track home">
          <BrandMark />
          <span className="brand-name">CIN <span>Track</span></span>
        </a>
        <div className="topbar-note">
          <span className="note-dot" />
          <span>No account required</span>
        </div>
      </header>

      <main id="top" className="page-wrap">
        <section className="intro" aria-labelledby="page-title">
          <div className="eyebrow"><span className="eyebrow-line" /> CORPORATE ID FORMAT CHECKER</div>
          <h1 id="page-title">Make sense of your<br className="desktop-break" /> company identifiers.</h1>
          <p className="intro-copy">
            Check and understand CINs and LLPINs in one simple place. Enter one
            number or paste a whole list to get started.
          </p>
        </section>

        <div className="workspace-grid">
          <section className="checker-card" aria-labelledby="input-title">
            <div className="card-heading">
              <div>
                <div className="section-kicker">YOUR CHECK</div>
                <h2 id="input-title">Enter your identifiers</h2>
              </div>
              <span className="limit-pill">UP TO 1,000</span>
            </div>

            <form onSubmit={handleSubmit}>
              <label className="input-label" htmlFor="identifiers">
                CIN or LLPIN <span>One identifier per line</span>
              </label>
              <textarea
                id="identifiers"
                name="identifiers"
                rows={7}
                value={input}
                onChange={(event) => handleInputChange(event.target.value)}
                placeholder={'Paste or type one identifier per line\n\nYou can enter a single number or a list.'}
                aria-describedby="input-help"
                aria-invalid={submissionError ? true : undefined}
              />
              <div id="input-help" className="input-help">
                <span className="help-icon" aria-hidden="true">i</span>
                Empty lines are ignored. Lowercase letters are okay.
              </div>
              {submissionError && <p className="submission-error" role="alert">{submissionError}</p>}

              <div className="format-hints" aria-label="Identifier formats">
                <span className="format-chip"><b>CIN</b><span>21 characters</span></span>
                <span className="format-chip"><b>LLPIN</b><span>AAA-0000</span></span>
              </div>

              <div className="form-actions">
                <button className="primary-button" type="submit">
                  Check identifiers <span aria-hidden="true">→</span>
                </button>
                <button className="reset-button" type="button" onClick={handleReset}>
                  Reset
                </button>
              </div>
            </form>
          </section>

          <aside className="guide-card" aria-labelledby="guide-title">
            <div className="guide-icon-wrap"><ShieldIcon /></div>
            <div className="section-kicker">A CLEARER WAY TO CHECK</div>
            <h2 id="guide-title">What you can expect</h2>
            <div className="guide-list">
              <div className="guide-item">
                <span className="step-number">01</span>
                <div><h3>Paste your numbers</h3><p>Check one identifier or a list of up to 1,000.</p></div>
              </div>
              <div className="guide-item">
                <span className="step-number">02</span>
                <div><h3>See the format clearly</h3><p>Review the status, decoded fields, and helpful notes.</p></div>
              </div>
              <div className="guide-item">
                <span className="step-number">03</span>
                <div><h3>Take your results with you</h3><p>Download a CSV when you check a list.</p></div>
              </div>
            </div>
            <div className="privacy-note">
              <ShieldIcon />
              <p><strong>Format check only</strong><br />A valid format does not confirm an MCA record or company status.</p>
            </div>
          </aside>
        </div>

        <section className="results-card" aria-labelledby="results-title" aria-live="polite">
          <div className="results-heading">
            <div>
              <div className="section-kicker">YOUR WORKSPACE</div>
              <h2 id="results-title">Results</h2>
            </div>
            <div className="result-tools">
              {results.length > 1 && (
                <button className="download-button" type="button" onClick={() => downloadResultsCsv(results)}>
                  <span aria-hidden="true">↓</span> Download CSV
                </button>
              )}
              <span className="results-status">
                {results.length ? `${results.length} ${results.length === 1 ? 'identifier' : 'identifiers'} checked` : 'Waiting for identifiers'}
              </span>
            </div>
          </div>

          {results.length > 0 ? (
            <>
              <div className="summary-grid" aria-label="Result summary">
                <div className="summary-cell"><span>Total</span><strong>{counts.total}</strong></div>
                <div className="summary-cell summary-valid"><span>Valid format</span><strong>{counts.valid}</strong></div>
                <div className="summary-cell summary-invalid"><span>Invalid format</span><strong>{counts.invalid}</strong></div>
                <div className="summary-cell summary-review"><span>Needs review</span><strong>{counts.review}</strong></div>
                <div className="summary-cell summary-duplicate"><span>Duplicate entries</span><strong>{counts.duplicateEntries}</strong></div>
              </div>

              <div className="filter-row">
                <label className="filter-select-label">
                  <span>Show</span>
                  <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as StatusFilter)}>
                    <option>All results</option>
                    <option>Valid format</option>
                    <option>Invalid format</option>
                    <option>Needs review</option>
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
                )) : (
                  <div className="filtered-empty">No results match these filters.</div>
                )}
              </div>
            </>
          ) : (
            <div className="empty-state">
              <div className="empty-icon-wrap"><DocumentIcon /></div>
              <h3>{hasSubmitted ? 'No identifiers to show' : 'Your results will appear here'}</h3>
              <p>Enter an identifier above to see its format and decoded details.</p>
            </div>
          )}
        </section>

        <footer className="page-footer">
          <span>© CIN Track</span>
          <span>Simple checks for clearer records.</span>
        </footer>
      </main>
    </div>
  )
}

export default App
