import { useShopping } from "../src/lib/useShopping.js";
import { addCart, toggleWishlist } from "../src/lib/shoppingStore.js";
import StoreHeader from "../src/components/StoreHeader.jsx";
import { useState } from "react";
import { Link } from "react-router-dom";

const container = "mx-auto w-[90%] max-w-[1180px]";
function Icon({ name, className = "h-5 w-5" }) {
  const paths = {
    heart:
      "M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8",
    arrow: "M4 12h16m-6-6 6 6-6 6",
    close: "M6 6l12 12M6 18 18 6",
    cart: "M2 3h3l3 12h11l3-9H6M9 21h.01M19 21h.01",
    menu: "M3 6h18M3 12h18M3 18h18",
    image: "M3 3h18v18H3zM3 17l6-6 4 4 3-3 5 5M16 7h.01",
    truck:
      "M1 4h14v13H1zM15 9h4l4 5v3h-8M8 19a2 2 0 1 1-4 0 2 2 0 0 1 4 0M21 19a2 2 0 1 1-4 0 2 2 0 0 1 4 0",
    check: "m4 12 5 5L20 6",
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
export default function Wishlist() {
  const { saved: products, cartIds: cart, loading, busy, error } = useShopping();
  const [undoProducts, setUndoProducts] = useState(null);
  const [notice, setNotice] = useState("");
  const available = products.filter((product) => product.inStock);
  const total = products.reduce((sum, product) => sum + product.price, 0);
  async function remove(id) {
    try { await toggleWishlist(id); setUndoProducts(id); setNotice("Item removed from your wishlist."); }
    catch (error) { setNotice(error.message); }
  }
  async function addToCart(product) {
    try { await addCart(product.id); setNotice(`${product.name} added to your cart.`); }
    catch (error) { setNotice(error.message); }
  }
  return (
    <div className="flex min-h-screen flex-col overflow-hidden bg-[#060d18] text-[#f4f6fa] [font-family:Barlow,Arial,sans-serif] [line-height:1.5] [&_*]:box-border [&_a]:no-underline [&_button]:[font-family:inherit] [&_button:not(:disabled)]:cursor-pointer [&_:focus-visible]:outline-2 [&_:focus-visible]:outline-offset-4 [&_:focus-visible]:outline-[#00e7e8]">
      <StoreHeader />
      {loading && <p role="status" className="px-[5%] text-sm">Loading your wishlist...</p>}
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
            <span aria-current="page">Wishlist</span>
          </nav>
          <p className="m-0 mb-2 text-[11px] font-semibold tracking-[2px] text-[#00e7e8]">
            GOOD FINDS. SAVED FOR LATER.
          </p>
          <h1 className="m-0 text-[48px] font-bold leading-[1.05] [font-family:'Barlow_Condensed',sans-serif] sm:text-[64px]">
            Your <span className="text-[#75e7ec]">wishlist.</span>
          </h1>
          <p className="m-0 mt-3 text-[15px] text-[#aebdd0]">
            A little collection of things you love. Ready when you are.
          </p>
        </div>
      </section>
      <section
        className={`${container} flex-1 py-8 sm:py-10`}
        aria-label="Saved products"
      >
        {products.length ? (
          <>
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <h2 className="m-0 text-[20px] font-semibold [font-family:'Barlow_Condensed',sans-serif]">
                  Saved favorites
                </h2>
                <span className="rounded-full border border-solid border-[#284054] bg-[#0a1b2b] px-2.5 py-0.5 text-[11px] text-[#8cccd5]">
                  {products.length} {products.length === 1 ? "item" : "items"}
                </span>
              </div>
              <Link
                to="/collections"
                className="inline-flex items-center gap-2 text-[12px] font-medium text-[#68e7e9] hover:text-white"
              >
                Continue exploring
                <Icon name="arrow" className="h-4 w-4" />
              </Link>
            </div>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {products.map((product) => (
                <article
                  key={product.id}
                  className="overflow-hidden rounded-xl border border-solid border-[#28394d] bg-[#0a1523] transition-colors hover:border-[#386575] motion-reduce:transition-none"
                >
                  <div className="relative aspect-[1.15] border-0 border-b border-solid border-[#1d3042] bg-[radial-gradient(ellipse_at_50%_80%,#20364c88,transparent_75%),linear-gradient(135deg,#0e1b2b,#111525)]">
                    <Link
                      to={`/product/${product.id}`}
                      aria-label={`View ${product.name}`}
                      className="absolute inset-0 flex items-center justify-center"
                    >
                      {product.image ? (
                        <img
                          src={product.image}
                          alt={product.name}
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <span className="flex flex-col items-center gap-3 text-[#607d96]">
                          <Icon name="image" className="h-9 w-9" />
                          <span className="text-[10px] tracking-wide">
                            Product image
                          </span>
                        </span>
                      )}
                    </Link>
                    <button
                      type="button"
                      onClick={() => remove(product.id)}
                      aria-label={`Remove ${product.name} from wishlist`}
                      className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full border border-solid border-[#345063] bg-[#061322d9] text-[#a9c0d1] hover:border-[#64dce3] hover:text-[#7de9e8]"
                    >
                      <Icon name="close" className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="flex flex-col p-4">
                    <p className="m-0 mb-1.5 text-[10px] font-medium uppercase tracking-[1px] text-[#7898ae]">
                      {product.category}
                    </p>
                    <h3 className="m-0 min-h-[40px] text-[14px] font-semibold leading-snug">
                      <Link
                        to={`/product/${product.id}`}
                        className="text-[#edf2f9] hover:text-[#71eaeb]"
                      >
                        {product.name}
                      </Link>
                    </h3>
                    <p className="m-0 mt-1 text-[11px] text-[#8ba0b7]">
                      {product.detail}
                    </p>
                    <div className="my-4 flex items-center justify-between gap-3">
                      <strong className="text-[19px] font-semibold text-[#61e4e8]">
                        ${product.price.toFixed(2)}
                      </strong>
                      <span
                        className={`inline-flex items-center gap-1.5 text-[10px] ${product.inStock ? "text-[#8dd6b5]" : "text-[#8293a8]"}`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${product.inStock ? "bg-[#63d3a0]" : "bg-[#65768a]"}`}
                        />
                        {product.inStock ? "In stock" : "Out of stock"}
                      </span>
                    </div>
                    <button
                      type="button"
                      disabled={busy || !product.inStock}
                      onClick={() => addToCart(product)}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-md border border-solid border-[#148190] bg-[#052431] px-3 py-2.5 text-[12px] font-semibold text-[#70ecec] hover:bg-[#093641] disabled:cursor-not-allowed disabled:border-[#263748] disabled:bg-[#111c29] disabled:text-[#60768c]"
                    >
                      <Icon
                        name={cart.includes(product.id) ? "check" : "cart"}
                        className="h-4 w-4"
                      />
                      {!product.inStock
                        ? "Currently unavailable"
                        : cart.includes(product.id)
                          ? "Add another"
                          : "Add to cart"}
                    </button>
                  </div>
                </article>
              ))}
            </div>
            <div className="mt-7 flex flex-col items-start justify-between gap-5 rounded-lg border border-solid border-[#25384b] bg-[#081725] px-5 py-4 sm:flex-row sm:items-center">
              <div>
                <p className="m-0 text-[12px] text-[#95acc0]">
                  Wishlist total{" "}
                  <strong className="ml-2 text-[16px] font-semibold text-[#e3eef8]">
                    ${total.toFixed(2)}
                  </strong>
                </p>
                <p className="m-0 mt-1 text-[11px] text-[#637f99]">
                  {available.length} of {products.length} items available to
                  add.
                </p>
              </div>
              <button
                type="button"
                disabled={busy || !available.length}
                onClick={async () => {
                  let added = 0;
                  try {
                    for (const product of available) { await addCart(product.id); added++; }
                    setNotice(`${added} products added to your cart.`);
                  } catch (error) { setNotice(`${added} products added. ${error.message}`); }
                }}
                className="inline-flex items-center justify-center gap-2 rounded-md border-0 bg-[#00e7e8] px-5 py-2.5 text-[12px] font-semibold text-[#002d36] hover:bg-[#6af5ec] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Icon name="cart" className="h-4 w-4" />
                Add available items to cart
              </button>
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center rounded-xl border border-dashed border-[#294356] bg-[#091625] px-6 py-16 text-center">
            <span className="mb-5 flex h-[72px] w-[72px] items-center justify-center rounded-full border border-solid border-[#265161] bg-[#0b2634] text-[#72e7ec]">
              <Icon name="heart" className="h-8 w-8" />
            </span>
            <h2 className="m-0 text-[30px] font-semibold [font-family:'Barlow_Condensed',sans-serif]">
              Your next favorite is out there.
            </h2>
            <p className="m-0 mt-3 max-w-[380px] text-[14px] text-[#96afc4]">
              Your wishlist is empty. Explore our collection and find something
              worth saving.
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
          {undoProducts && (
            <button
              type="button"
              onClick={() => {
                toggleWishlist(undoProducts);
                setUndoProducts(null);
                setNotice("Item restored to your wishlist.");
              }}
              className="rounded border-0 bg-transparent p-0 font-medium text-[#74eeee] underline underline-offset-4"
            >
              Undo removal
            </button>
          )}
        </div>
        <p className="m-0 mt-5 border-0 border-t border-solid border-[#182b3f] pt-5 text-[12px] text-[#7893ab]">
          Need a hand choosing?{" "}
          <Link
            to="/contact"
            className="ml-1 text-[#9bcdd8] hover:text-[#00e7e8]"
          >
            Our team is happy to help.
          </Link>
        </p>
      </section>
    </div>
  );
}
