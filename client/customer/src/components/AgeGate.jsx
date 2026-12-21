import { useLayoutEffect, useRef, useState } from 'react';
import { ageFromBirthdate } from '../lib/ageConfirmation.js';

const formatPart = (value) => String(value).padStart(2, '0');
const monthOptions = Array.from({ length: 12 }, (_, index) => [
  formatPart(index + 1),
  new Date(2000, index, 1).toLocaleString('en-US', { month: 'long' }),
]);
const daysInMonth = ({ month, year }) => month
  ? new Date(Number(year || 2000), Number(month), 0).getDate()
  : 31;

export default function AgeGate({ children }) {
  const [accepted, setAccepted] = useState(() => {
    try { return sessionStorage.getItem('laylas-browsing-age-v2') === 'confirmed'; }
    catch { return false; }
  });
  const [dateParts, setDateParts] = useState({ day: '', month: '', year: '' });
  const [error, setError] = useState('');
  const [denied, setDenied] = useState(false);
  const [today] = useState(() => new Date());
  const dialog = useRef(null);
  const heading = useRef(null);

  useLayoutEffect(() => {
    if (accepted) return;
    if (dialog.current && !dialog.current.open) dialog.current.showModal();
    if (denied) heading.current?.focus();
  }, [accepted, denied]);

  function updateDate(part, value) {
    setDateParts((current) => {
      const next = { ...current, [part]: value };
      if (Number(next.day) > daysInMonth(next)) next.day = '';
      return next;
    });
    setError('');
  }

  function decline() {
    setDenied(true);
    setError('');
  }

  function confirm(event) {
    event.preventDefault();
    const age = ageFromBirthdate([dateParts.year, dateParts.month, dateParts.day].join('-'));
    if (age === null) { setError('Enter a valid date of birth.'); return; }
    if (age < 18) { decline(); return; }
    try { sessionStorage.setItem('laylas-browsing-age-v2', 'confirmed'); }
    catch { /* In-memory confirmation still lasts across navigation. */ }
    dialog.current?.close();
    setAccepted(true);
    setDateParts({ day: '', month: '', year: '' });
    requestAnimationFrame(() => document.getElementById('main-content')?.focus({ preventScroll: true }));
  }

  const dateFields = [
    ['month', 'Month', monthOptions],
    ['day', 'Day', Array.from({ length: daysInMonth(dateParts) }, (_, index) => [formatPart(index + 1), index + 1])],
    ['year', 'Year', Array.from({ length: today.getFullYear() - 1899 }, (_, index) => {
      const year = today.getFullYear() - index;
      return [year, year];
    })],
  ];

  return (
    <>
      <div inert={!accepted}>{children}</div>
      {!accepted && (
        <dialog ref={dialog} className="age-gate" aria-labelledby="age-gate-title" aria-describedby="age-gate-description" onCancel={(event) => event.preventDefault()}>
          <div className="age-gate-layout">
            <header className="age-gate-brand">
              <img src="/logo.avif" alt="Layla's Smoke Shop" className="age-gate-logo" />
              <span className="age-gate-badge" aria-label="Ages 18 and up">18+</span>
            </header>
            <section className="age-gate-content">
              <h2 id="age-gate-title" ref={heading} tabIndex={-1}>{denied ? 'Access restricted' : 'Before you enter'}</h2>
              <p id="age-gate-description">
                {denied ? 'You must be 18 or older to browse this site. You can close this tab.' : 'Enter your date of birth to confirm you are 18 or older.'}
              </p>
              {!denied && <>
                <form onSubmit={confirm} className="age-gate-actions">
                  <fieldset className="age-gate-birthdate">
                    <legend className="sr-only">Date of birth</legend>
                    <div className="age-gate-date-parts">
                      {dateFields.map(([part, label, options]) => (
                        <label key={part}>
                          {label}
                          <select autoFocus={part === 'month'} required autoComplete={`bday-${part}`} value={dateParts[part]}
                            onChange={(event) => updateDate(part, event.target.value)} aria-invalid={Boolean(error)}
                            aria-describedby={error ? 'age-gate-error' : undefined}>
                            <option value="">Select</option>
                            {options.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
                          </select>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                  {error && <p id="age-gate-error" role="alert">{error}</p>}
                  <button className="age-gate-confirm" type="submit">Confirm age and enter <span aria-hidden="true">&rarr;</span></button>
                  <button className="age-gate-decline" type="button" onClick={decline}>I am under 18</button>
                </form>
                <p className="age-gate-note">Tobacco and vape purchases require age 21+ and applicable identity checks. This browsing confirmation does not verify your identity.</p>
              </>}
            </section>
          </div>
        </dialog>
      )}
    </>
  );
}
