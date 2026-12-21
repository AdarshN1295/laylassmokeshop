import { Link } from "react-router-dom";
import { useWebsiteContent, cmsText } from "../lib/websiteContent.js";
import { useShopping } from "../lib/useShopping.js";
import { addCart, toggleWishlist } from "../lib/shoppingStore.js";
import { productPath } from "../lib/catalog.js";

// The product card from the shop page, shared with the homepage grid so both
// always look the same. Its labels come from the shop page's website content.
const cardClasses = {
  // The shop page's resets and colours, repeated on the card so it looks the
  // same on any page. These use the shop page's earliest layers, so the card's
  // own styles below still win.
  "cl-card-base":
    "[@layer_r8k]:[--cl-cyan:#00e5ee] [@layer_r8k]:[--cl-text:#b7c9d8] [@layer_r8k]:[color:#f5f7fc] [@layer_r8k]:[font:14px/1.4_'Barlow',Arial,sans-serif] [@layer_r8k]:text-left [@layer_r8l]:[&_*]:box-border [@layer_r8m]:[&_a]:[color:inherit] [@layer_r8m]:[&_a]:no-underline [@layer_r8n]:[&_button]:[font:inherit] [@layer_r8q]:[&_button]:cursor-pointer [@layer_r8r]:[&_svg]:[width:22px] [@layer_r8r]:[&_svg]:[height:22px] [@layer_r8r]:[&_svg]:shrink-0 [@layer_r8u]:[&_h3]:[margin:0] [@layer_r8v]:[&_p]:[margin:0] [@layer_r8w]:[&_button:focus-visible]:[outline:2px_solid_var(--cl-cyan)]",
  "cl-product-card":
    "[@layer_rb7]:[min-width:0] [@layer_rb7]:[border:1px_solid_#314052] [@layer_rb7]:[border-radius:9px] [@layer_rb7]:overflow-hidden [@layer_rb7]:[padding:2px] [@layer_rb7]:[background:linear-gradient(145deg,#121622,#040e18)] [@layer_rb7]:[transition:border-color_.2s] [@layer_rb8]:[&:hover]:[border-color:#168597]",
  "cl-product-image":
    "[@layer_rb9]:[aspect-ratio:1.15] [@layer_rb9]:relative [@layer_rb9]:[background:radial-gradient(ellipse_at_50%_100%,#343b4d,#181c29_60%,#121620)] [@layer_rb9]:[border-radius:7px] [@layer_rb9]:overflow-hidden [@layer_rba]:[&_img]:[width:100%] [@layer_rba]:[&_img]:[height:100%] [@layer_rba]:[&_img]:[object-fit:cover] min-[1400px]:[@layer_rd4]:[aspect-ratio:1.2] max-[450px]:[@layer_rfg]:[aspect-ratio:1.18]",
  "cl-image-placeholder":
    "[@layer_rbb]:absolute [@layer_rbb]:[inset:0] [@layer_rbb]:flex [@layer_rbb]:flex-col [@layer_rbb]:items-center [@layer_rbb]:justify-center [@layer_rbb]:[gap:8px] [@layer_rbb]:[color:#697a92] [@layer_rbc]:[&_svg]:[width:35px] [@layer_rbc]:[&_svg]:[height:35px] [@layer_rbc]:[&_svg]:[stroke-width:1] [@layer_rbd]:[&_span]:[font-size:10px] [@layer_rbd]:[&_span]:[letter-spacing:.5px]",
  "cl-badge":
    "[@layer_rbe]:absolute [@layer_rbe]:[left:5px] [@layer_rbe]:[top:5px] [@layer_rbe]:[background:#26f0a4] [@layer_rbe]:[color:#052f25] [@layer_rbe]:[border-radius:5px] [@layer_rbe]:[font-size:11px] [@layer_rbe]:font-semibold [@layer_rbe]:[padding:5px_10px] [@layer_rbf]:[&.ui-cl-sale]:[background:#ff466a] [@layer_rbf]:[&.ui-cl-sale]:[color:#3b0b19] max-[450px]:[@layer_rfm]:[font-size:10px] max-[450px]:[@layer_rfm]:[padding:4px_7px]",
  "cl-wishlist":
    "[@layer_rbg]:absolute [@layer_rbg]:[right:7px] [@layer_rbg]:[top:7px] [@layer_rbg]:grid [@layer_rbg]:[place-items:center] [@layer_rbg]:[width:27px] [@layer_rbg]:[height:27px] [@layer_rbg]:[border:0] [@layer_rbg]:[border-radius:50%] [@layer_rbg]:[background:#061019c9] [@layer_rbg]:[color:#c5dbe6] [@layer_rbg]:[padding:5px] [@layer_rbh]:[&_svg]:[height:17px] [@layer_rbh]:[&_svg]:[width:17px] [@layer_rbi]:[&.ui-selected]:[color:var(--cl-cyan)] [@layer_rbj]:[&.ui-selected_svg]:[fill:#00e5ee33]",
  "cl-product-info":
    "[@layer_rbk]:[padding:9px_7px_7px] [@layer_rbl]:[&_h3]:[font-size:12px] [@layer_rbl]:[&_h3]:[line-height:1.35] [@layer_rbl]:[&_h3]:font-semibold [@layer_rbl]:[&_h3]:[min-height:17px] [@layer_rbl]:[&_h3]:[overflow-wrap:anywhere] min-[1400px]:[@layer_rd5]:[&_h3]:[font-size:14px] min-[1400px]:[@layer_rd6]:[padding:10px] max-[1100px]:[@layer_rde]:[&_h3]:[font-size:11px] max-[1100px]:[@layer_rde]:[&_h3]:[min-height:30px] max-[700px]:[@layer_rey]:[padding:7px_5px] max-[450px]:[@layer_rfh]:[&_h3]:[font-size:12px] max-[450px]:[@layer_rfh]:[&_h3]:[min-height:32px]",
  "cl-stars":
    "[@layer_rbm]:[color:#ffd214] [@layer_rbm]:[font-size:14px] [@layer_rbm]:[line-height:1.35] [@layer_rbm]:whitespace-nowrap [@layer_rbm]:[margin-top:2px] [@layer_rbn]:[&>span]:[color:#8ba1b3] [@layer_rbo]:[&_small]:[color:#b1c0d0] [@layer_rbo]:[&_small]:[font-size:10px] [@layer_rbo]:[&_small]:[margin-left:5px] max-[700px]:[@layer_rf0]:[font-size:12px] max-[700px]:[@layer_rf1]:[&_small]:[font-size:9px]",
  "cl-product-price":
    "[@layer_rbp]:flex [@layer_rbp]:[gap:5px] [@layer_rbp]:items-center [@layer_rbp]:[min-height:25px] [@layer_rbp]:[margin-bottom:6px] [@layer_rbq]:[&_strong]:[color:var(--cl-cyan)] [@layer_rbq]:[&_strong]:[font-size:17px] [@layer_rbq]:[&_strong]:font-bold [@layer_rbr]:[&_del]:[font-size:12px] [@layer_rbr]:[&_del]:[color:#c5cbd6] max-[700px]:[@layer_rew]:[&_strong]:[font-size:15px] max-[700px]:[@layer_rez]:[&_del]:[font-size:10px] max-[450px]:[@layer_rfn]:[&_strong]:[font-size:16px]",
  "cl-add-cart":
    "[@layer_rbs]:flex [@layer_rbs]:items-center [@layer_rbs]:justify-center [@layer_rbs]:[gap:7px] [@layer_rbs]:[background:#04121b] [@layer_rbs]:[border:1px_solid_#02849b] [@layer_rbs]:[color:var(--cl-cyan)] [@layer_rbs]:[border-radius:5px] [@layer_rbs]:[padding:7px_5px] [@layer_rbs]:[width:100%] [@layer_rbs]:[font-size:12px] [@layer_rbs]:font-semibold [@layer_rbt]:[&:hover]:[background:#0a303c] [@layer_rbu]:[&_svg]:[width:16px] [@layer_rbu]:[&_svg]:[height:16px] max-[700px]:[@layer_rex]:[font-size:11px] max-[700px]:[@layer_rex]:[padding:6px_3px] max-[450px]:[@layer_rfo]:[font-size:12px]",
  "cl-card-perks":
    "[@layer_rbv]:flex [@layer_rbv]:items-center [@layer_rbv]:justify-between [@layer_rbv]:[gap:3px] [@layer_rbv]:[margin-top:11px] [@layer_rbv]:[color:#c5d6e5] [@layer_rbv]:[font-size:9px] [@layer_rbv]:font-medium [@layer_rbv]:whitespace-nowrap [@layer_rbw]:[&>span]:flex [@layer_rbw]:[&>span]:[gap:3px] [@layer_rbw]:[&>span]:items-center [@layer_rbx]:[&_svg]:[width:10px] [@layer_rbx]:[&_svg]:[height:10px] min-[1400px]:[@layer_rd7]:[font-size:9px] max-[1100px]:[@layer_rdf]:[font-size:8px] max-[1100px]:[@layer_rdf]:[gap:4px] max-[1100px]:[@layer_rdg]:[&_svg]:[width:9px] max-[1100px]:[@layer_rdg]:[&_svg]:[height:9px] max-[900px]:[@layer_rdq]:flex-col max-[900px]:[@layer_rdq]:items-start max-[900px]:[@layer_rdq]:[gap:4px] max-[900px]:[@layer_rdq]:[font-size:9px] max-[450px]:[@layer_rfi]:flex-wrap max-[450px]:[@layer_rfi]:justify-start max-[450px]:[@layer_rfi]:whitespace-normal max-[450px]:[@layer_rfi]:[gap:5px] max-[450px]:[@layer_rfi]:[font-size:8px] max-[450px]:[@layer_rfi]:[&>span]:[min-width:0]",
};

