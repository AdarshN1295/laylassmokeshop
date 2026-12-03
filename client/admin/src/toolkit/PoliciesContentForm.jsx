import policyDrafts from "./policyDrafts.json";
import React from "react";
import { FileText } from "lucide-react";
import { Field, FieldBlock, TextInput, RichTextEditor, SettingsPanel } from "./FormControls";
import AccordionSection from "./AccordionSection";
import useContentSection from "./useContentSection";

function PolicyBox({ title, value, onChange }) {
  function set(key, val) {
    onChange({ ...value, [key]: val });
  }
  return (
    <AccordionSection title={title} hidden={value.hidden} onToggleHidden={() => set("hidden", !value.hidden)}>
      <div className="flex flex-col gap-4">
        <Field label="Heading">
          <TextInput value={value.heading} onChange={(e) => set("heading", e.target.value)} placeholder={title} />
        </Field>
        <FieldBlock label="Content">
          <RichTextEditor value={value.content} onChange={(content) => set("content", content)} placeholder="Write the policy content..." />
        </FieldBlock>
      </div>
    </AccordionSection>
  );
}

function makeInitialData() {
  return structuredClone(policyDrafts);
}

export default function PoliciesContentForm() {
  const { data, setData, state } = useContentSection("policies", makeInitialData);

  function update(key, value) {
    setData((prev) => ({ ...prev, [key]: value }));
  }

  return (
    <SettingsPanel icon={FileText} title="Policies" description="Review and approve draft policy text. Saving publishes your edited content to the storefront." state={state}>
      <div className="flex flex-col gap-5">
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={Object.values(data).every(policy => !policy.draft)} onChange={event => setData(previous => Object.fromEntries(Object.entries(previous).map(([key, policy]) => [key, { ...policy, draft: !event.target.checked }])))} />Policy text reviewed and approved for publication</label>
        <PolicyBox title="Shipping Policy" value={data.shipping} onChange={(shipping) => update("shipping", shipping)} />
        <PolicyBox title="Returns, Refunds & Cancellations" value={data.returns} onChange={(returns) => update("returns", returns)} />
        <PolicyBox title="Age Verification Policy" value={data.age} onChange={(age) => update("age", age)} />
        <PolicyBox title="Privacy Policy" value={data.privacy} onChange={(privacy) => update("privacy", privacy)} />
        <PolicyBox title="Terms & Conditions" value={data.terms} onChange={(terms) => update("terms", terms)} />
      </div>
    </SettingsPanel>
  );
}
