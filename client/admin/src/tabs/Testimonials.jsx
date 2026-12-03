import React, { useEffect, useState } from "react";
import { Search, Star, Check, Trash2, Loader2, AlertTriangle, MessageSquareText, EyeOff } from "lucide-react";

import { listReviews, updateReviewStatus, deleteReview } from "../toolkit/reviewApi";

const STATUS_STYLES = {
  pending: "bg-amber-50 text-amber-700",
  approved: "bg-emerald-50 text-emerald-700",
  hidden: "bg-gray-100 text-gray-500",
};

const STATUS_LABELS = { pending: "Pending", approved: "Approved", hidden: "Hidden" };

function formatDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric" });
}

function ConfirmDeleteModal({ review, deleting, error, onCancel, onConfirm }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
      <div className="w-full max-w-sm rounded-2xl bg-admin-panel p-6 shadow-xl">
        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-red-50">
          <AlertTriangle className="h-5 w-5 text-red-600" strokeWidth={1.8} />
        </div>
        <h2 className="mt-4 text-base font-semibold text-gray-900">Delete this review?</h2>
        <p className="mt-1.5 text-sm text-gray-500">
          <span className="font-medium text-gray-700">{review.reviewer_name}</span>&rsquo;s review will be
          permanently removed. This can't be undone.
        </p>

        {error && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>}

        <div className="mt-5 flex items-center justify-end gap-2.5">
          <button
            onClick={onCancel}
            disabled={deleting}
            className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={deleting}
            className="flex items-center gap-1.5 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {deleting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Deleting...
              </>
            ) : (
              "Delete"
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function Testimonials() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("pending");
  const [actingId, setActingId] = useState(null);

  async function loadReviews() {
    setLoading(true);
    setLoadError(null);
    try {
      setReviews(await listReviews());
    } catch (error) {
      console.error(error);
      setLoadError(error.message || "Couldn't load reviews. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadReviews();
    window.addEventListener("focus", loadReviews);
    return () => window.removeEventListener("focus", loadReviews);
  }, []);

  const filtered = reviews.filter((review) => {
    const haystack = `${review.product_id || ""} ${review.product_title || ""} ${review.reviewer_name} ${review.title} ${review.message}`.toLowerCase();
    const matchesQuery = haystack.includes(query.toLowerCase());
    const matchesStatus = statusFilter === "all" || review.status === statusFilter;
    return matchesQuery && matchesStatus;
  });

  async function setStatus(review, status) {
    setActingId(review.id);
    setLoadError(null);
    try {
      const updated = await updateReviewStatus(review.id, status);
      setReviews((prev) => prev.map((r) => (r.id === review.id ? { ...r, ...updated } : r)));
    } catch (error) {
      console.error(error);
      setLoadError(error.message || "Couldn't update this review. Please try again.");
    } finally {
      setActingId(null);
    }
  }

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState(null);

  async function confirmDelete() {
    setDeleting(true);
    setDeleteError(null);
    try {
      await deleteReview(deleteTarget.id);
      setDeleteTarget(null);
      loadReviews();
    } catch (error) {
      console.error(error);
      setDeleteError(error.message || "Couldn't delete this review. Please try again.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-gray-500">Customer submissions appear here as pending. Approve publishes a review; Hide removes it from the storefront while retaining it here. Delete permanently removes it.</p>
        <button type="button" onClick={loadReviews} disabled={loading || actingId !== null || deleting} className="rounded-lg border border-gray-200 px-4 py-2 text-sm disabled:opacity-50">{loading ? 'Refreshing...' : 'Refresh reviews'}</button>
      </div>
      <div className="flex flex-col gap-3 rounded-2xl border border-gray-100 bg-admin-panel p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search product name/ID, reviewer or review"
              className="w-full rounded-lg border border-gray-200 bg-gray-50 py-2 pl-9 pr-3 text-sm text-gray-700 placeholder:text-gray-400 focus:border-emerald-300 focus:outline-none focus:ring-2 focus:ring-emerald-100"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1">
            {["all", "pending", "approved", "hidden"].map((status) => (
              <button
                key={status}
                onClick={() => setStatusFilter(status)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                  statusFilter === status ? "bg-emerald-50 text-emerald-800" : "text-gray-500 hover:bg-gray-50"
                }`}
              >
                {status === "all" ? "All" : STATUS_LABELS[status]} ({reviews.filter(review => status === "all" || review.status === status).length})
              </button>
            ))}
          </div>
        </div>
      </div>

      {loadError && (
        <div className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">{loadError}</div>
      )}

      <div className="overflow-hidden rounded-2xl border border-gray-100 bg-admin-panel">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-left text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50/60 text-xs uppercase tracking-wide text-gray-400">
                <th className="px-5 py-3 font-medium">Reviewer</th>
                <th className="px-3 py-3 font-medium">Review</th>
                <th className="px-3 py-3 font-medium">Stars</th>
                <th className="px-3 py-3 font-medium">Submitted</th>
                <th className="px-3 py-3 font-medium">Status</th>
                <th className="px-3 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filtered.map((review) => (
                <tr key={review.id} className="hover:bg-gray-50/50">
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50">
                        <MessageSquareText className="h-4 w-4 text-emerald-700" strokeWidth={1.8} />
                      </div>
                      <p className="font-medium text-gray-800">{review.reviewer_name}</p>
                    </div>
                  </td>
                  <td className="px-3 py-3.5 max-w-xs">
                    <p className="text-xs text-emerald-600">{review.product_title || "Store testimonial (legacy)"}</p><p className="font-medium text-gray-700 break-words">{review.title}</p>
                    <p className="whitespace-pre-wrap break-words text-xs text-gray-400">{review.message}</p>
                  </td>
                  <td className="px-3 py-3.5">
                    <div className="flex gap-0.5 text-amber-500">
                      {Array.from({ length: review.rating }).map((_, j) => (
                        <Star key={j} className="h-3.5 w-3.5" fill="currentColor" strokeWidth={0} />
                      ))}
                    </div>
                  </td>
                  <td className="px-3 py-3.5 text-gray-600">{formatDate(review.created_at)}</td>
                  <td className="px-3 py-3.5">
                    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${STATUS_STYLES[review.status]}`}>
                      {STATUS_LABELS[review.status] || review.status}
                    </span>
                  </td>
                  <td className="px-3 py-3.5 text-right">
                    <div className="flex items-center justify-end gap-1">
                      {review.status !== "approved" && (
                        <button
                          type="button"
                          title="Approve"
                          disabled={actingId !== null}
                          onClick={() => setStatus(review, "approved")}
                          className="rounded-md p-1.5 text-gray-400 hover:bg-emerald-50 hover:text-emerald-700 disabled:opacity-50"
                        >
                          <Check className="h-4 w-4" /><span className="ml-1 text-xs">Approve</span>
                        </button>
                      )}
                      {review.status !== "hidden" && (
                        <button
                          type="button"
                          title="Hide review" aria-label="Hide review"
                          disabled={actingId !== null}
                          onClick={() => setStatus(review, "hidden")}
                          className="rounded-md p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700 disabled:opacity-50"
                        >
                          <EyeOff className="h-4 w-4" /><span className="ml-1 text-xs">Hide</span>
                        </button>
                      )}
                      <button
                        type="button"
                        title="Delete"
                        disabled={actingId !== null || deleting}
                        onClick={() => {
                          setDeleteTarget(review);
                          setDeleteError(null);
                        }}
                        className="rounded-md p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-500"
                      >
                        <Trash2 className="h-4 w-4" /><span className="ml-1 text-xs">Delete</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {loading && (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-sm text-gray-400">
                    <span className="flex items-center justify-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Loading reviews...
                    </span>
                  </td>
                </tr>
              )}

              {!loading && filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-sm text-gray-400">
                    {reviews.length === 0 ? "No reviews submitted yet." : "No reviews match this filter."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {deleteTarget && (
        <ConfirmDeleteModal
          review={deleteTarget}
          deleting={deleting}
          error={deleteError}
          onCancel={() => {
            setDeleteTarget(null);
            setDeleteError(null);
          }}
          onConfirm={confirmDelete}
        />
      )}
    </div>
  );
}
