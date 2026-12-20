import React, { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Loader2, AlertCircle, Search, X } from "lucide-react";

import api from "../lib/api";
import { Card, Field, TextInput, SelectField, Switch, Banner } from "./FormControls";
import { emptyDiscount, saveDiscount } from "./discountApi";

const TYPE_OPTIONS = [
  { value: "percent", label: "Percentage off" },
  { value: "flat", label: "Flat amount off" },
];

function validate(form) {
  const errors = {};
  if (!form.title.trim()) errors.title = "A title is required.";
  if (!form.code.trim()) errors.code = "A code is required.";

  const value = Number(form.value);
  if (!form.value || !Number.isFinite(value) || value <= 0) {
    errors.value = "Enter a positive number.";
  } else if (form.type === "percent" && value > 100) {
    errors.value = "A percentage discount can't exceed 100%.";
  }

  const min = form.minSubtotal === "" ? null : Number(form.minSubtotal);
  const max = form.maxSubtotal === "" ? null : Number(form.maxSubtotal);
  if (min != null && min < 0) errors.minSubtotal = "Can't be negative.";
  if (max != null && max < 0) errors.maxSubtotal = "Can't be negative.";
  if (min != null && max != null && min > max) errors.maxSubtotal = "Must be greater than the minimum.";

  if (form.usageLimit !== "" && (!Number.isInteger(Number(form.usageLimit)) || Number(form.usageLimit) < 1)) {
    errors.usageLimit = "Enter a whole number of at least 1.";
  }

  if (form.startsAt && form.endsAt && form.startsAt > form.endsAt) {
    errors.endsAt = "The end date can't be before the start date.";
  }

  return errors;
}

