import { useEffect, useState } from "react";

export const API_BASE_URL = (import.meta.env.VITE_API_URL || "/api").replace(/\/$/, "");
export function productPath(product) {
  return `/product/${encodeURIComponent(product.handle || product.id)}`;
}
export function mediaUrl(value) {
  if (!value) return null;
  if (value.startsWith("/uploads/") && /^https?:/.test(API_BASE_URL)) {
    return new URL(value, API_BASE_URL).href;
  }
  return value;
}
export function normalizeProduct(row) {
  const price = Number(row.selling_price) || 0;
  const images = (Array.isArray(row.images) ? row.images : []).map(mediaUrl).filter(Boolean);
  const stock = row.quantity == null ? null : Number(row.quantity);
  return {
    ...row, name: row.title || "Untitled product", variant: row.tagline || "",
    price, oldPrice: Number(row.compare_price) > price ? Number(row.compare_price) : null,
    images, image: images[0] || null, stock,
    inStock: ![false, 0, "0"].includes(row.available) && (stock == null || stock > 0),
    category: row.tags?.[0] || "Other", type: row.tags?.[1] || row.tags?.[0] || "Other",
    brand: row.vendor || "Other", rating: Number(row.rating) || 0, reviews: Number(row.reviews) || 0,
    badge: row.product_flag || (Number(row.compare_price) > price ? "SALE" : ""),
  };
}
export function matchesProductSearch(product, query) {
  const fields = [product.name, product.brand, product.category, product.type, product.sku, ...(Array.isArray(product.tags) ? product.tags : [])];
  const searchable = fields.join(" ").toLowerCase();
  return query.trim().toLowerCase().split(/\s+/).every((word) => searchable.includes(word));
}

export function useCatalog() {
  const [state, setState] = useState({ products: [], loading: true, error: "" });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    fetch(`${API_BASE_URL}/product/get/data`, { signal: controller.signal })
      .then(async response => {
        const data = await response.json();
        if (!response.ok || !data.success || !Array.isArray(data.body)) throw new Error(data.message || "Unable to load products.");
        return data.body.filter(row => row.status === "active").map(normalizeProduct);
      })
      .then(products => setState({ products, loading: false, error: "" }))
      .catch(error => {
        if (error.name !== "AbortError") setState({ products: [], loading: false, error: "Unable to load products. Please try again." });
      });
    return () => controller.abort();
  }, [attempt]);
  return { ...state, retry: () => { setState({ products: [], loading: true, error: "" }); setAttempt(value => value + 1); } };
}
