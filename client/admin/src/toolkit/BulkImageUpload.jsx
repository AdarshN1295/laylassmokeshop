// Bulk product images from a CSV of product names and Google Drive links:
// choose a file, check the preview, then Proceed. Products are sent one at a
// time, so one bad link never stops the rest.

import { useEffect, useRef, useState } from "react";
import { Download, Images, Loader2, Upload, X } from "lucide-react";
import api, { errorMessage } from "../lib/api";
import { downloadBlob, toCsv } from "./reportExport";

const STATUS = {
  ready: ["Ready", "bg-emerald-50 text-emerald-700"],
  not_found: ["Not found", "bg-red-50 text-red-700"],
  duplicate: ["Duplicate name", "bg-amber-50 text-amber-700"],
  invalid: ["Invalid", "bg-red-50 text-red-700"],
  working: ["Uploading", "bg-gray-100 text-gray-600"],
  done: ["Updated", "bg-emerald-50 text-emerald-700"],
  failed: ["Failed", "bg-red-50 text-red-700"],
};

const COLUMNS = [
  { key: "name", label: "product_name" },
  { key: "link", label: "image_link" },
];

// The BOM makes Excel open the file as UTF-8.
function saveCsv(filename, columns, rows) {
  downloadBlob(filename, "text/csv;charset=utf-8", `\uFEFF${toCsv(columns, rows)}`);
}

const BUTTON = "flex items-center justify-center gap-1.5 rounded-lg px-4 py-2 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-50";
const SECONDARY = `${BUTTON} border border-gray-200 text-gray-700 hover:bg-gray-50`;
const PRIMARY = `${BUTTON} bg-admin-accent-hover text-white`;

