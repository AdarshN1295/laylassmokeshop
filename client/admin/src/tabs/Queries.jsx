import { useCallback, useEffect, useRef, useState } from "react";
import { Eye, Trash2, RefreshCw, X, Mail } from "lucide-react";
import api from "../lib/api";
import ConfirmDeleteModal from "../toolkit/ConfirmDeleteModal";
const date = value => value ? new Date(value).toLocaleString("en-US") : "-";
const statusLabel = value => ({ sent: "Email sent", failed: "Email failed", sending: "Email sending", pending: "Email pending" })[value] || value;
export default function Queries() {
  const [rows, setRows] = useState([]);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [detail, setDetail] = useState(null);
  const [retrying, setRetrying] = useState(false);
  const [notice, setNotice] = useState("");
  const [target, setTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const generation = useRef({ value: 0 }).current;
  const currentDetail = useRef(null);
  const dialog = useRef(null);
  const load = useCallback(async () => {
    const requestId = ++generation.value;
    setLoading(true); setError("");
    try {
      const { data } = await api.get("/contact", { params: { q: query, page } });
      if (requestId !== generation.value) return;
      if (page > data.totalPages) { setPage(data.totalPages); return; }
      setRows(data.queries); setTotal(data.total); setPages(data.totalPages);
    } catch (err) { if (requestId === generation.value) setError(err.response?.data?.message || "Unable to load contact queries."); }
    finally { if (requestId === generation.value) setLoading(false); }
  }, [page, query, generation]);
  useEffect(() => {
    const timer = setTimeout(load, 150); window.addEventListener("focus", load);
    return () => { clearTimeout(timer); window.removeEventListener("focus", load); generation.value++; };
  }, [load, generation]);
  useEffect(() => {
    if (detail && !dialog.current.open) dialog.current.showModal();
    if (!detail && dialog.current.open) dialog.current.close();
  }, [detail]);
  function closeDetail() { currentDetail.current = null; setDetail(null); }
  async function openQuery(row) {
    currentDetail.current = row.id; setDetail({ id: row.id, loading: true }); setNotice("");
    try {
      const { data } = await api.get(`/contact/${row.id}`);
      if (currentDetail.current !== row.id) return;
      setDetail(data.query); setRows(previous => previous.map(item => item.id === row.id ? { ...item, viewed_at: data.query.viewed_at } : item));
    } catch (err) { if (currentDetail.current === row.id) setDetail({ id: row.id, error: err.response?.data?.message || "Unable to load this query." }); }
  }
  function requestDelete(row) { closeDetail(); setTarget(row); setDeleteError(""); }
  async function removeQuery() {
    setDeleting(true); setDeleteError("");
    try {
      await api.delete(`/contact/${target.id}`); setTarget(null);
      if (rows.length === 1 && page > 1) setPage(value => value - 1); else await load();
    } catch (err) { setDeleteError(err.response?.data?.message || "Unable to delete this query."); }
    finally { setDeleting(false); }
  }
  async function retryEmail() {
    const id = detail.id; setRetrying(true); setNotice("");
    try {
      const { data } = await api.post(`/contact/${id}/retry-email`);
      if (currentDetail.current === id) { setDetail(data.query); setNotice(data.message); }
      setRows(previous => previous.map(row => row.id === id ? { ...row, email_status: data.query.email_status } : row));
    } catch (err) { if (currentDetail.current === id) setNotice(err.response?.data?.message || "Unable to retry this email."); }
    finally { setRetrying(false); }
  }
  return <div className="flex flex-col gap-5">
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gray-100 bg-admin-panel p-4">
      <input aria-label="Search queries" placeholder="Search name, email or subject" value={query} onChange={event => { setQuery(event.target.value); setPage(1); }} className="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-800 sm:max-w-sm" />
      <div className="flex items-center gap-3 text-sm text-gray-500"><span>{total} {total === 1 ? "query" : "queries"}</span><button type="button" onClick={load} aria-label="Refresh queries" className="rounded-lg border border-gray-200 p-2"><RefreshCw size={16} className={loading ? "animate-spin" : ""} /></button></div>
    </div>
    {error && <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-700">{error} <button type="button" onClick={load} className="underline">Retry</button></p>}
    <div className="overflow-x-auto rounded-2xl border border-gray-100 bg-admin-panel"><table className="w-full min-w-[720px] text-left text-sm">
      <thead className="bg-gray-50 text-xs uppercase text-gray-500"><tr>{["From", "Subject", "Received", "Notification", "Actions"].map(label => <th key={label} className="px-4 py-3">{label}</th>)}</tr></thead>
      <tbody className="divide-y divide-gray-100">{rows.map(row => <tr key={row.id} className="hover:bg-gray-50/40"><td className="px-4 py-4"><strong className="block text-gray-800">{!row.viewed_at && <span className="mr-2 text-emerald-700" aria-label="Unread">&bull;</span>}{row.name}</strong><span className="text-xs text-gray-500">{row.email}</span></td><td className="max-w-xs px-4 py-4 text-gray-700"><span className="line-clamp-2">{row.subject}</span></td><td className="px-4 py-4 text-xs text-gray-500">{date(row.created_at)}</td><td className="px-4 py-4"><span className={`rounded-full px-2 py-1 text-xs ${row.email_status === "failed" ? "bg-red-50 text-red-700" : row.email_status === "sent" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>{statusLabel(row.email_status)}</span></td><td className="px-4 py-4"><div className="flex gap-3"><button type="button" onClick={() => openQuery(row)} className="flex items-center gap-1 text-emerald-700"><Eye size={15} />View</button><button type="button" onClick={() => requestDelete(row)} className="flex items-center gap-1 text-red-700"><Trash2 size={15} />Delete</button></div></td></tr>)}
      {!rows.length && <tr><td colSpan={5} className="p-10 text-center text-gray-500">{loading ? "Loading queries..." : query ? "No queries match your search." : "No contact queries yet."}</td></tr>}</tbody>
    </table></div>
    <div className="flex items-center justify-between text-sm text-gray-600"><button type="button" disabled={loading || page === 1} onClick={() => setPage(value => value - 1)} className="rounded-lg border border-gray-200 px-3 py-2 disabled:opacity-40">Previous</button><span>Page {page} of {pages}</span><button type="button" disabled={loading || page >= pages} onClick={() => setPage(value => value + 1)} className="rounded-lg border border-gray-200 px-3 py-2 disabled:opacity-40">Next</button></div>
    <dialog ref={dialog} aria-labelledby="query-title" onClose={closeDetail} onClick={event => { if (event.target === dialog.current) closeDetail(); }} className="contact-query-dialog w-[92%] max-w-2xl rounded-2xl border border-gray-200 bg-admin-panel p-0 text-gray-800 shadow-xl">
      <div className="max-h-[85vh] overflow-y-auto p-5 sm:p-7"><div className="flex items-start justify-between gap-4"><h2 id="query-title" className="m-0 text-xl font-semibold">{detail?.subject || "Contact query"}</h2><button type="button" onClick={closeDetail} aria-label="Close query" className="rounded p-1 text-gray-500"><X size={20} /></button></div>
      {detail?.loading ? <p role="status">Loading query...</p> : detail?.error ? <p role="alert">{detail.error} <button type="button" onClick={() => openQuery(detail)} className="underline">Retry</button></p> : detail && <>
        <p className="text-sm text-gray-600">{detail.name} &lt;{detail.email}&gt;<br />Received {date(detail.created_at)}</p>
        <div className="my-5 whitespace-pre-wrap break-words rounded-xl border border-gray-100 bg-gray-50 p-4 text-sm leading-7">{detail.message}</div>
        <p className="text-xs text-gray-500">{statusLabel(detail.email_status)}{detail.notified_at ? ` - ${date(detail.notified_at)}` : ""}</p>
        {notice && <p role="status" className="rounded-lg bg-gray-50 p-3 text-sm">{notice}</p>}
        <div className="mt-5 flex flex-wrap gap-3"><a href={`mailto:${encodeURIComponent(detail.email)}?subject=${encodeURIComponent(`Re: ${detail.subject}`)}`} className="inline-flex items-center gap-2 rounded-lg bg-admin-accent px-4 py-2 text-sm no-underline"><Mail size={16} />Reply by email</a>
          {detail.email_status !== "sent" && <button type="button" disabled={retrying} onClick={retryEmail} className="rounded-lg border border-gray-200 px-4 py-2 text-sm disabled:opacity-40">{retrying ? "Sending..." : "Retry notification email"}</button>}
          <button type="button" onClick={() => requestDelete(detail)} className="rounded-lg border border-red-100 px-4 py-2 text-sm text-red-700">Delete query</button></div>
      </>}
      </div>
    </dialog>
    {target && <ConfirmDeleteModal title="Delete contact query?" description={`Remove the message from ${target.name}? This cannot be undone.`} deleting={deleting} error={deleteError} onCancel={() => setTarget(null)} onConfirm={removeQuery} />}
  </div>;
}
