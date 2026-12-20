import { useRef } from "react";

export default function SearchField({ value, onChange, label, inputRef, ...inputProps }) {
  const fallbackRef = useRef(null);
  const ref = inputRef ?? fallbackRef;
  return (
    <div className="store-search-field">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" /><path d="m16 16 5 5" /></svg>
      <input {...inputProps} ref={ref} type="search" aria-label={label} value={value} onChange={(event) => onChange(event.target.value)} />
      {value && <button type="button" className="store-search-clear" aria-label={"Clear " + label.toLowerCase()} onClick={() => { onChange(""); ref.current?.focus(); }}>&times;</button>}
    </div>
  );
}
