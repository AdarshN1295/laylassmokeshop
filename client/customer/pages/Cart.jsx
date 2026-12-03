import { useShopping } from "../src/lib/useShopping.js";
import { addCart, changeCart } from "../src/lib/shoppingStore.js";
import StoreHeader from "../src/components/StoreHeader.jsx";
import { useState } from "react";
import { Link } from "react-router-dom";

const container = "mx-auto w-[90%] max-w-[1180px]";
const money = (value) => `$${value.toFixed(2)}`;
function Icon({ name, className = "h-5 w-5" }) {
  const paths = {
    arrow: "M4 12h16m-6-6 6 6-6 6",
    close: "M6 6l12 12M6 18 18 6",
    cart: "M2 3h3l3 12h11l3-9H6M9 21h.01M19 21h.01",
    menu: "M3 6h18M3 12h18M3 18h18",
    image: "M3 3h18v18H3zM3 17l6-6 4 4 3-3 5 5M16 7h.01",
    truck:
      "M1 4h14v13H1zM15 9h4l4 5v3h-8M8 19a2 2 0 1 1-4 0 2 2 0 0 1 4 0M21 19a2 2 0 1 1-4 0 2 2 0 0 1 4 0",
    shield: "M12 2l9 4v6c0 5-9 10-9 10S3 17 3 12V6l9-4m-4 10 3 3 5-6",
    heart:
      "M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8",
    lock: "M5 10h14v12H5zM8 10V6a4 4 0 0 1 8 0v4M12 15v3",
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
export default function Cart() {
  const { items, loading, busy, error } = useShopping();
  const [previousItems, setPreviousItems] = useState(null);
  const [notice, setNotice] = useState("");
  const count = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0,
  );
  const shippingRemaining = Math.max(0, 75 - subtotal);
  function updateQuantity(key, value) {
    const item = items.find(item => item.key === key);
    changeCart(item.id, Math.max(1, Math.trunc(Number(value)) || 1), item.variant_id || 0);
  }
  async function remove(key) {
    const item = items.find(item => item.key === key);
    try { await changeCart(item.id, 0, item.variant_id || 0); setPreviousItems(item); setNotice("Item removed from your cart."); }
    catch (error) { setNotice(error.message); }
  }
  return (
    <div className="flex min-h-screen flex-col overflow-hidden bg-[#060d18] text-[#f4f6fa] [font-family:Barlow,Arial,sans-serif] [line-height:1.5] [&_*]:box-border [&_a]:no-underline [&_button]:[font-family:inherit] [&_input]:[font-family:inherit] [&_button:not(:disabled)]:cursor-pointer [&_:focus-visible]:outline-2 [&_:focus-visible]:outline-offset-4 [&_:focus-visible]:outline-[#00e7e8]">
      <StoreHeader />
      {loading && <p role="status" className="px-[5%] text-sm">Loading your cart...</p>}
      {error && <p role="alert" className="px-[5%] text-sm text-red-300">{error}</p>}
      <section className="border-0 border-y border-solid border-[#172436] bg-[radial-gradient(ellipse_at_10%_0%,#30244855,transparent_65%),linear-gradient(110deg,#0b1324,#061723)]">
        <div className={`${container} py-8 sm:py-10`}>
          <nav
            aria-label="Breadcrumb"
            className="mb-6 flex items-center gap-3 text-[12px] text-[#8fa5bc]"
          >
            <Link to="/" className="text-[#a8bed0] hover:text-[#00e7e8]">
              Home
            </Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">Cart</span>
          </nav>
          <p className="m-0 mb-2 text-[11px] font-semibold tracking-[2px] text-[#00e7e8]">
            YOUR PICKS. ALL IN ONE PLACE.
          </p>
          <h1 className="m-0 text-[48px] font-bold leading-[1.05] [font-family:'Barlow_Condensed',sans-serif] sm:text-[64px]">
            Your <span className="text-[#75e7ec]">cart.</span>
          </h1>
          <p className="m-0 mt-3 text-[15px] text-[#aebdd0]">
            A few good finds, ready for your next moment.
          </p>
        </div>
      </section>
      <section
        className={`${container} flex-1 py-8 sm:py-10`}
        aria-label="Shopping cart"
      >
        {items.length ? (
          <div className="grid items-start gap-7 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-9">
            <div className="min-w-0">
              <div className="mb-5 flex items-center justify-between gap-4">
                <h2 className="m-0 text-[22px] font-semibold [font-family:'Barlow_Condensed',sans-serif]">
                  Your items{" "}
                  <span className="ml-2 text-[13px] font-normal text-[#7898af]">
                    ({count})
                  </span>
                </h2>
                <Link
                  to="/collections"
                  className="inline-flex items-center gap-2 text-[12px] font-medium text-[#6de7e9]"
                >
                  Keep exploring
                  <Icon name="arrow" className="h-4 w-4" />
                </Link>
              </div>
              <div className="overflow-hidden rounded-xl border border-solid border-[#28394d] bg-[#0a1523]">
                {items.map((item) => (
                  <article
                    key={item.key}
                    className="relative flex gap-4 border-0 border-b border-solid border-[#223348] p-4 last:border-b-0 sm:gap-5 sm:p-5"
                  >
                    <Link
                      to={`/product/${item.id}`}
                      aria-label={`View ${item.name}`}
                      className="flex h-[92px] w-[78px] shrink-0 items-center justify-center overflow-hidden rounded-lg border border-solid border-[#263b50] bg-[radial-gradient(ellipse_at_50%_80%,#20364c88,transparent_75%),linear-gradient(135deg,#0e1b2b,#111525)] sm:h-[112px] sm:w-[100px]"
                    >
                      {item.image ? (
                        <img
                          src={item.image}
                          alt={item.name}
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <Icon name="image" className="h-7 w-7 text-[#5f8099]" />
                      )}
                    </Link>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="m-0 text-[14px] font-semibold leading-snug">
                            <Link
                              to={`/product/${item.id}`}
                              className="text-[#eaf0f8] hover:text-[#74e9eb]"
                            >
                              {item.name}
                            </Link>
                          </h3>
                          <p className="m-0 mt-1 text-[11px] text-[#8ba0b7]">
                            {item.detail}
                          </p>
                        </div>
                        <button
                          type="button"
                          aria-label={`Remove ${item.name} from cart`}
                          onClick={() => remove(item.key)}
                          className="flex shrink-0 rounded border-0 bg-transparent p-0 text-[#708aa2] hover:text-[#77edef]"
                        >
                          <Icon name="close" className="h-4 w-4" />
                        </button>
                      </div>
                      <p className="m-0 mt-2 text-[11px] text-[#8caac0]">
                        {money(item.price)} each
                      </p>
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                        <div className="flex min-h-11 overflow-hidden rounded-md border border-solid border-[#30465c] bg-[#04111e]">
                          <button
                            type="button"
                            aria-label={`Decrease quantity for ${item.name}`}
                            disabled={busy || item.quantity === 1}
                            onClick={() =>
                              updateQuantity(item.key, item.quantity - 1)
                            }
                            className="w-8 border-0 bg-transparent text-[17px] text-[#bcd6e4] disabled:cursor-not-allowed disabled:opacity-30"
                          >
                            −
                          </button>
                          <input
                            type="number"
                            min="1"
                            max={Number.isFinite(item.stock) ? item.stock : undefined}
                              disabled={busy}
                            aria-label={`Quantity for ${item.name}`}
                            value={item.quantity}
                            onChange={(event) =>
                              updateQuantity(item.key, event.target.value)
                            }
                            className="w-10 border-0 bg-transparent p-0 text-center text-[12px] text-white [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                          />
                          <button
                            type="button"
                            aria-label={`Increase quantity for ${item.name}`}
                            disabled={busy || item.quantity >= item.stock}
                            onClick={() =>
                              updateQuantity(item.key, item.quantity + 1)
                            }
                            className="w-8 border-0 bg-transparent text-[17px] text-[#bcd6e4] disabled:cursor-not-allowed disabled:opacity-30"
                          >
                            +
                          </button>
                        </div>
                        <strong className="text-[17px] font-semibold text-[#68e5e7]">
                          {money(item.price * item.quantity)}
                        </strong>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
              <div className="mt-5 flex items-start gap-3 rounded-lg border border-solid border-[#224052] bg-[#071c28] p-4">
                <Icon name="truck" className="mt-0.5 h-5 w-5 text-[#59dce5]" />
                <div className="min-w-0 flex-1">
                  <p className="m-0 text-[12px] text-[#a9d0dc]">
                    {shippingRemaining > 0 ? (
                      <>
                        Add{" "}
                        <strong className="text-[#77e7e8]">
                          {money(shippingRemaining)}
                        </strong>{" "}
                        more to reach the $75 free-shipping threshold.
                      </>
                    ) : (
                      "You’ve reached the $75 free-shipping threshold."
                    )}
                  </p>
                  <div
                    className="mt-3 h-1 overflow-hidden rounded-full bg-[#193043]"
                    role="progressbar"
                    aria-label="Progress toward free shipping"
                    aria-valuenow={Math.min(subtotal, 75)}
                    aria-valuemin={0}
                    aria-valuemax={75}
                  >
                    <div
                      className="h-full rounded-full bg-[#37d5d9]"
                      style={{
                        width: `${Math.min((subtotal / 75) * 100, 100)}%`,
                      }}
                    />
                  </div>
                  <p className="m-0 mt-2 text-[10px] text-[#67879e]">
                    Shipping eligibility and charges are confirmed at checkout.
                  </p>
                </div>
              </div>
            </div>
            <aside
              className="rounded-xl border border-solid border-[#2a4055] bg-[#0a1826] p-6 lg:sticky lg:top-6"
              aria-label="Order summary"
            >
              <h2 className="m-0 text-[25px] font-semibold [font-family:'Barlow_Condensed',sans-serif]">
                Order summary
              </h2>
              <p className="m-0 mt-1 text-[11px] text-[#7c99af]">
                {count} {count === 1 ? "item" : "items"} in your cart
              </p>
              <dl className="my-6 space-y-4 text-[13px]">
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-[#9fb4c7]">Subtotal</dt>
                  <dd
                    className="m-0 text-[#e7edf5]"
                    data-testid="cart-subtotal"
                  >
                    {money(subtotal)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-[#9fb4c7]">Shipping</dt>
                  <dd className="m-0 text-[11px] text-[#8da6ba]">
                    Calculated at checkout
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-[#9fb4c7]">Taxes</dt>
                  <dd className="m-0 text-[11px] text-[#8da6ba]">
                    Calculated at checkout
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3 border-0 border-t border-solid border-[#273f53] pt-5">
                  <dt className="font-medium text-[#dbe6f1]">
                    Estimated total
                  </dt>
                  <dd className="m-0 text-[23px] font-semibold text-[#66e4e7]">
                    {money(subtotal)}
                  </dd>
                </div>
              </dl>
              <Link to="/checkout" className="mt-5 flex w-full items-center justify-center rounded-lg bg-[#00e7e8] px-5 py-3 text-sm font-semibold text-[#03212b]">Proceed to checkout</Link>
              <p className="m-0 mt-3 text-center text-[10px] text-[#68869d]">
                Final shipping and taxes appear at checkout.
              </p>
              <div className="mt-6 flex items-center gap-3 border-0 border-t border-solid border-[#20364a] pt-5 text-[11px] text-[#8eafc2]">
                <Icon name="shield" className="h-5 w-5 text-[#5bbac8]" />
                Questions about your order?{" "}
                <Link to="/contact" className="text-[#89dce3] hover:text-white">
                  Get in touch
                </Link>
              </div>
            </aside>
          </div>
        ) : (
          <div className="flex flex-col items-center rounded-xl border border-dashed border-[#294356] bg-[#091625] px-6 py-16 text-center">
            <span className="mb-5 flex h-[72px] w-[72px] items-center justify-center rounded-full border border-solid border-[#265161] bg-[#0b2634] text-[#72e7ec]">
              <Icon name="cart" className="h-8 w-8" />
            </span>
            <h2 className="m-0 text-[30px] font-semibold [font-family:'Barlow_Condensed',sans-serif]">
              Room for something good.
            </h2>
            <p className="m-0 mt-3 max-w-[380px] text-[14px] text-[#96afc4]">
              Your cart is empty. Explore our collection and find your next
              favorite.
            </p>
            <Link
              to="/collections"
              className="mt-7 inline-flex items-center gap-3 rounded-md bg-[#00e7e8] px-6 py-3 text-[13px] font-semibold text-[#00313a]"
            >
              Explore the collection
              <Icon name="arrow" className="h-4 w-4" />
            </Link>
          </div>
        )}
        <div className="mt-5 flex min-h-6 flex-wrap items-center gap-3 text-[12px]">
          <p className="m-0 text-[#9cd5de]" role="status">
            {notice}
          </p>
          {previousItems && (
            <button
              type="button"
              onClick={() => {
                addCart(previousItems.id, previousItems.quantity, previousItems.variant_id || 0);
                setPreviousItems(null);
                setNotice("Item restored to your cart.");
              }}
              className="rounded border-0 bg-transparent p-0 font-medium text-[#74eeee] underline underline-offset-4"
            >
              Undo removal
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
