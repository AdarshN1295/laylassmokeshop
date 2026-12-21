import CartSuccess from "./components/CartSuccess.jsx";
import AgeGate from "./components/AgeGate.jsx";
import PageSeo from "./components/PageSeo.jsx";
import LayoutInteractions from "./components/LayoutInteractions.jsx";
import RouteScroll from "./components/RouteScroll.jsx";
import StoreFooter from "./components/StoreFooter.jsx";
import { lazy, Suspense } from "react";
import { RequireCustomer } from "./lib/CustomerSession.jsx";
import { Route, Routes } from "react-router-dom";

const Home = lazy(() => import("../pages/Home.jsx"));
const Collections = lazy(() => import("../pages/Collections.jsx"));
const About = lazy(() => import("../pages/About.jsx"));
const Contact = lazy(() => import("../pages/Contact.jsx"));
const BlogArticle = lazy(() => import("../pages/BlogArticle.jsx"));
const Blogs = lazy(() => import("../pages/Blogs.jsx"));
const Product = lazy(() => import("../pages/Product.jsx"));
const Policy = lazy(() => import("../pages/Policy.jsx"));
const FAQ = lazy(() => import("../pages/FAQ.jsx"));
const Wishlist = lazy(() => import("../pages/Wishlist.jsx"));
const CheckoutPayment = lazy(() => import("../pages/CheckoutPayment.jsx"));
const Checkout = lazy(() => import("../pages/Checkout.jsx"));
const OrderConfirmation = lazy(() => import("../pages/OrderConfirmation.jsx"));
const Cart = lazy(() => import("../pages/Cart.jsx"));
const NotFound = lazy(() => import("../pages/NotFound.jsx"));
const Login = lazy(() => import("../pages/Login.jsx"));
const Account = lazy(() => import("../pages/Account.jsx"));

export default function App() {
  return (
    <AgeGate><main id="main-content" tabIndex={-1} className="layout-main-website">
      <a href="#main-content" className="skip-to-content" onClick={event => {
        event.preventDefault();
        const target = document.querySelector("#main-content h1") || document.getElementById("main-content");
        target.setAttribute("tabindex", "-1"); target.focus(); target.scrollIntoView({ block: "start" });
      }}>Skip to main content</a>
      <PageSeo /><LayoutInteractions /><RouteScroll />
      <Suspense
        fallback={
          <div
            className="min-h-screen bg-[#070a0e] p-6 text-white"
            role="status"
          >
            Loading…
          </div>
        }
      >
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/collections" element={<Collections />} />
          <Route path="/collections/all" element={<Collections />} />
          <Route path="/about" element={<About />} />
          <Route path="/pages/about-us" element={<About />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/pages/contact" element={<Contact />} />
          <Route path="/blogs" element={<Blogs />} />
          <Route path="/blogs/:slug" element={<BlogArticle />} />
          <Route path="/blogs/laylas-blogs" element={<Blogs />} />
          <Route path="/policy" element={<Policy />} />
          <Route path="/policies/:slug" element={<Policy />} />
          <Route path="/policy/:slug" element={<Policy />} />
          <Route path="/faq" element={<FAQ />} />
          <Route path="/wishlist" element={<Wishlist />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/checkout/payment" element={<RequireCustomer><CheckoutPayment /></RequireCustomer>} />
          <Route path="/checkout" element={<RequireCustomer><Checkout /></RequireCustomer>} />
          <Route path="/orders/:orderNumber" element={<RequireCustomer><OrderConfirmation /></RequireCustomer>} />
          <Route path="/login" element={<Login />} />
          <Route path="/account" element={<RequireCustomer><Account /></RequireCustomer>} />
          <Route path="/product" element={<Product />} />
          <Route path="/product/:slug" element={<Product />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
      <StoreFooter />
      <CartSuccess />
    </main></AgeGate>
  );
}
