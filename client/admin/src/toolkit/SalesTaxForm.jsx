// The sales tax rates checkout really charges ("sales-tax-settings").
// Checkout stays closed until this has been saved once.

import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import api, { errorMessage } from "../lib/api";
import { Card, Field, TextInput, inputClasses } from "./FormControls";
import usStates from "../../../../server/src/config/usStates.json";
import { PRODUCT_TYPES } from "./taxQuestions";

const HOME_STATE = "OH";

const EXCISE_OPTIONS = [
  ["none", "Not added at checkout"],
  ["wholesale", "% of wholesale cost"],
  ["price", "% of selling price"],
  ["unit", "$ per mL or gram"],
  ["item", "$ per item"],
];

function toDraft(saved) {
  const rows = (saved.stateRates || []).map((row) => ({ state: row.state, rate: String(row.rate) }));
  return {
    homeRate: rows.find((row) => row.state === HOME_STATE)?.rate ?? (saved.defaultRate ? String(saved.defaultRate) : ""),
    otherRates: rows.filter((row) => row.state !== HOME_STATE),
    defaultRate: String(saved.defaultRate ?? 0),
    taxOnShipping: saved.taxOnShipping !== false,
    pricesIncludeTax: saved.pricesIncludeTax === true,
    confirmedBy: saved.confirmedBy || "",
    exciseTaxable: saved.exciseTaxable !== false,
    products: Object.fromEntries(PRODUCT_TYPES.map(([key]) => {
      const rule = saved.productRates?.[key];
      return [key, {
        salesTax: rule?.salesTax == null ? "" : String(rule.salesTax),
        basis: rule?.excise?.basis || "none",
        rate: rule?.excise?.rate == null ? "" : String(rule.excise.rate),
      }];
    })),
  };
}

