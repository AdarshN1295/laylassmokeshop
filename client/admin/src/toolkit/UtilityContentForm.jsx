import React from "react";
import { Settings, X, Plus } from "lucide-react";
import { Field, FieldBlock, TextInput, TextArea, SettingsPanel } from "./FormControls";
import AccordionSection from "./AccordionSection";
import ImageField from "./ImageField";
import useContentSection from "./useContentSection";

let nextId = 1;
function localId() {
  return `utility-${nextId++}`;
}

/* ------------------------------------------------------------------ */
/* Announcement Bar — repeating text rows, slides between them when      */
/* there's more than one                                                */
/* ------------------------------------------------------------------ */

function AnnouncementItemsEditor({ items, onChange }) {
  function addItem() {
    onChange([...items, { id: localId(), text: "" }]);
  }
  function updateItem(id, patch) {
    onChange(items.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  }
  function removeItem(id) {
    onChange(items.filter((item) => item.id !== id));
  }

  return (
    <div className="flex flex-col gap-2">
      {items.map((item, index) => (
        <div key={item.id} className="flex items-start gap-2">
          <div className="flex-1">
            <TextInput
              value={item.text}
              onChange={(e) => updateItem(item.id, { text: e.target.value })}
              placeholder="e.g. Free shipping on every order"
            />
          </div>
          <button
            type="button"
            onClick={() => removeItem(item.id)}
            className="mt-0.5 shrink-0 rounded-md p-2 text-gray-400 hover:bg-gray-100 hover:text-red-600"
            aria-label={`Remove announcement ${index + 1}`}
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}
      <button
        type="button"
        onClick={addItem}
        className="flex items-center justify-center gap-1.5 rounded-lg border border-dashed border-gray-300 py-2 text-sm font-medium text-emerald-700 hover:bg-emerald-50"
      >
        <Plus className="h-4 w-4" />
        Add Announcement
      </button>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Text + link repeating rows — Header menu, Quick Links, Customer Care */
/* ------------------------------------------------------------------ */

function LinkListEditor({ items, onChange, addLabel = "Add Item" }) {
  function addItem() {
    onChange([...items, { id: localId(), text: "", link: "" }]);
  }
  function updateItem(id, patch) {
    onChange(items.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  }
  function removeItem(id) {
    onChange(items.filter((item) => item.id !== id));
  }

  return (
    <div className="flex flex-col gap-2">
      {items.map((item, index) => (
        <div key={item.id} className="flex items-start gap-2">
          <div className="grid flex-1 grid-cols-1 gap-2 sm:grid-cols-2">
            <TextInput
              value={item.text}
              onChange={(e) => updateItem(item.id, { text: e.target.value })}
              placeholder="Label text"
            />
            <TextInput
              value={item.link}
              onChange={(e) => updateItem(item.id, { link: e.target.value })}
              placeholder="/link-path"
            />
          </div>
          <button
            type="button"
            onClick={() => removeItem(item.id)}
            className="mt-0.5 shrink-0 rounded-md p-2 text-gray-400 hover:bg-gray-100 hover:text-red-600"
            aria-label={`Remove item ${index + 1}`}
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}
      <button
        type="button"
        onClick={addItem}
        className="flex items-center justify-center gap-1.5 rounded-lg border border-dashed border-gray-300 py-2 text-sm font-medium text-emerald-700 hover:bg-emerald-50"
      >
        <Plus className="h-4 w-4" />
        {addLabel}
      </button>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Social icon + link repeating rows                                   */
/* ------------------------------------------------------------------ */

function SocialLinksEditor({ items, onChange }) {
  function addItem() {
    onChange([...items, { id: localId(), image: null, link: "" }]);
  }
  function updateItem(id, patch) {
    onChange(items.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  }
  function removeItem(id) {
    const target = items.find((item) => item.id === id);
    if (target?.image?.previewUrl) URL.revokeObjectURL(target.image.previewUrl);
    onChange(items.filter((item) => item.id !== id));
  }

  return (
    <div className="flex flex-col gap-3">
      {items.map((item, index) => (
        <div key={item.id} className="rounded-xl border border-gray-100 bg-admin-panel p-4">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-gray-400">Social link {index + 1}</span>
            <button
              type="button"
              onClick={() => removeItem(item.id)}
              className="rounded-md p-1 text-gray-400 hover:bg-gray-50 hover:text-red-600"
              aria-label={`Remove social link ${index + 1}`}
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <ImageField label="Icon" value={item.image} onChange={(image) => updateItem(item.id, { image })} />
            <Field label="Link">
              <TextInput
                value={item.link}
                onChange={(e) => updateItem(item.id, { link: e.target.value })}
                placeholder="https://instagram.com/laylas"
              />
            </Field>
          </div>
        </div>
      ))}
      <button
        type="button"
        onClick={addItem}
        className="flex items-center justify-center gap-1.5 rounded-lg border border-dashed border-gray-300 py-2.5 text-sm font-medium text-emerald-700 hover:bg-emerald-50"
      >
        <Plus className="h-4 w-4" />
        Add Social Link
      </button>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* A footer menu block — heading + its own link list                   */
/* ------------------------------------------------------------------ */

function MenuBlock({ placeholder, value, onChange }) {
  function set(key, val) {
    onChange({ ...value, [key]: val });
  }
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-gray-100 bg-admin-panel p-4">
      <Field label="Heading">
        <TextInput value={value.heading} onChange={(e) => set("heading", e.target.value)} placeholder={placeholder} />
      </Field>
      <LinkListEditor items={value.items} onChange={(items) => set("items", items)} addLabel="Add Link" />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Utility form                                                        */
/* ------------------------------------------------------------------ */

function makeInitialData() {
  return {
    announcement: { hidden: false, items: [] },
    header: { hidden: false, logo: null, menu: [] },
    images: {
      hidden: false,
      logo: null,
      favicon: null,
      headingIcon: null,
      footerLeafIcon: null,
      addressIcon: null,
      mobileIcon: null,
      emailIcon: null,
    },
    footer: {
      hidden: false,
      shortInfo: "",
      socialLinks: [],
      quickLinks: { heading: "", items: [] },
      customerCare: { heading: "", items: [] },
      contactBlock: { heading: "", address: "", mobileText: "", mobileLink: "", emailText: "", emailLink: "" },
    },
    whatsapp: { hidden: false, number: "" },
  };
}

export default function UtilityContentForm() {
  const { data, setData, state } = useContentSection("utility", makeInitialData);

  function updateField(section, field, value) {
    setData((prev) => ({ ...prev, [section]: { ...prev[section], [field]: value } }));
  }
  function updateContactBlock(field, value) {
    setData((prev) => ({
      ...prev,
      footer: { ...prev.footer, contactBlock: { ...prev.footer.contactBlock, [field]: value } },
    }));
  }
  function toggleHidden(section) {
    updateField(section, "hidden", !data[section].hidden);
  }

  return (
    <SettingsPanel icon={Settings} title="Utility" description="Header, footer and other site-wide elements." state={state}>
      <div className="flex flex-col gap-5">
        <AccordionSection
          title="Announcement Bar"
          description="The thin banner shown above the header on every page. Add two or more and they'll slide automatically."
          hidden={data.announcement.hidden}
          onToggleHidden={() => toggleHidden("announcement")}
        >
          <AnnouncementItemsEditor
            items={data.announcement.items}
            onChange={(items) => updateField("announcement", "items", items)}
          />
        </AccordionSection>

        <AccordionSection
          title="Header"
          description="The site header shown on every page."
          hidden={data.header.hidden}
          onToggleHidden={() => toggleHidden("header")}
        >
          <div className="flex flex-col gap-4">
            <ImageField label="Logo" value={data.header.logo} onChange={(logo) => updateField("header", "logo", logo)} />
            <FieldBlock label="Menu items">
              <LinkListEditor
                items={data.header.menu}
                onChange={(menu) => updateField("header", "menu", menu)}
                addLabel="Add Menu Item"
              />
            </FieldBlock>
          </div>
        </AccordionSection>

        <AccordionSection
          title="Images"
          description="Site-wide logos, favicon and small icons used across the storefront."
          hidden={data.images.hidden}
          onToggleHidden={() => toggleHidden("images")}
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <ImageField label="Logo" value={data.images.logo} onChange={(logo) => updateField("images", "logo", logo)} />
            <ImageField label="Favicon" value={data.images.favicon} onChange={(favicon) => updateField("images", "favicon", favicon)} />
            <ImageField
              label="Heading icon"
              value={data.images.headingIcon}
              onChange={(headingIcon) => updateField("images", "headingIcon", headingIcon)}
            />
            <ImageField
              label="Footer link icon (leaf)"
              value={data.images.footerLeafIcon}
              onChange={(footerLeafIcon) => updateField("images", "footerLeafIcon", footerLeafIcon)}
            />
            <ImageField
              label="Address icon"
              value={data.images.addressIcon}
              onChange={(addressIcon) => updateField("images", "addressIcon", addressIcon)}
            />
            <ImageField
              label="Mobile number icon"
              value={data.images.mobileIcon}
              onChange={(mobileIcon) => updateField("images", "mobileIcon", mobileIcon)}
            />
            <ImageField label="Email icon" value={data.images.emailIcon} onChange={(emailIcon) => updateField("images", "emailIcon", emailIcon)} />
          </div>
        </AccordionSection>

        <AccordionSection
          title="Footer"
          description="Everything shown in the site footer."
          hidden={data.footer.hidden}
          onToggleHidden={() => toggleHidden("footer")}
        >
          <div className="flex flex-col gap-5">
            <Field label="Short info">
              <TextArea
                value={data.footer.shortInfo}
                onChange={(e) => updateField("footer", "shortInfo", e.target.value)}
                rows={3}
                placeholder="A short line about Layla’s shown in the footer"
              />
            </Field>

            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-400">Social media</p>
              <SocialLinksEditor
                items={data.footer.socialLinks}
                onChange={(socialLinks) => updateField("footer", "socialLinks", socialLinks)}
              />
            </div>

            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-400">Quick links</p>
              <MenuBlock
                placeholder="e.g. Quick Links"
                value={data.footer.quickLinks}
                onChange={(quickLinks) => updateField("footer", "quickLinks", quickLinks)}
              />
            </div>

            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-400">Customer care</p>
              <MenuBlock
                placeholder="e.g. Customer Care"
                value={data.footer.customerCare}
                onChange={(customerCare) => updateField("footer", "customerCare", customerCare)}
              />
            </div>

            <div className="flex flex-col gap-3 rounded-xl border border-gray-100 bg-admin-panel p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">Contact block</p>
              <Field label="Block heading">
                <TextInput
                  value={data.footer.contactBlock.heading}
                  onChange={(e) => updateContactBlock("heading", e.target.value)}
                  placeholder="e.g. Get In Touch"
                />
              </Field>
              <Field label="Address text">
                <TextArea
                  value={data.footer.contactBlock.address}
                  onChange={(e) => updateContactBlock("address", e.target.value)}
                  rows={2}
                  placeholder="Store address"
                />
              </Field>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field label="Mobile text">
                  <TextInput
                    value={data.footer.contactBlock.mobileText}
                    onChange={(e) => updateContactBlock("mobileText", e.target.value)}
                    placeholder="+1 (614) 555-0123"
                  />
                </Field>
                <Field label="Mobile link">
                  <TextInput
                    value={data.footer.contactBlock.mobileLink}
                    onChange={(e) => updateContactBlock("mobileLink", e.target.value)}
                    placeholder="tel:+16145550123"
                  />
                </Field>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field label="Email text">
                  <TextInput
                    value={data.footer.contactBlock.emailText}
                    onChange={(e) => updateContactBlock("emailText", e.target.value)}
                    placeholder="help@laylas.info"
                  />
                </Field>
                <Field label="Email link">
                  <TextInput
                    value={data.footer.contactBlock.emailLink}
                    onChange={(e) => updateContactBlock("emailLink", e.target.value)}
                    placeholder="mailto:help@laylas.info"
                  />
                </Field>
              </div>
            </div>
          </div>
        </AccordionSection>

        <AccordionSection
          title="Floating WhatsApp Icon"
          description="The number the floating WhatsApp button messages."
          hidden={data.whatsapp.hidden}
          onToggleHidden={() => toggleHidden("whatsapp")}
        >
          <Field label="Mobile number">
            <TextInput
              value={data.whatsapp.number}
              onChange={(e) => updateField("whatsapp", "number", e.target.value)}
              placeholder="+1 (614) 555-0123"
            />
          </Field>
        </AccordionSection>
      </div>
    </SettingsPanel>
  );
}
