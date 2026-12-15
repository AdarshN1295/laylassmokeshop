import { pickupOnly } from "../../../shared/commercePhase";
import React, { useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  Home,
  ShoppingBag,
  Users,
  Package,
  ShoppingCart,
  CreditCard,
  Newspaper,
  BarChart2,
  FileText,
  Mail,
  Tag,
  MessageSquareText,
  Globe,
  X,
} from "lucide-react";
import logo from "../assets/laylas-logo.avif";

const NAV_ITEMS = [
  { id: "home", label: "Home", icon: Home },
  { id: "orders", label: "Orders", icon: ShoppingBag },
  { id: "products", label: "Products", icon: Package },
  { id: "carts", label: "Carts", icon: ShoppingCart },
  { id: "discounts", label: "Discounts", icon: Tag },
  { id: "testimonials", label: "Product reviews", icon: MessageSquareText },
  { id: "blogs", label: "Blogs", icon: Newspaper },
  { id: "payments", label: "Payments", icon: CreditCard },
  { id: "customers", label: "Customers", icon: Users },
  { id: "newsletter", label: "Newsletter", icon: Mail },
  { id: "analytics", label: "Analytics", icon: BarChart2 },
  { id: "reports", label: "Reports", icon: FileText },
  { id: "taxation", label: "Taxation", icon: FileText },
];

// Opens a popup rather than navigating to a page — kept out of NAV_ITEMS
// and separated with a divider so it doesn't look like just another route.
// Enabled: the content-editing UI is built (WebsiteSettingsPanel), though
// the forms aren't wired to a backend yet — see each *ContentForm.jsx's own
// "not connected to the database yet" notice.
const WEBSITE_ITEM = { id: "website", label: "Website", icon: Globe };

function NavButton({ item, isActive, onClick }) {
  const Icon = item.icon;
  return (
    <button
      onClick={onClick}
      className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
        isActive
          ? "bg-emerald-50 text-emerald-900"
          : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
      }`}
    >
      <Icon
        className={`h-[18px] w-[18px] shrink-0 ${
          isActive ? "text-emerald-800" : "text-gray-400"
        }`}
        strokeWidth={1.9}
      />
      {item.label}
    </button>
  );
}

const COMING_SOON_TEXT = "This feature is currently under development and will be live soon.";
const TOOLTIP_WIDTH = 256;

// Website tab is built but not launched yet — left in place (not removed)
// so it's a one-line flip back on when it's ready. This wraps NavButton's
// look with a disabled state and a "coming soon" tooltip that works on both
// hover and click/tap, portaled to <body> so it can never get clipped by
// the sidebar's scrollable nav area.
function DisabledNavButton({ item }) {
  const Icon = item.icon;
  const buttonRef = useRef(null);
  const [tooltip, setTooltip] = useState(null);

  function openTooltip() {
    const rect = buttonRef.current?.getBoundingClientRect();
    if (!rect) return;
    const margin = 8;
    const left = Math.min(rect.right + margin, window.innerWidth - TOOLTIP_WIDTH - margin);
    setTooltip({ top: rect.top + rect.height / 2, left: Math.max(margin, left) });
  }

  function closeTooltip() {
    setTooltip(null);
  }

  return (
    <div className="relative" onMouseEnter={openTooltip} onMouseLeave={closeTooltip}>
      <button
        ref={buttonRef}
        type="button"
        aria-disabled="true"
        onClick={() => (tooltip ? closeTooltip() : openTooltip())}
        className="flex w-full cursor-not-allowed items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-gray-400"
      >
        <Icon className="h-[18px] w-[18px] shrink-0 text-gray-300" strokeWidth={1.9} />
        {item.label}
      </button>

      {tooltip &&
        createPortal(
          <div
            className="fixed z-[80] -translate-y-1/2 rounded-lg bg-admin-accent px-3 py-2 text-xs leading-snug text-white shadow-lg"
            style={{ top: tooltip.top, left: tooltip.left, width: TOOLTIP_WIDTH }}
          >
            {COMING_SOON_TEXT}
          </div>,
          document.body
        )}
    </div>
  );
}

export default function Sidebar({
  activeTab,
  onNavigate,
  mobileOpen,
  onCloseMobile,
}) {
  return (
    <>
      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/30 lg:hidden"
          onClick={onCloseMobile}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex h-screen w-[272px] shrink-0 transform flex-col border-r border-gray-100 bg-admin-panel transition-transform duration-200 ease-out lg:static lg:z-auto lg:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Logo */}
        <div className="flex items-center justify-between px-6 pt-6 pb-5">
          <div className="flex items-center gap-2.5">
            <img src={logo} alt="Layla’s" className="h-18 w-auto object-contain" />
          </div>
          <button
            className="rounded-md p-1 text-gray-400 hover:bg-gray-50 lg:hidden"
            onClick={onCloseMobile}
            aria-label="Close menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable nav area */}
        <div className="flex-1 overflow-y-auto px-4">
          <nav className="flex flex-col gap-1">
            {NAV_ITEMS.filter(item => !pickupOnly || item.id !== "payments").map((item) => (
              <NavButton
                key={item.id}
                item={item}
                isActive={activeTab === item.id}
                onClick={() => onNavigate(item.id)}
              />
            ))}
            <div className="my-2 border-t border-gray-100" />
            <NavButton
              item={WEBSITE_ITEM}
              isActive={activeTab === WEBSITE_ITEM.id}
              onClick={() => onNavigate(WEBSITE_ITEM.id)}
            />
          </nav>
        </div>

        <div className="px-4 pb-5 pt-2 text-center text-[11px] text-gray-300">
          LAYLA’S Admin · v1.0
        </div>
      </aside>
    </>
  );
}