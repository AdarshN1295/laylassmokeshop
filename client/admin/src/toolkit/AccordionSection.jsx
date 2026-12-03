import React, { useState } from "react";
import { ChevronDown, Eye, EyeOff } from "lucide-react";

// Collapsible wrapper for each top-level block in a Website-tab form
// (Hero Banner, Clickable Icons, ...). Clicking the header toggles it open;
// a Hide/Show toggle — shown only while open, top right — lets the admin
// turn a section off on the live site without deleting what's in it.
//
// `hidden`/`onToggleHidden` are optional: pass both to make it a controlled
// value that's part of the form's own saved data (every *ContentForm.jsx
// does this). Omit them and it falls back to uncontrolled local state, for
// any caller (like the Policies boxes) that doesn't track it.
export default function AccordionSection({
  title,
  description,
  children,
  defaultOpen = false,
  hidden: hiddenProp,
  onToggleHidden,
}) {
  const [open, setOpen] = useState(defaultOpen);
  const [localHidden, setLocalHidden] = useState(false);
  const isControlled = onToggleHidden != null;
  const hidden = isControlled ? Boolean(hiddenProp) : localHidden;
  const toggleHidden = isControlled ? () => onToggleHidden(!hidden) : () => setLocalHidden((v) => !v);

  return (
    <div className="overflow-hidden rounded-2xl border border-gray-100 bg-admin-panel">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left sm:px-6"
        aria-expanded={open}
      >
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h2 className={`truncate text-[15px] font-semibold ${hidden ? "text-gray-400" : "text-gray-900"}`}>{title}</h2>
            {hidden && (
              <span className="shrink-0 rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-gray-500">
                Hidden
              </span>
            )}
          </div>
          {description && <p className="mt-0.5 text-xs text-gray-400">{description}</p>}
        </div>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-gray-400 transition-transform ${open ? "rotate-180" : ""}`}
          strokeWidth={1.9}
        />
      </button>

      {open && (
        <div className="border-t border-gray-100 px-5 pb-5 pt-4 sm:px-6">
          <div className="mb-4 flex justify-end">
            <button
              type="button"
              onClick={toggleHidden}
              className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                hidden
                  ? "border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                  : "border-gray-200 text-gray-500 hover:bg-gray-50 hover:text-gray-700"
              }`}
            >
              {hidden ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
              {hidden ? "Show section" : "Hide section"}
            </button>
          </div>
          {children}
        </div>
      )}
    </div>
  );
}
