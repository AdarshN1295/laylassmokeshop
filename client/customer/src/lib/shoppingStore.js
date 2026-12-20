import { API_BASE_URL } from "./catalog.js";
import { customerRequest, getCustomerSession } from "./customerAuth.js";
let state = { cart: null, wishlist: null, loading: true, busy: false, error: "", cartAddCount: 0 };
const listeners = new Set();
let generation = 0;
let ready = Promise.resolve();
let queue = Promise.resolve();
export const getShoppingSnapshot = () => state;
export function subscribeShopping(listener) { listeners.add(listener); return () => listeners.delete(listener); }
function update(values) { state = { ...state, ...values }; listeners.forEach(listener => listener()); }
function stored(kind) { try { return localStorage.getItem(`laylas_guest_${kind}`); } catch { return null; } }
function persist(kind, id) { try { if (id) localStorage.setItem(`laylas_guest_${kind}`, id); else localStorage.removeItem(`laylas_guest_${kind}`); } catch { /* Storage may be blocked; current-tab state still works. */ } }
async function request(path, method = "GET", body) {
  if (getCustomerSession()) return customerRequest(path, { method, body });
  let response;
  try { response = await fetch(`${API_BASE_URL}${path}`, { method, credentials: "include", headers: { "Content-Type": "application/json" }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) }); }
  catch { throw new Error("Unable to reach the store. Please try again."); }
  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.success) { const error = new Error(data?.message || "Unable to update your shopping list"); error.status = response.status; throw error; }
  return data;
}
export function syncShopping() {
  const version = ++generation;
  update({ cart: null, wishlist: null, loading: true, error: "" });
  ready = Promise.all(["cart", "wishlist"].map(async kind => {
    const guestId = stored(kind);
    let list = null;
    if (getCustomerSession()) {
      const data = await request(`/${kind}/${guestId ? "claim" : "mine"}`, guestId ? "POST" : "GET", guestId ? { [`${kind}Id`]: guestId } : undefined);
      list = data[kind];
      if (version === generation) persist(kind, null);
    } else if (guestId) {
      try { list = (await request(`/${kind}/${guestId}`))[kind]; }
      catch (error) { if (![404, 409].includes(error.status)) throw error; if (version === generation) persist(kind, null); }
    }
    if (version === generation) update({ [kind]: list });
  })).catch(error => { if (version === generation) update({ error: error.message }); throw error; })
    .finally(() => { if (version === generation) update({ loading: false }); });
  ready.catch(() => {});
  return ready;
}
function mutate(work) {
  const version = generation;
  const result = queue.catch(() => {}).then(async () => {
    await ready;
    if (version !== generation) throw new Error("Your session changed. Please try again.");
    update({ busy: true, error: "" });
    try { await work(version); }
    catch (error) { if (version === generation) update({ error: error.message }); throw error; }
    finally { if (version === generation) update({ busy: false }); }
  });
  queue = result;
  // UI event callers can rely on the shared error banner; promises remain rejectable for compound operations.
  result.catch(() => {});
  return result;
}
async function ensureList(kind, version) {
  if (state[kind]) return state[kind].id;
  if (getCustomerSession()) throw new Error("Please refresh your account shopping lists before trying again.");
  const data = await request(`/${kind}`, "POST", {});
  if (version !== generation) throw new Error("Your session changed. Please try again.");
  update({ [kind]: data[kind] });
  persist(kind, data[kind].id);
  return data[kind].id;
}
export async function addCart(productId, quantity = 1, variantId = 0) {
  if (!variantId && typeof window !== 'undefined' && typeof window.location?.assign === 'function') {
    const response=await fetch(`${API_BASE_URL}/product/${encodeURIComponent(productId)}/variants`);
    const data=await response.json();
    if(!response.ok)throw new Error('Unable to check product options. Please retry.');
    if(data.variants?.length){window.location.assign(`/product/${encodeURIComponent(productId)}`);return false;}
  }
  let added = false;
  await mutate(async version => {
    const id = await ensureList("cart", version);
    const data = await request(`/cart/${id}/items`, "POST", { productId, quantity, variantId });
    if (version === generation) {
      update({ cart: data.cart, cartAddCount: state.cartAddCount + 1 });
      added = true;
    }
  });
  return added;
}
export function changeCart(productId, quantity, variantId = 0) {
  return mutate(async version => {
    const id = await ensureList("cart", version);
    const data = await request(`/cart/${id}/items/${encodeURIComponent(productId)}${quantity === 0 ? `?variantId=${variantId}` : ""}`, quantity === 0 ? "DELETE" : "PATCH", quantity === 0 ? undefined : { quantity, variantId });
    if (version === generation) update({ cart: data.cart });
  });
}
export function toggleWishlist(productId) {
  return mutate(async version => {
    const id = await ensureList("wishlist", version);
    const exists = state.wishlist.items.some(item => String(item.product_id) === String(productId));
    const data = await request(`/wishlist/${id}/items${exists ? `/${encodeURIComponent(productId)}` : ""}`, exists ? "DELETE" : "POST", exists ? undefined : { productId });
    if (version === generation) update({ wishlist: data.wishlist });
  });
}
export function shoppingProduct(row) {
  let image = row.images?.[0] || null;
  if (image?.startsWith("/uploads/") && /^https?:/.test(API_BASE_URL)) image = new URL(image, API_BASE_URL).href;
  return { ...row, id: String(row.product_id), key: `${row.product_id}:${row.variant_id || 0}`, name: row.title,
    price: Number(row.selling_price), image, detail: row.variant_title || row.tagline || "",
    stock: row.stock_quantity ?? Infinity,
    inStock: row.status === "active" && row.available !== false && row.variant_available !== false && (row.stock_quantity === undefined ? row.quantity == null || row.quantity > 0 : row.stock_quantity == null || row.stock_quantity > 0) };
}
