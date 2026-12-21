import { useEffect, useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Loader2, Trash2 } from "lucide-react";
import api, { errorMessage } from "../lib/api";
import { MAX_GRID_PRODUCTS, MAX_PER_ROW, MIN_PER_ROW, gridMaxProducts, gridPerRow, productCategory, selectGridProducts } from "../../../shared/homepageProducts.js";
import { Field, FieldBlock, SelectField, Switch, TextInput } from "./FormControls";

const isLive = (product) => product.status === "active";
const PER_ROW_OPTIONS = Array.from({ length: MAX_PER_ROW - MIN_PER_ROW + 1 }, (_, i) => ({ value: String(MIN_PER_ROW + i), label: `${MIN_PER_ROW + i} per row` }));
const iconButton = "rounded border border-gray-200 p-1.5 text-gray-600 disabled:opacity-30";

function Thumb({ product }) {
  const image = product?.images?.[0];
  return image
    ? <img src={image} alt="" loading="lazy" className="h-10 w-10 shrink-0 rounded-md border border-gray-100 object-contain" />
    : <span className="h-10 w-10 shrink-0 rounded-md border border-gray-100 bg-gray-50" />;
}

// Chooses the homepage grid's products (hand-picked, then the newest to fill
// up), how many go in a row, and how many show in all.
export default function ProductGridEditor({ value, onChange }) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [search, setSearch] = useState("");
  const perRow = gridPerRow(value);
  const maxProducts = gridMaxProducts(value);
  const [maxText, setMaxText] = useState(String(maxProducts));
  useEffect(() => { setMaxText((text) => (Number(text) === maxProducts ? text : String(maxProducts))); }, [maxProducts]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    api.get("/product/admin/data")
      .then(({ data }) => { if (!cancelled) setProducts(data.body || []); })
      .catch((err) => { if (!cancelled) setError(errorMessage(err, "Couldn't load your products.")); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [attempt]);

  const ids = useMemo(() => value.productIds || [], [value.productIds]);
  const byId = useMemo(() => new Map(products.map((product) => [String(product.id), product])), [products]);
  const live = useMemo(() => products.filter(isLive), [products]);
  const categories = useMemo(() => {
    const names = new Set(live.map(productCategory));
    if (value.rangeCategory) names.add(value.rangeCategory);
    return [...names].sort((a, b) => a.localeCompare(b));
  }, [live, value.rangeCategory]);
  const matches = useMemo(() => {
    const words = search.trim().toLowerCase().split(/\s+/);
    return live.filter((product) => {
      const text = [product.title, product.sku, product.vendor, ...(product.tags || [])].join(" ").toLowerCase();
      return words.every((word) => text.includes(word));
    });
  }, [live, search]);
  const shown = useMemo(() => selectGridProducts(live, value), [live, value]);

  // Settings saved before these options existed have no per-row or maximum
  // value; every change writes both, so what is saved matches the preview.
  const set = (patch) => onChange({ ...value, perRow, maxProducts, ...patch });
  const toggle = (id) => set({ productIds: ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id] });
  const move = (index, step) => {
    const next = [...ids];
    [next[index], next[index + step]] = [next[index + step], next[index]];
    set({ productIds: next });
  };

  const poolSize = value.rangeCategory ? live.filter((product) => productCategory(product) === value.rangeCategory).length : live.length;
  const rows = Math.ceil(shown.length / perRow);
  const maxInvalid = maxText.trim() !== String(maxProducts) && !(Number.isInteger(Number(maxText)) && Number(maxText) >= 1 && Number(maxText) <= MAX_GRID_PRODUCTS);

  if (loading) return <p role="status" className="flex items-center gap-2 text-sm text-gray-500"><Loader2 className="h-4 w-4 animate-spin" />Loading products...</p>;
  if (error) return <div role="alert" className="text-sm text-red-600">{error} <button type="button" onClick={() => setAttempt((n) => n + 1)} className="font-semibold underline">Try again</button></div>;

  return (
    <div className="space-y-6 rounded-xl border border-gray-200 p-4">
      <FieldBlock label={`Products you pick (${ids.length})`} hint={`Shown first, in the order below. ${ids.length > maxProducts ? `Only the first ${maxProducts} fit, because the maximum is ${maxProducts}.` : `Up to ${MAX_GRID_PRODUCTS}.`}`}>
        {ids.length > 0 && (
          <ol className="divide-y divide-gray-100 rounded-lg border border-gray-200">
            {ids.map((id, index) => {
              const product = byId.get(id);
              const name = product?.title || "Deleted product";
              return (
                <li key={id} className="flex items-center gap-3 px-3 py-2 text-sm text-gray-700">
                  <span className="w-5 shrink-0 text-xs text-gray-400">{index + 1}</span>
                  <Thumb product={product} />
                  <span className="min-w-0 flex-1 truncate">{name}
                    {!(product && isLive(product)) && <span className="block text-xs text-red-600">Not on the website, so it is skipped</span>}
                  </span>
                  <button type="button" aria-label={`Move ${name} up`} disabled={index === 0} onClick={() => move(index, -1)} className={iconButton}><ArrowUp size={14} /></button>
                  <button type="button" aria-label={`Move ${name} down`} disabled={index === ids.length - 1} onClick={() => move(index, 1)} className={iconButton}><ArrowDown size={14} /></button>
                  <button type="button" aria-label={`Remove ${name}`} onClick={() => toggle(id)} className="rounded border border-red-100 p-1.5 text-red-700"><Trash2 size={14} /></button>
                </li>
              );
            })}
          </ol>
        )}
        <TextInput type="search" aria-label="Search products to add" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search by name, SKU, brand or tag" />
        <div className="max-h-72 overflow-y-auto rounded-lg border border-gray-200">
          {matches.map((product) => {
            const id = String(product.id);
            const checked = ids.includes(id);
            return (
              <label key={id} className="flex cursor-pointer items-center gap-3 border-b border-gray-100 px-3 py-2 text-sm text-gray-700 last:border-b-0 hover:bg-gray-50">
                <input type="checkbox" checked={checked} disabled={!checked && ids.length >= MAX_GRID_PRODUCTS} onChange={() => toggle(id)} className="h-4 w-4 shrink-0" />
                <Thumb product={product} />
                <span className="min-w-0 flex-1 truncate">{product.title}</span>
                <span className="shrink-0 text-xs text-gray-400">${Number(product.selling_price || 0).toFixed(2)}</span>
              </label>
            );
          })}
          {!matches.length && <p className="px-3 py-3 text-sm text-gray-400">{live.length ? "No products match your search." : "No active products yet."}</p>}
        </div>
      </FieldBlock>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Products per row" hint="On computers. Tablets show up to 3 per row, phones show 2.">
          <SelectField value={String(perRow)} onChange={(event) => set({ perRow: Number(event.target.value) })} options={PER_ROW_OPTIONS} />
        </Field>
        <Field label="Maximum products to show" hint={`1 to ${MAX_GRID_PRODUCTS}. With ${perRow} per row, ${perRow * 2} makes 2 full rows.`} error={maxInvalid ? `Enter a whole number from 1 to ${MAX_GRID_PRODUCTS}.` : undefined}>
          <TextInput type="number" min={1} max={MAX_GRID_PRODUCTS} step={1} value={maxText} error={maxInvalid}
            onChange={(event) => {
              const text = event.target.value;
              setMaxText(text);
              const number = Number(text);
              if (text.trim() && Number.isInteger(number) && number >= 1 && number <= MAX_GRID_PRODUCTS) set({ maxProducts: number });
            }}
            onBlur={() => setMaxText(String(maxProducts))} />
        </Field>
      </div>

      <div className="space-y-4">
        <Switch checked={value.rangeEnabled} onChange={(rangeEnabled) => set({ rangeEnabled })} label="Fill the rest with the newest products" description="Added after the products you picked, until the maximum is reached. Turn this off to show only your picks." />
        {value.rangeEnabled && (
          <div className="max-w-sm">
            <Field label="Fill from category" hint={`${poolSize} active product${poolSize === 1 ? "" : "s"}${value.rangeCategory ? ` in ${value.rangeCategory}` : ""}.`}>
              <SelectField value={value.rangeCategory || ""} onChange={(event) => set({ rangeCategory: event.target.value })} options={[{ value: "", label: "All products" }, ...categories]} />
            </Field>
          </div>
        )}
      </div>

      <FieldBlock label={`Homepage will show ${shown.length} product${shown.length === 1 ? "" : "s"}${shown.length ? `: ${perRow} per row, ${rows} row${rows === 1 ? "" : "s"}` : ""}`}>
        {shown.length
          ? <ol className="grid max-h-72 gap-2 overflow-y-auto rounded-lg bg-gray-50 p-2" style={{ gridTemplateColumns: `repeat(${perRow}, minmax(0, 1fr))` }}>
              {shown.map((product, index) => (
                <li key={product.id} title={product.title} className="flex min-w-0 flex-col items-center gap-1 rounded-md border border-gray-200 bg-white p-2 text-center text-xs text-gray-700">
                  <Thumb product={product} />
                  <span className="w-full truncate"><span className="text-gray-400">{index + 1}.</span> {product.title}</span>
                </li>
              ))}
            </ol>
          : <p className="text-sm text-red-600">The grid will be empty. Pick a product or turn on "Fill the rest".</p>}
      </FieldBlock>
    </div>
  );
}