function tw(className = "") {
  return className
    .split(/\s+/)
    .filter(Boolean)
    .map((name) => ["ui-" + name, cardClasses[name] || ""].join(" "))
    .join(" ");
}

const ICONS = {
  cart: "M2 3h3l3 12h11l3-9H6M9 21h.01M19 21h.01",
  heart: "M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8",
  truck: "M1 4h14v13H1zM15 9h4l4 5v3h-8M8 19a2 2 0 1 1-4 0 2 2 0 0 1 4 0M21 19a2 2 0 1 1-4 0 2 2 0 0 1 4 0",
  shield: "M12 2l9 4v6c0 5-9 10-9 10S3 17 3 12V6l9-4m-4 10 3 3 5-6",
  image: "M3 3h18v18H3zM3 17l6-6 4 4 3-3 5 5M16 7h.01",
};

function Icon({ name }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={ICONS[name] || ICONS.image} />
    </svg>
  );
}

export default function ShopProductCard({ product }) {
  useWebsiteContent("shop-page");
  const { wishlistIds: wishlist, cartIds: cart, busy: shoppingBusy } = useShopping();
  const saved = wishlist.includes(product.id);
  const stars = Math.max(0, Math.min(5, Math.round(Number(product.rating) || 0)));
  return (
    <article className={tw("cl-card-base cl-product-card")}>
      <div className={tw("cl-product-image")}>
        {product.image ? (
          <img src={product.image} alt={product.name} loading="lazy" />
        ) : (
          <div className={tw("cl-image-placeholder")}>
            <Icon name="image" />
            <span>{cmsText("shop-page", "cl-results.text-12")}</span>
          </div>
        )}
        {product.badge && (
          <span className={tw(`cl-badge ${product.oldPrice ? "cl-sale" : ""}`)}>{product.badge}</span>
        )}
        <button
          className={tw(`cl-wishlist ${saved ? "selected" : ""}`)}
          aria-label={`${saved ? "Remove" : "Save"} ${product.name} ${saved ? "from" : "to"} wishlist`}
          aria-pressed={saved}
          onClick={() => { toggleWishlist(product.id); }}
        >
          <Icon name="heart" />
        </button>
      </div>
      <div className={tw("cl-product-info")}>
        <h3><Link to={productPath(product)}>{product.name}</Link></h3>
        <div className={tw("cl-stars")} aria-label={`${stars} out of 5 stars`}>
          {"★".repeat(stars)}
          <span>{"☆".repeat(5 - stars)}</span>
          <small>({product.reviews})</small>
        </div>
        <div className={tw("cl-product-price")}>
          {product.oldPrice && <del>${product.oldPrice.toFixed(2)}</del>}
          <strong>${product.price.toFixed(2)}</strong>
        </div>
        <button className={tw("cl-add-cart")} disabled={!product.inStock || shoppingBusy} onClick={() => { addCart(product.id); }}>
          <Icon name="cart" />
          {cart.includes(product.id) ? "Add Another" : "Add to Cart"}
        </button>
        <div className={tw("cl-card-perks")}>
          <span><Icon name="truck" />{cmsText("shop-page", "cl-results.text-13")}</span>
          <span><Icon name="shield" />{cmsText("shop-page", "cl-results.text-14")}</span>
        </div>
      </div>
    </article>
  );
}
