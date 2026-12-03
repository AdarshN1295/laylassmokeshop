import React from "react";
import { ImagePlus, X } from "lucide-react";
import { FieldBlock } from "./FormControls";
import { resolveUploadUrl } from "../lib/uploads";

// Shared by every Website-tab form (Homepage, Shop Page, ...).
//
// `value` is one of:
//   null                          — empty
//   { file, previewUrl }          — just picked, not uploaded yet (blob: URL)
//   { url }                       — persisted (loaded from the DB, or just
//                                    saved — see useContentSection's upload
//                                    step, which replaces file/previewUrl
//                                    with a real url before saving)
export default function ImageField({ label, value, onChange }) {
  function handleFile(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (value?.previewUrl) URL.revokeObjectURL(value.previewUrl);
    onChange({ file, previewUrl: URL.createObjectURL(file) });
  }

  function handleRemove() {
    if (value?.previewUrl) URL.revokeObjectURL(value.previewUrl);
    onChange(null);
  }

  const displaySrc = value?.previewUrl || (value?.url ? resolveUploadUrl(value.url) : null);

  return (
    <FieldBlock label={label}>
      {displaySrc ? (
        <div className="relative overflow-hidden rounded-lg border border-gray-200 bg-gray-50">
          <img src={displaySrc} alt="" className="h-32 w-full object-cover" />
          <button
            type="button"
            onClick={handleRemove}
            className="absolute right-2 top-2 rounded-full bg-admin-panel/90 p-1.5 text-gray-500 shadow hover:bg-admin-panel hover:text-gray-800"
            aria-label="Remove image"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : (
        <label className="flex h-32 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed border-gray-300 bg-gray-50/40 text-center hover:bg-gray-50">
          <input type="file" accept="image/*" className="hidden" onChange={handleFile} />
          <ImagePlus className="h-5 w-5 text-gray-400" strokeWidth={1.6} />
          <span className="text-xs font-medium text-emerald-700">Upload image</span>
        </label>
      )}
    </FieldBlock>
  );
}
