// Everyone who has subscribed to the storefront newsletter — its own table
// (newsletter_subscribers), separate from customers/orders entirely.

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Search, Mail, RefreshCw, Trash2 } from "lucide-react";

import api from "../lib/api";
import ConfirmDeleteModal from "../toolkit/ConfirmDeleteModal";

function formatSubscribedAt(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function Newsletter() {
  const [subscribers, setSubscribers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const generation = useRef({ value: 0 }).current;

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState(null);

  const load = useCallback(async () => {
    const requestId = ++generation.value;
    setLoading(true);
    setError("");
    try {
      const response = await api.get("/newsletter/subscribers", { params: { page, limit: 50, q: query.trim() } });
      if (requestId !== generation.value) return;
      if (page > response.data.totalPages) { setPage(response.data.totalPages); return; }
      setTotal(response.data.total); setTotalPages(response.data.totalPages);
      setSubscribers(response.data.subscribers || []);
    } catch (requestError) {
      if (requestId !== generation.value) return;
      setError(requestError.response?.data?.message || "Unable to load newsletter subscribers.");
    } finally {
      if (requestId === generation.value) setLoading(false);
    }
  }, [page, query, generation]);

  useEffect(() => {
    const timer = setTimeout(load, 150);
    window.addEventListener("focus", load);
    return () => { clearTimeout(timer); window.removeEventListener("focus", load); generation.value++; };
  }, [load, generation]);

  async function confirmDelete() {
    setDeleting(true);
    setDeleteError(null);
    try {
      await api.delete(`/newsletter/subscribers/${deleteTarget.uuid}`);
      if (subscribers.length === 1 && page > 1) setPage(value => value - 1);
      else await load();
      setDeleteTarget(null);
    } catch (err) {
      setDeleteError(err.response?.data?.message || "Unable to delete this subscriber.");
    } finally {
      setDeleting(false);
    }
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return subscribers;
    return subscribers.filter((s) => (s.email || "").toLowerCase().includes(q));
  }, [subscribers, query]);

  return (
    <div className="flex flex-col gap-5">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-gray-100 bg-admin-panel p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            value={query}
            onChange={(e) => { setQuery(e.target.value); setPage(1); }}
            placeholder="Search email"
            className="w-full rounded-lg border border-gray-200 bg-gray-50 py-2 pl-9 pr-3 text-sm text-gray-700 placeholder:text-gray-400 focus:border-emerald-300 focus:outline-none focus:ring-2 focus:ring-emerald-100"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-gray-500">
            {total} subscriber{total === 1 ? "" : "s"}{query.trim() ? " matching search" : ""}
          </span>

          <button
            onClick={load}
            className="rounded-lg border border-gray-200 p-2 text-gray-500 hover:bg-gray-50"
            aria-label="Refresh"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
          <button onClick={load} className="ml-2 font-medium underline">Try again</button>
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-gray-100 bg-admin-panel">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[480px] text-left text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50/60 text-xs uppercase tracking-wide text-gray-400">
                <th className="px-5 py-3 font-medium">Email</th>
                <th className="px-5 py-3 font-medium">Subscribed</th>
                <th className="px-5 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filtered.map((s) => (
                <tr key={s.uuid} className="hover:bg-gray-50/50">
                  <td className="px-5 py-3.5">
                    <span className="flex items-center gap-1.5 font-medium text-gray-800">
                      <Mail className="h-3.5 w-3.5 text-gray-300" />
                      {s.email}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-gray-500">{formatSubscribedAt(s.subscribed_at)}</td>
                  <td className="px-5 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => {
                        setDeleteTarget(s);
                        setDeleteError(null);
                      }}
                      aria-label={`Delete ${s.email}`}
                      className="rounded-md p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-500"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}

              {filtered.length === 0 && (
                <tr>
                  <td colSpan={3} className="px-5 py-10 text-center text-sm text-gray-400">
                    {loading
                      ? "Loading subscribers…"
                      : query.trim()
                        ? "No subscribers match your search."
                        : "No newsletter subscribers yet."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 text-sm text-gray-600">
        <button type="button" disabled={loading || page === 1} onClick={() => setPage(value => value - 1)} className="rounded-lg border border-gray-200 px-3 py-2 disabled:opacity-40">Previous</button>
        <span>Page {page} of {totalPages}</span>
        <button type="button" disabled={loading || page >= totalPages} onClick={() => setPage(value => value + 1)} className="rounded-lg border border-gray-200 px-3 py-2 disabled:opacity-40">Next</button>
      </div>

      {deleteTarget && (
        <ConfirmDeleteModal
          title="Delete subscriber?"
          description={
            <>
              Are you sure you want to remove{" "}
              <span className="font-medium text-gray-700">{deleteTarget.email}</span> from the
              newsletter list? This can't be undone.
            </>
          }
          deleting={deleting}
          error={deleteError}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={confirmDelete}
        />
      )}
    </div>
  );
}