/** Search-and-check product picker. `products` is the full catalog list. */
function ProductPicker({ products, selectedIds, onChange, loading }) {
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return products;
    return products.filter((p) => p.title?.toLowerCase().includes(q));
  }, [products, query]);

  const selectedSet = new Set(selectedIds);

  function toggle(id) {
    if (selectedSet.has(id)) onChange(selectedIds.filter((existing) => existing !== id));
    else onChange([...selectedIds, id]);
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search products"
          className="w-full rounded-lg border border-gray-200 bg-admin-panel py-2 pl-9 pr-3 text-sm text-gray-700 placeholder:text-gray-400 focus:border-emerald-300 focus:outline-none focus:ring-2 focus:ring-emerald-100"
        />
      </div>

      {selectedIds.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {products
            .filter((p) => selectedSet.has(String(p.id)))
            .map((p) => (
              <span
                key={p.id}
                className="flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800"
              >
                {p.title}
                <button type="button" onClick={() => toggle(String(p.id))} className="rounded-full p-0.5 hover:bg-emerald-100">
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
        </div>
      )}

      <div className="max-h-56 overflow-y-auto rounded-lg border border-gray-100">
        {loading ? (
          <div className="flex items-center justify-center gap-2 px-4 py-6 text-sm text-gray-400">
            <Loader2 className="h-4 w-4 animate-spin" />
            Loading products...
          </div>
        ) : filtered.length === 0 ? (
          <p className="px-4 py-6 text-center text-sm text-gray-400">No products match.</p>
        ) : (
          filtered.map((p) => (
            <label
              key={p.id}
              className="flex cursor-pointer items-center gap-2.5 border-b border-gray-50 px-3.5 py-2 text-sm last:border-b-0 hover:bg-gray-50/60"
            >
              <input
                type="checkbox"
                checked={selectedSet.has(String(p.id))}
                onChange={() => toggle(String(p.id))}
                className="h-4 w-4 rounded border-gray-300 text-emerald-700 focus:ring-emerald-200"
              />
              <span className="truncate text-gray-700">{p.title}</span>
            </label>
          ))
        )}
      </div>
    </div>
  );
}

/**
 * `discount` is optional. Pass nothing to create a new discount; pass an
 * existing one to edit it — the form pre-fills and Save updates instead of
 * creating.
 */
export default function AddDiscount({ discount, onCancel, onSave }) {
  const isEditMode = Boolean(discount?.id);

  const [form, setForm] = useState(() => ({ ...emptyDiscount(), ...(discount || {}) }));
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);

  const [products, setProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(true);

  useEffect(() => {
    async function loadProducts() {
      try {
        const response = await api.get("/product/admin/data");
        setProducts(response.data.body || []);
      } catch (error) {
        console.error(error);
      } finally {
        setProductsLoading(false);
      }
    }
    loadProducts();
  }, []);

  function update(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => (prev[field] ? { ...prev, [field]: undefined } : prev));
  }

  async function handleSave() {
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      setSubmitError("Please fix the highlighted fields before saving.");
      return;
    }

    setSubmitError(null);
    setSubmitting(true);
    try {
      const saved = await saveDiscount({ ...form, code: form.code.trim().toUpperCase() });
      onSave?.(saved);
    } catch (error) {
      console.error(error);
      setSubmitError(error.message || "Couldn't save this discount. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          onClick={onCancel}
          className="flex items-center gap-2 text-lg font-semibold text-gray-900 hover:text-gray-600 sm:text-xl"
        >
          <ArrowLeft className="h-5 w-5 text-gray-500" />
          {isEditMode ? "Edit Discount" : "New Discount"}
        </button>

        <div className="flex items-center gap-2.5">
          <button
            onClick={onCancel}
            disabled={submitting}
            className="rounded-lg border border-gray-200 bg-admin-panel px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={submitting}
            className="flex items-center gap-1.5 rounded-lg bg-admin-accent-hover px-4 py-2 text-sm font-medium text-white enabled:hover:bg-admin-accent disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {submitting ? "Saving..." : isEditMode ? "Update Discount" : "Save Discount"}
          </button>
        </div>
      </div>

      {submitError && (
        <div className="flex items-start gap-2.5 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{submitError}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        {/* Left column */}
        <div className="flex flex-col gap-5 xl:col-span-2">
          <Card title="Discount">
            <div className="flex flex-col gap-5">
              <Field label="Title" required error={errors.title} hint="Shown only to you, in this admin list.">
                <TextInput
                  placeholder="Festive Season 15%"
                  value={form.title}
                  error={errors.title}
                  onChange={(e) => update("title", e.target.value)}
                />
              </Field>

              <Field label="Code" required error={errors.code} hint="What the customer types at checkout.">
                <TextInput
                  placeholder="FESTIVE15"
                  value={form.code}
                  error={errors.code}
                  onChange={(e) => update("code", e.target.value.toUpperCase())}
                />
              </Field>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Type">
                  <SelectField value={form.type} onChange={(e) => update("type", e.target.value)} options={TYPE_OPTIONS} />
                </Field>
                <Field
                  label={form.type === "percent" ? "Percentage off" : "Amount off ($)"}
                  required
                  error={errors.value}
                >
                  <TextInput
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder={form.type === "percent" ? "15" : "100"}
                    value={form.value}
                    error={errors.value}
                    onChange={(e) => update("value", e.target.value)}
                  />
                </Field>
              </div>
            </div>
          </Card>

          <Card title="Conditions" description="Leave a field blank if it shouldn't restrict this discount.">
            <div className="flex flex-col gap-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Minimum order value ($)" error={errors.minSubtotal}>
                  <TextInput
                    type="number"
                    min="0"
                    placeholder="No minimum"
                    value={form.minSubtotal}
                    error={errors.minSubtotal}
                    onChange={(e) => update("minSubtotal", e.target.value)}
                  />
                </Field>
                <Field label="Maximum order value ($)" error={errors.maxSubtotal}>
                  <TextInput
                    type="number"
                    min="0"
                    placeholder="No maximum"
                    value={form.maxSubtotal}
                    error={errors.maxSubtotal}
                    onChange={(e) => update("maxSubtotal", e.target.value)}
                  />
                </Field>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Starts on" hint="Leave blank to start immediately.">
                  <TextInput type="date" value={form.startsAt || ""} onChange={(e) => update("startsAt", e.target.value)} />
                </Field>
                <Field label="Ends on" error={errors.endsAt} hint="Leave blank to never expire.">
                  <TextInput
                    type="date"
                    value={form.endsAt || ""}
                    error={errors.endsAt}
                    onChange={(e) => update("endsAt", e.target.value)}
                  />
                </Field>
              </div>

              <Field label="Usage limit" error={errors.usageLimit} hint="Total number of times this code can be redeemed. Leave blank for unlimited.">
                <TextInput
                  type="number"
                  min="1"
                  step="1"
                  placeholder="Unlimited"
                  value={form.usageLimit}
                  error={errors.usageLimit}
                  onChange={(e) => update("usageLimit", e.target.value)}
                />
              </Field>

              <div className="border-t border-gray-50 pt-4">
                <Switch
                  checked={form.onePerCustomer}
                  onChange={(v) => update("onePerCustomer", v)}
                  label="Limit to one use per customer"
                  description="Each customer can redeem this code only once."
                />
              </div>
            </div>
          </Card>

          <Card
            title="Applies to"
            description="Restrict this discount to specific products, or leave empty to apply it to the whole order."
          >
            <ProductPicker
              products={products}
              selectedIds={form.productIds}
              onChange={(ids) => update("productIds", ids)}
              loading={productsLoading}
            />
          </Card>
        </div>

        {/* Right column */}
        <div className="flex flex-col gap-5">
          <Card title="Status">
            <Switch
              checked={form.isActive}
              onChange={(v) => update("isActive", v)}
              label="Active"
              description="Inactive discounts can't be redeemed, even with the right code."
            />
          </Card>

          {form.isActive && (
            <Banner tone="success">
              Customers can use <span className="font-mono">{form.code || "…"}</span> at checkout once saved.
            </Banner>
          )}
        </div>
      </div>
    </div>
  );
}
