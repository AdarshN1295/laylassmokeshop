import { useEffect, useRef, useState } from 'react';
import { ageFromBirthdate } from '../lib/ageConfirmation.js';

export default function AgeGate({ children }) {
  const [accepted, setAccepted] = useState(false);
  const [birthdate, setBirthdate] = useState('');
  const [error, setError] = useState('');
  const dialog = useRef(null);
  const today = new Date();
  const maxDate = `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,'0')}-${String(today.getDate()).padStart(2,'0')}`;
  useEffect(() => { if (!accepted && dialog.current && !dialog.current.open) dialog.current.showModal(); }, [accepted]);
  function confirm(event) {
    event.preventDefault();
    const age = ageFromBirthdate(birthdate);
    if (age === null) { setError('Enter a valid birthdate.'); return; }
    if (age < 18) { setError('You must be at least 18 to browse this website. Access is restricted. Please close this tab to leave.'); return; }
    dialog.current?.close(); setAccepted(true); setBirthdate('');
    requestAnimationFrame(() => document.getElementById('main-content')?.focus({ preventScroll: true }));
  }
  return <>
    <div inert={!accepted}>{children}</div>
    {!accepted && <dialog ref={dialog} className="age-gate" aria-labelledby="age-gate-title" aria-describedby="age-gate-description" onCancel={event => event.preventDefault()}>
      <div className="age-gate-badge" aria-hidden="true">18+</div>
      <p className="age-gate-brand">LAYLA'S SMOKE SHOP</p>
      <h1 id="age-gate-title">Confirm your age</h1>
      <p id="age-gate-description">Enter your birthdate to continue. You must be 18 or older to browse this website.</p>
      <form onSubmit={confirm} className="age-gate-actions">
        <label htmlFor="age-birthdate">Date of birth</label>
        <input autoFocus id="age-birthdate" type="date" required min="1900-01-01" max={maxDate} value={birthdate} onChange={event => {setBirthdate(event.target.value);setError('');}} aria-invalid={Boolean(error)} aria-describedby={error?'age-gate-error':undefined} className="age-gate-date" />
        {error && <p id="age-gate-error" role="alert">{error}</p>}
        <button type="submit" className="age-gate-confirm">Confirm age and enter</button>
      </form>
      <p className="age-gate-note">Tobacco and vape purchases require age 21+ and applicable identity checks. This browsing confirmation does not verify your identity.</p>
    </dialog>}
  </>;
}
