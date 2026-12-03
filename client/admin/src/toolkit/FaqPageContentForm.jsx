import React from "react";
import { HelpCircle } from "lucide-react";
import { Field, TextInput, TextArea, SettingsPanel } from "./FormControls";
import AccordionSection from "./AccordionSection";
import ImageField from "./ImageField";
import FaqItemsEditor from "./FaqItemsEditor";
import useContentSection from "./useContentSection";

function makeInitialData() {
  return {
    pageHeading: { hidden: false, text: "" },
    faqSection: { hidden: false, image: null, items: [] },
    contactRedirect: { hidden: false, heading: "", description: "", buttonText: "", link: "" },
  };
}

export default function FaqPageContentForm() {
  const { data, setData, state } = useContentSection("faqs", makeInitialData);

  function update(key, value) {
    setData((prev) => ({ ...prev, [key]: value }));
  }
  function updateField(section, field, value) {
    setData((prev) => ({ ...prev, [section]: { ...prev[section], [field]: value } }));
  }
  function toggleHidden(key) {
    update(key, { ...data[key], hidden: !data[key].hidden });
  }

  return (
    <SettingsPanel icon={HelpCircle} title="FAQs" description="The text, image and layout of the FAQ page." state={state}>
      <div className="flex flex-col gap-5">
        <AccordionSection
          title="Page Heading"
          description="The heading shown at the top of the FAQ page."
          hidden={data.pageHeading.hidden}
          onToggleHidden={() => toggleHidden("pageHeading")}
        >
          <Field label="Page heading">
            <TextInput
              value={data.pageHeading.text}
              onChange={(e) => update("pageHeading", { ...data.pageHeading, text: e.target.value })}
              placeholder="e.g. Frequently Asked Questions"
            />
          </Field>
        </AccordionSection>

        <AccordionSection
          title="FAQ Section"
          description="The image shown alongside the list of questions."
          hidden={data.faqSection.hidden}
          onToggleHidden={() => toggleHidden("faqSection")}
        >
          <div className="flex flex-col gap-4">
            <ImageField
              label="Image"
              value={data.faqSection.image}
              onChange={(image) => updateField("faqSection", "image", image)}
            />
            <FaqItemsEditor
              items={data.faqSection.items}
              onChange={(items) => updateField("faqSection", "items", items)}
            />
          </div>
        </AccordionSection>

        <AccordionSection
          title="Contact Page Redirection"
          description="Points visitors to the Contact Us page if their question isn't answered."
          hidden={data.contactRedirect.hidden}
          onToggleHidden={() => toggleHidden("contactRedirect")}
        >
          <div className="flex flex-col gap-4">
            <Field label="Heading">
              <TextInput
                value={data.contactRedirect.heading}
                onChange={(e) => updateField("contactRedirect", "heading", e.target.value)}
                placeholder="e.g. Still Have Questions?"
              />
            </Field>
            <Field label="Description">
              <TextArea
                value={data.contactRedirect.description}
                onChange={(e) => updateField("contactRedirect", "description", e.target.value)}
                rows={3}
                placeholder="A short line pointing visitors to get in touch"
              />
            </Field>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Button text">
                <TextInput
                  value={data.contactRedirect.buttonText}
                  onChange={(e) => updateField("contactRedirect", "buttonText", e.target.value)}
                  placeholder="e.g. Contact Us"
                />
              </Field>
              <Field label="Link">
                <TextInput
                  value={data.contactRedirect.link}
                  onChange={(e) => updateField("contactRedirect", "link", e.target.value)}
                  placeholder="/contact-us"
                />
              </Field>
            </div>
          </div>
        </AccordionSection>
      </div>
    </SettingsPanel>
  );
}
