import React from "react";
import { MessageSquareText } from "lucide-react";
import { Field, TextInput, TextArea, SettingsPanel } from "./FormControls";
import AccordionSection from "./AccordionSection";
import RangeSlider from "./RangeSlider";
import IconItemsEditor from "./IconItemsEditor";
import useContentSection from "./useContentSection";

function makeInitialData() {
  return {
    icons: { hidden: false, heading: "", iconsPerRow: 4, icons: [] },
    wrapper: { hidden: false, heading: "", countPerRow: 3 },
    writeReview: { hidden: false, subheading: "", heading: "", description: "", buttonText: "" },
  };
}

export default function TestimonialsContentForm() {
  const { data, setData, state } = useContentSection("testimonials", makeInitialData);

  function update(section, patch) {
    setData((prev) => ({ ...prev, [section]: { ...prev[section], ...patch } }));
  }
  function toggleHidden(section) {
    update(section, { hidden: !data[section].hidden });
  }

  return (
    <SettingsPanel
      icon={MessageSquareText}
      title="Testimonials"
      description="The text, icons and layout shown on the Testimonials page."
      state={state}
    >
      <div className="flex flex-col gap-5">
        <AccordionSection
          title="Testimonial Icons"
          description="A row of plain icons shown above the testimonials."
          hidden={data.icons.hidden}
          onToggleHidden={() => toggleHidden("icons")}
        >
          <div className="flex flex-col gap-4">
            <Field label="Heading">
              <TextInput
                value={data.icons.heading}
                onChange={(e) => update("icons", { heading: e.target.value })}
                placeholder="e.g. Layla’s Testimonial Heading"
              />
            </Field>
            <RangeSlider
              label="Icons per row"
              value={data.icons.iconsPerRow}
              onChange={(iconsPerRow) => update("icons", { iconsPerRow })}
            />
            <IconItemsEditor items={data.icons.icons} withLink={false} onChange={(icons) => update("icons", { icons })} />
          </div>
        </AccordionSection>

        <AccordionSection
          title="Testimonial Wrapper"
          description="The heading and layout above the testimonial list itself — the testimonials shown here are managed in the Testimonials tab."
          hidden={data.wrapper.hidden}
          onToggleHidden={() => toggleHidden("wrapper")}
        >
          <div className="flex flex-col gap-4">
            <Field label="Heading">
              <TextInput
                value={data.wrapper.heading}
                onChange={(e) => update("wrapper", { heading: e.target.value })}
                placeholder="e.g. What Our Customers Say"
              />
            </Field>
            <RangeSlider
              label="Testimonials per row"
              value={data.wrapper.countPerRow}
              onChange={(countPerRow) => update("wrapper", { countPerRow })}
            />
          </div>
        </AccordionSection>

        <AccordionSection
          title="Write a Review Section"
          description="The call-to-action inviting customers to leave a review."
          hidden={data.writeReview.hidden}
          onToggleHidden={() => toggleHidden("writeReview")}
        >
          <div className="flex flex-col gap-4">
            <Field label="Subheading text">
              <TextInput
                value={data.writeReview.subheading}
                onChange={(e) => update("writeReview", { subheading: e.target.value })}
                placeholder="e.g. Share Your Experience"
              />
            </Field>
            <Field label="Heading text">
              <TextInput
                value={data.writeReview.heading}
                onChange={(e) => update("writeReview", { heading: e.target.value })}
                placeholder="e.g. Loved Your Layla’s Experience?"
              />
            </Field>
            <Field label="Description text">
              <TextArea
                value={data.writeReview.description}
                onChange={(e) => update("writeReview", { description: e.target.value })}
                rows={3}
                placeholder="A short line encouraging customers to write a review"
              />
            </Field>
            <Field label="Button text">
              <TextInput
                value={data.writeReview.buttonText}
                onChange={(e) => update("writeReview", { buttonText: e.target.value })}
                placeholder="e.g. Write a Review"
              />
            </Field>
          </div>
        </AccordionSection>
      </div>
    </SettingsPanel>
  );
}
