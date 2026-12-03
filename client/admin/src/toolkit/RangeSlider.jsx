import React from "react";
import { FieldBlock } from "./FormControls";

// Shared "N per row" control — Website-tab forms only, per the owner's call
// that these should be sliders rather than typed numbers.
export default function RangeSlider({ label, value, onChange, min = 2, max = 6 }) {
  return (
    <FieldBlock label={label}>
      <div className="flex items-center gap-3">
        <input
          type="range"
          min={min}
          max={max}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          className="h-1.5 flex-1 cursor-pointer appearance-none rounded-full bg-gray-200 accent-emerald-800"
        />
        <span className="w-16 shrink-0 rounded-lg border border-gray-200 bg-admin-panel px-2.5 py-1 text-center text-sm font-medium text-gray-700">
          {value} / row
        </span>
      </div>
    </FieldBlock>
  );
}
