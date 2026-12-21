import React, { useEffect, useState } from "react";
import {
  X,
  Home,
  Store,
  Info,
  Phone,
  FileText,
  HelpCircle,
  Settings,
  ChevronRight,
  ChevronLeft,
  SlidersHorizontal,
} from "lucide-react";
import WebsitePageForm from "./WebsitePageForm";
import PoliciesContentForm from "./PoliciesContentForm";

// Editors use the same content manifest and section order as the storefront.
const SECTIONS = [
  { id: "homepage", label: "Home page", icon: Home },
  { id: "shop-page", label: "Shop / collections", icon: Store },
  { id: "product-page", label: "Product page layout", icon: Store },
  { id: "about", label: "About page", icon: Info },
  { id: "contact-us", label: "Contact page", icon: Phone },
  { id: "faqs", label: "FAQs", icon: HelpCircle },
  { id: "blogs", label: "Blog page", icon: FileText },
  { id: "utility", label: "Header, footer & store", icon: Settings },
  { id: "utilities", label: "Utility", icon: SlidersHorizontal },
  { id: "policies", label: "Policies", icon: FileText },
];

// Shopify-style bottom sheet: full width, 70% of the viewport tall, slides
// up from the bottom. Mounted only while open (App.jsx-style conditional
// render, matching SessionsPanel/ChangePasswordPanel) — the slide-up is
// driven by flipping translate-y one frame after mount.
export default function WebsiteSettingsPanel({ onClose }) {
  const [shown, setShown] = useState(false);
  const [activeSection, setActiveSection] = useState(SECTIONS[0].id);
  // Narrow screens don't have room for both panes at once, so mobile drills
  // down into the detail pane instead — same list, just one screen at a time.
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);

  useEffect(() => {
    const frame = requestAnimationFrame(() => setShown(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  function selectSection(id) {
    setActiveSection(id);
    setMobileDetailOpen(true);
  }

  const active = SECTIONS.find((section) => section.id === activeSection);

  return (
    <div className="fixed inset-0 z-[70]">
      <div
        className={`absolute inset-0 bg-black/40 transition-opacity duration-300 ${
          shown ? "opacity-100" : "opacity-0"
        }`}
        onClick={onClose}
        aria-hidden="true"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-label="Website content"
        className={`absolute inset-x-0 bottom-0 flex h-[90vh] w-full flex-col rounded-t-2xl bg-admin-panel shadow-2xl transition-transform duration-300 ease-out ${
          shown ? "translate-y-0" : "translate-y-full"
        }`}
      >
        <div className="flex justify-center pt-3">
          <span className="h-1.5 w-12 rounded-full bg-gray-200" />
        </div>

        <div className="flex items-start justify-between gap-4 border-b border-gray-100 px-5 py-4 sm:px-8">
          <div>
            <h2 className="text-lg font-semibold text-gray-900 sm:text-xl">Website Content</h2>
            <p className="mt-0.5 text-sm text-gray-500">
              Manage the text, images and banners shown on the live site.
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="shrink-0 rounded-full p-2 text-gray-400 transition-colors hover:bg-gray-50 hover:text-gray-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Dashboard-style shell: section list on the left, that section's
            content on the right. On mobile there's only room for one pane at
            a time, so picking a section slides the detail pane in and a back
            arrow returns to the list. */}
        <div className="flex flex-1 overflow-hidden">
          <nav
            className={`w-full shrink-0 overflow-y-auto sm:block sm:w-64 sm:border-r sm:border-gray-100 ${
              mobileDetailOpen ? "hidden" : "block"
            }`}
          >
            <div className="flex flex-col gap-1 p-3">
              {SECTIONS.map((section) => {
                const isActive = section.id === activeSection;
                return (
                  <button
                    key={section.id}
                    type="button"
                    onClick={() => selectSection(section.id)}
                    className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors ${
                      isActive
                        ? "bg-emerald-50 text-emerald-900"
                        : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                    }`}
                  >
                    <section.icon
                      className={`h-[18px] w-[18px] shrink-0 ${isActive ? "text-emerald-800" : "text-gray-400"}`}
                      strokeWidth={1.9}
                    />
                    {section.label}
                    <ChevronRight className="ml-auto h-4 w-4 text-gray-300 sm:hidden" />
                  </button>
                );
              })}
            </div>
          </nav>

          <div className={`min-w-0 flex-1 overflow-y-auto ${mobileDetailOpen ? "block" : "hidden"} sm:block`}>
            <div className="flex items-center gap-2 border-b border-gray-100 px-4 py-3.5 sm:hidden">
              <button
                type="button"
                onClick={() => setMobileDetailOpen(false)}
                aria-label="Back to sections"
                className="rounded-full p-1.5 text-gray-400 hover:bg-gray-50"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <span className="text-sm font-semibold text-gray-900">{active.label}</span>
            </div>

            <div className="p-5 sm:p-8">
              {activeSection === "policies" ? <PoliciesContentForm /> : <WebsitePageForm key={activeSection} section={activeSection} />}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
