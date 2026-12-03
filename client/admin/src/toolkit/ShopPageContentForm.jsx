import React from "react";
import { Store } from "lucide-react";
import { SettingsPanel } from "./FormControls";
import AccordionSection from "./AccordionSection";
import DeviceBannerFields, { makeDeviceBannerData } from "./DeviceBannerFields";
import useContentSection from "./useContentSection";

function makeInitialData() {
  return {
    banner: { hidden: false, ...makeDeviceBannerData() },
  };
}

export default function ShopPageContentForm() {
  const { data, setData, state } = useContentSection("shop-page", makeInitialData);

  function update(section, patch) {
    setData((prev) => ({ ...prev, [section]: { ...prev[section], ...patch } }));
  }

  return (
    <SettingsPanel icon={Store} title="Shop Page" description="The text, images and banners shown on the shop page." state={state}>
      <div className="flex flex-col gap-5">
        <AccordionSection
          title="Shop Page Banner"
          description="The banner shown at the top of the shop/collection page."
          hidden={data.banner.hidden}
          onToggleHidden={() => update("banner", { hidden: !data.banner.hidden })}
        >
          <DeviceBannerFields value={data.banner} onChange={(banner) => update("banner", banner)} />
        </AccordionSection>
      </div>
    </SettingsPanel>
  );
}
