import { useLayoutEffect, useRef, useState } from 'react';
import { ageFromBirthdate } from '../lib/ageConfirmation.js';

export default function AgeGate({ children }) {
  const [accepted, setAccepted] = useState(() => {
    try { return sessionStorage.getItem('laylas-browsing-age-v2') === 'confirmed'; }
    catch { return false; }
  });
  const [dateParts, setDateParts] = useState({day:'',month:'',year:''});
  const [error, setError] = useState('');
  const [denied, setDenied] = useState(false);
  const dialog = useRef(null);
  const [today] = useState(() => new Date());
  const birthdate = `${dateParts.year}-${dateParts.month}-${dateParts.day}`;

  useLayoutEffect(() => { if (!accepted && dialog.current && !dialog.current.open) dialog.current.showModal(); }, [accepted]);
  function confirm(event) {
    event.preventDefault();
    const age = ageFromBirthdate(birthdate);
    if (age === null) { setError('Enter a valid birthdate.'); return; }
    if (age < 18) { setDenied(true); setError(''); return; }
    try { sessionStorage.setItem('laylas-browsing-age-v2', 'confirmed'); } catch { /* In-memory confirmation still lasts across navigation. */ }
    dialog.current?.close(); setAccepted(true); setDateParts({day:'',month:'',year:''});
    requestAnimationFrame(() => document.getElementById('main-content')?.focus({ preventScroll: true }));
  }
  function decline() { setDenied(true); setError(''); }
  const daysInMonth = dateParts.month && dateParts.year
    ? new Date(Number(dateParts.year), Number(dateParts.month), 0).getDate()
    : 31;
  return <>
    <div inert={!accepted}>{children}</div>
    {!accepted && <dialog ref={dialog} className="age-gate" aria-labelledby="age-gate-title" aria-describedby="age-gate-description" onCancel={event => event.preventDefault()}>
      <img src="/logo.avif" alt="Layla's Smoke Shop" className="age-gate-logo" />
      {denied ? <div className="age-gate-denied" role="status"><div className="age-gate-badge" aria-hidden="true">18+</div><h1 id="age-gate-title">Access restricted</h1><p id="age-gate-description">You must be at least 18 to browse this website. This store is unavailable to you.</p><p className="age-gate-note">You may close this page.</p></div> : <>
        <div className="age-gate-badge" aria-hidden="true">18+</div>
        <h1 id="age-gate-title">Before you enter</h1>
        <p id="age-gate-description">Please confirm your date of birth. You must be 18 or older to browse this website.</p>
        <form onSubmit={confirm} className="age-gate-actions">
          <fieldset className="age-gate-birthdate">
            <legend>Your date of birth</legend>
            <div className="age-gate-date-parts">
              {[
                ['month','Month',Array.from({length:12},(_,i)=>[String(i+1).padStart(2,'0'),new Date(2000,i,1).toLocaleString('en-US',{month:'long'})])],
                ['day','Day',Array.from({length:daysInMonth},(_,i)=>[String(i+1).padStart(2,'0'),String(i+1)])],
                ['year','Year',Array.from({length:today.getFullYear()-1899},(_,i)=>[String(today.getFullYear()-i),String(today.getFullYear()-i)])],
              ].map(([key,label,options])=><label key={key} htmlFor={`age-${key}`}>{label}<select autoFocus={key==='month'} id={`age-${key}`} required value={dateParts[key]} onChange={event=>{const value=event.target.value;setDateParts(previous=>({...previous,[key]:value,...(key==='month'||key==='year'?{day:''}:{})}));setError('');}} aria-invalid={Boolean(error)} aria-describedby={error?'age-gate-error':undefined} className="age-gate-date"><option value="">Select {label.toLowerCase()}</option>{options.map(([value,text])=><option key={value} value={value}>{text}</option>)}</select></label>)}
            </div>
          </fieldset>
          {error && <p id="age-gate-error" role="alert">{error}</p>}
          <button type="submit" disabled={!dateParts.day || !dateParts.month || !dateParts.year} className="age-gate-confirm">I am 18 or older — enter</button>
          <button type="button" onClick={decline} className="age-gate-decline">I am under 18</button>
        </form>
        <p className="age-gate-note">Tobacco and vape purchases require age 21+ and applicable identity checks. This browsing confirmation does not verify your identity.</p>
      </>}
    </dialog>}
  </>;
}
