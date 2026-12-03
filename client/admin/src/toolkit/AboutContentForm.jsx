import React from "react";
import { Info, X, Plus } from "lucide-react";
import { Field, FieldBlock, TextInput, SelectField, RichTextEditor, SettingsPanel } from "./FormControls";
import AccordionSection from "./AccordionSection";
import ImageField from "./ImageField";
import useContentSection from "./useContentSection";

const POSITION_OPTIONS = [
  { value: "first", label: "Image first" },
  { value: "second", label: "Image second" },
];

let nextLocalId = 1;
function localId() {
  return `client-${nextLocalId++}`;
}

function ImagePositionField({ value, onChange }) {
  return (
    <Field label="Image position">
      <SelectField value={value} onChange={(e) => onChange(e.target.value)} options={POSITION_OPTIONS} />
    </Field>
  );
}

/* ------------------------------------------------------------------ */
/* Our Team — repeating cards (data key stays "clients" — renamed only  */
/* in the UI, so anything already saved keeps working)                 */
/* ------------------------------------------------------------------ */

function ClientCardsEditor({ items, onChange }) {
  function addItem() {
    onChange([
      ...items,
      { id: localId(), image: null, name: "", designation: "", message: "", imagePosition: "first" },
    ]);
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
        <div key={item.id} className="rounded-xl border border-gray-100 bg-admin-canvas p-4">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-gray-400">Team member {index + 1}</span>
            <button
              type="button"
              onClick={() => removeItem(item.id)}
              className="rounded-md p-1 text-gray-400 hover:bg-admin-panel hover:text-red-600"
              aria-label={`Remove team member ${index + 1}`}
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="flex flex-col gap-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <ImageField label="Photo" value={item.image} onChange={(image) => updateItem(item.id, { image })} />
              <div className="flex flex-col gap-3">
                <Field label="Name">
                  <TextInput
                    value={item.name}
                    onChange={(e) => updateItem(item.id, { name: e.target.value })}
                    placeholder="e.g. Palak Garg"
                  />
                </Field>
                <Field label="Designation">
                  <TextInput
                    value={item.designation}
                    onChange={(e) => updateItem(item.id, { designation: e.target.value })}
                    placeholder="e.g. Founder"
                  />
                </Field>
              </div>
            </div>
            <FieldBlock label="Bio">
              <RichTextEditor
                value={item.message}
                onChange={(message) => updateItem(item.id, { message })}
                placeholder="A short bio for this team member..."
              />
            </FieldBlock>
            <ImagePositionField
              value={item.imagePosition}
              onChange={(imagePosition) => updateItem(item.id, { imagePosition })}
            />
          </div>
        </div>
      ))}
      <button
        type="button"
        onClick={addItem}
        className="flex items-center justify-center gap-1.5 rounded-lg border border-dashed border-gray-300 py-2.5 text-sm font-medium text-emerald-700 hover:bg-emerald-50"
      >
        <Plus className="h-4 w-4" />
        Add Team Member
      </button>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Image + heading + richtext + position — Our Story / Vision / Why    */
/* ------------------------------------------------------------------ */

function ImageContentBlock({ value, onChange }) {
  function set(key, val) {
    onChange({ ...value, [key]: val });
  }
  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <ImageField label="Image" value={value.image} onChange={(image) => set("image", image)} />
        <div className="flex flex-col gap-4">
          <Field label="Heading">
            <TextInput value={value.heading} onChange={(e) => set("heading", e.target.value)} placeholder="Section heading" />
          </Field>
          <ImagePositionField value={value.imagePosition} onChange={(imagePosition) => set("imagePosition", imagePosition)} />
        </div>
      </div>
      <FieldBlock label="Content">
        <RichTextEditor value={value.content} onChange={(content) => set("content", content)} placeholder="Write the section content..." />
      </FieldBlock>
    </div>
  );
}

function makeInitialData() {
  return {
    pageHeading: { hidden: false, text: "" },
    clients: { hidden: false, items: [] },
    ourStory: { hidden: false, image: null, heading: "", content: "", imagePosition: "first" },
    ourVision: { hidden: false, image: null, heading: "", content: "", imagePosition: "first" },
    whyChooseLaylas: { hidden: false, image: null, heading: "", content: "", imagePosition: "first" },
  };
}

export default function AboutContentForm() {
  const { data, setData, state } = useContentSection("about", makeInitialData);

  function update(key, value) {
    setData((prev) => ({ ...prev, [key]: value }));
  }
  function toggleHidden(key) {
    update(key, { ...data[key], hidden: !data[key].hidden });
  }

  return (
    <SettingsPanel icon={Info} title="About" description="The text, images and content shown on the About page." state={state}>
      <div className="flex flex-col gap-5">
        <AccordionSection
          title="Page Heading"
          description="The heading shown at the top of the About page."
          hidden={data.pageHeading.hidden}
          onToggleHidden={() => toggleHidden("pageHeading")}
        >
          <Field label="Page heading">
            <TextInput
              value={data.pageHeading.text}
              onChange={(e) => update("pageHeading", { ...data.pageHeading, text: e.target.value })}
              placeholder="e.g. About Layla’s"
            />
          </Field>
        </AccordionSection>

        <AccordionSection
          title="Our Team"
          description="The team member cards shown in the dark green section near the top of the About page."
          hidden={data.clients.hidden}
          onToggleHidden={() => toggleHidden("clients")}
        >
          <ClientCardsEditor items={data.clients.items} onChange={(items) => update("clients", { ...data.clients, items })} />
        </AccordionSection>

        <AccordionSection
          title="Our Story"
          description="Image and content block."
          hidden={data.ourStory.hidden}
          onToggleHidden={() => toggleHidden("ourStory")}
        >
          <ImageContentBlock value={data.ourStory} onChange={(ourStory) => update("ourStory", ourStory)} />
        </AccordionSection>

        <AccordionSection
          title="Our Vision"
          description="Image and content block."
          hidden={data.ourVision.hidden}
          onToggleHidden={() => toggleHidden("ourVision")}
        >
          <ImageContentBlock value={data.ourVision} onChange={(ourVision) => update("ourVision", ourVision)} />
        </AccordionSection>

        <AccordionSection
          title="Why Choose Layla’s"
          description="Image and content block."
          hidden={data.whyChooseLaylas.hidden}
          onToggleHidden={() => toggleHidden("whyChooseLaylas")}
        >
          <ImageContentBlock value={data.whyChooseLaylas} onChange={(whyChooseLaylas) => update("whyChooseLaylas", whyChooseLaylas)} />
        </AccordionSection>
      </div>
    </SettingsPanel>
  );
}
