import React from "react";
import { Field, TextInput } from "./FormControls";
import ImageField from "./ImageField";

function SimpleBannerFields({ label, value, onChange }) {
  function set(key, val) {
    onChange({ ...value, [key]: val });
  }
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <ImageField label={`${label} image`} value={value.image} onChange={(image) => set("image", image)} />
      <Field label="Alt text">
        <TextInput
          value={value.alt}
          onChange={(e) => set("alt", e.target.value)}
          placeholder="Describes the image for accessibility"
        />
      </Field>
    </div>
  );
}

export function makeDeviceBannerData() {
  return {
    desktop: { image: null, alt: "" },
    mobile: { image: null, alt: "" },
  };
}

// Desktop + mobile image/alt pair — shared by Shop Page and Contact Us
// banners (no link field, unlike the Homepage banners).
export default function DeviceBannerFields({ value, onChange }) {
  function update(key, patch) {
    onChange({ ...value, [key]: { ...value[key], ...patch } });
  }

  return (
    <div className="flex flex-col gap-5">
      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-400">Desktop</p>
        <SimpleBannerFields label="Desktop" value={value.desktop} onChange={(desktop) => update("desktop", desktop)} />
      </div>
      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-400">Mobile</p>
        <SimpleBannerFields label="Mobile" value={value.mobile} onChange={(mobile) => update("mobile", mobile)} />
      </div>
    </div>
  );
}
