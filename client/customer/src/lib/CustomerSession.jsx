import { useEffect } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { restoreCustomerSession } from "./customerAuth.js";
import { useCustomerAuth } from "./useCustomerAuth.js";
import { syncShopping } from "./shoppingStore.js";
export function CustomerSession({ children }) {
  const { session, loading } = useCustomerAuth();
  const customerId = session?.customer.id;
  useEffect(() => { if (!loading) syncShopping().catch(() => {}); }, [customerId, loading]);
  useEffect(() => { restoreCustomerSession().catch(() => {}); }, []);
  return children;
}
export function RequireCustomer({ children }) {
  const { session, loading, error } = useCustomerAuth();
  const location = useLocation();
  if (loading) return <p role="status" className="min-h-screen bg-[#070d18] p-8 text-white">Loading your account...</p>;
  if (!session && error) return <div className="min-h-screen bg-[#070d18] p-8 text-white"><p role="alert">{error}</p><button onClick={() => restoreCustomerSession().catch(() => {})}>Retry</button></div>;
  if (!session) return <Navigate to="/login" state={{ from: location.pathname + location.search }} replace />;
  return children;
}
