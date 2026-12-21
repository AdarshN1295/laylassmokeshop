import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import api, { errorMessage } from "../lib/api";
import earlierNotes from "../toolkit/usTaxProfileDefaults.json";
import { Card, Field, TextInput, inputClasses } from "../toolkit/FormControls";
import { downloadBlob, toCsv } from "../toolkit/reportExport";
import SalesTaxForm from "../toolkit/SalesTaxForm";
import { PRODUCT_FIELDS, PRODUCT_TYPES, QUESTION_KEYS, SECTIONS, answerRows, productAnswered } from "../toolkit/taxQuestions";

const LINKS = [
  ["Ohio tobacco tax", "https://tax.ohio.gov/wps/portal/gov/tax/business/tobacco-tax/tobacco-tax"],
  ["Ohio vapor tax", "https://tax.ohio.gov/business/tobacco-tax/vapor-products"],
  ["Federal vape shipping rules (ATF)", "https://www.atf.gov/alcohol-tobacco/vapes-and-e-cigarettes"],
];

function Select({ value, options, ...props }) {
  // Answers typed into the older free-text form stay visible and selectable.
  const all = value && !options.includes(value) ? [value, ...options] : options;
  return (
    <select value={value} className={inputClasses} {...props}>
      <option value="">Choose</option>
      {all.map((option) => <option key={option}>{option}</option>)}
    </select>
  );
}

function Question({ label, value, hint, options, type, onChange }) {
  const props = { value, onChange: (event) => onChange(event.target.value) };
  return (
    <Field label={label} hint={hint}>
      {options ? <Select options={options} {...props} />
        : type === "long" ? <textarea rows={3} maxLength={4000} className={inputClasses} {...props} />
          : <TextInput type={type === "date" ? "date" : "text"} maxLength={4000} {...props} />}
    </Field>
  );
}

export default function Taxation() {
  const [salesTax, setSalesTax] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);

  async function load() {
    setLoadFailed(false);
    try {
      const [tax, answers] = await Promise.all([
        api.get("/settings/sales-tax-settings"),
        api.get("/settings/us-tax-profile"),
      ]);
      setSalesTax(tax.data.settings || {});
      setProfile(answers.data.settings || {});
    } catch {
      setLoadFailed(true);
    }
  }

  useEffect(() => { load(); }, []);

  if (loadFailed) {
    return <p role="alert" className="text-sm text-red-700">Unable to load tax settings. <button type="button" onClick={load} className="underline">Try again</button></p>;
  }
  if (!profile || !salesTax) return <p role="status" className="text-sm text-gray-500">Loading tax settings...</p>;

  const change = (patch) => { setNotice(null); setProfile((current) => ({ ...current, ...patch })); };
  const changeProduct = (key, field, value) =>
    change({ products: { ...profile.products, [key]: { ...profile.products?.[key], [field]: value } } });

  const total = QUESTION_KEYS.length + PRODUCT_TYPES.length;
  const answered = QUESTION_KEYS.filter((key) => String(profile[key] || "").trim()).length
    + PRODUCT_TYPES.filter(([key]) => productAnswered(profile.products?.[key])).length;

  // Notes collected before this form existed, including saved answers to
  // questions it no longer asks. Saving keeps them.
  const notes = Object.entries({ ...earlierNotes, ...profile })
    .filter(([key, value]) => typeof value === "string" && value.trim() && (!QUESTION_KEYS.includes(key) || value !== profile[key]));

  async function save(event) {
    event.preventDefault();
    setBusy(true);
    setNotice(null);
    try {
      await api.put("/settings/us-tax-profile", { data: profile });
      setNotice({ ok: true, text: "Answers saved. You can come back and finish later." });
    } catch (error) {
      setNotice({ text: errorMessage(error, "Unable to save. Your answers are still here.") });
    } finally {
      setBusy(false);
    }
  }

  function download() {
    const columns = ["section", "question", "answer"].map((key) => ({ key, label: key }));
    downloadBlob("tax-answers.csv", "text/csv;charset=utf-8", `\uFEFF${toCsv(columns, answerRows(profile))}`);
  }

  return (
    <div className="space-y-5">
      <SalesTaxForm saved={salesTax} onSaved={setSalesTax} />

      <form onSubmit={save} className="space-y-5">
        <Card title="Tax questions for the store owner" description="For records only. These answers do not change checkout.">
          <p className="text-sm text-gray-700">
            Fill in what you know with your accountant. If you are unsure, choose “Not sure” and save. Nothing here is required.
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <progress value={answered} max={total} aria-label="Questions answered" className="h-2 w-48 accent-emerald-600" />
            <span className="text-sm text-gray-500">{answered} of {total} answered</span>
            <button type="button" onClick={download} className="flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 sm:ml-auto">
              <Download className="h-4 w-4" /> Download for accountant
            </button>
          </div>
        </Card>

        <fieldset disabled={busy} className="space-y-5">
          <Card title="What you sell and how it is taxed" description="Tobacco and vapes can carry an extra state tax on top of sales tax. It is often paid by the supplier.">
            <div className="divide-y divide-gray-100">
              {PRODUCT_TYPES.map(([key, name]) => {
                const answer = profile.products?.[key] || {};
                return (
                  <fieldset key={key} className="py-4 first:pt-0 last:pb-0">
                    <legend className="float-left mb-3 w-full text-sm font-semibold text-gray-900">{name}</legend>
                    <div className="clear-both grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                      {PRODUCT_FIELDS.filter(([field]) => field === "sold" || answer.sold !== "No").map(([field, label, options]) => (
                        <Question key={field} label={label} options={options} value={answer[field] || ""} onChange={(value) => changeProduct(key, field, value)} />
                      ))}
                    </div>
                  </fieldset>
                );
              })}
            </div>
          </Card>

          {SECTIONS.map((section) => (
            <Card key={section.title} title={section.title} description={section.description}>
              <div className="grid gap-4 md:grid-cols-2">
                {section.questions.map(([key, label, config]) => (
                  <Question key={key} label={label} {...config} value={profile[key] || ""} onChange={(value) => change({ [key]: value })} />
                ))}
              </div>
            </Card>
          ))}
        </fieldset>

        <div className="flex flex-wrap items-center gap-3">
          <button disabled={busy} className="rounded-lg bg-admin-accent-hover px-4 py-2 text-sm font-medium text-white disabled:opacity-60">{busy ? "Saving..." : "Save answers"}</button>
          {notice && <p role={notice.ok ? "status" : "alert"} className={`text-sm ${notice.ok ? "text-emerald-700" : "text-red-700"}`}>{notice.text}</p>}
        </div>
      </form>

      <Card title="Reference">
        <p className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
          {LINKS.map(([label, url]) => <a key={url} href={url} target="_blank" rel="noreferrer" className="underline">{label}</a>)}
        </p>
        <details className="mt-4 text-sm text-gray-700">
          <summary className="cursor-pointer font-medium">Earlier tax notes, to be checked by the accountant</summary>
          <dl className="mt-3 space-y-3">
            {notes.map(([key, value]) => (
              <div key={key}>
                <dt className="font-medium">{key.replace(/([A-Z])/g, " $1").replace(/^./, (letter) => letter.toUpperCase())}</dt>
                <dd className="whitespace-pre-line break-words text-gray-500">{value}</dd>
              </div>
            ))}
          </dl>
        </details>
      </Card>
    </div>
  );
}
