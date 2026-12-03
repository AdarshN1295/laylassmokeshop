import { useRef, useState } from 'react';
import api from '../lib/api';

export default function CancelOrderForm({ order, onCancelled }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const pending = useRef(false);
  async function submit(event) {
    event.preventDefault();
    if (pending.current) return;
    pending.current = true; setBusy(true); setError('');
    try {
      const { data } = await api.post(`/orders/${order.id}/admin-cancel`, { reason: reason.trim() });
      onCancelled({ ...order, ...data.order }); setOpen(false);
    } catch (error) { setError(error.response?.data?.message || 'Unable to cancel this order. Please retry.'); }
    finally { pending.current = false; setBusy(false); }
  }
  if (order.cancellation_reason) return <div className="my-4 rounded-xl border border-red-200 p-4 text-sm"><p className="font-medium">Cancelled by {order.cancelled_by} on {new Date(order.cancelled_at).toLocaleString()}</p><p className="whitespace-pre-wrap break-words">{order.cancellation_reason}</p><p>No COD payment is due.</p></div>;
  if (!order.can_cancel) return null;
  return <div className="my-4 text-sm">{!open ? <button onClick={() => setOpen(true)} className="rounded-lg border border-red-300 px-4 py-2 text-red-600">Cancel order</button> : <form onSubmit={submit} className="space-y-3 rounded-xl border border-red-200 p-4">
    <p>Cancel this order and restore stock? This cannot be undone.</p>
    <label className="block">Cancellation reason<textarea required minLength={3} maxLength={500} value={reason} onChange={event => setReason(event.target.value)} disabled={busy} className="mt-2 block w-full rounded-lg border border-gray-200 bg-admin-panel p-3" /></label>
    {error && <p role="alert" className="text-red-600">{error}</p>}
    <div className="flex gap-3"><button disabled={busy || reason.trim().length < 3} className="rounded-lg bg-red-700 px-4 py-2 text-white disabled:opacity-50">{busy ? 'Cancelling...' : 'Confirm cancellation'}</button><button type="button" disabled={busy} onClick={() => setOpen(false)}>Keep order</button></div>
  </form>}</div>;
}
