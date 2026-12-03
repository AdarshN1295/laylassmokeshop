import React, { useEffect, useMemo, useState } from "react";
import { Home, Loader2 } from "lucide-react";
import api from "../lib/api";
import { listBlogs } from "./blogApi";
import { Field, FieldBlock, TextInput, TextArea, SelectField, SettingsPanel } from "./FormControls";
import AccordionSection from "./AccordionSection";
import ImageField from "./ImageField";
import RangeSlider from "./RangeSlider";
import IconItemsEditor from "./IconItemsEditor";
import FaqItemsEditor from "./FaqItemsEditor";
import useContentSection from "./useContentSection";

/* ------------------------------------------------------------------ */
/* Image + link + alt group — Hero Banner, Homepage Banner             */
/* ------------------------------------------------------------------ */

function BannerFields({ label, value, onChange }) {
  function set(key, val) {
    onChange({ ...value, [key]: val });
  }
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <ImageField label={`${label} image`} value={value.image} onChange={(image) => set("image", image)} />
      <div className="flex flex-col gap-4">
        <Field label="Link">
          <TextInput value={value.link} onChange={(e) => set("link", e.target.value)} placeholder="/shop or https://..." />
        </Field>
        <Field label="Alt text">
          <TextInput
            value={value.alt}
            onChange={(e) => set("alt", e.target.value)}
            placeholder="Describes the image for accessibility"
          />
        </Field>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Blog picker — exactly 3 required                                    */
/* ------------------------------------------------------------------ */

function BlogPicker({ blogs, loading, selectedIds, onChange }) {
  function toggle(id) {
    if (selectedIds.includes(id)) {
      onChange(selectedIds.filter((existing) => existing !== id));
      return;
    }
    if (selectedIds.length >= 3) return;
    onChange([...selectedIds, id]);
  }

  const complete = selectedIds.length === 3;

  return (
    <FieldBlock
      label="Select blogs"
      hint={complete ? undefined : `${selectedIds.length} / 3 selected — exactly 3 blogs are required`}
    >
      {loading ? (
        <div className="flex items-center gap-2 rounded-lg border border-gray-100 bg-admin-canvas px-3.5 py-3 text-sm text-gray-400">
          <Loader2 className="h-4 w-4 animate-spin" />
          Loading blogs...
        </div>
      ) : blogs.length === 0 ? (
        <p className="rounded-lg border border-gray-100 bg-admin-canvas px-3.5 py-3 text-sm text-gray-400">
          No blog posts yet.
        </p>
      ) : (
        <div className="max-h-64 overflow-y-auto rounded-lg border border-gray-100">
          {blogs.map((blog) => {
            const checked = selectedIds.includes(blog.id);
            const disabled = !checked && selectedIds.length >= 3;
            return (
              <label
                key={blog.id}
                className={`flex items-center gap-3 border-b border-gray-50 px-3.5 py-2.5 text-sm last:border-b-0 ${
                  disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer hover:bg-gray-50"
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  disabled={disabled}
                  onChange={() => toggle(blog.id)}
                  className="h-4 w-4 rounded border-gray-300 text-emerald-700 focus:ring-emerald-200"
                />
                <span className="flex-1 truncate text-gray-700">{blog.title}</span>
              </label>
            );
          })}
        </div>
      )}
      {!loading && blogs.length > 0 && (
        <span className={`text-xs ${complete ? "text-emerald-700" : "text-gray-400"}`}>
          {complete ? "3 / 3 selected" : `${selectedIds.length} / 3 selected — exactly 3 blogs are required`}
        </span>
      )}
    </FieldBlock>
  );
}

/* ------------------------------------------------------------------ */
/* Homepage form                                                       */
/* ------------------------------------------------------------------ */

function makeInitialData() {
  return {
    heroBanner: {
      hidden: false,
      desktop: { image: null, link: "", alt: "" },
      mobile: { image: null, link: "", alt: "" },
    },
    clickableIcons: { hidden: false, heading: "", iconsPerRow: 4, icons: [] },
    homepageBanner: {
      hidden: false,
      desktop: { image: null, link: "", alt: "" },
      mobile: { image: null, link: "", alt: "" },
    },
    featuredProduct: { hidden: false, heading: "", productId: "" },
    iconsSection: { hidden: false, iconsPerRow: 4, icons: [] },
    faq: { hidden: false, heading: "", items: [], buttonText: "", buttonUrl: "" },
    blogs: { hidden: false, heading: "", viewAllText: "", viewAllLink: "", selectedBlogIds: [] },
    newsletter: { hidden: false, heading: "", content: "", image: null, subscribeButtonText: "", privacyText: "" },
  };
}

export default function HomepageContentForm() {
  const { data, setData, state } = useContentSection("homepage", makeInitialData);
  const [products, setProducts] = useState([]);
  const [blogs, setBlogs] = useState([]);
  const [blogsLoading, setBlogsLoading] = useState(true);

  useEffect(() => {
    api
      .get("/product/admin/data")
      .then((response) => setProducts(response.data.body || []))
      .catch(() => setProducts([]));

    listBlogs()
      .then((posts) => setBlogs(posts || []))
      .catch(() => setBlogs([]))
      .finally(() => setBlogsLoading(false));
  }, []);

  function update(section, patch) {
    setData((prev) => ({ ...prev, [section]: { ...prev[section], ...patch } }));
  }

  function toggleHidden(section) {
    update(section, { hidden: !data[section].hidden });
  }

  const productOptions = useMemo(() => products.map((p) => ({ value: p.id, label: p.title })), [products]);

  return (
    <SettingsPanel icon={Home} title="Homepage" description="The text, images and banners shown on the homepage." state={state}>
      <div className="flex flex-col gap-5">
        <AccordionSection
          title="Hero Banner"
          description="The large banner at the very top of the homepage."
          hidden={data.heroBanner.hidden}
          onToggleHidden={() => toggleHidden("heroBanner")}
        >
          <div className="flex flex-col gap-5">
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-400">Desktop</p>
              <BannerFields label="Desktop" value={data.heroBanner.desktop} onChange={(desktop) => update("heroBanner", { desktop })} />
            </div>
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-400">Mobile</p>
              <BannerFields label="Mobile" value={data.heroBanner.mobile} onChange={(mobile) => update("heroBanner", { mobile })} />
            </div>
          </div>
        </AccordionSection>

        <AccordionSection
          title="Clickable Icons"
          description="A row of clickable category or shortcut icons."
          hidden={data.clickableIcons.hidden}
          onToggleHidden={() => toggleHidden("clickableIcons")}
        >
          <div className="flex flex-col gap-4">
            <Field label="Section heading">
              <TextInput
                value={data.clickableIcons.heading}
                onChange={(e) => update("clickableIcons", { heading: e.target.value })}
                placeholder="e.g. Shop by Category"
              />
            </Field>
            <RangeSlider
              label="Icons per row"
              value={data.clickableIcons.iconsPerRow}
              onChange={(iconsPerRow) => update("clickableIcons", { iconsPerRow })}
            />
            <IconItemsEditor items={data.clickableIcons.icons} withLink onChange={(icons) => update("clickableIcons", { icons })} />
          </div>
        </AccordionSection>

        <AccordionSection
          title="Homepage Banner"
          description="A secondary promotional banner further down the page."
          hidden={data.homepageBanner.hidden}
          onToggleHidden={() => toggleHidden("homepageBanner")}
        >
          <div className="flex flex-col gap-5">
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-400">Desktop</p>
              <BannerFields
                label="Desktop"
                value={data.homepageBanner.desktop}
                onChange={(desktop) => update("homepageBanner", { desktop })}
              />
            </div>
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-400">Mobile</p>
              <BannerFields label="Mobile" value={data.homepageBanner.mobile} onChange={(mobile) => update("homepageBanner", { mobile })} />
            </div>
          </div>
        </AccordionSection>

        <AccordionSection
          title="Featured Product"
          description="Spotlight a single product on the homepage."
          hidden={data.featuredProduct.hidden}
          onToggleHidden={() => toggleHidden("featuredProduct")}
        >
          <div className="flex flex-col gap-4">
            <Field label="Section heading">
              <TextInput
                value={data.featuredProduct.heading}
                onChange={(e) => update("featuredProduct", { heading: e.target.value })}
                placeholder="e.g. Our Bestseller"
              />
            </Field>
            <Field label="Select product">
              <SelectField
                placeholder="Choose a product"
                value={data.featuredProduct.productId}
                onChange={(e) => update("featuredProduct", { productId: e.target.value })}
                options={productOptions}
              />
            </Field>
          </div>
        </AccordionSection>

        <AccordionSection
          title="Icons Section"
          description="A row of plain icons — not clickable, no heading."
          hidden={data.iconsSection.hidden}
          onToggleHidden={() => toggleHidden("iconsSection")}
        >
          <div className="flex flex-col gap-4">
            <RangeSlider
              label="Icons per row"
              value={data.iconsSection.iconsPerRow}
              onChange={(iconsPerRow) => update("iconsSection", { iconsPerRow })}
            />
            <IconItemsEditor items={data.iconsSection.icons} withLink={false} onChange={(icons) => update("iconsSection", { icons })} />
          </div>
        </AccordionSection>

        <AccordionSection
          title="FAQ"
          description="Frequently asked questions, shown alongside the blog highlights."
          hidden={data.faq.hidden}
          onToggleHidden={() => toggleHidden("faq")}
        >
          <div className="flex flex-col gap-4">
            <Field label="Heading">
              <TextInput
                value={data.faq.heading}
                onChange={(e) => update("faq", { heading: e.target.value })}
                placeholder="e.g. Frequently Asked Questions"
              />
            </Field>
            <FaqItemsEditor items={data.faq.items} onChange={(items) => update("faq", { items })} />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Button text">
                <TextInput
                  value={data.faq.buttonText}
                  onChange={(e) => update("faq", { buttonText: e.target.value })}
                  placeholder="e.g. See All FAQs"
                />
              </Field>
              <Field label="Button URL">
                <TextInput value={data.faq.buttonUrl} onChange={(e) => update("faq", { buttonUrl: e.target.value })} placeholder="/faqs" />
              </Field>
            </div>
          </div>
        </AccordionSection>

        <AccordionSection
          title="Blog Highlights"
          description="Three featured blog posts, shown next to the FAQ."
          hidden={data.blogs.hidden}
          onToggleHidden={() => toggleHidden("blogs")}
        >
          <div className="flex flex-col gap-4">
            <Field label="Heading">
              <TextInput
                value={data.blogs.heading}
                onChange={(e) => update("blogs", { heading: e.target.value })}
                placeholder="e.g. From the Journal"
              />
            </Field>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label='"View all blogs" text'>
                <TextInput
                  value={data.blogs.viewAllText}
                  onChange={(e) => update("blogs", { viewAllText: e.target.value })}
                  placeholder="e.g. View All Posts"
                />
              </Field>
              <Field label='"View all blogs" link'>
                <TextInput
                  value={data.blogs.viewAllLink}
                  onChange={(e) => update("blogs", { viewAllLink: e.target.value })}
                  placeholder="/blogs"
                />
              </Field>
            </div>
            <BlogPicker
              blogs={blogs}
              loading={blogsLoading}
              selectedIds={data.blogs.selectedBlogIds}
              onChange={(selectedBlogIds) => update("blogs", { selectedBlogIds })}
            />
          </div>
        </AccordionSection>

        <AccordionSection
          title="Newsletter"
          description="The email sign-up section."
          hidden={data.newsletter.hidden}
          onToggleHidden={() => toggleHidden("newsletter")}
        >
          <div className="flex flex-col gap-4">
            <Field label="Newsletter heading">
              <TextInput
                value={data.newsletter.heading}
                onChange={(e) => update("newsletter", { heading: e.target.value })}
                placeholder="e.g. Join the LAYLA’S Circle"
              />
            </Field>
            <Field label="Newsletter content">
              <TextArea
                value={data.newsletter.content}
                onChange={(e) => update("newsletter", { content: e.target.value })}
                rows={3}
                placeholder="A short line inviting people to subscribe"
              />
            </Field>
            <ImageField label="Newsletter image" value={data.newsletter.image} onChange={(image) => update("newsletter", { image })} />
            <Field label="Subscribe button text">
              <TextInput
                value={data.newsletter.subscribeButtonText}
                onChange={(e) => update("newsletter", { subscribeButtonText: e.target.value })}
                placeholder="e.g. Subscribe Now"
              />
            </Field>
            <Field label="Privacy text (shown below the button)">
              <TextArea
                value={data.newsletter.privacyText}
                onChange={(e) => update("newsletter", { privacyText: e.target.value })}
                rows={2}
                placeholder="e.g. We respect your privacy. Unsubscribe anytime."
              />
            </Field>
          </div>
        </AccordionSection>
      </div>
    </SettingsPanel>
  );
}
