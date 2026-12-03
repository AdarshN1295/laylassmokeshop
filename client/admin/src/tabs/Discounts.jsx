import React, { useEffect, useState } from "react";
import { Search, Plus, Pencil, Trash2, AlertTriangle, Loader2, Tag } from "lucide-react";

import AddDiscount from "../toolkit/AddDiscount";
import { listDiscounts, deleteDiscount, saveDiscount } from "../toolkit/discountApi";

function formatMoney(value) {
  return `$${Number(value).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function formatDate(value) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric" });
}

function valueSummary(discount) {
  return discount.type === "percent" ? `${discount.value}% off` : `${formatMoney(discount.value)} off`;
}

// A compact one-line readout of every condition set on this discount, so the
// table doesn't need a column per condition.
function conditionsSummary(discount) {
  const parts = [];

  if (discount.minSubtotal != null || discount.maxSubtotal != null) {
    if (discount.minSubtotal != null && discount.maxSubtotal != null) {
      parts.push(`${formatMoney(discount.minSubtotal)}–${formatMoney(discount.maxSubtotal)} order`);
    } else if (discount.minSubtotal != null) {
      parts.push(`Min ${formatMoney(discount.minSubtotal)}`);
    } else {
      parts.push(`Max ${formatMoney(discount.maxSubtotal)}`);
    }
  }

  const start = formatDate(discount.startsAt);
  const end = formatDate(discount.endsAt);
  if (start && end) parts.push(`${start} – ${end}`);
  else if (start) parts.push(`From ${start}`);
  else if (end) parts.push(`Until ${end}`);

  if (discount.usageLimit != null) parts.push(`${discount.usageCount}/${discount.usageLimit} used`);
  if (discount.onePerCustomer) parts.push("1 per customer");
  if (discount.productIds.length > 0) parts.push(`${discount.productIds.length} product${discount.productIds.length === 1 ? "" : "s"} only`);

  return parts.length > 0 ? parts.join(" · ") : "No conditions";
}

function ConfirmDeleteModal({ discount, deleting, error, onCancel, onConfirm }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
      <div className="w-full max-w-sm rounded-2xl bg-admin-panel p-6 shadow-xl">
        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-red-50">
          <AlertTriangle className="h-5 w-5 text-red-600" strokeWidth={1.8} />
        </div>
        <h2 className="mt-4 text-base font-semibold text-gray-900">Delete discount?</h2>
        <p className="mt-1.5 text-sm text-gray-500">
          Are you sure you want to delete{" "}
          <span className="font-medium text-gray-700">{discount.title || discount.code}</span>? This can't be undone.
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

export default function Discounts() {
  const [discounts, setDiscounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [query, setQuery] = useState("");
  const [view, setView] = useState("list"); // "list" | "add" | "edit"
  const [editingDiscount, setEditingDiscount] = useState(null);
  const [togglingId, setTogglingId] = useState(null);

  async function loadDiscounts() {
    setLoading(true);
    setLoadError(null);
    try {
      setDiscounts(await listDiscounts());
    } catch (error) {
      console.error(error);
      setLoadError(error.message || "Couldn't load discounts. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDiscounts();
  }, []);

  const filtered = discounts.filter((discount) => {
    const haystack = `${discount.title} ${discount.code}`.toLowerCase();
    return haystack.includes(query.toLowerCase());
  });

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState(null);

  async function confirmDelete() {
    setDeleting(true);
    setDeleteError(null);
    try {
      await deleteDiscount(deleteTarget.id);
      setDeleteTarget(null);
      loadDiscounts();
    } catch (error) {
      console.error(error);
      setDeleteError(error.message || "Couldn't delete this discount. Please try again.");
    } finally {
      setDeleting(false);
    }
  }

  // Flips just is_active from the row, without opening the full form — the
  // quick day-to-day "turn this off" action.
  async function toggleActive(discount) {
    setTogglingId(discount.id);
    try {
      const updated = await saveDiscount({ ...discount, isActive: !discount.isActive });
      setDiscounts((prev) => prev.map((d) => (d.id === discount.id ? updated : d)));
    } catch (error) {
      console.error(error);
      setLoadError(error.message || "Couldn't update this discount. Please try again.");
    } finally {
      setTogglingId(null);
    }
  }

  function openEditor(discount) {
    setEditingDiscount(discount);
    setView("edit");
  }

  if (view === "add" || view === "edit") {
    return (
      <AddDiscount
        discount={view === "edit" ? editingDiscount : undefined}
        onCancel={() => {
          setView("list");
          setEditingDiscount(null);
        }}
        onSave={() => {
          setView("list");
          setEditingDiscount(null);
          loadDiscounts();
        }}
      />
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 rounded-2xl border border-gray-100 bg-admin-panel p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search title or code"
            className="w-full rounded-lg border border-gray-200 bg-gray-50 py-2 pl-9 pr-3 text-sm text-gray-700 placeholder:text-gray-400 focus:border-emerald-300 focus:outline-none focus:ring-2 focus:ring-emerald-100"
          />
        </div>

        <button
          onClick={() => setView("add")}
          className="flex items-center justify-center gap-1.5 rounded-lg bg-admin-accent-hover px-4 py-2 text-sm font-medium text-white hover:bg-admin-accent-hover"
        >
          <Plus className="h-4 w-4" />
          New Discount
        </button>
      </div>

      {loadError && (
        <div className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">{loadError}</div>
      )}

      <div className="overflow-hidden rounded-2xl border border-gray-100 bg-admin-panel">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-left text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50/60 text-xs uppercase tracking-wide text-gray-400">
                <th className="px-5 py-3 font-medium">Discount</th>
                <th className="px-3 py-3 font-medium">Value</th>
                <th className="px-3 py-3 font-medium">Conditions</th>
                <th className="px-3 py-3 font-medium">Active</th>
                <th className="px-3 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filtered.map((discount) => (
                <tr key={discount.id} className="hover:bg-gray-50/50">
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50">
                        <Tag className="h-4 w-4 text-emerald-700" strokeWidth={1.8} />
                      </div>
                      <div className="min-w-0">
                        <button
                          type="button"
                          onClick={() => openEditor(discount)}
                          className="truncate text-left font-medium text-gray-800 hover:text-emerald-800 hover:underline"
                        >
                          {discount.title}
                        </button>
                        <p className="truncate font-mono text-xs text-gray-400">{discount.code}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-3.5 text-gray-700">{valueSummary(discount)}</td>
                  <td className="px-3 py-3.5 text-xs text-gray-500">{conditionsSummary(discount)}</td>
                  <td className="px-3 py-3.5">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={discount.isActive}
                      disabled={togglingId === discount.id}
                      onClick={() => toggleActive(discount)}
                      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors disabled:opacity-60 ${
                        discount.isActive ? "bg-admin-accent-hover" : "bg-gray-200"
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-admin-panel shadow transition-transform ${
                          discount.isActive ? "translate-x-6" : "translate-x-1"
                        }`}
                      />
                    </button>
                  </td>
                  <td className="px-3 py-3.5 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => openEditor(discount)}
                        className="rounded-md p-1.5 text-gray-400 hover:bg-gray-50 hover:text-gray-700"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDeleteTarget(discount);
                          setDeleteError(null);
                        }}
                        className="rounded-md p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-500"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {loading && (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-sm text-gray-400">
                    <span className="flex items-center justify-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Loading discounts...
                    </span>
                  </td>
                </tr>
              )}

              {!loading && filtered.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-sm text-gray-400">
                    {discounts.length === 0
                      ? "No discounts yet — create your first one."
                      : "No discounts match your search."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {deleteTarget && (
        <ConfirmDeleteModal
          discount={deleteTarget}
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
