import { useRef, useState } from "react";
import { customerRequest } from "../lib/customerAuth.js";
import states from "../lib/usStates.json";

const field = "w-full rounded-lg border border-solid border-[#30495f] bg-[#03101d] px-3 py-2.5 text-sm text-white outline-none focus:border-[#57dfd8]";
const button = "rounded-lg border border-solid border-[#245464] bg-[#0b2835] px-4 py-2 text-sm text-[#78ece8] disabled:cursor-not-allowed disabled:opacity-50";
function blank() { return { label: "", fullName: "", phone: "", address1: "", address2: "", city: "", state: "", zipCode: "", country: "US", isDefault: false }; }
function formatPhone(value) {
  const digits = String(value || "").replace(/\D/g, "").replace(/^1(?=\d{10}$)/, "");
  return digits.length === 10 ? `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}` : value;
}
export default function AddressBook({ addresses, onChange, loading, loadError }) {
  const [draft, setDraft] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [deleting, setDeleting] = useState(null);
  const form = useRef(null);
  async function refresh() {
    const data = await customerRequest("addresses", { method: "GET" });
    onChange(data.addresses);
  }
  function edit(address) {
    setDraft(address ? { ...address, state: states.find(([code, name]) => [code.toLowerCase(), name.toLowerCase()].includes(String(address.state).toLowerCase()))?.[0] || "", phone: formatPhone(address.phone), zipCode: address.zipCode || address.pincode || "" } : blank());
    setError(""); setNotice(""); setDeleting(null);
    requestAnimationFrame(() => form.current?.querySelector('[name="fullName"]')?.focus());
  }
  async function save(event) {
    event.preventDefault(); setBusy(true); setError(""); setNotice("");
    try {
      await customerRequest(`addresses${draft.id ? `/${draft.id}` : ""}`, { method: draft.id ? "PUT" : "POST", body: draft });
      setDraft(null); await refresh(); setNotice("Address saved.");
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  }
  async function remove(id) {
    setBusy(true); setError(""); setNotice("");
    try { await customerRequest(`addresses/${id}`, { method: "DELETE" }); setDeleting(null); await refresh(); setNotice("Address removed."); }
    catch (err) { setError(err.message); } finally { setBusy(false); }
  }
  async function makeDefault(address) {
    setBusy(true); setError(""); setNotice("");
    try { await customerRequest(`addresses/${address.id}`, { method: "PUT", body: { ...address, zipCode: address.zipCode || address.pincode, isDefault: true } }); await refresh(); setNotice("Default address updated."); }
    catch (err) { setError(err.message); } finally { setBusy(false); }
  }
  return <div className="rounded-xl border border-solid border-[#203d51] bg-[#061725] p-5 sm:p-6">
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><h3 className="m-0 text-xl font-semibold">Your addresses</h3><button type="button" className={button} disabled={busy || loading} onClick={() => edit(null)}>Add address</button></div>
    {loading && <p role="status">Loading addresses...</p>}
    {(error || loadError) && <p role="alert" className="text-sm text-[#ffb2c1]">{error || loadError} <button type="button" className="border-0 bg-transparent text-white underline" onClick={() => refresh().then(() => setError("")).catch(err => setError(err.message))}>Retry loading</button></p>}
    {notice && <p role="status" className="text-sm text-[#78ece8]">{notice}</p>}
    {!loading && !loadError && addresses.length === 0 && !draft && <p className="text-sm text-[#9bb3c9]">No addresses yet. Add your US delivery address.</p>}
    {draft && <form ref={form} onSubmit={save} className="mb-6 rounded-xl border border-solid border-[#30495f] p-4 sm:p-5">
      <h4 className="m-0 mb-4">{draft.id ? "Edit address" : "Add a US address"}</h4>
      <fieldset disabled={busy} className="m-0 grid min-w-0 gap-4 border-0 p-0 sm:grid-cols-2">
        {[
          ["Full name", "fullName", "name", true, 120],
          ["Phone number", "phone", "tel-national", true, 30],
          ["Street address", "address1", "address-line1", true, 200],
          ["Apartment, suite, unit (optional)", "address2", "address-line2", false, 200],
          ["City", "city", "address-level2", true, 80],
        ].map(([label, key, autocomplete, required, maxLength]) => <label key={key} className="flex flex-col gap-2 text-xs text-[#a8c1d5]">{label}<input name={key} type={key === "phone" ? "tel" : "text"} required={required} maxLength={maxLength} autoComplete={`section-address shipping ${autocomplete}`} value={draft[key]} onChange={event => setDraft({ ...draft, [key]: event.target.value })} onBlur={() => { if (key === "phone") setDraft(previous => ({ ...previous, phone: formatPhone(previous.phone) })); }} className={field} /></label>)}
        <label className="flex flex-col gap-2 text-xs text-[#a8c1d5]">State / territory<select required name="state" autoComplete="section-address shipping address-level1" value={draft.state} onChange={event => setDraft({ ...draft, state: event.target.value })} className={field}><option value="">Select state or territory</option>{states.map(([code, name]) => <option key={code} value={code}>{name} ({code})</option>)}</select></label>
        <label className="flex flex-col gap-2 text-xs text-[#a8c1d5]">ZIP code<input name="zipCode" required maxLength={10} pattern="[0-9]{5}(-[0-9]{4})?" title="Use a 5-digit ZIP code or ZIP+4, such as 43215 or 43215-1234" autoComplete="section-address shipping postal-code" placeholder="43215 or 43215-1234" value={draft.zipCode} onChange={event => setDraft({ ...draft, zipCode: event.target.value })} className={field} /></label>
        <label className="flex flex-col gap-2 text-xs text-[#a8c1d5]">Country<input value="United States" readOnly autoComplete="section-address shipping country-name" className={field} /></label>
        <label className="flex flex-col gap-2 text-xs text-[#a8c1d5]">Address label (optional)<input name="label" maxLength={60} placeholder="Home or Work" value={draft.label || ""} onChange={event => setDraft({ ...draft, label: event.target.value })} className={field} /></label>
        <label className="flex items-center gap-2 text-sm text-[#a8c1d5] sm:col-span-2"><input type="checkbox" checked={draft.isDefault || addresses.length === 0} disabled={addresses.length === 0 || (draft.id && addresses.some(address => address.id === draft.id && address.isDefault))} onChange={event => setDraft({ ...draft, isDefault: event.target.checked })} />Use as my default address</label>
      </fieldset>
      <p className="text-xs text-[#819bb1]">For military mail, use APO, FPO, or DPO for the city and select AA, AE, or AP. Address format checks do not confirm carrier deliverability.</p>
      <div className="mt-4 flex gap-3"><button type="submit" disabled={busy} className={button}>{busy ? "Saving..." : "Save address"}</button><button type="button" disabled={busy} onClick={() => setDraft(null)} className={button}>Cancel</button></div>
    </form>}
    <div className="grid gap-4 sm:grid-cols-2">{addresses.map(address => <section key={address.id} className="rounded-xl border border-solid border-[#203d51] p-4"><div className="mb-3 flex items-center justify-between gap-2"><strong className="text-sm">{address.label || "Address"}</strong>{address.isDefault && <span className="rounded-full bg-[#083a3e] px-2 py-1 text-[10px] text-[#78ece8]">Default</span>}</div><address className="text-sm not-italic leading-6 text-[#a8c1d5]">{address.fullName}<br />{address.address1}{address.address2 && <><br />{address.address2}</>}<br />{address.city}, {address.state} {address.zipCode || address.pincode}<br />United States<br />{formatPhone(address.phone)}</address><div className="mt-4 flex flex-wrap gap-3"><button disabled={busy} type="button" onClick={() => edit(address)} className="border-0 bg-transparent p-0 text-xs text-[#78ece8]">Edit</button>{!address.isDefault && <button disabled={busy} type="button" onClick={() => makeDefault(address)} className="border-0 bg-transparent p-0 text-xs text-[#78ece8]">Make default</button>}<button disabled={busy} type="button" onClick={() => setDeleting(address.id)} className="border-0 bg-transparent p-0 text-xs text-[#ffb2c1]">Remove</button></div>{deleting === address.id && <div className="mt-3 text-xs"><p>Remove this address?</p><button type="button" disabled={busy} onClick={() => remove(address.id)} className={button}>Remove</button><button type="button" disabled={busy} onClick={() => setDeleting(null)} className="ml-2 border-0 bg-transparent text-white">Cancel</button></div>}</section>)}</div>
  </div>;
}