export default function SalesTaxForm({ saved, onSaved }) {
  const [draft, setDraft] = useState(() => toDraft(saved));
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);
  const [check, setCheck] = useState(null);

  // Which products the saved rates can't be applied to yet.
  useEffect(() => {
    api.get("/product/tax-check").then(({ data }) => setCheck(data)).catch(() => setCheck(null));
  }, [saved]);

  const configured = saved.defaultRate !== undefined;
  const savedHome = saved.stateRates?.find((row) => row.state === HOME_STATE)?.rate ?? saved.defaultRate;
  const change = (patch) => { setNotice(null); setDraft((current) => ({ ...current, ...patch })); };
  const changeProduct = (key, patch) =>
    change({ products: { ...draft.products, [key]: { ...draft.products[key], ...patch } } });
  const addsExcise = Object.values(draft.products).some((row) => row.basis !== "none");
  const changeRow = (index, patch) =>
    change({ otherRates: draft.otherRates.map((row, i) => (i === index ? { ...row, ...patch } : row)) });

  async function save(event) {
    event.preventDefault();
    setBusy(true);
    setNotice(null);
    try {
      const { data } = await api.put("/settings/sales-tax-settings", {
        data: {
          defaultRate: Number(draft.defaultRate),
          stateRates: [
            { state: HOME_STATE, rate: Number(draft.homeRate) },
            ...draft.otherRates.map((row) => ({ state: row.state, rate: Number(row.rate) })),
          ],
          taxOnShipping: draft.taxOnShipping,
          pricesIncludeTax: draft.pricesIncludeTax,
          exciseTaxable: draft.exciseTaxable,
          // Only types that differ from the store rate are stored.
          productRates: Object.fromEntries(PRODUCT_TYPES.flatMap(([key]) => {
            const { salesTax, basis, rate } = draft.products[key];
            if (salesTax === "" && basis === "none") return [];
            return [[key, {
              salesTax: salesTax === "" ? null : Number(salesTax),
              excise: basis === "none" ? { basis } : { basis, rate: Number(rate) },
            }]];
          })),
          confirmedBy: draft.confirmedBy.trim(),
          confirmedAt: new Date().toISOString(),
        },
      });
      onSaved(data.settings);
      setNotice({ ok: true, text: "Sales tax saved. New orders use these rates now." });
    } catch (error) {
      setNotice({ text: errorMessage(error, "Unable to save sales tax. Your entries are still here.") });
    } finally {
      setBusy(false);
    }
  }

  const rateInput = { type: "number", min: 0, max: 20, step: "0.001", required: true, inputMode: "decimal" };

  return (
    <form onSubmit={save}>
      <Card title="Sales tax charged at checkout" description="These settings are live. They change what customers pay.">
        <p className={`mb-5 rounded-lg px-3 py-2 text-sm ${configured ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700"}`}>
          {configured
            ? `Checkout is charging ${savedHome}% sales tax in Ohio.${saved.confirmedBy ? ` Confirmed by ${saved.confirmedBy}.` : ""}`
            : "Customers cannot check out yet. Enter the confirmed sales tax rate and save."}
        </p>

        <fieldset disabled={busy} className="space-y-5">
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Ohio sales tax rate (%)" required hint="Enter the full combined rate for the store address, such as state plus county. Pickup orders use this.">
              <TextInput {...rateInput} value={draft.homeRate} onChange={(e) => change({ homeRate: e.target.value })} />
            </Field>
            <Field label="Every other state (%)" required hint="Keep 0 unless the accountant says otherwise. Only matters once you ship.">
              <TextInput {...rateInput} value={draft.defaultRate} onChange={(e) => change({ defaultRate: e.target.value })} />
            </Field>
          </div>

          {draft.otherRates.map((row, index) => (
            <div key={index} className="flex items-end gap-3">
              <div className="flex-1">
                <Field label="State">
                  <select required value={row.state} onChange={(e) => changeRow(index, { state: e.target.value })} className={inputClasses}>
                    <option value="">Choose a state</option>
                    {usStates.filter(([code]) => code !== HOME_STATE).map(([code, name]) => <option key={code} value={code}>{name}</option>)}
                  </select>
                </Field>
              </div>
              <div className="flex-1">
                <Field label="Rate (%)">
                  <TextInput {...rateInput} value={row.rate} onChange={(e) => changeRow(index, { rate: e.target.value })} />
                </Field>
              </div>
              <button type="button" aria-label="Remove state" onClick={() => change({ otherRates: draft.otherRates.filter((_, i) => i !== index) })} className="mb-1 rounded-lg p-2 text-red-700 hover:bg-red-50">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
          <button type="button" onClick={() => change({ otherRates: [...draft.otherRates, { state: "", rate: "" }] })} className="flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">
            <Plus className="h-4 w-4" /> Add a state
          </button>

          <div>
            <h3 className="text-sm font-semibold text-gray-900">Ohio rates by product type</h3>
            <p className="mt-1 text-sm text-gray-500">
              Leave sales tax blank to use the Ohio rate above, or enter 0 for tax-free. Add a tobacco or vape tax only if the
              accountant confirms the store must collect it. If the supplier already paid it, adding it here charges customers twice.
            </p>
            <div className="mt-3 overflow-x-auto rounded-xl border border-gray-100">
              <table className="w-full min-w-[680px] text-left text-sm">
                <thead className="bg-gray-50 text-xs text-gray-500">
                  <tr>
                    <th className="px-4 py-2.5 font-medium">Product type</th>
                    <th className="px-4 py-2.5 font-medium">Sales tax (%)</th>
                    <th className="px-4 py-2.5 font-medium">Tobacco or vape tax</th>
                    <th className="px-4 py-2.5 font-medium">Rate</th>
                  </tr>
                </thead>
                <tbody>
                  {PRODUCT_TYPES.map(([key, name]) => {
                    const row = draft.products[key];
                    const dollars = row.basis === "unit" || row.basis === "item";
                    return (
                      <tr key={key} className="border-t border-gray-100">
                        <td className="px-4 py-2 text-gray-700">{name}</td>
                        <td className="w-32 px-4 py-2">
                          <TextInput {...rateInput} required={false} aria-label={`${name}: sales tax percent`} placeholder={draft.homeRate || "Ohio rate"} value={row.salesTax} onChange={(e) => changeProduct(key, { salesTax: e.target.value })} />
                        </td>
                        <td className="w-56 px-4 py-2">
                          <select aria-label={`${name}: how tobacco or vape tax is worked out`} value={row.basis} onChange={(e) => changeProduct(key, { basis: e.target.value })} className={inputClasses}>
                            {EXCISE_OPTIONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                          </select>
                        </td>
                        <td className="w-32 px-4 py-2">
                          {row.basis !== "none" && (
                            <TextInput type="number" inputMode="decimal" required min={0.0001} max={dollars ? 1000 : 200} step="0.0001" aria-label={`${name}: tobacco or vape tax rate in ${dollars ? "dollars" : "percent"}`} placeholder={dollars ? "$" : "%"} value={row.rate} onChange={(e) => changeProduct(key, { rate: e.target.value })} />
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {check?.untyped > 0 && (
              <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-700">
                {check.untyped} {check.untyped === 1 ? "product has" : "products have"} no tax type, so only the Ohio rate applies. On the Products page, tick products and choose “Set tax type”.
              </p>
            )}
            {check?.incomplete.length > 0 && (
              <div className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
                <p>Customers cannot order these products until you add the missing detail:</p>
                <ul className="mt-1 list-disc pl-5">
                  {check.incomplete.slice(0, 10).map((item) => <li key={item.id}>{item.title}: {item.missing}</li>)}
                </ul>
                {check.incomplete.length > 10 && <p className="mt-1">And {check.incomplete.length - 10} more.</p>}
              </div>
            )}
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {addsExcise && (
              <Field label="Sales tax on the tobacco or vape tax" hint="Ask the accountant if sales tax is charged on top of it.">
                <select value={draft.exciseTaxable ? "yes" : "no"} onChange={(e) => change({ exciseTaxable: e.target.value === "yes" })} className={inputClasses}>
                  <option value="yes">Charge sales tax on it</option>
                  <option value="no">Do not charge sales tax on it</option>
                </select>
              </Field>
            )}
            <Field label="Product prices" hint="Most US stores add tax at checkout.">
              <select value={draft.pricesIncludeTax ? "included" : "added"} onChange={(e) => change({ pricesIncludeTax: e.target.value === "included" })} className={inputClasses}>
                <option value="added">Tax is added at checkout</option>
                <option value="included">Prices already include tax</option>
              </select>
            </Field>
            <Field label="Delivery fees" hint="Ask the accountant. Pickup orders have no delivery fee.">
              <select value={draft.taxOnShipping ? "yes" : "no"} onChange={(e) => change({ taxOnShipping: e.target.value === "yes" })} className={inputClasses}>
                <option value="yes">Charge tax on delivery fees</option>
                <option value="no">Do not tax delivery fees</option>
              </select>
            </Field>
            <Field label="Rates confirmed by" required hint="Name of the store owner or accountant who approved these rates.">
              <TextInput required maxLength={200} value={draft.confirmedBy} onChange={(e) => change({ confirmedBy: e.target.value })} />
            </Field>
          </div>

          <p className="text-sm text-gray-500">
            <a href="https://thefinder.tax.ohio.gov/" target="_blank" rel="noreferrer" className="underline">Look up the Ohio rate by address</a>
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <button className="rounded-lg bg-admin-accent-hover px-4 py-2 text-sm font-medium text-white disabled:opacity-60">{busy ? "Saving..." : "Save sales tax"}</button>
            {notice && <p role={notice.ok ? "status" : "alert"} className={`text-sm ${notice.ok ? "text-emerald-700" : "text-red-700"}`}>{notice.text}</p>}
          </div>
        </fieldset>
      </Card>
    </form>
  );
}
