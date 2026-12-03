import React, { useEffect, useRef, useState } from "react";
import { Search, Plus, Pencil, Trash2, Package, ChevronLeft, ChevronRight, AlertTriangle, Loader2, Download, Upload, Eye } from "lucide-react";
import AddProduct from "../toolkit/AddProducts";
import api from '../lib/api';
import { resolveUploadUrl } from "../lib/uploads";
import { productPreviewUrl } from "../lib/storefront";


// Status values now match what the form actually saves (active / draft / archived)
// instead of the old In Stock / Low Stock placeholders \u2014 needed so the badge
// column below renders something real instead of blank styling.
const STATUS_STYLES = {
  active: "bg-emerald-50 text-emerald-700",
  draft: "bg-amber-50 text-amber-700",
  archived: "bg-gray-100 text-gray-500",
};

const STATUS_LABELS = {
  active: "Active",
  draft: "Draft",
  archived: "Archived",
};

function formatPrice(value) {
  const n = Number(value);
  if (!value || Number.isNaN(n)) return null;
  return `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

const PAGE_SIZE = 5;

function getPageNumbers(current, total) {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const pages = new Set([1, 2, current - 1, current, current + 1, total - 1, total]);
  return [...pages].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b);
}

// Shown when the trash icon is clicked \u2014 nothing is deleted until the
// user explicitly confirms here.
function ConfirmDeleteModal({ product, deleting, error, onCancel, onConfirm }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
      <div className="w-full max-w-sm rounded-2xl bg-admin-panel p-6 shadow-xl">
        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-red-50">
          <AlertTriangle className="h-5 w-5 text-red-600" strokeWidth={1.8} />
        </div>
        <h2 className="mt-4 text-base font-semibold text-gray-900">Delete product?</h2>
        <p className="mt-1.5 text-sm text-gray-500">
          Are you sure you want to delete{" "}
          <span className="font-medium text-gray-700">{product.title || "this product"}</span>? This
          can't be undone.
        </p>

        {error && (
          <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>
        )}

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

export default function Products() {
  
const [products, setProducts] = useState([]);
  const [query, setQuery] = useState("");
  const [view, setView] = useState("list"); // "list" | "add" | "edit"
  const [editingProduct, setEditingProduct] = useState(null);
  const fileInputRef = useRef(null);
  const [downloadingTemplate, setDownloadingTemplate] = useState(false);
  const [importingProducts, setImportingProducts] = useState(false);
  const [importNotice, setImportNotice] = useState(null);

  // Pulled out of the effect so Edit-save and Delete can both call it again
  // to refresh the list, instead of duplicating the fetch in three places.
  async function loadProducts() {
    try {
      const response = await api.get("/product/admin/data");
      setProducts(response.data.body);
    } catch (error) {
      console.error(error);
    }
  }

  useEffect(() => {
    loadProducts();
  }, []);

  const filtered = products.filter((p) => p.title.toLowerCase().includes(query.toLowerCase()));

  // --- Pagination (purely presentational \u2014 doesn't touch the fetch above) ---
  const [currentPage, setCurrentPage] = useState(1);
  const [selected, setSelected] = useState([]);

  useEffect(() => {
    setCurrentPage(1);
  }, [query]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * PAGE_SIZE;
  const paginated = filtered.slice(startIndex, startIndex + PAGE_SIZE);

  const allOnPageSelected = paginated.length > 0 && paginated.every((p) => selected.includes(p.title));

  function toggleSelectAllOnPage() {
    if (allOnPageSelected) {
      setSelected((prev) => prev.filter((title) => !paginated.some((p) => p.title === title)));
    } else {
      setSelected((prev) => [...new Set([...prev, ...paginated.map((p) => p.title)])]);
    }
  }

  function toggleSelectRow(title) {
    setSelected((prev) => (prev.includes(title) ? prev.filter((t) => t !== title) : [...prev, title]));
  }

  const [exporting, setExporting] = useState(false);
  async function exportProducts() {
    if (exporting) return;
    setExporting(true); setImportNotice(null);
    try {
      const response = await api.get('/product/export-csv', { responseType: 'blob' });
      const url = URL.createObjectURL(new Blob([response.data], {type: 'text/csv;charset=utf-8'}));
      const link = document.createElement('a'); link.href = url; link.download = 'laylas-products.csv';
      document.body.appendChild(link); link.click(); link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
      setImportNotice({type:'success', message:'All products exported, including IDs, stored details and variants.'});
    } catch { setImportNotice({type:'error', message:'Unable to export products. Please retry.'}); }
    finally { setExporting(false); }
  }
  async function downloadImportTemplate() {
    setDownloadingTemplate(true);
    setImportNotice(null);
    try {
      const response = await api.get("/product/import-template", { responseType: "blob" });
      const blob = new Blob([response.data], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "laylas-product-import-template.xlsx";
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error(error);
      setImportNotice({
        type: "error",
        message: "Unable to download the template right now.",
      });
    } finally {
      setDownloadingTemplate(false);
    }
  }

  async function handleImportFileSelected(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setImportingProducts(true);
    setImportNotice(null);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await api.post("/product/import-excel", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      const result = response.data;
      setImportNotice({
        type: "success",
        message: `Imported ${result.totalRows || 0} rows: ${result.created || 0} created, ${result.updated || 0} updated.`,
      });
      await loadProducts();
    } catch (error) {
      console.error(error);
      const data = error.response?.data;
      const rowErrors = Array.isArray(data?.errors)
        ? data.errors.slice(0, 4).map((item) => `Row ${item.row}: ${item.message}`).join(" ")
        : "";
      setImportNotice({
        type: "error",
        message: rowErrors || data?.message || "Unable to import this Excel file.",
      });
    } finally {
      setImportingProducts(false);
    }
  }

  // --- Delete confirmation ---
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState(null);

  async function confirmDelete() {
    setDeleting(true);
    setDeleteError(null);
    try {
      await api.delete(`/product/delete/${deleteTarget.id}`);
      setDeleteTarget(null);
      loadProducts();
    } catch (err) {
      console.error(err);
      setDeleteError(
        err.response
          ? `Server responded with ${err.response.status}.`
          : "Couldn't reach the server. Please try again."
      );
    } finally {
      setDeleting(false);
    }
  }

  if (view === "add") {
    return (
      <AddProduct
        onCancel={() => setView("list")}
        onSave={() => {
          setView("list");
          loadProducts();
        }}
      />
    );
  }

  if (view === "edit") {
    return (
      <AddProduct
        product={editingProduct}
        onCancel={() => {
          setView("list");
          setEditingProduct(null);
        }}
        onSave={() => {
          setView("list");
          setEditingProduct(null);
          loadProducts();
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
            placeholder="Search products"
            className="w-full rounded-lg border border-gray-200 bg-gray-50 py-2 pl-9 pr-3 text-sm text-gray-700 placeholder:text-gray-400 focus:border-emerald-300 focus:outline-none focus:ring-2 focus:ring-emerald-100"
          />
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <button type="button" onClick={exportProducts} disabled={exporting} className="flex items-center justify-center gap-1.5 rounded-lg border border-gray-200 bg-admin-panel px-4 py-2 text-sm disabled:opacity-50"><Download className="h-4 w-4" />{exporting ? 'Exporting...' : 'Export CSV'}</button>
          <button
            type="button"
            onClick={downloadImportTemplate}
            disabled={downloadingTemplate}
            className="flex items-center justify-center gap-1.5 rounded-lg border border-gray-200 bg-admin-panel px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {downloadingTemplate ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
            Template
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={importingProducts}
            className="flex items-center justify-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm font-medium text-emerald-800 hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {importingProducts ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
            Import Excel
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls"
            className="hidden"
            onChange={handleImportFileSelected}
          />
          <button
            onClick={() => setView("add")}
            className="flex items-center justify-center gap-1.5 rounded-lg bg-admin-accent-hover px-4 py-2 text-sm font-medium text-white hover:bg-admin-accent-hover"
          >
            <Plus className="h-4 w-4" />
            Add Product
          </button>
        </div>
      </div>

      {importNotice && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm ${
            importNotice.type === "success"
              ? "border-emerald-100 bg-emerald-50 text-emerald-800"
              : "border-red-100 bg-red-50 text-red-700"
          }`}
        >
          {importNotice.message}
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-gray-100 bg-admin-panel">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50/60 text-xs uppercase tracking-wide text-gray-400">
                <th className="w-10 px-5 py-3">
                  <input
                    type="checkbox"
                    checked={allOnPageSelected}
                    onChange={toggleSelectAllOnPage}
                    className="h-4 w-4 rounded border-gray-300 accent-emerald-800"
                  />
                </th>
                <th className="px-3 py-3 font-medium">Product</th>
                <th className="px-3 py-3 font-medium">Status</th>
                <th className="px-3 py-3 font-medium">Inventory</th>
                <th className="px-3 py-3 font-medium">Price</th>
                <th className="px-3 py-3 font-medium">Tags</th>
                <th className="px-3 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {paginated.map((product) => {
                const status = product.status || "active";
                const price = formatPrice(product.selling_price);
                const comparePrice = formatPrice(product.compare_price);
                const image = resolveUploadUrl(Array.isArray(product.images) ? product.images[0] : "");
                return (
                  <tr key={product.title} className="hover:bg-gray-50/50">
                    <td className="px-5 py-3.5">
                      <input
                        type="checkbox"
                        checked={selected.includes(product.title)}
                        onChange={() => toggleSelectRow(product.title)}
                        className="h-4 w-4 rounded border-gray-300 accent-emerald-800"
                      />
                    </td>
                    <td className="px-3 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-emerald-50 overflow-hidden">
                          {image ? (
                            <img src={image} alt={product.title} className="h-full w-full object-cover" />
                          ) : (
                            <Package className="h-5 w-5 text-emerald-700" strokeWidth={1.6} />
                          )}
                        </div>
                        <div className="min-w-0">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingProduct(product);
                              setView("edit");
                            }}
                            className="truncate text-left font-medium text-gray-800 hover:text-emerald-800 hover:underline"
                          >
                            {product.title}
                          </button>
                          {product.tagline && (
                            <p className="truncate text-xs text-gray-400">{product.tagline}</p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3.5">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
                          STATUS_STYLES[status] || STATUS_STYLES.active
                        }`}
                      >
                        {STATUS_LABELS[status] || status}
                      </span>
                    </td>
                    <td className="px-3 py-3.5 text-gray-600">{product.quantity ?? 0} in stock</td>
                    <td className="px-3 py-3.5">
                      <span className="font-medium text-gray-800">{price || "\u2014"}</span>
                      {comparePrice && (
                        <span className="ml-2 text-xs text-gray-400 line-through">{comparePrice}</span>
                      )}
                    </td>
                    <td className="px-3 py-3.5">
                      <div className="flex flex-wrap gap-1">
                        {(product.tags || []).slice(0, 2).map((tag) => (
                          <span
                            key={tag}
                            className="rounded-full bg-gray-50 px-2 py-0.5 text-[11px] font-medium text-gray-500"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-3 py-3.5 text-right">
                      <div className="flex items-center justify-end gap-1">
                        {status === "active" ? (
                          <a
                            href={productPreviewUrl(product)}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="View on storefront"
                            className="rounded-md p-1.5 text-gray-400 hover:bg-gray-50 hover:text-gray-700"
                          >
                            <Eye className="h-4 w-4" />
                          </a>
                        ) : (
                          <span
                            title="Only active products are visible on the storefront"
                            className="cursor-not-allowed rounded-md p-1.5 text-gray-200"
                          >
                            <Eye className="h-4 w-4" />
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setEditingProduct(product);
                            setView("edit");
                          }}
                          className="rounded-md p-1.5 text-gray-400 hover:bg-gray-50 hover:text-gray-700"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setDeleteTarget(product);
                            setDeleteError(null);
                          }}
                          className="rounded-md p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-500"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {paginated.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-sm text-gray-400">
                    No products match your search.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex flex-col items-center justify-between gap-3 border-t border-gray-100 px-5 py-3.5 sm:flex-row">
          <p className="text-xs text-gray-400">
            {filtered.length === 0
              ? "Showing 0 products"
              : `Showing ${startIndex + 1}\u2013${Math.min(startIndex + PAGE_SIZE, filtered.length)} of ${filtered.length} products`}
          </p>

          <div className="flex items-center gap-1">
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={safePage === 1}
              className="flex h-8 w-8 items-center justify-center rounded-md border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>

            {getPageNumbers(safePage, totalPages).map((page, idx, arr) => (
              <React.Fragment key={page}>
                {idx > 0 && page - arr[idx - 1] > 1 && <span className="px-1 text-gray-300">\u2026</span>}
                <button
                  onClick={() => setCurrentPage(page)}
                  className={`flex h-8 w-8 items-center justify-center rounded-md text-xs font-medium ${
                    page === safePage
                      ? "bg-admin-accent-hover text-white"
                      : "text-gray-600 hover:bg-gray-50"
                  }`}
                >
                  {page}
                </button>
              </React.Fragment>
            ))}

            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={safePage === totalPages}
              className="flex h-8 w-8 items-center justify-center rounded-md border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {deleteTarget && (
        <ConfirmDeleteModal
          product={deleteTarget}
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
