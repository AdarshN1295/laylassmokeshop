import React from "react";
import { X, Plus } from "lucide-react";
import { Field, TextInput, TextArea } from "./FormControls";

let nextLocalId = 1;
function localId() {
  return `faq-${nextLocalId++}`;
}

// Repeating question/answer list — shared by Homepage's FAQ block and the
// FAQ page's own FAQ section.
export default function FaqItemsEditor({ items, onChange }) {
  function addItem() {
    onChange([...items, { id: localId(), question: "", answer: "" }]);
  }
  function updateItem(id, patch) {
    onChange(items.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  }
  function removeItem(id) {
    onChange(items.filter((item) => item.id !== id));
  }

  return (
    <div className="flex flex-col gap-3">
      {items.map((item, index) => (
        <div key={item.id} className="rounded-xl border border-gray-100 bg-admin-canvas p-4">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-gray-400">FAQ {index + 1}</span>
            <button
              type="button"
              onClick={() => removeItem(item.id)}
              className="rounded-md p-1 text-gray-400 hover:bg-admin-panel hover:text-red-600"
              aria-label={`Remove FAQ ${index + 1}`}
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="flex flex-col gap-3">
            <Field label="Question">
              <TextInput
                value={item.question}
                onChange={(e) => updateItem(item.id, { question: e.target.value })}
                placeholder="e.g. Is this suitable for sensitive skin?"
              />
            </Field>
            <Field label="Answer">
              <TextArea
                value={item.answer}
                onChange={(e) => updateItem(item.id, { answer: e.target.value })}
                rows={3}
                placeholder="Shown when this question is expanded"
              />
            </Field>
          </div>
        </div>
      ))}
      <button
        type="button"
        onClick={addItem}
        className="flex items-center justify-center gap-1.5 rounded-lg border border-dashed border-gray-300 py-2.5 text-sm font-medium text-emerald-700 hover:bg-emerald-50"
      >
        <Plus className="h-4 w-4" />
        Add FAQ
      </button>
    </div>
  );
}
