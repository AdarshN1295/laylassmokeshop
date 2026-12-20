import { useEffect, useState, useSyncExternalStore } from "react";
import { getShoppingSnapshot, subscribeShopping } from "../lib/shoppingStore.js";

const getAddCount = () => getShoppingSnapshot().cartAddCount;

export default function CartSuccess() {
  const count = useSyncExternalStore(subscribeShopping, getAddCount);
  const [dismissed, setDismissed] = useState(0);
  const visible = count > dismissed;

  useEffect(() => {
    if (!visible) return;
    const timeout = setTimeout(() => setDismissed(count), 3000);
    return () => clearTimeout(timeout);
  }, [count, visible]);

  return (
    <div className="cart-success" role="status" aria-atomic="true">
      {visible && <span key={count}>Item added to cart</span>}
    </div>
  );
}
