import React from "react";
import { Phone } from "lucide-react";
import { Field, TextInput, TextArea, SettingsPanel } from "./FormControls";
import AccordionSection from "./AccordionSection";
import ImageField from "./ImageField";
import DeviceBannerFields, { makeDeviceBannerData } from "./DeviceBannerFields";
import useContentSection from "./useContentSection";

function makeInitialData() {
  return {
    banner: { hidden: false, ...makeDeviceBannerData() },
    info: { hidden: false, address: "", email: "", phone: "" },
    feedback: { hidden: false, image: null, heading: "", content: "" },
  };
}

export default function ContactUsContentForm() {
  const { data, setData, state } = useContentSection("contact-us", makeInitialData);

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
    <SettingsPanel icon={Phone} title="Contact Us" description="The text, images and banners shown on the Contact Us page." state={state}>
      <div className="flex flex-col gap-5">
        <AccordionSection
          title="Banner"
          description="The banner shown at the top of the Contact Us page."
          hidden={data.banner.hidden}
          onToggleHidden={() => toggleHidden("banner")}
        >
          <DeviceBannerFields value={data.banner} onChange={(banner) => update("banner", banner)} />
        </AccordionSection>

        <AccordionSection
          title="Information Block"
          description="Address, email and phone shown to customers looking to reach out."
          hidden={data.info.hidden}
          onToggleHidden={() => toggleHidden("info")}
        >
          <div className="flex flex-col gap-4">
            <Field label="Address">
              <TextArea
                value={data.info.address}
                onChange={(e) => updateField("info", "address", e.target.value)}
                rows={3}
                placeholder="e.g. 123 Main St, Columbus, OH 43215"
              />
            </Field>
            <Field label="Email">
              <TextInput
                value={data.info.email}
                onChange={(e) => updateField("info", "email", e.target.value)}
                placeholder="help@laylas.info"
              />
            </Field>
            <Field label="Phone">
              <TextInput
                value={data.info.phone}
                onChange={(e) => updateField("info", "phone", e.target.value)}
                placeholder="+1 (614) 555-0123"
              />
            </Field>
          </div>
        </AccordionSection>

        <AccordionSection
          title="Feedback Box"
          description="The section inviting visitors to share feedback."
          hidden={data.feedback.hidden}
          onToggleHidden={() => toggleHidden("feedback")}
        >
          <div className="flex flex-col gap-4">
            <ImageField
              label="Image"
              value={data.feedback.image}
              onChange={(image) => updateField("feedback", "image", image)}
            />
            <Field label="Heading">
              <TextInput
                value={data.feedback.heading}
                onChange={(e) => updateField("feedback", "heading", e.target.value)}
                placeholder="e.g. We'd Love Your Feedback"
              />
            </Field>
            <Field label="Content">
              <TextArea
                value={data.feedback.content}
                onChange={(e) => updateField("feedback", "content", e.target.value)}
                rows={3}
                placeholder="A short line inviting visitors to share their thoughts"
              />
            </Field>
          </div>
        </AccordionSection>
      </div>
    </SettingsPanel>
  );
}
