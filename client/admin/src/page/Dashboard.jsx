import { pickupOnly } from "../../../shared/commercePhase";
import Security from "../tabs/Security";
import Taxation from "../tabs/Taxation";
import React, { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import Sidebar from "./Sidebar";
import Header from "./Header";

import Home from "../tabs/Home";
import Orders from "../tabs/Orders";
import Products from "../tabs/Products";
import Customers from "../tabs/Customers";
import Newsletter from "../tabs/Newsletter";
import Carts from "../tabs/Carts";
import Payments from "../tabs/Payments";
import Discounts from "../tabs/Discounts";
import Testimonials from "../tabs/Testimonials";
import Blogs from "../tabs/Blogs";
import Analytics from "../tabs/Analytics";
import Reports from "../tabs/Reports";
import WebsiteSettingsPanel from "../toolkit/WebsiteSettingsPanel";
import { useAuth } from "../auth/AuthContext";

const ROLE_LABELS = { owner: "Owner", admin: "Administrator" };
const TOP_LEVEL_TABS = new Set([
  "home",
  "orders",
  "customers",
  "newsletter",
  "products",
  "carts",
  "discounts",
  "testimonials",
  "payments",
  "blogs",
  "analytics",
  "reports",
  "taxation",
  "security",
]);

function resolveRoute(pathname) {
  const [section] = pathname.split("/").filter(Boolean);

  if (!section) return { activeTab: "home", valid: true };
  if (TOP_LEVEL_TABS.has(section)) return { activeTab: section, valid: true };
  return { activeTab: "home", valid: false };
}

function pathForTab(tab) {
  if (tab === "home") return "/";
  return `/${tab}`;
}

/**
 * Top-level admin dashboard shell.
 *
 * The URL drives which child component renders in the content area — a
 * top-level id ("home", "orders", ...).
 */
export default function Dashboard() {
  const { admin } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const routeState = useMemo(() => resolveRoute(location.pathname), [location.pathname]);
  const activeTab = routeState.activeTab;
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [websiteOpen, setWebsiteOpen] = useState(false);

  useEffect(() => {
    if (!routeState.valid) navigate("/", { replace: true });
  }, [navigate, routeState.valid]);

  function handleNavigate(tab) {
    // "website" opens a popup over whatever page is already showing,
    // rather than navigating away from it.
    if (tab === "website") {
      setWebsiteOpen(true);
      setMobileNavOpen(false);
      return;
    }
    navigate(pathForTab(tab));
    setMobileNavOpen(false);
  }

  function renderContent() {
    switch (activeTab) {
      case "home":
        return <Home />;
      case "orders":
        return <Orders />;
      case "products":
        return <Products />;
      case "customers":
        return <Customers />;
      case "newsletter":
        return <Newsletter />;
      case "carts":
        return <Carts />;
      case "discounts":
        return <Discounts />;
      case "testimonials":
        return <Testimonials />;
      case "payments":
        return pickupOnly ? <Orders /> : <Payments />;
      case "blogs":
        return <Blogs />;
      case "analytics":
        return <Analytics />;
      case "security": return <Security />;
      case "taxation": return <Taxation />;
      case "reports":
        return <Reports />;
      default:
        return <Home />;
    }
  }

  return (
    // h-screen + overflow-hidden pins the whole shell to the viewport —
    // Shopify-style: sidebar and header never move, and <main> below is the
    // only thing that scrolls. This used to be min-h-screen with no overflow
    // constraint, so a tall table grew the whole page and the *body*
    // scrolled, carrying the sidebar away with it.
    <div className="flex h-screen w-full overflow-hidden bg-admin-canvas font-sans text-gray-900 antialiased">
      <Sidebar
        activeTab={activeTab}
        onNavigate={handleNavigate}
        mobileOpen={mobileNavOpen}
        onCloseMobile={() => setMobileNavOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <Header
          activeTab={activeTab}
          user={{
            name: admin?.fullName || admin?.email || "Owner",
            role: ROLE_LABELS[admin?.role] || "Administrator",
            initials: admin?.initials || "?",
          }}
          onOpenMobileMenu={() => setMobileNavOpen(true)}
        />
        <main className="flex-1 overflow-y-auto px-4 pb-8 sm:px-8">{renderContent()}</main>
      </div>

      {websiteOpen && <WebsiteSettingsPanel onClose={() => setWebsiteOpen(false)} />}
    </div>
  );
}
