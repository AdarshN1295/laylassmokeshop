// Which products the homepage grid shows, and how many per row. Used by the
// storefront and by the admin panel's preview, so both always agree.
//
// Works like Shopify's featured collection: hand-picked products come first,
// in the chosen order, then (if turned on) the newest products of the whole
// catalog or of one category fill the rest. The grid stops at the maximum,
// and nothing is shown twice. With 4 per row and a maximum of 8 the grid is
// 4 x 2.

export const MAX_GRID_PRODUCTS = 100;
export const MIN_PER_ROW = 2;
export const MAX_PER_ROW = 6;
export const DEFAULT_PER_ROW = 4;
export const DEFAULT_MAX_PRODUCTS = 8;

/** Same rule the storefront uses: a product's first tag is its category. */
export function productCategory(product) {
  return product.tags?.[0] || "Other";
}

const whole = (value) => Math.floor(Number(value));

/** Products per row on computers, kept between 2 and 6. Older saved settings have none, so 4. */
export function gridPerRow(config = {}) {
  const value = whole(config.perRow);
  return Number.isFinite(value) && value > 0 ? Math.min(MAX_PER_ROW, Math.max(MIN_PER_ROW, value)) : DEFAULT_PER_ROW;
}

/** Most products the grid shows, kept between 1 and 100. Older saved settings have none, so 8. */
export function gridMaxProducts(config = {}) {
  const value = whole(config.maxProducts);
  return Number.isFinite(value) && value > 0 ? Math.min(MAX_GRID_PRODUCTS, value) : DEFAULT_MAX_PRODUCTS;
}

/** `products` must hold only active products, newest first. */
export function selectGridProducts(products, config = {}) {
  const byId = new Map(products.map((product) => [String(product.id), product]));
  const picked = (config.productIds || []).map((id) => byId.get(String(id))).filter(Boolean);
  const fill = config.rangeEnabled
    ? (config.rangeCategory ? products.filter((product) => productCategory(product) === config.rangeCategory) : products)
    : [];
  return [...new Set([...picked, ...fill])].slice(0, gridMaxProducts(config));
}