export default function BulkImageUpload({ onClose, onUpdated }) {
  const [phase, setPhase] = useState("choose"); // choose | preview | running | finished
  const [items, setItems] = useState([]);
  const [mode, setMode] = useState("replace");
  const [checking, setChecking] = useState(false);
  const [stopping, setStopping] = useState(false);
  const [error, setError] = useState(null);
  const inputRef = useRef(null);
  const stopRef = useRef(false);

  const running = phase === "running";
  const count = (status) => items.filter((item) => item.status === status).length;
  const ready = count("ready");
  const done = count("done");
  const failed = count("failed");
  const total = ready + count("working") + done + failed;
  const unfinished = items.filter((item) => item.status !== "done");

  useEffect(() => {
    if (running) {
      const warn = (event) => event.preventDefault();
      window.addEventListener("beforeunload", warn);
      return () => window.removeEventListener("beforeunload", warn);
    }
    const onKeyDown = (event) => event.key === "Escape" && onClose();
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [running, onClose]);

  // Leaving the Products page stops the queue after the current product.
  useEffect(() => {
    stopRef.current = false;
    return () => { stopRef.current = true; };
  }, []);

  async function chooseFile(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setChecking(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const { data } = await api.post("/product/bulk-images/preview", formData);
      setItems(data.items);
      setPhase("preview");
    } catch (requestError) {
      setError(errorMessage(requestError, "Unable to read this file."));
    } finally {
      setChecking(false);
    }
  }

  async function proceed() {
    const update = (index, change) =>
      setItems((current) => current.map((item, i) => (i === index ? { ...item, ...change } : item)));

    stopRef.current = false;
    setPhase("running");
    for (const [index, item] of items.entries()) {
      if (item.status !== "ready") continue;
      if (stopRef.current) break;
      update(index, { status: "working" });
      try {
        await api.post("/product/bulk-images/apply", { productId: item.productId, links: item.links, mode });
        update(index, { status: "done" });
      } catch (requestError) {
        update(index, { status: "failed", message: errorMessage(requestError, "Upload failed. Try this one again.") });
      }
    }
    setStopping(false);
    setPhase("finished");
    onUpdated();
  }

  function downloadUnfinished() {
    const rows = unfinished.flatMap((item) =>
      (item.links.length ? item.links : [""]).map((link) => ({
        name: item.name, link, reason: item.message || "Not uploaded",
      }))
    );
    saveCsv("images-to-fix.csv", [...COLUMNS, { key: "reason", label: "reason" }], rows);
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 px-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="bulk-images-title"
        className="flex max-h-[90vh] w-full max-w-3xl flex-col rounded-2xl bg-admin-panel p-6 shadow-xl"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="bulk-images-title" className="text-base font-semibold text-gray-900">Bulk image upload</h2>
            <p className="mt-1 text-sm text-gray-500">
              Adds images to existing products by name. Nothing else about the product changes.
            </p>
          </div>
          <button type="button" onClick={onClose} disabled={running} aria-label="Close" className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-50 disabled:opacity-40">
            <X className="h-4 w-4" />
          </button>
        </div>

        {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

        {phase === "choose" && (
          <>
            <button
              type="button"
              autoFocus
              onClick={() => inputRef.current?.click()}
              disabled={checking}
              className="mt-5 flex flex-col items-center gap-2 rounded-xl border border-dashed border-gray-300 bg-gray-50 px-4 py-10 text-sm font-medium text-gray-700 hover:border-emerald-300 disabled:opacity-60"
            >
              {checking ? <Loader2 className="h-6 w-6 animate-spin" /> : <Upload className="h-6 w-6" />}
              {checking ? "Checking products..." : "Choose CSV file"}
            </button>
            <input ref={inputRef} type="file" accept=".csv,.xlsx,.xls" className="hidden" onChange={chooseFile} />
            <ul className="mt-4 list-disc space-y-1 pl-5 text-sm text-gray-500">
              <li>Use two columns: <b>product_name</b> and <b>image_link</b>.</li>
              <li>For several images, repeat the product on more rows. The first image is the main one.</li>
              <li>In Google Drive, share each image as “Anyone with the link”.</li>
            </ul>
            <div className="mt-5">
              <button
                type="button"
                className={SECONDARY}
                onClick={() => saveCsv("bulk-images-template.csv", COLUMNS, [
                  { name: "Example product name", link: "https://drive.google.com/file/d/FILE_ID/view" },
                ])}
              >
                <Download className="h-4 w-4" /> Download template
              </button>
            </div>
          </>
        )}

        {phase !== "choose" && (
          <>
            <div className="mt-4" aria-live="polite">
              <p className="text-sm font-medium text-gray-700">
                {phase === "preview"
                  ? `${ready} of ${items.length} products ready. ${items.length - ready} will be skipped.`
                  : `${done} of ${total} updated${failed ? `, ${failed} failed` : ""}.`}
              </p>
              {phase !== "preview" && (
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-gray-100">
                  <div className="h-full bg-emerald-600 transition-all" style={{ width: `${total ? ((done + failed) / total) * 100 : 0}%` }} />
                </div>
              )}
            </div>

            <div className="mt-3 min-h-0 flex-1 overflow-auto rounded-xl border border-gray-100">
              <table className="w-full text-left text-sm">
                <thead className="sticky top-0 bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                  <tr>
                    <th className="px-4 py-2.5">Row</th>
                    <th className="px-4 py-2.5">Product</th>
                    <th className="px-4 py-2.5">Images</th>
                    <th className="px-4 py-2.5">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item) => {
                    const [label, style] = STATUS[item.status];
                    return (
                      <tr key={item.rows[0]} className="border-t border-gray-100 align-top">
                        <td className="px-4 py-2.5 text-gray-500">{item.rows.join(", ")}</td>
                        <td className="px-4 py-2.5 text-gray-700">{item.name || "—"}</td>
                        <td className="px-4 py-2.5 text-gray-500">{item.links.length}</td>
                        <td className="px-4 py-2.5">
                          <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${style}`}>{label}</span>
                          {item.message && <p className="mt-1 text-xs text-gray-500">{item.message}</p>}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {phase === "preview" && (
              <fieldset className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-gray-700">
                <legend className="mb-1.5 font-medium">If a product already has images</legend>
                {[["replace", "Replace them"], ["append", "Keep them and add these"]].map(([value, label]) => (
                  <label key={value} className="flex items-center gap-2">
                    <input type="radio" name="bulk-image-mode" checked={mode === value} onChange={() => setMode(value)} />
                    {label}
                  </label>
                ))}
              </fieldset>
            )}

            <div className="mt-5 flex flex-wrap items-center justify-end gap-2.5">
              {phase === "finished" && unfinished.length > 0 && (
                <button type="button" onClick={downloadUnfinished} className={`${SECONDARY} mr-auto`}>
                  <Download className="h-4 w-4" /> Download rows not uploaded
                </button>
              )}
              {phase === "preview" && (
                <>
                  <button type="button" onClick={() => setPhase("choose")} className={SECONDARY}>Choose another file</button>
                  <button type="button" onClick={proceed} disabled={!ready} className={PRIMARY}>
                    <Images className="h-4 w-4" /> Proceed
                  </button>
                </>
              )}
              {running && (
                <button type="button" disabled={stopping} onClick={() => { stopRef.current = true; setStopping(true); }} className={SECONDARY}>
                  {stopping ? "Stopping..." : "Stop"}
                </button>
              )}
              {phase === "finished" && <button type="button" onClick={onClose} className={PRIMARY}>Done</button>}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
