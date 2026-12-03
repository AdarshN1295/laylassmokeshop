import { useWebsiteContent, cmsList } from "./websiteContent.js";
// The address comes from the existing homepage. Override with verified store details.
export const storeDetails = {
  address: import.meta.env.VITE_STORE_ADDRESS || "2498 Summit St, Columbus, OH 43202, USA",
  phone: import.meta.env.VITE_STORE_PHONE || "",
  email: import.meta.env.VITE_STORE_EMAIL || "",
  hours: import.meta.env.VITE_STORE_HOURS || "Contact the store to confirm current opening hours",
};
export const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(storeDetails.address)}`;

export function useStoreDetails() {
  const state = useWebsiteContent("utility");
  const saved = cmsList("utility", "storeDetails");
  const details = { ...storeDetails, ...saved };
  if (!state.content.lists?.storeDetails) {
    if (import.meta.env.VITE_STORE_ADDRESS) details.address = storeDetails.address;
    if (import.meta.env.VITE_STORE_PHONE) details.phone = storeDetails.phone;
    if (import.meta.env.VITE_STORE_EMAIL) details.email = storeDetails.email;
    if (import.meta.env.VITE_STORE_HOURS) details.hours = storeDetails.hours;
  }
  return { storeDetails: details, directionsUrl: `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(details.address)}` };
}
