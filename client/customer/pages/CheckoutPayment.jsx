import { Navigate } from "react-router-dom";
// Old preview links return to the real COD checkout, including after refresh.
export default function CheckoutPayment() {
  return <Navigate to="/checkout" replace />;
}
