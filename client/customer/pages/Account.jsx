import CancelOrder from "../src/components/CancelOrder.jsx";
import AddressBook from "../src/components/AddressBook.jsx";
import { useShopping } from "../src/lib/useShopping.js";
import StoreHeader from "../src/components/StoreHeader.jsx";
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { useCustomerAuth } from "../src/lib/useCustomerAuth.js";
import { customerRequest, saveCustomerProfile, logoutCustomer } from "../src/lib/customerAuth.js";
function money(order) { return new Intl.NumberFormat("en-US", { style: "currency", currency: order.currency || "USD" }).format(order.total); }
const menuItems = [
  ["Dashboard", "dashboard"],
  ["Orders", "box"],
  ["Addresses", "pin"],
  ["Cart", "cart"],
  ["Wishlist", "heart"],
  ["Account Details", "user"],
  ["Logout", "logout"],
];
const shell = "mx-auto w-[90%] max-w-[1200px]";
const panel = "rounded-xl border border-solid border-[#203d51] bg-[#061725]";
const action =
  "inline-flex items-center justify-center rounded-md border border-solid border-[#087b8c] bg-[#03212b] px-4 py-2 text-[12px] font-medium text-[#67e8eb] hover:bg-[#093542]";
function Icon({ name, className = "h-5 w-5" }) {
  const paths = {
    dashboard: "M3 11l9-8 9 8M5 10v12h14V10M10 22v-7h4v7",
    box: "M3 7l9-5 9 5v10l-9 5-9-5V7m0 0 9 5 9-5m-9 5v10",
    pin: "M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0",
    card: "M2 4h20v16H2zM2 9h20M6 15h4",
    heart:
      "M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8",
    user: "M20 21v-2a7 7 0 0 0-14 0v2M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0",
    bell: "M5 17h14l-2-3V8a5 5 0 0 0-10 0v6l-2 3m5 4h4",
    logout: "M10 3H3v18h7M8 12h14m-5-5 5 5-5 5",
    search: "M21 21l-5-5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0",
    cart: "M2 3h3l3 12h11l3-9H6M9 21h.01M19 21h.01",
    truck:
      "M1 4h14v13H1zM15 9h4l4 5v3h-8M8 19a2 2 0 1 1-4 0 2 2 0 0 1 4 0M21 19a2 2 0 1 1-4 0 2 2 0 0 1 4 0",
    menu: "M3 6h18M3 12h18M3 18h18",
    close: "M6 6l12 12M6 18 18 6",
    image: "M3 3h18v18H3zM3 17l6-6 4 4 3-3 5 5M16 7h.01",
  };
  return (
    <svg
      className={`${className} shrink-0`}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  );
}
function Status({ status }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border border-solid px-2 py-0.5 text-[10px] ${status === "Delivered" ? "border-[#235a42] bg-[#073623] text-[#69daa0]" : status === "Shipped" ? "border-[#215f7c] bg-[#06324b] text-[#63cafa]" : "border-[#63552a] bg-[#352b0b] text-[#e5c25f]"}`}
    >
      <span className="h-1 w-1 rounded-full bg-current" />
      {status}
    </span>
  );
}
export default function Account() {
  const { count: shoppingCount, saved: savedProducts } = useShopping();
  const [active, setActive] = useState("Dashboard");
  const { session } = useCustomerAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState({ name: session.customer.fullName || "", email: session.customer.email || "" });
  const [orders, setOrders] = useState([]);
  const [addresses, setAddresses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [busy, setBusy] = useState(false);
  const [reload, setReload] = useState(0);
  useEffect(() => {
    let cancelled = false;
    Promise.all([customerRequest("orders", { method: "GET" }), customerRequest("addresses", { method: "GET" })])
      .then(([data, addressData]) => {
        if (cancelled) return;
        setOrders(data.orders.map(order => ({ ...order, orderId: order.id, orderStatus: order.status, id: order.order_number || order.id,
          date: new Date(order.created_at).toLocaleDateString("en-US"),
          status: order.status === "cancelled" ? "cancelled" : order.fulfilment_status || order.status,
          total: Number(order.total_amount), items: (order.items || []).reduce((sum, item) => sum + Number(item.quantity), 0),
          lineItems: order.items || [], color: "blue" })));
        setAddresses(addressData.addresses);
      }).catch(error => { if (!cancelled) setLoadError(error.message); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [reload]);
  async function saveDetails(event) {
    event.preventDefault(); setBusy(true); setNotice("");
    try { await saveCustomerProfile({ fullName: profile.name }); setNotice("Account details saved."); }
    catch (error) { setNotice(error.message); } finally { setBusy(false); }
  }
  const [notice, setNotice] = useState("");
  const [selectedOrder, setSelectedOrder] = useState(null);
  const dialog = useRef(null);
  useEffect(() => {
    if (selectedOrder && !dialog.current.open) dialog.current.showModal();
  }, [selectedOrder]);
  async function selectSection(label) {
    setNotice("");
    if (label === "Logout") {
      setBusy(true);
      try { await logoutCustomer(); navigate("/login", { replace: true }); }
      catch (error) { setNotice(error.message); } finally { setBusy(false); }
      return;
    }
    setActive(label);
  }
  return (
    <div className="min-h-screen overflow-hidden bg-[#050e1b] text-[#f0f4fb] [font-family:Barlow,Arial,sans-serif] [line-height:1.5] [&_*]:box-border [&_a]:no-underline [&_button]:[font-family:inherit] [&_input]:[font-family:inherit] [&_button]:cursor-pointer [&_:focus-visible]:outline-2 [&_:focus-visible]:outline-offset-4 [&_:focus-visible]:outline-[#00e7e8]">
      <StoreHeader />
      <section className="border-0 border-y border-solid border-[#172d41] bg-[radial-gradient(ellipse_at_75%_45%,#15487355,transparent_50%),radial-gradient(ellipse_at_95%_90%,#86227935,transparent_45%),linear-gradient(110deg,#0c1122,#061526)]">
        <div className={`${shell} relative py-7 sm:py-9`}>
          <nav
            aria-label="Breadcrumb"
            className="mb-4 flex gap-3 text-[11px] text-[#9bb1c5]"
          >
            <Link to="/" className="text-[#aabed0]">
              Home
            </Link>
            <span aria-hidden="true">›</span>
            <span aria-current="page">My Account</span>
          </nav>
          <h1 className="m-0 text-[44px] font-bold leading-tight [font-family:'Barlow_Condensed',sans-serif] sm:text-[56px]">
            MY <span className="text-[#70e4ea]">ACCOUNT</span>
          </h1>
          <p className="m-0 mt-2 max-w-[360px] text-[13px] text-[#aebfd0]">
            Manage your orders, addresses, and account details all in one place.
          </p>
          <span className="pointer-events-none absolute right-5 top-10 hidden text-right text-[34px] leading-tight text-[#6cd4e066] [font-family:Caveat,cursive] lg:block">
            Good people.
            <br />
            Good vibes.
          </span>
        </div>
      </section>
      <div
        className={`${shell} grid items-start gap-6 py-7 md:grid-cols-[220px_minmax(0,1fr)] md:gap-7`}
      >
        <aside
          className={`${panel} overflow-hidden`}
          aria-label="Account navigation"
        >
          <div className="flex items-center gap-3 border-0 border-b border-solid border-[#20364a] p-4">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-solid border-[#8663a7] bg-[#191b35] text-[#bbadd5]">
              <Icon name="user" className="h-7 w-7" />
            </span>
            <div className="min-w-0">
              <span className="block text-[10px] text-[#9aafc4]">
                Welcome back,
              </span>
              <strong className="block truncate text-[13px] font-semibold">
                {session.customer.fullName || "Customer"}
              </strong>
              <span className="block truncate text-[10px] text-[#879bb2]">
                {profile.email}
              </span>
            </div>
          </div>
          <nav
            aria-label="Account sections"
            className="flex flex-wrap gap-1 p-2 md:flex-col"
          >
            {menuItems.map(([label, icon]) =>
              label === "Wishlist" || label === "Cart" ? (
                <Link
                  to={label === "Cart" ? "/cart" : "/wishlist"}
                  key={label}
                  className="flex items-center gap-3 rounded-md px-3 py-2.5 text-[12px] text-[#b1c3d7] hover:bg-[#0b2634]"
                >
                  <Icon name={icon} className="h-[17px] w-[17px]" />
                  {label}
                </Link>
              ) : (
                <button
                  type="button"
                  key={label}
                  disabled={busy}
                  onClick={() => selectSection(label)}
                  aria-pressed={active === label}
                  className={`flex items-center gap-3 rounded-md border-0 px-3 py-2.5 text-left text-[12px] ${active === label ? "bg-[#053340] text-[#4ce8ed] shadow-[inset_3px_0_0_#00e7e8]" : "bg-transparent text-[#b1c3d7] hover:bg-[#0b2634]"}`}
                >
                  <Icon name={icon} className="h-[17px] w-[17px]" />
                  {label}
                </button>
              ),
            )}
          </nav>
        </aside>
        <section className="min-w-0" aria-label={active}>
          <div
            className={`${panel} mb-5 bg-[radial-gradient(ellipse_at_100%_50%,#124b683b,transparent_60%)] p-5 sm:p-6`}
          >
            <h2 className="m-0 text-[25px] font-semibold [font-family:'Barlow_Condensed',sans-serif]">
              Welcome Back, {session.customer.fullName?.split(" ")[0] || "Customer"}!{" "}
              <span className="text-[20px]">👋</span>
            </h2>
            <p className="m-0 mt-1 text-[12px] text-[#9bb2c7]">
              Track your orders, manage your addresses, and explore your
              favorite products.
            </p>
          </div>
          {active === "Dashboard" && <div className="mb-5 grid grid-cols-2 gap-4"><Link to="/cart" className={`${panel} p-4 text-[#67e8eb]`}>Cart <strong className="block text-2xl">{shoppingCount}</strong><span className="text-xs">items</span></Link><Link to="/wishlist" className={`${panel} p-4 text-[#67e8eb]`}>Wishlist <strong className="block text-2xl">{savedProducts.length}</strong><span className="text-xs">saved products</span></Link></div>}
          {active === "Dashboard" || active === "Orders" ? (
            <div className={`${panel} overflow-hidden`}>
              <div className="flex items-center justify-between gap-4 border-0 border-b border-solid border-[#20364a] px-5 py-4">
                <h3 className="m-0 flex items-center gap-3 text-[18px] font-semibold [font-family:'Barlow_Condensed',sans-serif]">
                  <Icon name="box" className="h-5 w-5 text-[#b477de]" />
                  {active === "Dashboard" ? "Recent Orders" : "Your Orders"}
                </h3>
                {active === "Dashboard" && (
                  <button
                    type="button"
                    className="border-0 bg-transparent p-0 text-[11px] text-[#36dfe4]"
                    onClick={() => setActive("Orders")}
                  >
                    View All Orders →
                  </button>
                )}
              </div>
              {loading && <p role="status" className="p-5">Loading your orders...</p>}
              {loadError && <div className="p-5"><p role="alert">{loadError}</p><button className={action} onClick={() => { setLoading(true); setLoadError(""); setReload(value => value + 1); }}>Retry</button></div>}
              {!loading && !loadError && orders.length === 0 && <p className="p-5 text-sm text-[#a8c1d5]">You have no orders yet. <Link to="/collections" className="text-[#00e7e8]">Explore the shop</Link></p>}
              {(active === "Dashboard" ? orders.slice(0, 5) : orders).map((order) => (
                <article
                  key={order.id}
                  className="grid grid-cols-[44px_minmax(0,1fr)_auto] items-center gap-3 border-0 border-b border-solid border-[#1b3043] px-5 py-4 last:border-b-0 lg:grid-cols-[44px_minmax(100px,1fr)_95px_95px_70px_auto] sm:gap-4"
                >
                  <div
                    className={`flex h-[50px] w-11 items-center justify-center rounded border border-solid border-[#314c65] ${order.color === "blue" ? "bg-[#18374c]" : order.color === "red" ? "bg-[#41202b]" : "bg-[#342645]"}`}
                  >
                    <Icon name="image" className="h-5 w-5 text-[#8ca5bf]" />
                  </div>
                  <div>
                    <h4 className="m-0 text-[12px] font-semibold">
                      Order #{order.id}
                    </h4>
                    <p className="m-0 mt-0.5 text-[10px] text-[#809bb3]">
                      {order.items} items
                    </p>
                    <span className="text-[10px] text-[#93aabd] lg:hidden">
                      {order.date}
                    </span>
                  </div>
                  <span className="hidden text-[10px] text-[#9ab0c5] lg:block">
                    {order.date}
                  </span>
                  <div className="col-start-2 lg:col-auto">
                    <Status status={order.status} />
                  </div>
                  <strong className="col-start-3 row-start-1 text-[12px] font-medium lg:col-auto lg:row-auto">
                    {money(order)}
                  </strong>
                  <button
                    type="button"
                    className={`${action} col-start-3 px-3 py-1.5 text-[10px] lg:col-auto`}
                    onClick={() => setSelectedOrder(order)}
                    aria-label={`View order ${order.id}`}
                  >
                    View Order
                  </button>
                </article>
              ))}
            </div>
          ) : active === "Account Details" ? (
            <form
              className={`${panel} p-6`}
              onSubmit={saveDetails}
            >
              <h3 className="m-0 mb-5 text-xl font-semibold [font-family:'Barlow_Condensed',sans-serif]">
                Account details
              </h3>
              {[
                ["Name", "name", "text"],
                ["Email", "email", "email"],
              ].map(([label, key, type]) => (
                <label
                  key={key}
                  className="mb-4 flex flex-col gap-2 text-[12px] text-[#a8c1d5]"
                >
                  {label}
                  <input
                    type={type}
                    readOnly={key === "email"}
                    required
                    maxLength={key === "name" ? 120 : 254}
                    autoComplete={key}
                    value={profile[key]}
                    onChange={(event) =>
                      setProfile({ ...profile, [key]: event.target.value })
                    }
                    className="w-full rounded-md border border-solid border-[#30495f] bg-[#03101d] px-3 py-2.5 text-[14px] text-white"
                  />
                </label>
              ))}
              <p className="text-xs text-[#a8c1d5]">Your sign-in email is verified. Contact support to change it.</p>
              <button type="submit" disabled={busy} className={action}>
                Save changes
              </button>
            </form>
          ) : active === "Addresses" ? (
            <AddressBook addresses={addresses} onChange={setAddresses} loading={loading} loadError={loadError} />
          ) : null}
          <p role="status" className="m-0 mt-4 text-[12px] text-[#8cdae3]">
            {notice}
          </p>
          <p className="m-0 mt-6 text-[11px] text-[#6988a4]">
            Need a hand?{" "}
            <Link to="/contact" className="text-[#8ac9d6] hover:text-[#00e7e8]">
              Our team is here for you.
            </Link>
          </p>
        </section>
      </div>
      <dialog
        ref={dialog}
        onClose={() => setSelectedOrder(null)}
        aria-labelledby="account-order-title"
        onClick={(event) => {
          if (event.target === dialog.current) dialog.current.close();
        }}
        className="w-[90%] max-w-[440px] rounded-xl border border-solid border-[#2b6176] bg-[#081b2a] p-6 text-white [font-family:Barlow,Arial,sans-serif] backdrop:bg-[#010914cc]"
      >
        {selectedOrder && (
          <>
            <button
              type="button"
              aria-label="Close order"
              onClick={() => dialog.current.close()}
              className="absolute right-4 top-4 flex cursor-pointer border-0 bg-transparent p-0 text-[#c0d3e2]"
            >
              <Icon name="close" />
            </button>
            <h2
              id="account-order-title"
              className="m-0 mb-5 text-[25px] font-semibold [font-family:'Barlow_Condensed',sans-serif]"
            >
              Order #{selectedOrder.id}
            </h2>
            <Status status={selectedOrder.status} />
            <CancelOrder key={selectedOrder.orderId} order={selectedOrder} onCancelled={updated => {
              setSelectedOrder(previous => ({ ...previous, ...updated, orderId: updated.id, id: updated.order_number, orderStatus: updated.status }));
              setReload(value => value + 1);
            }} />
            <dl className="my-5 text-[13px] text-[#adc4d6]">
              {[
                ["Placed", selectedOrder.date],
                ["Items", selectedOrder.items],
                ["Total", money(selectedOrder)],
              ].map(([label, value]) => (
                <div key={label} className="mb-3 flex justify-between">
                  <dt>{label}</dt>
                  <dd className="m-0 text-white">{value}</dd>
                </div>
              ))}
            </dl>
            <p className="m-0 text-[12px] text-[#7898b3]">
              Payment: {selectedOrder.payment_status}.
            </p>
            <Link to="/contact" className={`${action} mt-5`}>
              Need help with an order?
            </Link>
          </>
        )}
      </dialog>
    </div>
  );
}

