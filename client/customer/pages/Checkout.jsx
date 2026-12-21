import { pickupOnly } from "../../shared/commercePhase";
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import StoreHeader from "../src/components/StoreHeader.jsx";
import { useCustomerAuth } from "../src/lib/useCustomerAuth.js";
import { customerRequest } from "../src/lib/customerAuth.js";
import { useShopping } from "../src/lib/useShopping.js";
import { syncShopping } from "../src/lib/shoppingStore.js";
import { placeCodOrder } from "../src/lib/codOrders.js";
import states from "../src/lib/usStates.json";

const field = "w-full rounded-lg border border-solid border-[#30495f] bg-[#071321] px-3 py-3 text-sm text-white outline-none focus:border-[#57dfd8]";
const panel = "rounded-2xl border border-solid border-[#21374b] bg-[#0b1928] p-5 sm:p-7";
const money = value => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(value);
export default function Checkout() {
  const [params] = useSearchParams();
  const requestedDelivery = params.get("delivery");
  const [delivery,setDelivery]=useState(pickupOnly ? "pickup" : "home");
  const pickup = delivery === "pickup";
  const pickupZip = params.get("zip") || "";
  const { session } = useCustomerAuth();
  const { cart, items, loading: shoppingLoading, error: shoppingError } = useShopping();
  const navigate = useNavigate();
  const [address, setAddress] = useState({ fullName: session.customer.fullName || "", phone: session.customer.phone || "", address1: "", address2: "", city: "", state: "", zipCode: "", country: "US" });
  const [addresses, setAddresses] = useState([]);
  const [selected, setSelected] = useState("");
  const [saveAddress, setSaveAddress] = useState(false);
  const [config, setConfig] = useState(null);
  const [quote, setQuote] = useState(null);
  const [coupon, setCoupon] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState("");
  const [giftMessage, setGiftMessage] = useState("");
  const [consents,setConsents]=useState({ageConfirmed:false,termsAccepted:false,privacyAcknowledged:false});
  const allConsents=Object.values(consents).every(Boolean);
  const [error, setError] = useState("");
  const [quoteError, setQuoteError] = useState("");
  const [quoting, setQuoting] = useState(false);
  const [busy, setBusy] = useState(false);
  const [retry, setRetry] = useState(0);
  const [revision, setRevision] = useState(0);
  const [recoveryBlocked, setRecoveryBlocked] = useState(() => {
    try { return Boolean(sessionStorage.getItem("laylas_pending_cod_cart")); } catch { return false; }
  });
  const submitting = useRef(false);
  const codAvailable = config?.paymentMethods?.some(method => method.id === "cod");
  const checkoutKey = JSON.stringify([cart?.id, cart?.items, address.state, address.phone, address.zipCode, delivery, appliedCoupon, revision]);
  const currentQuote = quote?.checkoutKey === checkoutKey ? quote : null;
  useEffect(() => {
    setAddress(current => ({
      ...current,
      fullName: current.fullName || session.customer.fullName || "",
      phone: current.phone || session.customer.phone || "",
    }));
  }, [session.customer.fullName, session.customer.phone]);
  useEffect(() => {
    let pendingCart;
    try { pendingCart = sessionStorage.getItem("laylas_pending_cod_cart"); } catch { /* Storage may be unavailable. */ }
    if (!pendingCart) return;
    let cancelled = false;
    customerRequest(`/orders/cart/${encodeURIComponent(pendingCart)}`, { method: "GET" }).then(data => {
      if (!cancelled) {
        try { sessionStorage.removeItem("laylas_pending_cod_cart"); } catch { /* Optional recovery storage. */ }
        navigate(`/orders/${encodeURIComponent(data.order.order_number)}`, { replace: true });
        syncShopping().catch(() => {});
      }
    }).catch(err => {
      if (err.status === 404) { if (!cancelled) setRecoveryBlocked(false); try { sessionStorage.removeItem("laylas_pending_cod_cart"); } catch { /* Optional storage. */ } }
      else if (!cancelled) setError("Unable to check your previous order. Please retry before placing another order.");
    });
    return () => { cancelled = true; };
  }, [navigate, retry]);
  useEffect(() => {
    let cancelled = false;
    Promise.all([customerRequest("addresses", { method: "GET" }), customerRequest("/orders/checkout-config", { method: "GET" })]).then(([data, options]) => {
      if (cancelled) return;
      setAddresses(data.addresses); setConfig(options); setError("");
      setDelivery(previous => { if (pickupOnly) return 'pickup'; const preferred=['home','pickup','local'].includes(requestedDelivery)?requestedDelivery:previous; return options[preferred==='home'?'homeEnabled':preferred==='pickup'?'pickupEnabled':'localEnabled'] ? preferred : options.homeEnabled ? 'home' : options.pickupEnabled ? 'pickup' : options.localEnabled ? 'local' : 'home'; });
      const defaultAddress = data.addresses.find(item => item.isDefault);
      if (defaultAddress) { setSelected(defaultAddress.id); setAddress({ ...defaultAddress, zipCode: defaultAddress.zipCode || defaultAddress.pincode }); }
    }).catch(err => { if (!cancelled) setError(err.message); });
    return () => { cancelled = true; };
  }, [retry, requestedDelivery]);
  const cartVersion = JSON.stringify(cart?.items || []);
  useEffect(() => {
    let cancelled = false;
    // Clear stale data before starting the new network request.

    if (!cart?.id || !items.length || (!pickup && !address.state) || !config?.taxReady) return;

    const params = new URLSearchParams({ cartId: cart.id, state: pickup ? config?.pickupAddress?.state || "OH" : address.state, phone: address.phone, couponCode: appliedCoupon, delivery, zipCode: address.zipCode });
    const timer = setTimeout(() => {
      setQuoting(true); setQuote(null); setQuoteError("");
      customerRequest(`/orders/quote?${params}`, { method: "GET" }).then(data => { if (!cancelled) setQuote({ ...data, checkoutKey }); })
        .catch(err => { if (!cancelled) setQuoteError(err.message); }).finally(() => { if (!cancelled) setQuoting(false); });
    }, 250);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [cart?.id, cartVersion, address.state, address.phone, appliedCoupon, config?.taxReady, revision, items.length, pickup, pickupZip, checkoutKey, delivery, address.zipCode, config?.pickupAddress?.state]);
  async function placeOrder(event) {
    event.preventDefault();
    if (!allConsents || recoveryBlocked || submitting.current || !currentQuote || quoting || !codAvailable) return;
    submitting.current = true; setBusy(true); setError("");
    const cartId = cart.id;
    const complete = data => {
      try { sessionStorage.removeItem("laylas_pending_cod_cart"); } catch { /* Optional recovery storage. */ }
      navigate(`/orders/${encodeURIComponent(data.order.order_number)}`, { replace: true });
      syncShopping().catch(() => {});
    };
    let attempted = false;
    try {
      if (!pickup && saveAddress && !selected) {
        const saved = await customerRequest("addresses", { method: "POST", body: address });
        setAddresses(previous => [...previous, saved.address]); setSelected(saved.address.id);
      }
      try { sessionStorage.setItem("laylas_pending_cod_cart", cartId); } catch { /* Same-tab retries still work. */ }
      attempted = true;
      complete(await placeCodOrder({
        cartId, paymentMethod: "cod", delivery, shippingAddress: address, ...consents,
        expectedTotal: currentQuote.totals.total, couponCode: appliedCoupon || null, giftMessage,
      }));
    } catch (err) {
      if (attempted && err.status && err.status < 500) {
        try { sessionStorage.removeItem("laylas_pending_cod_cart"); } catch { /* Optional recovery storage. */ }
      }
      setError(err.message); setRevision(value => value + 1);
    } finally { submitting.current = false; setBusy(false); }
  }
  function chooseAddress(id) {
    setSelected(id);
    const found = addresses.find(item => item.id === id);
    setAddress(found ? { ...found, zipCode: found.zipCode || found.pincode } : { fullName: session.customer.fullName || "", phone: session.customer.phone || "", address1: "", address2: "", city: "", state: "", zipCode: "", country: "US" });
  }
  return <div className="min-h-screen bg-[#050e1b] text-white [font-family:Barlow,Arial,sans-serif] [&_*]:box-border"><StoreHeader /><div className="mx-auto w-[90%] max-w-[1180px] py-10">
    <div className="mb-5 rounded-xl border border-solid border-[#2d5260] bg-[#0d2634] p-4 text-sm text-[#c4d4e1]">{pickupOnly ? "Store pickup is available at Layla's Smoke Shop. Prepaid payment is not available right now; pay at pickup." : pickup ? "Store pickup: place your order now and pay when collecting it." : "Cash on delivery: place your order now and pay cash when it arrives."}</div>
    {pickupOnly && <p className="mb-4 rounded-xl border border-solid border-[#263d54] bg-[#0a1728] p-4 text-sm leading-6 text-[#c4d4e1]">Pickup location: 2498 Summit St, Columbus, OH 43202. We’ll use the contact details below for your order updates.</p>}
    {!pickupOnly && params.get("delivery") === "pickup" && !config?.pickupEnabled && <p role="status" className="text-sm text-[#e6c67a]">Pickup is unavailable. Please enter a home delivery address.</p>}
    {recoveryBlocked && <p role="status" className="text-sm text-[#9bb3c9]">Checking your previous order before allowing another submission...</p>}
    <Link to="/cart" className="text-sm text-[#78ece8]">&larr; Back to cart</Link><h1 className="mb-2 text-4xl font-semibold">Checkout</h1>{!pickupOnly && delivery==='local' && <p className="text-sm text-[#9bb3c9]">Local delivery: Ohio ZIP codes {config?.localZips?.join(', ')}. Enter your delivery address below.</p>}{!pickupOnly && <label className="my-4 flex flex-col items-start gap-2 sm:flex-row sm:items-center">Delivery method<select value={delivery} disabled={busy} onChange={e=>{setDelivery(e.target.value);setQuote(null);}} className="w-full min-w-0 rounded border border-[#30495f] bg-[#081b2a] p-3 sm:w-auto">{config?.homeEnabled !== false && <option value="home">Home shipping</option>}{config?.pickupEnabled && <option value="pickup">Store pickup</option>}{config?.localEnabled && <option value="local">Local delivery</option>}</select></label>}{config?.ageRequired && <p className="text-sm text-[#e6c67a]">Staff-approved age verification ({config.minimumAge}+) is required before ordering. Contact the store to complete verification.</p>}{pickup && !pickupOnly && <p className="text-sm">Pickup: {config?.pickupAddress?.address1}, {config?.pickupAddress?.city}, {config?.pickupAddress?.state} {config?.pickupAddress?.zipCode}. {config?.pickupInstructions}</p>}<p className="mb-8 text-sm text-[#9bb3c9]">{pickup ? "Pickup contact, order review, and confirmation." : "Delivery details, order review, and confirmation."}</p>
    {(error || shoppingError) && <div role="alert" className="mb-5 rounded-xl bg-[#381d2a] p-4 text-sm text-[#ffb2c1]">{error || shoppingError} <button type="button" onClick={() => { setRetry(value => value + 1); syncShopping().catch(() => {}); }} className="ml-3 border-0 bg-transparent text-white underline">Retry</button></div>}
    {shoppingLoading ? <p role="status">Loading your cart...</p> : !items.length ? <div className={panel}><p>Your cart is empty.</p><Link to="/collections/all" className="text-[#78ece8]">Continue shopping</Link></div> : <form onSubmit={placeOrder} aria-busy={busy} className="grid items-start gap-6 lg:grid-cols-[1fr_390px]">
      <div className="space-y-6"><section className={panel}><h2 className="mt-0 text-xl">Contact</h2><p className="mb-1 text-sm text-white">{session.customer.fullName || address.fullName || "Your account"}</p><p className="m-0 text-sm text-[#9bb3c9]">Order updates will be sent to {session.customer.email}</p></section>
        <section className={panel}><h2 className="mt-0 text-xl">{pickup ? "Store pickup contact" : "US delivery address"}</h2>
          {pickup && <p className="text-sm text-[#9bb3c9]">Collect your order at the store location shown above.</p>}
          {!pickup && addresses.length > 0 && <label className="mb-5 block text-sm text-[#9bb3c9]">Saved address<select disabled={busy} value={selected} onChange={event => chooseAddress(event.target.value)} className={`${field} mt-2`}><option value="">Use a new address</option>{addresses.map(item => <option key={item.id} value={item.id}>{item.label || item.fullName} - {item.address1}{item.isDefault ? " (Default)" : ""}</option>)}</select></label>}
          <fieldset disabled={busy} className="m-0 grid min-w-0 gap-4 border-0 p-0 sm:grid-cols-2">
            {[["Full name", "fullName", "name", true], ["Phone number", "phone", "tel", true], ["Street address", "address1", "address-line1", true], ["Apartment / suite (optional)", "address2", "address-line2", false], ["City", "city", "address-level2", true]].filter(([, key]) => !pickup || ["fullName", "phone"].includes(key)).map(([label, key, autocomplete, required]) => <label key={key} className="text-xs text-[#9bb3c9]">{label}<input name={key} type={key === "phone" ? "tel" : "text"} autoComplete={`shipping ${autocomplete}`} maxLength={key === "phone" ? 30 : 200} required={required} value={address[key]} onChange={event => setAddress({ ...address, [key]: event.target.value })} className={`${field} mt-2`} /></label>)}
            {!pickup && <><label className="text-xs text-[#9bb3c9]">State / territory<select required autoComplete="shipping address-level1" value={address.state} onChange={event => setAddress({ ...address, state: event.target.value })} className={`${field} mt-2`}><option value="">Select state</option>{states.map(([code, name]) => <option key={code} value={code}>{name} ({code})</option>)}</select></label>
            <label className="text-xs text-[#9bb3c9]">ZIP code<input required autoComplete="shipping postal-code" pattern="[0-9]{5}(-[0-9]{4})?" maxLength={10} placeholder="43215 or 43215-1234" value={address.zipCode} onChange={event => setAddress({ ...address, zipCode: event.target.value })} className={`${field} mt-2`} /></label>
            <label className="text-xs text-[#9bb3c9]">Country<input readOnly value="United States" className={`${field} mt-2`} /></label></>}
          </fieldset>
          {!pickup && !selected && <label className="mt-5 flex items-center gap-2 text-sm text-[#9bb3c9]"><input disabled={busy} type="checkbox" checked={saveAddress} onChange={event => setSaveAddress(event.target.checked)} />Save address to my account</label>}
        </section>
        <section className={panel}><h2 className="mt-0 text-xl">Payment</h2><label className="flex items-center gap-3 text-sm"><input type="radio" name="paymentMethod" value="cod" checked readOnly disabled={!codAvailable} />{pickupOnly ? "Pay at pickup" : pickup ? "Pay at pickup" : "Cash on delivery"}</label><p className="text-sm text-[#9bb3c9]">{pickup ? "Pay the order total at the store when you collect it. Prepaid payment is not available right now." : "Pay the order total in cash when your order is delivered."}</p></section>
        <section className={panel}><label className="text-sm text-[#9bb3c9]">Order note (optional)<textarea disabled={busy} maxLength={500} rows={3} value={giftMessage} onChange={event => setGiftMessage(event.target.value)} className={`${field} mt-2`} /></label></section>
      </div>
      <aside className={`${panel} lg:sticky lg:top-6`}><h2 className="mt-0 text-xl">Order summary</h2><div className="space-y-4">{items.map(item => <div key={item.key} className="flex items-center gap-3">{item.image && <img src={item.image} alt={item.name} className="h-12 w-12 rounded object-contain" />}<div className="min-w-0 flex-1 text-sm">{item.name}{item.detail && <small className="block text-[#9bb3c9]">{item.detail}</small>}<small className="block text-[#9bb3c9]">Qty {item.quantity}</small></div><span className="text-sm">{money(item.price * item.quantity)}</span></div>)}</div>
        <div className="my-5 flex gap-2"><input aria-label="Coupon code" placeholder="Coupon code" value={coupon} onChange={event => setCoupon(event.target.value)} disabled={busy} className={field} /><button type="button" disabled={busy || quoting} onClick={() => { setAppliedCoupon(coupon.trim()); setRevision(value => value + 1); }} className="rounded-lg border border-solid border-[#30495f] bg-transparent px-4 text-[#78ece8]">Apply</button></div>
        {appliedCoupon && <button type="button" disabled={busy} onClick={() => { setCoupon(""); setAppliedCoupon(""); }} className="mb-4 border-0 bg-transparent text-xs text-[#78ece8]">Remove coupon</button>}
        {!config ? <p role="status" className="text-sm text-[#9bb3c9]">Loading checkout options...</p> : (!config.taxReady || !codAvailable) ? <p role="alert" className="text-sm text-[#ffb2c1]">{config.message}</p> : !pickup && !address.state ? <p className="text-sm text-[#9bb3c9]">Select your state to calculate totals.</p> : quoting ? <p role="status" className="text-sm text-[#9bb3c9]">Calculating totals...</p> : null}
        {quoteError && <p role="alert" className="text-sm text-[#ffb2c1]">{quoteError} <button type="button" onClick={() => setRevision(value => value + 1)} className="border-0 bg-transparent text-white underline">Recalculate</button></p>}
        {currentQuote && <dl className="space-y-3 border-0 border-t border-solid border-[#21374b] pt-5 text-sm">{[["Subtotal",currentQuote.totals.subtotal],["Discount",-currentQuote.totals.discountAmount],[pickup ? "Pickup (free)" : "Shipping",currentQuote.totals.shippingAmount],...(currentQuote.totals.exciseAmount > 0 ? [["Tobacco and vape tax",currentQuote.totals.exciseAmount]] : []),[currentQuote.totals.taxLabel,currentQuote.totals.taxAmount],[pickup ? "Total due at pickup" : "Total due on delivery",currentQuote.totals.total]].map(([label,value]) => <div key={label} className="flex justify-between gap-4"><dt className="text-[#9bb3c9]">{label}</dt><dd className="m-0 font-semibold">{money(value)}</dd></div>)}</dl>}
        <fieldset disabled={busy} className="mt-5 space-y-3 rounded-lg border border-[#30495f] p-4 text-sm text-[#c4d4e1]">
          <legend className="px-1">Required confirmations</legend>
          <label className="flex items-start gap-3"><input type="checkbox" required checked={consents.ageConfirmed} onChange={event=>setConsents({...consents,ageConfirmed:event.target.checked})} className="mt-1 shrink-0 accent-[#57dfd8]"/><span>I confirm that I am 18+ and am making this purchase.</span></label>
          <label className="flex items-start gap-3"><input type="checkbox" required checked={consents.termsAccepted} onChange={event=>setConsents({...consents,termsAccepted:event.target.checked})} className="mt-1 shrink-0 accent-[#57dfd8]"/><span>I agree to the <Link target="_blank" rel="noopener noreferrer" to="/policies/terms-of-service" className="text-[#78ece8] underline">Terms of Service</Link>.</span></label>
          <label className="flex items-start gap-3"><input type="checkbox" required checked={consents.privacyAcknowledged} onChange={event=>setConsents({...consents,privacyAcknowledged:event.target.checked})} className="mt-1 shrink-0 accent-[#57dfd8]"/><span>I acknowledge the <Link target="_blank" rel="noopener noreferrer" to="/policies/privacy-policy" className="text-[#78ece8] underline">Privacy Policy</Link>.</span></label>
          <p className="text-xs text-[#9bb3c9]">Tobacco and vape purchases require age 21+ and applicable verification. These declarations do not replace identity checks.</p>
        </fieldset>
        <button type="submit" disabled={!allConsents || recoveryBlocked || busy || quoting || !currentQuote || !config?.taxReady || !codAvailable} className="mt-5 w-full rounded-lg border-0 bg-[#57dfd8] px-5 py-3 font-semibold text-[#05232d] disabled:cursor-not-allowed disabled:opacity-40">{busy ? "Placing order..." : pickupOnly ? "Place pickup order" : pickup ? "Place pickup order" : "Place COD order"}</button>
      </aside>
    </form>}
  </div></div>;
}
