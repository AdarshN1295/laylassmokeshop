import React from "react";
import { X, Plus } from "lucide-react";
import { Field, TextInput } from "./FormControls";
import ImageField from "./ImageField";

let nextLocalId = 1;
function localId() {
  return `icon-${nextLocalId++}`;
}

// Repeating icon list shared across Website-tab forms — pass withLink for a
// clickable row (image + text + link), or omit it for a plain icon strip
// (image + text only, no link, no per-section heading).
export default function IconItemsEditor({ items, onChange, withLink }) {
  function addItem() {
    onChange([...items, { id: localId(), image: null, text: "", link: "" }]);
  }
  function updateItem(id, patch) {
    onChange(items.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  }
  function removeItem(id) {
    const target = items.find((item) => item.id === id);
    if (target?.image?.previewUrl) URL.revokeObjectURL(target.image.previewUrl);
    onChange(items.filter((item) => item.id !== id));
  }

  return (
    <div className="flex flex-col gap-3">
      {items.map((item, index) => (
        <div key={item.id} className="rounded-xl border border-gray-100 bg-admin-canvas p-4">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-gray-400">Icon {index + 1}</span>
            <button
              type="button"
              onClick={() => removeItem(item.id)}
              className="rounded-md p-1 text-gray-400 hover:bg-admin-panel hover:text-red-600"
              aria-label={`Remove icon ${index + 1}`}
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className={`grid grid-cols-1 gap-3 ${withLink ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}>
            <ImageField label="Icon image" value={item.image} onChange={(image) => updateItem(item.id, { image })} />
            <Field label="Icon text">
              <TextInput
                value={item.text}
                onChange={(e) => updateItem(item.id, { text: e.target.value })}
                placeholder="e.g. Free Shipping"
              />
            </Field>
            {withLink && (
              <Field label="Icon link">
                <TextInput
                  value={item.link}
                  onChange={(e) => updateItem(item.id, { link: e.target.value })}
                  placeholder="/collections/best-sellers"
                />
              </Field>
            )}
          </div>
        </div>
      ))}
      <button
        type="button"
        onClick={addItem}
        className="flex items-center justify-center gap-1.5 rounded-lg border border-dashed border-gray-300 py-2.5 text-sm font-medium text-emerald-700 hover:bg-emerald-50"
      >
        <Plus className="h-4 w-4" />
        Add Icon
      </button>
    </div>
  );
}
