import clientInstructions from "../toolkit/usTaxProfileDefaults.json";
import { useEffect, useState } from 'react';
import api from '../lib/api';

const placeholders = {
  originAddress: 'Enter the exact street address used to accept and ship orders',
  city: 'Enter store city', state: 'Example: OH', zip: 'Enter store ZIP code',
  salesAtLocation: 'Yes or no; describe where online orders are accepted',
  vendorLicenseNumber: 'Enter the Ohio vendor licence number',
  vendorLicenseStatus: 'Active, pending or unknown; include verification date',
  registeredStates: 'List confirmed registrations and their status',
  otherRegisteredStates: 'List registered states, or enter None',
  taxProvider: 'Enter the provider, or Not selected yet',
  ageVerificationProvider: 'Enter the provider, or Not selected yet',
  shippingPartner: 'To be discussed with the client',
  regulatedInventory: 'Yes or no; list any CBD, Delta-8 or THC products',
  permits: 'Enter permit references, status and expiry dates',
};
const groups = [
  ['Business and registrations', [['legalName','Legal business name'],['ein','Federal EIN (optional reference)'],['originAddress','Ship-from street address'],['city','Ship-from city'],['state','Ship-from state code'],['zip','Ship-from ZIP'],['businessRole','Business role: retailer, distributor, manufacturer or importer'],['accountant','Tax adviser contact'],['salesAtLocation','Are sales accepted at this location?'],['vendorLicenseNumber','Ohio vendor licence number'],['vendorLicenseStatus','Ohio vendor licence active status']]],
  ['Sales tax collection', [['registeredStates','States where registered to collect sales tax'],['otherRegisteredStates','Sales tax registrations outside Ohio'],['taxProvider','Tax and address lookup provider'],['nexusNotes','Physical/economic nexus assessment and review date'],['permits','Sales tax permit references and expiry dates'],['sourcing','Origin/destination sourcing instructions'],['localTax','County, city and district rate lookup/provider'],['exemptions','Exemptions and certificate retention instructions'],['shippingTax','Shipping/handling taxability instructions'],['discountTax','Discount and coupon treatment']]],
  ['Vape, nicotine and tobacco excise taxes', [['productClasses','Taxable categories: e-liquid, disposables, devices, tobacco, accessories'],['nicotineRules','Nicotine / nicotine-free / synthetic nicotine treatment'],['exciseJurisdictions','State and local jurisdictions requiring excise collection'],['exciseBasis','Basis per jurisdiction: retail price, wholesale cost, mL, unit or weight'],['exciseRates','Approved excise rates, units and effective dates'],['taxPaidStock','Supplier tax-paid evidence and distributor liability'],['taxStacking','Whether excise is included in the sales tax base'],['licenses','Tobacco/vape licences, account references and expiry dates']]],
  ['Filing and operational review', [['ageVerificationProvider','Age-verification provider'],['shippingPartner','Shipping partner'],['regulatedInventory','CBD, Delta-8 or THC currently stocked?'],['filing','Agency, filing frequency, due dates and responsible person'],['reporting','PACT / state reporting requirements and responsible person'],['retention','Invoice, purchase and tax record retention instructions'],['restrictedDestinations','Restricted states/localities and delivery rules to verify'],['sourceLinks','Official state/local authority links'],['reviewedBy','Reviewed by and review date'],['clientNotes','Client instructions and questions awaiting confirmation']]],
];
export default function Taxation() {
  const [draft,setDraft]=useState({}); const [loading,setLoading]=useState(true); const [busy,setBusy]=useState(false); const [message,setMessage]=useState(''); const [error,setError]=useState(''); const [loadFailed,setLoadFailed]=useState(false);
  async function load() { setLoading(true); setError(''); setLoadFailed(false); try { const {data}=await api.get('/settings/us-tax-profile'); setDraft({ ...clientInstructions, ...(data.settings || {}) }); } catch { setLoadFailed(true); setError('Unable to load tax setup. Retry before editing.'); } finally {setLoading(false);} }
  useEffect(()=>{load();},[]);
  async function save(event) {event.preventDefault();setBusy(true);setMessage('');setError('');try {await api.put('/settings/us-tax-profile',{data:draft});setMessage('Tax planning details saved. Checkout rates were not changed.');}catch {setError('Unable to save tax setup. Your entries remain here.');}finally{setBusy(false);}}
  if(loading)return <p role="status">Loading tax setup...</p>;
  return <div className="space-y-5">
    <div className="rounded-2xl border border-gray-200 bg-admin-panel p-5"><h2 className="text-xl font-semibold">US taxation setup</h2><p className="mt-2 text-sm text-gray-500">Collect the store owner's approved tax instructions here. Requirements depend on business location, destination, product and business role. Client instructions are prefilled for review. Save to store them; existing saved entries take priority. Blank entries mean awaiting review.</p><p className="mt-3 text-sm text-amber-600">Planning settings only: excise tax, local address-based tax lookup, filing and restricted-destination enforcement are not activated by this form. Existing checkout sales tax settings remain in use.</p><p className="mt-3 text-sm"><a href="https://tax.ohio.gov/business/sales-and-use-tax" target="_blank" rel="noreferrer" className="underline">Ohio official sales tax and sourcing guidance</a></p></div>
    {error&&<div role="alert" className="text-red-600">{error} <button onClick={load} type="button" className="underline">Reload</button></div>}
    <form onSubmit={save} className="space-y-5"><fieldset disabled={busy || loadFailed} className="space-y-5">
      {groups.map(([title,fields])=><section key={title} className="rounded-2xl border border-gray-200 bg-admin-panel p-5"><h3 className="mb-4 font-semibold">{title}</h3><div className="grid gap-4 md:grid-cols-2">{fields.map(([key,label])=><label key={key} className="block text-sm">{label}<textarea value={draft[key]||''} placeholder={placeholders[key] || 'Enter client-confirmed details'} maxLength={4000} rows={1} onChange={event=>setDraft({...draft,[key]:event.target.value})} className="mt-2 block w-full rounded-lg border border-gray-200 bg-admin-panel px-3 py-2 min-h-[38px] resize-y" /></label>)}</div></section>)}
      <button className="rounded-lg bg-admin-accent px-5 py-3" disabled={busy}>{busy?'Saving...':'Save tax planning details'}</button>
    </fieldset></form>{message&&<p role="status" className="text-emerald-600">{message}</p>}
  </div>;
}
