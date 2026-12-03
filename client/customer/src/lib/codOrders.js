import { customerRequest } from "./customerAuth.js";

// A failed response may hide a committed order. Recover it before asking for a retry.
export async function placeCodOrder(payload, request = customerRequest) {
  try {
    return await request("/orders/place-order", { body: { ...payload, paymentMethod: "cod", delivery: payload.delivery || "home" } });
  } catch (error) {
    if (!error.status || error.status >= 500) {
      try {
        return await request(`/orders/cart/${encodeURIComponent(payload.cartId)}`, { method: "GET" });
      } catch { /* Preserve the original error; the same cart can be retried safely. */ }
    }
    throw error;
  }
}
