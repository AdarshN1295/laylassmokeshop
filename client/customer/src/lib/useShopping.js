import { useSyncExternalStore } from "react";
import { getShoppingSnapshot, subscribeShopping, shoppingProduct } from "./shoppingStore.js";
export function useShopping() {
  const state = useSyncExternalStore(subscribeShopping, getShoppingSnapshot);
  const items = (state.cart?.items || []).map(shoppingProduct);
  const saved = (state.wishlist?.items || []).map(shoppingProduct);
  return { ...state, items, saved, cartIds: items.map(item => item.id), wishlistIds: saved.map(item => item.id), count: items.reduce((sum, item) => sum + Number(item.quantity), 0) };
}
