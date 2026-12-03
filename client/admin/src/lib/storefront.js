// Where the customer-facing storefront lives, so admin list rows can link
// straight to the live page instead of making someone navigate there by
// hand. Same idea as VITE_API_URL (see lib/api.js): unset by default, with
// dev/prod fallbacks that cover this repo's normal setups.
//
//   - Local dev: the customer app runs on its own Vite dev server (5173),
//     separate from admin's (5174).
//   - Production: server.js serves both the admin and customer builds from
//     the same origin (see the "[static] ... build served from" log lines
//     at boot), so same-origin is the right default there.
//   - Anything split across domains (e.g. customer on Render, admin
//     elsewhere) sets VITE_STOREFRONT_URL explicitly to override both.
const DEFAULT_DEV_STOREFRONT_URL = "http://localhost:5173";

export const STOREFRONT_URL = (
  import.meta.env.VITE_STOREFRONT_URL ||
  (import.meta.env.DEV ? DEFAULT_DEV_STOREFRONT_URL : window.location.origin)
).replace(/\/+$/, "");

export function productPreviewUrl(product) {
  const handle = product?.handle || product?.id;
  return `${STOREFRONT_URL}/product/${encodeURIComponent(handle ?? "")}`;
}

export function blogPreviewUrl(post) {
  return `${STOREFRONT_URL}/blogs/${post?.slug ?? ""}`;
}
