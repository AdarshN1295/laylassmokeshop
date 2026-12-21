// A list whose entries are fixed (each has a known `id`) but whose order and
// settings can be edited, such as the shop page filters. Saved entries keep
// their order; unknown or repeated ids are dropped, and entries added to the
// defaults later are appended, so older saved settings keep working.
export function fixedListEntries(saved, defaults) {
  const known = new Map(defaults.map((entry) => [entry.id, entry]));
  const seen = new Set();
  const kept = (Array.isArray(saved) ? saved : []).filter((entry) => {
    if (!entry || !known.has(entry.id) || seen.has(entry.id)) return false;
    seen.add(entry.id);
    return true;
  }).map((entry) => ({ ...known.get(entry.id), ...entry }));
  return [...kept, ...defaults.filter((entry) => !seen.has(entry.id))];
}
