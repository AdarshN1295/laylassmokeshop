import React, { useEffect, useMemo, useState } from "react";
import { ShoppingCart, Loader2, Trash2, Eye, X, User, Package } from "lucide-react";
import api from "../lib/api";

const STATUS_STYLES = {
  active: "bg-emerald-50 text-emerald-700",
  abandoned: "bg-amber-50 text-amber-700",
  empty: "bg-gray-100 text-gray-500",
};

function formatPrice(value) {
  return `$${Number(value || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function relativeTime(value) {
  const seconds = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 1000));
  if (seconds < 60) return "Just now";
  if (seconds < 3600) return `${Math.floor(seconds / 60)} min ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)} hr ago`;
  return `${Math.floor(seconds / 86400)} day${Math.floor(seconds / 86400) === 1 ? "" : "s"} ago`;
}

// Contact + shipping address + the items they had in cart, fetched fresh
// on open rather than carried in the row — the list endpoint only has
// item_count/cart_value, not per-product detail.
function CartDetailModal({ cartId, onClose }) {
  const [cart, setCart] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    async function loadCart() {
      try {
        const response = await api.get(`/cart/admin/${cartId}`);
        if (!cancelled) setCart(response.data.cart);
      } catch (requestError) {
        if (!cancelled) setError(requestError.response?.data?.message || "Unable to load this cart.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadCart();
    return () => {
      cancelled = true;
    };
  }, [cartId]);

  const hasContact = cart && (cart.full_name || cart.email || cart.phone);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 py-8" onClick={onClose}>
      <div
        className="max-h-full w-full max-w-lg overflow-y-auto rounded-2xl bg-admin-panel p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <h2 className="text-base font-semibold text-gray-900">Cart details</h2>
          <button
            onClick={onClose}
            aria-label="Close"
            className="shrink-0 rounded-full p-1 text-gray-400 hover:bg-gray-50 hover:text-gray-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {loading && (
          <div className="flex items-center justify-center gap-2 py-10 text-sm text-gray-400">
            <Loader2 className="h-4 w-4 animate-spin" />
            Loading...
          </div>
        )}

        {!loading && error && <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

        {!loading && !error && cart && (
          <div className="mt-4 flex flex-col gap-5">
            <div>
              <div className="mb-2 flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-gray-400">
                <User className="h-3.5 w-3.5" />
                Contact
              </div>
              {hasContact ? (
                <div className="rounded-xl border border-gray-100 bg-gray-50/60 p-3.5 text-sm">
                  <p className="font-medium text-gray-800">{cart.full_name || "—"}</p>
                  <p className="text-gray-500">{[cart.email, cart.phone].filter(Boolean).join(" · ") || "—"}</p>
                  {cart.shipping_address && (
                    <p className="mt-1.5 text-gray-500">
                      {[
                        cart.shipping_address.address1,
                        cart.shipping_address.address2,
                        cart.shipping_address.city,
                        cart.shipping_address.state,
                        cart.shipping_address.pincode,
                      ]
                        .filter(Boolean)
                        .join(", ")}
                    </p>
                  )}
                </div>
              ) : (
                <p className="text-sm text-gray-400">No contact info was entered for this cart.</p>
              )}
            </div>

            <div>
              <div className="mb-2 flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-gray-400">
                <Package className="h-3.5 w-3.5" />
                Items they initiated checkout with
              </div>
              {cart.items?.length > 0 ? (
                <div className="flex flex-col divide-y divide-gray-50 rounded-xl border border-gray-100">
                  {cart.items.map((item) => (
                    <div key={`${item.product_id}-${item.variant_id}`} className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm">
                      <div className="min-w-0">
                        <p className="truncate font-medium text-gray-800">
                          {item.title}
                          {item.variant_title ? ` — ${item.variant_title}` : ""}
                        </p>
                        <p className="text-xs text-gray-400">Qty {item.quantity}</p>
                      </div>
                      <span className="shrink-0 font-medium text-gray-700">{formatPrice(item.selling_price)}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-gray-400">This cart is empty.</p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function Carts() {
  const [carts, setCarts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [viewingCartId, setViewingCartId] = useState(null);

  useEffect(() => {
    async function loadCarts() {
      try {
        const response = await api.get("/cart/admin/list");
        setCarts(response.data.carts || []);
      } catch (requestError) {
        console.error(requestError);
        setError("Unable to load carts. Check that the backend is running.");
      } finally {
        setLoading(false);
      }
    }

    loadCarts();
  }, []);

  async function deleteCart(cartId) {
    if (!window.confirm("Delete this cart and all of its items? This cannot be undone.")) return;

    setDeletingId(cartId);
    setError(null);
    try {
      await api.delete(`/cart/admin/${cartId}`);
      setCarts((currentCarts) => currentCarts.filter((cart) => cart.id !== cartId));
    } catch (requestError) {
      console.error(requestError);
      setError(requestError.response?.data?.message || "Unable to delete this cart.");
    } finally {
      setDeletingId(null);
    }
  }

  const metrics = useMemo(() => {
    const active = carts.filter((cart) => cart.cart_status === "active");
    const abandoned = carts.filter((cart) => cart.cart_status === "abandoned");
    return {
      activeCount: active.length,
      abandonedCount: abandoned.length,
      recoveryValue: abandoned.reduce((total, cart) => total + Number(cart.cart_value || 0), 0),
    };
  }, [carts]);

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-gray-100 bg-admin-panel p-5">
          <p className="text-sm text-gray-500">Active Carts</p>
          <p className="mt-2 text-2xl font-semibold text-gray-900">{metrics.activeCount}</p>
        </div>
        <div className="rounded-2xl border border-gray-100 bg-admin-panel p-5">
          <p className="text-sm text-gray-500">Abandoned Carts</p>
          <p className="mt-2 text-2xl font-semibold text-gray-900">{metrics.abandonedCount}</p>
        </div>
        <div className="rounded-2xl border border-gray-100 bg-admin-panel p-5">
          <p className="text-sm text-gray-500">Potential Recovery Value</p>
          <p className="mt-2 text-2xl font-semibold text-gray-900">{formatPrice(metrics.recoveryValue)}</p>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-gray-100 bg-admin-panel">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50/60 text-xs uppercase tracking-wide text-gray-400">
                <th className="px-5 py-3 font-medium">Cart</th>
                <th className="px-5 py-3 font-medium">Details</th>
                <th className="px-5 py-3 font-medium">Items</th>
                <th className="px-5 py-3 font-medium">Cart Value</th>
                <th className="px-5 py-3 font-medium">Last Active</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {loading && (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-sm text-gray-400">
                    <Loader2 className="mr-2 inline h-4 w-4 animate-spin" /> Loading carts...
                  </td>
                </tr>
              )}
              {!loading && error && (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-sm text-red-600">{error}</td>
                </tr>
              )}
              {!loading && !error && carts.map((cart) => (
                <tr key={cart.id} className="hover:bg-gray-50/50">
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-2.5 font-medium text-gray-800">
                      <ShoppingCart className="h-4 w-4 text-gray-300" />
                      <span title={cart.id}>Cart #{cart.id.slice(0, 8)}</span>
                    </div>
                  </td>
                  <td className="px-5 py-3.5">
                    <button
                      type="button"
                      onClick={() => setViewingCartId(cart.id)}
                      aria-label={`View details for cart ${cart.id}`}
                      className="flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium text-gray-500 hover:bg-gray-50 hover:text-gray-800"
                    >
                      <Eye className="h-4 w-4" />
                      View
                    </button>
                  </td>
                  <td className="px-5 py-3.5 text-gray-500">{cart.item_count}</td>
                  <td className="px-5 py-3.5 font-medium text-gray-800">{formatPrice(cart.cart_value)}</td>
                  <td className="px-5 py-3.5 text-gray-500">{relativeTime(cart.updated_at)}</td>
                  <td className="px-5 py-3.5">
                    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${STATUS_STYLES[cart.cart_status]}`}>
                      {cart.cart_status}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => deleteCart(cart.id)}
                      disabled={deletingId === cart.id}
                      aria-label={`Delete cart ${cart.id}`}
                      className="rounded-md p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {deletingId === cart.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                    </button>
                  </td>
                </tr>
              ))}
              {!loading && !error && carts.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-sm text-gray-400">No carts yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {viewingCartId && (
        <CartDetailModal cartId={viewingCartId} onClose={() => setViewingCartId(null)} />
      )}
    </div>
  );
}
