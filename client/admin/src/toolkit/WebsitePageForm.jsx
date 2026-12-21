import { useCallback } from "react";
import { Globe, Plus, ArrowUp, ArrowDown, Trash2 } from "lucide-react";
import schema from "../../../shared/websiteContentSchema.json";
import { SettingsPanel, Field, FieldBlock, TextInput, TextArea } from "./FormControls";
import ImageField from "./ImageField";
import ProductGridEditor from "./ProductGridEditor";
import { fixedListEntries } from "../../../shared/fixedList.js";
import useContentSection from "./useContentSection";
import { STOREFRONT_URL } from "../lib/storefront";

function prepare(value, definition) {
  if (definition.type === "image") return value ? (typeof value === "string" ? { url: value } : value) : null;
  if (definition.type === "array") return (value || []).map(item => prepare(item, definition.item));
  if (definition.type === "tuple") return definition.fields.map((field, index) => prepare(value?.[index], field));
  if (definition.type === "object") return Object.fromEntries(definition.fields.map(field => [field.name, prepare(value?.[field.name], field)]));
  return value ?? (definition.type === "number" ? 0 : definition.type === "boolean" ? false : "");
}
function newValue(definition) {
  if (definition.readOnly) return definition.name === "id" ? crypto.randomUUID() : definition.default || "";
  if (definition.type === "array") return [];
  if (definition.type === "tuple") return definition.fields.map(newValue);
  if (definition.type === "object") return Object.fromEntries(definition.fields.map(field => [field.name, newValue(field)]));
  return definition.type === "image" ? null : definition.type === "number" ? 0 : definition.type === "boolean" ? false : "";
}
function ValueEditor({ definition, value, onChange, label = definition.label }) {
  if (definition.readOnly) return null;
  if (definition.editor === "productGrid") return <ProductGridEditor value={value} onChange={onChange} />;
  if (definition.type === "image") return <ImageField label={label} value={typeof value === "string" ? { url: value } : value} onChange={onChange} />;
  if (definition.type === "array") {
    const rows = definition.reorderOnly ? fixedListEntries(value, definition.default || []) : Array.isArray(value) ? value : [];
    return <FieldBlock label={label} hint={definition.reorderOnly ? "Use the arrows to change the order. They appear in this order on the website." : "Add, remove, or reorder entries. They appear in this order on the website."}>
      <div className="space-y-3">{rows.map((entry, index) => <div key={index} className="rounded-xl border border-gray-200 bg-gray-50/30 p-4">
        <div className="mb-3 flex items-center justify-between gap-3"><span className="text-xs font-semibold text-gray-500">{definition.itemTitles?.[entry?.id] || `Entry ${index + 1}`}</span>{!definition.fixed && <div className="flex gap-2">
          <button type="button" aria-label={`Move entry ${index + 1} up`} disabled={index === 0} onClick={() => { const next = [...rows]; [next[index - 1], next[index]] = [next[index], next[index - 1]]; onChange(next); }} className="rounded border border-gray-200 p-1.5 text-gray-600 disabled:opacity-30"><ArrowUp size={14} /></button>
          <button type="button" aria-label={`Move entry ${index + 1} down`} disabled={index === rows.length - 1} onClick={() => { const next = [...rows]; [next[index + 1], next[index]] = [next[index], next[index + 1]]; onChange(next); }} className="rounded border border-gray-200 p-1.5 text-gray-600 disabled:opacity-30"><ArrowDown size={14} /></button>
          {!definition.reorderOnly && <button type="button" aria-label={`Remove entry ${index + 1}`} onClick={() => onChange(rows.filter((_, i) => i !== index))} className="rounded border border-red-100 p-1.5 text-red-700"><Trash2 size={14} /></button>}
        </div>}</div><ValueEditor definition={definition.item} value={entry} label="Content" onChange={next => onChange(rows.map((item, i) => i === index ? next : item))} />
      </div>)}</div>{!definition.fixed && !definition.reorderOnly && <button type="button" disabled={rows.length >= 100} onClick={() => onChange([...rows, newValue(definition.item)])} className="mt-2 inline-flex items-center gap-2 rounded-lg border border-emerald-200 px-3 py-2 text-sm text-emerald-700"><Plus size={15} />Add entry</button>}
    </FieldBlock>;
  }
  if (["object", "tuple"].includes(definition.type)) return <div className="grid gap-4 sm:grid-cols-2">{definition.fields.map((field, index) => field.readOnly ? null : <div key={field.name || index} className={field.type === "textarea" || field.type === "array" ? "sm:col-span-2" : ""}><ValueEditor definition={field} value={value?.[definition.type === "tuple" ? index : field.name]} onChange={next => {
    if (definition.type === "tuple") onChange(definition.fields.map((_, i) => i === index ? next : value?.[i]));
    else onChange({ ...value, [field.name]: next });
  }} /></div>)}</div>;
  if (definition.type === "boolean") return <label className="flex items-center gap-2 text-sm text-gray-700"><input type="checkbox" checked={Boolean(value)} onChange={event => onChange(event.target.checked)} />{label}</label>;
  return <Field label={label} hint={definition.type === "url" ? "Use a site path such as /collections/all or a full https:// address." : undefined}>
    {definition.type === "textarea" ? <TextArea value={value || ""} rows={4} maxLength={12000} onChange={event => onChange(event.target.value)} /> : <TextInput type={definition.type === "number" ? "number" : "text"} value={value ?? ""} maxLength={definition.type === "url" ? 2000 : 2000} onChange={event => onChange(definition.type === "number" ? Number(event.target.value) : event.target.value)} />}
  </Field>;
}
export default function WebsitePageForm({ section }) {
  const page = schema.pages[section];
  const initial = useCallback(() => ({ version: 2,
    fields: Object.fromEntries(page.groups.flatMap(group => group.fields).map(field => [field.key, prepare(field.default, field)])),
    lists: Object.fromEntries(page.lists.map(list => [list.key, prepare(list.default, list)])),
    hidden: Object.fromEntries(page.groups.map(group => [group.id, false])),
  }), [page]);
  const { data, setData, state } = useContentSection(section, initial);
  const update = (bucket, key, value) => setData(previous => ({ ...previous, [bucket]: { ...previous[bucket], [key]: value } }));
  return <SettingsPanel icon={Globe} title={page.title} description="Sections follow the live website from top to bottom. Save changes to publish; refresh the website or return to its tab to see updates." state={state}>
    <div className="mb-5 rounded-xl border border-emerald-100 bg-emerald-50 p-4 text-sm text-gray-700"><p className="m-0">{page.note || "The current website content is prefilled. Editing text or images keeps the existing layout and styling."}</p><a href={`${STOREFRONT_URL}${page.url}`} target="_blank" rel="noreferrer" className="mt-2 inline-block font-semibold text-emerald-700">Open website preview</a></div>
    {state.loadError && <button type="button" onClick={state.reload} className="mb-4 rounded-lg border border-emerald-200 px-4 py-2 text-sm text-emerald-700">Reload content</button>}
    <fieldset disabled={state.loading || state.saving || Boolean(state.loadError)} className="m-0 min-w-0 space-y-4 border-0 p-0">{page.groups.map((group, index) => <details key={group.id} open={index === 0} className="rounded-xl border border-gray-200 bg-admin-panel p-4 sm:p-5">
      <summary className="cursor-pointer text-sm font-semibold text-gray-800">{index + 1}. {group.title === "General" ? "Page labels & links" : group.title}</summary>
      <div className="mt-5 space-y-5">{group.toggleable && <label className="flex items-center gap-2 text-sm text-gray-600"><input type="checkbox" checked={!data.hidden?.[group.id]} onChange={event => update("hidden", group.id, !event.target.checked)} />Show this section on the website</label>}
        <div className="grid gap-4 sm:grid-cols-2">{group.fields.map(field => <div key={field.key} className={field.type === "textarea" ? "sm:col-span-2" : ""}><ValueEditor definition={field} value={data.fields?.[field.key]} onChange={value => update("fields", field.key, value)} /></div>)}</div>
        {page.lists.filter(list => list.group === group.id).map(list => <ValueEditor key={list.key} definition={list} value={data.lists?.[list.key]} onChange={value => update("lists", list.key, value)} />)}
      </div>
    </details>)}</fieldset>
  </SettingsPanel>;
}
