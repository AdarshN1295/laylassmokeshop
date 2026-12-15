import { useRef, useState } from 'react';
import { customerRequest } from '../lib/customerAuth.js';

export default function CancelOrder({ order, onCancelled }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const submitting = useRef(false);
  async function cancel(event) {
    event.preventDefault();
    if (submitting.current) return;
    submitting.current = true; setBusy(true); setError('');
    try {
      const data = await customerRequest(`/orders/${order.orderId || order.id}/cancel`, { method: 'POST', body: { reason: reason.trim() } });
      onCancelled(data.order); setOpen(false);
    } catch (error) { setError(error.message || 'Unable to cancel the order. Please retry.'); }
    finally { submitting.current = false; setBusy(false); }
  }
  if (order.cancellation_reason) return <div className="my-5 rounded-lg border border-[#674554] p-4 text-sm" role="status"><p>Order cancelled{order.cancelled_at ? ` on ${new Date(order.cancelled_at).toLocaleDateString()}` : ''}. No payment is due for this cancelled order.</p><p className="whitespace-pre-wrap break-words">Reason: {order.cancellation_reason}</p></div>;
  if (!order.can_cancel) return null;
  return <div className="my-5 text-sm">
    {!open ? <button type="button" onClick={() => setOpen(true)} className="rounded-lg border border-red-400 px-4 py-2 text-red-300">Cancel order</button> :
      <form onSubmit={cancel} className="space-y-3 rounded-lg border border-[#674554] p-4">
        <p>Cancel this order? This cannot be undone. No payment will be due if it is cancelled.</p>
        <label className="block">Reason for cancellation<textarea value={reason} onChange={event => setReason(event.target.value)} required minLength={3} maxLength={500} disabled={busy} className="mt-2 block w-full rounded border border-[#416074] bg-[#071725] p-3 text-white" /></label>
        {error && <p role="alert" className="text-red-300">{error}</p>}
        <div className="flex gap-3"><button disabled={busy || reason.trim().length < 3} className="rounded-lg bg-red-900 px-4 py-2 disabled:opacity-50">{busy ? 'Cancelling...' : 'Confirm cancellation'}</button><button type="button" disabled={busy} onClick={() => setOpen(false)}>Keep order</button></div>
      </form>}
  </div>;
}
