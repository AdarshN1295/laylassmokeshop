import { useRef, useState } from 'react';
import { API_BASE_URL } from '../lib/catalog.js';

export default function ProductReviewForm({ productId, onSuccess, className, buttonClassName }) {
  const sending = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function submit(event) {
    event.preventDefault();
    if (sending.current) return;
    const form = event.currentTarget;
    const input = Object.fromEntries(new FormData(form));
    sending.current = true; setBusy(true); setError('');
    try {
      const response = await fetch(`${API_BASE_URL}/reviews`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...input, rating: Number(input.rating), productId }),
      });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.message || 'Unable to submit your review.');
      form.reset(); onSuccess('Thank you! Your review will appear after admin approval.');
    } catch (error) { setError(error.message || 'Unable to submit your review. Please try again.'); }
    finally { sending.current = false; setBusy(false); }
  }
  return <form className={className} onSubmit={submit}>
    <label>Rating<select name="rating" defaultValue="5" disabled={busy}>{[5,4,3,2,1].map(value => <option key={value} value={value}>{value} stars</option>)}</select></label>
    <label>Your name<input name="reviewerName" autoComplete="name" required maxLength={120} disabled={busy} /></label>
    <label>Review title<input name="title" required maxLength={150} disabled={busy} /></label>
    <label>Your review<textarea name="message" required minLength={10} maxLength={2000} disabled={busy} /></label>
    {error && <p role="alert">{error}</p>}
    <button className={buttonClassName} disabled={busy}>{busy ? 'Submitting…' : 'Submit review'}</button>
    <small>Reviews are published after approval. Your name and review will be public.</small>
  </form>;
}
